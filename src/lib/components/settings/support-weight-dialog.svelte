<script lang="ts">
	import { Pencil } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let { id, name, weightG }: { id: number; name: string; weightG: number } = $props();

	let open = $state(false);
	let value = $state(0);

	function show() {
		value = weightG;
		open = true;
	}

	const handleSubmit: SubmitFunction =
		() =>
		async ({ result, update }) => {
			if (result.type === 'failure') {
				toast.error(m.err_weight_range({ max: 1000 }));
				return;
			}
			open = false;
			toast.success(m.saved());
			await update({ reset: false });
		};
</script>

<Button
	type="button"
	variant="outline"
	size="icon-sm"
	onclick={show}
	aria-label={m.edit()}
	title={m.edit()}
>
	<Pencil />
</Button>

<Dialog.Root bind:open>
	<Dialog.Content>
		<form method="POST" action="?/supportWeight" use:enhance={handleSubmit} class="grid gap-4">
			<Dialog.Header>
				<Dialog.Title>{m.support_edit_title({ name })}</Dialog.Title>
				<Dialog.Description>{m.support_edit_description()}</Dialog.Description>
			</Dialog.Header>

			<input type="hidden" name="id" value={id} />
			<div class="grid gap-2">
				<Label for="support-weight-{id}">{m.support_weight()}</Label>
				<Input
					id="support-weight-{id}"
					name="weightG"
					type="number"
					step="0.1"
					min="0.1"
					max="1000"
					required
					bind:value
					onfocus={(event) => event.currentTarget.select()}
				/>
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.cancel()}
				</Button>
				<Button type="submit">{m.save()}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
