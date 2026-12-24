<script lang="ts">
	import { resolve } from '$app/paths';
	import Cover from '#lib/components/blog/Cover.svelte';
	import Pager from '#lib/components/Pager.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Toc from '#lib/components/Toc.svelte';
	import { format_date, site } from '#lib/site.ts';
	import '#lib/styles/prose.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const { post, previous, next, Content, headings } = $derived(data);
	const link = (target: { slug: string; title: string } | null) =>
		target && { href: resolve('/blog/[slug]', { slug: target.slug }), title: target.title };
</script>

<Seo
	title={post.title}
	description={post.description}
	type="article"
	published={post.date}
	schema={{
		'@type': 'BlogPosting',
		headline: post.title,
		description: post.description,
		datePublished: post.date,
		author: { '@type': 'Person', name: post.author },
		publisher: { '@type': 'Organization', name: site.name }
	}}
/>

<article class="wrap">
	<header>
		<p class="tags">
			{#each post.tags as tag (tag)}
				<a href={resolve('/blog/tag/[tag]', { tag })}>{tag}</a>
			{/each}
		</p>
		<h1>{post.title}</h1>
		<p class="lede">{post.description}</p>
		<p class="meta">
			<span>{post.author}</span>
			<time datetime={post.date}>{format_date(post.date)}</time>
			<span>{post.minutes} min read</span>
		</p>
	</header>

	<div class="cover"><Cover name={post.cover} sizes="(min-width: 76rem) 76rem, 100vw" eager /></div>

	<div class="columns">
		<div class="body">
			<div class="prose"><Content /></div>
			<Pager label="Other posts" previous={link(previous)} next={link(next)} />
		</div>
		<aside><Toc {headings} /></aside>
	</div>
</article>

<style>
	article {
		padding-block: clamp(2.5rem, 6vw, 4.5rem) var(--section);
	}

	header {
		max-width: 52rem;
	}

	h1 {
		font-size: clamp(2.25rem, 5vw, 3.5rem);
	}

	.tags {
		display: flex;
		gap: 1rem;
		margin-bottom: 0.875rem;
		font-weight: 600;
	}

	.lede {
		margin-top: 1.125rem;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
		margin-top: 1.25rem;
		color: var(--ink-soft);
		font-size: 0.9375rem;
	}

	.cover {
		margin-block: 2.5rem 3.5rem;
	}

	.cover :global(img) {
		aspect-ratio: 5 / 2;
		object-fit: cover;
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(0, 44rem) minmax(0, 15rem);
		justify-content: space-between;
		gap: 4rem;
	}

	@media (max-width: 60rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}

		aside {
			display: none;
		}
	}
</style>
