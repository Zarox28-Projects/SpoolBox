<script lang="ts">
	import { KeyRound, LogOut, UserRound } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { superForm, type Infer, type SuperValidated } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';

	import { resolve } from '$app/paths';

	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import TextField from '#lib/components/text-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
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

<SettingsCard
	icon={UserRound}
	title={m.account_title()}
	description={m.account_description()}
	class="flex flex-col gap-6"
>
	<form method="POST" action="?/username" use:nameEnhance novalidate>
		<TextField
			form={nameForm}
			name="username"
			label={m.username()}
			bind:value={$nameData.username}
			autocomplete="username"
			autocapitalize="none"
			spellcheck="false"
		>
			{#snippet after()}
				<Button type="submit">{m.save()}</Button>
			{/snippet}
		</TextField>
	</form>

	<form method="POST" action="?/password" use:pwdEnhance novalidate class="flex flex-col gap-4">
		<h3 class="flex items-center gap-2 text-sm font-medium">
			<KeyRound class="size-4 text-muted-foreground" />
			{m.password_change()}
		</h3>

		<TextField
			form={pwdForm}
			name="current"
			type="password"
			label={m.password_current()}
			bind:value={$pwdData.current}
			autocomplete="current-password"
		/>

		<div class="grid gap-4 sm:grid-cols-2">
			<TextField
				form={pwdForm}
				name="next"
				type="password"
				label={m.password_new()}
				bind:value={$pwdData.next}
				autocomplete="new-password"
			/>
			<TextField
				form={pwdForm}
				name="confirm"
				type="password"
				label={m.password_confirm()}
				bind:value={$pwdData.confirm}
				autocomplete="new-password"
			/>
		</div>

		<Button type="submit" class="self-end">{m.password_change()}</Button>
	</form>

	<form method="POST" action={resolve('/logout')} class="border-t pt-4">
		<Button type="submit" variant="outline" class="w-full sm:w-auto">
			<LogOut class="size-4" />
			{m.logout()}
		</Button>
	</form>
</SettingsCard>
