<script lang="ts">
	import { page } from '$app/state';
	import { PAGE_SIZE } from '#lib/constants.ts';

	/** How many things there are on all pages together */
	let { count }: { count: number } = $props();

	const pages = $derived(Math.ceil(count / PAGE_SIZE));
	const current = $derived(Number(page.url.searchParams.get('page') ?? 1));

	/** The address of this list with another `page` */
	function href(n: number) {
		const params = new URLSearchParams([...page.url.searchParams]);
		if (n === 1) params.delete('page');
		else params.set('page', String(n));
		return page.url.pathname + (params.size ? `?${params}` : '');
	}
</script>

{#if pages > 1}
	<nav aria-label="Pages">
		<ul class="pagination">
			{#each { length: pages }, i}
				{const n = $derived(i + 1)}
				<li class={['page-item', { active: n === current }]}>
					<a
						class="page-link"
						href={href(n)}
						aria-label="Page {n}"
						aria-current={n === current ? 'page' : undefined}
					>
						{n}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/if}
