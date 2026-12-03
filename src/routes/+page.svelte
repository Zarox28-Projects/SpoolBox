<script lang="ts">
	import { Plus } from '@lucide/svelte';

	import Board from '#lib/components/board/board.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.nav_board()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-5xl flex-col gap-6 p-4 md:p-8">
	<header class="flex items-center justify-between gap-4">
		<h1 class="text-2xl font-semibold">{m.nav_board()}</h1>
		<a href="/filaments/new" class={buttonVariants()}>
			<Plus />
			{m.nav_add()}
		</a>
	</header>

	<Board
		filaments={data.filaments}
		lowStockPercent={data.lowStockPercent}
		brands={data.brands}
		supports={data.supports}
		colors={data.colors}
		coreInventory={data.coreInventory}
	/>
</main>
