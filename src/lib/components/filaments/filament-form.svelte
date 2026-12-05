<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import AnimatedNumber from '#lib/components/animated-number.svelte';
	import ColorPicker from '#lib/components/filaments/color-picker.svelte';
	import NumberStepper from '#lib/components/number-stepper.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { MATERIALS, SLOT_CAPACITY } from '#lib/constants.js';
	import { m } from '#lib/paraglide/messages.js';
	import { filamentFormSchema } from '#lib/schemas/filament-form.js';
	import type { Brand, ColorPreset, CoreInventory, Support } from '#lib/types.js';

	let {
		initialForm,
		action,
		mode,
		filamentId,
		formId,
		showSubmit = true,
		brands,
		supports,
		colors,
		coreInventory,
		current,
		occupiedSlots = [],
		onSuccess
	}: {
		initialForm: SuperValidated<Infer<typeof filamentFormSchema>>;
		action: string;
		mode: 'create' | 'edit';
		filamentId?: number;
		formId?: string;
		showSubmit?: boolean;
		brands: Brand[];
		supports: Support[];
		colors: ColorPreset[];
		coreInventory: CoreInventory;
		current?: { supportId: number | null; hasCore: boolean };
		occupiedSlots?: { location: string; slot: number }[];
		onSuccess?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(initialForm, {
		validators: zod4Client(filamentFormSchema),
		resetForm: mode === 'create',
		onUpdated: ({ form }) => {
			if (!form.valid) return;
			toast.success(mode === 'create' ? m.filament_created() : m.saved());
			onSuccess?.();
		}
	});
	const { form: formData, enhance } = form;

	const brandItems = $derived([
		...brands.map((brand) => ({ value: String(brand.id), label: brand.name })),
		{ value: 'custom', label: m.brand_custom_option() }
	]);

	const supportItems = $derived([
		{ value: 'none', label: m.support_none(), disabled: false },
		...supports.map((support) => {
			const free = support.quantity - support.used;
			return {
				value: String(support.id),
				label: `${support.name} (${support.weightG} g) · ${m.inventory_available({ count: free })}`,
				disabled: free <= 0 && current?.supportId !== support.id
			};
		})
	]);

	const coreFree = $derived(coreInventory.total - coreInventory.used);
	const materialItems = MATERIALS.map((material) => ({ value: material, label: material }));
	// A device with no free slot left cannot be chosen
	const isFull = (location: keyof typeof SLOT_CAPACITY) =>
		SLOT_CAPACITY[location] > 0 &&
		occupiedSlots.filter((occupied) => occupied.location === location).length >=
			SLOT_CAPACITY[location];

	const locationItems = $derived(
		[
			{ value: 'buffer', label: m.loc_buffer() },
			{ value: 'ams', label: m.zone_ams() },
			{ value: 'storage', label: m.zone_storage() },
			{ value: 'sh01', label: m.zone_sh01() }
		].map((item) => {
			const full = isFull(item.value as keyof typeof SLOT_CAPACITY);
			return {
				...item,
				label: full ? m.loc_full({ name: item.label }) : item.label,
				disabled: full
			};
		})
	);

	// Slots of the chosen device, with the occupied ones disabled
	const slotCapacity = $derived(SLOT_CAPACITY[$formData.location]);
	const slotItems = $derived(
		Array.from({ length: slotCapacity }, (_, index) => {
			const n = index + 1;
			const taken = occupiedSlots.some(
				(occupied) => occupied.location === $formData.location && occupied.slot === n
			);
			return {
				value: String(n),
				label: taken ? m.slot_option_taken({ n }) : m.slot_label({ n }),
				disabled: taken
			};
		})
	);

	// Pick the first free slot when the location changes
	$effect(() => {
		if (mode !== 'create') return;
		if (slotCapacity === 0) {
			if ($formData.slot !== '') $formData.slot = '';
			return;
		}
		const current = slotItems.find((item) => item.value === $formData.slot);
		if (!current || current.disabled) {
			$formData.slot = slotItems.find((item) => !item.disabled)?.value ?? '';
		}
	});

	// Remaining filament = weighing minus the weight of the selected support
	const supportWeight = $derived(
		supports.find((support) => String(support.id) === $formData.supportId)?.weightG ?? 0
	);

	// A spool cannot weigh more than its filament plus its support
	const maxGross = $derived((Number($formData.initialWeightG) || 0) + supportWeight);

	const remainingG = $derived(
		Math.min(
			Number($formData.initialWeightG) || 0,
			Math.max(0, (Number($formData.grossWeightG) || 0) - supportWeight)
		)
	);
	const remainingPct = $derived(
		Number($formData.initialWeightG) > 0
			? Math.min(100, (remainingG / Number($formData.initialWeightG)) * 100)
			: 0
	);

	// Changing the support or the net weight can lower the maximum: the weighing follows
	$effect(() => {
		if (maxGross > 0 && Number($formData.grossWeightG) > maxGross) {
			$formData.grossWeightG = maxGross;
		}
	});

	// A spool core only makes sense on a support
	$effect(() => {
		if ($formData.supportId === 'none' && $formData.hasCore) $formData.hasCore = false;
	});
</script>

{#snippet optionalTag()}
	<span class="font-normal text-muted-foreground">({m.optional()})</span>
{/snippet}

<form novalidate method="POST" {action} use:enhance class="flex flex-col gap-6" id={formId}>
	{#if filamentId !== undefined}
		<input type="hidden" name="id" value={filamentId} />
	{/if}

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
					<Form.Label>{m.line()} {@render optionalTag()}</Form.Label>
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
					<Form.Label>{m.support()} {@render optionalTag()}</Form.Label>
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
								<Select.Item value={item.value} label={item.label} disabled={item.disabled}>
									{item.label}
								</Select.Item>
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

	<Form.Field {form} name="hasCore" class="rounded-md border p-3">
		<Form.Control>
			{#snippet children({ props })}
				<div class="flex items-center justify-between gap-4">
					<div class="flex min-w-0 flex-col gap-1">
						<div class="flex flex-wrap items-center gap-2">
							<Form.Label>{m.has_core()} {@render optionalTag()}</Form.Label>
							<Badge variant={coreFree > 0 ? 'secondary' : 'outline'}>
								{m.inventory_available({ count: coreFree })}
							</Badge>
						</div>
						<Form.Description>{m.has_core_description()}</Form.Description>
					</div>
					<Switch
						{...props}
						bind:checked={$formData.hasCore}
						disabled={$formData.supportId === 'none' || (coreFree <= 0 && !current?.hasCore)}
					/>
				</div>
			{/snippet}
		</Form.Control>
		<Form.FieldErrors />
	</Form.Field>

	{#if mode === 'create'}
		<div class="grid gap-4 sm:grid-cols-2">
			<Form.Field {form} name="location">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m.location()} {@render optionalTag()}</Form.Label>
						<Select.Root
							type="single"
							items={locationItems}
							bind:value={$formData.location}
							name={props.name}
						>
							<Select.Trigger {...props} class="w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each locationItems as item (item.value)}
									<Select.Item value={item.value} label={item.label} disabled={item.disabled}>
										{item.label}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>

			{#if slotCapacity > 0}
				<Form.Field {form} name="slot">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.slot()}</Form.Label>
							<Select.Root
								type="single"
								items={slotItems}
								bind:value={$formData.slot}
								name={props.name}
							>
								<Select.Trigger {...props} class="w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each slotItems as item (item.value)}
										<Select.Item value={item.value} label={item.label} disabled={item.disabled}>
											{item.label}
										</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			{/if}
		</div>
	{/if}

	<div class="divide-y rounded-md border">
		<Form.Field {form} name="initialWeightG" class="p-3">
			<Form.Control>
				{#snippet children({ props })}
					<div class="flex items-center justify-between gap-4">
						<Form.Label>{m.initial_weight()}</Form.Label>
						<NumberStepper
							{...props}
							bind:value={$formData.initialWeightG}
							min={1}
							max={10000}
							step={50}
						/>
					</div>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<Form.Field {form} name="grossWeightG" class="p-3">
			<Form.Control>
				{#snippet children({ props })}
					<div class="flex items-center justify-between gap-4">
						<div class="flex min-w-0 flex-col gap-1">
							<Form.Label>{m.gross_weight()}</Form.Label>
							<Form.Description>{m.gross_weight_hint()}</Form.Description>
						</div>
						<NumberStepper
							{...props}
							bind:value={$formData.grossWeightG}
							min={0}
							max={maxGross}
							step={10}
						/>
					</div>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<div class="flex flex-col gap-2 p-3">
			<div class="flex items-center justify-between text-sm">
				<span class="text-muted-foreground">{m.remaining()}</span>
				<span class="font-medium tabular-nums">
					<AnimatedNumber value={remainingG} /> g (<AnimatedNumber value={remainingPct} /> %)
				</span>
			</div>
			<Progress value={remainingPct} />
		</div>
	</div>

	{#if showSubmit}
		<div class="flex justify-end">
			<Button type="submit">{mode === 'create' ? m.add() : m.save()}</Button>
		</div>
	{/if}
</form>
