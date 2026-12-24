<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { Cart, setCart } from '#lib/cart.svelte.ts';
	import NavigationProgress from '#lib/components/layout/NavigationProgress.svelte';
	import Toaster from '#lib/components/ui/Toaster.svelte';
	import { Wishlist, setWishlist } from '#lib/wishlist.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// from here on the browser is ahead of the server, which reads the cookies they write
	// svelte-ignore state_referenced_locally
	setCart(new Cart(data.cart));
	// svelte-ignore state_referenced_locally
	setWishlist(new Wishlist(data.wishlist));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<NavigationProgress />
{@render children()}
<Toaster />
