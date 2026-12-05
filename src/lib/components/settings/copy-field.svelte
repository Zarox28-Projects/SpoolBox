<script lang="ts">
	import { Check, Copy } from '@lucide/svelte';

	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';

	let { value, label, hint }: { value: string; label: string; hint?: string } = $props();

	let copied = $state(false);

	function copyWithSelection(text: string): boolean {
		const area = document.createElement('textarea');
		area.value = text;
		area.setAttribute('readonly', '');
		area.style.position = 'fixed';
		area.style.opacity = '0';
		document.body.append(area);
		area.select();
		const done = document.execCommand('copy');
		area.remove();
		return done;
	}

	async function copy() {
		let done = false;

		try {
			if (window.isSecureContext && navigator.clipboard) {
				await navigator.clipboard.writeText(value);
				done = true;
			}
		} catch {
			// Falls through to the selection method below
		}

		// Plain HTTP on a local address has no clipboard API
		if (!done) done = copyWithSelection(value);

		if (done) {
			copied = true;
			setTimeout(() => (copied = false), 1500);
		}
	}
</script>

<div class="flex flex-col gap-1.5">
	<span class="text-sm font-medium">{label}</span>
	<div class="flex gap-2">
		<Input
			{value}
			readonly
			class="flex-1 font-mono text-xs"
			onfocus={(event) => event.currentTarget.select()}
		/>
		<Button type="button" variant="outline" size="icon" onclick={copy} aria-label={m.copy()}>
			{#if copied}<Check
					class="size-4 animate-in zoom-in-50 fade-in-0 duration-150 motion-reduce:animate-none"
				/>
			{:else}
				<Copy class="size-4" />
			{/if}
		</Button>
	</div>
	{#if hint}
		<p class="text-xs text-muted-foreground">{hint}</p>
	{/if}
</div>
