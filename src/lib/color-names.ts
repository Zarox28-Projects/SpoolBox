import { m } from '#lib/paraglide/messages.js';

const LABELS: Record<string, () => string> = {
	white: () => m.color_white(),
	beige: () => m.color_beige(),
	light_gray: () => m.color_light_gray(),
	silver: () => m.color_silver(),
	gray: () => m.color_gray(),
	dark_gray: () => m.color_dark_gray(),
	black: () => m.color_black(),
	magenta: () => m.color_magenta(),
	pink: () => m.color_pink(),
	hot_pink: () => m.color_hot_pink(),
	red: () => m.color_red(),
	maroon: () => m.color_maroon(),
	orange: () => m.color_orange(),
	light_orange: () => m.color_light_orange(),
	gold: () => m.color_gold(),
	golden_yellow: () => m.color_golden_yellow(),
	yellow: () => m.color_yellow(),
	lime: () => m.color_lime(),
	green: () => m.color_green(),
	dark_green: () => m.color_dark_green(),
	turquoise: () => m.color_turquoise(),
	light_blue: () => m.color_light_blue(),
	navy: () => m.color_navy(),
	blue: () => m.color_blue(),
	purple: () => m.color_purple(),
	indigo: () => m.color_indigo(),
	blue_gray: () => m.color_blue_gray(),
	olive: () => m.color_olive(),
	brown: () => m.color_brown(),
	rust: () => m.color_rust()
};

// Localized label of a palette color; unknown names are shown as they are
export function colorLabel(name: string): string {
	const key = name.toLowerCase().replace(/\s+/g, '_');
	return LABELS[key]?.() ?? name;
}
