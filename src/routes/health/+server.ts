import { db } from '#lib/server/db/index.js';

import type { RequestHandler } from './$types';

// Used by the Docker healthcheck: answers only if the database responds
export const GET: RequestHandler = () => {
	db.query('SELECT 1').get();
	return new Response('ok');
};
