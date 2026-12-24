<script lang="ts">
	import { page } from '$app/state';
	import SearchIcon from '@lucide/svelte/icons/search';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Kbd from '#lib/components/ui/kbd/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { Notification } from '#lib/types.js';
	import { isCurrent, mainNav, settingsNav } from './navigation';
	import NotificationsMenu from './notifications-menu.svelte';
	import ThemeToggle from './theme-toggle.svelte';

	let { notifications, onsearch }: { notifications: Notification[]; onsearch: () => void } = $props();

	const crumbs = $derived.by(() => {
		const { pathname } = page.url;
		const setting = settingsNav.find((item) => isCurrent(pathname, item.href));
		if (setting) return [{ title: 'Settings', href: '/settings' }, setting];
		const section = mainNav.find((item) => isCurrent(pathname, item.href));
		if (!section) return [];
		return pathname === section.href || !page.data.title ? [section] : [section, { title: page.data.title, href: pathname }];
	});
</script>

<header class="bg-background/90 sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur md:rounded-t-xl">
	<Sidebar.Trigger class="-ml-1" />
	<Separator orientation="vertical" class="mr-2 h-4! self-center!" />

	<Breadcrumb.Root class="min-w-0">
		<Breadcrumb.List class="flex-nowrap">
			{#each crumbs as crumb, i (crumb.href)}
				{#if i > 0}<Breadcrumb.Separator class="hidden sm:block" />{/if}
				<Breadcrumb.Item class={i < crumbs.length - 1 ? 'hidden sm:block' : 'min-w-0'}>
					{#if i < crumbs.length - 1}
						<Breadcrumb.Link href={crumb.href}>{crumb.title}</Breadcrumb.Link>
					{:else}
						<Breadcrumb.Page class="truncate">{crumb.title}</Breadcrumb.Page>
					{/if}
				</Breadcrumb.Item>
			{/each}
		</Breadcrumb.List>
	</Breadcrumb.Root>

	<div class="ml-auto flex items-center gap-1.5">
		<Button
			variant="outline"
			size="sm"
			class="text-muted-foreground w-8 justify-center font-normal md:w-60 md:justify-start"
			aria-label="Search and commands"
			aria-keyshortcuts="Control+K Meta+K"
			onclick={onsearch}
		>
			<SearchIcon />
			<span class="hidden md:inline">Search…</span>
			<Kbd.Root class="ml-auto hidden md:inline-flex">Ctrl K</Kbd.Root>
		</Button>
		<NotificationsMenu {notifications} />
		<ThemeToggle />
	</div>
</header>
