import type { TemplateNode } from '../../types.ts';
import { EFFECT_TRANSPARENT } from '../../constants.ts';
import { block } from '../../reactivity/effects.ts';
import { hydrate_next, hydrate_node, read_hydration_instruction } from '../hydration.ts';
import { branch_manager } from './branches.ts';
import { hydrating } from '../../flags.ts';

/**
 * @param elseif True if this is an `{:else if ...}` block rather than an `{#if ...}`, as that affects which transitions are considered 'local'
 */
export function if_block(
	node: TemplateNode,
	fn: (branch: (fn: (anchor: Node) => void, key?: number | false) => void) => void,
	elseif = false
): void {
	var marker: TemplateNode | undefined;

	if (hydrating) {
		marker = hydrate_node;
		hydrate_next();
	}

	var ensure = branch_manager<number | false>(node);

	block(
		() => {
			var key: number | false = -1;
			var render: null | ((anchor: Node) => void) = null;

			// (the function is called with the branch to show, or not at all if there is none)
			fn((fn, k = 0) => {
				key = k;
				render = fn;
			});

			ensure(
				key,
				render,
				// "[n" = branch n, "[-1" = else. If the server rendered another one, everything inside
				// the anchor is removed and rendered again. This could happen with
				// `{#if browser}...{/if}`, for example
				hydrating
					? key !== parseInt(read_hydration_instruction(marker as TemplateNode).substring(1))
					: false
			);
		},
		elseif ? EFFECT_TRANSPARENT : 0
	);
}
