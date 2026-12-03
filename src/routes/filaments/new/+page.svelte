<script lang="ts">
	import FilamentForm from '#lib/components/filaments/filament-form.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { m } from '#lib/paraglide/messages.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.filament_new_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-2xl flex-col gap-6 p-4 md:p-8">
	<header>
		<h1 class="text-2xl font-semibold">{m.filament_new_title()}</h1>
		<p class="text-muted-foreground">{m.filament_description()}</p>
	</header>

	<Card.Root>
		<Card.Content>
			<FilamentForm
				initialForm={data.form}
				action="?/create"
				mode="create"
				brands={data.brands}
				supports={data.supports}
				colors={data.colors}
				coreInventory={data.coreInventory}
				occupiedSlots={data.occupiedSlots}
			/>
		</Card.Content>
	</Card.Root>
</main>
