<script lang="ts">
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import MessageSquareIcon from '@lucide/svelte/icons/message-square';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { TODAY } from '#lib/dates.js';
	import { formatDay } from '#lib/format.js';
	import type { ColumnId, Member, Task } from '#lib/types.js';
	import PriorityIcon from './priority-icon.svelte';

	let { task, column, assignee }: { task: Task; column: ColumnId; assignee?: Member } = $props();

	const done = $derived(task.checklist.filter((item) => item.done).length);
	const late = $derived(column !== 'done' && task.due < TODAY);
</script>

<article class="bg-card ring-foreground/10 hover:ring-foreground/25 grid grid-cols-1 gap-2.5 rounded-lg p-3 text-sm shadow-xs ring-1 transition-shadow">
	<div class="flex items-center justify-between text-xs">
		<span class="text-muted-foreground tabular-nums">{task.id}</span>
		<Badge variant="secondary">{task.label}</Badge>
	</div>
	<div>
		<h3 class="leading-snug font-medium">
			<a href="/board?task={task.id}" draggable="false" data-sveltekit-reset="false" class="underline-offset-4 outline-none hover:underline focus-visible:underline">{task.title}</a>
		</h3>
		<p class="text-muted-foreground mt-0.5 text-xs">{task.customerName}</p>
	</div>
	<div class="text-muted-foreground flex items-center gap-2 text-xs">
		<PriorityIcon priority={task.priority} compact />
		<span class={['inline-flex items-center gap-1 whitespace-nowrap', late && 'text-destructive font-medium']}>
			<CalendarIcon class="size-3.5" />{formatDay(task.due)}{#if late}<span class="sr-only">, overdue</span>{/if}
		</span>
		{#if task.checklist.length}<span class="inline-flex items-center gap-1"><ListChecksIcon class="size-3.5" />{done}/{task.checklist.length}</span>{/if}
		{#if task.comments}<span class="inline-flex items-center gap-1"><MessageSquareIcon class="size-3.5" />{task.comments}</span>{/if}
		{#if assignee}<span class="ml-auto" title={assignee.name}><MemberAvatar member={assignee} /></span>{/if}
	</div>
</article>
