<script lang="ts">
	import AppHeader from '#lib/components/app/app-header.svelte';
	import AppSidebar from '#lib/components/app/app-sidebar.svelte';
	import CommandPalette from '#lib/components/app/command-palette.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	let paletteOpen = $state(false);
	// svelte-ignore state_referenced_locally
	let sidebarOpen = $state(data.sidebarOpen);
</script>

<Sidebar.Provider bind:open={sidebarOpen}>
	<a
		href="#main"
		class="bg-background focus-visible:ring-ring sr-only z-50 rounded-md px-3 py-2 text-sm focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus-visible:ring-2"
	>
		Skip to content
	</a>
	<AppSidebar member={data.member} openTasks={data.openTasks} />
	<Sidebar.Inset class="min-w-0">
		<AppHeader notifications={data.notifications} onsearch={() => (paletteOpen = true)} />
		<div id="main" tabindex="-1" class="flex flex-1 flex-col gap-6 p-4 outline-none md:p-6">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

<CommandPalette bind:open={paletteOpen} />
