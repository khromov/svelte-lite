<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';

	interface Target {
		href: string;
		title: string;
	}

	let {
		label,
		previous,
		next
	}: { label: string; previous?: Target | null; next?: Target | null } = $props();
</script>

<nav aria-label={label}>
	{#if previous}
		<a href={previous.href} rel="prev">
			<ArrowLeft />
			<span><small>Previous</small>{previous.title}</span>
		</a>
	{/if}
	{#if next}
		<a href={next.href} rel="next" class="next">
			<span><small>Next</small>{next.title}</span>
			<ArrowRight />
		</a>
	{/if}
</nav>

<style>
	nav {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.5rem;
		margin-top: 4rem;
		padding-top: 1.5rem;
		border-top: 5px solid var(--sign);
	}

	a {
		display: flex;
		align-items: center;
		gap: 1rem;
		color: var(--ink);
		font-weight: 700;
		line-height: 1.3;
		text-decoration: none;
	}

	a:hover span {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	a :global(svg) {
		flex: none;
	}

	.next {
		grid-column: 2;
		justify-content: end;
		text-align: end;
	}

	small {
		display: block;
		color: var(--ink-soft);
		font-size: 0.9375rem;
		font-weight: 500;
	}
</style>
