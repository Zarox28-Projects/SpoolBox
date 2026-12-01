<script lang="ts">
	import { Check, Monitor, Moon, Sun } from '@lucide/svelte';
	import { setMode, userPrefersMode } from 'mode-watcher';

	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { m } from '#lib/paraglide/messages.js';

	const options = [
		{ value: 'light', label: () => m.theme_light(), icon: Sun },
		{ value: 'dark', label: () => m.theme_dark(), icon: Moon },
		{ value: 'system', label: () => m.theme_system(), icon: Monitor }
	] as const;
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={buttonVariants({ variant: 'outline', size: 'icon' })}
		aria-label={m.toggle_theme()}
		title={m.toggle_theme()}
	>
		<Sun class="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
		<Moon class="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		{#each options as option (option.value)}
			<DropdownMenu.Item onclick={() => setMode(option.value)}>
				<option.icon />
				{option.label()}
				{#if userPrefersMode.current === option.value}
					<Check class="ml-auto" />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
