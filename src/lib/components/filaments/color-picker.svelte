<script lang="ts">
	import { Check } from '@lucide/svelte';

	import { m } from '#lib/paraglide/messages.js';
	import type { ColorPreset } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let {
		colors,
		hex = $bindable(),
		name = $bindable(),
		inputName
	}: { colors: ColorPreset[]; hex: string; name: string; inputName: string } = $props();

	const isSelected = (color: ColorPreset) => color.hex.toLowerCase() === hex.toLowerCase();

	function select(color: ColorPreset) {
		hex = color.hex;
		name = color.name;
	}
</script>

<input type="hidden" name={inputName} value={hex} />

<div class="flex flex-wrap items-center gap-2" role="group" aria-label={m.color()}>
	{#each colors as color (color.id)}
		<button
			type="button"
			title={color.name}
			aria-label={color.name}
			aria-pressed={isSelected(color)}
			onclick={() => select(color)}
			style:background-color={color.hex}
			class={cn(
				'flex size-8 items-center justify-center rounded-full border border-border shadow-sm transition-transform hover:scale-110',
				isSelected(color) && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
			)}
		>
			{#if isSelected(color)}
				<Check class="size-4 text-white mix-blend-difference" />
			{/if}
		</button>
	{/each}

	<input
		type="color"
		value={hex}
		oninput={(event) => (hex = event.currentTarget.value)}
		title={m.color_custom()}
		aria-label={m.color_custom()}
		class="size-8 cursor-pointer rounded-full border bg-transparent p-0"
	/>
</div>
