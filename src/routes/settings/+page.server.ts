import { fail } from '@sveltejs/kit';
import { setError, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';

import { m } from '#lib/paraglide/messages.js';
import { oidcSchema, passwordSchema, usernameSchema } from '#lib/schemas/auth.js';
import {
	brandInputSchema,
	brandRenamePostSchema,
	lowStockSchema,
	quantityPostSchema,
	supportInputSchema,
	supportWeightPostSchema
} from '#lib/schemas/catalog.js';
import { getOidcConfig, saveOidcConfig } from '#lib/server/auth/oidc-config.js';
import { checkProvider, clearOidcCache } from '#lib/server/auth/oidc.js';
import { changePassword, renameUser } from '#lib/server/auth/service.js';
import { SESSION_COOKIE } from '#lib/server/auth/sessions.js';
import { createLogger } from '#lib/server/logger.js';
import {
	createSupport,
	deleteBrand,
	deleteSupport,
	getCoreInventory,
	getLowStockPercent,
	getOrCreateBrand,
	listBrands,
	listSupports,
	renameBrand,
	setCoreTotal,
	setLowStockPercent,
	setSupportQuantity,
	setSupportWeight
} from '#lib/server/repositories/catalog.js';
import { getDataCounts } from '#lib/server/services/backup.js';

import type { Actions, PageServerLoad } from './$types';

const log = createLogger({ module: 'settings' });

export const load: PageServerLoad = async ({ locals, url }) => {
	const coreInventory = getCoreInventory();

	const oidc = getOidcConfig();

	return {
		brands: listBrands(),
		supports: listSupports(),
		coreInventory,
		brandForm: await superValidate(zod4(brandInputSchema), { id: 'brand' }),
		supportForm: await superValidate(zod4(supportInputSchema), { id: 'support' }),
		lowStockForm: await superValidate({ percent: getLowStockPercent() }, zod4(lowStockSchema), {
			id: 'low-stock'
		}),
		counts: getDataCounts(),
		usernameForm: await superValidate({ username: locals.user!.username }, zod4(usernameSchema), {
			id: 'username'
		}),
		passwordForm: await superValidate(zod4(passwordSchema), { id: 'password' }),
		oidcForm: await superValidate(
			{
				enabled: oidc?.enabled ?? false,
				issuer: oidc?.issuer ?? '',
				clientId: oidc?.clientId ?? '',
				clientSecret: ''
			},
			zod4(oidcSchema),
			{ id: 'oidc', errors: false }
		),
		oidcRedirectUri: `${url.origin}/auth/oidc/callback`,
		oidcHasSecret: oidc !== null,
		oidcLinked: locals.user!.oidcSubject !== null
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

	renameBrand: async ({ request }) => {
		const parsed = brandRenamePostSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { error: 'invalid' });

		const result = renameBrand(parsed.data.id, parsed.data.name);
		if (result === 'taken') return fail(409, { error: 'taken' });
		if (result === 'not-found') return fail(404, { error: 'not-found' });

		log.info({ id: parsed.data.id, name: parsed.data.name }, 'Brand renamed');
		return { updated: true };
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

		const support = createSupport(form.data.name, form.data.weightG, form.data.quantity);
		if (!support) return setError(form, 'name', m.err_name_taken());

		log.info({ id: support.id, name: support.name }, 'Spool support created');
		return { form };
	},

	quantity: async ({ request }) => {
		const parsed = quantityPostSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { error: 'invalid' });

		const result = setSupportQuantity(parsed.data.id, parsed.data.quantity);
		if (result === 'below-usage') return fail(409, { error: 'below-usage' });
		if (result === 'not-found') return fail(404, { error: 'not-found' });

		log.info({ id: parsed.data.id, quantity: parsed.data.quantity }, 'Support quantity updated');
		return { updated: true };
	},

	supportWeight: async ({ request }) => {
		const parsed = supportWeightPostSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { error: 'invalid' });

		if (setSupportWeight(parsed.data.id, parsed.data.weightG) === 'not-found') {
			return fail(404, { error: 'not-found' });
		}

		log.info({ id: parsed.data.id, weightG: parsed.data.weightG }, 'Support weight updated');
		return { updated: true };
	},

	deleteSupport: async ({ request }) => {
		const id = parseId((await request.formData()).get('id'));
		if (id === null) return fail(400, { error: 'invalid' });

		const result = deleteSupport(id);
		if (result === 'in-use') return fail(409, { error: 'in-use' });

		log.info({ id, result }, 'Spool support deleted');
		return { deleted: true };
	},

	cores: async ({ request }) => {
		const parsed = quantityPostSchema
			.pick({ quantity: true })
			.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { error: 'invalid' });

		if (setCoreTotal(parsed.data.quantity) === 'below-usage') {
			return fail(409, { error: 'below-usage' });
		}

		log.info({ total: parsed.data.quantity }, 'Core total updated');
		return { updated: true };
	},

	lowStock: async ({ request }) => {
		const form = await superValidate(request, zod4(lowStockSchema), { id: 'low-stock' });
		if (!form.valid) return fail(400, { form });

		setLowStockPercent(form.data.percent);
		log.info({ percent: form.data.percent }, 'Low stock threshold updated');
		return { form };
	},

	username: async ({ request, locals }) => {
		const form = await superValidate(request, zod4(usernameSchema), { id: 'username' });
		if (!form.valid) return fail(400, { form });

		if (renameUser(locals.user!.id, form.data.username) === 'taken') {
			return setError(form, 'username', m.err_name_taken());
		}
		return { form };
	},

	password: async ({ request, locals, cookies }) => {
		const form = await superValidate(request, zod4(passwordSchema), { id: 'password' });
		if (!form.valid) return fail(400, { form });

		const result = await changePassword(
			locals.user!.id,
			form.data.current,
			form.data.next,
			cookies.get(SESSION_COOKIE) ?? null
		);
		if (result === 'wrong-password') return setError(form, 'current', m.err_password_wrong());
		return { form };
	},

	oidc: async ({ request }) => {
		const form = await superValidate(request, zod4(oidcSchema), { id: 'oidc' });
		if (!form.valid) return fail(400, { form });

		// An empty secret keeps the one already saved
		const clientSecret = form.data.clientSecret || getOidcConfig()?.clientSecret || '';
		if (!clientSecret) return setError(form, 'clientSecret', m.err_oidc_secret_required());

		// The discovery address is accepted too: only the issuer is kept
		const issuer = form.data.issuer.replace(/\/\.well-known\/openid-configuration\/?$/, '/');

		const config = {
			enabled: form.data.enabled,
			issuer,
			clientId: form.data.clientId,
			clientSecret
		};

		// Refuse a configuration the provider does not answer to, so login cannot be broken by a typo
		if (!(await checkProvider(config))) {
			return setError(form, 'issuer', m.err_oidc_unreachable());
		}

		saveOidcConfig(config);
		clearOidcCache();
		log.info({ issuer: config.issuer, enabled: config.enabled }, 'OIDC configuration saved');

		form.data.clientSecret = '';
		form.data.issuer = issuer;

		return { form };
	}
};
