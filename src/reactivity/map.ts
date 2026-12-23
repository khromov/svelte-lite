import type { Source } from '../internal/client/types.ts';
import { DEV } from 'esm-env';
import { label, tag } from '../internal/client/dev/tracing.ts';
import {
	check_mutation,
	defer_eager_effects,
	flush_deferred_eager_effects,
	source,
	state,
	unchecked_increment,
	unchecked_set
} from '../internal/client/reactivity/sources.ts';
import { get, update_version } from '../internal/client/runtime.ts';

/**
 * A reactive version of the built-in [`Map`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) object.
 * Reading contents of the map (by iterating, or by reading `map.size` or calling `map.get(...)` or `map.has(...)` as in the [tic-tac-toe example](https://svelte.dev/playground/0b0ff4aa49c9443f9b47fe5203c78293) below) in an [effect](https://svelte.dev/docs/svelte/$effect) or [derived](https://svelte.dev/docs/svelte/$derived)
 * will cause it to be re-evaluated as necessary when the map is updated.
 *
 * Note that values in a reactive map are _not_ made [deeply reactive](https://svelte.dev/docs/svelte/$state#Deep-state).
 *
 * ```svelte
 * <script>
 * 	import { SvelteMap } from 'svelte/reactivity';
 * 	import { result } from './game.js';
 *
 * 	let board = new SvelteMap();
 * 	let player = $state('x');
 * 	let winner = $derived(result(board));
 *
 * 	function reset() {
 * 		player = 'x';
 * 		board.clear();
 * 	}
 * </script>
 *
 * <div class="board">
 * 	{#each Array(9), i}
 * 		<button
 * 			disabled={board.has(i) || winner}
 * 			onclick={() => {
 * 				board.set(i, player);
 * 				player = player === 'x' ? 'o' : 'x';
 * 			}}
 * 		>{board.get(i)}</button>
 * 	{/each}
 * </div>
 *
 * {#if winner}
 * 	<p>{winner} wins!</p>
 * 	<button onclick={reset}>reset</button>
 * {:else}
 * 	<p>{player} is next</p>
 * {/if}
 * ```
 */
export class SvelteMap<K, V> extends Map<K, V> {
	/** One per key that was read. It changes when the key gets another value or is deleted */
	#sources = new Map<K, Source<number>>();
	#version = state(0);
	#size = state(0);
	#update_version = update_version || -1;

	constructor(value?: Iterable<readonly [K, V]> | null | undefined) {
		super();

		if (DEV) {
			// If the value is invalid then the native exception will fire here
			value = new Map(value);

			tag(this.#version, 'SvelteMap version');
			tag(this.#size, 'SvelteMap.size');
		}

		if (value) {
			for (var [key, v] of value) {
				super.set(key, v);
			}
			this.#size.v = super.size;
		}
	}

	/**
	 * Creates the source of a key.
	 *
	 * If the source is being created inside the same reaction as the SvelteMap instance,
	 * we use `state` so that it will not be a dependency of the reaction. Otherwise we
	 * use `source` so it will be.
	 */
	#source(key: K): Source<number> {
		var s = update_version === this.#update_version ? state(0) : source(0);

		if (DEV) {
			tag(s, `SvelteMap get(${label(key)})`);
		}

		this.#sources.set(key, s);
		return s;
	}

	/** Makes the active reaction depend on `key`, and returns whether the map has it */
	#read(key: K) {
		var s = this.#sources.get(key);

		if (s === undefined) {
			if (!super.has(key)) {
				// We should always track the version in case
				// the Map ever gets this key in the future.
				get(this.#version);
				return false;
			}

			s = this.#source(key);
		}

		get(s);
		return true;
	}

	has(key: K) {
		return this.#read(key);
	}

	forEach(callbackfn: (value: V, key: K, map: Map<K, V>) => void, this_arg?: any) {
		get(this.#version);
		super.forEach(callbackfn, this_arg);
	}

	get(key: K) {
		return this.#read(key) ? super.get(key) : undefined;
	}

	getOrInsert(key: K, value: V) {
		if (!super.has(key)) {
			this.set(key, value);
		}
		return this.get(key) as V;
	}

	getOrInsertComputed(key: K, callback: (key: K) => V) {
		if (typeof callback !== 'function') {
			throw new TypeError('callback must be a function');
		}

		if (!super.has(key)) {
			if (DEV) check_mutation(this.#version);
			this.set(key, callback(key));
		}

		return this.get(key) as V;
	}

	set(key: K, value: V) {
		var s = this.#sources.get(key);
		var prev_res = super.get(key);
		var existed = super.has(key);

		if (DEV) check_mutation(this.#version);

		var res = super.set(key, value);

		if (!existed || prev_res !== value) {
			// `$inspect` must observe all of the map's sources changing together
			if (DEV) defer_eager_effects();

			if (!existed) {
				unchecked_set(this.#size, super.size);
			} else if (s !== undefined) {
				unchecked_increment(s);
			}

			unchecked_increment(this.#version);

			if (DEV) flush_deferred_eager_effects();
		}

		return res;
	}

	delete(key: K) {
		var sources = this.#sources;
		var s = sources.get(key);

		if (DEV) check_mutation(this.#version);

		var res = super.delete(key);

		if (res) {
			if (DEV) defer_eager_effects();

			if (s !== undefined) {
				sources.delete(key);
				unchecked_set(s, -1);
			}

			unchecked_set(this.#size, super.size);
			unchecked_increment(this.#version);

			if (DEV) flush_deferred_eager_effects();
		}

		return res;
	}

	clear() {
		if (DEV) check_mutation(this.#version);

		if (super.size === 0) {
			return;
		}
		// Clear first, so we get nice console.log outputs with $inspect
		super.clear();
		var sources = this.#sources;

		if (DEV) defer_eager_effects();

		unchecked_set(this.#size, 0);
		for (var s of sources.values()) {
			unchecked_set(s, -1);
		}
		sources.clear();
		unchecked_increment(this.#version);

		if (DEV) flush_deferred_eager_effects();
	}

	keys() {
		get(this.#size);
		return super.keys();
	}

	values() {
		get(this.#version);
		return super.values();
	}

	entries() {
		get(this.#version);
		return super.entries();
	}

	[Symbol.iterator]() {
		return this.entries();
	}

	get size() {
		get(this.#size);
		return super.size;
	}
}
