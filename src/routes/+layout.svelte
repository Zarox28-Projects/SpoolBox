<script lang="ts">
	import { ModeWatcher } from 'mode-watcher';

	import AppHeader from '#lib/components/app-header.svelte';
	import { Toaster } from '#lib/components/ui/sonner/index.js';

	import type { LayoutProps } from './$types';

	import './layout.css';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Spoolbox</title>
</svelte:head>

<ModeWatcher />
<Toaster />

<AppHeader />

{@render children()}
