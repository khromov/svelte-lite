<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		title: string;
		description: string;
		image?: string;
		type?: 'website' | 'product';
		/** Structured data for search engines */
		jsonLd?: Record<string, unknown>;
	}

	let { title, description, image = '/images/hero-960.webp', type = 'website', jsonLd }: Props = $props();

	const json = $derived(jsonLd && JSON.stringify({ '@context': 'https://schema.org', ...jsonLd }).replaceAll('<', '\\u003c'));
</script>

<svelte:head>
	<title>{title} – Tind</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={page.url.origin + page.url.pathname} />
	<meta property="og:site_name" content="Tind" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content={type} />
	<meta property="og:url" content={page.url.origin + page.url.pathname} />
	<meta property="og:image" content={page.url.origin + image} />
	<meta name="twitter:card" content="summary_large_image" />
	{#if json}
		{@html `<script type="application/ld+json">${json}</script>`}
	{/if}
</svelte:head>
