import { z } from 'zod';

import { LOCATIONS, MATERIALS, SLOT_CAPACITY, type Location } from '#lib/constants.js';

// TODO: replace the hardcoded messages with Paraglide messages when the forms are built
export const filamentInputSchema = z
	.object({
		brandId: z.number().int().positive(),
		material: z.enum(MATERIALS),
		line: z.string().trim().max(50).default(''),
		colorName: z.string().trim().min(1).max(50),
		colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color'),
		supportId: z.number().int().positive().nullable(),
		hasCore: z.boolean().default(false),
		addedOn: z.iso.date(),
		initialWeightG: z.number().positive().max(10_000),
		grossWeightG: z.number().min(0).max(20_000)
	})
	.refine((value) => !value.hasCore || value.supportId !== null, {
		message: 'A spool core requires a spool support',
		path: ['hasCore']
	});

export type FilamentInput = z.infer<typeof filamentInputSchema>;

function isValidPlacement({ location, slot }: { location: Location; slot: number | null }) {
	const capacity = SLOT_CAPACITY[location];
	if (capacity === 0) return slot === null;
	return slot !== null && slot >= 1 && slot <= capacity;
}

export const placementSchema = z
	.object({
		location: z.enum(LOCATIONS),
		slot: z.number().int().nullable()
	})
	.refine(isValidPlacement, { message: 'Invalid slot for this location', path: ['slot'] });

export type Placement = z.infer<typeof placementSchema>;
