<script lang="ts">
	import { Check, Pipette } from '@lucide/svelte';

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

	// Perceived brightness, to pick a readable check mark color
	function isLight(value: string) {
		const r = parseInt(value.slice(1, 3), 16);
		const g = parseInt(value.slice(3, 5), 16);
		const b = parseInt(value.slice(5, 7), 16);
		return (r * 299 + g * 587 + b * 114) / 1000 > 160;
	}

	function select(color: ColorPreset) {
		hex = color.hex;
		name = color.name;
	}
</script>

<input type="hidden" name={inputName} value={hex} />

<div class="flex flex-col gap-3">
	<div class="flex items-center gap-2 text-sm">
		<span
			class="size-5 rounded-full ring-1 ring-foreground/20 ring-inset"
			style:background-color={hex}
		></span>
		<span class="font-medium">{selectedPreset?.name ?? m.color_custom()}</span>
		<code class="text-xs text-muted-foreground uppercase">{hex}</code>
	</div>

	<div class="grid grid-cols-[repeat(auto-fill,2.5rem)] gap-2" role="group" aria-label={m.color()}>
		{#each colors as color (color.id)}
			<button
				type="button"
				title={color.name}
				aria-label={color.name}
				aria-pressed={isSelected(color)}
				onclick={() => select(color)}
				style:background-color={color.hex}
				class={cn(
					'flex size-10 items-center justify-center rounded-lg ring-1 ring-foreground/15 transition-transform ring-inset hover:scale-105',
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
				'relative flex size-10 cursor-pointer items-center justify-center rounded-lg ring-1 ring-foreground/15 transition-transform ring-inset hover:scale-105',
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
