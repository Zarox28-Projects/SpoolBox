<script lang="ts">
	import { dndzone, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import { flip } from 'svelte/animate';

	import SpoolCard from '#lib/components/board/spool-card.svelte';
	import { startDragAutoscroll, stopDragAutoscroll } from '#lib/drag-autoscroll.js';
	import type { Placement } from '#lib/schemas/filament.js';
	import type { Filament } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let {
		placement,
		items,
		lowStockPercent,
		emptyText,
		onDrop,
		onEdit,
		class: className
	}: {
		placement: Placement;
		items: Filament[];
		lowStockPercent: number;
		emptyText: string;
		onDrop: (filamentId: number, target: Placement) => void;
		onEdit: (filament: Filament) => void;
		class?: string;
	} = $props();

	const flipDurationMs = 150;

	// Writable derived: follows the server state, but the drag library can rearrange it
	// locally while a spool is being dragged
	let zoneItems = $derived(items);

	function handleConsider(event: CustomEvent<DndEvent<Filament>>) {
		zoneItems = event.detail.items;
		if (event.detail.info.trigger === TRIGGERS.DRAG_STARTED) startDragAutoscroll();
	}

	function handleFinalize(event: CustomEvent<DndEvent<Filament>>) {
		stopDragAutoscroll();
		zoneItems = event.detail.items;
		if (event.detail.info.trigger === TRIGGERS.DROPPED_INTO_ZONE) {
			onDrop(Number(event.detail.info.id), placement);
		}
	}
</script>

<!-- The wrapper and the zone both grow, so every zone fills its grid cell -->
<div class="relative flex flex-1 flex-col">
	{#if zoneItems.length === 0}
		<div
			class="pointer-events-none absolute inset-0 grid place-items-center p-2 text-center text-xs text-muted-foreground"
		>
			{emptyText}
		</div>
	{/if}

	<!-- 6.75rem = the height of a zone holding one card (92px card + 16px of padding and border) -->
	<div
		use:dndzone={{
			items: zoneItems,
			flipDurationMs,
			type: 'spool',
			delayTouchStart: 150,
			dropTargetStyle: {},
			dropTargetClasses: ['bg-primary/10', 'border-primary']
		}}
		onconsider={handleConsider}
		onfinalize={handleFinalize}
		class={cn(
			'min-h-[6.75rem] flex-1 rounded-xl border-2 border-dashed p-1.5 transition-colors',
			className
		)}
	>
		{#each zoneItems as filament (filament.id)}
			<div animate:flip={{ duration: flipDurationMs }}>
				<SpoolCard {filament} {lowStockPercent} {onEdit} />
			</div>
		{/each}
	</div>
</div>
