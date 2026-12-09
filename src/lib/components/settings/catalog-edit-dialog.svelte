<script lang="ts">
	import { Pencil } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let {
		id,
		name,
		title,
		description,
		action,
		deleteAction,
		errorMessage,
		onopen,
		fields
	}: {
		id: number;
		// Shown in the delete confirmation
		name: string;
		title: string;
		description: string;
		// Form action that saves the fields
		action: string;
		deleteAction: string;
		// Message shown when the server refuses the values, from its error code
		errorMessage: (error: string | undefined) => string;
		// Called when the dialog opens, to put the current values back in the fields
		onopen: () => void;
		fields: Snippet;
	} = $props();

	const formId = $derived(`edit-${action.replace('?/', '')}-${id}`);
	let open = $state(false);

	function show() {
		onopen();
		open = true;
	}

	const handleSubmit: SubmitFunction =
		() =>
		async ({ result, update }) => {
			if (result.type === 'failure') {
				const code = result.data?.error;
				toast.error(errorMessage(typeof code === 'string' ? code : undefined));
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
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description>{description}</Dialog.Description>
		</Dialog.Header>

		<form id={formId} method="POST" {action} use:enhance={handleSubmit} class="grid gap-2">
			<input type="hidden" name="id" value={id} />
			{@render fields()}
		</form>

		<div class="flex items-center justify-between gap-2 border-t pt-4">
			<DeleteConfirm action={deleteAction} {id} {name} size="default" />
			<Button type="submit" form={formId}>{m.save()}</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
