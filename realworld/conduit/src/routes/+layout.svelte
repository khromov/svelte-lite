<script lang="ts">
	import '@fontsource/source-sans-pro/300.css';
	import '@fontsource/source-sans-pro/400.css';
	import '@fontsource/source-sans-pro/600.css';
	import '@fontsource/source-sans-pro/700.css';
	import '@fontsource/lora/400.css';
	import '@fontsource/lora/700.css';
	import 'ionicons/css/ionicons.min.css';
	import '#lib/styles/conduit-theme.css';
	import '#lib/styles/app.css';
	import { navigating } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import Footer from './Footer.svelte';
	import Nav from './Nav.svelte';
	import PreloadingIndicator from './PreloadingIndicator.svelte';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta property="og:site_name" content="Conduit" />
</svelte:head>

{#if navigating.to}
	<PreloadingIndicator />
{/if}

<Nav user={data.user} />

<main>
	{@render children()}
</main>

<Footer />
