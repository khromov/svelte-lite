<script lang="ts">
	import { page } from '$app/state';
	import { isCurrent, settingsNav } from '#lib/components/app/navigation.js';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const section = $derived(settingsNav.find((item) => isCurrent(page.url.pathname, item.href)));
</script>

<svelte:head><title>{section?.title ?? 'Settings'} · Cadence</title></svelte:head>

<PageHeader title="Settings" description="Your profile, and how the workspace behaves for everybody" />

<div class="grid items-start gap-6 lg:grid-cols-[11rem_minmax(0,42rem)] lg:gap-10">
	<nav aria-label="Sections of the settings" class="-mx-1 flex gap-1 overflow-x-auto px-1 lg:flex-col">
		{#each settingsNav as item (item.href)}
			{const current = $derived(item === section)}
			<a
				href={item.href}
				aria-current={current ? 'page' : undefined}
				class={cn(
					'text-muted-foreground hover:text-foreground focus-visible:ring-ring shrink-0 rounded-md px-3 py-1.5 text-sm outline-none focus-visible:ring-2',
					current && 'bg-muted text-foreground font-medium'
				)}
			>
				{item.title}
			</a>
		{/each}
	</nav>
	<div class="grid gap-6">{@render children()}</div>
</div>
