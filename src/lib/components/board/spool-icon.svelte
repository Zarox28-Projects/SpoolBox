<script lang="ts">
	import { cn } from '#lib/utils.js';

	let {
		color,
		material,
		class: className
	}: { color: string; material: string; class?: string } = $props();
</script>

<svg viewBox="0 0 48 48" class={cn('shrink-0', className)} aria-hidden="true">
	<circle cx="24" cy="24" r="23" fill={color} class="stroke-foreground/15" stroke-width="1" />

	{#if material === 'TPU'}
		<!-- Flexible filament: tightly wound coils -->
		<circle
			cx="24"
			cy="24"
			r="19"
			fill="none"
			stroke="black"
			stroke-opacity="0.22"
			stroke-width="1.5"
			stroke-dasharray="3 2.5"
		/>
		<circle
			cx="24"
			cy="24"
			r="14.5"
			fill="none"
			stroke="black"
			stroke-opacity="0.22"
			stroke-width="1.5"
			stroke-dasharray="3 2.5"
		/>
		<circle
			cx="24"
			cy="24"
			r="10.5"
			fill="none"
			stroke="black"
			stroke-opacity="0.22"
			stroke-width="1.5"
			stroke-dasharray="3 2.5"
		/>
	{:else if material === 'PETG'}
		<!-- Glossy filament: highlight on the top left -->
		<path
			d="M8.5 19 A16.5 16.5 0 0 1 20 8.5"
			fill="none"
			stroke="white"
			stroke-opacity="0.65"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<path
			d="M7.5 25 A17 17 0 0 1 8 22"
			fill="none"
			stroke="white"
			stroke-opacity="0.45"
			stroke-width="2.5"
			stroke-linecap="round"
		/>
	{:else}
		<!-- PLA and other materials: smooth winding -->
		<circle
			cx="24"
			cy="24"
			r="16"
			fill="none"
			stroke="black"
			stroke-opacity="0.12"
			stroke-width="1.5"
		/>
	{/if}

	<circle cx="24" cy="24" r="7" class="fill-card stroke-foreground/15" stroke-width="1" />
</svg>
