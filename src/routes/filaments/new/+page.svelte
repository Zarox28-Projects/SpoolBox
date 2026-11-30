<script lang="ts">
	import FilamentForm from '#lib/components/filaments/filament-form.svelte';
	import { m } from '#lib/paraglide/messages.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<main class="mx-auto flex max-w-2xl flex-col gap-6 p-4 md:p-8">
	<header>
		<h1 class="text-2xl font-semibold">{m.filament_new_title()}</h1>
		<p class="text-muted-foreground">{m.filament_description()}</p>
	</header>

	<FilamentForm
		initialForm={data.form}
		action="?/create"
		mode="create"
		brands={data.brands}
		supports={data.supports}
		colors={data.colors}
	/>
</main>
