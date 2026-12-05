<script lang="ts" generics="T extends Record<string, unknown>">
	import type { FormPath, SuperForm } from 'sveltekit-superforms';

	import * as Form from '#lib/components/ui/form/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { m } from '#lib/paraglide/messages.js';

	let {
		form,
		name,
		label,
		items,
		value = $bindable(),
		placeholder,
		optional = false,
		class: className
	}: {
		form: SuperForm<T>;
		name: FormPath<T>;
		label: string;
		items: { value: string; label: string; disabled?: boolean }[];
		value: string;
		placeholder?: string;
		optional?: boolean;
		class?: string;
	} = $props();
</script>

<Form.Field {form} {name} class={className}>
	<Form.Control>
		{#snippet children({ props })}
			<Form.Label>
				{label}
				{#if optional}
					<span class="font-normal text-muted-foreground">({m.optional()})</span>
				{/if}
			</Form.Label>
			<Select.Root type="single" {items} bind:value name={props.name}>
				<Select.Trigger {...props} class="w-full">
					<Select.Value {placeholder} />
				</Select.Trigger>
				<Select.Content>
					{#each items as item (item.value)}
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
