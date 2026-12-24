<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import Heart from '@lucide/svelte/icons/heart';
	import { toasts } from '#lib/toasts.svelte.ts';
	import { getWishlist } from '#lib/wishlist.svelte.ts';

	let { slug, name, class: className }: { slug: string; name: string; class?: ClassValue } = $props();

	const wishlist = getWishlist();
	const saved = $derived(wishlist.has(slug));

	function toggle() {
		if (wishlist.toggle(slug)) toasts.show(`${name} is on your wishlist`);
		else toasts.show(`${name} is off your wishlist`, { tone: 'info', action: { label: 'Undo', run: () => wishlist.toggle(slug) } });
	}
</script>

<button
	type="button"
	aria-pressed={saved}
	aria-label="{name} on the wishlist"
	class={['inline-flex items-center justify-center rounded-full transition-colors', className]}
	onclick={toggle}
>
	<Heart size={19} class={['transition-colors', saved ? 'fill-signal text-signal' : 'text-ink']} />
</button>
