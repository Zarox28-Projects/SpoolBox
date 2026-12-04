import { mock } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// SvelteKit's virtual modules only exist inside Vite: they are replaced here, with an in-memory database
mock.module('$app/env', () => ({ building: false }));
mock.module('$app/env/private', () => ({ DATABASE_PATH: ':memory:', LOG_LEVEL: 'silent' }));

interface SilentLogger {
	info(): void;
	warn(): void;
	error(): void;
	debug(): void;
	child(): SilentLogger;
}

// The real logger starts a pino-pretty worker thread, which tests do not need
function silentLogger(): SilentLogger {
	const noop = () => undefined;
	const logger: SilentLogger = {
		info: noop,
		warn: noop,
		error: noop,
		debug: noop,
		child: () => logger
	};
	return logger;
}

mock.module('#lib/server/logger.js', () => ({
	createLogger: silentLogger,
	logger: silentLogger(),
	formatDuration: () => ''
}));

// The app applies its migrations through Vite's import.meta.glob, which Bun does not have:
// the same SQL files are applied here, in order
const { db } = await import('#lib/server/db/index.js');
const directory = path.resolve(import.meta.dir, '../../../../migrations');

for (const file of readdirSync(directory)
	.filter((name) => name.endsWith('.sql'))
	.sort()) {
	db.run(readFileSync(path.join(directory, file), 'utf8'));
}
