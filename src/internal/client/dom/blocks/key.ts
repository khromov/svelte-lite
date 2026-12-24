import type { TemplateNode } from '../../types.ts';
import { block } from '../../reactivity/effects.ts';
import { hydrate_next } from '../hydration.ts';
import { branch_manager } from './branches.ts';
import { hydrating } from '../../flags.ts';

export function key<V>(
	node: TemplateNode,
	get_key: () => V,
	render_fn: (anchor: Node) => TemplateNode | void
): void {
	if (hydrating) {
		hydrate_next();
	}

	var ensure = branch_manager<V>(node);

	// (Svelte replaces `NaN` by a symbol here, as it is not equal to itself. The keys are those of
	// a `Map`, to which it is, and `ensure` does not compare them otherwise)
	block(() => ensure(get_key(), render_fn));
}
