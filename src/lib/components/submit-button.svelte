<script lang="ts">
	import { LoaderCircle } from '@lucide/svelte';
	import type { ComponentProps, Snippet } from 'svelte';

	import { Button } from '#lib/components/ui/button/index.js';

	let {
		loading = false,
		disabled = false,
		variant,
		class: className,
		children
	}: {
		// Shows the spinner: pass the "delayed" store of Superforms so that fast requests stay quiet
		loading?: boolean;
		disabled?: boolean;
		variant?: ComponentProps<typeof Button>['variant'];
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Button type="submit" {variant} class={className} disabled={disabled || loading}>
	{#if loading}
		<LoaderCircle class="animate-spin motion-reduce:animate-none" />
	{/if}
	{@render children()}
</Button>
