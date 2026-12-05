<script lang="ts">
	import { cn } from '#lib/utils.js';

	let { class: className }: { class?: string } = $props();

	// Concentric rings of filament around a hub, like a spool seen from above
	const rings = Array.from({ length: 11 }, (_, index) => 60 + index * 30);
</script>

<svg
	viewBox="0 0 400 600"
	preserveAspectRatio="xMidYMid slice"
	fill="none"
	aria-hidden="true"
	class={cn('text-primary', className)}
>
	{#each rings as radius, index (radius)}
		<circle
			cx="330"
			cy="470"
			r={radius}
			stroke="currentColor"
			stroke-width="1.5"
			stroke-opacity={0.5 - index * 0.04}
		/>
	{/each}
	<circle cx="330" cy="470" r="34" fill="currentColor" fill-opacity="0.18" />
	<circle cx="330" cy="470" r="14" fill="currentColor" fill-opacity="0.35" />

	<!-- A strand of filament running through the panel -->
	<path
		d="M 130 -20 C 40 140, 210 230, 130 350 S 70 530, 150 640"
		stroke="currentColor"
		stroke-width="2"
		stroke-opacity="0.55"
		stroke-dasharray="6 9"
		stroke-linecap="round"
	/>
</svg>
