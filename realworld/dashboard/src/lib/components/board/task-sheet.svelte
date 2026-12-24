<script lang="ts">
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { formatDate } from '#lib/format.js';
	import { COLUMNS, keysOf } from '#lib/labels.js';
	import type { ColumnId, Member, Task } from '#lib/types.js';
	import PriorityIcon from './priority-icon.svelte';

	let {
		task,
		column,
		members,
		onclose,
		onmove,
		oncheck
	}: {
		task: Task | undefined;
		column: ColumnId | undefined;
		members: Member[];
		onclose: () => void;
		onmove: (to: ColumnId) => void;
		oncheck: (item: number) => void;
	} = $props();

	const uid = $props.id();
	// the sheet slides out after it is closed, with the task still in it
	let shown = $state.raw<Task>();
	$effect.pre(() => {
		if (task) shown = task;
	});

	const assignee = $derived(members.find((member) => member.id === shown?.assigneeId));
	const done = $derived(shown?.checklist.filter((item) => item.done).length ?? 0);
</script>

<Sheet.Root bind:open={() => !!task, (open) => !open && onclose()}>
	<Sheet.Content>
		{#if shown}
			<Sheet.Header>
				<p class="text-muted-foreground text-xs tabular-nums">{shown.id} · {shown.label}</p>
				<Sheet.Title class="pr-8 text-lg leading-snug">{shown.title}</Sheet.Title>
				<Sheet.Description>{shown.description}</Sheet.Description>
			</Sheet.Header>
			<div class="grid gap-6 overflow-y-auto px-4 pb-6">
				<dl class="[&_dt]:text-muted-foreground grid grid-cols-[6rem_1fr] items-center gap-y-3 text-sm">
					<dt><span id="{uid}-column">Column</span></dt>
					<dd>
						<Select.Root type="single" bind:value={() => column ?? '', (to) => onmove(to as ColumnId)}>
							<Select.Trigger size="sm" aria-labelledby="{uid}-column">{column && COLUMNS[column]}</Select.Trigger>
							<Select.Content>
								{#each keysOf(COLUMNS) as id (id)}<Select.Item value={id} label={COLUMNS[id]}>{COLUMNS[id]}</Select.Item>{/each}
							</Select.Content>
						</Select.Root>
					</dd>
					<dt>Customer</dt>
					<dd><a href="/customers/{shown.customerId}" class="underline underline-offset-4">{shown.customerName}</a></dd>
					<dt>Assignee</dt>
					<dd>{#if assignee}<span class="flex items-center gap-2"><MemberAvatar member={assignee} />{assignee.name}</span>{/if}</dd>
					<dt>Priority</dt>
					<dd><PriorityIcon priority={shown.priority} /></dd>
					<dt>Due</dt>
					<dd>{formatDate(shown.due)}</dd>
				</dl>

				{#if shown.checklist.length}
					<section class="grid gap-3">
						<div class="flex items-baseline justify-between text-sm">
							<h3 class="font-medium">Checklist</h3>
							<span class="text-muted-foreground tabular-nums">{done} of {shown.checklist.length}</span>
						</div>
						<Progress value={(done / shown.checklist.length) * 100} class="h-1.5" aria-label="Checklist" />
						<ul class="grid gap-2.5">
							{#each shown.checklist as item, i (item.text)}
								<li class="flex items-center gap-2.5">
									<Checkbox id="{uid}-{i}" checked={item.done} onCheckedChange={() => oncheck(i)} />
									<Label for="{uid}-{i}" class={['font-normal', item.done && 'text-muted-foreground line-through']}>{item.text}</Label>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
