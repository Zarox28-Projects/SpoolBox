export const LOCATIONS = ['ams', 'sh01', 'storage', 'buffer'] as const;
export type Location = (typeof LOCATIONS)[number];

// Number of physical slots per location (storage and buffer have none)
export const SLOT_CAPACITY: Record<Location, number> = {
	ams: 4,
	sh01: 2,
	storage: 0,
	buffer: 0
};

// Editable list: add the materials you actually use
export const MATERIALS = ['PLA', 'PETG', 'TPU', 'ABS', 'ASA', 'PC', 'PA', 'PVA', 'HIPS'] as const;
export type Material = (typeof MATERIALS)[number];
