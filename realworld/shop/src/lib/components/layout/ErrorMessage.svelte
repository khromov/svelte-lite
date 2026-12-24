<script lang="ts">
	import { page } from '$app/state';
	import Button from '#lib/components/ui/Button.svelte';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? 'Not found' : 'Something went wrong'} – Tind</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="shell flex flex-col items-center py-24 text-center sm:py-32">
	<p class="text-sm font-semibold text-pine">{page.status}</p>
	<h1 class="mt-3 text-3xl sm:text-5xl">{missing ? 'You have left the marked trail' : 'Something went wrong'}</h1>
	<p class="mt-5 max-w-md text-muted">
		{#if missing}
			{page.error?.message}. It may be sold out for good, or the link has a typo in it.
		{:else}
			That is on us. Try again in a moment, or write to help@tind.example.
		{/if}
	</p>
	<div class="mt-9 flex flex-wrap justify-center gap-3">
		<Button href="/shop">See all products</Button>
		<Button href="/" variant="secondary">Back to the start</Button>
	</div>
</section>
