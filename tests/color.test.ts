import { expect, test } from 'bun:test';

import { isLight } from '#lib/color.js';

test('white is light and black is dark', () => {
	expect(isLight('#ffffff')).toBe(true);
	expect(isLight('#000000')).toBe(false);
});
