<script lang="ts">
	import ArticleList from '#lib/components/ArticleList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.following ? 'Your Feed — Conduit' : 'Conduit'}</title>
	<meta name="description" content="A place to share your knowledge." />
</svelte:head>

{#snippet empty()}
	Your feed is empty. Follow some authors to see their articles here, or have a look at the
	<a href="/">Global Feed</a>.
{/snippet}

<ArticleList
	articles={data.articles}
	articlesCount={data.articlesCount}
	empty={data.following ? empty : undefined}
/>
