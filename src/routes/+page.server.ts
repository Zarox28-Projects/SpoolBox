import { fail } from '@sveltejs/kit';
import { superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { filamentFormSchema } from '#lib/schemas/filament-form.js';
import { createLogger } from '#lib/server/logger.js';
import {
	getLowStockPercent,
	listBrands,
	listColors,
	listSupports
} from '#lib/server/repositories/catalog.js';
import {
	deleteFilament,
	listFilaments,
	updateFilament
} from '#lib/server/repositories/filaments.js';
import { toFilamentInput } from '#lib/server/services/filament-form.js';

import type { Actions, PageServerLoad } from './$types';

const log = createLogger({ module: 'board' });

export const load: PageServerLoad = () => ({
	filaments: listFilaments(),
	lowStockPercent: getLowStockPercent(),
	brands: listBrands(),
	supports: listSupports(),
	colors: listColors()
});

function parseId(value: FormDataEntryValue | null): number | null {
	const id = Number(value);
	return Number.isInteger(id) && id > 0 ? id : null;
}

export const actions: Actions = {
	save: async ({ request }) => {
		const formData = await request.formData();
		const form = await superValidate(formData, zod4(filamentFormSchema));
		if (!form.valid) return fail(400, { form });

		const id = parseId(formData.get('id'));
		if (id === null || !updateFilament(id, toFilamentInput(form.data))) {
			return fail(404, { form });
		}

		log.info({ id }, 'Filament updated');
		return { form };
	},

	delete: async ({ request }) => {
		const id = parseId((await request.formData()).get('id'));
		if (id === null) return fail(400, { error: 'invalid' });

		deleteFilament(id);
		log.info({ id }, 'Filament deleted');
		return { deleted: true };
	}
};
