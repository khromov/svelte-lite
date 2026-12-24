<script lang="ts">
	import { page } from '$app/state';
	import Avatar from '#lib/components/Avatar.svelte';
	import FollowButton from '#lib/components/FollowButton.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const profile = $derived(data.profile);
	const own = $derived(profile.username === data.user?.username);
	const href = $derived(`/profile/${encodeURIComponent(profile.username)}`);
	const favorites = $derived(page.route.id === '/profile/[username]/favorites');

	let following = $derived(profile.following);
</script>

<svelte:head>
	<title>{favorites ? `Favorites of ${profile.username}` : profile.username} — Conduit</title>
	<meta name="description" content={profile.bio ?? `Articles by ${profile.username} on Conduit.`} />
</svelte:head>

<div class="profile-page">
	<div class="user-info">
		<div class="container">
			<div class="row">
				<div class="col-xs-12 col-md-10 offset-md-1">
					<Avatar user={profile} class="user-img" />
					<h4>{profile.username}</h4>
					{#if profile.bio}
						<p>{profile.bio}</p>
					{/if}
					{#if own}
						<a href="/settings" class="btn btn-sm btn-outline-secondary action-btn">
							<i class="ion-gear-a" aria-hidden="true"></i>
							&nbsp; Edit Profile Settings
						</a>
					{:else}
						<FollowButton username={profile.username} class="action-btn" bind:following />
					{/if}
				</div>
			</div>
		</div>
	</div>

	<div class="container">
		<div class="row">
			<div class="col-xs-12 col-md-10 offset-md-1">
				<div class="articles-toggle">
					<ul class="nav nav-pills outline-active">
						<li class="nav-item">
							<a class={['nav-link', { active: !favorites }]} {href}>
								{own ? 'My Articles' : 'Articles'}
							</a>
						</li>
						<li class="nav-item">
							<a class={['nav-link', { active: favorites }]} href="{href}/favorites">
								Favorited Articles
							</a>
						</li>
					</ul>
				</div>

				{@render children()}
			</div>
		</div>
	</div>
</div>
