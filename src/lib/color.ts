// Perceived brightness (0-255) of a #rrggbb color
export function brightness(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return (r * 299 + g * 587 + b * 114) / 1000;
}

export const isLight = (hex: string) => brightness(hex) > 160;
