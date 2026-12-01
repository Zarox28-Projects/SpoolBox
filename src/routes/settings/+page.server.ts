import { fail } from '@sveltejs/kit';
import { setError, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { m } from '#lib/paraglide/messages.js';
import { brandInputSchema, lowStockSchema, supportInputSchema } from '#lib/schemas/catalog.js';
import { createLogger } from '#lib/server/logger.js';
import {
	createSupport,
	deleteBrand,
	deleteSupport,
	getLowStockPercent,
	getOrCreateBrand,
	listBrands,
	listSupports,
	setLowStockPercent
} from '#lib/server/repositories/catalog.js';

import type { Actions, PageServerLoad } from './$types';

const log = createLogger({ module: 'settings' });

export const load: PageServerLoad = async () => {
	return {
		brands: listBrands(),
		supports: listSupports(),
		brandForm: await superValidate(zod4(brandInputSchema), { id: 'brand' }),
		supportForm: await superValidate(zod4(supportInputSchema), { id: 'support' }),
		lowStockForm: await superValidate({ percent: getLowStockPercent() }, zod4(lowStockSchema), {
			id: 'low-stock'
		})
	};
};

function parseId(value: FormDataEntryValue | null): number | null {
	const id = Number(value);
	return Number.isInteger(id) && id > 0 ? id : null;
}

export const actions: Actions = {
	createBrand: async ({ request }) => {
		const form = await superValidate(request, zod4(brandInputSchema), { id: 'brand' });
		if (!form.valid) return fail(400, { form });

		const id = getOrCreateBrand(form.data.name);
		log.info({ id, name: form.data.name }, 'Brand created');
		return { form };
	},

	deleteBrand: async ({ request }) => {
		const id = parseId((await request.formData()).get('id'));
		if (id === null) return fail(400, { error: 'invalid' });

		const result = deleteBrand(id);
		if (result === 'in-use') return fail(409, { error: 'in-use' });

		log.info({ id, result }, 'Brand deleted');
		return { deleted: true };
	},

	createSupport: async ({ request }) => {
		const form = await superValidate(request, zod4(supportInputSchema), { id: 'support' });
		if (!form.valid) return fail(400, { form });

		const support = createSupport(form.data.name, form.data.weightG);
		if (!support) return setError(form, 'name', m.err_name_taken());

		log.info({ id: support.id, name: support.name }, 'Spool support created');
		return { form };
	},

	deleteSupport: async ({ request }) => {
		const id = parseId((await request.formData()).get('id'));
		if (id === null) return fail(400, { error: 'invalid' });

		const result = deleteSupport(id);
		if (result === 'in-use') return fail(409, { error: 'in-use' });

		log.info({ id, result }, 'Spool support deleted');
		return { deleted: true };
	},

	lowStock: async ({ request }) => {
		const form = await superValidate(request, zod4(lowStockSchema), { id: 'low-stock' });
		if (!form.valid) return fail(400, { form });

		setLowStockPercent(form.data.percent);
		log.info({ percent: form.data.percent }, 'Low stock threshold updated');
		return { form };
	}
};
