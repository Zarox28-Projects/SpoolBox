<script lang="ts">
	import { Check, Pipette } from '@lucide/svelte';

	import { colorLabel } from '#lib/color-names.js';
	import { isLight } from '#lib/color.js';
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
	const selectedPreset = $derived(colors.find(isSelected));

	const rainbow = 'conic-gradient(from 0deg, red, yellow, lime, cyan, blue, magenta, red)';

	// Picking a swatch fills the color name in the current language
	function select(color: ColorPreset) {
		hex = color.hex;
		name = colorLabel(color.name);
	}
</script>

<input type="hidden" name={inputName} value={hex} />

<div class="flex flex-col gap-3">
	<div class="flex items-center gap-2 text-sm">
		<span
			class="size-5 rounded-full ring-1 ring-foreground/20 ring-inset"
			style:background-color={hex}
		></span>
		<span class="font-medium">
			{selectedPreset ? colorLabel(selectedPreset.name) : m.color_custom()}
		</span>
		<code class="text-xs text-muted-foreground uppercase">{hex}</code>
	</div>

	<!-- The columns stretch to fill the row, and the swatches stay square -->
	<div
		class="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2"
		role="group"
		aria-label={m.color()}
	>
		{#each colors as color (color.id)}
			<button
				type="button"
				title={colorLabel(color.name)}
				aria-label={colorLabel(color.name)}
				aria-pressed={isSelected(color)}
				onclick={() => select(color)}
				style:background-color={color.hex}
				class={cn(
					'flex aspect-square w-full items-center justify-center rounded-lg ring-1 ring-foreground/15 transition-transform ring-inset hover:scale-105',
					isSelected(color) && 'scale-105 outline-2 outline-offset-2 outline-primary'
				)}
			>
				{#if isSelected(color)}
					<Check class={cn('size-5', isLight(color.hex) ? 'text-black/70' : 'text-white')} />
				{/if}
			</button>
		{/each}

		<label
			title={m.color_custom()}
			style:background={selectedPreset ? rainbow : hex}
			class={cn(
				'relative flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg ring-1 ring-foreground/15 transition-transform ring-inset hover:scale-105',
				!selectedPreset && 'scale-105 outline-2 outline-offset-2 outline-primary'
			)}
		>
			<Pipette class="size-5 text-white drop-shadow-[0_1px_2px_rgb(0_0_0/0.6)]" />
			<input
				type="color"
				value={hex}
				oninput={(event) => (hex = event.currentTarget.value)}
				aria-label={m.color_custom()}
				class="absolute inset-0 size-full cursor-pointer opacity-0"
			/>
		</label>
	</div>
</div>
