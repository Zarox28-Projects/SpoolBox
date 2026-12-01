<script lang="ts">
	import { ModeWatcher } from 'mode-watcher';

	import favicon from '#lib/assets/favicon.svg';
	import AppHeader from '#lib/components/app-header.svelte';
	import { Toaster } from '#lib/components/ui/sonner/index.js';

	import type { LayoutProps } from './$types';

	import './layout.css';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Spoolbox</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<ModeWatcher />
<Toaster />

<AppHeader />

{@render children()}
