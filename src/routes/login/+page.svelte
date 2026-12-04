<script lang="ts">
	import { KeyRound, LogIn } from '@lucide/svelte';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import { resolve } from '$app/paths';

	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { loginSchema } from '#lib/schemas/auth.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const loginForm = superForm(data.form, {
		validators: zod4Client(loginSchema),
		resetForm: false
	});
	const { form, enhance, delayed } = loginForm;

	const oidcErrors: Record<string, () => string> = {
		'no-account': () => m.oidc_error_no_account(),
		conflict: () => m.oidc_error_conflict(),
		error: () => m.oidc_error_failed(),
		oidc: () => m.oidc_error_unreachable()
	};

	const oidcMessage = $derived(data.oidcError ? (oidcErrors[data.oidcError]?.() ?? null) : null);
	const oidcHref = $derived(
		`${resolve('/auth/oidc/login')}?redirectTo=${encodeURIComponent(data.redirectTo)}`
	);

	function submitOnEnter(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		event.currentTarget.form?.requestSubmit();
	}
</script>

<svelte:head>
	<title>{m.login_title()} · Spoolbox</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-4">
	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2">
				<LogIn class="size-4 text-primary" />
				{m.login_title()}
			</Card.Title>
			<Card.Description>{m.login_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			{#if oidcMessage}
				<p
					class="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
					role="alert"
				>
					{oidcMessage}
				</p>
			{/if}

			<form method="POST" use:enhance novalidate class="flex flex-col gap-4">
				<Form.Field form={loginForm} name="username">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.username()}</Form.Label>
							<Input
								{...props}
								bind:value={$form.username}
								autocomplete="username"
								autocapitalize="none"
								spellcheck="false"
								onkeydown={submitOnEnter}
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field form={loginForm} name="password">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.password()}</Form.Label>
							<Input
								{...props}
								type="password"
								bind:value={$form.password}
								autocomplete="current-password"
								onkeydown={submitOnEnter}
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Button type="submit" disabled={$delayed}>{m.login_submit()}</Button>
			</form>

			{#if data.oidcEnabled}
				<div class="flex items-center gap-3 text-xs text-muted-foreground">
					<span class="h-px flex-1 bg-border"></span>
					{m.login_or()}
					<span class="h-px flex-1 bg-border"></span>
				</div>

				<!-- A plain link: the browser leaves for the provider, no JavaScript involved -->
				<Button href={oidcHref} variant="outline" data-sveltekit-reload>
					<KeyRound class="size-4" />
					{m.login_oidc()}
				</Button>
			{/if}
		</Card.Content>
	</Card.Root>
</main>
