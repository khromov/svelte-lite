<script lang="ts" module>
	/** One heading of a page and the text below it, see docs/search.json/+server.ts */
	export interface SearchRecord {
		id: number;
		href: string;
		page: string;
		heading: string;
		text: string;
	}
</script>

<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Search from '@lucide/svelte/icons/search';
	import type MiniSearch from 'minisearch';
	import type { SearchResult } from 'minisearch';

	type Hit = SearchResult & SearchRecord;

	let dialog: HTMLDialogElement;
	let list = $state<HTMLElement>();

	let query = $state('');
	let selected = $state(0);
	let index = $state.raw<MiniSearch<SearchRecord>>();
	let failed = $state(false);
	let shortcut = $state('Ctrl K');

	const hits = $derived(index && query.trim() ? (index.search(query).slice(0, 8) as Hit[]) : []);

	$effect(() => {
		if (/mac|iphone|ipad/i.test(navigator.userAgent)) shortcut = '⌘ K';
	});

	// a search that has changed starts at the top again
	$effect(() => {
		query;
		selected = 0;
	});

	$effect(() => {
		list?.children[selected]?.scrollIntoView({ block: 'nearest' });
	});

	async function open() {
		dialog.showModal();
		if (index) return;
		failed = false;
		try {
			const [{ default: MiniSearch }, response] = await Promise.all([
				import('minisearch'),
				fetch(resolve('/docs/search.json'))
			]);
			const search = new MiniSearch<SearchRecord>({
				fields: ['heading', 'page', 'text'],
				storeFields: ['href', 'page', 'heading', 'text'],
				searchOptions: { prefix: true, fuzzy: 0.15, combineWith: 'AND', boost: { heading: 3, page: 2 } }
			});
			search.addAll(await response.json());
			index = search;
		} catch {
			failed = true;
		}
	}

	function close() {
		dialog.close();
	}

	function on_shortcut(event: KeyboardEvent) {
		const typing = (event.target as HTMLElement).closest?.('input, textarea, select');
		if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
			event.preventDefault();
			if (dialog.open) close();
			else open();
		}
	}

	function on_input_key(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') selected = Math.min(selected + 1, hits.length - 1);
		else if (event.key === 'ArrowUp') selected = Math.max(selected - 1, 0);
		else if (event.key === 'Enter' && hits[selected]) {
			goto(hits[selected].href);
			close();
		} else return;
		event.preventDefault();
	}

	/** The words around the first match, cut where the matches are, which are the odd ones */
	function excerpt({ text, terms }: Hit) {
		const pattern = new RegExp(
			`(${terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
			'gi'
		);
		const at = Math.max(0, text.search(pattern) - 50);
		const start = at && text.indexOf(' ', at) + 1;
		const part = text.slice(start, start + 140);
		return `${start ? '… ' : ''}${part}${start + 140 < text.length ? ' …' : ''}`.split(pattern);
	}
</script>

<svelte:window onkeydown={on_shortcut} />

<button type="button" class="trigger" onclick={open}>
	<Search size={18} />
	<span>Search the docs</span>
	<kbd>{shortcut}</kbd>
</button>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	aria-label="Search the docs"
	onclose={() => (query = '')}
	onclick={(event) => event.target === dialog && close()}
>
	<div class="panel">
		<div class="field">
			<Search size={20} />
			<!-- svelte-ignore a11y_autofocus -->
			<input
				type="text"
				placeholder="Search the docs"
				role="combobox"
				aria-expanded={hits.length > 0}
				aria-controls="search-hits"
				aria-activedescendant={hits.length ? `hit-${selected}` : undefined}
				autocomplete="off"
				spellcheck="false"
				autofocus
				bind:value={query}
				onkeydown={on_input_key}
			/>
			<button type="button" onclick={close}>Close</button>
		</div>

		{#if failed}
			<p>The search could not be loaded. Check your connection and open it again.</p>
		{:else if query.trim() && index && hits.length === 0}
			<p>Nothing about “{query}”. Try a shorter word, or an error code such as <code>E410</code>.</p>
		{/if}

		<ul id="search-hits" role="listbox" aria-label="Results" bind:this={list}>
			{#each hits as hit, position (hit.id)}
				<li
					id="hit-{position}"
					role="option"
					aria-selected={position === selected}
					onpointermove={() => (selected = position)}
				>
					<a href={hit.href} tabindex="-1" onclick={close}>
						<b>{hit.heading || hit.page}</b>
						{#if hit.heading}<span class="page">{hit.page}</span>{/if}
						<span class="text">
							{#each excerpt(hit) as part, index (index)}{#if index % 2}<mark>{part}</mark
									>{:else}{part}{/if}{/each}
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</dialog>

<style>
	.trigger {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		width: 100%;
		padding: 0.625rem 0.75rem 0.5rem;
		border: 2px solid var(--rule);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--ink-soft);
		text-align: start;
	}

	.trigger:hover {
		border-color: var(--ink-soft);
	}

	.trigger span {
		flex: 1;
	}

	kbd {
		padding: 0.125rem 0.375rem 0;
		border: 1px solid var(--rule);
		border-radius: 4px;
		font-size: 0.8125rem;
	}

	dialog {
		width: min(100% - 2rem, 40rem);
		margin: 12vh auto auto;
		padding: 0;
		border: 0;
		border-radius: 12px;
		background: var(--surface);
		color: var(--ink);
		box-shadow: 0 24px 64px rgb(0 0 0 / 0.35);
	}

	dialog::backdrop {
		background: rgb(10 20 16 / 0.6);
	}

	.field {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.875rem 1.125rem;
		border-bottom: 1px solid var(--rule);
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 0.25rem 0 0;
		border: 0;
		outline: 0;
		background: none;
		font-size: 1.125rem;
	}

	.field button {
		padding: 0.25rem 0.5rem 0.125rem;
		border: 0;
		background: none;
		color: var(--ink-soft);
		font-size: 0.9375rem;
		font-weight: 600;
	}

	p {
		padding: 1.25rem 1.125rem;
		color: var(--ink-soft);
	}

	ul {
		max-height: 55vh;
		overflow-y: auto;
		padding: 0.5rem;
		list-style: none;
	}

	ul:empty {
		display: none;
	}

	li a {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.125rem 1rem;
		padding: 0.625rem 0.75rem 0.5rem;
		border-radius: var(--radius);
		color: inherit;
		line-height: 1.4;
		text-decoration: none;
	}

	[aria-selected='true'] a {
		background: var(--sign);
		color: var(--on-sign);
	}

	.page {
		font-size: 0.9375rem;
	}

	.text {
		grid-column: 1 / -1;
		font-size: 0.9375rem;
		opacity: 0.85;
	}

	mark {
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 2px;
	}
</style>
