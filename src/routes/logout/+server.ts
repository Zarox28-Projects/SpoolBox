import { redirect } from '@sveltejs/kit';

import { localizeHref } from '#lib/paraglide/runtime.js';
import { clearSessionCookie } from '#lib/server/auth/cookie.js';
import { deleteSession, SESSION_COOKIE } from '#lib/server/auth/sessions.js';

import type { RequestHandler } from './$types';

// POST only: a link or an image cannot log the user out by simply being loaded
export const POST: RequestHandler = ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE);
	if (token) deleteSession(token);
	clearSessionCookie(cookies);

	redirect(303, localizeHref('/login'));
};
