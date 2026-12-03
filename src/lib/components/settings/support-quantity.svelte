<script lang="ts">
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Support } from '#lib/types.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let { support }: { support: Support } = $props();

	// Writable derived: follows the server value, but keeps what the user is typing
	let value = $derived(support.quantity);
	let form: HTMLFormElement | undefined = $state();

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

<form bind:this={form} method="POST" action="?/quantity" use:enhance={handleSubmit}>
	<input type="hidden" name="id" value={support.id} />
	<Input
		type="number"
		name="quantity"
		min="0"
		max="999"
		bind:value
		onchange={() => form?.requestSubmit()}
		onfocus={(event) => event.currentTarget.select()}
		aria-label={m.inventory_quantity()}
		class="h-8 w-20"
	/>
</form>
