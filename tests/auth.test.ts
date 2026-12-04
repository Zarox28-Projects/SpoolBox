import { beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { ensureAdmin } from '../src/lib/server/auth/bootstrap.ts';
import { isApiPath, isPublicPath, safeRedirectTarget } from '../src/lib/server/auth/guard.ts';
import { generatePassword, hashPassword } from '../src/lib/server/auth/password.ts';
import { changePassword, login, renameUser } from '../src/lib/server/auth/service.ts';
import {
	createSession,
	deleteOtherSessions,
	deleteSession,
	purgeExpiredSessions,
	SESSION_TTL_MS,
	validateSession
} from '../src/lib/server/auth/sessions.ts';
import { resetThrottle } from '../src/lib/server/auth/throttle.ts';
import {
	countUsers,
	createUser,
	findByOidc,
	findByUsername,
	linkOidc
} from '../src/lib/server/auth/users.ts';
import { db } from '../src/lib/server/db/index.ts';

beforeAll(() => {
	spyOn(console, 'log').mockImplementation(() => {});
});

beforeEach(() => {
	db.run('DELETE FROM sessions');
	db.run('DELETE FROM users');
	resetThrottle();
});

async function addUser(username = 'Alexian', password = 'correct horse') {
	return createUser(username, await hashPassword(password));
}

describe('ensureAdmin', () => {
	test('creates the admin with a random password on an empty database', async () => {
		const password = await ensureAdmin();

		expect(password).toHaveLength(20);
		expect(countUsers()).toBe(1);
		expect(findByUsername('admin')).not.toBeNull();
		expect((await login('admin', password!, 'ip')).status).toBe('ok');
	});

	test('does nothing once an account exists', async () => {
		await addUser();
		expect(await ensureAdmin()).toBeNull();
		expect(countUsers()).toBe(1);
	});

	test('generates different passwords without ambiguous characters', () => {
		const a = generatePassword();
		const b = generatePassword();
		expect(a).not.toBe(b);
		expect(a).toMatch(/^[A-HJ-NP-Za-km-z2-9]+$/);
	});
});

describe('login', () => {
	test('accepts the right password, whatever the case of the username', async () => {
		await addUser('Alexian', 'secret-pass');
		const result = await login('alexian', 'secret-pass', 'ip');
		expect(result.status).toBe('ok');
	});

	test('rejects a wrong password and an unknown user the same way', async () => {
		await addUser('Alexian', 'secret-pass');
		expect((await login('Alexian', 'nope', 'ip')).status).toBe('invalid');
		expect((await login('ghost', 'secret-pass', 'ip')).status).toBe('invalid');
	});

	test('locks the client after 5 failures, then lets it retry', async () => {
		await addUser('Alexian', 'secret-pass');
		const now = 1_000_000;

		for (let i = 0; i < 5; i++) await login('Alexian', 'bad', 'ip', now);

		const locked = await login('Alexian', 'secret-pass', 'ip', now + 1000);
		expect(locked.status).toBe('throttled');

		const later = await login('Alexian', 'secret-pass', 'ip', now + 6 * 60 * 1000);
		expect(later.status).toBe('ok');
	});

	test('another client is not locked', async () => {
		await addUser('Alexian', 'secret-pass');
		for (let i = 0; i < 5; i++) await login('Alexian', 'bad', 'attacker');
		expect((await login('Alexian', 'secret-pass', 'me')).status).toBe('ok');
	});
});

describe('sessions', () => {
	test('a created session is valid, the stored value is not the token', async () => {
		const user = await addUser();
		const { token } = createSession(user.id);

		expect(validateSession(token)?.user.username).toBe('Alexian');
		const stored = db.query<{ token_hash: string }, []>('SELECT token_hash FROM sessions').get()!;
		expect(stored.token_hash).not.toBe(token);
	});

	test('an unknown token is rejected', () => {
		expect(validateSession('nope')).toBeNull();
	});

	test('an expired session is rejected and removed', async () => {
		const user = await addUser();
		const { token } = createSession(user.id, 1000);

		expect(validateSession(token, 1000 + SESSION_TTL_MS + 1)).toBeNull();
		expect(db.query('SELECT 1 FROM sessions').get()).toBeNull();
	});

	test('a session past half of its life is extended', async () => {
		const user = await addUser();
		const { token } = createSession(user.id, 0);

		const fresh = validateSession(token, SESSION_TTL_MS / 4);
		expect(fresh?.renewed).toBe(false);

		const old = validateSession(token, SESSION_TTL_MS * 0.75);
		expect(old?.renewed).toBe(true);
		expect(old?.expiresAt).toBe(SESSION_TTL_MS * 0.75 + SESSION_TTL_MS);
	});

	test('logout removes the session', async () => {
		const user = await addUser();
		const { token } = createSession(user.id);
		deleteSession(token);
		expect(validateSession(token)).toBeNull();
	});

	test('deleting other sessions keeps the current one', async () => {
		const user = await addUser();
		const current = createSession(user.id);
		const other = createSession(user.id);

		deleteOtherSessions(user.id, current.token);

		expect(validateSession(current.token)).not.toBeNull();
		expect(validateSession(other.token)).toBeNull();
	});

	test('purge removes only expired sessions', async () => {
		const user = await addUser();
		createSession(user.id, 0);
		const live = createSession(user.id, Date.now());

		expect(purgeExpiredSessions(Date.now())).toBe(1);
		expect(validateSession(live.token)).not.toBeNull();
	});

	test('deleting a user removes its sessions', async () => {
		const user = await addUser();
		createSession(user.id);
		db.run('DELETE FROM users');
		expect(db.query('SELECT 1 FROM sessions').get()).toBeNull();
	});
});

describe('account changes', () => {
	test('renames the account, case-insensitively unique', async () => {
		const user = await addUser('admin');
		await addUser('Other');

		expect(renameUser(user.id, 'Alexian')).toBe('ok');
		expect(renameUser(user.id, 'other')).toBe('taken');
		expect(findByUsername('alexian')?.id).toBe(user.id);
	});

	test('changing the password needs the current one and logs out other devices', async () => {
		const user = await addUser('Alexian', 'old-password');
		const current = createSession(user.id);
		const other = createSession(user.id);

		expect(await changePassword(user.id, 'wrong', 'new-password', current.token)).toBe(
			'wrong-password'
		);
		expect(await changePassword(user.id, 'old-password', 'new-password', current.token)).toBe('ok');

		expect(validateSession(current.token)).not.toBeNull();
		expect(validateSession(other.token)).toBeNull();
		expect((await login('Alexian', 'old-password', 'ip')).status).toBe('invalid');
		expect((await login('Alexian', 'new-password', 'ip')).status).toBe('ok');
	});
});

describe('oidc link columns', () => {
	test('a subject identifies one user only', async () => {
		const a = await addUser('a');
		const b = await addUser('b');

		linkOidc(a.id, 'https://idp/', 'sub-1');
		expect(findByOidc('https://idp/', 'sub-1')?.id).toBe(a.id);
		expect(() => linkOidc(b.id, 'https://idp/', 'sub-1')).toThrow();
	});

	test('issuer and subject go together', async () => {
		await addUser('a');
		expect(() =>
			db.run("UPDATE users SET oidc_issuer = 'https://idp/' WHERE username = 'a'")
		).toThrow();
	});
});

describe('guard', () => {
	test('public paths', () => {
		expect(isPublicPath('/health')).toBe(true);
		expect(isPublicPath('/login')).toBe(true);
		expect(isPublicPath('/auth/oidc/callback')).toBe(true);
		expect(isPublicPath('/settings')).toBe(false);
		expect(isPublicPath('/')).toBe(false);
		expect(isPublicPath('/healthz')).toBe(false);
		expect(isPublicPath('/loginx')).toBe(false);
	});

	test('api paths', () => {
		expect(isApiPath('/api/filaments')).toBe(true);
		expect(isApiPath('/apiary')).toBe(false);
	});

	test('redirect targets must stay local', () => {
		expect(safeRedirectTarget('/settings')).toBe('/settings');
		expect(safeRedirectTarget('//evil.com')).toBe('/');
		expect(safeRedirectTarget('https://evil.com')).toBe('/');
		expect(safeRedirectTarget('/\\evil.com')).toBe('/');
		expect(safeRedirectTarget(null)).toBe('/');
	});
});
