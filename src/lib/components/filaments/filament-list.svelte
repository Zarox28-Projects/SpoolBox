<script lang="ts">
	import { Check, Pencil, Search, X } from '@lucide/svelte';
	import { flip } from 'svelte/animate';

	import { colorLabel } from '#lib/color-names.js';
	import AnimatedNumber from '#lib/components/animated-number.svelte';
	import EditDialog from '#lib/components/board/edit-dialog.svelte';
	import SpoolIcon from '#lib/components/board/spool-icon.svelte';
	import FilterSelect from '#lib/components/filaments/filter-select.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { MATERIALS } from '#lib/constants.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { Brand, ColorPreset, CoreInventory, Filament, Support } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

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

	let query = $state('');
	let location = $state('all');
	let material = $state('all');
	let lowOnly = $state(false);
	let sort = $state('newest');

	// Strips accents and case so that "Écru" matches "ecru"
	const normalize = (value: string) =>
		value
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	function placeLabel(filament: Filament) {
		if (filament.location === 'storage') return m.zone_storage();
		if (filament.location === 'buffer') return m.zone_buffer();
		const device = filament.location === 'ams' ? m.loc_ams_short() : m.loc_sh01_short();
		return `${device} · ${m.slot_label({ n: filament.slot ?? 0 })}`;
	}

	const locationVariant = (filament: Filament) =>
		filament.location === 'storage'
			? 'secondary'
			: filament.location === 'buffer'
				? 'outline'
				: 'default';

	const nameOf = (filament: Filament) =>
		`${filament.brandName} ${filament.material} ${filament.line} ${colorLabel(filament.colorName)}`;

	// Empty string for a refill, which has no support
	const supportName = (filament: Filament) =>
		supports.find((support) => support.id === filament.supportId)?.name ?? '';

	const comparators: Record<string, (a: Filament, b: Filament) => number> = {
		newest: (a, b) => b.addedOn.localeCompare(a.addedOn) || b.id - a.id,
		oldest: (a, b) => a.addedOn.localeCompare(b.addedOn) || a.id - b.id,
		name: (a, b) => nameOf(a).localeCompare(nameOf(b)),
		'remaining-asc': (a, b) => a.remainingPct - b.remainingPct,
		'remaining-desc': (a, b) => b.remainingPct - a.remainingPct,
		'weighed-oldest': (a, b) => a.weighedOn.localeCompare(b.weighedOn) || a.id - b.id,
		'weighed-newest': (a, b) => b.weighedOn.localeCompare(a.weighedOn) || b.id - a.id
	};

	const filtered = $derived.by(() => {
		const terms = normalize(query).split(/\s+/).filter(Boolean);
		return filaments
			.filter((filament) => location === 'all' || filament.location === location)
			.filter((filament) => material === 'all' || filament.material === material)
			.filter((filament) => !lowOnly || filament.remainingPct < lowStockPercent)
			.filter((filament) => {
				const haystack = normalize(
					`${nameOf(filament)} ${placeLabel(filament)} ${supportName(filament)}`
				);
				return terms.every((term) => haystack.includes(term));
			})
			.sort(comparators[sort] ?? comparators.newest);
	});

	const isFiltered = $derived(query !== '' || location !== 'all' || material !== 'all' || lowOnly);

	function resetFilters() {
		query = '';
		location = 'all';
		material = 'all';
		lowOnly = false;
	}

	const LOCATIONS = [
		{ value: 'buffer', label: () => m.zone_buffer() },
		{ value: 'ams', label: () => m.loc_ams_short() },
		{ value: 'sh01', label: () => m.loc_sh01_short() },
		{ value: 'storage', label: () => m.zone_storage() }
	] as const;

	// Only the places that hold at least one spool, like the materials
	const locationItems = $derived([
		{ value: 'all', label: m.filter_all_locations() },
		...LOCATIONS.filter((place) =>
			filaments.some((filament) => filament.location === place.value)
		).map((place) => ({ value: place.value, label: place.label() }))
	]);

	// Only the materials you actually own
	const materialItems = $derived([
		{ value: 'all', label: m.filter_all_materials() },
		...MATERIALS.filter((item) => filaments.some((filament) => filament.material === item)).map(
			(item) => ({ value: item, label: item })
		)
	]);

	// A filter on a place or a material that no longer holds any spool goes back to "all"
	$effect(() => {
		if (location !== 'all' && !locationItems.some((item) => item.value === location)) {
			location = 'all';
		}
		if (material !== 'all' && !materialItems.some((item) => item.value === material)) {
			material = 'all';
		}
	});

	const sortItems = $derived([
		{ value: 'newest', label: m.sort_newest() },
		{ value: 'oldest', label: m.sort_oldest() },
		{ value: 'name', label: m.sort_name() },
		{ value: 'remaining-asc', label: m.sort_remaining_asc() },
		{ value: 'remaining-desc', label: m.sort_remaining_desc() },
		{ value: 'weighed-oldest', label: m.sort_weighed_oldest() },
		{ value: 'weighed-newest', label: m.sort_weighed_newest() }
	]);

	const dateFormat = $derived(new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }));
	const formatDate = (iso: string) => dateFormat.format(new Date(`${iso}T00:00:00`));

	// The spool being edited in the dialog; closes by itself if the spool is deleted
	let editing = $state<Filament | null>(null);
	$effect(() => {
		if (editing && !filaments.some((filament) => filament.id === editing?.id)) editing = null;
	});
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-col gap-3 lg:flex-row lg:items-center">
		<div class="relative flex-1">
			<Search
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			/>
			<Input
				bind:value={query}
				placeholder={m.search_placeholder()}
				aria-label={m.search_placeholder()}
				autocomplete="off"
				class="pl-9"
			/>
		</div>

		<div class="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">
			<FilterSelect
				bind:value={location}
				items={locationItems}
				label={m.location()}
				class="w-full lg:w-44"
			/>
			<FilterSelect
				bind:value={material}
				items={materialItems}
				label={m.material()}
				class="w-full lg:w-40"
			/>
			<FilterSelect
				bind:value={sort}
				items={sortItems}
				label={m.sort_label()}
				class="w-full lg:w-52"
			/>
		</div>
	</div>

	<div class="flex min-h-7 flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-2">
			<Switch id="low-only" bind:checked={lowOnly} />
			<Label for="low-only">{m.filter_low_stock()}</Label>
		</div>

		<div class="flex items-center gap-3 text-sm text-muted-foreground">
			{#if isFiltered}
				<Button variant="ghost" size="sm" onclick={resetFilters}>
					<X />
					{m.reset_filters()}
				</Button>
			{/if}
			<span>{m.filaments_count({ shown: filtered.length, total: filaments.length })}</span>
		</div>
	</div>

	{#if filaments.length === 0}
		<p class="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
			{m.no_filaments()}
		</p>
	{:else if filtered.length === 0}
		<p class="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
			{m.no_results()}
		</p>
	{:else}
		<!-- On a phone the table would scroll sideways: each spool is a card instead -->
		<ul class="grid gap-3 md:hidden">
			{#each filtered as filament (filament.id)}
				{@const isLow = filament.remainingPct < lowStockPercent}
				{@const support = supportName(filament)}
				<li animate:flip={{ duration: 250 }}>
					<Card.Root size="sm">
						<Card.Content class="flex flex-col gap-3">
							<div class="flex items-center gap-3">
								<SpoolIcon
									color={filament.colorHex}
									material={filament.material}
									class="size-11 shrink-0"
								/>
								<div class="min-w-0 flex-1">
									<p class="truncate font-medium">
										{filament.brandName}
										{filament.material}
									</p>
									<p class="truncate text-xs text-muted-foreground">
										{[filament.line, colorLabel(filament.colorName)].filter(Boolean).join(' · ')}
									</p>
								</div>
								<Button
									variant="ghost"
									size="icon"
									onclick={() => (editing = filament)}
									aria-label={m.edit()}
									title={m.edit()}
								>
									<Pencil class="size-4" />
								</Button>
							</div>

							<div class="flex flex-col gap-1">
								<div class="h-1.5 overflow-hidden rounded-full bg-muted">
									<div
										class={cn(
											'h-full rounded-full transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none',
											isLow ? 'bg-destructive' : 'bg-primary'
										)}
										style:width="{Math.round(filament.remainingPct)}%"
									></div>
								</div>
								<span class={cn('text-xs tabular-nums', isLow && 'font-medium text-destructive')}>
									<AnimatedNumber value={filament.remainingG} /> g ·
									<AnimatedNumber value={filament.remainingPct} /> %
									{#if isLow}· {m.low_stock()}{/if}
								</span>
								<span class="text-xs text-muted-foreground">
									{m.last_weighed({ date: formatDate(filament.weighedOn) })}
								</span>
							</div>

							<div class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
								<Badge variant={locationVariant(filament)}>{placeLabel(filament)}</Badge>
								{#if support}
									{#if filament.hasCore}
										<Badge variant="secondary">{m.core_badge()}</Badge>
									{/if}
									<span class="max-w-full truncate text-xs text-muted-foreground">{support}</span>
								{:else}
									<Badge variant="outline">{m.refill_badge()}</Badge>
								{/if}
								<span class="ml-auto text-xs text-muted-foreground">
									{formatDate(filament.addedOn)}
								</span>
							</div>
						</Card.Content>
					</Card.Root>
				</li>
			{/each}
		</ul>

		<div class="relative hidden overflow-x-auto overscroll-x-none rounded-xl border md:block">
			<table class="w-full text-sm">
				<thead class="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase">
					<tr>
						<th class="px-3 py-2 font-medium">{m.col_spool()}</th>
						<th class="px-3 py-2 font-medium">{m.col_location()}</th>
						<th class="px-3 py-2 font-medium">{m.col_remaining()}</th>
						<th class="hidden px-3 py-2 font-medium md:table-cell">{m.col_support()}</th>
						<th class="hidden px-3 py-2 font-medium md:table-cell">{m.col_core()}</th>
						<th class="hidden px-3 py-2 font-medium lg:table-cell">{m.col_weighed()}</th>
						<th class="hidden px-3 py-2 font-medium lg:table-cell">{m.col_added()}</th>
						<th class="w-12 px-3 py-2"><span class="sr-only">{m.edit()}</span></th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each filtered as filament (filament.id)}
						{@const isLow = filament.remainingPct < lowStockPercent}
						{@const support = supportName(filament)}
						<tr class="hover:bg-muted/40" animate:flip={{ duration: 250 }}>
							<td class="px-3 py-2">
								<div class="flex w-full items-center gap-3">
									<SpoolIcon
										color={filament.colorHex}
										material={filament.material}
										class="size-9 shrink-0"
									/>
									<div class="min-w-0">
										<span class="block truncate font-medium">
											{filament.brandName}
											{filament.material}
										</span>
										<span class="block truncate text-xs text-muted-foreground">
											{[filament.line, colorLabel(filament.colorName)].filter(Boolean).join(' · ')}
										</span>
									</div>
								</div>
							</td>
							<td class="px-3 py-2 whitespace-nowrap">
								<Badge variant={locationVariant(filament)}>
									{placeLabel(filament)}
								</Badge>
							</td>
							<td class="px-3 py-2">
								<div class="flex min-w-32 flex-col gap-1">
									<div class="h-1.5 overflow-hidden rounded-full bg-muted">
										<div
											class={cn(
												'h-full rounded-full transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none',
												isLow ? 'bg-destructive' : 'bg-primary'
											)}
											style:width="{Math.round(filament.remainingPct)}%"
										></div>
									</div>
									<span class={cn('text-xs tabular-nums', isLow && 'font-medium text-destructive')}>
										<AnimatedNumber value={filament.remainingG} /> g ·
										<AnimatedNumber value={filament.remainingPct} /> %
										{#if isLow}· {m.low_stock()}{/if}
									</span>
								</div>
							</td>
							<td class="hidden px-3 py-2 md:table-cell">
								{#if support}
									{support}
								{:else}
									<span class="text-muted-foreground">{m.refill_badge()}</span>
								{/if}
							</td>
							<td class="hidden px-3 py-2 md:table-cell">
								{#if filament.hasCore}
									<Check class="size-4 text-primary" aria-label={m.core_badge()} />
								{:else}
									<span class="text-muted-foreground">—</span>
								{/if}
							</td>
							<td class="hidden px-3 py-2 whitespace-nowrap text-muted-foreground lg:table-cell">
								{formatDate(filament.weighedOn)}
							</td>
							<td class="hidden px-3 py-2 whitespace-nowrap text-muted-foreground lg:table-cell">
								{formatDate(filament.addedOn)}
							</td>
							<td class="px-3 py-2 text-right">
								<Button
									variant="ghost"
									size="icon"
									onclick={() => (editing = filament)}
									aria-label={m.edit()}
									title={m.edit()}
								>
									<Pencil class="size-4" />
								</Button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<EditDialog bind:filament={editing} {brands} {supports} {colors} {coreInventory} />
