<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';

	let { text, label = 'Copy code' }: { text: string; label?: string } = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout>;

	async function copy() {
		await navigator.clipboard.writeText(text);
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<button type="button" class={{ copied }} aria-label={copied ? 'Copied' : label} onclick={copy}>
	{#if copied}<Check size={16} />{:else}<Copy size={16} />{/if}
</button>

<style>
	button {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--ink-soft);
	}

	button:hover {
		color: var(--ink);
		border-color: currentColor;
	}

	.copied {
		color: var(--ok);
	}
</style>
