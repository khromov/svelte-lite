<script lang="ts">
	import ArticleList from '#lib/components/ArticleList.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
</script>

<svelte:head>
	<title>#{params.tag} — Conduit</title>
	<meta name="description" content="Articles about {params.tag} on Conduit." />
</svelte:head>

<ArticleList articles={data.articles} articlesCount={data.articlesCount} />
