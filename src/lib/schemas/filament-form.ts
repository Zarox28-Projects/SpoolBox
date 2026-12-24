import { z } from 'zod';

import { LOCATIONS, MATERIALS, MAX_SPOOLS_PER_ADD, SLOT_CAPACITY } from '#lib/constants.js';
import { m } from '#lib/paraglide/messages.js';

const text = (max: number) =>
	z
		.string({ error: () => m.err_required() })
		.trim()
		.max(max, { error: () => m.err_too_long({ max }) });

export const filamentFormSchema = z
	.object({
		// A brand id as a string, or 'custom' when the brand is typed in
		brand: z.string({ error: () => m.err_required() }).min(1, { error: () => m.err_required() }),
		customBrand: text(50).default(''),
		material: z.enum(MATERIALS, { error: () => m.err_required() }),
		line: text(50).default(''),
		colorName: text(50).min(1, { error: () => m.err_required() }),
		colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, { error: () => m.err_invalid_color() }),
		// A support id as a string, or 'none' for a refill without spool
		supportId: z.string().default('none'),
		hasCore: z.boolean().default(false),
		// How many identical spools to add; only used when adding filaments
		quantity: z
			.number({ error: () => m.err_invalid_number() })
			.int({ error: () => m.err_invalid_number() })
			.min(1, { error: () => m.err_invalid_number() })
			.max(MAX_SPOOLS_PER_ADD, { error: () => m.err_invalid_number() })
			.default(1),
		addedOn: z.iso.date({ error: () => m.err_invalid_date() }),
		// Only used when editing: the weight field was used, so the spool was weighed again
		// even if the weight did not change
		weighedToday: z.boolean().default(false),
		initialWeightG: z
			.number({ error: () => m.err_invalid_number() })
			.positive({ error: () => m.err_invalid_number() })
			.max(10_000, { error: () => m.err_invalid_number() }),
		grossWeightG: z
			.number({ error: () => m.err_invalid_number() })
			.min(0, { error: () => m.err_invalid_number() })
			.max(20_000, { error: () => m.err_invalid_number() }),
		// Where the new spool goes ('buffer' = decide later); only used when adding a filament
		location: z.enum(LOCATIONS).default('buffer'),
		slot: z.string().default('')
	})
	.refine((value) => value.brand !== 'custom' || value.customBrand.length > 0, {
		error: () => m.err_required(),
		path: ['customBrand']
	})
	.refine((value) => !value.hasCore || value.supportId !== 'none', {
		error: () => m.err_core_needs_support(),
		path: ['hasCore']
	})
	.refine(
		(value) => {
			const capacity = SLOT_CAPACITY[value.location];
			if (capacity === 0) return true;
			const slot = Number(value.slot);
			return Number.isInteger(slot) && slot >= 1 && slot <= capacity;
		},
		{ error: () => m.err_slot_required(), path: ['slot'] }
	);

export type FilamentFormData = z.infer<typeof filamentFormSchema>;
