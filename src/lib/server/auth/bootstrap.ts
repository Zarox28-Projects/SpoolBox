import { createLogger } from '#lib/server/logger.js';

import { generatePassword, hashPassword } from './password.ts';
import { countUsers, createUser } from './users.ts';

const log = createLogger({ module: 'auth' });

export const DEFAULT_ADMIN_USERNAME = 'admin';

// Printed straight to stdout, outside the structured logger, so it cannot be missed
function printCredentials(username: string, password: string): void {
	const lines = [
		'SPOOLBOX · FIRST START',
		'',
		'An account has been created. Log in with:',
		'',
		`  Username : ${username}`,
		`  Password : ${password}`,
		'',
		'Change them in Settings > Account.',
		'This password is shown only once.'
	];

	const width = Math.max(...lines.map((line) => line.length));
	const border = '═'.repeat(width + 4);

	console.log(
		[
			'',
			`\x1b[33m╔${border}╗`,
			...lines.map((line) => `║  ${line.padEnd(width)}  ║`),
			`╚${border}╝\x1b[0m`,
			''
		].join('\n')
	);
}

// Runs at every start. When the database has no account yet (first install, or an existing
// deployment that has just received the auth migration), an admin is created and its random
// password is printed once in the console. It can then be changed from the settings page.
export async function ensureAdmin(): Promise<string | null> {
	if (countUsers() > 0) return null;

	const password = generatePassword();
	createUser(DEFAULT_ADMIN_USERNAME, await hashPassword(password));

	printCredentials(DEFAULT_ADMIN_USERNAME, password);
	log.warn('Initial account created, see the credentials above');

	return password;
}
