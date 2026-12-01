import { SLOT_CAPACITY } from '#lib/constants.js';
import type { FilamentFormData } from '#lib/schemas/filament-form.js';
import type { FilamentInput, Placement } from '#lib/schemas/filament.js';

import { getOrCreateBrand } from '../repositories/catalog.ts';

// Converts validated form data into repository input, creating the brand if it was typed in
export function toFilamentInput(data: FilamentFormData): FilamentInput {
	return {
		brandId: data.brand === 'custom' ? getOrCreateBrand(data.customBrand) : Number(data.brand),
		material: data.material,
		line: data.line,
		colorName: data.colorName,
		colorHex: data.colorHex,
		supportId: data.supportId === 'none' ? null : Number(data.supportId),
		hasCore: data.hasCore,
		addedOn: data.addedOn,
		initialWeightG: data.initialWeightG,
		grossWeightG: data.grossWeightG
	};
}

export function toPlacement(data: FilamentFormData): Placement {
	return {
		location: data.location,
		slot: SLOT_CAPACITY[data.location] > 0 ? Number(data.slot) : null
	};
}
