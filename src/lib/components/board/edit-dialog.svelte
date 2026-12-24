<script lang="ts">
	import { defaults } from 'sveltekit-superforms';
	import { zod4 } from 'sveltekit-superforms/adapters';

	import { colorLabel } from '#lib/color-names.js';
	import FilamentForm from '#lib/components/filaments/filament-form.svelte';
	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { filamentFormSchema } from '#lib/schemas/filament-form.js';
	import type { Brand, ColorPreset, CoreInventory, Filament, Support } from '#lib/types.js';

	let {
		filament = $bindable(),
		brands,
		supports,
		colors,
		coreInventory
	}: {
		filament: Filament | null;
		brands: Brand[];
		supports: Support[];
		colors: ColorPreset[];
		coreInventory: CoreInventory;
	} = $props();

	// Links the Save button, placed outside the form, to the form itself
	const FORM_ID = 'edit-filament-form';

	const label = $derived(
		filament ? `${filament.brandName} ${filament.material} ${colorLabel(filament.colorName)}` : ''
	);

	const initialForm = $derived(
		filament
			? defaults(
					{
						brand: String(filament.brandId),
						customBrand: '',
						material: filament.material,
						line: filament.line,
						// Shown in the current language; saving turns it back into the canonical name
						colorName: colorLabel(filament.colorName),
						colorHex: filament.colorHex,
						supportId: filament.supportId === null ? 'none' : String(filament.supportId),
						hasCore: filament.hasCore,
						addedOn: filament.addedOn,
						initialWeightG: filament.initialWeightG,
						grossWeightG: filament.grossWeightG,
						location: filament.location,
						slot: filament.slot === null ? '' : String(filament.slot)
					},
					zod4(filamentFormSchema)
				)
			: null
	);
</script>

<Dialog.Root
	open={filament !== null}
	onOpenChange={(open) => {
		if (!open) filament = null;
	}}
>
	<Dialog.Content class="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-2xl">
		{#if filament && initialForm}
			<Dialog.Header>
				<Dialog.Title>{m.filament_edit_title()}</Dialog.Title>
				<Dialog.Description>{label}</Dialog.Description>
			</Dialog.Header>

			{#key filament.id}
				<FilamentForm
					{initialForm}
					action="?/save"
					mode="edit"
					filamentId={filament.id}
					formId={FORM_ID}
					showSubmit={false}
					{brands}
					{supports}
					{colors}
					{coreInventory}
					current={{ supportId: filament.supportId, hasCore: filament.hasCore }}
					weighedOn={filament.weighedOn}
					onSuccess={() => (filament = null)}
				/>
			{/key}

			<div class="flex items-center justify-between gap-2 border-t pt-4">
				<DeleteConfirm action="?/delete" id={filament.id} name={label} size="default" />
				<Button type="submit" form={FORM_ID}>{m.save()}</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
