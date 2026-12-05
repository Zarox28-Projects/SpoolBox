<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';

	import { m } from '#lib/paraglide/messages.js';

	let {
		items,
		key,
		row
	}: {
		items: T[];
		key: (item: T) => string | number;
		row: Snippet<[T]>;
	} = $props();
</script>

<ul class="divide-y rounded-md border">
	{#each items as item (key(item))}
		<li
			class="flex items-center justify-between gap-3 px-3 py-2"
			out:slide={{ duration: prefersReducedMotion.current ? 0 : 150 }}
		>
			{@render row(item)}
		</li>
	{:else}
		<li class="px-3 py-2 text-sm text-muted-foreground">{m.empty_list()}</li>
	{/each}
</ul>
