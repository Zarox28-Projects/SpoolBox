import type { Brand, ColorPreset, CoreInventory, Support } from '#lib/types.js';

import { db } from '../db/index.ts';

interface SupportRow {
	id: number;
	name: string;
	weight_g: number;
	quantity: number;
	used: number;
}

export type DeleteResult = 'deleted' | 'not-found' | 'in-use';

function isForeignKeyError(error: unknown): boolean {
	return error instanceof Error && error.message.includes('FOREIGN KEY');
}

// Brands

export function listBrands(): Brand[] {
	return db.query<Brand, []>('SELECT id, name FROM brands ORDER BY name').all();
}

// Returns the id of the brand, creating it if the name is new (case-insensitive)
export function getOrCreateBrand(name: string): number {
	db.query('INSERT INTO brands (name) VALUES ($name) ON CONFLICT (name) DO NOTHING').run({ name });
	return db
		.query<{ id: number }, { name: string }>('SELECT id FROM brands WHERE name = $name')
		.get({
			name
		})!.id;
}

// Returns 'taken' when another brand already has this name (case-insensitive)
export function renameBrand(id: number, name: string): 'updated' | 'not-found' | 'taken' {
	try {
		const changes = db
			.query('UPDATE brands SET name = $name WHERE id = $id')
			.run({ id, name }).changes;
		return changes > 0 ? 'updated' : 'not-found';
	} catch (error) {
		if (isUniqueError(error)) return 'taken';
		throw error;
	}
}

export function deleteBrand(id: number): DeleteResult {
	try {
		return db.query('DELETE FROM brands WHERE id = $id').run({ id }).changes > 0
			? 'deleted'
			: 'not-found';
	} catch (error) {
		if (isForeignKeyError(error)) return 'in-use';
		throw error;
	}
}

// Spool supports

function toSupport(row: SupportRow): Support {
	return {
		id: row.id,
		name: row.name,
		weightG: row.weight_g,
		quantity: row.quantity,
		used: row.used
	};
}

// `used` is computed from the filaments, never stored
export function listSupports(): Support[] {
	return db
		.query<SupportRow, []>(
			`SELECT s.id, s.name, s.weight_g, s.quantity, COUNT(f.id) AS used
			FROM spool_supports s
			LEFT JOIN filaments f ON f.support_id = s.id
			GROUP BY s.id
			ORDER BY s.name`
		)
		.all()
		.map(toSupport);
}

// Returns null when a support with the same name already exists (case-insensitive)
export function createSupport(name: string, weightG: number, quantity: number): Support | null {
	try {
		const result = db
			.query(
				'INSERT INTO spool_supports (name, weight_g, quantity) VALUES ($name, $weightG, $quantity)'
			)
			.run({ name, weightG, quantity });
		return { id: Number(result.lastInsertRowid), name, weightG, quantity, used: 0 };
	} catch (error) {
		if (isUniqueError(error)) return null;
		throw error;
	}
}

// The remaining weight of the filaments is computed from the support weight, so they follow it
export function setSupportWeight(id: number, weightG: number): 'updated' | 'not-found' {
	const changes = db
		.query('UPDATE spool_supports SET weight_g = $weightG WHERE id = $id')
		.run({ id, weightG }).changes;
	return changes > 0 ? 'updated' : 'not-found';
}

export type QuantityResult = 'updated' | 'not-found' | 'below-usage';

// The quantity owned cannot drop below what is currently in use
export function setSupportQuantity(id: number, quantity: number): QuantityResult {
	const { used } = db
		.query<{ used: number }, { id: number }>(
			'SELECT COUNT(*) AS used FROM filaments WHERE support_id = $id'
		)
		.get({ id })!;
	if (quantity < used) return 'below-usage';

	const changes = db
		.query('UPDATE spool_supports SET quantity = $quantity WHERE id = $id')
		.run({ id, quantity }).changes;
	return changes > 0 ? 'updated' : 'not-found';
}

export function deleteSupport(id: number): DeleteResult {
	try {
		return db.query('DELETE FROM spool_supports WHERE id = $id').run({ id }).changes > 0
			? 'deleted'
			: 'not-found';
	} catch (error) {
		if (isForeignKeyError(error)) return 'in-use';
		throw error;
	}
}

function isUniqueError(error: unknown): boolean {
	return error instanceof Error && error.message.includes('UNIQUE');
}

// Spool cores: the total is a setting, the usage is counted from the filaments

export function getCoreInventory(): CoreInventory {
	const setting = db
		.query<{ value: string }, []>("SELECT value FROM settings WHERE key = 'core_total'")
		.get();
	const { used } = db
		.query<{ used: number }, []>('SELECT COUNT(*) AS used FROM filaments WHERE has_core = 1')
		.get()!;
	return { total: setting ? Number(setting.value) : 0, used };
}

export function setCoreTotal(total: number): QuantityResult {
	if (total < getCoreInventory().used) return 'below-usage';

	db.query(
		`INSERT INTO settings (key, value) VALUES ('core_total', $value)
		ON CONFLICT (key) DO UPDATE SET value = excluded.value`
	).run({ value: String(total) });
	return 'updated';
}

// Color presets

export function listColors(): ColorPreset[] {
	return db
		.query<ColorPreset, []>('SELECT id, name, hex FROM color_presets ORDER BY position, name')
		.all();
}

// Settings

export function getLowStockPercent(): number {
	const row = db
		.query<{ value: string }, []>("SELECT value FROM settings WHERE key = 'low_stock_percent'")
		.get();
	return row ? Number(row.value) : 10;
}

export function setLowStockPercent(percent: number): void {
	db.query(
		`INSERT INTO settings (key, value) VALUES ('low_stock_percent', $value)
		ON CONFLICT (key) DO UPDATE SET value = excluded.value`
	).run({ value: String(percent) });
}
