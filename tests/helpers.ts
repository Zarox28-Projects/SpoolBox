import type { FilamentFormData } from '#lib/schemas/filament-form.js';
import type { FilamentInput, Placement } from '#lib/schemas/filament.js';
import { db } from '#lib/server/db/index.js';
import { createSupport, getOrCreateBrand } from '#lib/server/repositories/catalog.js';
import { createFilament } from '#lib/server/repositories/filaments.js';

// Empties the user data and puts the settings back to their initial state.
// The default color palette, created by the migration, stays.
export function resetDatabase(): void {
	db.run('DELETE FROM filaments');
	db.run('DELETE FROM spool_supports');
	db.run('DELETE FROM brands');
	db.run('DELETE FROM settings');
	db.run("INSERT INTO settings (key, value) VALUES ('low_stock_percent', '10')");
	db.run('DELETE FROM sessions');
	db.run('DELETE FROM users');
}

export function filamentInput(overrides: Partial<FilamentInput> = {}): FilamentInput {
	return {
		brandId: getOrCreateBrand('Test Brand'),
		material: 'PLA',
		line: 'Basic',
		colorName: 'Black',
		colorHex: '#000000',
		supportId: null,
		hasCore: false,
		addedOn: '2026-01-01',
		initialWeightG: 1000,
		grossWeightG: 1000,
		...overrides
	};
}

// Starts in the buffer unless a placement is given
export function addFilament(overrides: Partial<FilamentInput> = {}, placement?: Placement) {
	return createFilament(filamentInput(overrides), placement);
}

export function addSupport(weightG = 250, quantity = 5, name = 'Test spool') {
	return createSupport(name, weightG, quantity)!;
}

export function formData(overrides: Partial<FilamentFormData> = {}): FilamentFormData {
	return {
		brand: '1',
		customBrand: '',
		material: 'PLA',
		line: '',
		colorName: 'Black',
		colorHex: '#000000',
		supportId: 'none',
		hasCore: false,
		quantity: 1,
		addedOn: '2026-01-01',
		weighedToday: false,
		initialWeightG: 1000,
		grossWeightG: 1000,
		location: 'buffer',
		slot: '',
		...overrides
	};
}
