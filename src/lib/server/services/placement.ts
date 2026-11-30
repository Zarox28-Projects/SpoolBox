import { placementSchema, type Placement } from '#lib/schemas/filament.js';

import { db } from '../db/index.ts';
import { findBySlot, getFilament, setPlacement } from '../repositories/filaments.ts';

export type MoveResult =
	| { status: 'moved' }
	| { status: 'not-found' }
	| { status: 'invalid' }
	| { status: 'occupied'; occupantId: number };

// Moves a filament. If the target slot is taken, returns 'occupied' unless swap is true,
// in which case the occupant takes the place of the moved filament.
export function moveFilament(
	id: number,
	target: Placement,
	options: { swap?: boolean } = {}
): MoveResult {
	if (!placementSchema.safeParse(target).success) return { status: 'invalid' };

	const filament = getFilament(id);
	if (!filament) return { status: 'not-found' };

	if (filament.location === target.location && filament.slot === target.slot) {
		return { status: 'moved' };
	}

	const occupant = target.slot === null ? null : findBySlot(target.location, target.slot);
	if (occupant && !options.swap) return { status: 'occupied', occupantId: occupant.id };

	db.transaction(() => {
		if (occupant) {
			// Free the target slot first: a slot can only hold one filament at a time
			setPlacement(id, { location: 'storage', slot: null });
			setPlacement(occupant.id, { location: filament.location, slot: filament.slot });
		}
		setPlacement(id, target);
	})();

	return { status: 'moved' };
}
