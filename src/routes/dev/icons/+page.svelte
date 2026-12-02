<script lang="ts">
	import SpoolIcon from '#lib/components/board/spool-icon.svelte';
	import { MATERIALS } from '#lib/constants.js';

	const colors = ['#FFFFFF', '#F7E6DE', '#FEC600', '#00AE42', '#0056B8', '#000000'];
</script>

<main class="mx-auto max-w-3xl p-8">
	<div class="grid grid-cols-[4rem_repeat(6,1fr)] items-center gap-4">
		{#each MATERIALS as material (material)}
			<span class="font-medium">{material}</span>
			{#each colors as color (color)}
				<SpoolIcon {color} {material} class="size-16" />
			{/each}
		{/each}
	</div>
</main>
