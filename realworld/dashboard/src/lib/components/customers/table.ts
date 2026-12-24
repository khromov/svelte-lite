import {
	columnFacetingFeature,
	columnFilteringFeature,
	columnVisibilityFeature,
	createColumnHelper,
	createFacetedRowModel,
	createFacetedUniqueValues,
	createFilteredRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	filterFn_arrHas,
	filterFn_includesString,
	globalFilteringFeature,
	metaHelper,
	rowPaginationFeature,
	rowSelectionFeature,
	rowSortingFeature,
	sortFn_basic,
	sortFn_text,
	tableFeatures,
	type Column,
	type SvelteTable
} from '@tanstack/svelte-table';
import type { Customer } from '#lib/types.js';

/** A customer as the list has it */
export type CustomerRow = Omit<Customer, 'contacts'>;

export const features = tableFeatures({
	rowSortingFeature,
	sortedRowModel: createSortedRowModel(),
	sortFns: { basic: sortFn_basic, text: sortFn_text },
	columnFilteringFeature,
	globalFilteringFeature,
	filteredRowModel: createFilteredRowModel(),
	filterFns: { includesString: filterFn_includesString, arrHas: filterFn_arrHas },
	columnFacetingFeature,
	facetedRowModel: createFacetedRowModel(),
	facetedUniqueValues: createFacetedUniqueValues(),
	rowPaginationFeature,
	paginatedRowModel: createPaginatedRowModel(),
	rowSelectionFeature,
	columnVisibilityFeature,
	columnMeta: metaHelper<{ label: string; align?: 'right' }>()
});

export type CustomersTable = SvelteTable<typeof features, CustomerRow>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the columns have values of different types
export type CustomersColumn = Column<typeof features, CustomerRow, any>;

export const helper = createColumnHelper<typeof features, CustomerRow>();
