export const LOCATIONS = ['ams', 'sh01', 'storage', 'buffer'] as const;
export type Location = (typeof LOCATIONS)[number];

// Number of physical slots per location (storage and buffer have none)
export const SLOT_CAPACITY: Record<Location, number> = {
	ams: 4,
	sh01: 2,
	storage: 0,
	buffer: 0
};

// Most identical spools that can be added in one go
export const MAX_SPOOLS_PER_ADD = 20;

// Editable list: add the materials you actually use
export const MATERIALS = [
	'PLA',
	'PLA-CF',
	'PETG',
	'PETG-CF',
	'ABS',
	'ABS-GF',
	'ASA',
	'PC',
	'TPU',
	'PA',
	'PA-CF',
	'PET-CF',
	'PPS-CF',
	'PVA'
] as const;
export type Material = (typeof MATERIALS)[number];
