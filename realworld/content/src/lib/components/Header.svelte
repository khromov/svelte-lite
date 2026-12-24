<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import { slide } from 'svelte/transition';
	import Button from './Button.svelte';
	import Logo from './Logo.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	const links = [
		{ href: resolve('pricing'), label: 'Pricing' },
		{ href: resolve('docs'), label: 'Docs' },
		{ href: resolve('blog'), label: 'Blog' },
		{ href: resolve('about'), label: 'About' }
	];

	let open = $state(false);
	let toggle: HTMLButtonElement;

	const is_current = (label: string) =>
		page.url.pathname.startsWith(`/${label.toLowerCase()}`) ? 'page' : undefined;

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !open) return;
		open = false;
		toggle.focus();
	}

	afterNavigate(() => {
		open = false;
	});
</script>

<svelte:window {onkeydown} />

<header>
	<div class="wrap bar">
		<a class="home" href={resolve('/')} aria-label="Wayside, home"><Logo /></a>

		<nav class="desktop" aria-label="Main">
			{#each links as { href, label } (label)}
				<a {href} aria-current={is_current(label)}>{label}</a>
			{/each}
		</nav>

		<div class="actions">
			<ThemeToggle />
			<div class="cta">
				<Button href={resolve('contact')} variant="quiet" size="small">Talk to us</Button>
				<Button href={resolve('docs/quickstart')} size="small">Get started</Button>
			</div>
			<button
				bind:this={toggle}
				type="button"
				class="menu-toggle"
				aria-expanded={open}
				aria-controls="mobile-menu"
				onclick={() => (open = !open)}
			>
				{#if open}<X />{:else}<Menu />{/if}
				<span class="visually-hidden">Menu</span>
			</button>
		</div>
	</div>

	{#if open}
		<nav id="mobile-menu" class="mobile" aria-label="Mobile" transition:slide={{ duration: 200 }}>
			<div class="wrap">
				{#each links as { href, label } (label)}
					<a {href} aria-current={is_current(label)}>{label}</a>
				{/each}
				<a href={resolve('contact')}>Talk to us</a>
				<Button href={resolve('docs/quickstart')}>Get started</Button>
			</div>
		</nav>
	{/if}
</header>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 10;
		border-bottom: 1px solid var(--rule);
		background: var(--paper);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 2.5rem;
		height: var(--header);
	}

	.home {
		display: flex;
		color: inherit;
		text-decoration: none;
	}

	.desktop {
		display: flex;
		gap: 0.25rem;
	}

	.desktop a {
		padding: 0.5rem 0.75rem 0.375rem;
		border-radius: var(--radius);
		color: var(--ink-soft);
		font-weight: 600;
		text-decoration: none;
	}

	.desktop a:hover {
		color: var(--ink);
		background: var(--sunken);
	}

	.desktop a[aria-current] {
		color: var(--ink);
		box-shadow: inset 0 -3px var(--amber);
		border-radius: 0;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-inline-start: auto;
	}

	.cta {
		display: flex;
		gap: 0.625rem;
	}

	.menu-toggle {
		display: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
	}

	.mobile {
		position: absolute;
		inset-inline: 0;
		top: 100%;
		border-block: 1px solid var(--rule);
		background: var(--paper);
	}

	.mobile .wrap {
		display: grid;
		padding-block: 0.75rem 1.5rem;
	}

	.mobile a:not(:global(.button)) {
		padding-block: 0.875rem;
		border-bottom: 1px solid var(--rule);
		color: var(--ink);
		font-size: 1.25rem;
		font-weight: 700;
		text-decoration: none;
	}

	.mobile a[aria-current] {
		color: var(--link);
	}

	.mobile :global(.button) {
		margin-top: 1.25rem;
	}

	@media (max-width: 54rem) {
		.desktop,
		.cta {
			display: none;
		}

		.menu-toggle {
			display: grid;
		}
	}

	@media (min-width: 54.01rem) {
		.mobile {
			display: none;
		}
	}
</style>
