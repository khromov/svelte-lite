<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	let { tags }: { tags: string[] } = $props();
</script>

<nav aria-label="Filter by tag">
	<a href={resolve('blog')} aria-current={page.params.tag ? undefined : 'page'} data-sveltekit-noscroll>
		All
	</a>
	{#each tags as tag (tag)}
		<a
			href={resolve('/blog/tag/[tag]', { tag })}
			aria-current={page.params.tag === tag ? 'page' : undefined}
			data-sveltekit-noscroll>{tag}</a
		>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	a {
		padding: 0.375rem 0.875rem 0.25rem;
		border: 2px solid var(--rule);
		border-radius: var(--radius);
		color: var(--ink);
		font-size: 0.9375rem;
		font-weight: 600;
		text-decoration: none;
	}

	a:hover {
		border-color: var(--ink-soft);
	}

	a[aria-current] {
		border-color: var(--sign);
		background: var(--sign);
		color: var(--on-sign);
	}
</style>
