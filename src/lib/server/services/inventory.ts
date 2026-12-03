import type { FilamentFormData } from '#lib/schemas/filament-form.js';

import { getCoreInventory, listSupports } from '../repositories/catalog.ts';
import { getFilament } from '../repositories/filaments.ts';

export type InventoryProblem = 'support' | 'core' | null;

// Checks that the chosen support and core are still available. When editing, the filament's
// own support and core do not count against the stock.
export function checkInventory(
	data: FilamentFormData,
	filamentId: number | null
): InventoryProblem {
	const current = filamentId === null ? null : getFilament(filamentId);

	if (data.supportId !== 'none') {
		const support = listSupports().find((item) => String(item.id) === data.supportId);
		if (!support) return 'support';

		const used = support.used - (current?.supportId === support.id ? 1 : 0);
		if (used >= support.quantity) return 'support';
	}

	if (data.hasCore) {
		const { total, used } = getCoreInventory();
		if (used - (current?.hasCore ? 1 : 0) >= total) return 'core';
	}

	return null;
}
