import { beforeEach, describe, expect, test } from 'bun:test';

import {
	createSupport,
	deleteBrand,
	deleteSupport,
	getCoreInventory,
	getLowStockPercent,
	getOrCreateBrand,
	listBrands,
	listSupports,
	renameBrand,
	setCoreTotal,
	setLowStockPercent,
	setSupportQuantity,
	setSupportWeight
} from '#lib/server/repositories/catalog.js';
import { getFilament, listFilaments } from '#lib/server/repositories/filaments.js';

import { addFilament, addSupport, resetDatabase } from '../helpers.ts';

beforeEach(resetDatabase);

describe('brands', () => {
	test('a brand name is unique regardless of case', () => {
		const first = getOrCreateBrand('Bambu Lab');
		const second = getOrCreateBrand('bambu lab');

		expect(second).toBe(first);
		expect(listBrands()).toHaveLength(1);
	});

	test('a brand can be renamed, and its filaments follow', () => {
		const id = getOrCreateBrand('Bambu');
		addFilament({ brandId: id });

		expect(renameBrand(id, 'Bambu Lab')).toBe('updated');
		expect(listBrands().map((brand) => brand.name)).toContain('Bambu Lab');
		expect(listFilaments().find((filament) => filament.brandId === id)?.brandName).toBe(
			'Bambu Lab'
		);
		expect(renameBrand(id, 'BAMBU LAB')).toBe('updated');
		expect(renameBrand(99999, 'Nobody')).toBe('not-found');
	});

	test('a brand cannot take the name of another one, whatever the case', () => {
		getOrCreateBrand('eSun');
		const id = getOrCreateBrand('Sunlu');

		expect(renameBrand(id, 'ESUN')).toBe('taken');
		expect(listBrands().map((brand) => brand.name)).toEqual(['eSun', 'Sunlu']);
	});

	test('an unused brand can be deleted', () => {
		const id = getOrCreateBrand('eSun');

		expect(deleteBrand(id)).toBe('deleted');
		expect(listBrands()).toHaveLength(0);
	});

	test('a brand used by a filament cannot be deleted', () => {
		const filament = addFilament();

		expect(deleteBrand(filament.brandId)).toBe('in-use');
		expect(listBrands()).toHaveLength(1);
	});

	test('deleting an unknown brand is reported', () => {
		expect(deleteBrand(99999)).toBe('not-found');
	});
});

describe('spool supports', () => {
	test('a support name is unique regardless of case', () => {
		expect(createSupport('Printed spool', 250, 1)).not.toBeNull();
		expect(createSupport('PRINTED SPOOL', 100, 1)).toBeNull();
	});

	test('the usage is counted from the filaments', () => {
		const support = addSupport(250, 3, 'Spool');
		addFilament({ supportId: support.id });

		expect(listSupports()[0]).toMatchObject({ quantity: 3, used: 1 });
	});

	test('the quantity cannot drop below the usage', () => {
		const support = addSupport(250, 3, 'Spool');
		addFilament({ supportId: support.id });
		addFilament({ supportId: support.id });

		expect(setSupportQuantity(support.id, 1)).toBe('below-usage');
		expect(setSupportQuantity(support.id, 2)).toBe('updated');
		expect(listSupports()[0]).toMatchObject({ quantity: 2, used: 2 });
		expect(setSupportQuantity(99999, 5)).toBe('not-found');
	});

	test('changing the weight of a support updates the remaining weight of its filaments', () => {
		const support = addSupport(250, 3, 'Spool');
		const filament = addFilament({ supportId: support.id, grossWeightG: 700 });
		expect(getFilament(filament.id)?.remainingG).toBe(450);

		expect(setSupportWeight(support.id, 230)).toBe('updated');
		expect(listSupports()[0].weightG).toBe(230);
		expect(getFilament(filament.id)?.remainingG).toBe(470);
		expect(setSupportWeight(99999, 100)).toBe('not-found');
	});

	test('a support used by a filament cannot be deleted', () => {
		const used = addSupport(250, 2, 'Used');
		const unused = addSupport(100, 1, 'Unused');
		addFilament({ supportId: used.id });

		expect(deleteSupport(used.id)).toBe('in-use');
		expect(deleteSupport(unused.id)).toBe('deleted');
		expect(deleteSupport(99999)).toBe('not-found');
	});
});

describe('cores and settings', () => {
	test('there is no core until a total is set', () => {
		expect(getCoreInventory()).toEqual({ total: 0, used: 0 });
	});

	test('the core total cannot drop below the usage', () => {
		const support = addSupport(250, 5, 'Spool');
		setCoreTotal(3);
		addFilament({ supportId: support.id, hasCore: true });
		addFilament({ supportId: support.id, hasCore: true });

		expect(setCoreTotal(1)).toBe('below-usage');
		expect(getCoreInventory()).toEqual({ total: 3, used: 2 });
		expect(setCoreTotal(2)).toBe('updated');
		expect(getCoreInventory()).toEqual({ total: 2, used: 2 });
	});

	test('the low stock threshold defaults to 10 and can be changed', () => {
		expect(getLowStockPercent()).toBe(10);

		setLowStockPercent(25);

		expect(getLowStockPercent()).toBe(25);
	});
});
