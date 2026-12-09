import { z } from 'zod';

import { m } from '#lib/paraglide/messages.js';

const requiredText = (max: number) =>
	z
		.string({ error: () => m.err_required() })
		.trim()
		.min(1, { error: () => m.err_required() })
		.max(max, { error: () => m.err_too_long({ max }) });

export const brandInputSchema = z.object({
	name: requiredText(50)
});

// Plain form post (no Superforms), validated by the action itself
export const brandRenamePostSchema = brandInputSchema.extend({
	id: z.coerce.number().int().positive()
});

const quantity = () =>
	z
		.number({ error: () => m.err_invalid_number() })
		.int({ error: () => m.err_invalid_number() })
		.min(0, { error: () => m.err_invalid_number() })
		.max(999, { error: () => m.err_invalid_number() });

// Plain form post (no Superforms), validated by the action itself
export const quantityPostSchema = z.object({
	id: z.coerce.number().int().positive(),
	quantity: z.coerce.number().int().min(0).max(999)
});

// Plain form post (no Superforms), validated by the action itself
export const supportWeightPostSchema = z.object({
	id: z.coerce.number().int().positive(),
	weightG: z.coerce.number().positive().max(1000)
});

export const supportInputSchema = z.object({
	name: requiredText(50),
	weightG: z
		.number({ error: () => m.err_invalid_number() })
		.positive({ error: () => m.err_weight_range({ max: 1000 }) })
		.max(1000, { error: () => m.err_weight_range({ max: 1000 }) }),
	quantity: quantity().default(1)
});

export const lowStockSchema = z.object({
	percent: z
		.number({ error: () => m.err_invalid_number() })
		.int({ error: () => m.err_percent_range() })
		.min(1, { error: () => m.err_percent_range() })
		.max(99, { error: () => m.err_percent_range() })
});
