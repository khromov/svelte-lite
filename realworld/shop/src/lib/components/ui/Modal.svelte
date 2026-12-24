<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { fade, scale } from 'svelte/transition';
	import X from '@lucide/svelte/icons/x';
	import { lockScroll, trapFocus } from '#lib/attachments.ts';
	import IconButton from './IconButton.svelte';

	interface Props {
		open: boolean;
		title: string;
		class?: ClassValue;
		children: Snippet;
	}

	let { open = $bindable(), title, class: className = 'max-w-xl', children }: Props = $props();

	const id = $props.id();
	const close = () => (open = false);
</script>

<svelte:window
	onkeydown={(event) => {
		if (open && event.key === 'Escape') close();
	}}
/>

{#if open}
	<div class="fixed inset-0 z-50 grid place-items-center p-4" {@attach lockScroll}>
		<div class="absolute inset-0 bg-ink/55" onclick={close} aria-hidden="true" transition:fade={{ duration: 180 }}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="{id}-title"
			tabindex="-1"
			class={['relative max-h-[92dvh] w-full overflow-y-auto rounded-lg bg-white shadow-2xl outline-none', className]}
			transition:scale={{ start: 0.96, duration: 180 }}
			{@attach trapFocus}
		>
			<header class="sticky top-0 z-10 flex items-center justify-between bg-white py-3 pr-3 pl-6">
				<h2 id="{id}-title" class="text-lg">{title}</h2>
				<IconButton label="Close" onclick={close}><X size={20} /></IconButton>
			</header>
			<div class="px-6 pb-6">{@render children()}</div>
		</div>
	</div>
{/if}
