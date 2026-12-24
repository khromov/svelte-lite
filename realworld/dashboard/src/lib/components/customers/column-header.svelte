<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { cn } from '#lib/utils.js';
	import type { CustomersColumn } from './table';

	let { column }: { column: CustomersColumn } = $props();

	const sorted = $derived(column.getIsSorted());
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), column.columnDef.meta?.align === 'right' ? '-mr-2.5' : '-ml-2.5')}
	>
		{column.columnDef.meta?.label}
		{#if sorted === 'desc'}<ArrowDownIcon />{:else if sorted === 'asc'}<ArrowUpIcon />{:else}<ChevronsUpDownIcon class="text-muted-foreground" />{/if}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start">
		<DropdownMenu.Item onSelect={() => column.toggleSorting(false)}><ArrowUpIcon />Ascending</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => column.toggleSorting(true)}><ArrowDownIcon />Descending</DropdownMenu.Item>
		{#if column.getCanHide()}
			<DropdownMenu.Separator />
			<DropdownMenu.Item onSelect={() => column.toggleVisibility(false)}><EyeOffIcon />Hide column</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
