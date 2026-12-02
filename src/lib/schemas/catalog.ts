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

export const supportInputSchema = z.object({
	name: requiredText(50),
	weightG: z
		.number({ error: () => m.err_invalid_number() })
		.positive({ error: () => m.err_weight_range({ max: 1000 }) })
		.max(1000, { error: () => m.err_weight_range({ max: 1000 }) })
});

export const lowStockSchema = z.object({
	percent: z
		.number({ error: () => m.err_invalid_number() })
		.int({ error: () => m.err_percent_range() })
		.min(1, { error: () => m.err_percent_range() })
		.max(99, { error: () => m.err_percent_range() })
});
