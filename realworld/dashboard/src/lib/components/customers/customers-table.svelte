<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ChevronsLeftIcon from '@lucide/svelte/icons/chevrons-left';
	import ChevronsRightIcon from '@lucide/svelte/icons/chevrons-right';
	import Columns3Icon from '@lucide/svelte/icons/columns-3';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import UserRoundPenIcon from '@lucide/svelte/icons/user-round-pen';
	import XIcon from '@lucide/svelte/icons/x';
	import { FlexRender, createTable, renderComponent, renderSnippet, type RowSelectionState } from '@tanstack/svelte-table';
	import { toast } from 'svelte-sonner';
	import HealthMeter from '#lib/components/app/health-meter.svelte';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatCurrency, formatNumber, formatRelative } from '#lib/format.js';
	import { PLANS, STATUSES, keysOf } from '#lib/labels.js';
	import { postAction } from '#lib/post-action.js';
	import type { Member } from '#lib/types.js';
	import ColumnHeader from './column-header.svelte';
	import DeleteDialog from './delete-dialog.svelte';
	import FacetedFilter from './faceted-filter.svelte';
	import RowActions from './row-actions.svelte';
	import { features, helper, type CustomerRow } from './table';

	let { customers, members }: { customers: CustomerRow[]; members: Member[] } = $props();

	const memberOf = (id: string) => members.find((member) => member.id === id);

	let selection = $state<RowSelectionState>({});
	let deleting = $state.raw<CustomerRow[]>([]);

	const columns = helper.columns([
		helper.display({
			id: 'select',
			enableHiding: false,
			header: () => renderSnippet(selectAll),
			cell: ({ row }) => renderSnippet(selectRow, row.original)
		}),
		helper.accessor('name', {
			sortFn: 'text',
			enableHiding: false,
			meta: { label: 'Customer' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ row }) => renderSnippet(nameCell, row.original)
		}),
		helper.accessor('status', {
			sortFn: 'text',
			filterFn: 'arrHas',
			meta: { label: 'Status' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ getValue }) => renderComponent(StatusBadge, { status: getValue() })
		}),
		helper.accessor('plan', {
			filterFn: 'arrHas',
			sortFn: (a, b) => PLANS[a.original.plan].perSeat - PLANS[b.original.plan].perSeat,
			meta: { label: 'Plan' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ getValue }) => PLANS[getValue()].label
		}),
		helper.accessor('mrr', {
			sortFn: 'basic',
			meta: { label: 'MRR', align: 'right' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ getValue }) => formatCurrency(getValue())
		}),
		helper.accessor('seats', {
			sortFn: 'basic',
			meta: { label: 'Seats', align: 'right' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ row }) => `${formatNumber(row.original.seatsUsed)} / ${formatNumber(row.original.seats)}`
		}),
		helper.accessor('health', {
			sortFn: 'basic',
			meta: { label: 'Health' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ getValue }) => renderComponent(HealthMeter, { value: getValue() })
		}),
		helper.accessor((row) => memberOf(row.ownerId)?.name ?? '', {
			id: 'owner',
			sortFn: 'text',
			filterFn: 'arrHas',
			meta: { label: 'Owner' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ row }) => renderSnippet(ownerCell, row.original)
		}),
		helper.accessor('renewsAt', {
			sortFn: 'text',
			meta: { label: 'Renews' },
			header: ({ column }) => renderComponent(ColumnHeader, { column }),
			cell: ({ getValue }) => formatRelative(getValue())
		}),
		helper.display({
			id: 'actions',
			enableHiding: false,
			cell: ({ row }) => renderComponent(RowActions, { customer: row.original, ondelete: (rows) => (deleting = rows) })
		})
	]);

	const table = createTable({
		features,
		columns,
		get data() {
			return customers;
		},
		getRowId: (row) => row.id,
		globalFilterFn: 'includesString',
		getColumnCanGlobalFilter: (column) => column.id === 'name' || column.id === 'owner',
		initialState: {
			pagination: { pageIndex: 0, pageSize: 10 },
			sorting: [{ id: 'mrr', desc: true }],
			columnVisibility: { owner: true, renewsAt: false }
		},
		state: {
			get rowSelection() {
				return selection;
			}
		},
		onRowSelectionChange: (next) => {
			selection = typeof next === 'function' ? next(selection) : next;
		}
	});

	const pagination = $derived(table.atoms.pagination.get());
	const query = $derived((table.atoms.globalFilter.get() as string | undefined) ?? '');
	const filtered = $derived(query !== '' || table.atoms.columnFilters.get().length > 0);
	const rows = $derived(table.getRowModel().rows);
	const total = $derived(table.getFilteredRowModel().rows.length);
	const selected = $derived(table.getSelectedRowModel().rows.map((row) => row.original));

	const statusOptions = keysOf(STATUSES).map((value) => ({ value, label: STATUSES[value] }));
	const planOptions = keysOf(PLANS).map((value) => ({ value, label: PLANS[value].label }));

	function reset() {
		table.setGlobalFilter('');
		table.resetColumnFilters();
	}

	async function assign(member: Member) {
		const count = selected.length;
		const result = await postAction('/customers?/assign', { ids: selected.map((customer) => customer.id), ownerId: member.id });
		if (result.type !== 'success') return toast.error('The owner could not be changed');
		table.resetRowSelection(true);
		toast.success(`${member.name} now owns ${count === 1 ? '1 customer' : `${count} customers`}`);
	}
</script>

{#snippet selectAll()}
	<Checkbox
		aria-label="Select all on this page"
		checked={table.getIsAllPageRowsSelected()}
		indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
		onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
	/>
{/snippet}

{#snippet selectRow(customer: CustomerRow)}
	<Checkbox
		aria-label="Select {customer.name}"
		checked={!!selection[customer.id]}
		onCheckedChange={(value) => table.getRow(customer.id).toggleSelected(!!value)}
	/>
{/snippet}

{#snippet nameCell(customer: CustomerRow)}
	<a href="/customers/{customer.id}" class="group block">
		<span class="block font-medium underline-offset-4 group-hover:underline">{customer.name}</span>
		<span class="text-muted-foreground block text-xs">{customer.domain}</span>
	</a>
{/snippet}

{#snippet ownerCell(customer: CustomerRow)}
	{const owner = $derived(memberOf(customer.ownerId))}
	{#if owner}
		<span class="flex items-center gap-2"><MemberAvatar member={owner} />{owner.name.split(' ')[0]}</span>
	{:else}
		<span class="text-muted-foreground">Nobody</span>
	{/if}
{/snippet}

<div class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center gap-2">
		<InputGroup.Root class="h-8 w-full sm:w-64">
			<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
			<InputGroup.Input
				type="search"
				placeholder="Filter by name or owner"
				aria-label="Filter customers"
				value={query}
				oninput={(event) => table.setGlobalFilter(event.currentTarget.value)}
			/>
		</InputGroup.Root>
		<FacetedFilter column={table.getColumn('status')!} title="Status" options={statusOptions} />
		<FacetedFilter column={table.getColumn('plan')!} title="Plan" options={planOptions} />
		{#if filtered}<Button variant="ghost" size="sm" onclick={reset}>Reset<XIcon /></Button>{/if}

		<DropdownMenu.Root>
			<DropdownMenu.Trigger class={buttonVariants({ variant: 'outline', size: 'sm', class: 'ml-auto' })}>
				<Columns3Icon />
				Columns
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-40">
				{#each table.getAllLeafColumns().filter((column) => column.getCanHide()) as column (column.id)}
					<DropdownMenu.CheckboxItem
						closeOnSelect={false}
						bind:checked={() => column.getIsVisible(), (visible) => column.toggleVisibility(!!visible)}
					>
						{column.columnDef.meta?.label}
					</DropdownMenu.CheckboxItem>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>

	{#if selected.length}
		<div class="bg-muted flex flex-wrap items-center gap-2 rounded-md py-1.5 pr-1.5 pl-3 text-sm" role="toolbar" aria-label="With the selected customers">
			<span class="mr-auto font-medium">{selected.length} selected</span>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger class={buttonVariants({ variant: 'outline', size: 'sm' })}><UserRoundPenIcon />Change owner</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end">
					{#each members as member (member.id)}
						<DropdownMenu.Item onSelect={() => assign(member)}><MemberAvatar {member} />{member.name}</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
			<Button variant="outline" size="sm" href="/customers/export?{new URLSearchParams(selected.map(({ id }) => ['id', id]))}" download="customers.csv">
				<DownloadIcon />Export
			</Button>
			<Button variant="destructive" size="sm" onclick={() => (deleting = selected)}><Trash2Icon />Delete</Button>
			<Button variant="ghost" size="icon-sm" aria-label="Clear the selection" onclick={() => table.resetRowSelection(true)}><XIcon /></Button>
		</div>
	{/if}

	<div class="overflow-hidden rounded-lg border">
		<Table.Root>
			<Table.Header class="bg-muted/50">
				{#each table.getHeaderGroups() as group (group.id)}
					<Table.Row>
						{#each group.headers as header (header.id)}
							{const sorted = $derived(header.column.getIsSorted())}
							<Table.Head
								class={['first:pl-3', header.column.columnDef.meta?.align === 'right' && 'text-right']}
								aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
							>
								{#if !header.isPlaceholder}<FlexRender {header} />{/if}
							</Table.Head>
						{/each}
					</Table.Row>
				{/each}
			</Table.Header>
			<Table.Body>
				{#each rows as row (row.id)}
					<Table.Row data-state={row.getIsSelected() ? 'selected' : undefined}>
						{#each row.getVisibleCells() as cell (cell.id)}
							<Table.Cell class={['first:pl-3', cell.column.columnDef.meta?.align === 'right' && 'text-right tabular-nums']}>
								<FlexRender {cell} />
							</Table.Cell>
						{/each}
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={table.getVisibleLeafColumns().length} class="text-muted-foreground h-32 text-center">
							No customer matches these filters.
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
		<p class="text-muted-foreground" aria-live="polite">
			{total === 0 ? 'No customers' : `${pagination.pageIndex * pagination.pageSize + 1}–${Math.min(total, (pagination.pageIndex + 1) * pagination.pageSize)} of ${formatNumber(total)} customers`}
		</p>
		<div class="flex items-center gap-4">
			<div class="flex items-center gap-2">
				<span id="page-size-label">Rows</span>
				<Select.Root type="single" bind:value={() => String(pagination.pageSize), (size) => table.setPageSize(Number(size))}>
					<Select.Trigger size="sm" aria-labelledby="page-size-label">{pagination.pageSize}</Select.Trigger>
					<Select.Content>
						{#each ['10', '25', '50'] as size (size)}<Select.Item value={size} label={size}>{size}</Select.Item>{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<nav class="flex items-center gap-1" aria-label="Pages">
				<Button variant="outline" size="icon-sm" class="hidden sm:inline-flex" aria-label="First page" disabled={!table.getCanPreviousPage()} onclick={() => table.setPageIndex(0)}><ChevronsLeftIcon /></Button>
				<Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onclick={() => table.previousPage()}><ChevronLeftIcon /></Button>
				<span class="px-2 tabular-nums">Page {pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
				<Button variant="outline" size="icon-sm" aria-label="Next page" disabled={!table.getCanNextPage()} onclick={() => table.nextPage()}><ChevronRightIcon /></Button>
				<Button variant="outline" size="icon-sm" class="hidden sm:inline-flex" aria-label="Last page" disabled={!table.getCanNextPage()} onclick={() => table.setPageIndex(table.getPageCount() - 1)}><ChevronsRightIcon /></Button>
			</nav>
		</div>
	</div>
</div>

<DeleteDialog bind:customers={deleting} ondeleted={() => table.resetRowSelection(true)} />
