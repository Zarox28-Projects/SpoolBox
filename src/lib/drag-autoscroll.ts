// Scrolls the page while a spool is being dragged near the top or bottom of the screen.
//
// svelte-dnd-action only scrolls within 30px of the viewport edge. On a phone that strip sits
// under the sticky header and the bottom navigation, so the finger never reaches it: the board
// is several screens tall and a spool could not be carried to a zone that is off screen. This
// scrolls from the visible edges of the content instead, faster the closer the finger gets.

// Depth of the scroll zone, measured inside the visible area (between the header and the nav)
const EDGE_PX = 110;
// Scroll speed at the very edge of the visible area, or beyond it
const MAX_SPEED_PX_PER_S = 1100;

let frame = 0;
let lastTime = 0;
let pointerY: number | null = null;

// The part of the viewport that is not covered by the sticky header or the bottom navigation
function visibleBand() {
	const header = document.querySelector('header')?.getBoundingClientRect();
	const nav = document.querySelector('nav[aria-label="Main"]')?.getBoundingClientRect();

	const top = header ? Math.max(0, header.bottom) : 0;
	// The nav is hidden from `sm` up: it then has no height
	const bottom = nav && nav.height > 0 ? Math.min(window.innerHeight, nav.top) : window.innerHeight;

	return { top, bottom };
}

function trackTouch(event: TouchEvent) {
	pointerY = event.touches[0]?.clientY ?? pointerY;
}

function trackMouse(event: MouseEvent) {
	pointerY = event.clientY;
}

function tick(time: number) {
	const elapsed = Math.min(time - lastTime, 50);
	lastTime = time;

	if (pointerY !== null) {
		const { top, bottom } = visibleBand();
		// 0 = outside the zone, 1 = at (or past) the edge of the visible area
		const towardTop = (top + EDGE_PX - pointerY) / EDGE_PX;
		const towardBottom = (pointerY - (bottom - EDGE_PX)) / EDGE_PX;
		const depth = Math.min(1, Math.max(towardTop, towardBottom, 0));

		if (depth > 0) {
			// Squared, so a finger that only grazes the zone scrolls gently
			const direction = towardTop > towardBottom ? -1 : 1;
			window.scrollBy(0, direction * depth * depth * MAX_SPEED_PX_PER_S * (elapsed / 1000));
		}
	}

	frame = requestAnimationFrame(tick);
}

export function startDragAutoscroll() {
	if (frame) return;

	pointerY = null;
	lastTime = performance.now();
	window.addEventListener('touchmove', trackTouch, { passive: true });
	window.addEventListener('mousemove', trackMouse, { passive: true });
	frame = requestAnimationFrame(tick);
}

export function stopDragAutoscroll() {
	if (!frame) return;

	cancelAnimationFrame(frame);
	frame = 0;
	pointerY = null;
	window.removeEventListener('touchmove', trackTouch);
	window.removeEventListener('mousemove', trackMouse);
}
