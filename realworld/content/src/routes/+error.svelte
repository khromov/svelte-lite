<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? 'Page not found' : 'Something went wrong'} · Wayside</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="wrap">
	<p class="code"><span>{page.status}</span></p>
	<h1>{missing ? 'This road ends here' : 'Something broke on our side'}</h1>
	<p class="lede">
		{#if missing}
			There is no page at <code>{page.url.pathname}</code>. It may have moved when we rearranged the
			docs.
		{:else}
			{page.error?.message}. We have been told, and trying again in a minute may help.
		{/if}
	</p>
	<div class="actions">
		<Button href={resolve('/')}>Go to the start</Button>
		<Button href={resolve('docs')} variant="quiet">Open the docs</Button>
	</div>
</section>

<style>
	section {
		padding-block: clamp(4rem, 12vw, 9rem);
	}

	/* a warning sign is a square on its corner */
	.code {
		display: grid;
		place-items: center;
		width: 6.5rem;
		height: 6.5rem;
		margin: 1.5rem 0 3.5rem 1.5rem;
		border: 4px solid var(--on-amber);
		border-radius: 10px;
		outline: 6px solid var(--amber);
		background: var(--amber);
		color: var(--on-amber);
		font-size: 2rem;
		font-weight: 800;
		rotate: 45deg;
	}

	.code span {
		rotate: -45deg;
	}

	.lede {
		margin-block: 1.25rem 2rem;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
	}
</style>
