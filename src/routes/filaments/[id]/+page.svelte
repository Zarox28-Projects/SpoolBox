<script lang="ts">
	import FilamentForm from '#lib/components/filaments/filament-form.svelte';
	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import { m } from '#lib/paraglide/messages.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<main class="mx-auto flex max-w-2xl flex-col gap-6 p-4 md:p-8">
	<header class="flex items-start justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold">{m.filament_edit_title()}</h1>
			<p class="text-muted-foreground">{data.label}</p>
		</div>
		<DeleteConfirm action="?/delete" id={data.filament.id} name={data.label} />
	</header>

	<FilamentForm
		initialForm={data.form}
		action="?/save"
		mode="edit"
		brands={data.brands}
		supports={data.supports}
		colors={data.colors}
	/>
</main>
