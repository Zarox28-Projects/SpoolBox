import { beforeEach, describe, expect, test } from 'bun:test';

import { setCoreTotal } from '#lib/server/repositories/catalog.js';
import { checkInventory } from '#lib/server/services/inventory.js';

import { addFilament, addSupport, formData, resetDatabase } from '../helpers.ts';

beforeEach(resetDatabase);

describe('checkInventory: supports', () => {
	test('accepts a spool without support', () => {
		expect(checkInventory(formData(), null)).toBeNull();
	});

	test('accepts a support that is still in stock', () => {
		const support = addSupport(250, 2);

		expect(checkInventory(formData({ supportId: String(support.id) }), null)).toBeNull();
	});

	test('rejects an unknown support', () => {
		expect(checkInventory(formData({ supportId: '99999' }), null)).toBe('support');
	});

	test('rejects a support whose stock is used up', () => {
		const support = addSupport(250, 1);
		addFilament({ supportId: support.id });

		expect(checkInventory(formData({ supportId: String(support.id) }), null)).toBe('support');
	});

	test('does not count the support of the filament being edited', () => {
		const support = addSupport(250, 1);
		const filament = addFilament({ supportId: support.id });

		expect(checkInventory(formData({ supportId: String(support.id) }), filament.id)).toBeNull();
	});
});

describe('checkInventory: cores', () => {
	test('rejects a core when none is owned', () => {
		expect(checkInventory(formData({ hasCore: true }), null)).toBe('core');
	});

	test('accepts a core that is still available', () => {
		setCoreTotal(2);

		expect(checkInventory(formData({ hasCore: true }), null)).toBeNull();
	});

	test('rejects a core when all of them are used', () => {
		const support = addSupport(250, 3);
		setCoreTotal(1);
		addFilament({ supportId: support.id, hasCore: true });

		expect(checkInventory(formData({ hasCore: true }), null)).toBe('core');
	});

	test('does not count the core of the filament being edited', () => {
		const support = addSupport(250, 3);
		setCoreTotal(1);
		const filament = addFilament({ supportId: support.id, hasCore: true });

		expect(checkInventory(formData({ hasCore: true }), filament.id)).toBeNull();
	});
});

describe('checkInventory: several spools at once', () => {
	test('needs one support per spool of the batch', () => {
		const support = addSupport(250, 2);
		const id = String(support.id);

		expect(checkInventory(formData({ supportId: id, quantity: 2 }), null)).toBeNull();
		expect(checkInventory(formData({ supportId: id, quantity: 3 }), null)).toBe('support');
	});

	test('counts the supports already in use', () => {
		const support = addSupport(250, 3);
		addFilament({ supportId: support.id });

		expect(
			checkInventory(formData({ supportId: String(support.id), quantity: 2 }), null)
		).toBeNull();
		expect(checkInventory(formData({ supportId: String(support.id), quantity: 3 }), null)).toBe(
			'support'
		);
	});

	test('needs one core per spool of the batch', () => {
		const support = addSupport(250, 5);
		setCoreTotal(2);
		const id = String(support.id);

		expect(
			checkInventory(formData({ supportId: id, hasCore: true, quantity: 2 }), null)
		).toBeNull();
		expect(checkInventory(formData({ supportId: id, hasCore: true, quantity: 3 }), null)).toBe(
			'core'
		);
	});

	test('ignores the quantity when editing a filament', () => {
		const support = addSupport(250, 1);
		const filament = addFilament({ supportId: support.id });

		expect(
			checkInventory(formData({ supportId: String(support.id), quantity: 5 }), filament.id)
		).toBeNull();
	});
});
