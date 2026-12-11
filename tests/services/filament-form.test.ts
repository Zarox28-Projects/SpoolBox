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

	test('adds identical spools, the first one in the chosen slot and the others in the buffer', () => {
		const created = createFilaments(
			formData({ brand: String(getOrCreateBrand('Test Brand')), quantity: 3, colorName: 'Blue' }),
			{
				location: 'ams',
				slot: 2
			}
		);

		expect(created).toHaveLength(3);
		expect(created.map((filament) => [filament.location, filament.slot])).toEqual([
			['ams', 2],
			['buffer', null],
			['buffer', null]
		]);
		expect(new Set(created.map((filament) => filament.colorName))).toEqual(new Set(['Blue']));
		expect(new Set(created.map((filament) => filament.id)).size).toBe(3);
	});
});
