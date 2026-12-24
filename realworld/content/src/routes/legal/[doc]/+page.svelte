<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { format_date } from '#lib/site.ts';
	import '#lib/styles/prose.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo title={data.title} />

<article class="wrap">
	<h1>{data.title}</h1>
	<p>In force since {format_date(data.updated)}</p>
	<div class="prose"><data.Content /></div>
</article>

<style>
	article {
		padding-block: clamp(3rem, 7vw, 5.5rem) var(--section);
	}

	p {
		margin-block: 1rem 3rem;
		color: var(--ink-soft);
	}
</style>
