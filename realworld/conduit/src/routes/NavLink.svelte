<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	let { href, children }: { href: string; children: Snippet } = $props();

	const active = $derived(page.url.pathname === href);
</script>

<li class="nav-item">
	<a class={['nav-link', { active }]} {href} aria-current={active ? 'page' : undefined}>
		{@render children()}
	</a>
</li>
