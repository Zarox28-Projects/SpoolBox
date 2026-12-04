import * as client from 'openid-client';

import { createLogger } from '#lib/server/logger.js';

import { db } from '../db/index.ts';
import { getActiveOidcConfig, type OidcConfig } from './oidc-config.ts';
import { createSession } from './sessions.ts';
import { findByOidc, findByUsername, linkOidc, type User } from './users.ts';

const log = createLogger({ module: 'oidc' });

const FLOW_TTL_MS = 10 * 60 * 1000;
const DISCOVERY_TTL_MS = 10 * 60 * 1000;

let cached: { key: string; expiresAt: number; configuration: client.Configuration } | undefined;

export function clearOidcCache(): void {
	cached = undefined;
}

// Reads the provider's metadata (endpoints, signing keys location). A provider served over plain
// HTTP is accepted, since a self-hosted setup on a local network often has no certificate.
export async function discover(config: OidcConfig): Promise<client.Configuration> {
	const key = JSON.stringify([config.issuer, config.clientId, config.clientSecret]);
	if (cached && cached.key === key && cached.expiresAt > Date.now()) return cached.configuration;

	const issuer = new URL(config.issuer);
	const configuration = await client.discovery(
		issuer,
		config.clientId,
		config.clientSecret,
		undefined,
		issuer.protocol === 'http:' ? { execute: [client.allowInsecureRequests] } : undefined
	);

	cached = { key, expiresAt: Date.now() + DISCOVERY_TTL_MS, configuration };
	return configuration;
}

// Checks a configuration before it is saved: the provider must answer with usable metadata
export async function checkProvider(config: OidcConfig): Promise<boolean> {
	try {
		await discover(config);
		return true;
	} catch (error) {
		log.warn({ err: error, issuer: config.issuer }, 'OIDC discovery failed');
		return false;
	}
}

export async function beginLogin(
	redirectUri: string,
	redirectTo: string,
	now = Date.now()
): Promise<{ url: URL; state: string } | null> {
	const config = getActiveOidcConfig();
	if (!config) return null;

	const configuration = await discover(config);

	const state = client.randomState();
	const nonce = client.randomNonce();
	const codeVerifier = client.randomPKCECodeVerifier();

	db.run('DELETE FROM oidc_flows WHERE expires_at <= ?', [now]);
	db.query(
		`INSERT INTO oidc_flows (state, nonce, code_verifier, redirect_to, expires_at)
		VALUES ($state, $nonce, $codeVerifier, $redirectTo, $expiresAt)`
	).run({ state, nonce, codeVerifier, redirectTo, expiresAt: now + FLOW_TTL_MS });

	const url = client.buildAuthorizationUrl(configuration, {
		redirect_uri: redirectUri,
		scope: 'openid profile',
		state,
		nonce,
		code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
		code_challenge_method: 'S256'
	});

	return { url, state };
}

interface Flow {
	nonce: string;
	code_verifier: string;
	redirect_to: string;
	expires_at: number;
}

// A flow can be completed once: reading it also removes it
function takeFlow(state: string, now: number): Flow | null {
	const flow = db
		.query<Flow, { state: string }>(
			'SELECT nonce, code_verifier, redirect_to, expires_at FROM oidc_flows WHERE state = $state'
		)
		.get({ state });
	db.query('DELETE FROM oidc_flows WHERE state = $state').run({ state });

	return flow && flow.expires_at > now ? flow : null;
}

export type OidcResult =
	| { status: 'ok'; user: User; token: string; expiresAt: number; redirectTo: string }
	| { status: 'no-account' }
	| { status: 'conflict' }
	| { status: 'error' };

// Finds the local account for an identity. The subject (`sub`) is what identifies a person for
// good. The first time, the account is found by username (case-insensitive) and linked.
export function resolveUser(issuer: string, subject: string, username: string | null) {
	const linked = findByOidc(issuer, subject);
	if (linked) return { status: 'found' as const, user: linked };

	if (!username) return { status: 'no-account' as const };

	const account = findByUsername(username);
	if (!account) return { status: 'no-account' as const };

	// This account already belongs to another identity: never take it over
	if (account.oidcSubject !== null) return { status: 'conflict' as const };

	linkOidc(account.id, issuer, subject);
	log.info({ username: account.username }, 'Account linked to its OIDC identity');
	return {
		status: 'found' as const,
		user: { ...account, oidcIssuer: issuer, oidcSubject: subject }
	};
}

export async function completeLogin(
	currentUrl: URL,
	expectedState: string | undefined,
	now = Date.now()
): Promise<OidcResult> {
	const config = getActiveOidcConfig();
	const state = currentUrl.searchParams.get('state');

	// The state in the URL must be the one this browser was given when it left
	if (!config || !state || !expectedState || state !== expectedState) return { status: 'error' };

	const flow = takeFlow(state, now);
	if (!flow) return { status: 'error' };

	try {
		const configuration = await discover(config);
		const tokens = await client.authorizationCodeGrant(configuration, currentUrl, {
			pkceCodeVerifier: flow.code_verifier,
			expectedState: state,
			expectedNonce: flow.nonce,
			idTokenExpected: true
		});

		const claims = tokens.claims();
		if (!claims) return { status: 'error' };

		const username =
			typeof claims.preferred_username === 'string' ? claims.preferred_username : null;
		const resolved = resolveUser(config.issuer, claims.sub, username);

		if (resolved.status !== 'found') return { status: resolved.status };

		const session = createSession(resolved.user.id, now);
		log.info({ username: resolved.user.username }, 'User logged in with OIDC');
		return { status: 'ok', user: resolved.user, ...session, redirectTo: flow.redirect_to };
	} catch (error) {
		log.error({ err: error }, 'OIDC login failed');
		return { status: 'error' };
	}
}
