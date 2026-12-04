<script lang="ts">
	import { Archive, Inbox, Printer, Wind } from '@lucide/svelte';
	import { setContext } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';

	import { invalidateAll } from '$app/navigation';

	import { colorLabel } from '#lib/color-names.js';
	import DropZone from '#lib/components/board/drop-zone.svelte';
	import EditDialog from '#lib/components/board/edit-dialog.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { SLOT_CAPACITY, type Location } from '#lib/constants.js';
	import { m } from '#lib/paraglide/messages.js';
	import { placementLabel } from '#lib/place-label.js';
	import type { Placement } from '#lib/schemas/filament.js';
	import type {
		Brand,
		ColorPreset,
		CoreInventory,
		Filament,
		MoveResult,
		Support
	} from '#lib/types.js';

	let {
		filaments,
		lowStockPercent,
		brands,
		supports,
		colors,
		coreInventory
	}: {
		filaments: Filament[];
		lowStockPercent: number;
		brands: Brand[];
		supports: Support[];
		colors: ColorPreset[];
		coreInventory: CoreInventory;
	} = $props();

	// How long the "Undo" button stays on screen after a move
	const UNDO_WINDOW_MS = 4000;

	// The spool that was just placed, shared with the cards through the context
	let landedId = $state<number | null>(null);
	let landedTimer: ReturnType<typeof setTimeout> | undefined;
	setContext('landed', {
		get id() {
			return landedId;
		}
	});

	function flash(id: number) {
		clearTimeout(landedTimer);
		landedId = id;
		landedTimer = setTimeout(() => (landedId = null), 1000);
	}

	$effect(() => () => clearTimeout(landedTimer));

	const EMPTY: Filament[] = [];
	const slotsOf = (location: Location) =>
		Array.from({ length: SLOT_CAPACITY[location] }, (_, index) => index + 1);
	const AMS_SLOTS = slotsOf('ams');
	const SH01_SLOTS = slotsOf('sh01');

	// Grouped once per data change, so each zone keeps a stable array between renders
	const grouped = $derived.by(() => {
		const groups: Record<string, Filament[]> = {};
		for (const filament of filaments) {
			(groups[`${filament.location}:${filament.slot ?? ''}`] ??= []).push(filament);
		}
		return groups;
	});

	const itemsFor = (location: Location, slot: number | null = null) =>
		grouped[`${location}:${slot ?? ''}`] ?? EMPTY;

	const count = (location: Location) =>
		filaments.filter((filament) => filament.location === location).length;

	const nameOf = (id: number) => {
		const filament = filaments.find((item) => item.id === id);
		return filament
			? `${filament.brandName} ${filament.material} ${colorLabel(filament.colorName)}`
			: '';
	};

	// Where a spool is according to the last data loaded from the server
	const placementOf = (id: number): Placement | null => {
		const filament = filaments.find((item) => item.id === id);
		return filament ? { location: filament.location, slot: filament.slot } : null;
	};

	// The spool being edited in the dialog; closes by itself if the spool is deleted
	let editing = $state<Filament | null>(null);
	$effect(() => {
		if (editing && !filaments.some((filament) => filament.id === editing?.id)) editing = null;
	});

	// A drop on an occupied slot waits here for the user's confirmation
	type Occupant = { id: number; name: string };
	let pending = $state<{ id: number; target: Placement; occupant: Occupant } | null>(null);

	// Sends a move to the server. Resolves with null when the request itself failed.
	async function sendMove(id: number, target: Placement, swap: boolean) {
		try {
			const response = await fetch(`/api/filaments/${id}/move`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ target, swap })
			});
			if (!response.ok) throw new Error(`Move failed with status ${response.status}`);
			return (await response.json()) as MoveResult;
		} catch {
			return null;
		}
	}

	async function requestMove(
		id: number,
		target: Placement,
		swap = false,
		occupant: Occupant | null = null
	) {
		// Read before the request: the data reloads afterwards and the old place is gone
		const from = placementOf(id);
		const result = await sendMove(id, target, swap);

		if (result?.status === 'occupied') {
			pending = {
				id,
				target,
				occupant: { id: result.occupantId, name: nameOf(result.occupantId) }
			};
			return;
		}

		await invalidateAll();

		if (result?.status !== 'moved') {
			toast.error(m.move_failed());
			return;
		}

		flash(id);
		if (from) offerUndo(id, from, target, swap ? occupant : null);
	}

	function offerUndo(id: number, from: Placement, to: Placement, occupant: Occupant | null) {
		const message = occupant
			? m.swapped_with({ name: occupant.name })
			: m.moved_to({ place: placementLabel(to) });

		toast.success(message, {
			duration: UNDO_WINDOW_MS,
			class: 'undo-toast',
			// Read by the countdown bar in layout.css, so it lasts as long as the message
			style: `--undo-duration: ${UNDO_WINDOW_MS}ms`,
			action: { label: m.undo(), onClick: () => void undo(id, from, to, occupant?.id ?? null) }
		});
	}

	// A simple move goes back to where it came from, and fails if the place was taken since.
	async function undo(id: number, from: Placement, to: Placement, occupantId: number | null) {
		const moved = async (target: Placement, swapId: number, swap: boolean) =>
			(await sendMove(swapId, target, swap))?.status === 'moved';

		let done: boolean;

		if (occupantId === null) {
			done = await moved(from, id, false);
		} else if (from.slot !== null) {
			// Both spools were in slots: swapping again puts each one back
			done = await moved(from, id, true);
		} else {
			// The spool came from the buffer or storage, which have no slot to swap with: it goes
			// back first, which frees the slot for the spool it had replaced
			done = (await moved(from, id, false)) && (await moved(to, occupantId, false));
		}

		await invalidateAll();

		if (done) {
			flash(id);
			toast.success(m.undo_done());
		} else {
			toast.error(m.undo_failed());
		}
	}

	function handleDrop(id: number, target: Placement) {
		const current = filaments.find((filament) => filament.id === id);
		// Dropped back where it was (or reordered inside a zone): nothing to save
		if (current && current.location === target.location && current.slot === target.slot) return;
		void requestMove(id, target);
	}

	async function confirmSwap() {
		if (!pending) return;
		const { id, target, occupant } = pending;
		pending = null;
		await requestMove(id, target, true, occupant);
	}

	async function cancelSwap() {
		pending = null;
		// Resync the zones with the database, which discards the dropped position
		await invalidateAll();
	}

	const sectionClass = 'flex flex-col gap-3 rounded-2xl border bg-muted/30 p-4';
	const headingClass = 'flex items-center gap-2 text-lg font-semibold';
	const openEdit = (filament: Filament) => (editing = filament);
</script>

<div class="flex flex-col">
	{#if count('buffer') > 0}
		<!-- The spacing lives in this wrapper, so it folds away together with the section -->
		<div class="pb-6" out:slide={{ duration: prefersReducedMotion.current ? 0 : 200 }}>
			<section class="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-4">
				<h2 class={headingClass}>
					<Inbox class="size-5 text-primary" />
					{m.zone_buffer()}
					<Badge>{count('buffer')}</Badge>
				</h2>
				<p class="-mt-1 text-sm text-muted-foreground">{m.buffer_hint()}</p>
				<DropZone
					placement={{ location: 'buffer', slot: null }}
					items={itemsFor('buffer')}
					{lowStockPercent}
					emptyText={m.buffer_hint()}
					onDrop={handleDrop}
					onEdit={openEdit}
					class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
				/>
			</section>
		</div>
	{/if}

	<div class="grid gap-6 lg:grid-cols-3">
		<section class="{sectionClass} lg:col-span-2">
			<h2 class={headingClass}>
				<Printer class="size-5 text-primary" />
				{m.zone_ams()}
				<Badge variant="secondary">{count('ams')}/{SLOT_CAPACITY.ams}</Badge>
			</h2>
			<div class="grid gap-3 sm:grid-cols-2">
				{#each AMS_SLOTS as slot (slot)}
					<div class="flex flex-col gap-1.5">
						<span class="text-xs font-medium text-muted-foreground">
							{m.slot_label({ n: slot })}
						</span>
						<DropZone
							placement={{ location: 'ams', slot }}
							items={itemsFor('ams', slot)}
							{lowStockPercent}
							emptyText={m.slot_empty()}
							onDrop={handleDrop}
							onEdit={openEdit}
							class="flex flex-col gap-2"
						/>
					</div>
				{/each}
			</div>
		</section>

		<section class={sectionClass}>
			<h2 class={headingClass}>
				<Wind class="size-5 text-primary" />
				{m.zone_sh01()}
				<Badge variant="secondary">{count('sh01')}/{SLOT_CAPACITY.sh01}</Badge>
			</h2>
			<div class="grid gap-3">
				{#each SH01_SLOTS as slot (slot)}
					<div class="flex flex-col gap-1.5">
						<span class="text-xs font-medium text-muted-foreground">
							{m.slot_label({ n: slot })}
						</span>
						<DropZone
							placement={{ location: 'sh01', slot }}
							items={itemsFor('sh01', slot)}
							{lowStockPercent}
							emptyText={m.slot_empty()}
							onDrop={handleDrop}
							onEdit={openEdit}
							class="flex flex-col gap-2"
						/>
					</div>
				{/each}
			</div>
		</section>
	</div>

	<section class="{sectionClass} mt-6">
		<h2 class={headingClass}>
			<Archive class="size-5 text-primary" />
			{m.zone_storage()}
			<Badge variant="secondary">{count('storage')}</Badge>
		</h2>
		<DropZone
			placement={{ location: 'storage', slot: null }}
			items={itemsFor('storage')}
			{lowStockPercent}
			emptyText={m.storage_empty()}
			onDrop={handleDrop}
			onEdit={openEdit}
			class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
		/>
	</section>
</div>

<EditDialog bind:filament={editing} {brands} {supports} {colors} {coreInventory} />

<AlertDialog.Root
	open={pending !== null}
	onOpenChange={(open) => {
		if (!open && pending) void cancelSwap();
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.swap_title()}</AlertDialog.Title>
			<AlertDialog.Description>
				{m.swap_description({ name: pending?.occupant.name ?? '' })}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.cancel()}</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmSwap}>{m.swap_confirm()}</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
