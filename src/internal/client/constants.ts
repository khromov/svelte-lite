import { DEV } from 'esm-env';

// The flags of signals and effects, in `f`. The names and what they mean are Svelte's. The bits are
// not: the ones that most code tests have the low numbers, which are the short ones in a bundle
// (`f&1` for `CLEAN`, where it was `f&1024`). Nothing outside the runtime sees the numbers.

// General flags
export const DERIVED = 1 << 5;
export const EFFECT = 1 << 8;
/**
 * An effect that does not destroy its child effects when it reruns.
 * Runs as part of render effects, i.e. not eagerly as part of tree traversal or effect flushing.
 */
export const MANAGED_EFFECT = 1 << 17;
/**
 * An effect that does not destroy its child effects when it reruns (like MANAGED_EFFECT).
 * Runs eagerly as part of tree traversal or effect flushing.
 */
export const BLOCK_EFFECT = 1 << 6;
export const BRANCH_EFFECT = 1 << 4;
export const ROOT_EFFECT = 1 << 9;
export const BOUNDARY_EFFECT = 1 << 18;
/**
 * Set on the effect that `pause_effect` was called on, i.e. the root of a paused subtree,
 * as opposed to its descendants which are merely `INERT`. This allows `resume_effect` on
 * an ancestor to skip subtrees that were paused for their own reasons (such as a block
 * whose condition is still false) rather than resurrecting them.
 */
export const PAUSED = 1 << 19;
/**
 * Indicates that a reaction is connected to an effect root — either it is an effect,
 * or it is a derived that is depended on by at least one effect. If a derived has
 * no dependents, we can disconnect it from the graph, allowing it to either be
 * GC'd or reconnected later if an effect comes to depend on it again
 */
export const CONNECTED = 1 << 7;
export const CLEAN = 1 << 0;
export const DIRTY = 1 << 1;
export const MAYBE_DIRTY = 1 << 2;
export const INERT = 1 << 11;
export const DESTROYED = 1 << 3;
/** Set once a reaction has run for the first time */
export const REACTION_RAN = 1 << 10;
/** Effect is in the process of getting destroyed. Can be observed in child teardown functions */
export const DESTROYING = 1 << 16;

// Flags exclusive to effects
/**
 * 'Transparent' effects do not create a transition boundary.
 * This is on a block effect 99% of the time but may also be on a branch effect if its parent block effect was pruned
 */
export const EFFECT_TRANSPARENT = 1 << 14;
export const EAGER_EFFECT = 1 << 22;
export const EFFECT_PRESERVED = 1 << 13;
/**
 * An item of an each block that was created by a later run, until it is moved into place.
 * (Svelte gives this the bit of `DESTROYING`. One is free here)
 */
export const EFFECT_OFFSCREEN = 1 << 21;

/**
 * An effect that renders nothing itself and has to see the DOM up to date: what calls the `update`
 * of an action. It runs before the `$effect`s, when all that renders has run
 */
export const EFFECT_POST_COMMIT = 1 << 20;

/** Set while a reaction is running */
export const REACTION_IS_UPDATING = 1 << 15;
/**
 * The value or error of an `{#await}` block, which `$inspect.trace` reports as `$derived`.
 * Only set in dev mode
 */
export const ASYNC = 1 << 23;

/** The value of a derived is the error that its last run threw, which `get` throws again */
export const ERROR_VALUE = 1 << 12;

export const STATE_SYMBOL = Symbol(DEV ? '$state' : '');
/** Marks component export objects, so that `proxy(...)` leaves them untouched */
export const COMPONENT_SYMBOL = Symbol(DEV ? 'component' : '');
/**
 * Marks the props of the component of a custom element as the props it was mounted with,
 * despite its name: in Svelte, it is also for legacy mode, which svelte-lite leaves out
 */
export const LEGACY_PROPS = Symbol(DEV ? 'legacy props' : '');
export const PROXY_PATH_SYMBOL = Symbol(DEV ? 'proxy path' : '');
export const ATTRIBUTES_CACHE = Symbol(DEV ? 'attributes' : '');
export const CLASS_CACHE = Symbol(DEV ? 'class' : '');
export const STYLE_CACHE = Symbol(DEV ? 'style' : '');
export const TEXT_CACHE = Symbol(DEV ? 'text' : '');
export const FORM_RESET_HANDLER = Symbol(DEV ? 'form reset' : '');
/** An anchor might change, via this symbol on the original anchor we can tell HMR about the updated anchor */
export const HMR_ANCHOR = Symbol(DEV ? 'hmr anchor' : '');

/**
 * allow users to ignore aborted signal errors if `reason.name === 'StaleReactionError`
 * (marked as pure for oxc, which otherwise keeps it in an app without `getAbortSignal()`)
 */
export const STALE_REACTION = /* @__PURE__ */ new (class StaleReactionError extends Error {
	name = 'StaleReactionError';
	message = 'The reaction that called `getAbortSignal()` was re-run or destroyed';
})();

// (a call, so that the comment covers all of it. In front of `.includes()` it covered that call
// alone, and oxc kept the reads of `document` before it in every app)
export const IS_XHTML = /* @__PURE__ */ is_xhtml();

function is_xhtml(): boolean {
	return !!globalThis.document?.contentType?.includes('xml');
}

export const ELEMENT_NODE = 1;
export const TEXT_NODE = 3;
export const COMMENT_NODE = 8;
export const DOCUMENT_FRAGMENT_NODE = 11;

/** For custom renderers, which svelte-lite leaves out. The borrowed `dom/operations` reads it */
export const CUSTOM_RENDERER_NODE_TYPE_MAP = {
	fragment: DOCUMENT_FRAGMENT_NODE,
	element: ELEMENT_NODE,
	text: TEXT_NODE,
	comment: COMMENT_NODE
} as const;
