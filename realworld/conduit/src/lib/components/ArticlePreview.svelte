<script lang="ts">
	import type { ArticlePreview } from '#lib/types.ts';
	import ArticleMeta from './ArticleMeta.svelte';
	import FavoriteButton from './FavoriteButton.svelte';
	import TagList from './TagList.svelte';

	let { article }: { article: ArticlePreview } = $props();

	let favorited = $derived(article.favorited);
	let favoritesCount = $derived(article.favoritesCount);
</script>

<div class="article-preview">
	<ArticleMeta {article}>
		<FavoriteButton
			slug={article.slug}
			class="pull-xs-right"
			label={article.title}
			bind:favorited
			bind:favoritesCount
		>
			{favoritesCount}
		</FavoriteButton>
	</ArticleMeta>
	<a href="/article/{article.slug}" class="preview-link">
		<h1>{article.title}</h1>
		<p>{article.description}</p>
		<span>Read more...</span>
		<TagList tags={article.tagList} />
	</a>
</div>
