<script lang="ts">
	import ArticleMeta from '#lib/components/ArticleMeta.svelte';
	import TagList from '#lib/components/TagList.svelte';
	import type { PageProps } from './$types';
	import ArticleActions from './ArticleActions.svelte';
	import Comments from './Comments.svelte';

	let { data, form }: PageProps = $props();

	const article = $derived(data.article);

	// here and not in the buttons, because each of them is on the page twice
	let favorited = $derived(article.favorited);
	let favoritesCount = $derived(article.favoritesCount);
	let following = $derived(article.author.following);
</script>

<svelte:head>
	<title>{article.title} — Conduit</title>
	<meta name="description" content={article.description} />
	<meta name="author" content={article.author.username} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={article.title} />
	<meta property="og:description" content={article.description} />
	<meta property="article:published_time" content={article.createdAt} />
</svelte:head>

{#snippet meta()}
	<ArticleMeta {article}>
		<ArticleActions
			{article}
			own={article.author.username === data.user?.username}
			bind:favorited
			bind:favoritesCount
			bind:following
		/>
	</ArticleMeta>
{/snippet}

<div class="article-page">
	<div class="banner">
		<div class="container">
			<h1>{article.title}</h1>
			{@render meta()}
		</div>
	</div>

	<div class="container page">
		<div class="row article-content">
			<div class="col-md-12">
				<!-- sanitized in markdown.ts -->
				<div class="markdown">{@html article.body}</div>
				<TagList tags={article.tagList} />
			</div>
		</div>

		<hr />

		<div class="article-actions">
			{@render meta()}
		</div>

		<div class="row">
			<div class="col-xs-12 col-md-8 offset-md-2">
				<Comments comments={data.comments} user={data.user} errors={form?.errors} />
			</div>
		</div>
	</div>
</div>

<style>
	/* The theme has nothing for these, and they come from the markdown */
	.markdown :global {
		pre {
			margin-bottom: 2rem;
			padding: 1rem 1.25rem;
			overflow-x: auto;
			background: #f7f7f7;
			border: 1px solid var(--border);
			border-radius: 0.5rem;
			font-size: 0.9rem;
			tab-size: 2;
		}

		:not(pre) > code {
			padding: 0.1em 0.35em;
			background: var(--bg-light);
			border-radius: 0.25rem;
			font-size: 0.85em;
		}

		blockquote {
			margin-bottom: 2rem;
			padding-left: 1.25rem;
			border-left: 3px solid var(--brand);
		}

		li {
			margin-bottom: 0.5rem;
			font-family: 'Lora', serif;
			font-size: 1.2rem;
			line-height: 1.8rem;
		}

		table {
			width: 100%;
			margin-bottom: 2rem;
			border-collapse: collapse;
		}

		th,
		td {
			padding: 0.5rem 0.75rem;
			border-bottom: 1px solid var(--border);
			text-align: left;
		}

		[align='right'] {
			text-align: right;
		}

		img {
			max-width: 100%;
			height: auto;
		}
	}
</style>
