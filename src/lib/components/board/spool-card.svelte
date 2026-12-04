<script lang="ts">
	import { Pencil } from '@lucide/svelte';
	import { getContext } from 'svelte';

	import { colorLabel } from '#lib/color-names.js';
	import AnimatedNumber from '#lib/components/animated-number.svelte';
	import SpoolIcon from '#lib/components/board/spool-icon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Filament } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let {
		filament,
		lowStockPercent,
		onEdit
	}: { filament: Filament; lowStockPercent: number; onEdit: (filament: Filament) => void } =
		$props();

	const isLow = $derived(filament.remainingPct < lowStockPercent);
	const title = $derived(`${filament.brandName} ${filament.material}`);
	const subtitle = $derived(
		[filament.line, colorLabel(filament.colorName)].filter(Boolean).join(' · ')
	);

	// The board tells which spool was just placed, to highlight it for a moment
	const landed = getContext<{ id: number | null } | undefined>('landed');
	const highlighted = $derived(landed?.id === filament.id);
</script>

<div
	class={cn(
		'relative flex cursor-grab items-center gap-3 rounded-lg border bg-card p-2.5 text-card-foreground shadow-sm transition-[box-shadow,border-color,background-color] duration-150 hover:border-foreground/15 hover:shadow-md active:cursor-grabbing motion-reduce:transition-none dark:hover:bg-accent/40',
		highlighted && 'landed'
	)}
>
	<SpoolIcon color={filament.colorHex} material={filament.material} class="size-11" />

	<div class="flex min-w-0 flex-1 flex-col gap-1">
		<div class="min-w-0 pr-6">
			<p class="truncate text-sm font-medium">{title}</p>
			<p class="truncate text-xs text-muted-foreground">{subtitle}</p>
		</div>

		<div class="h-1.5 overflow-hidden rounded-full bg-muted">
			<div
				class={cn(
					'h-full rounded-full transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none',
					isLow ? 'bg-destructive' : 'bg-primary'
				)}
				style:width="{Math.round(filament.remainingPct)}%"
			></div>
		</div>

		<!-- A fixed minimum height (the height of a badge): every card is the same size, with or without badges -->
		<div class="flex min-h-5 items-center justify-between gap-2 text-xs">
			<span class={cn('tabular-nums', isLow && 'font-medium text-destructive')}>
				<AnimatedNumber value={filament.remainingG} /> g
			</span>
			<span class="flex items-center gap-1">
				{#if isLow}
					<Badge variant="destructive">{m.low_stock()}</Badge>
				{/if}
				{#if filament.supportId === null}
					<Badge variant="outline">{m.refill_badge()}</Badge>
				{:else if filament.hasCore}
					<Badge variant="secondary">{m.core_badge()}</Badge>
				{/if}
			</span>
		</div>
	</div>

	<button
		type="button"
		onclick={() => onEdit(filament)}
		aria-label={m.edit()}
		title={m.edit()}
		class="absolute top-1.5 right-1.5 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
	>
		<Pencil class="size-3.5" />
	</button>
</div>
