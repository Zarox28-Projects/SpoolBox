import type { Material } from '#lib/constants.js';
import { m } from '#lib/paraglide/messages.js';

export type Difficulty = 'easy' | 'easy-medium' | 'medium' | 'hard' | 'very-hard' | 'varies';
export type Trait = 'hardened' | 'dry' | 'enclosure';

export const DIFFICULTY_LABEL: Record<Difficulty, () => string> = {
	easy: () => m.difficulty_easy(),
	'easy-medium': () => m.difficulty_easy_medium(),
	medium: () => m.difficulty_medium(),
	hard: () => m.difficulty_hard(),
	'very-hard': () => m.difficulty_very_hard(),
	varies: () => m.difficulty_varies()
};

export const TRAIT_LABEL: Record<Trait, () => string> = {
	hardened: () => m.trait_hardened(),
	dry: () => m.trait_dry(),
	enclosure: () => m.trait_enclosure()
};

type MaterialInfo = {
	name: () => string;
	use: () => string;
	difficulty: Difficulty;
	// What the material asks of the printer and of the spool
	traits: Trait[];
};

// Fiber variants (CF, GF) need a hardened nozzle, the fibers wear a brass one down
export const MATERIAL_INFO: Record<Material, MaterialInfo> = {
	PLA: {
		name: () => m.mat_pla_name(),
		use: () => m.mat_pla_use(),
		difficulty: 'easy',
		traits: []
	},
	'PLA-CF': {
		name: () => m.mat_pla_cf_name(),
		use: () => m.mat_pla_cf_use(),
		difficulty: 'easy-medium',
		traits: ['hardened']
	},
	PETG: {
		name: () => m.mat_petg_name(),
		use: () => m.mat_petg_use(),
		difficulty: 'easy-medium',
		traits: ['dry']
	},
	'PETG-CF': {
		name: () => m.mat_petg_cf_name(),
		use: () => m.mat_petg_cf_use(),
		difficulty: 'medium',
		traits: ['hardened', 'dry']
	},
	ABS: {
		name: () => m.mat_abs_name(),
		use: () => m.mat_abs_use(),
		difficulty: 'medium',
		traits: ['enclosure']
	},
	'ABS-GF': {
		name: () => m.mat_abs_gf_name(),
		use: () => m.mat_abs_gf_use(),
		difficulty: 'medium',
		traits: ['hardened', 'enclosure']
	},
	ASA: {
		name: () => m.mat_asa_name(),
		use: () => m.mat_asa_use(),
		difficulty: 'medium',
		traits: ['enclosure']
	},
	PC: {
		name: () => m.mat_pc_name(),
		use: () => m.mat_pc_use(),
		difficulty: 'hard',
		traits: ['enclosure', 'dry']
	},
	TPU: {
		name: () => m.mat_tpu_name(),
		use: () => m.mat_tpu_use(),
		difficulty: 'medium',
		traits: ['dry']
	},
	PA: {
		name: () => m.mat_pa_name(),
		use: () => m.mat_pa_use(),
		difficulty: 'hard',
		traits: ['enclosure', 'dry']
	},
	'PA-CF': {
		name: () => m.mat_pa_cf_name(),
		use: () => m.mat_pa_cf_use(),
		difficulty: 'hard',
		traits: ['hardened', 'enclosure', 'dry']
	},
	'PET-CF': {
		name: () => m.mat_pet_cf_name(),
		use: () => m.mat_pet_cf_use(),
		difficulty: 'hard',
		traits: ['hardened', 'dry']
	},
	'PPS-CF': {
		name: () => m.mat_pps_cf_name(),
		use: () => m.mat_pps_cf_use(),
		difficulty: 'very-hard',
		traits: ['hardened', 'enclosure', 'dry']
	},
	PVA: {
		name: () => m.mat_pva_name(),
		use: () => m.mat_pva_use(),
		difficulty: 'varies',
		traits: ['dry']
	}
};
