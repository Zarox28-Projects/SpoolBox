import { createLogger } from '#lib/server/logger.js';
import { buildBackup } from '#lib/server/services/backup.js';

import type { RequestHandler } from './$types';

const log = createLogger({ module: 'backup' });

export const GET: RequestHandler = () => {
	const backup = buildBackup();
	log.info({ filaments: backup.data.filaments.length }, 'Backup exported');

	// A download named after the day, such as spoolbox-2026-12-03.json
	return new Response(JSON.stringify(backup, null, 2), {
		headers: {
			'content-type': 'application/json',
			'content-disposition': `attachment; filename="spoolbox-${backup.exportedAt.slice(0, 10)}.json"`
		}
	});
};
