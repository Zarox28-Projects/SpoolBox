<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.js';

	let {
		value = $bindable(),
		items,
		label,
		class: className
	}: {
		value: string;
		items: { value: string; label: string }[];
		label: string;
		class?: string;
	} = $props();
</script>

<Select.Root type="single" {items} bind:value>
	<Select.Trigger class={className} aria-label={label}>
		<Select.Value />
	</Select.Trigger>
	<Select.Content>
		{#each items as item (item.value)}
			<Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
		{/each}
	</Select.Content>
</Select.Root>
