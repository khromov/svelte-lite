<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';

	let { current, pages }: { current: number; pages: number } = $props();

	function href(number: number) {
		const params = new URLSearchParams(page.url.search);
		if (number === 1) params.delete('page');
		else params.set('page', String(number));
		return `${page.url.pathname}${params.size ? `?${params}` : ''}`;
	}

	const step = 'flex size-10 items-center justify-center rounded-md border border-line text-sm font-medium';
</script>

{#if pages > 1}
	<nav aria-label="Pages" class="flex items-center justify-center gap-2">
		{#if current > 1}
			<a href={href(current - 1)} rel="prev" aria-label="Previous page" class={[step, 'hover:border-ink']}><ChevronLeft size={18} /></a>
		{/if}
		{#each { length: pages }, i}
			{const number = $derived(i + 1)}
			<a
				href={href(number)}
				aria-label="Page {number}"
				aria-current={number === current ? 'page' : undefined}
				class={[step, number === current ? 'border-ink bg-ink text-white' : 'hover:border-ink']}>{number}</a
			>
		{/each}
		{#if current < pages}
			<a href={href(current + 1)} rel="next" aria-label="Next page" class={[step, 'hover:border-ink']}><ChevronRight size={18} /></a>
		{/if}
	</nav>
{/if}
