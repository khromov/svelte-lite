<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import type { User } from '#lib/types.ts';
	import NavLink from './NavLink.svelte';

	let { user }: { user: User | null } = $props();
</script>

<nav class="navbar navbar-light" aria-label="Main">
	<div class="container">
		<a class="navbar-brand" href="/">conduit</a>
		<ul class="nav navbar-nav pull-xs-right">
			<NavLink href="/">Home</NavLink>
			{#if user}
				<NavLink href="/editor">
					<i class="ion-compose" aria-hidden="true"></i>&nbsp;New Article
				</NavLink>
				<NavLink href="/settings">
					<i class="ion-gear-a" aria-hidden="true"></i>&nbsp;Settings
				</NavLink>
				<NavLink href="/profile/{encodeURIComponent(user.username)}">
					<Avatar {user} class="user-pic" decorative />
					{user.username}
				</NavLink>
			{:else}
				<NavLink href="/login">Sign in</NavLink>
				<NavLink href="/register">Sign up</NavLink>
			{/if}
		</ul>
	</div>
</nav>
