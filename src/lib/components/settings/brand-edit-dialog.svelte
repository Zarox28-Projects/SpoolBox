<script lang="ts">
	import CatalogEditDialog from '#lib/components/settings/catalog-edit-dialog.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Brand } from '#lib/types.js';

	let { brand }: { brand: Brand } = $props();

	let name = $state('');
</script>

<CatalogEditDialog
	id={brand.id}
	name={brand.name}
	title={m.brand_edit_title({ name: brand.name })}
	description={m.brand_edit_description()}
	action="?/renameBrand"
	deleteAction="?/deleteBrand"
	errorMessage={(error) => (error === 'taken' ? m.err_name_taken() : m.err_required())}
	onopen={() => (name = brand.name)}
>
	{#snippet fields()}
		<Label for="brand-name-{brand.id}">{m.brand_name()}</Label>
		<Input
			id="brand-name-{brand.id}"
			name="name"
			required
			maxlength={50}
			autocomplete="off"
			bind:value={name}
			onfocus={(event) => event.currentTarget.select()}
		/>
	{/snippet}
</CatalogEditDialog>
