<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { applyAction, enhance } from '$app/forms';
	import { page } from '$app/state';

	interface Props {
		slug: string;
		favorited: boolean;
		favoritesCount: number;
		class?: ClassValue;
		/** For a button that only shows the number */
		label?: string;
		children: Snippet;
	}

	let {
		slug,
		favorited = $bindable(),
		favoritesCount = $bindable(),
		class: className,
		label,
		children
	}: Props = $props();

	let pending = $state(false);

	function toggle() {
		favorited = !favorited;
		favoritesCount += favorited ? 1 : -1;
	}
</script>

{#if page.data.user}
	<form
		method="POST"
		action="/article/{slug}?/toggleFavorite"
		{@attach enhance(() => {
			// optimistic: the heart fills in before the server has answered
			toggle();
			pending = true;

			return async ({ result }) => {
				pending = false;
				// the action redirects to the page that the form is on, where all is up to date
				if (result.type === 'redirect') return;
				toggle();
				await applyAction(result);
			};
		})}
	>
		<input type="hidden" name="favorited" value={favorited} />
		<button
			class={['btn btn-sm', favorited ? 'btn-primary' : 'btn-outline-primary', className]}
			disabled={pending}
			aria-label={label && `${favorited ? 'Unfavorite' : 'Favorite'} ${label} (${favoritesCount})`}
		>
			<i class="ion-heart" aria-hidden="true"></i>
			{@render children()}
		</button>
	</form>
{:else}
	<a
		href="/login"
		class={['btn btn-sm btn-outline-primary', className]}
		aria-label={label && `Sign in to favorite ${label} (${favoritesCount})`}
	>
		<i class="ion-heart" aria-hidden="true"></i>
		{@render children()}
	</a>
{/if}
