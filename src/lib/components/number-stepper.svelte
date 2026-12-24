<script lang="ts">
	import { Minus, Plus } from '@lucide/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	// `files` is left out: the shadcn Input only accepts it for file inputs
	type Props = Omit<HTMLInputAttributes, 'value' | 'type' | 'min' | 'max' | 'step' | 'files'> & {
		value: number;
		min?: number;
		max?: number;
		step?: number;
		// Called when the user changes the value, even to the same one it had
		onedit?: () => void;
	};

	let {
		value = $bindable(),
		min = 0,
		max = 99999,
		step = 1,
		onedit,
		class: className,
		...rest
	}: Props = $props();

	// Rounded to avoid float noise such as 0.1 + 0.2
	function change(delta: number) {
		const current = Number.isFinite(value) ? value : 0;
		value = Math.min(max, Math.max(min, Math.round((current + delta) * 100) / 100));
		onedit?.();
	}

	// A typed value outside the bounds is brought back inside them once the field is left
	function clamp() {
		if (!Number.isFinite(value)) return;
		value = Math.min(max, Math.max(min, value));
	}
</script>

<div class="inline-flex w-fit shrink-0 items-center gap-1">
	<Button
		type="button"
		variant="outline"
		size="icon"
		onclick={() => change(-step)}
		disabled={Number.isFinite(value) && value <= min}
		aria-label={m.decrease()}
		title={m.decrease()}
	>
		<Minus />
	</Button>

	<Input
		{...rest}
		type="number"
		bind:value
		{min}
		{max}
		{step}
		oninput={() => onedit?.()}
		onchange={clamp}
		onfocus={(event) => event.currentTarget.select()}
		class={cn(
			'w-24 flex-none text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
			className
		)}
	/>

	<Button
		type="button"
		variant="outline"
		size="icon"
		onclick={() => change(step)}
		disabled={Number.isFinite(value) && value >= max}
		aria-label={m.increase()}
		title={m.increase()}
	>
		<Plus />
	</Button>
</div>
