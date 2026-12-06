import type { Material } from '#lib/constants.js';
import { m } from '#lib/paraglide/messages.js';

export type Difficulty = 'easy' | 'easy-medium' | 'medium' | 'hard' | 'very-hard' | 'varies';
export type Trait = 'hardened' | 'dry' | 'enclosure';
export type Property = 'heat' | 'uv' | 'impact' | 'stiffness';

// From the easiest to the hardest, "varies" last
export const DIFFICULTY_ORDER: Difficulty[] = [
	'easy',
	'easy-medium',
	'medium',
	'hard',
	'very-hard',
	'varies'
];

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

export const PROPERTIES: Property[] = ['heat', 'uv', 'impact', 'stiffness'];

export const PROPERTY_LABEL: Record<Property, () => string> = {
	heat: () => m.prop_heat(),
	uv: () => m.prop_uv(),
	impact: () => m.prop_impact(),
	stiffness: () => m.prop_stiffness()
};

// Relative ratings from 1 to 5, to compare the materials with each other
type Ratings = Record<Property, 1 | 2 | 3 | 4 | 5>;

type MaterialInfo = {
	name: () => string;
	use: () => string;
	about: () => string;
	difficulty: Difficulty;
	// What the material asks of the printer and of the spool
	traits: Trait[];
	// A support material has nothing to compare
	ratings: Ratings | null;
};

// Fiber variants (CF, GF) need a hardened nozzle, the fibers wear a brass one down
export const MATERIAL_INFO: Record<Material, MaterialInfo> = {
	PLA: {
		name: () => m.mat_pla_name(),
		use: () => m.mat_pla_use(),
		about: () => m.mat_pla_about(),
		difficulty: 'easy',
		traits: [],
		ratings: { heat: 1, uv: 2, impact: 1, stiffness: 4 }
	},
	'PLA-CF': {
		name: () => m.mat_pla_cf_name(),
		use: () => m.mat_pla_cf_use(),
		about: () => m.mat_pla_cf_about(),
		difficulty: 'easy-medium',
		traits: ['hardened'],
		ratings: { heat: 1, uv: 2, impact: 1, stiffness: 5 }
	},
	PETG: {
		name: () => m.mat_petg_name(),
		use: () => m.mat_petg_use(),
		about: () => m.mat_petg_about(),
		difficulty: 'easy-medium',
		traits: ['dry'],
		ratings: { heat: 2, uv: 3, impact: 3, stiffness: 3 }
	},
	'PETG-CF': {
		name: () => m.mat_petg_cf_name(),
		use: () => m.mat_petg_cf_use(),
		about: () => m.mat_petg_cf_about(),
		difficulty: 'medium',
		traits: ['hardened', 'dry'],
		ratings: { heat: 3, uv: 3, impact: 2, stiffness: 4 }
	},
	ABS: {
		name: () => m.mat_abs_name(),
		use: () => m.mat_abs_use(),
		about: () => m.mat_abs_about(),
		difficulty: 'medium',
		traits: ['enclosure'],
		ratings: { heat: 3, uv: 2, impact: 4, stiffness: 3 }
	},
	'ABS-GF': {
		name: () => m.mat_abs_gf_name(),
		use: () => m.mat_abs_gf_use(),
		about: () => m.mat_abs_gf_about(),
		difficulty: 'medium',
		traits: ['hardened', 'enclosure'],
		ratings: { heat: 3, uv: 2, impact: 3, stiffness: 4 }
	},
	ASA: {
		name: () => m.mat_asa_name(),
		use: () => m.mat_asa_use(),
		about: () => m.mat_asa_about(),
		difficulty: 'medium',
		traits: ['enclosure'],
		ratings: { heat: 3, uv: 5, impact: 4, stiffness: 3 }
	},
	PC: {
		name: () => m.mat_pc_name(),
		use: () => m.mat_pc_use(),
		about: () => m.mat_pc_about(),
		difficulty: 'hard',
		traits: ['enclosure', 'dry'],
		ratings: { heat: 4, uv: 3, impact: 5, stiffness: 4 }
	},
	TPU: {
		name: () => m.mat_tpu_name(),
		use: () => m.mat_tpu_use(),
		about: () => m.mat_tpu_about(),
		difficulty: 'medium',
		traits: ['dry'],
		ratings: { heat: 2, uv: 3, impact: 5, stiffness: 1 }
	},
	PA: {
		name: () => m.mat_pa_name(),
		use: () => m.mat_pa_use(),
		about: () => m.mat_pa_about(),
		difficulty: 'hard',
		traits: ['enclosure', 'dry'],
		ratings: { heat: 3, uv: 2, impact: 5, stiffness: 3 }
	},
	'PA-CF': {
		name: () => m.mat_pa_cf_name(),
		use: () => m.mat_pa_cf_use(),
		about: () => m.mat_pa_cf_about(),
		difficulty: 'hard',
		traits: ['hardened', 'enclosure', 'dry'],
		ratings: { heat: 4, uv: 3, impact: 4, stiffness: 5 }
	},
	'PET-CF': {
		name: () => m.mat_pet_cf_name(),
		use: () => m.mat_pet_cf_use(),
		about: () => m.mat_pet_cf_about(),
		difficulty: 'hard',
		traits: ['hardened', 'dry'],
		ratings: { heat: 4, uv: 3, impact: 3, stiffness: 5 }
	},
	'PPS-CF': {
		name: () => m.mat_pps_cf_name(),
		use: () => m.mat_pps_cf_use(),
		about: () => m.mat_pps_cf_about(),
		difficulty: 'very-hard',
		traits: ['hardened', 'enclosure', 'dry'],
		ratings: { heat: 5, uv: 4, impact: 2, stiffness: 5 }
	},
	PVA: {
		name: () => m.mat_pva_name(),
		use: () => m.mat_pva_use(),
		about: () => m.mat_pva_about(),
		difficulty: 'varies',
		traits: ['dry'],
		ratings: null
	}
};
