<script lang="ts">
	import { BellRing, Disc3, Droplets, Tag } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import SupportQuantity from '#lib/components/settings/support-quantity.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import {
		brandInputSchema,
		coreTotalSchema,
		lowStockSchema,
		supportInputSchema
	} from '#lib/schemas/catalog.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const brandForm = superForm(data.brandForm, {
		validators: zod4Client(brandInputSchema),
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.brand_added());
		}
	});
	const { form: brandData, enhance: brandEnhance } = brandForm;

	// svelte-ignore state_referenced_locally
	const supportForm = superForm(data.supportForm, {
		validators: zod4Client(supportInputSchema),
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.support_added());
		}
	});
	const { form: supportData, enhance: supportEnhance } = supportForm;

	// svelte-ignore state_referenced_locally
	const coresForm = superForm(data.coreForm, {
		validators: zod4Client(coreTotalSchema),
		resetForm: false,
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.saved());
		}
	});
	const { form: coresData, enhance: coresEnhance } = coresForm;

	// svelte-ignore state_referenced_locally
	const lowStockForm = superForm(data.lowStockForm, {
		validators: zod4Client(lowStockSchema),
		resetForm: false,
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.saved());
		}
	});
	const { form: lowStockData, enhance: lowStockEnhance } = lowStockForm;
</script>

<svelte:head>
	<title>{m.settings_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex max-w-2xl flex-col gap-6 p-4 md:p-8">
	<header>
		<h1 class="text-2xl font-semibold">{m.settings_title()}</h1>
		<p class="text-muted-foreground">{m.settings_description()}</p>
	</header>

	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Tag class="size-4 text-primary" />
				{m.brands_title()}
			</Card.Title>
			<Card.Description>{m.brands_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<form method="POST" action="?/createBrand" use:brandEnhance novalidate>
				<Form.Field form={brandForm} name="name">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.brand_name()}</Form.Label>
							<div class="flex gap-2">
								<Input
									{...props}
									class="flex-1"
									bind:value={$brandData.name}
									placeholder={m.brand_name_placeholder()}
									autocomplete="off"
								/>
								<Button type="submit">{m.add()}</Button>
							</div>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</form>

			<ul class="divide-y rounded-md border">
				{#each data.brands as brand (brand.id)}
					<li class="flex items-center justify-between px-3 py-2">
						<span>{brand.name}</span>
						<DeleteConfirm action="?/deleteBrand" id={brand.id} name={brand.name} />
					</li>
				{:else}
					<li class="px-3 py-2 text-sm text-muted-foreground">{m.empty_list()}</li>
				{/each}
			</ul>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Disc3 class="size-4 text-primary" />
				{m.supports_title()}
			</Card.Title>
			<Card.Description>{m.supports_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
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
				<Button type="submit" class="self-end">{m.add()}</Button>
			</form>

			<ul class="divide-y rounded-md border">
				{#each data.supports as support (support.id)}
					<li class="flex items-center justify-between gap-3 px-3 py-2">
						<span class="flex min-w-0 flex-wrap items-center gap-2">
							<span class="truncate">{support.name}</span>
							<Badge variant="secondary">{support.weightG} g</Badge>
							<Badge variant="outline">
								{m.inventory_used({ used: support.used, total: support.quantity })}
							</Badge>
						</span>
						<span class="flex shrink-0 items-center gap-2">
							<SupportQuantity {support} />
							<DeleteConfirm action="?/deleteSupport" id={support.id} name={support.name} />
						</span>
					</li>
				{:else}
					<li class="px-3 py-2 text-sm text-muted-foreground">{m.empty_list()}</li>
				{/each}
			</ul>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<Droplets class="size-4 text-primary" />
				{m.cores_title()}
			</Card.Title>
			<Card.Description>{m.cores_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-3">
			<form method="POST" action="?/cores" use:coresEnhance novalidate>
				<Form.Field form={coresForm} name="total">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.cores_total()}</Form.Label>
							<div class="flex gap-2">
								<Input
									{...props}
									type="number"
									min="0"
									max="999"
									class="w-32"
									bind:value={$coresData.total}
									onfocus={(event) => event.currentTarget.select()}
								/>
								<Button type="submit">{m.save()}</Button>
							</div>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</form>
			<p class="text-sm text-muted-foreground">
				{m.inventory_used({ used: data.coreInventory.used, total: data.coreInventory.total })}
			</p>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<BellRing class="size-4 text-primary" />
				{m.alerts_title()}
			</Card.Title>
			<Card.Description>{m.alerts_description()}</Card.Description>
		</Card.Header>
		<Card.Content>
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
								<Button type="submit">{m.save()}</Button>
							</div>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</form>
		</Card.Content>
	</Card.Root>
</main>
