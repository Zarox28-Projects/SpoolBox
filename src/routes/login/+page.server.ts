import { fail, redirect } from '@sveltejs/kit';
import { setError, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { m } from '#lib/paraglide/messages.js';
import { loginSchema } from '#lib/schemas/auth.js';
import { setSessionCookie } from '#lib/server/auth/cookie.js';
import { safeRedirectTarget } from '#lib/server/auth/guard.js';
import { getActiveOidcConfig } from '#lib/server/auth/oidc-config.js';
import { login } from '#lib/server/auth/service.js';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const redirectTo = safeRedirectTarget(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);

	return {
		form: await superValidate(zod4(loginSchema)),
		oidcEnabled: getActiveOidcConfig() !== null,
		oidcError: url.searchParams.get('error'),
		redirectTo
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const form = await superValidate(request, zod4(loginSchema));
		if (!form.valid) return fail(400, { form });

		let source = 'unknown';
		try {
			source = getClientAddress();
		} catch {
			// No address behind some proxies: every client then shares one throttle bucket
		}

		const result = await login(form.data.username, form.data.password, source);

		if (result.status === 'throttled') {
			const minutes = Math.max(1, Math.ceil(result.retryAfter / 60));
			return setError(form, 'password', m.login_throttled({ minutes }), { status: 429 });
		}
		if (result.status === 'invalid') {
			return setError(form, 'password', m.login_failed(), { status: 400 });
		}

		setSessionCookie(cookies, result.token, result.expiresAt, url.protocol === 'https:');
		redirect(303, safeRedirectTarget(url.searchParams.get('redirectTo')));
	}
};
