<script lang="ts">
	import { Check, Monitor, Moon, Sun } from '@lucide/svelte';
	import { setMode, userPrefersMode } from 'mode-watcher';

	import HoverMenuItem from '#lib/components/hover-menu-item.svelte';
	import HoverMenu from '#lib/components/hover-menu.svelte';
	import { m } from '#lib/paraglide/messages.js';

	const options = [
		{ value: 'light', label: () => m.theme_light(), icon: Sun },
		{ value: 'dark', label: () => m.theme_dark(), icon: Moon },
		{ value: 'system', label: () => m.theme_system(), icon: Monitor }
	] as const;
</script>

<HoverMenu label={m.toggle_theme()} size="icon">
	{#snippet trigger()}
		<Sun class="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
		<Moon class="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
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
