<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';

	type Props = {
		variant?: 'primary' | 'secondary' | 'light' | 'outline' | 'ghost';
		size?: 'sm' | 'md' | 'lg';
		loading?: boolean;
		class?: ClassValue;
		children: Snippet;
	} & (({ href: string } & Omit<HTMLAnchorAttributes, 'class' | 'href'>) | ({ href?: undefined } & Omit<HTMLButtonAttributes, 'class'>));

	let { variant = 'primary', size = 'md', loading = false, class: className, children, ...rest }: Props = $props();

	const variants = {
		primary: 'bg-ink text-white hover:bg-pine',
		secondary: 'border border-ink/80 text-ink hover:bg-ink hover:text-white',
		light: 'bg-white text-ink hover:bg-mist',
		outline: 'border border-white/70 text-white hover:bg-white/15',
		ghost: 'text-ink hover:bg-mist'
	};

	const sizes = {
		sm: 'px-3 py-1.5 text-sm',
		md: 'px-5 py-2.5 text-sm',
		lg: 'px-7 py-3.5 text-base'
	};

	const classes: ClassValue = $derived([
		'inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors',
		'disabled:cursor-not-allowed disabled:opacity-50',
		variants[variant],
		sizes[size],
		className
	]);
</script>

{#if rest.href !== undefined}
	<a {...rest} class={classes}>{@render children()}</a>
{:else}
	<button type="button" {...rest} class={classes} disabled={rest.disabled || loading} aria-busy={loading || undefined}>
		{#if loading}<LoaderCircle size={18} class="animate-spin" aria-hidden="true" />{/if}
		{@render children()}
	</button>
{/if}
