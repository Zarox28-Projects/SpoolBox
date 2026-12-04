import { db } from '../db/index.ts';
import { getUser, type User } from './users.ts';

export const SESSION_COOKIE = 'spoolbox_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const sha256 = (value: string) => new Bun.CryptoHasher('sha256').update(value).digest('hex');

export interface Session {
	user: User;
	// Set when the expiry was pushed back: the cookie must be sent again with the new date
	expiresAt: number;
	renewed: boolean;
}

export function createSession(
	userId: number,
	now = Date.now()
): { token: string; expiresAt: number } {
	const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
	const expiresAt = now + SESSION_TTL_MS;

	db.query(
		'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($hash, $userId, $expiresAt)'
	).run({ hash: sha256(token), userId, expiresAt });

	return { token, expiresAt };
}

// Sessions slide: once half of the lifetime is gone, using the app extends it again
export function validateSession(token: string, now = Date.now()): Session | null {
	const hash = sha256(token);
	const row = db
		.query<{ user_id: number; expires_at: number }, { hash: string }>(
			'SELECT user_id, expires_at FROM sessions WHERE token_hash = $hash'
		)
		.get({ hash });
	if (!row) return null;

	if (row.expires_at <= now) {
		deleteSession(token);
		return null;
	}

	const user = getUser(row.user_id);
	if (!user) return null;

	if (row.expires_at - now < SESSION_TTL_MS / 2) {
		const expiresAt = now + SESSION_TTL_MS;
		db.query('UPDATE sessions SET expires_at = $expiresAt WHERE token_hash = $hash').run({
			hash,
			expiresAt
		});
		return { user, expiresAt, renewed: true };
	}

	return { user, expiresAt: row.expires_at, renewed: false };
}

export function deleteSession(token: string): void {
	db.query('DELETE FROM sessions WHERE token_hash = $hash').run({ hash: sha256(token) });
}

// After a password change, every other device has to log in again
export function deleteOtherSessions(userId: number, keepToken: string | null): void {
	db.query('DELETE FROM sessions WHERE user_id = $userId AND token_hash IS NOT $keep').run({
		userId,
		keep: keepToken === null ? null : sha256(keepToken)
	});
}

export function purgeExpiredSessions(now = Date.now()): number {
	return db.query('DELETE FROM sessions WHERE expires_at <= $now').run({ now }).changes;
}
