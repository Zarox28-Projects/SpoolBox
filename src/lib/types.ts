import type { Location, Material } from '#lib/constants.js';

export interface Brand {
	id: number;
	name: string;
}

export interface Support {
	id: number;
	name: string;
	weightG: number;
	quantity: number;
	used: number;
}

export interface CoreInventory {
	total: number;
	used: number;
}

export interface Filament {
	id: number;
	brandId: number;
	brandName: string;
	material: Material;
	line: string;
	colorName: string;
	colorHex: string;
	supportId: number | null;
	hasCore: boolean;
	addedOn: string;
	weighedOn: string;
	initialWeightG: number;
	grossWeightG: number;
	remainingG: number;
	remainingPct: number;
	location: Location;
	slot: number | null;
}

export interface ColorPreset {
	id: number;
	name: string;
	hex: string;
}

export type MoveResult =
	| { status: 'moved' }
	| { status: 'not-found' }
	| { status: 'invalid' }
	| { status: 'occupied'; occupantId: number };
