import { colorLabel } from '#lib/color-names.js';
import { SLOT_CAPACITY } from '#lib/constants.js';
import type { FilamentFormData } from '#lib/schemas/filament-form.js';
import type { FilamentInput, Placement } from '#lib/schemas/filament.js';
import type { Filament } from '#lib/types.js';

import { db } from '../db/index.ts';
import { getOrCreateBrand, listColors } from '../repositories/catalog.ts';
import { createFilament } from '../repositories/filaments.ts';

// A palette color picked or typed in the current language is stored under its canonical name,
// so it is translated when displayed, whatever language the filament was created in
function canonicalColorName(name: string): string {
	const wanted = name.trim().toLowerCase();
	const preset = listColors().find(
		(color) =>
			color.name.toLowerCase() === wanted || colorLabel(color.name).toLowerCase() === wanted
	);
	return preset?.name ?? name;
}

// Converts validated form data into repository input, creating the brand if it was typed in
export function toFilamentInput(data: FilamentFormData): FilamentInput {
	return {
		brandId: data.brand === 'custom' ? getOrCreateBrand(data.customBrand) : Number(data.brand),
		material: data.material,
		line: data.line,
		colorName: canonicalColorName(data.colorName),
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

// Adds `quantity` identical spools in one transaction. The first one takes the chosen place; a
// slot holds a single spool, so the others wait in the buffer until they are placed.
export function createFilaments(data: FilamentFormData, placement: Placement): Filament[] {
	const input = toFilamentInput(data);

	return db.transaction(() =>
		Array.from({ length: data.quantity }, (_, index) =>
			createFilament(input, index === 0 ? placement : { location: 'buffer', slot: null })
		)
	)();
}
