<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { ModeWatcher } from 'mode-watcher';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="description" content="Customers, revenue and onboarding of Cadence, the shift planner for teams that are never all in one place." />
</svelte:head>

<ModeWatcher />
<Toaster position="bottom-right" closeButton />

{@render children()}
