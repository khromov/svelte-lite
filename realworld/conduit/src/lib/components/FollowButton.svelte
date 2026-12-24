<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { applyAction, enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';

	interface Props {
		username: string;
		following: boolean;
		class?: ClassValue;
	}

	let { username, following = $bindable(), class: className }: Props = $props();

	let pending = $state(false);
</script>

{#if page.data.user}
	<form
		method="POST"
		action="/profile/{encodeURIComponent(username)}?/toggleFollow"
		{@attach enhance(() => {
			// optimistic, like the favorites
			following = !following;
			pending = true;

			return async ({ result }) => {
				if (result.type === 'redirect') {
					// the layout of a profile stays when its tabs change, so its data has to be new
					await refreshAll();
				} else {
					following = !following;
					await applyAction(result);
				}
				pending = false;
			};
		})}
	>
		<input type="hidden" name="following" value={following} />
		<button
			class={['btn btn-sm', following ? 'btn-secondary' : 'btn-outline-secondary', className]}
			disabled={pending}
		>
			<i class={following ? 'ion-minus-round' : 'ion-plus-round'} aria-hidden="true"></i>
			&nbsp; {following ? 'Unfollow' : 'Follow'}
			{username}
		</button>
	</form>
{:else}
	<a href="/login" class={['btn btn-sm btn-outline-secondary', className]}>
		<i class="ion-plus-round" aria-hidden="true"></i>
		&nbsp; Follow {username}
	</a>
{/if}
