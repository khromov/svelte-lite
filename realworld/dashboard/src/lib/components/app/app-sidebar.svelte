<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { Member } from '#lib/types.js';
	import Logo from './logo.svelte';
	import MemberAvatar from './member-avatar.svelte';
	import { isCurrent, mainNav, settingsNav } from './navigation';

	let { member, openTasks }: { member: Member; openTasks: number } = $props();

	const sidebar = Sidebar.useSidebar();
	const pathname = $derived(page.url.pathname);

	let signOutForm = $state<HTMLFormElement>();

	// on a phone the sidebar is a sheet over the page, which has to go when a link is followed
	afterNavigate(() => sidebar.setOpenMobile(false));
</script>

<Sidebar.Root collapsible="icon" variant="inset">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg">
					{#snippet child({ props })}
						<a href="/overview" {...props}>
							<Logo class="size-8!" />
							<span class="grid text-left leading-tight">
								<span class="font-semibold">Cadence</span>
								<span class="text-muted-foreground text-xs">Admin</span>
							</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<nav aria-label="Main">
					<Sidebar.Menu>
						{#each mainNav as item (item.href)}
							{const current = $derived(isCurrent(pathname, item.href))}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={current} tooltipContent={item.title}>
									{#snippet child({ props })}
										<a href={item.href} aria-current={current ? 'page' : undefined} {...props}>
											<item.icon />
											<span>{item.title}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
								{#if item.href === '/board'}
									<Sidebar.MenuBadge aria-label="{openTasks} open tasks">{openTasks}</Sidebar.MenuBadge>
								{/if}
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</nav>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Sidebar.MenuButton size="lg" aria-label="Account of {member.name}" {...props}>
								<MemberAvatar {member} class="size-8" />
								<span class="grid flex-1 text-left leading-tight">
									<span class="truncate text-sm font-medium">{member.name}</span>
									<span class="text-muted-foreground truncate text-xs">{member.email}</span>
								</span>
								<ChevronsUpDownIcon class="text-muted-foreground ml-auto" />
							</Sidebar.MenuButton>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content class="min-w-56" side={sidebar.isMobile ? 'bottom' : 'right'} align="end">
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading class="font-normal">
								<span class="text-foreground block text-sm font-medium">{member.name}</span>
								<span class="text-muted-foreground block text-xs">{member.title}</span>
							</DropdownMenu.GroupHeading>
						</DropdownMenu.Group>
						<DropdownMenu.Separator />
						<DropdownMenu.Group>
							{#each settingsNav.slice(0, 2) as item (item.href)}
								<DropdownMenu.Item>
									{#snippet child({ props })}
										<a href={item.href} {...props}><item.icon />{item.title}</a>
									{/snippet}
								</DropdownMenu.Item>
							{/each}
						</DropdownMenu.Group>
						<DropdownMenu.Separator />
						<DropdownMenu.Item onSelect={() => signOutForm?.requestSubmit()}><LogOutIcon />Sign out</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<form bind:this={signOutForm} method="POST" action="/logout" hidden></form>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
