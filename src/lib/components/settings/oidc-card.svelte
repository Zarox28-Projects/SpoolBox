<script lang="ts">
	import { ShieldCheck } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import CopyField from '#lib/components/settings/copy-field.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import SwitchRow from '#lib/components/settings/switch-row.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { oidcSchema } from '#lib/schemas/auth.js';

	let {
		oidcForm,
		redirectUri,
		hasSecret,
		linked
	}: {
		oidcForm: SuperValidated<Infer<typeof oidcSchema>>;
		redirectUri: string;
		hasSecret: boolean;
		linked: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(oidcForm, {
		validators: zod4Client(oidcSchema),
		resetForm: false,
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.saved());
		}
	});
	const { form: data, enhance } = form;
</script>

<SettingsCard icon={ShieldCheck} title={m.oidc_title()} description={m.oidc_description()}>
	<CopyField value={redirectUri} label={m.oidc_redirect_uri()} hint={m.oidc_redirect_hint()} />

	<form method="POST" action="?/oidc" use:enhance novalidate class="flex flex-col gap-4">
		<Form.Field {form} name="issuer">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>{m.oidc_issuer()}</Form.Label>
					<Input
						{...props}
						bind:value={$data.issuer}
						placeholder="https://authentik.example.com/application/o/spoolbox/"
						autocomplete="off"
						spellcheck="false"
					/>
				{/snippet}
			</Form.Control>
			<Form.Description>{m.oidc_issuer_hint()}</Form.Description>
			<Form.FieldErrors />
		</Form.Field>

		<div class="grid gap-4 sm:grid-cols-2">
			<Form.Field {form} name="clientId">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m.oidc_client_id()}</Form.Label>
						<Input {...props} bind:value={$data.clientId} autocomplete="off" spellcheck="false" />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>

			<Form.Field {form} name="clientSecret">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m.oidc_client_secret()}</Form.Label>
						<Input
							{...props}
							type="password"
							bind:value={$data.clientSecret}
							placeholder={hasSecret ? m.oidc_secret_kept() : ''}
							autocomplete="off"
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		</div>

		<SwitchRow
			name="enabled"
			bind:checked={$data.enabled}
			label={m.oidc_enable()}
			description={linked ? m.oidc_account_linked() : m.oidc_account_not_linked()}
		/>

		<Button type="submit" class="self-end">{m.save()}</Button>
	</form>
</SettingsCard>
