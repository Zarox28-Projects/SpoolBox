import { fail } from '@sveltejs/kit';
import { setError, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { m } from '#lib/paraglide/messages.js';
import { filamentFormSchema } from '#lib/schemas/filament-form.js';

import { createLogger } from '../logger.ts';
import { deleteFilament, updateFilament } from '../repositories/filaments.ts';
import { toFilamentInput } from '../services/filament-form.ts';
import { checkInventory } from '../services/inventory.ts';

const log = createLogger({ module: 'filaments' });

function parseId(value: FormDataEntryValue | null): number | null {
	const id = Number(value);
	return Number.isInteger(id) && id > 0 ? id : null;
}

// Shared by every page that hosts the edit dialog
export async function saveFilament({ request }: { request: Request }) {
	const formData = await request.formData();
	const form = await superValidate(formData, zod4(filamentFormSchema));
	if (!form.valid) return fail(400, { form });

	const id = parseId(formData.get('id'));
	if (id === null) return fail(404, { form });

	const problem = checkInventory(form.data, id);
	if (problem === 'support') return setError(form, 'supportId', m.err_support_unavailable());
	if (problem === 'core') return setError(form, 'hasCore', m.err_core_unavailable());

	const weighedToday = form.data.weighedToday;
	if (!updateFilament(id, toFilamentInput(form.data), { weighedToday })) return fail(404, { form });

	log.info({ id }, 'Filament updated');
	return { form };
}

export async function removeFilament({ request }: { request: Request }) {
	const id = parseId((await request.formData()).get('id'));
	if (id === null) return fail(400, { error: 'invalid' });

	deleteFilament(id);
	log.info({ id }, 'Filament deleted');
	return { deleted: true };
}
