<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import Menu from '@lucide/svelte/icons/menu';
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { getCart } from '#lib/cart.svelte.ts';
	import Drawer from '#lib/components/ui/Drawer.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { plural } from '#lib/format.ts';
	import type { Category } from '#lib/types.ts';
	import { getWishlist } from '#lib/wishlist.svelte.ts';
	import Logo from './Logo.svelte';
	import SearchBox from './SearchBox.svelte';

	let { categories }: { categories: Array<Pick<Category, 'slug' | 'name'>> } = $props();

	const cart = getCart();
	const wishlist = getWishlist();

	let menu = $state(false);

	const links = $derived([
		{ href: '/shop', label: 'Shop all' },
		...categories.map(({ slug, name }) => ({ href: `/shop/${slug}`, label: name }))
	]);

	afterNavigate(() => {
		menu = false;
	});
</script>

{#snippet badge(count: number)}
	{#if count > 0}
		{#key count}
			<span
				class="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1 text-[11px] font-bold text-white tabular-nums starting:scale-50 transition-transform"
				>{count}</span
			>
		{/key}
	{/if}
{/snippet}

<header class="sticky top-0 z-30 border-b border-line bg-white">
	<div class="shell flex h-16 items-center gap-2 lg:gap-8">
		<IconButton label="Menu" class="-ml-2 lg:hidden" aria-expanded={menu} onclick={() => (menu = true)}><Menu size={22} /></IconButton>
		<Logo />

		<nav aria-label="Categories" class="hidden h-full lg:block">
			<ul class="flex h-full gap-6">
				{#each links as { href, label } (href)}
					<li class="h-full">
						<a
							{href}
							aria-current={page.url.pathname === href ? 'page' : undefined}
							class="flex h-full items-center border-b-2 border-transparent pt-0.5 text-sm font-medium transition-colors hover:border-line aria-[current=page]:border-pine"
							>{label}</a
						>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="ml-auto flex items-center gap-1">
			<SearchBox class="hidden w-64 md:block xl:w-72" />
			<a
				href="/wishlist"
				class="relative inline-flex size-10 items-center justify-center rounded-md transition-colors hover:bg-mist"
				aria-label="Wishlist, {plural(wishlist.size, 'product')}"
			>
				<Heart size={21} />
				{@render badge(wishlist.size)}
			</a>
			<IconButton
				label="Cart, {plural(cart.totals.count, 'item')}"
				class="relative"
				aria-haspopup="dialog"
				aria-expanded={cart.open}
				onclick={() => (cart.open = true)}
			>
				<ShoppingBag size={21} />
				{@render badge(cart.totals.count)}
			</IconButton>
		</div>
	</div>
	<div class="shell pb-3 md:hidden"><SearchBox /></div>
</header>

<Drawer bind:open={menu} title="Menu" side="left">
	<nav aria-label="Menu">
		<ul class="divide-y divide-line">
			{#each links as { href, label } (href)}
				<li><a {href} class="block py-4 text-lg font-semibold">{label}</a></li>
			{/each}
		</ul>
		<ul class="mt-6 space-y-4 text-muted">
			<li><a href="/wishlist">Wishlist</a></li>
			<li><a href="/help/shipping">Shipping and returns</a></li>
			<li><a href="/help/repairs">Repairs</a></li>
			<li><a href="/about">About Tind</a></li>
		</ul>
	</nav>
</Drawer>
