<script lang="ts">
	import '@twinkleplop/theme-github';
	import type { Snippet } from 'svelte';
	import CopyButton from './CopyButton.svelte';

	// what mdsvex passes to the replacement of a <pre>. The children are the highlighted <pre>
	interface Props {
		code: string;
		title?: string;
		children: Snippet;
	}

	let { code, title, children }: Props = $props();
</script>

<figure class="code">
	{#if title}
		<figcaption>{title}</figcaption>
	{/if}
	<div class="body">
		{@render children()}
		<div class="copy"><CopyButton text={code} /></div>
	</div>
</figure>

<style>
	.code {
		overflow: hidden;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		background: var(--surface);
	}

	figcaption {
		padding: 0.5rem 1.25rem 0.375rem;
		border-bottom: 1px solid var(--rule);
		background: var(--sunken);
		font-family: var(--mono);
		font-size: 0.8125rem;
	}

	/* the tab has the title already */
	:global(.tab-panel) figcaption {
		display: none;
	}

	:global(.tab-panel) .code {
		border-top: 0;
		border-start-start-radius: 0;
		border-start-end-radius: 0;
	}

	.body {
		position: relative;
	}

	.copy {
		position: absolute;
		top: 0.625rem;
		right: 0.625rem;
	}

	@media (hover: hover) {
		.copy {
			opacity: 0;
			transition: opacity 0.15s;
		}

		.body:hover .copy,
		.copy:focus-within {
			opacity: 1;
		}
	}
</style>
