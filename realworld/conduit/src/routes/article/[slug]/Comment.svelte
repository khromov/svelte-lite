<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import { formatDate } from '#lib/format.ts';
	import type { Comment } from '#lib/types.ts';

	interface Props {
		comment: Comment;
		/** Whether the visitor has written it */
		own: boolean;
	}

	let { comment, own }: Props = $props();

	const profile = $derived(`/profile/${encodeURIComponent(comment.author.username)}`);
</script>

<div class="card">
	<div class="card-block">
		<p class="card-text">{comment.body}</p>
	</div>
	<div class="card-footer">
		<a href={profile} class="comment-author" tabindex="-1" aria-hidden="true">
			<Avatar user={comment.author} class="comment-author-img" decorative />
		</a>
		&nbsp;
		<a href={profile} class="comment-author">{comment.author.username}</a>
		<time class="date-posted" datetime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
		{#if own}
			<form class="mod-options" method="POST" action="?/deleteComment" {@attach enhance()}>
				<input type="hidden" name="id" value={comment.id} />
				<button aria-label="Delete comment"><i class="ion-trash-a"></i></button>
			</form>
		{/if}
	</div>
</div>

<style>
	.card-text {
		white-space: pre-line;
	}

	button {
		background: none;
		border: 0;
		padding: 0;
	}
</style>
