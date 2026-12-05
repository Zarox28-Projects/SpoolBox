<script lang="ts">
	import { ShieldCheck } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import CopyField from '#lib/components/settings/copy-field.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import SwitchRow from '#lib/components/settings/switch-row.svelte';
	import SubmitButton from '#lib/components/submit-button.svelte';
	import TextField from '#lib/components/text-field.svelte';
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
	const { form: data, enhance, delayed, submitting } = form;
</script>

<SettingsCard icon={ShieldCheck} title={m.oidc_title()} description={m.oidc_description()}>
	<CopyField value={redirectUri} label={m.oidc_redirect_uri()} hint={m.oidc_redirect_hint()} />

	<form method="POST" action="?/oidc" use:enhance novalidate class="flex flex-col gap-4">
		<TextField
			{form}
			name="issuer"
			label={m.oidc_issuer()}
			description={m.oidc_issuer_hint()}
			bind:value={$data.issuer}
			placeholder="https://authentik.example.com/application/o/spoolbox/"
			autocomplete="off"
			spellcheck="false"
		/>

		<div class="grid gap-4 sm:grid-cols-2">
			<TextField
				{form}
				name="clientId"
				label={m.oidc_client_id()}
				bind:value={$data.clientId}
				autocomplete="off"
				spellcheck="false"
			/>
			<TextField
				{form}
				name="clientSecret"
				type="password"
				label={m.oidc_client_secret()}
				bind:value={$data.clientSecret}
				placeholder={hasSecret ? m.oidc_secret_kept() : ''}
				autocomplete="off"
			/>
		</div>

		<SwitchRow
			name="enabled"
			bind:checked={$data.enabled}
			label={m.oidc_enable()}
			description={linked ? m.oidc_account_linked() : m.oidc_account_not_linked()}
		/>

		<SubmitButton class="self-end" loading={$delayed} disabled={$submitting}>
			{m.save()}
		</SubmitButton>
	</form>
</SettingsCard>
