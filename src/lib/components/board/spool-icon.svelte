<script module lang="ts">
	const CENTER = 24;

	function polar(radius: number, degrees: number): [number, number] {
		const angle = (degrees * Math.PI) / 180;
		return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
	}

	const point = ([x, y]: [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;

	// Straight segments between two radii, evenly spread around the spool
	function rays(inner: number, outer: number, count: number, offset = 0) {
		return Array.from({ length: count }, (_, index) => {
			const degrees = offset + (360 / count) * index;
			return `M${point(polar(inner, degrees))}L${point(polar(outer, degrees))}`;
		}).join('');
	}

	// Closed ring whose radius oscillates: `waves` bumps, shifted by `phase` degrees
	function wavy(radius: number, amplitude: number, waves: number, phase = 0) {
		const steps = 144;
		const points = Array.from({ length: steps }, (_, index) => {
			const degrees = (360 / steps) * index;
			const wobble = amplitude * Math.sin(((waves * degrees + phase) * Math.PI) / 180);
			return `${index === 0 ? 'M' : 'L'}${point(polar(radius + wobble, degrees))}`;
		});
		return `${points.join('')}Z`;
	}

	function polygon(radius: number, sides: number, offset = 0) {
		const corners = Array.from({ length: sides }, (_, index) =>
			point(polar(radius, offset + (360 / sides) * index))
		);
		return `M${corners.join('L')}Z`;
	}

	// Four-point star
	function sparkle(cx: number, cy: number, size: number) {
		const inner = size * 0.28;
		return `M${cx} ${cy - size}L${cx + inner} ${cy - inner}L${cx + size} ${cy}L${cx + inner} ${cy + inner}L${cx} ${cy + size}L${cx - inner} ${cy + inner}L${cx - size} ${cy}L${cx - inner} ${cy - inner}Z`;
	}

	const LEAF = 'M0 -7C5 -4 5 3 0 7C-5 3-5 -4 0 -7Z';
	const FLAME =
		'M0 -9C1 -5 6 -2 6 3C6 7 3.5 9 0 9C-3.5 9 -6 7 -6 3C-6 0 -4.5 -2 -3.5 -4C-2.5 -2 -1.5 -1 -0.5 -1C0.5 -4 -0.5 -6 0 -9Z';
	const DROP = 'M0 -4C2 -1 3 0.6 3 2A3 3 0 0 1 -3 2C-3 0.6 -2 -1 0 -4Z';

	const PETG_GLOSS = [
		`M${point(polar(18, 195))}A18 18 0 0 1 ${point(polar(18, 250))}`,
		`M${point(polar(18, 258))}A18 18 0 0 1 ${point(polar(18, 266))}`
	];
	const [sparkleX, sparkleY] = polar(13, 225);
	const PETG_SPARKLE = sparkle(sparkleX, sparkleY, 3.4);

	const TPU_RINGS = [wavy(18.5, 1.1, 16), wavy(14.8, 1.1, 14), wavy(11.2, 0.9, 11)];
	const ASA_RAYS = rays(19.5, 22.5, 24);
	const PC_OCTAGON = polygon(19.5, 8, 22.5);
	const PC_FACETS = rays(8, 19.5, 8, 22.5);
	const PA_BRAID = [wavy(14.5, 2.8, 12, 0), wavy(14.5, 2.8, 12, 180)];
	const PVA_DROPS = [-90, 30, 150].map((degrees) => polar(13, degrees));
	const PPS_HEX = [polygon(19.5, 6), polygon(14, 6, 30)];
	// Carbon or glass fiber: stitched outer edge
	const FIBER_STITCH = 'M24 2.2A21.8 21.8 0 1 1 23.99 2.2';
</script>

<script lang="ts">
	import { isLight } from '#lib/color.js';
	import { cn } from '#lib/utils.js';

	let {
		color,
		material,
		class: className
	}: { color: string; material: string; class?: string } = $props();

	// Drawing ink that stays readable on any spool color
	const ink = $derived(isLight(color) ? '#000000' : '#ffffff');
	const alpha = $derived(isLight(color) ? 0.3 : 0.5);

	// "PLA-CF" is drawn as a PLA spool with a fiber stitch: the family is the part before the dash
	const [family, fiber] = $derived(material.split('-'));
</script>

<svg viewBox="0 0 48 48" class={cn('shrink-0', className)} aria-hidden="true">
	<circle cx="24" cy="24" r="23" fill={color} class="stroke-foreground/15" stroke-width="1" />

	<g
		fill="none"
		stroke={ink}
		stroke-opacity={alpha}
		stroke-width="1.3"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		{#if family === 'PLA'}
			<!-- Plant-based: a young sprout -->
			<circle cx="24" cy="24" r="19.5" />
			<path
				d={LEAF}
				transform="translate(20.5 12.8) rotate(-38) scale(0.62)"
				fill={ink}
				fill-opacity={alpha}
				stroke="none"
			/>
			<path
				d={LEAF}
				transform="translate(27.5 12.8) rotate(38) scale(0.62)"
				fill={ink}
				fill-opacity={alpha}
				stroke="none"
			/>
		{:else if family === 'PETG' || family === 'PET'}
			<!-- Glossy and moisture resistant: a shine with a sparkle -->
			<circle cx="24" cy="24" r="19.5" stroke-opacity={alpha * 0.5} />
			{#each PETG_GLOSS as gloss (gloss)}
				<path d={gloss} stroke-width="3" />
			{/each}
			<path d={PETG_SPARKLE} fill={ink} fill-opacity={alpha + 0.15} stroke="none" />
		{:else if family === 'TPU'}
			<!-- Flexible: wavy windings -->
			{#each TPU_RINGS as ring (ring)}
				<path d={ring} />
			{/each}
		{:else if family === 'ABS'}
			<!-- Tough and heat resistant: a flame -->
			<circle cx="24" cy="24" r="19.5" />
			<path
				d={FLAME}
				transform="translate(24 12.2) scale(0.62)"
				fill={ink}
				fill-opacity={alpha + 0.1}
				stroke="none"
			/>
		{:else if family === 'ASA'}
			<!-- UV and weather resistant: a sunburst rim -->
			<circle cx="24" cy="24" r="17" />
			<path d={ASA_RAYS} stroke-width="1.2" />
		{:else if family === 'PC'}
			<!-- Very strong: a faceted gem -->
			<path d={PC_OCTAGON} />
			<path d={PC_FACETS} />
		{:else if family === 'PA'}
			<!-- Tough and wear resistant: braided fibers -->
			<circle cx="24" cy="24" r="20" />
			{#each PA_BRAID as strand (strand)}
				<path d={strand} stroke-width="2" />
			{/each}
		{:else if family === 'PVA'}
			<!-- Water soluble: a dissolving ring and droplets -->
			<circle cx="24" cy="24" r="17" stroke-dasharray="2 3" />
			{#each PVA_DROPS as [x, y] (x)}
				<path
					d={DROP}
					transform="translate({x} {y}) scale(0.85)"
					fill={ink}
					fill-opacity={alpha + 0.15}
					stroke="none"
				/>
			{/each}
		{:else if family === 'PPS'}
			<!-- Industrial grade: a hex nut -->
			{#each PPS_HEX as hex (hex)}
				<path d={hex} />
			{/each}
		{:else}
			<circle cx="24" cy="24" r="16" stroke-opacity={alpha * 0.6} />
		{/if}

		{#if fiber}
			<path d={FIBER_STITCH} stroke-width="1.8" stroke-dasharray="1.6 2" stroke-opacity={alpha} />
		{/if}
	</g>

	<circle cx="24" cy="24" r="7" class="fill-card stroke-foreground/15" stroke-width="1" />
</svg>
