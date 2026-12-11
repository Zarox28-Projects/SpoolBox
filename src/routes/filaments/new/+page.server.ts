import { fail } from '@sveltejs/kit';
import { setError, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { colorLabel } from '#lib/color-names.js';
import { m } from '#lib/paraglide/messages.js';
import { filamentFormSchema } from '#lib/schemas/filament-form.js';
import { createLogger } from '#lib/server/logger.js';
import {
	getCoreInventory,
	listBrands,
	listColors,
	listSupports
} from '#lib/server/repositories/catalog.js';
import { findBySlot, listFilaments } from '#lib/server/repositories/filaments.js';
import { createFilaments, toPlacement } from '#lib/server/services/filament-form.js';
import { checkInventory } from '#lib/server/services/inventory.js';

import type { Actions, PageServerLoad } from './$types';

const log = createLogger({ module: 'filaments' });

export const load: PageServerLoad = async () => {
	// 'sv-SE' formats the local date as YYYY-MM-DD
	const today = new Date().toLocaleDateString('sv-SE');

	// The default swatch comes pre-selected, so its name has to be filled in as well
	const colors = listColors();
	const defaultHex = '#FFFFFF';
	const defaultColor = colors.find((color) => color.hex.toLowerCase() === defaultHex.toLowerCase());

	return {
		brands: listBrands(),
		supports: listSupports(),
		coreInventory: getCoreInventory(),
		colors,
		occupiedSlots: listFilaments().flatMap((filament) =>
			filament.slot === null ? [] : [{ location: filament.location, slot: filament.slot }]
		),
		form: await superValidate(
			{
				brand: '',
				customBrand: '',
				material: 'PLA',
				line: '',
				colorName: defaultColor ? colorLabel(defaultColor.name) : '',
				colorHex: defaultHex,
				supportId: 'none',
				hasCore: false,
				quantity: 1,
				addedOn: today,
				initialWeightG: 1000,
				grossWeightG: 1000,
				location: 'buffer',
				slot: ''
			},
			zod4(filamentFormSchema),
			{ errors: false }
		)
	};
};

export const actions: Actions = {
	create: async ({ request }) => {
		const form = await superValidate(request, zod4(filamentFormSchema));
		if (!form.valid) return fail(400, { form });

		const problem = checkInventory(form.data, null);
		if (problem === 'support') return setError(form, 'supportId', m.err_support_unavailable());
		if (problem === 'core') return setError(form, 'hasCore', m.err_core_unavailable());

		const placement = toPlacement(form.data);
		if (placement.slot !== null && findBySlot(placement.location, placement.slot)) {
			return setError(form, 'slot', m.err_slot_taken());
		}

		const created = createFilaments(form.data, placement);

		log.info(
			{ ids: created.map((filament) => filament.id), location: placement.location },
			'Filaments created'
		);
		return { form };
	}
};
