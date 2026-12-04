import { z } from 'zod';

import { LOCATIONS, MATERIALS, SLOT_CAPACITY, type Location } from '#lib/constants.js';

export type FilamentInput = {
	brandId: number;
	material: (typeof MATERIALS)[number];
	line: string;
	colorName: string;
	colorHex: string;
	supportId: number | null;
	hasCore: boolean;
	addedOn: string;
	initialWeightG: number;
	grossWeightG: number;
};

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
