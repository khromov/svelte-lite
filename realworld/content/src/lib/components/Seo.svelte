<script lang="ts">
	import { page } from '$app/state';
	import { absolute, site } from '#lib/site.ts';

	interface Props {
		title?: string;
		description?: string;
		type?: 'website' | 'article';
		/** Path of the image for social media, 1200 × 630 */
		image?: string;
		published?: string;
		/** Structured data, see https://schema.org */
		schema?: Record<string, unknown>;
	}

	let {
		title,
		description = site.description,
		type = 'website',
		image = '/og.png',
		published,
		schema
	}: Props = $props();

	const full_title = $derived(title ? `${title} · ${site.name}` : `${site.name}: ${site.tagline}`);
	const url = $derived(absolute(page.url.pathname));
	// escaped, so that nothing in a text can end the script element
	const json = $derived(
		schema && JSON.stringify({ '@context': 'https://schema.org', ...schema }).replace(/</g, '\\u003c')
	);
	const ld = $derived(json && `<script type="application/ld+json">${json}<` + '/script>');
</script>

<svelte:head>
	<title>{full_title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:title" content={title ?? full_title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content={type} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={absolute(image)} />
	<meta name="twitter:card" content="summary_large_image" />
	{#if published}
		<meta property="article:published_time" content={published} />
	{/if}
	{#if ld}
		{@html ld}
	{/if}
</svelte:head>
