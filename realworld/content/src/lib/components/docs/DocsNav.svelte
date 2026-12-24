<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { docs } from '#lib/docs.ts';
	import List from '@lucide/svelte/icons/list';

	// on a phone the list is folded away behind a button
	let open = $state(false);

	afterNavigate(() => {
		open = false;
	});
</script>

<button type="button" aria-expanded={open} aria-controls="docs-nav" onclick={() => (open = !open)}>
	<List size={20} /> All pages
</button>

<nav id="docs-nav" class={{ open }} aria-label="Documentation">
	{#each docs as { title, pages } (title)}
		<h2>{title}</h2>
		<ul>
			{#each pages as { slug, title } (slug)}
				<li>
					<a
						href={resolve('/docs/[[slug]]', { slug })}
						aria-current={(page.params.slug ?? '') === slug ? 'page' : undefined}>{title}</a
					>
				</li>
			{/each}
		</ul>
	{/each}
</nav>

<style>
	button {
		display: none;
		align-items: center;
		gap: 0.625rem;
		width: 100%;
		padding: 0.75rem 1rem 0.625rem;
		border: 2px solid var(--rule);
		border-radius: var(--radius);
		background: var(--surface);
		font-weight: 700;
	}

	h2 {
		margin-block: 1.75rem 0.5rem;
		font-size: 1rem;
		letter-spacing: 0;
	}

	h2:first-child {
		margin-top: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	a {
		display: block;
		margin-inline-start: -0.75rem;
		padding: 0.375rem 0.75rem 0.25rem;
		border-radius: var(--radius);
		color: var(--ink-soft);
		text-decoration: none;
	}

	a:hover {
		background: var(--sunken);
		color: var(--ink);
	}

	a[aria-current] {
		background: var(--sign);
		color: var(--on-sign);
		font-weight: 600;
	}

	@media (max-width: 54rem) {
		button {
			display: flex;
		}

		nav {
			display: none;
			padding: 1.25rem 0.75rem;
		}

		nav.open {
			display: block;
		}
	}
</style>
