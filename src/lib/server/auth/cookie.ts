import type { Cookies } from '@sveltejs/kit';

import { SESSION_COOKIE } from './sessions.ts';

export const OIDC_STATE_COOKIE = 'spoolbox_oidc_state';

// `secure` follows the address the app is served on: the cookie is refused by browsers over
// plain HTTP when it is flagged Secure, which is the case for a local IP:port deployment
export function setSessionCookie(
	cookies: Cookies,
	token: string,
	expiresAt: number,
	secure: boolean
): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		expires: new Date(expiresAt)
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
