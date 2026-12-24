<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import Steps from '#lib/components/checkout/Steps.svelte';
	import Summary from '#lib/components/checkout/Summary.svelte';
	import Logo from '#lib/components/layout/Logo.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<header class="border-b border-line">
	<div class="shell flex h-16 items-center justify-between">
		<Logo />
		<a href="/cart" class="text-sm text-muted hover:text-ink hover:underline">Back to the cart</a>
	</div>
</header>

<div class="shell grid gap-8 pt-8 pb-20 lg:grid-cols-[1fr_26rem] lg:gap-16 lg:pt-12">
	<div class="lg:order-last lg:contents"><Summary {...data.order} /></div>
	<main class="lg:-order-1">
		<Steps />
		<div class="mt-9">{@render children()}</div>
		<p class="mt-10 flex items-center gap-2 border-t border-line pt-5 text-xs text-muted">
			<Lock size={13} aria-hidden="true" /> Your details are encrypted. We never see your card number.
		</p>
	</main>
</div>
