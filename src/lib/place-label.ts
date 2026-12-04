import { m } from '#lib/paraglide/messages.js';
import type { Placement } from '#lib/schemas/filament.js';

export function placementLabel({ location, slot }: Placement): string {
	if (location === 'storage') return m.zone_storage();
	if (location === 'buffer') return m.zone_buffer();
	const device = location === 'ams' ? m.loc_ams_short() : m.loc_sh01_short();
	return `${device} · ${m.slot_label({ n: slot ?? 0 })}`;
}
