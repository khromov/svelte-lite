<script lang="ts">
	import { enhance } from '$app/forms';
	import FavoriteButton from '#lib/components/FavoriteButton.svelte';
	import FollowButton from '#lib/components/FollowButton.svelte';
	import type { Article } from '#lib/types.ts';

	interface Props {
		article: Article;
		/** Whether the visitor has written it */
		own: boolean;
		favorited: boolean;
		favoritesCount: number;
		following: boolean;
	}

	let {
		article,
		own,
		favorited = $bindable(),
		favoritesCount = $bindable(),
		following = $bindable()
	}: Props = $props();
</script>

{#if own}
	<a href="/editor/{article.slug}" class="btn btn-sm btn-outline-secondary">
		<i class="ion-edit" aria-hidden="true"></i> Edit Article
	</a>
	&nbsp;
	<form method="POST" action="?/deleteArticle" {@attach enhance()}>
		<button class="btn btn-sm btn-outline-danger">
			<i class="ion-trash-a" aria-hidden="true"></i> Delete Article
		</button>
	</form>
{:else}
	<FollowButton username={article.author.username} bind:following />
	&nbsp;
	<FavoriteButton slug={article.slug} bind:favorited bind:favoritesCount>
		&nbsp; {favorited ? 'Unfavorite' : 'Favorite'} Article
		<span class="counter">({favoritesCount})</span>
	</FavoriteButton>
{/if}
