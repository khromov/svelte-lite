<script lang="ts">
	import { afterNavigate, invalidate } from '$app/navigation';
	import BellIcon from '@lucide/svelte/icons/bell';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import CreditCardIcon from '@lucide/svelte/icons/credit-card';
	import SquareKanbanIcon from '@lucide/svelte/icons/square-kanban';
	import { toast } from 'svelte-sonner';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { formatRelative } from '#lib/format.js';
	import type { Notification } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let { notifications }: { notifications: Notification[] } = $props();

	let open = $state(false);
	const unread = $derived(notifications.filter((notification) => !notification.read).length);
	const icons = { billing: CreditCardIcon, customer: Building2Icon, board: SquareKanbanIcon };

	/** The one whose link was followed. It is marked once the page is there: the navigation would undo it */
	let followed: string | null = null;

	afterNavigate(() => {
		if (followed) markRead([followed]);
		followed = null;
	});

	async function markRead(ids?: string[]) {
		const response = await fetch('/api/notifications', {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ ids })
		});
		if (!response.ok) return toast.error('The notifications could not be updated');
		await invalidate('app:shell');
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		class={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'relative')}
		aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
	>
		<BellIcon />
		{#if unread}
			<span class="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full text-[10px] leading-none font-semibold">
				{unread}
			</span>
		{/if}
	</Popover.Trigger>
	<Popover.Content align="end" class="w-90 gap-0 p-0">
		<div class="flex h-12 items-center justify-between border-b pr-2 pl-4">
			<h2 class="text-sm font-semibold">Notifications</h2>
			{#if unread}<Button variant="ghost" size="sm" onclick={() => markRead()}>Mark all as read</Button>{/if}
		</div>
		<ul class="max-h-96 overflow-y-auto p-1">
			{#each notifications as notification (notification.id)}
				{const Icon = $derived(icons[notification.kind])}
				<li>
					<a
						href={notification.href}
						class="hover:bg-muted focus-visible:bg-muted flex gap-3 rounded-sm px-3 py-2.5 outline-none"
						onclick={() => {
							open = false;
							if (!notification.read) followed = notification.id;
						}}
					>
						<span class="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-md"><Icon class="size-4" /></span>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-2">
								<span class={['truncate text-sm', !notification.read && 'font-medium']}>{notification.title}</span>
								<span class="text-muted-foreground shrink-0 text-xs">{formatRelative(notification.date)}</span>
							</span>
							<span class="text-muted-foreground block text-xs leading-relaxed">{notification.body}</span>
						</span>
						{#if !notification.read}
							<span class="bg-primary mt-1.5 size-2 shrink-0 rounded-full"><span class="sr-only">Unread</span></span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	</Popover.Content>
</Popover.Root>
