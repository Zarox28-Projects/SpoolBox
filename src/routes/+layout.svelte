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

<!-- Room for the fixed bottom navigation on mobile -->
<div class="pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-0">
	{@render children()}
</div>
