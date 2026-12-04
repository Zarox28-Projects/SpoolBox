<script lang="ts">
	import { Check, Monitor, Moon, Sun } from '@lucide/svelte';
	import { setMode, userPrefersMode } from 'mode-watcher';
	import { onMount } from 'svelte';

	import HoverMenuItem from '#lib/components/hover-menu-item.svelte';
	import HoverMenu from '#lib/components/hover-menu.svelte';
	import { m } from '#lib/paraglide/messages.js';

	const options = [
		{ value: 'light', label: () => m.theme_light(), icon: Sun },
		{ value: 'dark', label: () => m.theme_dark(), icon: Moon },
		{ value: 'system', label: () => m.theme_system(), icon: Monitor }
	] as const;

	// The saved choice only exists in the browser. Until the page is hydrated, the icon follows
	// the applied theme through CSS, so it never shows a wrong state.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});

	const selected = $derived(
		options.find((option) => option.value === userPrefersMode.current) ?? options[2]
	);
</script>

<HoverMenu label={m.toggle_theme()} size="icon">
	{#snippet trigger()}
		{#if mounted}
			<selected.icon />
		{:else}
			<Sun class="size-4 dark:hidden" />
			<Moon class="hidden size-4 dark:block" />
		{/if}
	{/snippet}

	{#each options as option (option.value)}
		<HoverMenuItem onclick={() => setMode(option.value)}>
			<option.icon />
			{option.label()}
			{#if userPrefersMode.current === option.value}
				<Check class="ml-auto" />
			{/if}
		</HoverMenuItem>
	{/each}
</HoverMenu>
