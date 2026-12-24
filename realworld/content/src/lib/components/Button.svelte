<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	type Props = {
		variant?: 'solid' | 'amber' | 'quiet';
		size?: 'normal' | 'small';
		children: Snippet;
	} & (({ href: string } & HTMLAnchorAttributes) | ({ href?: undefined } & HTMLButtonAttributes));

	let { variant = 'solid', size = 'normal', children, ...rest }: Props = $props();
</script>

{#if rest.href !== undefined}
	<a {...rest} class={['button', variant, size, rest.class]}>{@render children()}</a>
{:else}
	<button {...rest} class={['button', variant, size, rest.class]}>{@render children()}</button>
{/if}

<style>
	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.8125rem 1.375rem 0.6875rem;
		border: 2px solid transparent;
		border-radius: var(--radius);
		font-weight: 700;
		line-height: 1.25;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}

	.small {
		padding: 0.5rem 0.875rem 0.375rem;
		font-size: 0.9375rem;
	}

	.solid {
		background: var(--sign);
		color: var(--on-sign);
	}

	.solid:hover {
		background: var(--sign-deep);
	}

	.amber {
		background: var(--amber);
		color: var(--on-amber);
	}

	.amber:hover {
		background: color-mix(in srgb, var(--amber) 85%, white);
	}

	.quiet {
		border-color: currentColor;
		background: transparent;
		color: inherit;
	}

	.quiet:hover {
		background: color-mix(in srgb, currentColor 10%, transparent);
	}

	.button:disabled {
		cursor: progress;
		opacity: 0.65;
	}
</style>
