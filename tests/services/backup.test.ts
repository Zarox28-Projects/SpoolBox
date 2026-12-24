import { beforeEach, describe, expect, test } from 'bun:test';

import { backupSchema, type Backup } from '#lib/schemas/backup.js';
import { db } from '#lib/server/db/index.js';
import {
	getOrCreateBrand,
	setCoreTotal,
	setLowStockPercent
} from '#lib/server/repositories/catalog.js';
import { buildBackup, getDataCounts, importBackup } from '#lib/server/services/backup.js';

import { addFilament, addSupport, resetDatabase } from '../helpers.ts';

beforeEach(resetDatabase);

function seed() {
	const spool = addSupport(250, 3, 'Printed spool');
	getOrCreateBrand('eSun');
	setCoreTotal(2);
	setLowStockPercent(15);

	addFilament(
		{ supportId: spool.id, hasCore: true, grossWeightG: 1250 },
		{ location: 'ams', slot: 1 }
	);
	addFilament(
		{ colorName: 'Gold', colorHex: '#E4BD68', grossWeightG: 600 },
		{ location: 'storage', slot: null }
	);
	addFilament({ material: 'PETG', supportId: spool.id, grossWeightG: 900 });

	// One spool that was not weighed today, to check that the date survives
	db.run("UPDATE filaments SET weighed_on = '2026-02-03' WHERE color_name = 'Gold'");
}

// Goes through the JSON and the schema, like a real file would
function throughAFile(backup: Backup): Backup {
	return backupSchema.parse(JSON.parse(JSON.stringify(backup)));
}

describe('backup', () => {
	test('an export can be imported again without losing anything', () => {
		seed();
		const before = buildBackup();
		const file = throughAFile(before);

		resetDatabase();
		const counts = importBackup(file);

		expect(counts).toEqual({ filaments: 3, brands: 2, supports: 1 });
		expect(buildBackup().data).toEqual(before.data);
	});

	test('a backup made before the last weighing existed uses the date added', () => {
		seed();
		const old = JSON.parse(JSON.stringify(buildBackup()));
		for (const filament of old.data.filaments) delete filament.weighedOn;

		resetDatabase();
		importBackup(backupSchema.parse(old));

		for (const filament of buildBackup().data.filaments) {
			expect(filament.weighedOn).toBe(filament.addedOn);
		}
	});

	test('an import replaces everything that was there', () => {
		seed();
		const file = backupSchema.parse({
			app: 'spoolbox',
			version: 1,
			exportedAt: '2026-01-01T00:00:00.000Z',
			data: {
				settings: { lowStockPercent: 20, coreTotal: 0 },
				brands: [{ name: 'Only brand' }],
				supports: [],
				filaments: []
			}
		});

		importBackup(file);

		expect(getDataCounts()).toEqual({ filaments: 0, brands: 1, supports: 0 });
	});

	test('a failing import leaves the data exactly as it was', () => {
		seed();
		const before = buildBackup();

		// Built without the schema checks on purpose: the database itself must refuse it
		const broken = throughAFile(before);
		broken.data.filaments.push({ ...broken.data.filaments[0] });

		expect(() => importBackup(broken)).toThrow();
		expect(buildBackup().data).toEqual(before.data);
		expect(getDataCounts()).toEqual({ filaments: 3, brands: 2, supports: 1 });
	});
});
