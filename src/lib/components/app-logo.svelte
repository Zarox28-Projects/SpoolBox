<script lang="ts">
	import { Disc3 } from '@lucide/svelte';

	import { cn } from '#lib/utils.js';

	let {
		size = 'md',
		class: className,
		nameClass
	}: {
		size?: 'md' | 'lg' | 'xl';
		class?: string;
		nameClass?: string;
	} = $props();

	const box = { md: 'size-8 rounded-lg', lg: 'size-12 rounded-xl', xl: 'size-20 rounded-2xl' };
	const icon = { md: 'size-4', lg: 'size-6', xl: 'size-10' };
	const text = { md: '', lg: 'text-2xl', xl: 'text-3xl tracking-tight' };
</script>

<span
	class={cn('flex items-center gap-2 font-semibold', size === 'xl' && 'flex-col gap-4', className)}
>
	<span
		class={cn('flex items-center justify-center bg-primary text-primary-foreground', box[size])}
	>
		<Disc3 class={icon[size]} />
	</span>
	<span class={cn(text[size], nameClass)}>Spoolbox</span>
</span>
