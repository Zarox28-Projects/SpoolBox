import { json } from '@sveltejs/kit';

import { backupSchema } from '#lib/schemas/backup.js';
import { createLogger } from '#lib/server/logger.js';
import { importBackup } from '#lib/server/services/backup.js';

import type { RequestHandler } from './$types';

const log = createLogger({ module: 'backup' });

export const POST: RequestHandler = async ({ request }) => {
	// Validated again here: the browser check is only a convenience
	const parsed = backupSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		log.warn({ issue: parsed.error.issues[0] }, 'Rejected an invalid backup');
		return json({ error: 'invalid' }, { status: 400 });
	}

	try {
		const summary = importBackup(parsed.data);
		log.info(summary, 'Backup imported');
		return json(summary);
	} catch (err) {
		log.error({ err }, 'Import failed, the database was left unchanged');
		return json({ error: 'failed' }, { status: 500 });
	}
};
