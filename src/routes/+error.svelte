<script lang="ts">
	import { Compass, TriangleAlert } from '@lucide/svelte';

	import { page } from '$app/state';

	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';

	const notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{page.status} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
	<span class="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
		{#if notFound}
			<Compass class="size-7" />
		{:else}
			<TriangleAlert class="size-7" />
		{/if}
	</span>

	<p class="text-sm font-medium text-muted-foreground tabular-nums">{page.status}</p>
	<h1 class="text-2xl font-semibold">
		{notFound ? m.error_404_title() : m.error_generic_title()}
	</h1>
	<p class="text-muted-foreground">
		{notFound ? m.error_404_description() : m.error_generic_description()}
	</p>

	<div class="mt-2 flex gap-2">
		<Button href="/">{m.back_to_board()}</Button>
		{#if !notFound}
			<Button variant="outline" onclick={() => location.reload()}>{m.reload()}</Button>
		{/if}
	</div>
</main>
