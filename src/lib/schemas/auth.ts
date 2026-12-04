import { z } from 'zod';

import { m } from '#lib/paraglide/messages.js';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const username = z
	.string({ error: () => m.err_required() })
	.trim()
	.min(1, { error: () => m.err_required() })
	.max(50, { error: () => m.err_too_long({ max: 50 }) });

export const loginSchema = z.object({
	username,
	password: z
		.string({ error: () => m.err_required() })
		.min(1, { error: () => m.err_required() })
		.max(PASSWORD_MAX, { error: () => m.err_too_long({ max: PASSWORD_MAX }) })
});

export const usernameSchema = z.object({ username });

export const passwordSchema = z
	.object({
		current: z.string({ error: () => m.err_required() }).min(1, { error: () => m.err_required() }),
		next: z
			.string({ error: () => m.err_required() })
			.min(PASSWORD_MIN, { error: () => m.err_password_short({ min: PASSWORD_MIN }) })
			.max(PASSWORD_MAX, { error: () => m.err_too_long({ max: PASSWORD_MAX }) }),
		confirm: z.string({ error: () => m.err_required() })
	})
	.refine((data) => data.next === data.confirm, {
		error: () => m.err_password_mismatch(),
		path: ['confirm']
	});

const requiredText = (max: number) =>
	z
		.string({ error: () => m.err_required() })
		.trim()
		.min(1, { error: () => m.err_required() })
		.max(max, { error: () => m.err_too_long({ max }) });

// The secret can stay empty when one is already saved: it is then kept as it is
export const oidcSchema = z.object({
	enabled: z.boolean(),
	issuer: requiredText(300).refine((value) => /^https?:\/\/\S+$/i.test(value), {
		error: () => m.err_invalid_url()
	}),
	clientId: requiredText(200),
	clientSecret: z.string().trim().max(500)
});
