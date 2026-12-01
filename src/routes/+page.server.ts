import { getLowStockPercent } from '#lib/server/repositories/catalog.js';
import { listFilaments } from '#lib/server/repositories/filaments.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	filaments: listFilaments(),
	lowStockPercent: getLowStockPercent()
});
