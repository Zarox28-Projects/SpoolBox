import type { Brand, ColorPreset, Support } from '#lib/types.js';

import { db } from '../db/index.ts';

interface SupportRow {
	id: number;
	name: string;
	weight_g: number;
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
	return { id: row.id, name: row.name, weightG: row.weight_g };
}

export function listSupports(): Support[] {
	return db
		.query<SupportRow, []>('SELECT id, name, weight_g FROM spool_supports ORDER BY name')
		.all()
		.map(toSupport);
}

// Returns null when a support with the same name already exists (case-insensitive)
export function createSupport(name: string, weightG: number): Support | null {
	try {
		const result = db
			.query('INSERT INTO spool_supports (name, weight_g) VALUES ($name, $weightG)')
			.run({ name, weightG });
		return { id: Number(result.lastInsertRowid), name, weightG };
	} catch (error) {
		if (isUniqueError(error)) return null;
		throw error;
	}
}

export function updateSupport(id: number, name: string, weightG: number): boolean {
	return (
		db
			.query('UPDATE spool_supports SET name = $name, weight_g = $weightG WHERE id = $id')
			.run({ id, name, weightG }).changes > 0
	);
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
