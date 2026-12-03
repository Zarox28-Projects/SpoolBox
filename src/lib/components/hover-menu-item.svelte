<script lang="ts">
	import { getContext, type Snippet } from 'svelte';

	let { onclick, children }: { onclick: () => void; children: Snippet } = $props();

	const menu = getContext<{ close: () => void } | undefined>('hover-menu');
</script>

<button
	type="button"
	role="menuitem"
	class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0"
	onclick={() => {
		onclick();
		menu?.close();
	}}
>
	{@render children()}
</button>
