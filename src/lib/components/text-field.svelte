<script lang="ts" generics="T extends Record<string, unknown>">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type { FormPath, SuperForm } from 'sveltekit-superforms';

	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	let {
		form,
		name,
		label,
		value = $bindable(),
		description,
		after,
		...rest
	}: {
		form: SuperForm<T>;
		name: FormPath<T>;
		label: string;
		value: string;
		description?: string;
		// Placed on the right of the input, for a submit button for instance
		after?: Snippet;
		type?: 'text' | 'password' | 'email';
		placeholder?: string;
		autocomplete?: HTMLInputAttributes['autocomplete'];
		autocapitalize?: HTMLInputAttributes['autocapitalize'];
		spellcheck?: HTMLInputAttributes['spellcheck'];
		onkeydown?: HTMLInputAttributes['onkeydown'];
	} = $props();
</script>

<Form.Field {form} {name}>
	<Form.Control>
		{#snippet children({ props })}
			<Form.Label>{label}</Form.Label>
			{#if after}
				<div class="flex gap-2">
					<Input {...props} {...rest} class="flex-1" bind:value />
					{@render after()}
				</div>
			{:else}
				<Input {...props} {...rest} bind:value />
			{/if}
		{/snippet}
	</Form.Control>
	{#if description}
		<Form.Description>{description}</Form.Description>
	{/if}
	<Form.FieldErrors />
</Form.Field>
