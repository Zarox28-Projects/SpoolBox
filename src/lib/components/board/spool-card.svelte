<script lang="ts">
	import { Pencil } from '@lucide/svelte';

	import { Badge } from '#lib/components/ui/badge/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Filament } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let { filament, lowStockPercent }: { filament: Filament; lowStockPercent: number } = $props();

	const isLow = $derived(filament.remainingPct < lowStockPercent);
	const title = $derived(`${filament.brandName} ${filament.material}`);
	const subtitle = $derived([filament.line, filament.colorName].filter(Boolean).join(' · '));
</script>

<div
	class="relative flex cursor-grab items-center gap-3 rounded-lg border bg-card p-2.5 text-card-foreground shadow-sm active:cursor-grabbing"
>
	<span
		class="relative size-11 shrink-0 rounded-full ring-1 ring-foreground/15 ring-inset"
		style:background-color={filament.colorHex}
	>
		<span class="absolute inset-[34%] rounded-full bg-card ring-1 ring-foreground/15 ring-inset"
		></span>
	</span>

	<div class="flex min-w-0 flex-1 flex-col gap-1">
		<div class="min-w-0 pr-6">
			<p class="truncate text-sm font-medium">{title}</p>
			<p class="truncate text-xs text-muted-foreground">{subtitle}</p>
		</div>

		<div class="h-1.5 overflow-hidden rounded-full bg-muted">
			<div
				class={cn('h-full rounded-full', isLow ? 'bg-destructive' : 'bg-primary')}
				style:width="{Math.round(filament.remainingPct)}%"
			></div>
		</div>

		<div class="flex items-center justify-between gap-2 text-xs">
			<span class={cn('tabular-nums', isLow && 'font-medium text-destructive')}>
				{Math.round(filament.remainingG)} g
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

	<a
		href="/filaments/{filament.id}"
		aria-label={m.edit()}
		title={m.edit()}
		class="absolute top-1.5 right-1.5 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
	>
		<Pencil class="size-3.5" />
	</a>
</div>
