<script lang="ts">
	import { getAbortSignal } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { outside } from '#lib/attachments.ts';
	import { money } from '#lib/format.ts';
	import { productImage } from '#lib/images.ts';
	import type { Suggestions } from '#lib/types.ts';

	let { class: className }: { class?: ClassValue } = $props();

	const id = $props.id();

	let query = $state(page.route.id === '/(shop)/search' ? (page.url.searchParams.get('q') ?? '') : '');
	let suggestions = $state.raw<Suggestions | null>(null);
	let open = $state(false);
	let active = $state(-1);
	let input: HTMLInputElement;

	const wanted = $derived(query.trim());

	/** Everything that the arrow keys go through */
	const options = $derived([
		...(suggestions?.categories.map(({ slug }) => `/shop/${slug}`) ?? []),
		...(suggestions?.products.map(({ slug }) => `/product/${slug}`) ?? [])
	]);
	const expanded = $derived(open && wanted.length > 1 && suggestions !== null);

	$effect(() => {
		if (wanted.length < 2) {
			suggestions = null;
			return;
		}

		const url = `/api/search?q=${encodeURIComponent(wanted)}`;
		const signal = getAbortSignal();

		// wait until the typing pauses
		const timer = setTimeout(async () => {
			try {
				const response = await fetch(url, { signal });
				if (!response.ok) return;
				suggestions = await response.json();
				active = -1;
			} catch (error) {
				if (!signal.aborted) throw error;
			}
		}, 120);

		return () => clearTimeout(timer);
	});

	afterNavigate(({ to }) => {
		open = false;
		if (to?.route.id !== '/(shop)/search') query = '';
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
		} else if (expanded && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
			event.preventDefault();
			const count = options.length + 1;
			active = ((active + 1 + (event.key === 'ArrowDown' ? 1 : -1) + count) % count) - 1;
		} else if (expanded && event.key === 'Enter' && active >= 0) {
			event.preventDefault();
			goto(options[active]);
		}
	}

	/** The text in three parts, the middle one being what was searched for */
	function split(text: string) {
		const at = text.toLowerCase().indexOf(wanted.toLowerCase());
		return at < 0 ? [text, '', ''] : [text.slice(0, at), text.slice(at, at + wanted.length), text.slice(at + wanted.length)];
	}
</script>

{#snippet highlighted(text: string)}
	{const [before, match, after] = $derived(split(text))}
	{before}<mark class="bg-transparent font-bold text-pine">{match}</mark>{after}
{/snippet}

<svelte:window
	onkeydown={(event) => {
		const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
		if (event.key === '/' && !typing && input.offsetParent) {
			event.preventDefault();
			input.focus();
		}
	}}
/>

<form action="/search" role="search" class={['relative', className]} {@attach outside(() => (open = false))}>
	<Search size={17} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
	<input
		bind:this={input}
		bind:value={query}
		{onkeydown}
		onfocus={() => (open = true)}
		oninput={() => (open = true)}
		type="text"
		name="q"
		placeholder="Search products"
		autocomplete="off"
		aria-label="Search products"
		role="combobox"
		aria-expanded={expanded}
		aria-controls="{id}-list"
		aria-autocomplete="list"
		aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
		class="h-10 w-full rounded-md border border-transparent bg-mist pr-9 pl-9 text-base transition-colors placeholder:text-muted hover:border-line focus:border-pine focus:bg-white focus:outline-none sm:text-sm"
	/>
	{#if query}
		<button
			type="button"
			class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
			aria-label="Clear search"
			onclick={() => {
				query = '';
				input.focus();
			}}
		>
			<X size={16} />
		</button>
	{/if}

	{#if expanded && suggestions}
		<div
			id="{id}-list"
			role="listbox"
			aria-label="Suggestions"
			class="absolute inset-x-0 top-full z-40 mt-2 rounded-lg border border-line bg-white p-2 shadow-xl md:right-0 md:left-auto md:w-96"
		>
			{#each suggestions.categories as { slug, name }, i (slug)}
				<a
					href="/shop/{slug}"
					id="{id}-{i}"
					role="option"
					aria-selected={active === i}
					class="block rounded-md px-3 py-2 text-sm hover:bg-mist aria-selected:bg-mist"
				>
					{@render highlighted(name)} <span class="text-muted">in categories</span>
				</a>
			{/each}
			{#each suggestions.products as product, i (product.slug)}
				{const index = $derived(suggestions.categories.length + i)}
				<a
					href="/product/{product.slug}"
					id="{id}-{index}"
					role="option"
					aria-selected={active === index}
					class="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-mist aria-selected:bg-mist"
				>
					<img src={productImage(product.slug, product.colours[0].id)} alt="" width="40" height="50" class="rounded-sm" />
					<span class="grow">
						<span class="block">{@render highlighted(product.name)}</span>
						<span class="text-muted">{product.category}</span>
					</span>
					<span>{money(product.price)}</span>
				</a>
			{:else}
				{#if !suggestions.categories.length}
					<p class="px-3 py-4 text-sm text-muted">Nothing found for “{suggestions.query}”.</p>
				{/if}
			{/each}
			{#if suggestions.products.length}
				<button type="submit" class="mt-1 w-full rounded-md border-t border-line px-3 py-2.5 text-left text-sm font-semibold text-pine hover:bg-mist">
					See all results for “{wanted}”
				</button>
			{/if}
		</div>
	{/if}
</form>
