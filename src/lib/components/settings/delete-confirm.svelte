<script lang="ts">
	import { toast } from 'svelte-sonner';

	import { enhance } from '$app/forms';

	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	// Derived from enhance itself, so it cannot drift from the framework's type
	type SubmitFunction = NonNullable<Parameters<typeof enhance>[1]>;

	let {
		action,
		id,
		name,
		size = 'sm'
	}: { action: string; id: number; name: string; size?: 'sm' | 'default' } = $props();

	let form: HTMLFormElement | undefined = $state();

	// A catalog item still used by a filament cannot be deleted
	const handleSubmit: SubmitFunction =
		() =>
		async ({ result, update }) => {
			if (result.type === 'failure' && result.data?.error === 'in-use') {
				toast.error(m.catalog_in_use());
				return;
			}
			await update();
		};
</script>

<form bind:this={form} method="POST" {action} use:enhance={handleSubmit} class="hidden">
	<input type="hidden" name="id" value={id} />
</form>

<AlertDialog.Root>
	<AlertDialog.Trigger
		class={cn(
			buttonVariants({ variant: 'outline', size }),
			'border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive'
		)}
	>
		{m.delete()}
	</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.confirm_delete_title({ name })}</AlertDialog.Title>
			<AlertDialog.Description>{m.confirm_delete_description()}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.cancel()}</AlertDialog.Cancel>
			<AlertDialog.Action
				class={buttonVariants({ variant: 'destructive' })}
				onclick={() => form?.requestSubmit()}
			>
				{m.delete()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
