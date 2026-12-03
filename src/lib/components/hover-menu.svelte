<script lang="ts">
	import { setContext, type Snippet } from 'svelte';

	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';

	let {
		label,
		size = 'sm',
		align = 'end',
		trigger,
		children
	}: {
		label: string;
		size?: 'sm' | 'icon';
		align?: 'start' | 'end';
		trigger: Snippet;
		children: Snippet;
	} = $props();

	const CLOSE_DELAY_MS = 50;

	let open = $state(false);
	// True while a mouse pointer is over the menu: a click on the trigger must not close it
	let hovered = false;
	let root: HTMLDivElement | undefined = $state();
	let closeTimer: ReturnType<typeof setTimeout> | undefined;

	function show() {
		clearTimeout(closeTimer);
		open = true;
	}

	function close() {
		clearTimeout(closeTimer);
		open = false;
	}

	// The items close the menu once they are clicked
	setContext('hover-menu', { close });

	function handlePointerEnter(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		hovered = true;
		show();
	}

	function handlePointerLeave(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		hovered = false;
		clearTimeout(closeTimer);
		closeTimer = setTimeout(close, CLOSE_DELAY_MS);
	}

	// Touch and keyboard: the trigger toggles the menu
	function handleClick() {
		if (hovered) return;
		if (open) close();
		else show();
	}

	// Keyboard users leaving the menu with Tab close it
	function handleFocusOut(event: FocusEvent) {
		if (hovered) return;
		if (!root?.contains(event.relatedTarget as Node | null)) close();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}

	// A tap outside closes the menu on touch screens
	function handleWindowPointerDown(event: PointerEvent) {
		if (open && !root?.contains(event.target as Node)) close();
	}

	$effect(() => () => clearTimeout(closeTimer));
</script>

<svelte:window onpointerdown={handleWindowPointerDown} />

<div
	bind:this={root}
	role="presentation"
	class="relative"
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
	onfocusout={handleFocusOut}
	onkeydown={handleKeydown}
>
	<button
		type="button"
		class={cn(buttonVariants({ variant: 'outline', size }), 'relative')}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label={label}
		onclick={handleClick}
	>
		{@render trigger()}
	</button>

	{#if open}
		<!-- The padding belongs to the hover area, so there is no gap between the button and the menu -->
		<div class={cn('absolute top-full z-50 pt-1', align === 'end' ? 'right-0' : 'left-0')}>
			<div
				role="menu"
				aria-label={label}
				class="min-w-40 animate-in rounded-lg border bg-popover p-1 text-popover-foreground shadow-md duration-100 fade-in-0 zoom-in-95"
			>
				{@render children()}
			</div>
		</div>
	{/if}
</div>
