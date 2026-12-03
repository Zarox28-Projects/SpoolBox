import { removeFilament, saveFilament } from '#lib/server/actions/filament-edit.js';
import {
	getCoreInventory,
	getLowStockPercent,
	listBrands,
	listColors,
	listSupports
} from '#lib/server/repositories/catalog.js';
import { listFilaments } from '#lib/server/repositories/filaments.js';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	filaments: listFilaments(),
	lowStockPercent: getLowStockPercent(),
	brands: listBrands(),
	supports: listSupports(),
	coreInventory: getCoreInventory(),
	colors: listColors()
});

export const actions: Actions = { save: saveFilament, delete: removeFilament };
