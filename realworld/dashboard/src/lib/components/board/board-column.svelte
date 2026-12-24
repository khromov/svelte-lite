<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { TRIGGERS, dndzone, type DndEvent } from 'svelte-dnd-action';
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { BoardColumn, Member, Task } from '#lib/types.js';
	import TaskCard from './task-card.svelte';

	let {
		column,
		members,
		dragDisabled,
		onarrange,
		oncreate
	}: {
		column: BoardColumn;
		members: Member[];
		dragDisabled: boolean;
		/** `settled` is true when the card has been let go, in the column that it ended up in */
		onarrange: (tasks: Task[], settled: boolean) => void;
		oncreate: () => void;
	} = $props();

	const flipDurationMs = $derived(prefersReducedMotion.current ? 0 : 160);

	function onfinalize({ detail }: CustomEvent<DndEvent<Task>>) {
		onarrange(detail.items, detail.info.trigger !== TRIGGERS.DROPPED_INTO_ANOTHER);
	}
</script>

<section class="bg-muted/60 flex w-72 shrink-0 flex-col rounded-xl p-2 md:w-auto md:min-w-56 md:flex-1" aria-labelledby="column-{column.id}">
	<header class="flex h-8 items-center gap-2 pr-0.5 pl-2">
		<h2 id="column-{column.id}" class="text-sm font-medium">{column.title}</h2>
		<span class="text-muted-foreground text-xs tabular-nums">{column.tasks.length}</span>
		<Button variant="ghost" size="icon-xs" class="ml-auto" aria-label="New task in {column.title}" onclick={oncreate}><PlusIcon /></Button>
	</header>
	<ul
		class="mt-1 flex min-h-32 flex-1 flex-col gap-2 rounded-lg outline-none"
		aria-label={column.title}
		use:dndzone={{
			items: column.tasks,
			flipDurationMs,
			dragDisabled,
			dropTargetStyle: {},
			dropTargetClasses: ['ring-2', 'ring-ring/60', 'ring-inset']
		}}
		onconsider={({ detail }: CustomEvent<DndEvent<Task>>) => onarrange(detail.items, false)}
		{onfinalize}
	>
		{#each column.tasks as task (task.id)}
			<li animate:flip={{ duration: flipDurationMs }} class="focus-visible:ring-ring rounded-lg outline-none focus-visible:ring-2" aria-label="{task.title}, {task.customerName}">
				<TaskCard {task} column={column.id} assignee={members.find((member) => member.id === task.assigneeId)} />
			</li>
		{/each}
	</ul>
</section>
