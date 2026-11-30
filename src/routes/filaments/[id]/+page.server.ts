import { error, fail, redirect } from '@sveltejs/kit';
import { superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { filamentFormSchema } from '#lib/schemas/filament-form.js';
import { createLogger } from '#lib/server/logger.js';
import { listBrands, listColors, listSupports } from '#lib/server/repositories/catalog.js';
import { deleteFilament, getFilament, updateFilament } from '#lib/server/repositories/filaments.js';
import { toFilamentInput } from '#lib/server/services/filament-form.js';

import type { Actions, PageServerLoad } from './$types';

const log = createLogger({ module: 'filaments' });

function parseId(value: string): number {
	const id = Number(value);
	if (!Number.isInteger(id) || id <= 0) error(404, 'Not found');
	return id;
}

export const load: PageServerLoad = async ({ params }) => {
	const filament = getFilament(parseId(params.id));
	if (!filament) error(404, 'Not found');

	return {
		filament,
		label: `${filament.brandName} ${filament.material} ${filament.colorName}`,
		brands: listBrands(),
		supports: listSupports(),
		colors: listColors(),
		form: await superValidate(
			{
				brand: String(filament.brandId),
				customBrand: '',
				material: filament.material,
				line: filament.line,
				colorName: filament.colorName,
				colorHex: filament.colorHex,
				supportId: filament.supportId === null ? 'none' : String(filament.supportId),
				hasCore: filament.hasCore,
				addedOn: filament.addedOn,
				initialWeightG: filament.initialWeightG,
				grossWeightG: filament.grossWeightG
			},
			zod4(filamentFormSchema)
		)
	};
};

export const actions: Actions = {
	save: async ({ request, params }) => {
		const id = parseId(params.id);
		const form = await superValidate(request, zod4(filamentFormSchema));
		if (!form.valid) return fail(400, { form });

		if (!updateFilament(id, toFilamentInput(form.data))) error(404, 'Not found');
		log.info({ id }, 'Filament updated');
		return { form };
	},

	delete: async ({ params }) => {
		const id = parseId(params.id);
		deleteFilament(id);
		log.info({ id }, 'Filament deleted');
		redirect(303, '/');
	}
};
