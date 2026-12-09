<script lang="ts">
	import DeleteConfirm from '#lib/components/settings/delete-confirm.svelte';
	import QuantityStepper from '#lib/components/settings/quantity-stepper.svelte';
	import SupportWeightDialog from '#lib/components/settings/support-weight-dialog.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Support } from '#lib/types.js';

	let { support }: { support: Support } = $props();

	// Writable derived: the badge follows the stepper at once, then the server value
	let quantity = $derived(support.quantity);
</script>

<span class="flex min-w-0 flex-wrap items-center gap-2">
	<span class="truncate">{support.name}</span>
	<Badge variant="secondary">{support.weightG} g</Badge>
	<Badge variant="outline">
		{m.inventory_used({ used: support.used, total: quantity })}
	</Badge>
</span>
<span class="flex shrink-0 items-center gap-2">
	<QuantityStepper
		action="?/quantity"
		bind:value={quantity}
		saved={support.quantity}
		min={support.used}
		fields={{ id: support.id }}
	/>
	<SupportWeightDialog id={support.id} name={support.name} weightG={support.weightG} />
	<DeleteConfirm action="?/deleteSupport" id={support.id} name={support.name} />
</span>
