<script lang="ts">
	import CirclePlusIcon from '@lucide/svelte/icons/circle-plus';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils.js';
	import type { CustomersColumn } from './table';

	let { column, title, options }: { column: CustomersColumn; title: string; options: Array<{ value: string; label: string }> } = $props();

	const counts = $derived(column.getFacetedUniqueValues());
	const selected = $derived((column.getFilterValue() as string[] | undefined) ?? []);

	function toggle(value: string) {
		const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
		column.setFilterValue(next.length ? next : undefined);
	}
</script>

<Popover.Root>
	<Popover.Trigger class={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'border-dashed')}>
		<CirclePlusIcon />
		{title}
		{#if selected.length > 2}
			<Badge variant="secondary">{selected.length} selected</Badge>
		{:else}
			{#each options.filter((option) => selected.includes(option.value)) as option (option.value)}
				<Badge variant="secondary">{option.label}</Badge>
			{/each}
		{/if}
	</Popover.Trigger>
	<Popover.Content class="w-52 p-0" align="start">
		<Command.Root>
			<Command.Input placeholder={title} />
			<Command.List>
				<Command.Empty>No match.</Command.Empty>
				<Command.Group>
					{#each options as option (option.value)}
						<Command.Item value={option.label} onSelect={() => toggle(option.value)}>
							<Checkbox checked={selected.includes(option.value)} tabindex={-1} aria-hidden="true" class="pointer-events-none" />
							{option.label}
							<span class="text-muted-foreground ml-auto text-xs tabular-nums">{counts.get(option.value) ?? 0}</span>
						</Command.Item>
					{/each}
				</Command.Group>
				{#if selected.length}
					<Command.Separator />
					<Command.Group>
						<Command.Item class="justify-center" onSelect={() => column.setFilterValue(undefined)}>Clear filter</Command.Item>
					</Command.Group>
				{/if}
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
