<script lang="ts">
	import CatalogEditDialog from '#lib/components/settings/catalog-edit-dialog.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Support } from '#lib/types.js';

	let { support }: { support: Support } = $props();

	let weightG = $state(0);
</script>

<CatalogEditDialog
	id={support.id}
	name={support.name}
	title={m.support_edit_title({ name: support.name })}
	description={m.support_edit_description()}
	action="?/supportWeight"
	deleteAction="?/deleteSupport"
	errorMessage={() => m.err_weight_range({ max: 1000 })}
	onopen={() => (weightG = support.weightG)}
>
	{#snippet fields()}
		<Label for="support-weight-{support.id}">{m.support_weight()}</Label>
		<Input
			id="support-weight-{support.id}"
			name="weightG"
			type="number"
			step="0.1"
			min="0.1"
			max="1000"
			required
			bind:value={weightG}
			onfocus={(event) => event.currentTarget.select()}
		/>
	{/snippet}
</CatalogEditDialog>
