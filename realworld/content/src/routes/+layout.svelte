<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import '#lib/styles/app.css';
	import '@fontsource-variable/overpass-mono/wght.css';
	import '@fontsource-variable/overpass/wght.css';
	import overpass from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?url';
	import { resolve } from '$app/paths';
	import { ModeWatcher } from 'mode-watcher';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preload" href={overpass} as="font" type="font/woff2" crossorigin="anonymous" />
	<link
		rel="alternate"
		type="application/rss+xml"
		title="The Wayside blog"
		href={resolve('/blog/rss.xml')}
	/>
</svelte:head>

<ModeWatcher themeColors={{ light: '#f3f6f4', dark: '#101614' }} />

<a class="skip" href="#content">Skip to the content</a>

<Header />
<main id="content" tabindex="-1">{@render children()}</main>
<Footer />

<style>
	.skip {
		position: fixed;
		z-index: 20;
		top: 0.5rem;
		left: 0.5rem;
		padding: 0.625rem 1rem 0.5rem;
		border-radius: var(--radius);
		background: var(--amber);
		color: var(--on-amber);
		font-weight: 700;
		translate: 0 -200%;
	}

	.skip:focus {
		translate: none;
	}

	main:focus {
		outline: none;
	}
</style>
