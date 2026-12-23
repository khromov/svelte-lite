import { lifecycle_outside_component, missing_context } from './errors.ts';

export function create_context<T>(
	get_context: (key: object) => T,
	set_context: (key: object, context: T) => T,
	has_context: (key: object) => boolean
): [() => T, (context: T) => T, () => boolean] {
	const key = {};

	return [
		() => {
			if (!has_context(key)) {
				missing_context();
			}

			return get_context(key);
		},
		(context) => set_context(key, context),
		() => has_context(key)
	];
}

/** What a component context of the client and one of the server have in common */
export type Context = { p: Context | null; c: Map<unknown, unknown> | null };

function get_parent_context(context: Context): Map<unknown, unknown> | null {
	let parent = context.p;
	while (parent !== null && parent.c === null) {
		parent = parent.p;
	}
	return parent?.c ?? null;
}

export function get_or_init_context_map(
	context: Context | null,
	name: string
): Map<unknown, unknown> {
	if (context === null) {
		lifecycle_outside_component({ name });
	}

	return (context.c ??= new Map(get_parent_context(context) || undefined));
}

/**
 * Run synchronous iterator operations in the component's context without
 * leaving it active during the implicit awaits in `for await...of`. The server runtime, which
 * is Svelte's, takes this from here. In the browser it is part of `experimental.async`
 */
export function for_await(
	iterable: Iterable<any> | AsyncIterable<any>,
	restore: () => void,
	unsave: () => void
) {
	var async_iterator = (iterable as AsyncIterable<any>)[Symbol.asyncIterator];
	var iterator: any =
		async_iterator == null
			? (iterable as Iterable<any>)[Symbol.iterator]()
			: Reflect.apply(async_iterator, iterable, []);
	var next: Function = iterator.next;

	function step(method: Function) {
		restore();
		try {
			var result = Reflect.apply(method, iterator, []);
			// Read thenable getters before clearing context. Native async iterators
			// await the result, whereas sync iterators await only its value.
			if (async_iterator != null) return Promise.resolve(result);
			if (Object(result) !== result) throw new TypeError('Iterator result is not an object');
			return { done: result.done, value: Promise.resolve(result.value) };
		} finally {
			unsave();
		}
	}

	return {
		[async_iterator == null ? Symbol.iterator : Symbol.asyncIterator]() {
			return this;
		},
		next() {
			return step(next);
		},
		// Only look up `return` when closing the iterator, not on normal completion.
		get return() {
			restore();
			try {
				const close = iterator.return;
				return close == null ? undefined : () => step(close);
			} finally {
				unsave();
			}
		}
	};
}
