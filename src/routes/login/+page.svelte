<script lang="ts">
	import { LogIn } from '@lucide/svelte';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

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
		<Card.Content>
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
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Button type="submit" disabled={$delayed}>{m.login_submit()}</Button>
			</form>
		</Card.Content>
	</Card.Root>
</main>
