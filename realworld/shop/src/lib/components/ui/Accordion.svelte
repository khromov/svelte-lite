<script lang="ts">
	import type { Snippet } from 'svelte';
	import { slide } from 'svelte/transition';
	import Plus from '@lucide/svelte/icons/plus';

	interface Props {
		title: string;
		open?: boolean;
		children: Snippet;
	}

	let { title, open = false, children }: Props = $props();

	const id = $props.id();
	// svelte-ignore state_referenced_locally
	let expanded = $state(open);
</script>

<div class="border-b border-line">
	<h3 class="text-base font-semibold tracking-normal">
		<button
			type="button"
			class="flex w-full items-center justify-between py-4 text-left"
			aria-expanded={expanded}
			aria-controls="{id}-panel"
			onclick={() => (expanded = !expanded)}
		>
			{title}
			<Plus size={18} class={['shrink-0 text-muted transition-transform duration-200', expanded && 'rotate-45']} aria-hidden="true" />
		</button>
	</h3>
	{#if expanded}
		<div id="{id}-panel" transition:slide={{ duration: 200 }}>
			<div class="pb-5 text-sm leading-relaxed text-muted">{@render children()}</div>
		</div>
	{/if}
</div>
