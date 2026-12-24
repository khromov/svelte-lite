<script lang="ts">
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import X from '@lucide/svelte/icons/x';
	import { lockScroll, trapFocus } from '#lib/attachments.ts';
	import IconButton from './IconButton.svelte';

	interface Props {
		open: boolean;
		title: string;
		side?: 'left' | 'right';
		children: Snippet;
		footer?: Snippet;
	}

	let { open = $bindable(), title, side = 'right', children, footer }: Props = $props();

	const id = $props.id();
	const duration = $derived(prefersReducedMotion.current ? 0 : 280);
	const close = () => (open = false);
</script>

<svelte:window
	onkeydown={(event) => {
		if (open && event.key === 'Escape') close();
	}}
/>

{#if open}
	<div class="fixed inset-0 z-40" {@attach lockScroll}>
		<div class="absolute inset-0 bg-ink/45" onclick={close} aria-hidden="true" transition:fade={{ duration }}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="{id}-title"
			tabindex="-1"
			class={['absolute inset-y-0 flex w-full max-w-md flex-col bg-white shadow-2xl outline-none', side === 'right' ? 'right-0' : 'left-0']}
			transition:fly={{ x: side === 'right' ? '100%' : '-100%', opacity: 1, duration, easing: cubicOut }}
			{@attach trapFocus}
		>
			<header class="flex items-center justify-between border-b border-line py-3 pr-3 pl-6">
				<h2 id="{id}-title" class="text-lg">{title}</h2>
				<IconButton label="Close" onclick={close}><X size={20} /></IconButton>
			</header>
			<div class="grow overflow-y-auto overscroll-contain px-6">{@render children()}</div>
			{#if footer}
				<footer class="border-t border-line px-6 py-5">{@render footer()}</footer>
			{/if}
		</div>
	</div>
{/if}
