<script lang="ts">
	import CartDrawer from '#lib/components/cart/CartDrawer.svelte';
	import Footer from '#lib/components/layout/Footer.svelte';
	import Header from '#lib/components/layout/Header.svelte';
	import { money } from '#lib/format.ts';
	import { FREE_SHIPPING_FROM } from '#lib/pricing.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<a href="#content" class="sr-only z-50 rounded bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
<p class="bg-pine px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
	Free delivery from {money(FREE_SHIPPING_FROM)}. Order before 18 December for Christmas.
</p>
<Header categories={data.categories} />
<main id="content" class="min-h-[60vh]">{@render children()}</main>
<Footer categories={data.categories} />
<CartDrawer />
