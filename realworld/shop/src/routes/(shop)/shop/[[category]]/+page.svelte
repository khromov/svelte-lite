<script lang="ts">
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import ActiveFilters from '#lib/components/catalogue/ActiveFilters.svelte';
	import Filters from '#lib/components/catalogue/Filters.svelte';
	import ProductCard from '#lib/components/product/ProductCard.svelte';
	import Breadcrumbs from '#lib/components/ui/Breadcrumbs.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Drawer from '#lib/components/ui/Drawer.svelte';
	import Pagination from '#lib/components/ui/Pagination.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import { toSearch, type FilterValues } from '#lib/filters.ts';
	import { plural } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let filtering = $state(false);

	const title = $derived(data.category?.name ?? 'All products');
	const description = $derived(data.category?.description ?? 'Everything we make at the moment, in one place.');
	const active = $derived(data.filters.colours.length + data.filters.sizes.length + (data.filters.min !== null || data.filters.max !== null ? 1 : 0));
	const loading = $derived(navigating.to?.route.id === page.route.id);

	const apply = (filters: FilterValues) => goto(`${page.url.pathname}${toSearch(filters)}`, { reset: false, replace: true });
</script>

<Seo {title} {description} />

<div class="shell pt-6">
	<Breadcrumbs trail={[{ href: '/', label: 'Home' }, ...(data.category ? [{ href: '/shop', label: 'All products' }] : []), { label: title }]} />

	<header class="mt-6 max-w-2xl">
		<h1 class="text-3xl sm:text-4xl">{title}</h1>
		<p class="mt-3 text-muted">{description}</p>
	</header>

	<div class="mt-10 grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-12">
		<aside aria-label="Filters" class="max-lg:hidden">
			<Filters facets={data.facets} filters={data.filters} onchange={apply} />
		</aside>

		<div>
			<div class="mb-6 flex items-center justify-between gap-4 text-sm">
				<p class="whitespace-nowrap text-muted" aria-live="polite">{plural(data.total, 'product')}</p>
				<div class="flex items-center gap-3">
					<Button variant="secondary" size="sm" class="border-line lg:hidden" onclick={() => (filtering = true)}>
						<SlidersHorizontal size={15} aria-hidden="true" /> Filters{active ? ` (${active})` : ''}
					</Button>
					<label class="flex items-center gap-2">
						<span class="text-muted max-sm:sr-only">Sort by</span>
						<select
							class="rounded-md border border-line bg-white py-1.5 pr-2 pl-3 font-medium"
							bind:value={() => data.filters.sort, (sort) => apply({ ...data.filters, sort })}
						>
							{#each data.sorts as { value, label } (value)}<option {value}>{label}</option>{/each}
						</select>
					</label>
				</div>
			</div>

			<ActiveFilters facets={data.facets} filters={data.filters} onchange={apply} />

			{#if data.products.length}
				<ul class={['grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:gap-x-6 md:grid-cols-3', loading && 'opacity-50']}>
					{#each data.products as product, i (product.slug)}
						<li class="flex *:grow"><ProductCard {product} eager={i < 3} sizes="(min-width: 1024px) 24vw, (min-width: 768px) 33vw, 50vw" /></li>
					{/each}
				</ul>
				<div class="mt-14"><Pagination current={data.page} pages={data.pages} /></div>
			{:else}
				<div class="rounded-lg bg-mist px-6 py-20 text-center">
					<p class="text-lg font-semibold">Nothing fits all of these filters</p>
					<p class="mt-2 text-sm text-muted">Take one away, or start over.</p>
					<Button class="mt-6" onclick={() => apply({ colours: [], sizes: [], min: null, max: null, sort: data.filters.sort })}>Clear filters</Button>
				</div>
			{/if}
		</div>
	</div>
</div>

<Drawer bind:open={filtering} title="Filters" side="left">
	<div class="py-6"><Filters facets={data.facets} filters={data.filters} onchange={apply} /></div>
	{#snippet footer()}
		<Button class="w-full" onclick={() => (filtering = false)}>Show {plural(data.total, 'product')}</Button>
	{/snippet}
</Drawer>
