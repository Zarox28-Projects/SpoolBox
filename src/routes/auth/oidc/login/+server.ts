import { redirect } from '@sveltejs/kit';

import { localizeHref } from '#lib/paraglide/runtime.js';
import { OIDC_STATE_COOKIE } from '#lib/server/auth/cookie.js';
import { safeRedirectTarget } from '#lib/server/auth/guard.js';
import { beginLogin } from '#lib/server/auth/oidc.js';

import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const redirectUri = `${url.origin}/auth/oidc/callback`;
	const redirectTo = safeRedirectTarget(url.searchParams.get('redirectTo'));

	let started: Awaited<ReturnType<typeof beginLogin>> = null;
	try {
		started = await beginLogin(redirectUri, redirectTo);
	} catch {
		// The provider cannot be reached: the login page explains it
	}

	if (!started) redirect(303, `${localizeHref('/login')}?error=oidc`);

	// Ties this login to the browser that started it
	cookies.set(OIDC_STATE_COOKIE, started.state, {
		path: '/auth/oidc',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 10 * 60
	});

	// redirect() refuses external addresses, so the response is built by hand
	return new Response(null, { status: 303, headers: { location: started.url.toString() } });
};
