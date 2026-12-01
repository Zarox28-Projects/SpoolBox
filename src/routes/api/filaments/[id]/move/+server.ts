import { error, json } from '@sveltejs/kit';
import { z } from 'zod';

import { placementSchema } from '#lib/schemas/filament.js';
import { createLogger } from '#lib/server/logger.js';
import { moveFilament } from '#lib/server/services/placement.js';

import type { RequestHandler } from './$types';

const log = createLogger({ module: 'move' });

const bodySchema = z.object({
	target: placementSchema,
	swap: z.boolean().default(false)
});

export const POST: RequestHandler = async ({ params, request }) => {
	const id = Number(params.id);
	const body = bodySchema.safeParse(await request.json().catch(() => null));
	if (!Number.isInteger(id) || id <= 0 || !body.success) error(400, 'Invalid request');

	const result = moveFilament(id, body.data.target, { swap: body.data.swap });
	log.info({ id, target: body.data.target, swap: body.data.swap, result: result.status }, 'Move');

	return json(result);
};
