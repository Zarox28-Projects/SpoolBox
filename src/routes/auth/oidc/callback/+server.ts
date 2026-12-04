import { redirect } from '@sveltejs/kit';

import { localizeHref } from '#lib/paraglide/runtime.js';
import { OIDC_STATE_COOKIE, setSessionCookie } from '#lib/server/auth/cookie.js';
import { completeLogin } from '#lib/server/auth/oidc.js';

import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const expectedState = cookies.get(OIDC_STATE_COOKIE);
	cookies.delete(OIDC_STATE_COOKIE, { path: '/auth/oidc' });

	const result = await completeLogin(url, expectedState);

	if (result.status !== 'ok') {
		redirect(303, `${localizeHref('/login')}?error=${result.status}`);
	}

	setSessionCookie(cookies, result.token, result.expiresAt, url.protocol === 'https:');
	redirect(303, result.redirectTo);
};
