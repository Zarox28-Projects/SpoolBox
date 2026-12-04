import { beforeEach, describe, expect, test } from 'bun:test';

import { createFilament, deleteFilament, getFilament } from '#lib/server/repositories/filaments.js';

import { addFilament, addSupport, filamentInput, resetDatabase } from '../helpers.ts';

beforeEach(resetDatabase);

describe('remaining weight', () => {
	test('without a support, the remaining weight is the weight on the scale', () => {
		const filament = addFilament({ grossWeightG: 800 });

		expect(filament.remainingG).toBe(800);
		expect(filament.remainingPct).toBe(80);
	});

	test('the weight of the support is subtracted', () => {
		const support = addSupport(250);
		const filament = addFilament({ supportId: support.id, grossWeightG: 700 });

		expect(filament.remainingG).toBe(450);
		expect(filament.remainingPct).toBe(45);
	});

	test('a full spool weighs the net weight plus the support', () => {
		const support = addSupport(250);
		const filament = addFilament({ supportId: support.id, grossWeightG: 1250 });

		expect(filament.remainingG).toBe(1000);
		expect(filament.remainingPct).toBe(100);
	});

	test('it never goes below zero', () => {
		const support = addSupport(250);
		const filament = addFilament({ supportId: support.id, grossWeightG: 100 });

		expect(filament.remainingG).toBe(0);
		expect(filament.remainingPct).toBe(0);
	});

	test('the percentage is rounded to one decimal', () => {
		expect(addFilament({ grossWeightG: 333 }).remainingPct).toBe(33.3);
	});
});

describe('database rules', () => {
	test('a new filament starts in the buffer', () => {
		expect(addFilament()).toMatchObject({ location: 'buffer', slot: null });
	});

	test('a spool core requires a support', () => {
		expect(() => addFilament({ hasCore: true, supportId: null })).toThrow();
	});

	test('two filaments cannot share a slot', () => {
		addFilament({}, { location: 'ams', slot: 1 });

		expect(() => addFilament({}, { location: 'ams', slot: 1 })).toThrow();
	});

	test('a slot outside the capacity of the location is refused', () => {
		expect(() => createFilament(filamentInput(), { location: 'ams', slot: 5 })).toThrow();
		expect(() => createFilament(filamentInput(), { location: 'storage', slot: 1 })).toThrow();
	});

	test('a filament can be deleted once', () => {
		const filament = addFilament();

		expect(deleteFilament(filament.id)).toBe(true);
		expect(getFilament(filament.id)).toBeNull();
		expect(deleteFilament(filament.id)).toBe(false);
	});
});
