import { describe, expect, test } from 'bun:test';

import { placementSchema } from '#lib/schemas/filament.js';

const accepted = [
	{ location: 'ams', slot: 1 },
	{ location: 'ams', slot: 4 },
	{ location: 'sh01', slot: 1 },
	{ location: 'sh01', slot: 2 },
	{ location: 'storage', slot: null },
	{ location: 'buffer', slot: null }
];

const rejected = [
	{ location: 'ams', slot: 0 },
	{ location: 'ams', slot: 5 },
	{ location: 'ams', slot: null },
	{ location: 'sh01', slot: 3 },
	{ location: 'storage', slot: 1 },
	{ location: 'buffer', slot: 1 },
	{ location: 'shelf', slot: null }
];

describe('placementSchema', () => {
	for (const placement of accepted) {
		test(`accepts ${JSON.stringify(placement)}`, () => {
			expect(placementSchema.safeParse(placement).success).toBe(true);
		});
	}

	for (const placement of rejected) {
		test(`rejects ${JSON.stringify(placement)}`, () => {
			expect(placementSchema.safeParse(placement).success).toBe(false);
		});
	}
});
