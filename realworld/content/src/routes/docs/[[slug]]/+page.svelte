<script lang="ts">
	import { resolve } from '$app/paths';
	import Pager from '#lib/components/Pager.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Toc from '#lib/components/Toc.svelte';
	import '#lib/styles/prose.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const link = (page?: { slug: string; title: string }) =>
		page && { href: resolve('/docs/[[slug]]', { slug: page.slug }), title: page.title };
</script>

<Seo title="{data.title} · Docs" description={data.description} type="article" />

<div class="columns">
	<article>
		<p class="group">{data.group}</p>
		<h1>{data.title}</h1>
		<p class="lede">{data.description}</p>
		<div class="prose"><data.Content /></div>
		<Pager label="Other pages" previous={link(data.previous)} next={link(data.next)} />
	</article>
	<aside><Toc headings={data.headings} /></aside>
</div>

<style>
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 44rem) minmax(0, 13rem);
		justify-content: space-between;
		gap: 3rem;
	}

	h1 {
		font-size: clamp(2rem, 4.5vw, 2.875rem);
	}

	.group {
		margin-bottom: 0.375rem;
		color: var(--link);
		font-weight: 700;
	}

	.lede {
		margin-top: 0.875rem;
	}

	.prose {
		margin-top: 2.25rem;
	}

	@media (max-width: 72rem) {
		.columns {
			grid-template-columns: minmax(0, 44rem);
		}

		aside {
			display: none;
		}
	}
</style>
