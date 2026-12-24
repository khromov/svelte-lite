<script lang="ts">
	import { goto, invalidate, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { toast } from 'svelte-sonner';
	import { deserialize } from '$app/forms';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import BoardColumn from '#lib/components/board/board-column.svelte';
	import NewTaskDialog from '#lib/components/board/new-task-dialog.svelte';
	import TaskSheet from '#lib/components/board/task-sheet.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { COLUMNS } from '#lib/labels.js';
	import type { ColumnId, Task } from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// written to while a card is dragged, and taken from the server again when that has new data
	let columns = $derived(data.columns);
	let creatingIn = $state<ColumnId | null>(null);
	let query = $state('');
	let people = $state<string[]>([]);

	const filtered = $derived(query.trim() !== '' || people.length > 0);
	const visible = $derived.by(() => {
		if (!filtered) return columns;
		const text = query.trim().toLowerCase();
		return columns.map((column) => ({
			...column,
			tasks: column.tasks.filter(
				(task) =>
					(people.length === 0 || people.includes(task.assigneeId)) &&
					`${task.id} ${task.title} ${task.customerName}`.toLowerCase().includes(text)
			)
		}));
	});
	const assignees = $derived(data.members.filter((member) => columns.some((column) => column.tasks.some((task) => task.assigneeId === member.id))));

	const openId = $derived(page.url.searchParams.get('task'));
	const openColumn = $derived(columns.find((column) => column.tasks.some((task) => task.id === openId)));
	const openTask = $derived(openColumn?.tasks.find((task) => task.id === openId));

	async function save(id: ColumnId, tasks: Task[]) {
		const body = new FormData();
		body.append('column', id);
		for (const task of tasks) body.append('ids', task.id);
		const response = await fetch('/board?/arrange', { method: 'POST', body });
		if (deserialize(await response.text()).type === 'success') return true;
		toast.error('The card could not be moved');
		await invalidateAll();
		return false;
	}

	function arrange(id: ColumnId, tasks: Task[], settled: boolean) {
		columns = columns.map((column) => (column.id === id ? { ...column, tasks } : column));
		if (settled) save(id, tasks);
	}

	async function move(task: Task, to: ColumnId) {
		const target = columns.find((column) => column.id === to);
		if (!target || target === openColumn) return;
		const tasks = [task, ...target.tasks];
		columns = columns.map((column) => ({
			...column,
			tasks: column.id === to ? tasks : column.tasks.filter((other) => other.id !== task.id)
		}));
		if (await save(to, tasks)) toast.success(`Moved to ${COLUMNS[to]}`);
	}

	async function check(task: Task, item: number) {
		const body = new FormData();
		body.append('task', task.id);
		body.append('item', String(item));
		await fetch('/board?/check', { method: 'POST', body });
		await Promise.all([invalidate('app:shell'), invalidateAll()]);
	}
</script>

<svelte:head><title>Onboarding · Cadence</title></svelte:head>

<PageHeader title="Onboarding" description="What is left before a customer goes live. Drag a card, or focus it and use Space and the arrow keys.">
	<Button onclick={() => (creatingIn = 'backlog')}><PlusIcon />New task</Button>
</PageHeader>

<div class="flex flex-wrap items-center gap-3">
	<InputGroup.Root class="h-8 w-full sm:w-64">
		<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
		<InputGroup.Input type="search" placeholder="Filter tasks" aria-label="Filter tasks" bind:value={query} />
	</InputGroup.Root>
	<ToggleGroup.Root type="multiple" size="sm" bind:value={people} aria-label="Assigned to">
		{#each assignees as member (member.id)}
			<ToggleGroup.Item value={member.id} aria-label={member.name} title={member.name} class="px-1.5"><MemberAvatar {member} /></ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>
	{#if filtered}
		<Button variant="ghost" size="sm" onclick={() => ((query = ''), (people = []))}>Reset</Button>
		<span class="text-muted-foreground text-xs">Cards cannot be moved while the board is filtered.</span>
	{/if}
</div>

<div class="-mx-4 flex flex-1 items-stretch gap-3 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6">
	{#each visible as column (column.id)}
		<BoardColumn
			{column}
			members={data.members}
			dragDisabled={filtered}
			onarrange={(tasks, settled) => arrange(column.id, tasks, settled)}
			oncreate={() => (creatingIn = column.id)}
		/>
	{/each}
</div>

<TaskSheet
	task={openTask}
	column={openColumn?.id}
	members={data.members}
	onclose={() => goto('/board', { reset: false })}
	onmove={(to) => openTask && move(openTask, to)}
	oncheck={(item) => openTask && check(openTask, item)}
/>
<NewTaskDialog bind:column={creatingIn} data={data.form} members={data.members} customers={data.customers} />
