/**
 * The module-level flags that keep the code of a feature out of an app that does not use it, and
 * `hydrating`. Each is `false` until the entry point of its feature sets it. In an app that never
 * calls that entry point, nothing writes the flag, so a bundler takes it for a constant and drops
 * what it guards.
 *
 * Rollup does that wherever the flag is and however it is read. Vite 8 (rolldown, minified by
 * oxc) only does it if three things hold. vite/size.test.ts fails if one of them does not:
 *
 * - The declaration comes before every reader in the bundle. That is why the flags are here, in
 *   a module that imports nothing, and why every module that reads one imports it from here
 *   directly: a module without imports cannot be part of a cycle, so it lands above each module
 *   that names it. A re-export through another module does not do that.
 * - A flag is read as a condition: `if (flag)`, `flag ? a : b`, `!!flag`. Read as a value
 *   (`var is_animated = has_animations && ...`, `var was = hydrating`) it stays.
 * - Nothing that the flag itself guards writes it, see `set_hydrating`.
 */

/**
 * Whether an effect that waits for the DOM to be up to date (`$effect`, and what bindings, actions
 * and transitions use) has been created. Nothing but the functions that create one set this, so
 * that a bundler can tell that an app without such effects never has one to schedule or to run
 */
export let has_effects = false;

export function set_has_effects(): void {
	has_effects = true;
}

/**
 * Whether an action with an `update` has been created. Nothing but `action_effect` sets this, so
 * that a bundler can tell that an app without one has no such effects to put in order
 */
export let has_action_effects = false;

export function set_has_action_effects(): void {
	has_action_effects = true;
}

/**
 * Whether a derived has been created. Nothing but `derived` sets this, so that a bundler can
 * tell that an app without deriveds never gets to the code that keeps them up to date
 */
export let has_deriveds = false;

export function set_has_deriveds(): void {
	has_deriveds = true;
}

/**
 * Whether an element with a `transition:`, `in:` or `out:` directive has been created. Nothing but
 * `transition` sets this, before it gives an effect its first transition, so that a bundler can
 * tell that an app without those directives never has a transition to play, to stop or to wait
 * for. Until it is set, no effect has a `nodes.t`. (`animate:` has a flag of its own)
 */
export let has_transitions = false;

export function set_has_transitions(): void {
	has_transitions = true;
}

/**
 * Whether an element with an `animate:` directive has been created. Nothing but `animation` sets
 * this, before it gives an item its animation, so that a bundler can tell that an app without the
 * directive never has an item to animate, whatever the flags of its each blocks. Until it is set,
 * no effect has a `nodes.a`. (It is not `has_transitions`: an app with one of the two
 * does not pay for the other)
 */
export let has_animations = false;

export function set_has_animations(): void {
	has_animations = true;
}

/**
 * Whether the app has a `<svelte:boundary>`. Nothing but `boundary` sets this, so that a bundler
 * can tell that an app without one never looks for it when an error is thrown
 */
export let has_boundaries = false;

export function set_has_boundaries(): void {
	has_boundaries = true;
}

/**
 * Whether a component that subscribes to a store with `$store` has been created. Nothing but
 * `setup_stores` sets this, so that a bundler can tell that an app without such a component
 * never has a prop that is bound to a store. (A component that binds a prop to `$store` calls
 * `setup_stores` before it renders the child, so this is set by the time `prop` looks)
 */
export let has_stores = false;

export function set_has_stores(): void {
	has_stores = true;
}

/**
 * Whether `getAbortSignal()` has been called. Only then does a reaction have a signal to abort
 * when it runs again or is destroyed. Nothing else sets this, so that a bundler can tell that
 * an app without `getAbortSignal()` never gets to `abort_signal`, and leaves it out
 */
export let has_abort_signals = false;

export function set_has_abort_signals(): void {
	has_abort_signals = true;
}

/**
 * Whether any `<select>` was given a `defaultValue`. Only `set_default_select_value` does that,
 * so in an app that never calls it, a bundler drops what `init_select` does for defaults
 */
export let has_default_values = false;

export function set_has_default_values(): void {
	has_default_values = true;
}

/**
 * Whether anything has made a key for an attachment: `createAttachmentKey`, which is also what
 * the compiler emits for `{@attach ...}` on a component. Nothing else sets this, so that a bundler
 * can tell that an app without either never has an attachment in a spread to look for
 */
export let has_attachment_keys = false;

export function set_has_attachment_keys(): void {
	has_attachment_keys = true;
}

/**
 * Whether the app has a `<selectedcontent>` in a template. Compiled code calls `selectedcontent`
 * for each, which sets this, so that a bundler can tell that an app without one has no changes
 * to a `<selectedcontent>` for `init_select` to tell apart from changes to the options
 */
export let has_selectedcontent = false;

export function set_has_selectedcontent(): void {
	has_selectedcontent = true;
}

/** Whether `flushSync` is running. Nothing but `flushSync` sets this */
export let is_flushing_sync = false;

export function set_is_flushing_sync(value: boolean): void {
	is_flushing_sync = value;
}

/**
 * Use this variable to guard everything related to hydration code so it can be treeshaken out
 * if the user doesn't use the `hydrate` method and these code paths are therefore not needed.
 */
export let hydrating = false;

/**
 * Sets `hydrating`. It does nothing until `hydrate` has called `enable_hydration`, and before that
 * there is nothing for it to do: only `hydrate` turns `hydrating` on.
 *
 * The blocks switch `hydrating` off and on again in code that is itself behind `hydrating`. If
 * that code wrote the variable, a bundler could only drop it by assuming first that it never runs.
 * Rollup does, oxc does not. This way the one function that writes `hydrating` is only in the
 * bundle of an app that calls `hydrate`.
 */
export let set_hydrating: (value: boolean) => void = () => {};

export function enable_hydration(): void {
	set_hydrating = (value) => {
		hydrating = value;
	};
}
