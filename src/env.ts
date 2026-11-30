import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	LOG_LEVEL: { schema: (input) => input ?? '' },
	DATABASE_PATH: { schema: (input) => input || './data/spoolbox.db' }
});
