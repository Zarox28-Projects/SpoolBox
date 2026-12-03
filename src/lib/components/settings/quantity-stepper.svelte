<script lang="ts">
	import { Minus, Plus } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let {
		action,
		value = $bindable(),
		saved,
		min = 0,
		fields = {}
	}: {
		action: string;
		// Shown immediately and shared with the parent, which can display it too
		value: number;
		// The value last saved on the server, restored if saving fails
		saved: number;
		// The number currently in use: the quantity cannot go below it
		min?: number;
		// Extra values posted with the quantity, such as the id of the item
		fields?: Record<string, string | number>;
	} = $props();

	let form: HTMLFormElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;

	// Several clicks in a row are sent as a single request
	function change(delta: number) {
		value = Math.min(999, Math.max(min, value + delta));
		clearTimeout(timer);
		timer = setTimeout(() => form?.requestSubmit(), 400);
	}

	$effect(() => () => clearTimeout(timer));

	const handleSubmit: SubmitFunction =
		() =>
		async ({ result, update }) => {
			if (result.type === 'failure') {
				toast.error(
					result.data?.error === 'below-usage'
						? m.err_quantity_below_usage()
						: m.err_invalid_number()
				);
				value = saved;
				return;
			}
			await update({ reset: false });
		};
</script>

<form
	bind:this={form}
	method="POST"
	{action}
	use:enhance={handleSubmit}
	class="inline-flex h-8 items-stretch overflow-hidden rounded-lg border border-input bg-transparent dark:bg-input/30"
>
	{#each Object.entries(fields) as [name, fieldValue] (name)}
		<input type="hidden" {name} value={fieldValue} />
	{/each}
	<input type="hidden" name="quantity" {value} />

	<Button
		type="button"
		variant="ghost"
		class="h-full w-8 rounded-none"
		onclick={() => change(-1)}
		disabled={value <= min}
		aria-label={m.inventory_decrease()}
		title={m.inventory_decrease()}
	>
		<Minus class="size-4" />
	</Button>
	<span
		class="flex w-10 items-center justify-center border-x text-sm font-medium tabular-nums"
		aria-live="polite"
	>
		{value}
	</span>
	<Button
		type="button"
		variant="ghost"
		class="h-full w-8 rounded-none"
		onclick={() => change(1)}
		disabled={value >= 999}
		aria-label={m.inventory_increase()}
		title={m.inventory_increase()}
	>
		<Plus class="size-4" />
	</Button>
</form>
