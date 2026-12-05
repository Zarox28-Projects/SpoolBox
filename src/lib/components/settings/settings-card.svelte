<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	import * as Card from '#lib/components/ui/card/index.js';

	let {
		icon: Icon,
		title,
		description,
		class: className = 'flex flex-col gap-4',
		children
	}: {
		icon: Component<{ class?: string }>;
		title: string;
		description?: string;
		// Layout of the content area
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2">
			<Icon class="size-4 text-primary" />
			{title}
		</Card.Title>
		{#if description}
			<Card.Description>{description}</Card.Description>
		{/if}
	</Card.Header>
	<Card.Content class={className}>
		{@render children()}
	</Card.Content>
</Card.Root>
