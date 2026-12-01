<script lang="ts">
	import { defaults } from 'sveltekit-superforms';
	import { zod4 } from 'sveltekit-superforms/adapters';

	import FilamentForm from '#lib/components/filaments/filament-form.svelte';
	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { filamentFormSchema } from '#lib/schemas/filament-form.js';
	import type { Brand, ColorPreset, Filament, Support } from '#lib/types.js';

	let {
		filament = $bindable(),
		brands,
		supports,
		colors
	}: {
		filament: Filament | null;
		brands: Brand[];
		supports: Support[];
		colors: ColorPreset[];
	} = $props();

	const label = $derived(
		filament ? `${filament.brandName} ${filament.material} ${filament.colorName}` : ''
	);

	const initialForm = $derived(
		filament
			? defaults(
					{
						brand: String(filament.brandId),
						customBrand: '',
						material: filament.material,
						line: filament.line,
						colorName: filament.colorName,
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
	<Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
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
					{brands}
					{supports}
					{colors}
					onSuccess={() => (filament = null)}
				/>
			{/key}

			<div class="border-t pt-4">
				<DeleteConfirm action="?/delete" id={filament.id} name={label} />
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
