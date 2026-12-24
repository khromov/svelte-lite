<script lang="ts">
	import type { TocHeading } from '@mdsvex/plugin-toc';

	let { headings }: { headings: TocHeading[] } = $props();

	let active = $state<string>();

	/** The last heading that has gone past the header is the one being read */
	function update() {
		const line = window.innerHeight * 0.25;
		let current = headings[0]?.id;
		for (const { id } of headings) {
			const element = document.getElementById(id);
			if (element && element.getBoundingClientRect().top <= line) current = id;
		}
		// the last section can be too short to get there
		const bottom = window.scrollY + window.innerHeight >= document.body.scrollHeight - 2;
		active = bottom ? headings.at(-1)?.id : current;
	}

	// also when a link leads to another page with the same layout
	$effect(update);
</script>

<svelte:window onscroll={update} onresize={update} />

{#if headings.length > 1}
	<nav aria-labelledby="toc-title">
		<p id="toc-title">On this page</p>
		<ul>
			{#each headings as { id, text, depth } (id)}
				<li style:--depth={depth - 2}>
					<a href="#{id}" aria-current={active === id ? 'true' : undefined}>{text}</a>
				</li>
			{/each}
		</ul>
	</nav>
{/if}

<style>
	nav {
		position: sticky;
		top: calc(var(--header) + 2rem);
		max-height: calc(100svh - var(--header) - 4rem);
		overflow-y: auto;
		font-size: 0.9375rem;
		line-height: 1.35;
	}

	p {
		margin-bottom: 0.75rem;
		font-weight: 700;
	}

	ul {
		padding: 0;
		border-inline-start: 3px solid var(--rule);
		list-style: none;
	}

	a {
		display: block;
		margin-inline-start: -3px;
		padding: 0.3125rem 0 0.25rem calc(1rem + var(--depth) * 0.875rem);
		border-inline-start: 3px solid transparent;
		color: var(--ink-soft);
		text-decoration: none;
	}

	a:hover {
		color: var(--ink);
	}

	a[aria-current] {
		border-color: var(--amber);
		color: var(--ink);
		font-weight: 600;
	}
</style>
