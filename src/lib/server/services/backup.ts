import type { Location } from '#lib/constants.js';
import { BACKUP_VERSION, nameKey, type Backup } from '#lib/schemas/backup.js';

import { db } from '../db/index.ts';
import { getCoreInventory, getLowStockPercent } from '../repositories/catalog.ts';

interface SupportRow {
	name: string;
	weight_g: number;
	quantity: number;
}

interface FilamentRow {
	brand: string;
	material: string;
	line: string;
	color_name: string;
	color_hex: string;
	support: string | null;
	has_core: number;
	added_on: string;
	weighed_on: string;
	initial_weight_g: number;
	gross_weight_g: number;
	location: Location;
	slot: number | null;
}

export type DataCounts = {
	filaments: number;
	brands: number;
	supports: number;
};

export function buildBackup(): Backup {
	const brands = db.query<{ name: string }, []>('SELECT name FROM brands ORDER BY name').all();

	const supports = db
		.query<SupportRow, []>('SELECT name, weight_g, quantity FROM spool_supports ORDER BY name')
		.all()
		.map((row) => ({ name: row.name, weightG: row.weight_g, quantity: row.quantity }));

	const filaments = db
		.query<FilamentRow, []>(
			`SELECT
				b.name AS brand, f.material, f.line, f.color_name, f.color_hex, s.name AS support,
				f.has_core, f.added_on, f.weighed_on, f.initial_weight_g, f.gross_weight_g, f.location, f.slot
			FROM filaments f
			JOIN brands b ON b.id = f.brand_id
			LEFT JOIN spool_supports s ON s.id = f.support_id
			ORDER BY f.id`
		)
		.all()
		.map((row) => ({
			brand: row.brand,
			material: row.material,
			line: row.line,
			colorName: row.color_name,
			colorHex: row.color_hex,
			support: row.support,
			hasCore: row.has_core === 1,
			addedOn: row.added_on,
			weighedOn: row.weighed_on,
			initialWeightG: row.initial_weight_g,
			grossWeightG: row.gross_weight_g,
			location: row.location,
			slot: row.slot
		}));

	return {
		app: 'spoolbox',
		version: BACKUP_VERSION,
		exportedAt: new Date().toISOString(),
		data: {
			settings: { lowStockPercent: getLowStockPercent(), coreTotal: getCoreInventory().total },
			brands,
			supports,
			filaments
		}
	};
}

export function getDataCounts(): DataCounts {
	const count = (table: 'filaments' | 'brands' | 'spool_supports') =>
		db.query<{ count: number }, []>(`SELECT COUNT(*) AS count FROM ${table}`).get()!.count;

	return {
		filaments: count('filaments'),
		brands: count('brands'),
		supports: count('spool_supports')
	};
}

// Replaces every user data. Everything happens in one transaction: if anything fails,
// the database is left exactly as it was.
export function importBackup(backup: Backup): DataCounts {
	const { data } = backup;

	db.transaction(() => {
		// Filaments first: they reference brands and supports
		db.run('DELETE FROM filaments');
		db.run('DELETE FROM spool_supports');
		db.run('DELETE FROM brands');
		db.run('DELETE FROM settings');

		const setting = db.query('INSERT INTO settings (key, value) VALUES ($key, $value)');
		setting.run({ key: 'low_stock_percent', value: String(data.settings.lowStockPercent) });
		setting.run({ key: 'core_total', value: String(data.settings.coreTotal) });

		const brandIds = new Map<string, number>();
		for (const brand of data.brands) {
			const result = db.query('INSERT INTO brands (name) VALUES ($name)').run({ name: brand.name });
			brandIds.set(nameKey(brand.name), Number(result.lastInsertRowid));
		}

		const supportIds = new Map<string, number>();
		for (const support of data.supports) {
			const result = db
				.query(
					'INSERT INTO spool_supports (name, weight_g, quantity) VALUES ($name, $weightG, $quantity)'
				)
				.run({ name: support.name, weightG: support.weightG, quantity: support.quantity });
			supportIds.set(nameKey(support.name), Number(result.lastInsertRowid));
		}

		const insert = db.query(
			`INSERT INTO filaments (
				brand_id, material, line, color_name, color_hex, support_id, has_core,
				added_on, weighed_on, initial_weight_g, gross_weight_g, location, slot
			) VALUES (
				$brandId, $material, $line, $colorName, $colorHex, $supportId, $hasCore,
				$addedOn, $weighedOn, $initialWeightG, $grossWeightG, $location, $slot
			)`
		);

		for (const filament of data.filaments) {
			insert.run({
				brandId: brandIds.get(nameKey(filament.brand))!,
				material: filament.material,
				line: filament.line,
				colorName: filament.colorName,
				colorHex: filament.colorHex,
				supportId: filament.support === null ? null : supportIds.get(nameKey(filament.support))!,
				hasCore: filament.hasCore ? 1 : 0,
				addedOn: filament.addedOn,
				weighedOn: filament.weighedOn ?? filament.addedOn,
				initialWeightG: filament.initialWeightG,
				grossWeightG: filament.grossWeightG,
				location: filament.location,
				slot: filament.slot
			});
		}
	})();

	return {
		filaments: data.filaments.length,
		brands: data.brands.length,
		supports: data.supports.length
	};
}
