<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { User } from '#lib/types.ts';

	let { user }: { user: User } = $props();

	let posting = $state(false);
</script>

<form
	class="card comment-form"
	method="POST"
	action="?/createComment"
	{@attach enhance(() => {
		posting = true;
		return async ({ update }) => {
			await update();
			posting = false;
		};
	})}
>
	<div class="card-block">
		<textarea
			class="form-control"
			name="body"
			rows="3"
			placeholder="Write a comment..."
			aria-label="Write a comment"
		></textarea>
	</div>
	<div class="card-footer">
		<Avatar {user} class="comment-author-img" />
		<button class="btn btn-sm btn-primary" disabled={posting}>
			{posting ? 'Posting…' : 'Post Comment'}
		</button>
	</div>
</form>
