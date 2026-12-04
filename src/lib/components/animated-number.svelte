<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion, Tween } from 'svelte/motion';

	let { value }: { value: number } = $props();

	// Starts at the displayed value, so nothing counts on the first render, only on changes
	// svelte-ignore state_referenced_locally
	const tween = new Tween(value, { duration: 500, easing: cubicOut });

	$effect(() => {
		tween.set(value, { duration: prefersReducedMotion.current ? 0 : 500 });
	});
</script>

{Math.round(tween.current)}
