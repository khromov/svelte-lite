import type { Dom, TemplateNode } from '../../types.ts';
import { HYDRATION_START } from '../../../../constants.ts';
import { EFFECT_TRANSPARENT } from '../../constants.ts';
import { block } from '../../reactivity/effects.ts';
import { hydrate_next, hydrate_node, read_hydration_instruction } from '../hydration.ts';
import { branch_manager } from './branches.ts';
import { hydrating } from '../../flags.ts';

export function component<P, C extends (props: P) => void>(
	node: TemplateNode,
	get_component: () => C,
	render_fn: (anchor: TemplateNode, component: C) => Dom | void
): void {
	var hydration_start_node: TemplateNode | undefined;

	if (hydrating) {
		hydration_start_node = hydrate_node;
		hydrate_next();
	}

	var ensure = branch_manager<C | null>(node);

	block(() => {
		var component = get_component() ?? null;

		ensure(
			component,
			component && ((target) => render_fn(target, component)),
			// whether the server had a component where the client has none, or the other way around:
			// then what the server rendered is skipped
			hydrating
				? (read_hydration_instruction(hydration_start_node as TemplateNode) === HYDRATION_START) !==
						(component !== null)
				: false
		);
	}, EFFECT_TRANSPARENT);
}
