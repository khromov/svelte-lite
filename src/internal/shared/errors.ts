// The errors that the client and the server runtime have in common. Svelte generates this
// module from `messages/shared-errors` with `scripts/process-messages`. This is that output
// with types added, and in dev it has to stay that: tests compare the texts, and the links
// lead to Svelte's documentation of each code.
//
// A production build for the browser throws a number in place of the name, to save bytes:
// `https://svelte.dev/e/40` is `lifecycle_outside_component`. The table of numbers is at the
// top of `../client/errors.ts`. The server runtime is Svelte's and keeps the names. It calls
// these too, so what they take is fixed by Svelte: an object with the values of the message.

import { BROWSER, DEV } from 'esm-env';

/** What every error of a production build for the browser is thrown with */
export function production_error(code: number): never {
	throw new Error('https://svelte.dev/e/' + code);
}

/**
 * You need to specify a custom condition to use a custom renderer in a non-browser environment such as Node. Add the `svelte-custom-renderer` resolve condition (eg. run Node with `--conditions=svelte-custom-renderer`).
 *
 * If you're using a bundler, add `svelte-custom-renderer` to its list of resolve conditions instead.
 */
export function custom_renderer_unavailable_on_server(): never {
	if (DEV) {
		const error = new Error(`custom_renderer_unavailable_on_server\nYou need to specify a custom condition to use a custom renderer in a non-browser environment such as Node. Add the \`svelte-custom-renderer\` resolve condition (eg. run Node with \`--conditions=svelte-custom-renderer\`).

If you're using a bundler, add \`svelte-custom-renderer\` to its list of resolve conditions instead.\nhttps://svelte.dev/e/custom_renderer_unavailable_on_server`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(35);
	} else {
		throw new Error(`https://svelte.dev/e/custom_renderer_unavailable_on_server`);
	}
}

/**
 * Cannot use `%name%(...)` unless the `experimental.async` compiler option is `true`
 */
export function experimental_async_required(values: { name: string }): never {
	if (DEV) {
		const error = new Error(`experimental_async_required\nCannot use \`${values.name}(...)\` unless the \`experimental.async\` compiler option is \`true\`\nhttps://svelte.dev/e/experimental_async_required`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(36);
	} else {
		throw new Error(`https://svelte.dev/e/experimental_async_required`);
	}
}

/**
 * Cannot use `{@render children(...)}` if the parent component uses `let:` directives. Consider using a named snippet instead
 */
export function invalid_default_snippet(): never {
	if (DEV) {
		const error = new Error(`invalid_default_snippet\nCannot use \`{@render children(...)}\` if the parent component uses \`let:\` directives. Consider using a named snippet instead\nhttps://svelte.dev/e/invalid_default_snippet`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(37);
	} else {
		throw new Error(`https://svelte.dev/e/invalid_default_snippet`);
	}
}

/**
 * Could not `{@render}` a non-snippet value
 */
export function invalid_snippet(): never {
	if (DEV) {
		const error = new Error(`invalid_snippet\nCould not \`{@render}\` a non-snippet value\nhttps://svelte.dev/e/invalid_snippet`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(23);
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet`);
	}
}

/**
 * A snippet function was passed invalid arguments. Snippets should only be instantiated via `{@render ...}`
 */
export function invalid_snippet_arguments(): never {
	if (DEV) {
		const error = new Error(`invalid_snippet_arguments\nA snippet function was passed invalid arguments. Snippets should only be instantiated via \`{@render ...}\`\nhttps://svelte.dev/e/invalid_snippet_arguments`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(38);
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet_arguments`);
	}
}

/**
 * Could not `{@render}` snippet due to the expression being `null` or `undefined`. Consider using optional chaining `{@render snippet?.()}`
 */
export function invalid_snippet_nullish(): never {
	if (DEV) {
		const error = new Error(`invalid_snippet_nullish\nCould not \`{@render}\` snippet due to the expression being \`null\` or \`undefined\`. Consider using optional chaining \`{@render snippet?.()}\`\nhttps://svelte.dev/e/invalid_snippet_nullish`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(46);
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet_nullish`);
	}
}

/**
 * An invariant violation occurred, meaning Svelte's internal assumptions were flawed. This is a bug in Svelte, not your app — please open an issue at https://github.com/sveltejs/svelte, citing the following message: "%message%"
 */
export function invariant_violation(values: { message: string }): never {
	if (DEV) {
		const error = new Error(`invariant_violation\nAn invariant violation occurred, meaning Svelte's internal assumptions were flawed. This is a bug in Svelte, not your app — please open an issue at https://github.com/sveltejs/svelte, citing the following message: "${values.message}"\nhttps://svelte.dev/e/invariant_violation`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(39);
	} else {
		throw new Error(`https://svelte.dev/e/invariant_violation`);
	}
}

/**
 * `%name%(...)` can only be used during component initialisation
 */
export function lifecycle_outside_component(values: { name: string }): never {
	if (DEV) {
		const error = new Error(`lifecycle_outside_component\n\`${values.name}(...)\` can only be used during component initialisation\nhttps://svelte.dev/e/lifecycle_outside_component`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(40);
	} else {
		throw new Error(`https://svelte.dev/e/lifecycle_outside_component`);
	}
}

/**
 * Context was not set in the current component or any of its ancestors
 */
export function missing_context(): never {
	if (DEV) {
		const error = new Error(`missing_context\nContext was not set in the current component or any of its ancestors\nhttps://svelte.dev/e/missing_context`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(41);
	} else {
		throw new Error(`https://svelte.dev/e/missing_context`);
	}
}

/**
 * `setContext` must be called when a component first initializes, not in a subsequent effect or after an `await` expression
 */
export function set_context_after_init(): never {
	if (DEV) {
		const error = new Error(`set_context_after_init\n\`setContext\` must be called when a component first initializes, not in a subsequent effect or after an \`await\` expression\nhttps://svelte.dev/e/set_context_after_init`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(42);
	} else {
		throw new Error(`https://svelte.dev/e/set_context_after_init`);
	}
}

/**
 * Attempted to render a snippet without a `{@render}` block. This would cause the snippet code to be stringified instead of its content being rendered to the DOM. To fix this, change `{snippet}` to `{@render snippet()}`.
 */
export function snippet_without_render_tag(): never {
	if (DEV) {
		const error = new Error(`snippet_without_render_tag\nAttempted to render a snippet without a \`{@render}\` block. This would cause the snippet code to be stringified instead of its content being rendered to the DOM. To fix this, change \`{snippet}\` to \`{@render snippet()}\`.\nhttps://svelte.dev/e/snippet_without_render_tag`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(43);
	} else {
		throw new Error(`https://svelte.dev/e/snippet_without_render_tag`);
	}
}

/**
 * `%name%` is not a store with a `subscribe` method
 */
export function store_invalid_shape(values: { name: string }): never {
	if (DEV) {
		const error = new Error(`store_invalid_shape\n\`${values.name}\` is not a store with a \`subscribe\` method\nhttps://svelte.dev/e/store_invalid_shape`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(44);
	} else {
		throw new Error(`https://svelte.dev/e/store_invalid_shape`);
	}
}

/**
 * The `this` prop on `<svelte:element>` must be a string, if defined
 */
export function svelte_element_invalid_this_value(): never {
	if (DEV) {
		const error = new Error(`svelte_element_invalid_this_value\nThe \`this\` prop on \`<svelte:element>\` must be a string, if defined\nhttps://svelte.dev/e/svelte_element_invalid_this_value`);

		error.name = 'Svelte error';

		throw error;
	} else if (BROWSER) {
		production_error(45);
	} else {
		throw new Error(`https://svelte.dev/e/svelte_element_invalid_this_value`);
	}
}
