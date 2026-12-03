<script lang="ts">
	import { Database, Download, Upload } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	import { invalidateAll } from '$app/navigation';

	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { backupSchema, type Backup } from '#lib/schemas/backup.js';

	let { counts }: { counts: { filaments: number; brands: number; supports: number } } = $props();

	let fileInput: HTMLInputElement | undefined = $state();
	// The checked file waiting for the user's confirmation
	let pending = $state<Backup | null>(null);
	let busy = $state(false);

	const dateFormat = $derived(
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' })
	);

	async function handleFile(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		// Reset, so that choosing the same file again fires a new change event
		event.currentTarget.value = '';
		if (!file) return;

		try {
			const parsed = backupSchema.safeParse(JSON.parse(await file.text()));
			if (!parsed.success) {
				const issue = parsed.error.issues[0];
				toast.error(m.import_invalid(), {
					description: `${issue.path.join('.') || 'file'}: ${issue.message}`
				});
				return;
			}
			pending = parsed.data;
		} catch {
			toast.error(m.import_invalid());
		}
	}

	async function confirmImport() {
		if (!pending) return;

		// Captured, then cleared at once: this is what closes the dialog
		const backup = pending;
		pending = null;

		busy = true;
		try {
			const response = await fetch('/api/import', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(backup)
			});
			if (!response.ok) throw new Error(`Import failed with status ${response.status}`);

			toast.success(m.import_done());
			await invalidateAll();
		} catch {
			toast.error(m.import_failed());
		} finally {
			busy = false;
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2">
			<Database class="size-4 text-primary" />
			{m.data_title()}
		</Card.Title>
		<Card.Description>{m.data_description()}</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-wrap gap-2">
		<a href="/api/export" download class={buttonVariants({ variant: 'outline' })}>
			<Download />
			{m.export_button()}
		</a>
		<Button variant="outline" onclick={() => fileInput?.click()} disabled={busy}>
			<Upload />
			{m.import_button()}
		</Button>
		<input
			bind:this={fileInput}
			type="file"
			accept="application/json,.json"
			class="hidden"
			onchange={handleFile}
		/>
	</Card.Content>
</Card.Root>

<AlertDialog.Root
	open={pending !== null}
	onOpenChange={(open) => {
		if (!open) pending = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.import_confirm_title()}</AlertDialog.Title>
			<AlertDialog.Description class="flex flex-col gap-2">
				{#if pending}
					<span>
						{m.import_file_summary({
							date: dateFormat.format(new Date(pending.exportedAt)),
							filaments: pending.data.filaments.length,
							brands: pending.data.brands.length,
							supports: pending.data.supports.length
						})}
					</span>
				{/if}
				<span>{m.import_confirm_description(counts)}</span>
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.cancel()}</AlertDialog.Cancel>
			<AlertDialog.Action
				class={buttonVariants({ variant: 'destructive' })}
				onclick={confirmImport}
			>
				{m.import_confirm_action()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
