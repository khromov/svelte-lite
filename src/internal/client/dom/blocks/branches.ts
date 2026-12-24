import type { Effect, TemplateNode } from '../../types.ts';
import { branch, destroy_effect, pause_effect, resume_effect } from '../../reactivity/effects.ts';
import { hydrate_node, set_hydrate_node, skip_nodes } from '../hydration.ts';
import { has_transitions, hydrating, set_hydrating } from '../../flags.ts';

/**
 * Keeps the branches of a block (`{#if}`, `{#key}`, `{#await}`, `{@render}`, a dynamic component,
 * `<svelte:element>`) by key. What it returns selects one: the new branch is rendered in front of
 * the anchor right away, and the others transition out.
 *
 * In Svelte this is a class, `BranchManager`. A bundler keeps the methods and the private fields
 * of a class by name, and can do neither with a function and its variables.
 *
 * @param transition Whether to pause (i.e. outro) on change, or destroy immediately.
 * This is necessary for `<svelte:element>`
 */
export function branch_manager<Key>(anchor: TemplateNode, transition = true) {
	/**
	 * The branches that are in the DOM. For
	 * ```
	 * {#if condition}foo{:else}bar{/if}
	 * ```
	 * this can hold a branch for each of the two keys, while one of them is outroing
	 */
	var branches = new Map<Key, Effect>();

	/** Keys of the branches that are currently outroing. Without transitions, nothing ever is */
	var outroing = new Set<Key>();

	/**
	 * @param mismatch Whether the server rendered another branch than this one. Then what it
	 * rendered is skipped, and the branch is created from scratch
	 */
	function ensure(key: Key, fn: null | ((target: TemplateNode) => void), mismatch?: boolean): void {
		if (hydrating && mismatch) {
			set_hydrate_node((anchor = skip_nodes()));

			set_hydrating(false);
			ensure(key, fn);
			set_hydrating(true);

			return;
		}

		if (fn && !branches.has(key)) {
			branches.set(
				key,
				branch(() => fn(anchor))
			);
		}

		if (hydrating) {
			anchor = hydrate_node;
		}

		var selected = branches.get(key);

		if (has_transitions && selected) {
			// abort any current outro
			resume_effect(selected);
			outroing.delete(key);
		}

		// outro/destroy all other branches...
		for (const [k, effect] of branches) {
			// ...except those that are already outroing (else the transition is aborted and the effect destroyed right away)
			// (compared by effect and not by key, as `NaN`, which `{#key}` can have, is not equal to itself)
			if (effect === selected || (has_transitions && outroing.has(k))) continue;

			const on_destroy = () => {
				// (before the effect is destroyed: a teardown that calls `flushSync` can run the block
				// again, which must not find the branch here and destroy it a second time)
				branches.delete(k);
				destroy_effect(effect);
				if (has_transitions) outroing.delete(k);
			};

			if (has_transitions && (transition || !selected)) {
				outroing.add(k);
				pause_effect(effect, on_destroy, false);
			} else {
				on_destroy();
			}
		}
	}

	return ensure;
}
