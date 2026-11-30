<script lang="ts">
	import { Check, Languages } from '@lucide/svelte';

	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, setLocale } from '#lib/paraglide/runtime.js';

	const labels: Record<string, string> = { en: 'English', fr: 'Français' };
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={buttonVariants({ variant: 'outline', size: 'sm' })}
		aria-label={m.language()}
	>
		<Languages />
		{getLocale().toUpperCase()}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		{#each locales as locale (locale)}
			<DropdownMenu.Item onclick={() => setLocale(locale)}>
				{labels[locale] ?? locale}
				{#if getLocale() === locale}
					<Check class="ml-auto" />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
