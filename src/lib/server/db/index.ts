import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

import { building } from '$app/env';
import { DATABASE_PATH } from '$app/env/private';

import { createLogger } from '#lib/server/logger.js';

const log = createLogger({ module: 'db' });

function open(): Database {
	mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

	const database = new Database(DATABASE_PATH, { create: true, strict: true });
	database.run('PRAGMA journal_mode = WAL');
	database.run('PRAGMA foreign_keys = ON');
	database.run('PRAGMA busy_timeout = 5000');

	log.info({ path: DATABASE_PATH }, 'Database opened');
	return database;
}

// Cache the connection on globalThis so dev-mode HMR does not open a new one on every reload
const globalForDb = globalThis as typeof globalThis & { __spoolboxDb?: Database };

// During `vite build`, SvelteKit loads the server modules to analyse the routes: no database must
// be opened then. Nothing uses `db` at import time, only inside functions called at runtime.
export const db: Database = building
	? (undefined as unknown as Database)
	: (globalForDb.__spoolboxDb ??= open());
