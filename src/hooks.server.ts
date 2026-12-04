import { json, redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';

import { deLocalizeUrl, getTextDirection, localizeHref } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { ensureAdmin } from '#lib/server/auth/bootstrap.js';
import { clearSessionCookie, setSessionCookie } from '#lib/server/auth/cookie.js';
import { isApiPath, isPublicPath } from '#lib/server/auth/guard.js';
import {
	purgeExpiredSessions,
	SESSION_COOKIE,
	validateSession
} from '#lib/server/auth/sessions.js';
import { migrate } from '#lib/server/db/migrate.js';

// Runs once when the server starts. Migrations are idempotent, so keep a single call to migrate()
// in the project: remove any other one. The admin account is created here on an empty database,
// also for an existing deployment that has just received the auth migration.
export const init = async () => {
	migrate();
	purgeExpiredSessions();
	await ensureAdmin();
};

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		return resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			}
		);
	});

const handleAuth: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const session = token ? validateSession(token) : null;
	const secure = event.url.protocol === 'https:';

	event.locals.user = session?.user ?? null;

	if (token && !session) clearSessionCookie(event.cookies);
	if (token && session?.renewed) setSessionCookie(event.cookies, token, session.expiresAt, secure);

	if (event.locals.user) return resolve(event);

	const pathname = deLocalizeUrl(event.url).pathname;
	if (isPublicPath(pathname)) return resolve(event);

	if (isApiPath(pathname)) return json({ error: 'unauthorized' }, { status: 401 });

	const target = pathname + event.url.search;
	const next = target === '/' ? '' : `?redirectTo=${encodeURIComponent(target)}`;
	redirect(303, localizeHref(`/login${next}`));
};

export const handle: Handle = sequence(handleParaglide, handleAuth);
