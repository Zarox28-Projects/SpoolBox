<script lang="ts" generics="T extends string">
	import type { Component } from 'svelte';

	import { cn } from '#lib/utils.js';

	let {
		items,
		active = $bindable(),
		label
	}: {
		items: { id: T; label: string; icon: Component<{ class?: string }> }[];
		active: T;
		label: string;
	} = $props();
</script>

<!-- A column on large screens, a scrolling row on small ones -->
<nav
	aria-label={label}
	class="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:sticky md:top-6 md:mx-0 md:w-52 md:shrink-0 md:flex-col md:overflow-visible md:px-0 md:pb-0"
>
	{#each items as item (item.id)}
		<button
			type="button"
			onclick={() => (active = item.id)}
			aria-current={active === item.id ? 'page' : undefined}
			class={cn(
				'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
				active === item.id
					? 'bg-accent text-accent-foreground'
					: 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
			)}
		>
			<item.icon class="size-4" />
			{item.label}
		</button>
	{/each}
</nav>
