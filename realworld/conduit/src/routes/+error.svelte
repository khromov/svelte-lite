<script lang="ts">
	import { page } from '$app/state';

	const title = $derived(page.status === 404 ? 'Not found!' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} — Conduit</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="container page text-xs-center">
	<h1>{title}</h1>
	<p>{page.error?.message}</p>
	<p><a href="/">Back to the articles</a></p>
</div>

<style>
	h1 {
		margin-top: 4rem;
	}
</style>
