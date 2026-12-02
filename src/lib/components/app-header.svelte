<script lang="ts">
	import { Disc3, LayoutGrid, List, Plus, Settings } from '@lucide/svelte';

	import { page } from '$app/state';

	import LanguageSwitcher from '#lib/components/language-switcher.svelte';
	import ThemeSwitcher from '#lib/components/theme-switcher.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	const links = [
		{ href: '/', label: () => m.nav_board(), icon: LayoutGrid },
		{ href: '/filaments', label: () => m.nav_filaments(), icon: List },
		{ href: '/filaments/new', label: () => m.nav_add(), icon: Plus },
		{ href: '/settings', label: () => m.nav_settings(), icon: Settings }
	];

	// Pages with sub-pages must match exactly, otherwise "/filaments" would also light up on
	// "/filaments/new"
	const exactMatch = new Set(['/', '/filaments']);

	function isActive(href: string) {
		return exactMatch.has(href) ? page.url.pathname === href : page.url.pathname.startsWith(href);
	}
</script>

<header
	class="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60"
>
	<div class="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
		<a href="/" class="flex items-center gap-2 font-semibold" aria-label="Spoolbox">
			<span
				class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
			>
				<Disc3 class="size-4" />
			</span>
			<span class="hidden sm:inline">Spoolbox</span>
		</a>

		<nav class="flex flex-1 items-center gap-1">
			{#each links as link (link.href)}
				{@const active = isActive(link.href)}
				<a
					href={link.href}
					aria-current={active ? 'page' : undefined}
					aria-label={link.label()}
					title={link.label()}
					class={cn(
						'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
						active && 'bg-accent text-accent-foreground'
					)}
				>
					<link.icon class={cn('size-4', active && 'text-primary')} />
					<span class="hidden sm:inline">{link.label()}</span>
				</a>
			{/each}
		</nav>

		<div class="flex items-center gap-2">
			<LanguageSwitcher />
			<ThemeSwitcher />
		</div>
	</div>
</header>
