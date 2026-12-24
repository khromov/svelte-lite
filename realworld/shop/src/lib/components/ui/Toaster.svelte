<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fade, fly } from 'svelte/transition';
	import { toasts } from '#lib/toasts.svelte.ts';
	import ToastCard from './ToastCard.svelte';
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center gap-2 p-4 sm:items-start sm:p-6" role="status" aria-live="polite">
	{#each toasts.items as toast (toast.id)}
		<div class="pointer-events-auto w-full max-w-sm" animate:flip={{ duration: 200 }} in:fly={{ y: 24, duration: 220 }} out:fade={{ duration: 150 }}>
			<ToastCard {toast} onclose={() => toasts.dismiss(toast.id)} />
		</div>
	{/each}
</div>
