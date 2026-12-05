<script lang="ts">
	import { Switch } from '#lib/components/ui/switch/index.js';

	let {
		checked = $bindable(),
		name,
		label,
		description
	}: { checked: boolean; name: string; label: string; description?: string } = $props();
</script>

<label class="flex items-center justify-between gap-4 rounded-md border p-3">
	<span class="flex flex-col gap-0.5">
		<span class="text-sm font-medium">{label}</span>
		{#if description}
			<span class="text-xs text-muted-foreground">{description}</span>
		{/if}
	</span>
	<Switch {name} bind:checked />
</label>
