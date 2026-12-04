import { beforeEach, describe, expect, test } from 'bun:test';

import { getFilament } from '#lib/server/repositories/filaments.js';
import { moveFilament } from '#lib/server/services/placement.js';

import { addFilament, resetDatabase } from '../helpers.ts';

beforeEach(resetDatabase);

describe('moveFilament', () => {
	test('moves a filament to a free slot', () => {
		const filament = addFilament();

		expect(moveFilament(filament.id, { location: 'ams', slot: 1 })).toEqual({ status: 'moved' });
		expect(getFilament(filament.id)).toMatchObject({ location: 'ams', slot: 1 });
	});

	test('does nothing when the filament is already there', () => {
		const filament = addFilament({}, { location: 'ams', slot: 2 });

		expect(moveFilament(filament.id, { location: 'ams', slot: 2 })).toEqual({ status: 'moved' });
		expect(getFilament(filament.id)).toMatchObject({ location: 'ams', slot: 2 });
	});

	test('reports an occupied slot and moves nothing', () => {
		const mover = addFilament();
		const occupant = addFilament({}, { location: 'ams', slot: 1 });

		expect(moveFilament(mover.id, { location: 'ams', slot: 1 })).toEqual({
			status: 'occupied',
			occupantId: occupant.id
		});
		expect(getFilament(mover.id)).toMatchObject({ location: 'buffer', slot: null });
		expect(getFilament(occupant.id)).toMatchObject({ location: 'ams', slot: 1 });
	});

	test('swaps two filaments when asked to', () => {
		const first = addFilament({}, { location: 'ams', slot: 1 });
		const second = addFilament({}, { location: 'ams', slot: 2 });

		expect(moveFilament(first.id, { location: 'ams', slot: 2 }, { swap: true })).toEqual({
			status: 'moved'
		});
		expect(getFilament(first.id)).toMatchObject({ location: 'ams', slot: 2 });
		expect(getFilament(second.id)).toMatchObject({ location: 'ams', slot: 1 });
	});

	test('sends the occupant back to the buffer when the mover comes from there', () => {
		const mover = addFilament();
		const occupant = addFilament({}, { location: 'sh01', slot: 1 });

		moveFilament(mover.id, { location: 'sh01', slot: 1 }, { swap: true });

		expect(getFilament(mover.id)).toMatchObject({ location: 'sh01', slot: 1 });
		expect(getFilament(occupant.id)).toMatchObject({ location: 'buffer', slot: null });
	});

	test('storage has no slots, so it never conflicts', () => {
		const first = addFilament();
		const second = addFilament();

		expect(moveFilament(first.id, { location: 'storage', slot: null }).status).toBe('moved');
		expect(moveFilament(second.id, { location: 'storage', slot: null }).status).toBe('moved');
	});

	test('rejects a slot that does not exist and moves nothing', () => {
		const filament = addFilament();

		expect(moveFilament(filament.id, { location: 'ams', slot: 9 })).toEqual({ status: 'invalid' });
		expect(getFilament(filament.id)).toMatchObject({ location: 'buffer', slot: null });
	});

	test('reports an unknown filament', () => {
		expect(moveFilament(99999, { location: 'storage', slot: null })).toEqual({
			status: 'not-found'
		});
	});
});
