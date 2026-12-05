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
	class="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60"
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

		<!-- Desktop navigation: inline in the header -->
		<nav class="hidden flex-1 items-center gap-1 sm:flex">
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
					<span>{link.label()}</span>
				</a>
			{/each}
		</nav>

		<div class="ml-auto flex items-center gap-2 sm:ml-0">
			<LanguageSwitcher />
			<ThemeSwitcher />
		</div>
	</div>
</header>

<!-- Mobile navigation: fixed at the bottom of the screen -->
<nav
	aria-label="Main"
	class="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/80 sm:hidden"
>
	<ul class="grid grid-cols-4">
		{#each links as link (link.href)}
			{@const active = isActive(link.href)}
			<li>
				<a
					href={link.href}
					aria-current={active ? 'page' : undefined}
					class={cn(
						'flex flex-col items-center gap-1 px-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors',
						active && 'text-primary'
					)}
				>
					<link.icon class="size-5" />
					<span class="max-w-full truncate">{link.label()}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
