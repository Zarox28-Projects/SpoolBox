import { Database } from 'bun:sqlite';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Same variable as the app, so both always point at the same database
const DATABASE_PATH = Bun.env.DATABASE_PATH || './data/spoolbox.db';
const MIGRATIONS_DIR = path.resolve(import.meta.dir, '../migrations');

const [command, ...flags] = Bun.argv.slice(2);

function openDatabase(): Database {
	mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

	const db = new Database(DATABASE_PATH, { create: true, strict: true });
	db.run('PRAGMA journal_mode = WAL');
	db.run('PRAGMA foreign_keys = ON');
	return db;
}

// Same logic as the app's migration runner, reading the files from disk
function migrate(db: Database): void {
	db.run(`
		CREATE TABLE IF NOT EXISTS schema_migrations (
			name       TEXT PRIMARY KEY,
			applied_at TEXT NOT NULL DEFAULT (datetime('now'))
		)
	`);

	const applied = new Set(
		db
			.query<{ name: string }, []>('SELECT name FROM schema_migrations')
			.all()
			.map((row) => row.name)
	);

	const files = readdirSync(MIGRATIONS_DIR)
		.filter((file) => file.endsWith('.sql'))
		.sort((a, b) => a.localeCompare(b));

	for (const name of files) {
		if (applied.has(name)) continue;

		const sql = readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8');
		db.transaction(() => {
			db.run(sql);
			db.query('INSERT INTO schema_migrations (name) VALUES (?)').run(name);
		})();
		console.log(`Applied migration ${name}`);
	}
}

// Demo data

type Location = 'ams' | 'sh01' | 'storage' | 'buffer';

interface SeedFilament {
	brand: string;
	material: string;
	line: string;
	color: string;
	hex: string;
	support: string | null;
	hasCore?: boolean;
	initialG?: number;
	remainingG: number;
	addedOn: string;
	// Defaults to the date added
	weighedOn?: string;
	location: Location;
	slot?: number;
}

const BRANDS = ['Bambu Lab', 'Polymaker', 'eSun', 'Sunlu'];

// "Printed spool" is fully used by the demo filaments, to show an unavailable support
const SUPPORTS = [
	{ name: 'Bambu spool', weightG: 250, quantity: 12 },
	{ name: 'Printed spool', weightG: 180, quantity: 4 }
];

const CORE_TOTAL = 4;

const FILAMENTS: SeedFilament[] = [
	// AMS
	{
		brand: 'Bambu Lab',
		material: 'PLA',
		line: 'Basic',
		color: 'Black',
		hex: '#000000',
		support: 'Bambu spool',
		remainingG: 842,
		addedOn: '2026-10-04',
		weighedOn: '2026-12-10',
		location: 'ams',
		slot: 1
	},
	{
		brand: 'Bambu Lab',
		material: 'PLA',
		line: 'Basic',
		color: 'Orange',
		hex: '#FF6A13',
		support: 'Bambu spool',
		remainingG: 615,
		addedOn: '2026-10-18',
		weighedOn: '2026-12-02',
		location: 'ams',
		slot: 2
	},
	{
		brand: 'Bambu Lab',
		material: 'PETG',
		line: 'HF',
		color: 'Blue',
		hex: '#0056B8',
		support: 'Printed spool',
		hasCore: true,
		remainingG: 960,
		addedOn: '2026-11-02',
		weighedOn: '2026-11-20',
		location: 'ams',
		slot: 3
	},
	{
		brand: 'Bambu Lab',
		material: 'TPU',
		line: '95A HF',
		color: 'White',
		hex: '#FFFFFF',
		support: 'Bambu spool',
		initialG: 500,
		remainingG: 300,
		addedOn: '2026-09-21',
		weighedOn: '2026-12-15',
		location: 'ams',
		slot: 4
	},
	// SH01
	{
		brand: 'Polymaker',
		material: 'PLA',
		line: 'PolyTerra',
		color: 'Gray',
		hex: '#8E9089',
		support: 'Printed spool',
		hasCore: true,
		remainingG: 410,
		addedOn: '2026-08-30',
		location: 'sh01',
		slot: 1
	},
	{
		brand: 'eSun',
		material: 'PETG',
		line: '',
		color: 'Green',
		hex: '#00AE42',
		support: 'Printed spool',
		remainingG: 120,
		addedOn: '2026-07-12',
		location: 'sh01',
		slot: 2
	},
	// Storage
	{
		brand: 'Bambu Lab',
		material: 'ASA',
		line: 'Basic',
		color: 'Turquoise',
		hex: '#00B1B7',
		support: null,
		remainingG: 1000,
		addedOn: '2026-11-20',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'PLA',
		line: 'Silk',
		color: 'Gold',
		hex: '#E4BD68',
		support: null,
		remainingG: 1000,
		addedOn: '2026-11-22',
		location: 'storage'
	},
	{
		brand: 'Polymaker',
		material: 'ABS',
		line: '',
		color: 'Red',
		hex: '#C12E1F',
		support: 'Bambu spool',
		hasCore: true,
		remainingG: 700,
		addedOn: '2026-09-05',
		location: 'storage'
	},
	{
		brand: 'Polymaker',
		material: 'PC',
		line: 'PolyMax',
		color: 'Light Gray',
		hex: '#D1D3D5',
		support: 'Bambu spool',
		remainingG: 780,
		addedOn: '2026-10-27',
		location: 'storage'
	},
	{
		brand: 'Sunlu',
		material: 'PA',
		line: '',
		color: 'Dark Gray',
		hex: '#545454',
		support: 'Printed spool',
		remainingG: 880,
		addedOn: '2026-10-09',
		location: 'storage'
	},
	{
		brand: 'eSun',
		material: 'PVA',
		line: '',
		color: 'Beige',
		hex: '#F7E6DE',
		support: null,
		initialG: 500,
		remainingG: 450,
		addedOn: '2026-06-15',
		location: 'storage'
	},
	{
		brand: 'Sunlu',
		material: 'PLA-CF',
		line: '',
		color: 'Black',
		hex: '#2B2B2B',
		support: null,
		remainingG: 60,
		addedOn: '2026-05-03',
		location: 'storage'
	},
	// Buffer
	{
		brand: 'Bambu Lab',
		material: 'PETG-CF',
		line: '',
		color: 'Black',
		hex: '#2B2B2B',
		support: 'Bambu spool',
		remainingG: 640,
		addedOn: '2026-10-14',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'ABS-GF',
		line: '',
		color: 'Yellow',
		hex: '#F4C20D',
		support: 'Bambu spool',
		remainingG: 900,
		addedOn: '2026-11-03',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'PA-CF',
		line: 'PAHT-CF',
		color: 'Black',
		hex: '#2B2B2B',
		support: 'Bambu spool',
		remainingG: 480,
		addedOn: '2026-09-18',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'PET-CF',
		line: '',
		color: 'Brown',
		hex: '#7A5230',
		support: 'Bambu spool',
		remainingG: 1000,
		addedOn: '2026-11-28',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'PPS-CF',
		line: '',
		color: 'Black',
		hex: '#2B2B2B',
		support: 'Bambu spool',
		remainingG: 1000,
		addedOn: '2026-12-02',
		location: 'storage'
	},
	{
		brand: 'Bambu Lab',
		material: 'PLA',
		line: 'Basic',
		color: 'Magenta',
		hex: '#EC008C',
		support: null,
		remainingG: 1000,
		addedOn: '2026-12-01',
		location: 'buffer'
	}
];

function seed(db: Database): void {
	const existing = db.query<{ count: number }, []>('SELECT COUNT(*) AS count FROM filaments').get()!
		.count;

	if (existing > 0 && !flags.includes('--force')) {
		console.error(
			'The database already contains filaments. Run `bun run db:clear` first, or pass --force.'
		);
		process.exit(1);
	}

	db.transaction(() => {
		const brandIds = new Map<string, number>();
		for (const name of BRANDS) {
			db.query('INSERT INTO brands (name) VALUES ($name) ON CONFLICT (name) DO NOTHING').run({
				name
			});
			brandIds.set(
				name,
				db.query<{ id: number }, { name: string }>('SELECT id FROM brands WHERE name = $name').get({
					name
				})!.id
			);
		}

		const supports = new Map<string, { id: number; weightG: number }>();
		for (const support of SUPPORTS) {
			db.query(
				`INSERT INTO spool_supports (name, weight_g, quantity) VALUES ($name, $weightG, $quantity)
				ON CONFLICT (name) DO UPDATE SET weight_g = excluded.weight_g, quantity = excluded.quantity`
			).run({ name: support.name, weightG: support.weightG, quantity: support.quantity });
			supports.set(support.name, {
				id: db
					.query<{ id: number }, { name: string }>(
						'SELECT id FROM spool_supports WHERE name = $name'
					)
					.get({ name: support.name })!.id,
				weightG: support.weightG
			});
		}

		db.query(
			`INSERT INTO settings (key, value) VALUES ('core_total', $value)
			ON CONFLICT (key) DO UPDATE SET value = excluded.value`
		).run({ value: String(CORE_TOTAL) });

		const insert = db.query(
			`INSERT INTO filaments (
				brand_id, material, line, color_name, color_hex, support_id, has_core,
				added_on, weighed_on, initial_weight_g, gross_weight_g, location, slot
			) VALUES (
				$brandId, $material, $line, $colorName, $colorHex, $supportId, $hasCore,
				$addedOn, $weighedOn, $initialWeightG, $grossWeightG, $location, $slot
			)`
		);

		for (const filament of FILAMENTS) {
			const support = filament.support ? supports.get(filament.support)! : null;

			insert.run({
				brandId: brandIds.get(filament.brand)!,
				material: filament.material,
				line: filament.line,
				colorName: filament.color,
				colorHex: filament.hex,
				supportId: support?.id ?? null,
				hasCore: filament.hasCore ? 1 : 0,
				addedOn: filament.addedOn,
				weighedOn: filament.weighedOn ?? filament.addedOn,
				initialWeightG: filament.initialG ?? 1000,
				// The weighing includes the support, like on a real scale
				grossWeightG: filament.remainingG + (support?.weightG ?? 0),
				location: filament.location,
				slot: filament.slot ?? null
			});
		}
	})();

	console.log(
		`Seeded ${FILAMENTS.length} filaments, ${BRANDS.length} brands and ${SUPPORTS.length} supports.`
	);
}

function clear(db: Database): void {
	if (
		!flags.includes('--yes') &&
		!confirm(`Delete all filaments, brands and spool supports from ${DATABASE_PATH}?`)
	) {
		console.log('Cancelled.');
		return;
	}

	// Filaments first: they reference brands and supports
	db.transaction(() => {
		db.run('DELETE FROM filaments');
		db.run('DELETE FROM spool_supports');
		db.run('DELETE FROM brands');
		db.run("DELETE FROM color_presets WHERE source = 'user'");
		// The app falls back to its defaults when a setting is missing
		db.run('DELETE FROM settings');
	})();

	console.log('Database cleared (the default color palette is kept).');
}

const db = openDatabase();
migrate(db);

switch (command) {
	case 'seed':
		seed(db);
		break;
	case 'clear':
		clear(db);
		break;
	default:
		console.error('Usage: bun scripts/db.ts <seed|clear> [--yes] [--force]');
		process.exit(1);
}

db.close();
