<script lang="ts">
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { mode, toggleMode } from 'mode-watcher';
</script>

<button
	type="button"
	class="toggle"
	aria-label="Dark mode"
	aria-pressed={mode.current === 'dark'}
	onclick={toggleMode}
>
	{#if mode.current === 'dark'}
		<Sun size={20} />
	{:else}
		<Moon size={20} />
	{/if}
</button>

<style>
	.toggle {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: var(--radius);
		background: none;
		color: var(--ink-soft);
	}

	.toggle:hover {
		background: var(--sunken);
		color: var(--ink);
	}
</style>
