<script lang="ts">
	import { Search, X } from '@lucide/svelte';

	import SpoolIcon from '#lib/components/board/spool-icon.svelte';
	import FilterSelect from '#lib/components/filaments/filter-select.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { MATERIALS } from '#lib/constants.js';
	import {
		DIFFICULTY_LABEL,
		DIFFICULTY_ORDER,
		MATERIAL_INFO,
		PROPERTIES,
		PROPERTY_LABEL,
		TRAIT_LABEL,
		type Difficulty,
		type Property,
		type Trait
	} from '#lib/material-info.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let query = $state('');
	let difficulty = $state('all');
	let requirement = $state('all');
	let inStock = $state(false);
	let sort = $state('default');

	// Strips accents and case so that "durete" matches "dureté"
	const normalize = (value: string) =>
		value
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	// Whole words, and the parts of hyphenated ones: "PLA-CF" gives "pla-cf", "pla" and "cf"
	const words = (text: string) =>
		normalize(text)
			.split(/[^a-z0-9-]+/)
			.flatMap((word) => (word.includes('-') ? [word, ...word.split('-')] : [word]))
			.filter(Boolean);

	// A term matches the start of a word, so "pla" finds PLA but not "plain"
	const hasTerm = (list: string[], term: string) => list.some((word) => word.startsWith(term));

	// The name of the material, what it is and what it asks for count more than the long text
	const mainWords = (material: (typeof MATERIALS)[number]) => {
		const info = MATERIAL_INFO[material];
		return words(
			[
				material,
				info.name(),
				info.use(),
				DIFFICULTY_LABEL[info.difficulty](),
				...info.traits.map((trait) => TRAIT_LABEL[trait]())
			].join(' ')
		);
	};

	const owned = (material: string) => data.owned[material] ?? 0;

	// Materials without ratings (support) always come last when sorting by a property
	const bySort: Record<string, (a: string, b: string) => number> = {
		default: () => 0,
		easiest: (a, b) => rank(a) - rank(b),
		hardest: (a, b) => rank(b) - rank(a)
	};
	for (const property of PROPERTIES) {
		bySort[property] = (a, b) => rating(b, property) - rating(a, property);
	}

	function rank(material: string) {
		return DIFFICULTY_ORDER.indexOf(
			MATERIAL_INFO[material as keyof typeof MATERIAL_INFO].difficulty
		);
	}

	function rating(material: string, property: Property) {
		return MATERIAL_INFO[material as keyof typeof MATERIAL_INFO].ratings?.[property] ?? 0;
	}

	const filtered = $derived.by(() => {
		const terms = normalize(query).split(/\s+/).filter(Boolean);
		const candidates = [...MATERIALS]
			.filter(
				(material) => difficulty === 'all' || MATERIAL_INFO[material].difficulty === difficulty
			)
			.filter(
				(material) =>
					requirement === 'all' || MATERIAL_INFO[material].traits.includes(requirement as Trait)
			)
			.filter((material) => !inStock || owned(material) > 0);

		let found = candidates;
		if (terms.length > 0) {
			const aboutWords = (material: (typeof MATERIALS)[number]) =>
				words(MATERIAL_INFO[material].about());
			// A term that is exactly the name of a material ("pa", "pet") settles the search
			const exact = candidates.filter((material) => {
				const list = words(material);
				return terms.every((term) => list.includes(term));
			});
			const strong = candidates.filter((material) => {
				const list = mainWords(material);
				return terms.every((term) => hasTerm(list, term));
			});
			// The long text only answers when nothing matches on the name, the use or the needs:
			// "pla" must not list every material that is compared with PLA
			found =
				exact.length > 0
					? exact
					: strong.length > 0
						? strong
						: candidates.filter((material) => {
								const list = [...mainWords(material), ...aboutWords(material)];
								return terms.every((term) => hasTerm(list, term));
							});
		}
		return found.sort(bySort[sort] ?? bySort.default);
	});

	const isFiltered = $derived(
		query !== '' || difficulty !== 'all' || requirement !== 'all' || inStock
	);

	function resetFilters() {
		query = '';
		difficulty = 'all';
		requirement = 'all';
		inStock = false;
	}

	const difficultyItems = $derived([
		{ value: 'all', label: m.filter_all_difficulties() },
		...DIFFICULTY_ORDER.map((item: Difficulty) => ({
			value: item,
			label: DIFFICULTY_LABEL[item]()
		}))
	]);

	const requirementItems = $derived([
		{ value: 'all', label: m.filter_all_requirements() },
		...(Object.keys(TRAIT_LABEL) as Trait[]).map((item) => ({
			value: item,
			label: TRAIT_LABEL[item]()
		}))
	]);

	const sortItems = $derived([
		{ value: 'default', label: m.materials_sort_default() },
		{ value: 'easiest', label: m.materials_sort_easiest() },
		{ value: 'hardest', label: m.materials_sort_hardest() },
		{ value: 'heat', label: m.materials_sort_heat() },
		{ value: 'uv', label: m.materials_sort_uv() },
		{ value: 'impact', label: m.materials_sort_impact() },
		{ value: 'stiffness', label: m.materials_sort_stiffness() }
	]);
</script>

<svelte:head>
	<title>{m.materials_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
	<header class="flex flex-col gap-2">
		<h1 class="text-2xl font-semibold">{m.materials_title()}</h1>
		<p class="text-sm leading-relaxed text-muted-foreground">{m.materials_intro()}</p>
	</header>

	<div class="flex flex-col gap-4">
		<div class="flex flex-col gap-3 lg:flex-row lg:items-center">
			<div class="relative flex-1">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					bind:value={query}
					placeholder={m.materials_search_placeholder()}
					aria-label={m.materials_search_placeholder()}
					autocomplete="off"
					class="pl-9"
				/>
			</div>

			<div class="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">
				<FilterSelect
					bind:value={difficulty}
					items={difficultyItems}
					label={m.difficulty_label()}
					class="w-full lg:w-48"
				/>
				<FilterSelect
					bind:value={requirement}
					items={requirementItems}
					label={m.requirements_label()}
					class="w-full lg:w-48"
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
				<Switch id="in-stock" bind:checked={inStock} />
				<Label for="in-stock">{m.materials_in_stock_only()}</Label>
			</div>

			<div class="flex items-center gap-3 text-sm text-muted-foreground">
				{#if isFiltered}
					<Button variant="ghost" size="sm" onclick={resetFilters}>
						<X />
						{m.reset_filters()}
					</Button>
				{/if}
				<span>{m.filaments_count({ shown: filtered.length, total: MATERIALS.length })}</span>
			</div>
		</div>
	</div>

	{#if filtered.length === 0}
		<p class="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
			{m.materials_no_results()}
		</p>
	{:else}
		<ul class="grid gap-4 md:grid-cols-2">
			{#each filtered as material (material)}
				{@const info = MATERIAL_INFO[material]}
				{@const count = owned(material)}
				<li>
					<Card.Root class="h-full">
						<Card.Header>
							<div class="flex items-center gap-3">
								<SpoolIcon color="#9ca3af" {material} class="size-12" />
								<div class="min-w-0 flex-1">
									<Card.Title class="text-base">{material}</Card.Title>
									<Card.Description>{info.name()}</Card.Description>
								</div>
								{#if count > 0}
									<Badge variant="secondary">{m.materials_owned({ count })}</Badge>
								{/if}
							</div>
						</Card.Header>
						<Card.Content class="flex flex-1 flex-col gap-4">
							<div class="flex flex-1 flex-col gap-1">
								<p class="font-medium">{info.use()}</p>
								<p class="text-sm leading-relaxed text-muted-foreground">{info.about()}</p>
							</div>

							{#if info.ratings}
								{@const ratings = info.ratings}
								<dl class="grid grid-cols-2 gap-x-6 gap-y-2.5">
									{#each PROPERTIES as property (property)}
										<div class="flex flex-col gap-1">
											<dt class="text-xs text-muted-foreground">{PROPERTY_LABEL[property]()}</dt>
											<dd
												class="flex gap-1"
												role="img"
												aria-label="{PROPERTY_LABEL[property]()}: {ratings[property]}/5"
											>
												{#each [1, 2, 3, 4, 5] as step (step)}
													<span
														class={cn(
															'h-1.5 flex-1 rounded-full',
															step <= ratings[property] ? 'bg-primary' : 'bg-muted'
														)}
													></span>
												{/each}
											</dd>
										</div>
									{/each}
								</dl>
							{:else}
								<p class="text-xs text-muted-foreground">{m.prop_not_rated()}</p>
							{/if}

							<div class="flex flex-wrap items-center gap-1.5">
								<Badge variant="secondary">{DIFFICULTY_LABEL[info.difficulty]()}</Badge>
								{#each info.traits as trait (trait)}
									<Badge variant="outline">{TRAIT_LABEL[trait]()}</Badge>
								{/each}
							</div>
						</Card.Content>
					</Card.Root>
				</li>
			{/each}
		</ul>
	{/if}
</main>
