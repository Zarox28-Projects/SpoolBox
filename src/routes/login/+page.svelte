<script lang="ts">
	import { KeyRound } from '@lucide/svelte';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import { resolve } from '$app/paths';

	import AppLogo from '#lib/components/app-logo.svelte';
	import LanguageSwitcher from '#lib/components/language-switcher.svelte';
	import SpoolPattern from '#lib/components/spool-pattern.svelte';
	import SubmitButton from '#lib/components/submit-button.svelte';
	import TextField from '#lib/components/text-field.svelte';
	import ThemeSwitcher from '#lib/components/theme-switcher.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { loginSchema } from '#lib/schemas/auth.js';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const loginForm = superForm(data.form, {
		validators: zod4Client(loginSchema),
		resetForm: false
	});
	const { form, enhance, delayed, submitting } = loginForm;

	// Enter submits the form even when the browser would use it for something else
	function submitOnEnter(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		event.currentTarget.form?.requestSubmit();
	}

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
</script>

<svelte:head>
	<title>{m.login_title()} · Spoolbox</title>
</svelte:head>

<div class="fixed top-4 right-4 z-10 flex items-center gap-2">
	<LanguageSwitcher />
	<ThemeSwitcher />
</div>

<main class="relative isolate grid min-h-dvh lg:grid-cols-2">
	<!-- Mobile only: the spool pattern fades in behind the whole page -->
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-primary/20 via-transparent to-transparent lg:hidden"
	>
		<SpoolPattern class="size-full opacity-25" />
		<!-- Fade the pattern out where the form sits -->
		<div
			class="absolute inset-0 bg-linear-to-t from-background via-background/70 to-transparent"
		></div>
	</div>

	<section class="flex flex-col gap-10 p-8 sm:p-12">
		<AppLogo />

		<div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6">
			<div class="flex flex-col gap-3">
				<h1 class="text-4xl font-semibold tracking-tight">
					{m.login_welcome()}<span class="text-primary">.</span>
				</h1>
				<p class="text-muted-foreground">{m.login_description()}</p>
			</div>

			{#if oidcMessage}
				<p
					class="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
					role="alert"
				>
					{oidcMessage}
				</p>
			{/if}

			<form method="POST" use:enhance novalidate class="flex flex-col gap-4">
				<TextField
					form={loginForm}
					name="username"
					label={m.username()}
					bind:value={$form.username}
					autocomplete="username"
					autocapitalize="none"
					spellcheck="false"
					onkeydown={submitOnEnter}
				/>
				<TextField
					form={loginForm}
					name="password"
					type="password"
					label={m.password()}
					bind:value={$form.password}
					autocomplete="current-password"
					onkeydown={submitOnEnter}
				/>

				<div class="flex flex-wrap gap-3 pt-2">
					<SubmitButton class="flex-1" loading={$delayed} disabled={$submitting}>
						{m.login_submit()}
					</SubmitButton>

					{#if data.oidcEnabled}
						<!-- A plain link: the browser leaves for the provider, no JavaScript involved -->
						<Button href={oidcHref} variant="secondary" class="flex-1" data-sveltekit-reload>
							<KeyRound class="size-4" />
							{m.login_oidc()}
						</Button>
					{/if}
				</div>
			</form>
		</div>
	</section>

	<aside
		aria-hidden="true"
		class="relative hidden overflow-hidden border-l bg-linear-to-br from-primary/25 via-primary/10 to-background lg:block"
	>
		<SpoolPattern class="absolute inset-0 size-full" />
	</aside>
</main>
