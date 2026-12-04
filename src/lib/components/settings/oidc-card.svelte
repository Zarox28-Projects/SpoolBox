<script lang="ts">
	import { Check, Copy, ShieldCheck } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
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

	let copied = $state(false);

	function copyWithSelection(text: string): boolean {
		const area = document.createElement('textarea');
		area.value = text;
		area.setAttribute('readonly', '');
		area.style.position = 'fixed';
		area.style.opacity = '0';
		document.body.append(area);
		area.select();
		const done = document.execCommand('copy');
		area.remove();
		return done;
	}

	async function copyRedirectUri() {
		let done = false;

		try {
			if (window.isSecureContext && navigator.clipboard) {
				await navigator.clipboard.writeText(redirectUri);
				done = true;
			}
		} catch {
			// Falls through to the selection method below
		}

		// Plain HTTP on a local address has no clipboard API
		if (!done) done = copyWithSelection(redirectUri);

		if (done) {
			copied = true;
			setTimeout(() => (copied = false), 1500);
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2">
			<ShieldCheck class="size-4 text-primary" />
			{m.oidc_title()}
		</Card.Title>
		<Card.Description>{m.oidc_description()}</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-4">
		<div class="flex flex-col gap-1.5">
			<span class="text-sm font-medium">{m.oidc_redirect_uri()}</span>
			<div class="flex gap-2">
				<Input
					value={redirectUri}
					readonly
					class="flex-1 font-mono text-xs"
					onfocus={(event) => event.currentTarget.select()}
				/>
				<Button
					type="button"
					variant="outline"
					size="icon"
					onclick={copyRedirectUri}
					aria-label={m.copy()}
				>
					{#if copied}<Check class="size-4" />{:else}<Copy class="size-4" />{/if}
				</Button>
			</div>
			<p class="text-xs text-muted-foreground">{m.oidc_redirect_hint()}</p>
		</div>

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

			<label class="flex items-center justify-between gap-4 rounded-md border p-3">
				<span class="flex flex-col gap-0.5">
					<span class="text-sm font-medium">{m.oidc_enable()}</span>
					<span class="text-xs text-muted-foreground">
						{linked ? m.oidc_account_linked() : m.oidc_account_not_linked()}
					</span>
				</span>
				<Switch name="enabled" bind:checked={$data.enabled} />
			</label>

			<Button type="submit" class="self-end">{m.save()}</Button>
		</form>
	</Card.Content>
</Card.Root>
