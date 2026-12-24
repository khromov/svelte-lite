<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatDate } from '#lib/format.ts';
	import type { ArticlePreview } from '#lib/types.ts';
	import Avatar from './Avatar.svelte';

	interface Props {
		article: ArticlePreview;
		/** The buttons after the name and the date */
		children?: Snippet;
	}

	let { article, children }: Props = $props();

	const profile = $derived(`/profile/${encodeURIComponent(article.author.username)}`);
</script>

<div class="article-meta">
	<a href={profile} tabindex="-1" aria-hidden="true"><Avatar user={article.author} decorative /></a>
	<div class="info">
		<a href={profile} class="author">{article.author.username}</a>
		<time class="date" datetime={article.createdAt}>{formatDate(article.createdAt)}</time>
	</div>
	{@render children?.()}
</div>
