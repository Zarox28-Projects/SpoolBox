<script lang="ts">
	import { BellRing, Database, Disc3, Droplets, ShieldCheck, Tag, UserRound } from '@lucide/svelte';
	import type { Component } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import AccountCard from '#lib/components/settings/account-card.svelte';
	import DataCard from '#lib/components/settings/data-card.svelte';
	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import ItemList from '#lib/components/settings/item-list.svelte';
	import OidcCard from '#lib/components/settings/oidc-card.svelte';
	import QuantityStepper from '#lib/components/settings/quantity-stepper.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import SettingsNav from '#lib/components/settings/settings-nav.svelte';
	import SupportRow from '#lib/components/settings/support-row.svelte';
	import SubmitButton from '#lib/components/submit-button.svelte';
	import TextField from '#lib/components/text-field.svelte';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { brandInputSchema, lowStockSchema, supportInputSchema } from '#lib/schemas/catalog.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type SectionId = 'account' | 'sso' | 'catalog' | 'alerts' | 'data';

	const sections: { id: SectionId; label: string; icon: Component<{ class?: string }> }[] = [
		{ id: 'account', label: m.settings_section_account(), icon: UserRound },
		{ id: 'sso', label: m.settings_section_sso(), icon: ShieldCheck },
		{ id: 'catalog', label: m.settings_section_catalog(), icon: Tag },
		{ id: 'alerts', label: m.settings_section_alerts(), icon: BellRing },
		{ id: 'data', label: m.settings_section_data(), icon: Database }
	];

	let active = $state<SectionId>('account');

	// Writable derived: the "used / total" text follows the stepper at once
	let coreTotal = $derived(data.coreInventory.total);

	// svelte-ignore state_referenced_locally
	const brandForm = superForm(data.brandForm, {
		validators: zod4Client(brandInputSchema),
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.brand_added());
		}
	});
	const {
		form: brandData,
		enhance: brandEnhance,
		delayed: brandDelayed,
		submitting: brandSubmitting
	} = brandForm;

	// svelte-ignore state_referenced_locally
	const supportForm = superForm(data.supportForm, {
		validators: zod4Client(supportInputSchema),
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.support_added());
		}
	});
	const {
		form: supportData,
		enhance: supportEnhance,
		delayed: supportDelayed,
		submitting: supportSubmitting
	} = supportForm;

	// svelte-ignore state_referenced_locally
	const lowStockForm = superForm(data.lowStockForm, {
		validators: zod4Client(lowStockSchema),
		resetForm: false,
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.saved());
		}
	});
	const {
		form: lowStockData,
		enhance: lowStockEnhance,
		delayed: lowStockDelayed,
		submitting: lowStockSubmitting
	} = lowStockForm;
</script>

<svelte:head>
	<title>{m.settings_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-8">
	<header>
		<h1 class="text-2xl font-semibold">{m.settings_title()}</h1>
		<p class="text-muted-foreground">{m.settings_description()}</p>
	</header>

	<div class="flex flex-col gap-6 md:flex-row md:items-start">
		<SettingsNav items={sections} bind:active label={m.settings_title()} />

		<div class="flex min-w-0 flex-1 flex-col gap-6">
			{#if active === 'account'}
				<AccountCard usernameForm={data.usernameForm} passwordForm={data.passwordForm} />
			{/if}

			{#if active === 'sso'}
				<OidcCard
					oidcForm={data.oidcForm}
					redirectUri={data.oidcRedirectUri}
					hasSecret={data.oidcHasSecret}
					linked={data.oidcLinked}
				/>
			{/if}

			{#if active === 'catalog'}
				<SettingsCard icon={Tag} title={m.brands_title()} description={m.brands_description()}>
					<form method="POST" action="?/createBrand" use:brandEnhance novalidate>
						<TextField
							form={brandForm}
							name="name"
							label={m.brand_name()}
							bind:value={$brandData.name}
							placeholder={m.brand_name_placeholder()}
							autocomplete="off"
						>
							{#snippet after()}
								<SubmitButton loading={$brandDelayed} disabled={$brandSubmitting}>
									{m.add()}
								</SubmitButton>
							{/snippet}
						</TextField>
					</form>

					<ItemList items={data.brands} key={(brand) => brand.id}>
						{#snippet row(brand)}
							<span>{brand.name}</span>
							<DeleteConfirm action="?/deleteBrand" id={brand.id} name={brand.name} />
						{/snippet}
					</ItemList>
				</SettingsCard>

				<SettingsCard
					icon={Disc3}
					title={m.supports_title()}
					description={m.supports_description()}
				>
					<form
						method="POST"
						action="?/createSupport"
						use:supportEnhance
						novalidate
						class="flex flex-col gap-4"
					>
						<div class="grid gap-4 sm:grid-cols-[1fr_9rem_7rem]">
							<Form.Field form={supportForm} name="name">
								<Form.Control>
									{#snippet children({ props })}
										<Form.Label>{m.support_name()}</Form.Label>
										<Input
											{...props}
											bind:value={$supportData.name}
											placeholder={m.support_name_placeholder()}
											autocomplete="off"
										/>
									{/snippet}
								</Form.Control>
								<Form.FieldErrors />
							</Form.Field>
							<Form.Field form={supportForm} name="weightG">
								<Form.Control>
									{#snippet children({ props })}
										<Form.Label>{m.support_weight()}</Form.Label>
										<Input
											{...props}
											type="number"
											step="0.1"
											min="0.1"
											bind:value={$supportData.weightG}
											onfocus={(event) => event.currentTarget.select()}
										/>
									{/snippet}
								</Form.Control>
								<Form.FieldErrors />
							</Form.Field>
							<Form.Field form={supportForm} name="quantity">
								<Form.Control>
									{#snippet children({ props })}
										<Form.Label>{m.inventory_quantity()}</Form.Label>
										<Input
											{...props}
											type="number"
											min="0"
											max="999"
											bind:value={$supportData.quantity}
											onfocus={(event) => event.currentTarget.select()}
										/>
									{/snippet}
								</Form.Control>
								<Form.FieldErrors />
							</Form.Field>
						</div>
						<SubmitButton class="self-end" loading={$supportDelayed} disabled={$supportSubmitting}>
							{m.add()}
						</SubmitButton>
					</form>

					<ItemList items={data.supports} key={(support) => support.id}>
						{#snippet row(support)}
							<SupportRow {support} />
						{/snippet}
					</ItemList>
				</SettingsCard>

				<SettingsCard
					icon={Droplets}
					title={m.cores_title()}
					description={m.cores_description()}
					class="flex items-center justify-between gap-4"
				>
					<div class="flex flex-col gap-1">
						<span class="text-sm font-medium">{m.cores_total()}</span>
						<span class="text-sm text-muted-foreground">
							{m.inventory_used({ used: data.coreInventory.used, total: coreTotal })}
						</span>
					</div>
					<QuantityStepper
						action="?/cores"
						bind:value={coreTotal}
						saved={data.coreInventory.total}
						min={data.coreInventory.used}
					/>
				</SettingsCard>
			{/if}

			{#if active === 'alerts'}
				<SettingsCard icon={BellRing} title={m.alerts_title()} description={m.alerts_description()}>
					<form method="POST" action="?/lowStock" use:lowStockEnhance novalidate>
						<Form.Field form={lowStockForm} name="percent">
							<Form.Control>
								{#snippet children({ props })}
									<Form.Label>{m.low_stock_percent()}</Form.Label>
									<div class="flex gap-2">
										<Input
											{...props}
											type="number"
											min="1"
											max="99"
											class="w-32"
											bind:value={$lowStockData.percent}
										/>
										<SubmitButton loading={$lowStockDelayed} disabled={$lowStockSubmitting}>
											{m.save()}
										</SubmitButton>
									</div>
								{/snippet}
							</Form.Control>
							<Form.FieldErrors />
						</Form.Field>
					</form>
				</SettingsCard>
			{/if}

			{#if active === 'data'}
				<DataCard counts={data.counts} />
			{/if}
		</div>
	</div>
</main>
