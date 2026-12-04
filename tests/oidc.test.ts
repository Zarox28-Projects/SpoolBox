import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import { saveOidcConfig } from '../src/lib/server/auth/oidc-config.ts';
import {
	beginLogin,
	checkProvider,
	clearOidcCache,
	completeLogin
} from '../src/lib/server/auth/oidc.ts';
import { hashPassword } from '../src/lib/server/auth/password.ts';
import { validateSession } from '../src/lib/server/auth/sessions.ts';
import { createUser, findByUsername } from '../src/lib/server/auth/users.ts';
import { db } from '../src/lib/server/db/index.ts';

// A minimal OpenID provider on a local HTTP port, signing real ID tokens
const keys = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test', alg: 'RS256', use: 'sig' };

let server: ReturnType<typeof Bun.serve>;
let issuer: string;

interface Grant {
	challenge: string;
	nonce: string;
	redirectUri: string;
	claims: Record<string, unknown>;
}
const grants = new Map<string, Grant>();
let nonceOverride: string | undefined;

async function sha256Base64Url(value: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
	return Buffer.from(digest).toString('base64url');
}

beforeAll(() => {
	spyOn(console, 'log').mockImplementation(() => {});

	server = Bun.serve({
		port: 0,
		async fetch(request) {
			const url = new URL(request.url);

			if (url.pathname === '/application/o/spoolbox/.well-known/openid-configuration') {
				return Response.json({
					issuer,
					authorization_endpoint: `${issuer}authorize/`,
					token_endpoint: `${issuer}token/`,
					jwks_uri: `${issuer}jwks/`,
					response_types_supported: ['code'],
					subject_types_supported: ['public'],
					id_token_signing_alg_values_supported: ['RS256'],
					code_challenge_methods_supported: ['S256']
				});
			}

			if (url.pathname.endsWith('/jwks/')) return Response.json({ keys: [jwk] });

			if (url.pathname.endsWith('/token/')) {
				const form = new URLSearchParams(await request.text());
				const grant = grants.get(form.get('code') ?? '');
				if (!grant || form.get('redirect_uri') !== grant.redirectUri) {
					return Response.json({ error: 'invalid_grant' }, { status: 400 });
				}
				if ((await sha256Base64Url(form.get('code_verifier') ?? '')) !== grant.challenge) {
					return Response.json({ error: 'invalid_grant' }, { status: 400 });
				}
				if (form.get('client_id') !== 'spoolbox-id' || form.get('client_secret') !== 'shh') {
					return Response.json({ error: 'invalid_client' }, { status: 401 });
				}

				const idToken = await new SignJWT({ ...grant.claims, nonce: nonceOverride ?? grant.nonce })
					.setProtectedHeader({ alg: 'RS256', kid: 'test' })
					.setIssuer(issuer)
					.setAudience('spoolbox-id')
					.setIssuedAt()
					.setExpirationTime('5m')
					.sign(keys.privateKey);

				return Response.json({ access_token: 'at', token_type: 'Bearer', id_token: idToken });
			}

			return new Response('not found', { status: 404 });
		}
	});

	issuer = `http://localhost:${server.port}/application/o/spoolbox/`;
});

afterAll(() => server.stop(true));

const REDIRECT_URI = 'http://192.168.1.34:8084/auth/oidc/callback';

beforeEach(() => {
	db.run('DELETE FROM sessions');
	db.run('DELETE FROM users');
	db.run('DELETE FROM oidc_config');
	db.run('DELETE FROM oidc_flows');
	grants.clear();
	nonceOverride = undefined;
	clearOidcCache();
	saveOidcConfig({ enabled: true, issuer, clientId: 'spoolbox-id', clientSecret: 'shh' });
});

// Plays the browser: starts the login, lets the provider approve it, comes back with a code
async function loginAs(claims: Record<string, unknown>, tamper?: { state?: string }) {
	const started = await beginLogin(REDIRECT_URI, '/settings');
	expect(started).not.toBeNull();

	const params = started!.url.searchParams;
	const code = crypto.randomUUID();
	grants.set(code, {
		challenge: params.get('code_challenge')!,
		nonce: params.get('nonce')!,
		redirectUri: params.get('redirect_uri')!,
		claims
	});

	const callback = new URL(REDIRECT_URI);
	callback.searchParams.set('code', code);
	callback.searchParams.set('state', tamper?.state ?? started!.state);

	return { started: started!, result: await completeLogin(callback, started!.state) };
}

const addUser = async (username: string) =>
	createUser(username, await hashPassword('x'.repeat(10)));

describe('provider', () => {
	test('the authorization request uses PKCE, a state and a nonce', async () => {
		const started = await beginLogin(REDIRECT_URI, '/');
		const params = started!.url.searchParams;

		expect(started!.url.origin + started!.url.pathname).toBe(`${issuer}authorize/`);
		expect(params.get('response_type')).toBe('code');
		expect(params.get('code_challenge_method')).toBe('S256');
		expect(params.get('scope')).toBe('openid profile');
		expect(params.get('state')).toBeTruthy();
		expect(params.get('nonce')).toBeTruthy();
		expect(params.get('client_id')).toBe('spoolbox-id');
	});

	test('discovery works over plain HTTP, and fails for a wrong issuer', async () => {
		expect(
			await checkProvider({ enabled: true, issuer, clientId: 'spoolbox-id', clientSecret: 'shh' })
		).toBe(true);
		expect(
			await checkProvider({
				enabled: true,
				issuer: `http://localhost:${server.port}/nope/`,
				clientId: 'a',
				clientSecret: 'b'
			})
		).toBe(false);
	});

	test('no login can start when the provider is disabled', async () => {
		saveOidcConfig({ enabled: false, issuer, clientId: 'spoolbox-id', clientSecret: 'shh' });
		expect(await beginLogin(REDIRECT_URI, '/')).toBeNull();
	});
});

describe('login and linking', () => {
	test('links the local account by username, whatever the case, then logs in', async () => {
		const user = await addUser('Alexian');

		const { result } = await loginAs({ sub: 'sub-1', preferred_username: 'alexian' });

		expect(result.status).toBe('ok');
		if (result.status !== 'ok') return;
		expect(result.user.id).toBe(user.id);
		expect(result.redirectTo).toBe('/settings');
		expect(validateSession(result.token)?.user.username).toBe('Alexian');
		expect(findByUsername('Alexian')?.oidcSubject).toBe('sub-1');
	});

	test('afterwards the subject is enough, even if the username changed on either side', async () => {
		await addUser('Alexian');
		await loginAs({ sub: 'sub-1', preferred_username: 'alexian' });

		db.run("UPDATE users SET username = 'renamed'");
		const { result } = await loginAs({ sub: 'sub-1', preferred_username: 'someone-else' });

		expect(result.status).toBe('ok');
	});

	test('an identity without a matching account is refused', async () => {
		await addUser('Alexian');
		const { result } = await loginAs({ sub: 'sub-2', preferred_username: 'stranger' });
		expect(result.status).toBe('no-account');
	});

	test('an identity without a username claim is refused', async () => {
		await addUser('Alexian');
		const { result } = await loginAs({ sub: 'sub-3' });
		expect(result.status).toBe('no-account');
	});

	test('an account already linked to another identity cannot be taken over', async () => {
		await addUser('Alexian');
		await loginAs({ sub: 'sub-1', preferred_username: 'alexian' });

		const { result } = await loginAs({ sub: 'sub-evil', preferred_username: 'Alexian' });
		expect(result.status).toBe('conflict');
		expect(findByUsername('Alexian')?.oidcSubject).toBe('sub-1');
	});
});

describe('protections', () => {
	test('a state that is not the one given to the browser is refused', async () => {
		await addUser('Alexian');
		const { result } = await loginAs(
			{ sub: 'sub-1', preferred_username: 'alexian' },
			{ state: 'forged' }
		);
		expect(result.status).toBe('error');
	});

	test('a flow can only be completed once', async () => {
		await addUser('Alexian');
		const started = await beginLogin(REDIRECT_URI, '/');
		const params = started!.url.searchParams;

		const code = crypto.randomUUID();
		grants.set(code, {
			challenge: params.get('code_challenge')!,
			nonce: params.get('nonce')!,
			redirectUri: REDIRECT_URI,
			claims: { sub: 'sub-1', preferred_username: 'alexian' }
		});

		const callback = new URL(REDIRECT_URI);
		callback.searchParams.set('code', code);
		callback.searchParams.set('state', started!.state);

		expect((await completeLogin(callback, started!.state)).status).toBe('ok');
		expect((await completeLogin(callback, started!.state)).status).toBe('error');
	});

	test('an expired flow is refused', async () => {
		await addUser('Alexian');
		const started = await beginLogin(REDIRECT_URI, '/', 1000);

		const callback = new URL(REDIRECT_URI);
		callback.searchParams.set('code', 'whatever');
		callback.searchParams.set('state', started!.state);

		expect((await completeLogin(callback, started!.state, 1000 + 11 * 60 * 1000)).status).toBe(
			'error'
		);
	});

	test('an ID token with the wrong nonce is refused', async () => {
		await addUser('Alexian');
		nonceOverride = 'replayed';
		const { result } = await loginAs({ sub: 'sub-1', preferred_username: 'alexian' });
		expect(result.status).toBe('error');
		expect(findByUsername('Alexian')?.oidcSubject).toBeNull();
	});

	test('a wrong client secret makes the login fail', async () => {
		await addUser('Alexian');
		saveOidcConfig({ enabled: true, issuer, clientId: 'spoolbox-id', clientSecret: 'wrong' });
		clearOidcCache();

		const { result } = await loginAs({ sub: 'sub-1', preferred_username: 'alexian' });
		expect(result.status).toBe('error');
	});

	test('no login can finish when the provider is disabled', async () => {
		await addUser('Alexian');
		const started = await beginLogin(REDIRECT_URI, '/');
		saveOidcConfig({ enabled: false, issuer, clientId: 'spoolbox-id', clientSecret: 'shh' });

		const callback = new URL(REDIRECT_URI);
		callback.searchParams.set('code', 'x');
		callback.searchParams.set('state', started!.state);
		expect((await completeLogin(callback, started!.state)).status).toBe('error');
	});
});
