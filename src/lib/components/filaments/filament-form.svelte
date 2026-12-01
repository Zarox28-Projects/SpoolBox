<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import ColorPicker from '#lib/components/filaments/color-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { MATERIALS } from '#lib/constants.js';
	import { m } from '#lib/paraglide/messages.js';
	import { filamentFormSchema } from '#lib/schemas/filament-form.js';
	import type { Brand, ColorPreset, Support } from '#lib/types.js';

	let {
		initialForm,
		action,
		mode,
		brands,
		supports,
		colors
	}: {
		initialForm: SuperValidated<Infer<typeof filamentFormSchema>>;
		action: string;
		mode: 'create' | 'edit';
		brands: Brand[];
		supports: Support[];
		colors: ColorPreset[];
	} = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(initialForm, {
		validators: zod4Client(filamentFormSchema),
		resetForm: mode === 'create',
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(mode === 'create' ? m.filament_created() : m.saved());
		}
	});
	const { form: formData, enhance } = form;

	const brandItems = $derived([
		...brands.map((brand) => ({ value: String(brand.id), label: brand.name })),
		{ value: 'custom', label: m.brand_custom_option() }
	]);
	const supportItems = $derived([
		{ value: 'none', label: m.support_none() },
		...supports.map((support) => ({
			value: String(support.id),
			label: `${support.name} (${support.weightG} g)`
		}))
	]);
	const materialItems = MATERIALS.map((material) => ({ value: material, label: material }));

	// Remaining filament = weighing minus the weight of the selected support
	const supportWeight = $derived(
		supports.find((support) => String(support.id) === $formData.supportId)?.weightG ?? 0
	);
	const remainingG = $derived(Math.max(0, (Number($formData.grossWeightG) || 0) - supportWeight));
	const remainingPct = $derived(
		Number($formData.initialWeightG) > 0
			? Math.min(100, (remainingG / Number($formData.initialWeightG)) * 100)
			: 0
	);

	// A spool core only makes sense on a support
	$effect(() => {
		if ($formData.supportId === 'none' && $formData.hasCore) $formData.hasCore = false;
	});
</script>

<form method="POST" {action} use:enhance>
	<Card.Root>
		<Card.Content class="flex flex-col gap-6">
			<div class="grid gap-4 sm:grid-cols-2">
				<Form.Field {form} name="brand">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.brand()}</Form.Label>
							<Select.Root
								type="single"
								items={brandItems}
								bind:value={$formData.brand}
								name={props.name}
							>
								<Select.Trigger {...props} class="w-full">
									<Select.Value placeholder={m.brand_select_placeholder()} />
								</Select.Trigger>
								<Select.Content>
									{#each brandItems as item (item.value)}
										<Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				{#if $formData.brand === 'custom'}
					<Form.Field {form} name="customBrand">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>{m.custom_brand_name()}</Form.Label>
								<Input {...props} bind:value={$formData.customBrand} autocomplete="off" />
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>
				{/if}

				<Form.Field {form} name="material">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.material()}</Form.Label>
							<Select.Root
								type="single"
								items={materialItems}
								bind:value={$formData.material}
								name={props.name}
							>
								<Select.Trigger {...props} class="w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each materialItems as item (item.value)}
										<Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field {form} name="line">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.line()}</Form.Label>
							<Input
								{...props}
								bind:value={$formData.line}
								placeholder={m.line_placeholder()}
								autocomplete="off"
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</div>

			<div class="flex flex-col gap-4">
				<Form.Field {form} name="colorHex">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.color()}</Form.Label>
							<ColorPicker
								{colors}
								inputName={props.name}
								bind:hex={$formData.colorHex}
								bind:name={$formData.colorName}
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field {form} name="colorName">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.color_name()}</Form.Label>
							<Input {...props} bind:value={$formData.colorName} autocomplete="off" />
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<Form.Field {form} name="supportId">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.support()}</Form.Label>
							<Select.Root
								type="single"
								items={supportItems}
								bind:value={$formData.supportId}
								name={props.name}
							>
								<Select.Trigger {...props} class="w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each supportItems as item (item.value)}
										<Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field {form} name="addedOn">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.added_on()}</Form.Label>
							<Input {...props} type="date" bind:value={$formData.addedOn} />
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</div>

			<Form.Field
				{form}
				name="hasCore"
				orientation="horizontal"
				class="items-center rounded-md border p-3"
			>
				<Form.Control>
					{#snippet children({ props })}
						<Field.Content class="gap-1">
							<Form.Label>{m.has_core()}</Form.Label>
							<Form.Description>{m.has_core_description()}</Form.Description>
							<Form.FieldErrors />
						</Field.Content>
						<Switch
							{...props}
							bind:checked={$formData.hasCore}
							disabled={$formData.supportId === 'none'}
						/>
					{/snippet}
				</Form.Control>
			</Form.Field>

			<div class="grid gap-4 sm:grid-cols-2">
				<Form.Field {form} name="initialWeightG">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.initial_weight()}</Form.Label>
							<Input
								{...props}
								type="number"
								min="1"
								step="1"
								bind:value={$formData.initialWeightG}
								onfocus={(event) => event.currentTarget.select()}
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field {form} name="grossWeightG">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.gross_weight()}</Form.Label>
							<Input
								{...props}
								type="number"
								min="0"
								step="0.1"
								bind:value={$formData.grossWeightG}
								onfocus={(event) => event.currentTarget.select()}
							/>
						{/snippet}
					</Form.Control>
					<Form.Description>{m.gross_weight_hint()}</Form.Description>
					<Form.FieldErrors />
				</Form.Field>
			</div>

			<div class="flex flex-col gap-2 rounded-md border p-3">
				<div class="flex items-center justify-between text-sm">
					<span class="text-muted-foreground">{m.remaining()}</span>
					<span class="font-medium">
						{m.remaining_value({
							grams: Math.round(remainingG),
							percent: Math.round(remainingPct)
						})}
					</span>
				</div>
				<Progress value={remainingPct} />
			</div>
		</Card.Content>

		<Card.Footer class="justify-end">
			<Button type="submit">{mode === 'create' ? m.add() : m.save()}</Button>
		</Card.Footer>
	</Card.Root>
</form>
