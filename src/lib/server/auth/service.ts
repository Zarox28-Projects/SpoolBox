import { createLogger } from '#lib/server/logger.js';

import { hashPassword, verifyPassword } from './password.ts';
import { createSession, deleteOtherSessions } from './sessions.ts';
import { recordFailure, recordSuccess, retryAfter } from './throttle.ts';
import {
	findByUsername,
	getPasswordHash,
	setPasswordHash,
	setUsername,
	type User
} from './users.ts';

const log = createLogger({ module: 'auth' });

export type LoginResult =
	| { status: 'ok'; user: User; token: string; expiresAt: number }
	| { status: 'invalid' }
	| { status: 'throttled'; retryAfter: number };

// `source` identifies the client (IP address) for throttling
export async function login(
	username: string,
	password: string,
	source: string,
	now = Date.now()
): Promise<LoginResult> {
	const wait = retryAfter(source, now);
	if (wait > 0) return { status: 'throttled', retryAfter: wait };

	const account = findByUsername(username);
	const valid = await verifyPassword(password, account?.passwordHash ?? null);

	if (!account || !valid) {
		recordFailure(source, now);
		log.warn({ source }, 'Failed login attempt');
		return { status: 'invalid' };
	}

	recordSuccess(source);
	const session = createSession(account.id, now);
	log.info({ username: account.username }, 'User logged in');

	const user: User = {
		id: account.id,
		username: account.username,
		oidcIssuer: account.oidcIssuer,
		oidcSubject: account.oidcSubject
	};
	return { status: 'ok', user, ...session };
}

export type ChangeResult = 'ok' | 'wrong-password' | 'taken';

export function renameUser(userId: number, username: string): ChangeResult {
	if (!setUsername(userId, username)) return 'taken';
	log.info({ userId, username }, 'Username changed');
	return 'ok';
}

export async function changePassword(
	userId: number,
	current: string,
	next: string,
	keepToken: string | null
): Promise<ChangeResult> {
	if (!(await verifyPassword(current, getPasswordHash(userId)))) return 'wrong-password';

	setPasswordHash(userId, await hashPassword(next));
	deleteOtherSessions(userId, keepToken);
	log.info({ userId }, 'Password changed');
	return 'ok';
}
