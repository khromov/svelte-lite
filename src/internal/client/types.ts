import type { Store } from '../shared/types.ts';
import type { STATE_SYMBOL } from './constants.ts';
import type { Effect, Source, Value } from './reactivity/types.ts';

declare global {
	interface Window {
		__svelte?: {
			/** hydratables */
			h?: Map<string, unknown>;
		};
	}
}

type EventCallback = (event: Event) => boolean;
export type EventCallbackMap = Record<string, EventCallback | EventCallback[]>;

// For all the core internal objects, we use single-character property strings.
// This not only reduces code-size and parsing, but it also improves the performance
// when the JS VM JITs the code.

export type ComponentContext = {
	/** parent */
	p: null | ComponentContext;
	/** context */
	c: null | Map<unknown, unknown>;
	/** deferred effects */
	e: null | Array<() => void | (() => void)>;
	/** True if initialized, i.e. pop() ran */
	i: boolean;
	/**
	 * The parent effect of this component
	 * TODO 6.0 this is used to control `bind:this` timing that might change,
	 * in which case we can remove this property
	 */
	r: Effect;
	/**
	 * dev mode only: the component function
	 */
	function?: any;
};

export type Equals = (this: Pick<Value, 'v'>, value: unknown) => boolean;

export type TemplateNode = Text | Element | Comment;

export type Dom = TemplateNode | TemplateNode[];

export type EachOutroGroup = {
	pending: Set<Effect>;
	done: Set<Effect>;
};

export type EachState = {
	/** the each block effect */
	effect: Effect;
	/** flags */
	flags: number;
	/** a key -> item lookup */
	items: Map<any, EachItem>;
	/** all outro groups that this item is a part of */
	outrogroups: Set<EachOutroGroup> | null;
	/** `{:else}` effect */
	fallback: Effect | null;
};

export type EachItem = {
	/** value */
	v: Source<any> | null;
	/** index */
	i: Source<number> | null;
	/** effect */
	e: Effect;
};

export interface TransitionManager {
	/** Whether the `global` modifier was used (i.e. `transition:fade|global`) */
	is_global: boolean;
	/** Called inside `resume_effect` */
	in: () => void;
	/** Called inside `pause_effect` */
	out: (callback?: () => void) => void;
	/** Called inside `destroy_effect` */
	stop: () => void;
}

export interface AnimationManager {
	/** An element with an `animate:` directive */
	element: Element;
	/** Called during keyed each block reconciliation, before updates */
	measure: () => void;
	/** Called during keyed each block reconciliation, after updates — this triggers the animation */
	apply: () => void;
	/**
	 * Take note of the size and the styles that the element has before it leaves the flow. Only
	 * reads, and has to run for all of the items before `set_position` runs for any of them
	 */
	capture_size: () => void;
	/** Take the element out of the flow with the size it had, so that siblings can move. Only writes */
	set_position: () => void;
	/** Move the element back to where it was when it was measured, now that it has left the flow */
	set_transform: () => void;
	/** Unfix the element position if the outro is aborted */
	unfix: () => void;
}

export interface Animation {
	/** Abort the animation */
	abort: () => void;
	/** Allow the animation to continue running, but remove any callback. This prevents the removal of an outroing block if the corresponding intro has a `delay` */
	deactivate: () => void;
	/** Resets an animation to its starting state, if it uses `tick`. Exposed as a separate method so that an aborted `out:` can still reset even if the `outro` had already completed */
	reset: () => void;
	/** Get the `t` value (between `0` and `1`) of the animation, so that its counterpart can start from the right place */
	t: () => number;
}

export type TransitionFn<P> = (
	element: Element,
	props: P,
	options: { direction?: 'in' | 'out' | 'both' }
) => AnimationConfig | ((options: { direction?: 'in' | 'out' }) => AnimationConfig);

export type AnimateFn<P> = (
	element: Element,
	rects: { from: DOMRect; to: DOMRect },
	props: P
) => AnimationConfig;

export type AnimationConfig = {
	delay?: number;
	duration?: number;
	easing?: (t: number) => number;
	css?: (t: number, u: number) => string;
	tick?: (t: number, u: number) => string;
};

export type StoreReferencesContainer = Record<
	string,
	{
		store: Store<any> | null;
		unsubscribe: Function;
		source: Source<any>;
	}
>;

export type ActionPayload<P> = { destroy?: () => void; update?: (value: P) => void };

export type Raf = {
	/** Alias for `requestAnimationFrame`, exposed in such a way that we can override in tests */
	tick: (callback: (time: DOMHighResTimeStamp) => void) => any;
	/** Alias for `performance.now()`, exposed in such a way that we can override in tests */
	now: () => number;
	/** A set of tasks that will run to completion, unless aborted */
	tasks: Set<TaskEntry>;
};

export interface Task {
	abort(): void;
	promise: Promise<void>;
}

export type TaskCallback = (now: number) => boolean | void;

export type TaskEntry = { c: TaskCallback; f: () => void };

export type ProxyStateObject<T = Record<string | symbol, any>> = T & {
	[STATE_SYMBOL]: T;
};

export type SourceLocation =
	| [line: number, column: number]
	| [line: number, column: number, SourceLocation[]];

export interface DevStackEntry {
	file: string;
	type: 'component' | 'if' | 'each' | 'await' | 'key' | 'render';
	line: number;
	column: number;
	parent: DevStackEntry | null;
	componentTag?: string;
	/** The source text of the `{@render}` callee, e.g. `children` or `props.row` */
	snippetName?: string;
}

export type * from './reactivity/types.ts';
