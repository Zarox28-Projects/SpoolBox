import path from 'node:path';

import { createLogger } from '#lib/server/logger.js';

import { db } from './index.ts';

const log = createLogger({ module: 'migrate' });

// Migrations are bundled into the server build, so no filesystem access is needed in production
const migrations = import.meta.glob<string>('/migrations/*.sql', {
	query: '?raw',
	import: 'default',
	eager: true
});

export function migrate(): void {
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

	const pending = Object.entries(migrations)
		.map(([file, sql]) => ({ name: path.basename(file), sql }))
		.sort((a, b) => a.name.localeCompare(b.name))
		.filter((migration) => !applied.has(migration.name));

	for (const { name, sql } of pending) {
		log.info({ name }, 'Applying migration');

		db.transaction(() => {
			db.run(sql);
			db.query('INSERT INTO schema_migrations (name) VALUES (?)').run(name);
		})();
	}

	log.info({ applied: pending.length }, 'Migrations up to date');
}
