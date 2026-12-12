import { beforeEach, describe, expect, mock, test } from 'bun:test';

import { getOrCreateBrand } from '#lib/server/repositories/catalog.js';
import { listFilaments } from '#lib/server/repositories/filaments.js';

import { formData, resetDatabase } from '../helpers.ts';

// Color labels come from the generated Paraglide messages, which only exist inside Vite
mock.module('#lib/color-names.js', () => ({ colorLabel: (name: string) => name }));
const { createFilaments } = await import('#lib/server/services/filament-form.js');

beforeEach(resetDatabase);

describe('createFilaments', () => {
	test('adds a single spool by default', () => {
		const created = createFilaments(formData({ brand: String(getOrCreateBrand('Test Brand')) }), {
			location: 'buffer',
			slot: null
		});

		expect(created).toHaveLength(1);
		expect(listFilaments()).toHaveLength(1);
	});

	test('puts every spool of the batch in the chosen device while it has room', () => {
		const created = createFilaments(
			formData({ brand: String(getOrCreateBrand('Test Brand')), quantity: 3, colorName: 'Blue' }),
			{ location: 'ams', slot: 2 }
		);

		expect(created.map((filament) => [filament.location, filament.slot])).toEqual([
			['ams', 2],
			['ams', 1],
			['ams', 3]
		]);
		expect(new Set(created.map((filament) => filament.colorName))).toEqual(new Set(['Blue']));
		expect(new Set(created.map((filament) => filament.id)).size).toBe(3);
	});

	test('sends the spools that do not fit to the buffer', () => {
		const brand = String(getOrCreateBrand('Test Brand'));
		const created = createFilaments(formData({ brand, quantity: 3 }), { location: 'ams', slot: 4 });
		const second = createFilaments(formData({ brand, quantity: 4 }), { location: 'ams', slot: 3 });

		expect(created.map((filament) => [filament.location, filament.slot])).toEqual([
			['ams', 4],
			['ams', 1],
			['ams', 2]
		]);
		// Only slot 3 was left
		expect(second.map((filament) => [filament.location, filament.slot])).toEqual([
			['ams', 3],
			['buffer', null],
			['buffer', null],
			['buffer', null]
		]);
	});

	test('puts the whole batch in a place without slots', () => {
		const created = createFilaments(
			formData({ brand: String(getOrCreateBrand('Test Brand')), quantity: 3 }),
			{ location: 'storage', slot: null }
		);

		expect(created.map((filament) => filament.location)).toEqual(['storage', 'storage', 'storage']);
	});
});
