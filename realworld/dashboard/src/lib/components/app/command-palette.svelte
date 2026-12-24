<script lang="ts">
	import { goto } from '$app/navigation';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SunMoonIcon from '@lucide/svelte/icons/sun-moon';
	import { toggleMode } from 'mode-watcher';
	import * as Command from '#lib/components/ui/command/index.js';
	import type { SearchResults } from '#lib/types.js';
	import { mainNav, settingsNav } from './navigation';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	let query = $state('');
	let results = $state.raw<SearchResults>({ customers: [], tasks: [] });

	$effect(() => {
		const q = query.trim();
		if (q.length < 2) {
			results = { customers: [], tasks: [] };
			return;
		}

		const controller = new AbortController();
		const timer = setTimeout(async () => {
			try {
				const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
				if (response.ok) results = await response.json();
			} catch (error) {
				if (!controller.signal.aborted) throw error;
			}
		}, 120);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	function run(action: () => unknown) {
		open = false;
		query = '';
		action();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			open = !open;
		}
	}
</script>

<svelte:document {onkeydown} />

<Command.Dialog bind:open title="Search and commands" description="Go to a page, find a customer or run a command">
	<Command.Input placeholder="Search customers, tasks and commands…" bind:value={query} />
	<Command.List>
		<Command.Empty>Nothing found for “{query}”.</Command.Empty>
		{#if results.customers.length}
			<Command.Group heading="Customers">
				{#each results.customers as customer (customer.id)}
					<Command.Item value="customer {customer.name} {customer.domain}" onSelect={() => run(() => goto(`/customers/${customer.id}`))}>
						<Building2Icon />
						{customer.name}
						<span class="text-muted-foreground text-xs">{customer.domain}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}
		{#if results.tasks.length}
			<Command.Group heading="Onboarding tasks">
				{#each results.tasks as task (task.id)}
					<Command.Item value="task {task.id} {task.title} {task.customerName}" onSelect={() => run(() => goto(`/board?task=${task.id}`))}>
						<ListChecksIcon />
						{task.title}
						<span class="text-muted-foreground text-xs">{task.customerName}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}
		<Command.Group heading="Go to">
			{#each [...mainNav.slice(0, 3), ...settingsNav] as item (item.href)}
				<Command.Item value="go to {item.title}" onSelect={() => run(() => goto(item.href))}>
					<item.icon />
					{item.title}
				</Command.Item>
			{/each}
		</Command.Group>
		<Command.Separator />
		<Command.Group heading="Commands">
			<Command.Item value="new customer create add" onSelect={() => run(() => goto('/customers?new'))}><PlusIcon />New customer</Command.Item>
			<Command.Item value="toggle theme dark light mode" onSelect={() => run(toggleMode)}><SunMoonIcon />Switch between light and dark</Command.Item>
		</Command.Group>
	</Command.List>
</Command.Dialog>
