<script lang="ts">
	import { KeyRound, LogOut, UserRound } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import { resolve } from '$app/paths';

	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { passwordSchema, usernameSchema } from '#lib/schemas/auth.js';

	let {
		usernameForm,
		passwordForm
	}: {
		usernameForm: SuperValidated<Infer<typeof usernameSchema>>;
		passwordForm: SuperValidated<Infer<typeof passwordSchema>>;
	} = $props();

	// svelte-ignore state_referenced_locally
	const nameForm = superForm(usernameForm, {
		validators: zod4Client(usernameSchema),
		resetForm: false,
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.saved());
		}
	});
	const { form: nameData, enhance: nameEnhance } = nameForm;

	// svelte-ignore state_referenced_locally
	const pwdForm = superForm(passwordForm, {
		validators: zod4Client(passwordSchema),
		onUpdated: ({ form }) => {
			if (form.valid) toast.success(m.password_changed());
		}
	});
	const { form: pwdData, enhance: pwdEnhance } = pwdForm;
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2">
			<UserRound class="size-4 text-primary" />
			{m.account_title()}
		</Card.Title>
		<Card.Description>{m.account_description()}</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-6">
		<form method="POST" action="?/username" use:nameEnhance novalidate>
			<Form.Field form={nameForm} name="username">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m.username()}</Form.Label>
						<div class="flex gap-2">
							<Input
								{...props}
								class="flex-1"
								bind:value={$nameData.username}
								autocomplete="username"
								autocapitalize="none"
								spellcheck="false"
							/>
							<Button type="submit">{m.save()}</Button>
						</div>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		</form>

		<form method="POST" action="?/password" use:pwdEnhance novalidate class="flex flex-col gap-4">
			<h3 class="flex items-center gap-2 text-sm font-medium">
				<KeyRound class="size-4 text-muted-foreground" />
				{m.password_change()}
			</h3>

			<Form.Field form={pwdForm} name="current">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m.password_current()}</Form.Label>
						<Input
							{...props}
							type="password"
							bind:value={$pwdData.current}
							autocomplete="current-password"
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>

			<div class="grid gap-4 sm:grid-cols-2">
				<Form.Field form={pwdForm} name="next">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.password_new()}</Form.Label>
							<Input
								{...props}
								type="password"
								bind:value={$pwdData.next}
								autocomplete="new-password"
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
				<Form.Field form={pwdForm} name="confirm">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>{m.password_confirm()}</Form.Label>
							<Input
								{...props}
								type="password"
								bind:value={$pwdData.confirm}
								autocomplete="new-password"
							/>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			</div>

			<Button type="submit" class="self-end">{m.password_change()}</Button>
		</form>

		<form method="POST" action={resolve('/logout')} class="border-t pt-4">
			<Button type="submit" variant="outline" class="w-full sm:w-auto">
				<LogOut class="size-4" />
				{m.logout()}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
