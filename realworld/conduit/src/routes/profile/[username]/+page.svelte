<script lang="ts">
	import ArticleList from '#lib/components/ArticleList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ArticleList articles={data.articles} articlesCount={data.articlesCount} />
