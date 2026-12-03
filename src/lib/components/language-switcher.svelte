<script lang="ts">
	import { Check, Languages } from '@lucide/svelte';

	import HoverMenuItem from '#lib/components/hover-menu-item.svelte';
	import HoverMenu from '#lib/components/hover-menu.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, setLocale } from '#lib/paraglide/runtime.js';

	const labels: Record<string, string> = { en: 'English', fr: 'Français' };
</script>

<HoverMenu label={m.language()}>
	{#snippet trigger()}
		<Languages />
		{getLocale().toUpperCase()}
	{/snippet}

	{#each locales as locale (locale)}
		<HoverMenuItem onclick={() => setLocale(locale)}>
			{labels[locale] ?? locale}
			{#if getLocale() === locale}
				<Check class="ml-auto" />
			{/if}
		</HoverMenuItem>
	{/each}
</HoverMenu>
