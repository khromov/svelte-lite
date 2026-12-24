<script lang="ts">
	import ListErrors from '#lib/components/ListErrors.svelte';
	import type { Comment as CommentType, Errors, User } from '#lib/types.ts';
	import Comment from './Comment.svelte';
	import CommentForm from './CommentForm.svelte';

	interface Props {
		comments: CommentType[];
		user: User | null;
		errors?: Errors;
	}

	let { comments, user, errors }: Props = $props();
</script>

{#if user}
	<ListErrors {errors} />
	<CommentForm {user} />
{:else}
	<p>
		<a href="/login">Sign in</a> or <a href="/register">sign up</a> to add comments on this article.
	</p>
{/if}

{#each comments as comment (comment.id)}
	<Comment {comment} own={comment.author.username === user?.username} />
{/each}
