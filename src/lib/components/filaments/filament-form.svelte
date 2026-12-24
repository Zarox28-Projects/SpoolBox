<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import AnimatedNumber from '#lib/components/animated-number.svelte';
	import ColorPicker from '#lib/components/filaments/color-picker.svelte';
	import NumberStepper from '#lib/components/number-stepper.svelte';
	import SelectField from '#lib/components/select-field.svelte';
	import SubmitButton from '#lib/components/submit-button.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { MATERIALS, MAX_SPOOLS_PER_ADD, SLOT_CAPACITY } from '#lib/constants.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { filamentFormSchema } from '#lib/schemas/filament-form.js';
	import type { Brand, ColorPreset, CoreInventory, Support } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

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
		weighedOn,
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
		// Date of the last weighing, shown when editing
		weighedOn?: string;
		occupiedSlots?: { location: string; slot: number }[];
		onSuccess?: () => void;
	} = $props();

	// What the batch being submitted will do, for the confirmation message
	let submittedCount = 1;
	let submittedOverflow = 0;

	// svelte-ignore state_referenced_locally
	const form = superForm(initialForm, {
		validators: zod4Client(filamentFormSchema),
		resetForm: mode === 'create',
		onSubmit: ({ formData }) => {
			submittedCount = Number(formData.get('quantity')) || 1;
			submittedOverflow = overflowCount;
		},
		onUpdated: ({ form }) => {
			if (!form.valid) return;
			if (mode === 'edit') toast.success(m.saved());
			else toast.success(createdMessage());
			onSuccess?.();
		}
	});
	const { form: formData, enhance, delayed, submitting } = form;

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

	// Using the weight field counts as a weighing, even when the weight ends up the same
	// (a spool still closed weighs the same each time): nothing else in the form would tell
	function markWeighed() {
		if (mode === 'edit') $formData.weighedToday = true;
	}

	// The date of the last weighing, or today once the weight field has been used
	const weighedLabel = $derived.by(() => {
		if (!weighedOn) return '';
		const day = $formData.weighedToday ? new Date() : new Date(`${weighedOn}T00:00:00`);
		return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(day);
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

	function createdMessage(): string {
		if (submittedCount === 1) return m.filament_created();
		return submittedOverflow > 0
			? m.filaments_created_overflow({ count: submittedCount, buffer: submittedOverflow })
			: m.filaments_created({ count: submittedCount });
	}

	// A slot holds a single spool: the batch fills the free slots of the chosen device and the rest
	// goes to the buffer. A place without slots takes them all.
	const freeSlots = $derived(slotItems.filter((item) => !item.disabled).length);
	const overflowCount = $derived(
		slotCapacity > 0 ? Math.max(0, (Number($formData.quantity) || 1) - freeSlots) : 0
	);
	const locationLabel = $derived(
		locationItems.find((item) => item.value === $formData.location)?.label ?? ''
	);

	// Every spool of the batch needs its own support and core, so the stock caps the quantity
	const maxQuantity = $derived.by(() => {
		let max = MAX_SPOOLS_PER_ADD;
		const support = supports.find((item) => String(item.id) === $formData.supportId);
		if (support) max = Math.min(max, Math.max(1, support.quantity - support.used));
		if ($formData.hasCore) max = Math.min(max, Math.max(1, coreFree));
		return max;
	});

	$effect(() => {
		if (mode === 'create' && Number($formData.quantity) > maxQuantity) {
			$formData.quantity = maxQuantity;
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
		{#if $formData.weighedToday}
			<input type="hidden" name="weighedToday" value="true" />
		{/if}
	{/if}

	<div class="grid gap-4 sm:grid-cols-2">
		<SelectField
			{form}
			name="brand"
			label={m.brand()}
			items={brandItems}
			placeholder={m.brand_select_placeholder()}
			bind:value={$formData.brand}
		/>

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

		<SelectField
			{form}
			name="material"
			label={m.material()}
			items={materialItems}
			bind:value={$formData.material}
		/>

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
		<SelectField
			{form}
			name="supportId"
			label={m.support()}
			optional
			items={supportItems}
			bind:value={$formData.supportId}
		/>

		<Form.Field {form} name="addedOn">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m.added_on()}</Form.Label>
					<!-- iOS gives a native date input its own width and height, which pushed it out of the card:
						appearance-none lets it follow the size of the other fields -->
					<Input
						{...props}
						type="date"
						class="max-w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
						bind:value={$formData.addedOn}
					/>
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
			<SelectField
				{form}
				name="location"
				label={m.location()}
				optional
				items={locationItems}
				bind:value={$formData.location}
			/>

			{#if slotCapacity > 0}
				<SelectField
					{form}
					name="slot"
					label={m.slot()}
					items={slotItems}
					bind:value={$formData.slot}
				/>
			{/if}
		</div>
	{/if}

	<div class="divide-y rounded-md border">
		{#if mode === 'create'}
			<Form.Field {form} name="quantity" class="p-3">
				<Form.Control>
					{#snippet children({ props })}
						<div class="flex items-center justify-between gap-4">
							<div class="flex min-w-0 flex-col gap-1">
								<Form.Label>{m.quantity()}</Form.Label>
								<Form.Description
									class={cn(overflowCount > 0 && 'text-amber-600 dark:text-amber-400')}
								>
									{#if overflowCount > 0}
										{m.quantity_overflow({
											location: locationLabel,
											fit: freeSlots,
											count: $formData.quantity
										})}
									{:else}
										{m.quantity_hint()}
									{/if}
								</Form.Description>
							</div>
							<NumberStepper
								{...props}
								bind:value={$formData.quantity}
								min={1}
								max={maxQuantity}
								step={1}
							/>
						</div>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		{/if}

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
							{#if weighedOn}
								<span class="text-xs text-muted-foreground">
									{m.last_weighed({ date: weighedLabel })}
								</span>
							{/if}
						</div>
						<NumberStepper
							{...props}
							bind:value={$formData.grossWeightG}
							min={0}
							max={maxGross}
							step={10}
							onedit={markWeighed}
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
			{#if showSubmit}
				<div class="flex justify-end">
					<SubmitButton loading={$delayed} disabled={$submitting}>
						{mode === 'create' ? m.add() : m.save()}
					</SubmitButton>
				</div>
			{/if}
		</div>
	{/if}
</form>
