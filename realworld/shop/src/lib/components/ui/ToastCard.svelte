<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Info from '@lucide/svelte/icons/info';
	import X from '@lucide/svelte/icons/x';
	import type { Toast } from '#lib/toasts.svelte.ts';

	let { toast, onclose }: { toast: Toast; onclose: () => void } = $props();

	const icons = { success: CircleCheck, info: Info, error: CircleAlert };
	const Icon = $derived(icons[toast.tone]);

	// it stays for as long as the pointer or the focus is on it
	let held = $state(false);

	$effect(() => {
		if (held) return;
		const timer = setTimeout(onclose, toast.duration);
		return () => clearTimeout(timer);
	});
</script>

<div
	class="flex items-center gap-3 rounded-lg bg-ink py-3 pr-2 pl-4 text-sm text-white shadow-xl"
	role="group"
	onpointerenter={() => (held = true)}
	onpointerleave={() => (held = false)}
	onfocusin={() => (held = true)}
	onfocusout={() => (held = false)}
>
	<Icon size={18} class={['shrink-0', toast.tone === 'error' ? 'text-[#f2a187]' : 'text-[#8fcab4]']} aria-hidden="true" />
	<p class="grow">{toast.message}</p>
	{#if toast.action}
		{const action = $derived(toast.action)}
		<button
			type="button"
			class="rounded px-2 py-1 font-semibold underline underline-offset-4 hover:bg-white/10"
			onclick={() => {
				action.run();
				onclose();
			}}
		>
			{action.label}
		</button>
	{/if}
	<button type="button" class="rounded p-1.5 hover:bg-white/10" aria-label="Dismiss" onclick={onclose}><X size={16} /></button>
</div>
