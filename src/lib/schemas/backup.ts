import { z } from 'zod';

import { LOCATIONS, SLOT_CAPACITY, type Location } from '#lib/constants.js';

export const BACKUP_VERSION = 1;

// Names are unique regardless of case in the database
export const nameKey = (value: string) => value.trim().toLowerCase();

const name = z.string().trim().min(1).max(100);

function slotMatchesLocation(filament: { location: Location; slot: number | null }) {
	const capacity = SLOT_CAPACITY[filament.location];
	if (capacity === 0) return filament.slot === null;
	return filament.slot !== null && filament.slot >= 1 && filament.slot <= capacity;
}

const filamentSchema = z
	.object({
		brand: name,
		// Any non-empty text, so a backup stays importable if the list of materials changes
		material: z.string().trim().min(1).max(30),
		line: z.string().trim().max(50),
		colorName: name,
		colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
		support: name.nullable(),
		hasCore: z.boolean(),
		addedOn: z.iso.date(),
		// Missing from the backups made before it existed: the date added is used then
		weighedOn: z.iso.date().optional(),
		initialWeightG: z.number().positive().max(10_000),
		grossWeightG: z.number().min(0).max(20_000),
		location: z.enum(LOCATIONS),
		slot: z.number().int().nullable()
	})
	.refine(slotMatchesLocation, { message: 'The slot does not match the location', path: ['slot'] })
	.refine((filament) => !filament.hasCore || filament.support !== null, {
		message: 'A spool core needs a spool support',
		path: ['hasCore']
	});

const dataSchema = z.object({
	settings: z.object({
		lowStockPercent: z.number().int().min(1).max(99),
		coreTotal: z.number().int().min(0).max(999)
	}),
	brands: z.array(z.object({ name })),
	supports: z.array(
		z.object({
			name,
			weightG: z.number().positive().max(1000),
			quantity: z.number().int().min(0).max(999)
		})
	),
	filaments: z.array(filamentSchema)
});

type BackupData = z.infer<typeof dataSchema>;

const hasDuplicates = (names: string[]) => new Set(names.map(nameKey)).size !== names.length;

function referencesExist(data: BackupData) {
	const brands = new Set(data.brands.map((brand) => nameKey(brand.name)));
	const supports = new Set(data.supports.map((support) => nameKey(support.name)));
	return data.filaments.every(
		(filament) =>
			brands.has(nameKey(filament.brand)) &&
			(filament.support === null || supports.has(nameKey(filament.support)))
	);
}

function slotsAreUnique(data: BackupData) {
	const used = data.filaments
		.filter((filament) => filament.slot !== null)
		.map((filament) => `${filament.location}:${filament.slot}`);
	return new Set(used).size === used.length;
}

// The file must not use more supports or cores than it says you own
function stockIsRespected(data: BackupData) {
	const usage = new Map<string, number>();
	for (const filament of data.filaments) {
		if (filament.support === null) continue;
		const key = nameKey(filament.support);
		usage.set(key, (usage.get(key) ?? 0) + 1);
	}

	const supportsOk = data.supports.every(
		(support) => (usage.get(nameKey(support.name)) ?? 0) <= support.quantity
	);
	const cores = data.filaments.filter((filament) => filament.hasCore).length;
	return supportsOk && cores <= data.settings.coreTotal;
}

export const backupSchema = z.object({
	app: z.literal('spoolbox'),
	version: z.literal(BACKUP_VERSION),
	exportedAt: z.iso.datetime(),
	data: dataSchema
		.refine((data) => !hasDuplicates(data.brands.map((brand) => brand.name)), {
			message: 'Two brands have the same name'
		})
		.refine((data) => !hasDuplicates(data.supports.map((support) => support.name)), {
			message: 'Two spool supports have the same name'
		})
		.refine(referencesExist, { message: 'A filament uses an unknown brand or spool support' })
		.refine(slotsAreUnique, { message: 'Two filaments are in the same slot' })
		.refine(stockIsRespected, { message: 'The file uses more supports or cores than it lists' })
});

export type Backup = z.infer<typeof backupSchema>;
