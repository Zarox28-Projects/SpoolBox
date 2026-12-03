<script lang="ts">
	import { Minus, Plus } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Support } from '#lib/types.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let { support }: { support: Support } = $props();

	// Writable derived: shows the new quantity immediately, then follows the server value
	let value = $derived(support.quantity);
	let form: HTMLFormElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;

	// Several clicks in a row are sent as a single request; the quantity cannot go below the
	// number of supports in use
	function change(delta: number) {
		value = Math.min(999, Math.max(support.used, value + delta));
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
				value = support.quantity;
				return;
			}
			await update({ reset: false });
		};
</script>

<form
	bind:this={form}
	method="POST"
	action="?/quantity"
	use:enhance={handleSubmit}
	class="flex items-center gap-1"
>
	<input type="hidden" name="id" value={support.id} />
	<input type="hidden" name="quantity" {value} />

	<Button
		type="button"
		variant="outline"
		size="icon"
		class="size-8"
		onclick={() => change(-1)}
		disabled={value <= support.used}
		aria-label={m.inventory_decrease()}
		title={m.inventory_decrease()}
	>
		<Minus class="size-3.5" />
	</Button>
	<span class="w-9 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
	<Button
		type="button"
		variant="outline"
		size="icon"
		class="size-8"
		onclick={() => change(1)}
		disabled={value >= 999}
		aria-label={m.inventory_increase()}
		title={m.inventory_increase()}
	>
		<Plus class="size-3.5" />
	</Button>
</form>
