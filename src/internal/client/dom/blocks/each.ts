import type {
	EachItem,
	Effect,
	EffectNodes,
	MaybeSource,
	TemplateNode
} from '../../types.ts';
import {
	EACH_INDEX_REACTIVE,
	EACH_IS_ANIMATED,
	EACH_IS_CONTROLLED,
	EACH_ITEM_IMMUTABLE,
	EACH_ITEM_REACTIVE,
	HYDRATION_END,
	HYDRATION_START_ELSE
} from '../../../../constants.ts';
import {
	hydrate_next,
	hydrate_node,
	read_hydration_instruction,
	skip_nodes,
	set_hydrate_node
} from '../hydration.ts';
import { create_text, get_first_child, get_next_sibling } from '../operations.ts';
import {
	block,
	branch,
	destroy_effect,
	pause_effect,
	resume_effect,
	unlink_effect
} from '../../reactivity/effects.ts';
import { source, internal_set } from '../../reactivity/sources.ts';
import { safe_equals } from '../../reactivity/equality.ts';
import { array_from, is_array } from '../../../shared/utils.ts';
import {
	BRANCH_EFFECT,
	COMMENT_NODE,
	DESTROYED,
	EFFECT_OFFSCREEN,
	INERT
} from '../../constants.ts';
import { queue_micro_task } from '../task.ts';
import { DEV } from 'esm-env';
import * as e from '../../errors.ts';
import { get } from '../../runtime.ts';
import { derived_safe_equal } from '../../reactivity/deriveds.ts';
import { tag } from '../../dev/tracing.ts';
import { has_animations, has_transitions, hydrating, set_hydrating } from '../../flags.ts';

// When making substantive changes to this file, validate them with the each block stress test:
// https://svelte.dev/playground/1972b2cf46564476ad8c8c6405b23b7b
// This test also exists in the Svelte repo, as `packages/svelte/tests/manual/each-stress-test`

export function index(_: any, i: number) {
	return i;
}

/** Where items that are created after the first run render to, until `reconcile` moves them into place */
var offscreen_anchor: Text | undefined;

/**
 * @param node The next sibling node, or the parent node if this is a 'controlled' block
 * @param fallback_fn Renders the `{:else}`. It has no default value on purpose: a bundler works out
 * that no each block of an app passes it only for a parameter without one, and then leaves out
 * what is behind a test that starts with `fallback_fn`
 */
export function each<V>(
	node: Element | Comment,
	flags: number,
	get_collection: () => V[],
	get_key: (value: V, index: number) => any,
	render_fn: (
		anchor: Node,
		item: MaybeSource<V>,
		index: MaybeSource<number>,
		collection: () => V[]
	) => void,
	fallback_fn?: (anchor: Node) => void
): void {
	var anchor: TemplateNode = node;

	/** The items by key, with the ones that are transitioning out. The `{:else}` is one of them, with `fallback_fn` as its key */
	var items = new Map<any, EachItem>();

	var is_controlled = (flags & EACH_IS_CONTROLLED) !== 0;

	if (is_controlled) {
		anchor = hydrating
			? set_hydrate_node(get_first_child(node))
			: node.appendChild(create_text());
	}

	if (hydrating) {
		hydrate_next();
	}

	/**
	 * The groups of items that are transitioning out together, and whether the outro of each is
	 * done. The items of a group are destroyed together, when the last of them is done. Only
	 * filled where there are transitions
	 */
	var groups = new Set<Map<Effect, boolean>>();

	var first_run = true;

	/** @param clear Whether nothing is left in a controlled block: then emptying the element is faster */
	function destroy(effects: Effect[], clear: boolean): void {
		var effect: Effect;

		if (clear) {
			(node as Element).replaceChildren(anchor);
			items.clear();
		}

		// Out of the tree first, all of them. The teardown of one can write to state and call
		// `flushSync`, and that flush must not run the effects of the ones that are still to be
		// destroyed. In Svelte they are paused by now, which without transitions nothing ever is here
		for (effect of effects) {
			unlink_effect(effect);
			effect.prev = effect.next = null;
		}

		for (effect of effects) destroy_effect(effect, !clear);
	}

	/**
	 * Destroys the items of a group, once the outros of all of them are done.
	 * @param clear Only when the group is made: one that settles later is not the last change to the list
	 */
	function settle(group: Map<Effect, boolean>, clear = false): void {
		for (var done of group.values()) if (!done) return;

		groups.delete(group);
		destroy([...group.keys()], clear);
	}

	var each_array = derived_safe_equal(() => {
		var collection = get_collection();

		return (
			is_array(collection) ? collection : collection == null ? [] : array_from(collection)
		) as V[];
	});

	if (DEV) {
		tag(each_array, '{#each ...}');
	}

	var each_effect = block(() => {
		var array = get(each_array);
		var length = array.length;

		/** `true` if there was a hydration mismatch. Needs to be a `let` or else it isn't treeshaken out */
		let mismatch = false;

		if (hydrating) {
			var is_else = read_hydration_instruction(anchor) === HYDRATION_START_ELSE;

			if (is_else !== (length === 0)) {
				// hydration mismatch — remove the server-rendered DOM and start over
				anchor = skip_nodes();

				set_hydrate_node(anchor);
				set_hydrating(false);
				mismatch = true;
			}
		}

		/** The effects of the items that stay or come in, in their new order */
		var kept = new Set<Effect>();

		/** Updates or creates an item */
		function add(
			key: unknown,
			render: (anchor: Node, ...args: any[]) => void,
			value?: V,
			index?: number
		): void {
			var item = items.get(key);

			if (item) {
				// update before reconciliation
				if (item.v) internal_set(item.v, value);
				if (item.i) internal_set(item.i, index as number);
			} else {
				var v = (flags & EACH_ITEM_REACTIVE) !== 0 ? source(value) : null;

				// The compiler leaves `EACH_ITEM_IMMUTABLE` out for `{#each $store}`, whose items can be mutated
				// in place. Such an item is updated even if it's the same object as before
				if (v !== null && (flags & EACH_ITEM_IMMUTABLE) === 0) {
					v.equals = safe_equals;
				}

				var i = (flags & EACH_INDEX_REACTIVE) !== 0 ? source(index as number) : null;

				if (DEV && v) {
					// For tracing purposes, we need to link the source signal we create with the
					// collection + index so that tracing works as intended
					v.trace = () => {
						// eslint-disable-next-line @typescript-eslint/no-unused-expressions
						get_collection()[i?.v ?? (index as number)];
					};
				}

				item = {
					v,
					i,
					e: branch(() => {
						render(
							first_run ? anchor : (offscreen_anchor ??= create_text()),
							v ?? value,
							i ?? index,
							get_collection
						);

						return () => {
							items.delete(key);
						};
					})
				};

				if (!first_run) {
					item.e.f |= EFFECT_OFFSCREEN;
				}

				items.set(key, item);
			}

			kept.add(item.e);
		}

		for (var index = 0; index < length; index += 1) {
			if (
				hydrating &&
				hydrate_node.nodeType === COMMENT_NODE &&
				(hydrate_node as Comment).data === HYDRATION_END
			) {
				// The server rendered fewer items than expected,
				// so break out and continue appending non-hydrated items
				anchor = hydrate_node;
				mismatch = true;
				set_hydrating(false);
			}

			var value = array[index];
			var key = get_key(value, index);

			if (DEV) {
				// Check that the key function is idempotent (returns the same value when called twice)
				var key_again = get_key(value, index);
				if (key !== key_again) {
					e.each_key_volatile(String(index), String(key), String(key_again));
				}
			}

			add(key, render_fn, value, index);
		}

		if (length > kept.size) {
			if (DEV) {
				validate_each_keys(array, get_key);
			} else {
				// in prod, the additional information isn't printed, so don't bother computing it
				e.each_key_duplicate('', '', '');
			}
		}

		if (fallback_fn && length === 0) {
			add(fallback_fn, fallback_fn);
		}

		// remove excess nodes
		if (hydrating && length > 0) {
			set_hydrate_node(skip_nodes());
		}

		// (creating an item can run code that destroys the block, by unmounting the app for example)
		if (!first_run && (each_effect.f & DESTROYED) === 0) {
			// Move the items into place. Svelte works out the smallest set of moves. This walks the new
			// order instead, and moves every item that is not where the walk has got to in front of what is there
			var is_animated = has_animations ? (flags & EACH_IS_ANIMATED) !== 0 : false;

			var current = skip_to_branch(each_effect.first);

			var to_animate = new Set<Effect>();

			var to_destroy: Effect[] = [];

			/**
			 * Pass over what is going away, from where the walk has got to. It stays where it is:
			 * it may have a transition to play, and moving the items that stay around it costs more
			 */
			function skip() {
				while (current !== null && !kept.has(current)) {
					// If the each block isn't inert, then inert effects are currently outroing and will be removed once the transition is finished
					if (!has_transitions || (current.f & INERT) === 0) {
						to_destroy.push(current);
					}

					current = skip_to_branch(current.next);
				}
			}

			if (is_animated) {
				for (var effect of kept) {
					// offscreen == coming in now, no animation in that case,
					// else this would happen https://github.com/sveltejs/svelte/issues/17181
					if ((effect.f & EFFECT_OFFSCREEN) === 0) {
						effect.nodes?.a?.measure();
						to_animate.add(effect);
					}
				}
			}

			for (var effect of kept) {
				if (has_transitions) {
					for (const group of groups) group.delete(effect);

					if ((effect.f & INERT) !== 0) {
						resume_effect(effect);
						if (is_animated) {
							effect.nodes?.a?.unfix();
							to_animate.delete(effect);
						}
					}
				}

				var offscreen = (effect.f & EFFECT_OFFSCREEN) !== 0;

				// A new item goes where the walk has got to, in front of anything there that is going
				// away. (The `{:else}` comes after the items that it is there instead of)
				if (offscreen) effect.f ^= EFFECT_OFFSCREEN;
				if (!offscreen || (fallback_fn && length === 0)) skip();

				if (effect !== current) {
					// (an item that is yet to be placed comes after `current`, which is therefore not `null`)
					unlink_effect(effect);

					var next = current as Effect;
					var prev = next.prev;

					effect.next = next;
					effect.prev = prev;
					next.prev = effect;

					if (prev === null) {
						each_effect.first = effect;
					} else {
						prev.next = effect;
					}

					move(effect, current, anchor);
				} else {
					current = skip_to_branch(effect.next);

					// (new items come last, so there is nothing after this one that is in the DOM)
					if (offscreen) move(effect, current, anchor);
				}
			}

			// What is left is not in the new order. (This comes before the outro groups are tidied up,
			// which can destroy `current`, and with that the way to what follows it)
			skip();

			if (has_transitions) {
				for (const group of groups) settle(group);
			}

			if (is_animated) {
				// Doing all the reads _then_ all the writes minimises layout flushes, and the sizes
				// have to be read before any sibling leaves the flow
				for (effect of to_destroy) {
					effect.nodes?.a?.measure();
					effect.nodes?.a?.capture_size();
				}

				for (effect of to_destroy) effect.nodes?.a?.set_position();
				for (effect of to_destroy) effect.nodes?.a?.set_transform();
			}

			if (to_destroy.length > 0) {
				var clear = is_controlled && kept.size === 0;

				if (has_transitions) {
					let group = new Map(to_destroy.map((effect) => [effect, false]));
					let started = false;

					for (const effect of to_destroy) {
						pause_effect(
							effect,
							() => {
								// (they are destroyed in the order in which they are done)
								group.delete(effect);
								group.set(effect, true);
								if (started) settle(group);
							},
							false
						);
					}

					started = true;
					groups.add(group);
					// (emptying the element would take what is still transitioning out with it)
					settle(group, clear && groups.size === 1);
				} else {
					destroy(to_destroy, clear);
				}
			}

			if (is_animated) {
				queue_micro_task(() => {
					for (var effect of to_animate) {
						effect.nodes?.a?.apply();
					}
				});
			}
		}

		if (mismatch) {
			// continue in hydration mode
			set_hydrating(true);
		}

		// When we mount the each block for the first time, the collection won't be
		// connected to this effect as the effect hasn't finished running yet and its deps
		// won't be assigned. However, it's possible that when creating the items
		// a mutation occurred and it's made the collection MAYBE_DIRTY, so reading the
		// collection again can provide consistency to the reactive graph again as the deriveds
		// will now be `CLEAN`.
		if (first_run) get(each_array);
	});

	first_run = false;

	if (hydrating) {
		anchor = hydrate_node;
	}
}

/**
 * Skip past any non-branch effects (which could be created with `createSubscriber`, for example) to find the next branch effect
 */
function skip_to_branch(effect: Effect | null): Effect | null {
	while (effect !== null && (effect.f & BRANCH_EFFECT) === 0) {
		effect = effect.next;
	}
	return effect;
}

function move(effect: Effect, next: Effect | null, anchor: TemplateNode) {
	if (!effect.nodes) return;

	var node: TemplateNode | null = effect.nodes.start;
	var end = effect.nodes.end;

	var dest =
		next && (next.f & EFFECT_OFFSCREEN) === 0 ? (next.nodes as EffectNodes).start : anchor;

	while (node !== null) {
		var next_node = get_next_sibling(node) as TemplateNode;
		dest.before(node);

		if (node === end) {
			return;
		}

		node = next_node;
	}
}

function validate_each_keys(array: any[], key_fn: (item: any, index: number) => string) {
	const keys = new Map();
	const length = array.length;

	for (let i = 0; i < length; i++) {
		const key = key_fn(array[i], i);

		if (keys.has(key)) {
			const a = String(keys.get(key));
			const b = String(i);

			let k: string | null = String(key);
			if (k.startsWith('[object ')) k = null;

			e.each_key_duplicate(a, b, k);
		}

		keys.set(key, i);
	}
}
