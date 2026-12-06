import { listFilaments } from '#lib/server/repositories/filaments.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const owned: Record<string, number> = {};
	for (const filament of listFilaments()) {
		owned[filament.material] = (owned[filament.material] ?? 0) + 1;
	}
	return { owned };
};
