<script lang="ts">
	import SpoolIcon from '#lib/components/board/spool-icon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { MATERIALS } from '#lib/constants.js';
	import { DIFFICULTY_LABEL, MATERIAL_INFO, TRAIT_LABEL } from '#lib/material-info.js';
	import { m } from '#lib/paraglide/messages.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.materials_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
	<header class="flex flex-col gap-2">
		<h1 class="text-2xl font-semibold">{m.materials_title()}</h1>
		<p class="max-w-prose text-sm text-muted-foreground">{m.materials_intro()}</p>
	</header>

	<ul class="grid gap-4 md:grid-cols-2">
		{#each MATERIALS as material (material)}
			{@const info = MATERIAL_INFO[material]}
			{@const owned = data.owned[material] ?? 0}
			<li>
				<Card.Root class="h-full">
					<Card.Header>
						<div class="flex items-center gap-3">
							<SpoolIcon color="#9ca3af" {material} class="size-12" />
							<div class="min-w-0 flex-1">
								<Card.Title class="text-base">{material}</Card.Title>
								<Card.Description class="truncate">{info.name()}</Card.Description>
							</div>
							{#if owned > 0}
								<Badge variant="secondary">{m.materials_owned({ count: owned })}</Badge>
							{/if}
						</div>
					</Card.Header>
					<Card.Content class="flex flex-col gap-3">
						<p>{info.use()}</p>
						<p class="text-xs text-muted-foreground">
							{m.difficulty_label()}:
							<span class="font-medium text-foreground">
								{DIFFICULTY_LABEL[info.difficulty]()}
							</span>
						</p>
						{#if info.traits.length > 0}
							<div class="flex flex-wrap gap-1.5">
								{#each info.traits as trait (trait)}
									<Badge variant="outline">{TRAIT_LABEL[trait]()}</Badge>
								{/each}
							</div>
						{/if}
					</Card.Content>
				</Card.Root>
			</li>
		{/each}
	</ul>
</main>
