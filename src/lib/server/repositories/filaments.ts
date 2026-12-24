import type { FilamentInput, Placement } from '#lib/schemas/filament.js';
import type { Filament } from '#lib/types.js';

import { db } from '../db/index.ts';

interface FilamentRow {
	id: number;
	brand_id: number;
	brand_name: string;
	material: Filament['material'];
	line: string;
	color_name: string;
	color_hex: string;
	support_id: number | null;
	has_core: number;
	added_on: string;
	weighed_on: string;
	initial_weight_g: number;
	gross_weight_g: number;
	remaining_g: number;
	remaining_pct: number;
	location: Filament['location'];
	slot: number | null;
}

function toFilament(row: FilamentRow): Filament {
	return {
		id: row.id,
		brandId: row.brand_id,
		brandName: row.brand_name,
		material: row.material,
		line: row.line,
		colorName: row.color_name,
		colorHex: row.color_hex,
		supportId: row.support_id,
		hasCore: row.has_core === 1,
		addedOn: row.added_on,
		weighedOn: row.weighed_on,
		initialWeightG: row.initial_weight_g,
		grossWeightG: row.gross_weight_g,
		remainingG: row.remaining_g,
		remainingPct: row.remaining_pct,
		location: row.location,
		slot: row.slot
	};
}

function toParams(input: FilamentInput) {
	return {
		brandId: input.brandId,
		material: input.material,
		line: input.line,
		colorName: input.colorName,
		colorHex: input.colorHex,
		supportId: input.supportId,
		hasCore: input.hasCore ? 1 : 0,
		addedOn: input.addedOn,
		initialWeightG: input.initialWeightG,
		grossWeightG: input.grossWeightG
	};
}

export function listFilaments(): Filament[] {
	return db
		.query<FilamentRow, []>(
			'SELECT * FROM filaments_view ORDER BY location, slot, brand_name, color_name'
		)
		.all()
		.map(toFilament);
}

export function getFilament(id: number): Filament | null {
	const row = db
		.query<FilamentRow, { id: number }>('SELECT * FROM filaments_view WHERE id = $id')
		.get({ id });
	return row ? toFilament(row) : null;
}

export function findBySlot(location: Filament['location'], slot: number): Filament | null {
	const row = db
		.query<FilamentRow, { location: string; slot: number }>(
			'SELECT * FROM filaments_view WHERE location = $location AND slot = $slot'
		)
		.get({ location, slot });
	return row ? toFilament(row) : null;
}

// New filaments start in the buffer unless a placement is given.
// The weight entered now is a weighing, whatever the date added.
export function createFilament(
	input: FilamentInput,
	placement: Placement = { location: 'buffer', slot: null }
): Filament {
	const result = db
		.query(
			`INSERT INTO filaments (
				brand_id, material, line, color_name, color_hex, support_id,
				has_core, added_on, weighed_on, initial_weight_g, gross_weight_g, location, slot
			) VALUES (
				$brandId, $material, $line, $colorName, $colorHex, $supportId,
				$hasCore, $addedOn, date('now'), $initialWeightG, $grossWeightG, $location, $slot
			)`
		)
		.run({ ...toParams(input), location: placement.location, slot: placement.slot });

	return getFilament(Number(result.lastInsertRowid))!;
}

// A new weight on the scale is a new weighing, and so is a spool the user says was weighed again
// with the same result. Saving anything else leaves the date alone
// (in an UPDATE, every column on the right still holds its old value)
export function updateFilament(
	id: number,
	input: FilamentInput,
	{ weighedToday = false }: { weighedToday?: boolean } = {}
): Filament | null {
	db.query(
		`UPDATE filaments SET
			brand_id = $brandId, material = $material, line = $line,
			color_name = $colorName, color_hex = $colorHex, support_id = $supportId,
			has_core = $hasCore, added_on = $addedOn,
			weighed_on = CASE
				WHEN $weighedToday = 1 OR gross_weight_g <> $grossWeightG THEN date('now')
				ELSE weighed_on
			END,
			initial_weight_g = $initialWeightG, gross_weight_g = $grossWeightG,
			updated_at = datetime('now')
		WHERE id = $id`
	).run({ ...toParams(input), weighedToday: weighedToday ? 1 : 0, id });

	return getFilament(id);
}

export function deleteFilament(id: number): boolean {
	return db.query('DELETE FROM filaments WHERE id = $id').run({ id }).changes > 0;
}

// Low-level placement update: validation and swapping live in the placement service
export function setPlacement(id: number, placement: Placement): void {
	db.query(
		`UPDATE filaments
		SET location = $location, slot = $slot, updated_at = datetime('now')
		WHERE id = $id`
	).run({ id, location: placement.location, slot: placement.slot });
}
