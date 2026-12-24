import { describe, expect, test } from 'bun:test';

import { backupSchema, nameKey } from '#lib/schemas/backup.js';

function valid() {
	return structuredClone({
		app: 'spoolbox',
		version: 1,
		exportedAt: '2026-01-01T00:00:00.000Z',
		data: {
			settings: { lowStockPercent: 10, coreTotal: 1 },
			brands: [{ name: 'Bambu Lab' }],
			supports: [{ name: 'Printed spool', weightG: 250, quantity: 2 }],
			filaments: [
				{
					brand: 'Bambu Lab',
					material: 'PLA',
					line: 'Basic',
					colorName: 'Black',
					colorHex: '#000000',
					support: 'Printed spool' as string | null,
					hasCore: true,
					addedOn: '2026-01-01',
					initialWeightG: 1000,
					grossWeightG: 1250,
					location: 'ams',
					slot: 1 as number | null
				}
			]
		}
	});
}

const accepts = (file: unknown) => backupSchema.safeParse(file).success;

describe('backupSchema', () => {
	test('accepts a valid backup', () => {
		expect(accepts(valid())).toBe(true);
	});

	test('the date of the last weighing is optional but must be a date', () => {
		const withDate = valid();
		Object.assign(withDate.data.filaments[0], { weighedOn: '2026-02-03' });
		expect(accepts(withDate)).toBe(true);

		const invalid = valid();
		Object.assign(invalid.data.filaments[0], { weighedOn: 'yesterday' });
		expect(accepts(invalid)).toBe(false);
	});

	test('rejects a file from another app or another version', () => {
		expect(accepts({ ...valid(), app: 'other' })).toBe(false);
		expect(accepts({ ...valid(), version: 2 })).toBe(false);
	});

	test('rejects two brands with the same name, whatever the case', () => {
		const file = valid();
		file.data.brands.push({ name: 'bambu lab' });

		expect(accepts(file)).toBe(false);
	});

	test('rejects a filament that uses an unknown brand or support', () => {
		const unknownBrand = valid();
		unknownBrand.data.filaments[0].brand = 'Nobody';
		const unknownSupport = valid();
		unknownSupport.data.filaments[0].support = 'Nothing';

		expect(accepts(unknownBrand)).toBe(false);
		expect(accepts(unknownSupport)).toBe(false);
	});

	test('rejects two filaments in the same slot', () => {
		const file = valid();
		file.data.filaments.push({ ...file.data.filaments[0], hasCore: false });

		expect(accepts(file)).toBe(false);
	});

	test('rejects a slot that does not match its location', () => {
		const file = valid();
		file.data.filaments[0].location = 'storage';

		expect(accepts(file)).toBe(false);
	});

	test('rejects a core without a support', () => {
		const file = valid();
		file.data.filaments[0].support = null;

		expect(accepts(file)).toBe(false);
	});

	test('rejects more supports or cores than the file says you own', () => {
		const tooManySupports = valid();
		tooManySupports.data.supports[0].quantity = 0;
		const tooManyCores = valid();
		tooManyCores.data.settings.coreTotal = 0;

		expect(accepts(tooManySupports)).toBe(false);
		expect(accepts(tooManyCores)).toBe(false);
	});

	test('rejects a color that is not a hex code', () => {
		const file = valid();
		file.data.filaments[0].colorHex = 'red';

		expect(accepts(file)).toBe(false);
	});
});

test('nameKey ignores case and surrounding spaces', () => {
	expect(nameKey('  Bambu LAB ')).toBe('bambu lab');
});
