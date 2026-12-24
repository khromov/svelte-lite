<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PostSummary } from '#lib/server/posts.ts';
	import { format_date } from '#lib/site.ts';
	import Cover from './Cover.svelte';

	let { posts }: { posts: PostSummary[] } = $props();
</script>

<ul>
	{#each posts as { slug, title, description, date, cover, minutes, tags }, index (slug)}
		<li class={{ lead: index === 0 }}>
			<article>
				<Cover
					name={cover}
					sizes={index === 0 ? '(min-width: 54rem) 44rem, 100vw' : '(min-width: 54rem) 24rem, 100vw'}
					eager={index === 0}
				/>
				<div>
					<h2><a href={resolve('/blog/[slug]', { slug })}>{title}</a></h2>
					<p>{description}</p>
					<p class="meta">
						<time datetime={date}>{format_date(date)}</time>
						<span>{minutes} min</span>
						<span>{tags.join(', ')}</span>
					</p>
				</div>
			</article>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 3.25rem 2rem;
		padding: 0;
		list-style: none;
	}

	article {
		position: relative;
		display: grid;
		gap: 1.125rem;
	}

	h2 {
		font-size: 1.375rem;
		line-height: 1.2;
	}

	h2 a {
		color: inherit;
		text-decoration: none;
	}

	/* the whole card is the link */
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	article:hover h2 a {
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 3px;
	}

	p {
		margin-top: 0.5rem;
		color: var(--ink-soft);
		line-height: 1.5;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1rem;
		margin-top: 0.75rem;
		font-size: 0.9375rem;
	}

	.lead {
		grid-column: 1 / -1;
	}

	.lead article {
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: 2.5rem;
		align-items: center;
	}

	.lead h2 {
		font-size: clamp(1.75rem, 3.6vw, 2.625rem);
		line-height: 1.08;
	}

	.lead p:not(.meta) {
		margin-top: 1rem;
		font-size: 1.1875rem;
	}

	@media (max-width: 54rem) {
		ul,
		.lead article {
			grid-template-columns: minmax(0, 1fr);
		}

		.lead article {
			gap: 1.125rem;
		}
	}
</style>
