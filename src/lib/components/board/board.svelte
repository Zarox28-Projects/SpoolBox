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

	// The spool being edited in the dialog; closes by itself if the spool is deleted
	let editing = $state<Filament | null>(null);
	$effect(() => {
		if (editing && !filaments.some((filament) => filament.id === editing?.id)) editing = null;
	});

	// A drop on an occupied slot waits here for the user's confirmation
	let pending = $state<{ id: number; target: Placement; occupantName: string } | null>(null);

	async function requestMove(id: number, target: Placement, swap = false) {
		let moved = false;
		try {
			const response = await fetch(`/api/filaments/${id}/move`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ target, swap })
			});
			if (!response.ok) throw new Error(`Move failed with status ${response.status}`);

			const result = (await response.json()) as MoveResult;
			if (result.status === 'occupied') {
				pending = { id, target, occupantName: nameOf(result.occupantId) };
				return;
			}
			moved = result.status === 'moved';
			if (!moved) toast.error(m.move_failed());
		} catch {
			toast.error(m.move_failed());
		}
		await invalidateAll();
		if (moved) flash(id);
	}

	function handleDrop(id: number, target: Placement) {
		const current = filaments.find((filament) => filament.id === id);
		// Dropped back where it was (or reordered inside a zone): nothing to save
		if (current && current.location === target.location && current.slot === target.slot) return;
		void requestMove(id, target);
	}

	async function confirmSwap() {
		if (!pending) return;
		const { id, target } = pending;
		pending = null;
		await requestMove(id, target, true);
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
				{m.swap_description({ name: pending?.occupantName ?? '' })}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.cancel()}</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmSwap}>{m.swap_confirm()}</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
