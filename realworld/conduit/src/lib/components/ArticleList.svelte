<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ArticlePreview as Article } from '#lib/types.ts';
	import ArticlePreview from './ArticlePreview.svelte';
	import Pagination from './Pagination.svelte';

	interface Props {
		articles: Article[];
		/** On all pages */
		articlesCount: number;
		/** Instead of the usual text when there is nothing to show */
		empty?: Snippet;
	}

	let { articles, articlesCount, empty }: Props = $props();
</script>

{#each articles as article (article.slug)}
	<ArticlePreview {article} />
{:else}
	<div class="article-preview empty-feed-message">
		{#if empty}
			{@render empty()}
		{:else}
			No articles are here... yet.
		{/if}
	</div>
{/each}

<Pagination count={articlesCount} />
