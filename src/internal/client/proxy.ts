import type { Source } from './types.ts';
import { DEV } from 'esm-env';
import {
	active_effect,
	active_reaction,
	get,
	get_old_value,
	push_reaction_value,
	update_version
} from './runtime.ts';
import {
	array_prototype,
	get_descriptor,
	get_prototype_of,
	is_array,
	is_extensible,
	object_prototype
} from '../shared/utils.ts';
import {
	check_mutation,
	defer_eager_effects,
	flush_deferred_eager_effects,
	source,
	unchecked_increment,
	unchecked_set
} from './reactivity/sources.ts';
import { COMPONENT_SYMBOL, PROXY_PATH_SYMBOL, STATE_SYMBOL } from './constants.ts';
import { UNINITIALIZED } from '../../constants.ts';
import * as e from './errors.ts';
import { tag } from './dev/tracing.ts';
import { get_error } from '../shared/dev.ts';
import { tracing_mode_flag } from '../flags/index.ts';

// TODO move all regexes into shared module?
const regex_is_valid_identifier = /^[a-zA-Z_$][a-zA-Z_$0-9]*$/;

/**
 * @param parent_version the `update_version` of the run that the object belongs to: the sources of a property
 * that is first read later on are not associated with the reaction that is running then
 */
export function proxy<T>(value: T, parent_version = update_version): T {
	// if non-proxyable, a component instance, or already a proxy, return `value`
	if (
		typeof value !== 'object' ||
		value === null ||
		STATE_SYMBOL in value ||
		COMPONENT_SYMBOL in value
	) {
		return value;
	}

	const prototype = get_prototype_of(value);

	if (prototype !== object_prototype && prototype !== array_prototype) {
		return value;
	}

	var sources = new Map<any, Source<any>>();
	var is_proxied_array = is_array(value);

	/** A source is only the current reaction's own if the proxy was created in the same run */
	var create = <V>(v: V): Source<V> => {
		var s = source(v, stack);
		if (update_version === parent_version) push_reaction_value(s);
		return s;
	};

	var stack = DEV && tracing_mode_flag ? get_error('created at') : null;
	var version = create(0);
	var target: any = value;

	if (is_proxied_array) {
		// We need to create the length source eagerly to ensure that
		// mutations to the array are properly synced with our proxy
		sources.set('length', create((value as any[]).length));
		if (DEV) {
			target = inspectable_array(target);
		}
	}

	/** Used in dev for $inspect.trace() */
	var path = '';
	let updating = false;

	function update_path(new_path: string) {
		if (updating) return;
		updating = true;
		path = new_path;

		tag(version, `${path} version`);

		// rename all child sources and child proxies
		for (const [prop, source] of sources) {
			tag(source, get_label(path, prop));
		}
		updating = false;
	}

	/**
	 * Create the source of a property, with the value that the property has in the original (so
	 * that a teardown can still see it once it has been written to), or `UNINITIALIZED`
	 */
	var create_source = (prop: string | symbol) => {
		var descriptor = get_descriptor(value, prop);
		var v = descriptor?.writable ? descriptor.value : UNINITIALIZED;
		var s = create(v);

		try {
			s.v = proxy(v, parent_version);
		} catch {
			// An opaque value (e.g. a revoked Proxy) must not prevent replacing or deleting it.
		}

		if (DEV) {
			tag(s, get_label(path, prop));
		}

		sources.set(prop, s);
		return s;
	};

	/**
	 * The source of a property that one of the traps reads, which is created if there is none and
	 * the property is one to track:
	 * - A property of the object itself that can be written, or one that is nowhere, which a later
	 *   assignment can add. `get` tracks these wherever it is called. The other two only do inside
	 *   an effect or a reaction, so that elsewhere `in` and `Object.hasOwn` leave no trace.
	 * - A property that is only inherited, which a later assignment can shadow. Only in a
	 *   reaction, and not for `in`, whose answer cannot change.
	 * @param trap 0 for `get`, 1 for `getOwnPropertyDescriptor`, 2 for `has`
	 */
	var track = (prop: string | symbol, trap: number) => {
		var s = sources.get(prop);

		if (s === undefined) {
			var descriptor = get_descriptor(value, prop);

			if (
				(descriptor ? descriptor.writable : !(prop in value))
					? !trap || active_effect !== null || active_reaction !== null
					: !descriptor && trap < 2 && active_reaction !== null
			) {
				s = create_source(prop);
			}
		}

		return s;
	};

	return new Proxy(target, {
		defineProperty(_, prop, descriptor) {
			if (
				!('value' in descriptor) ||
				descriptor.configurable === false ||
				descriptor.enumerable === false ||
				descriptor.writable === false
			) {
				// we disallow non-basic descriptors, because unless they are applied to the
				// target object — which we avoid, so that the original stays untouched — we will
				// run afoul of the various invariants
				// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/getOwnPropertyDescriptor#invariants
				e.state_descriptors_fixed();
			}

			if (DEV) check_mutation(version);

			var s = sources.get(prop);

			if (s === undefined) {
				// (a property that is new gets the value as it is, and not a proxy of it)
				sources.set(prop, (s = create(descriptor.value)));

				if (DEV && typeof prop === 'string') {
					tag(s, get_label(path, prop));
				}
			} else {
				unchecked_set(s, proxy(descriptor.value));
			}

			return true;
		},

		deleteProperty(target, prop) {
			if (DEV) check_mutation(version);

			var s = sources.get(prop);

			if (s === undefined ? get_descriptor(target, prop) : s.v !== UNINITIALIZED) {
				unchecked_set(s ?? create_source(prop), UNINITIALIZED);
				unchecked_increment(version);
			}

			return true;
		},

		get(target, prop, receiver) {
			if (prop === STATE_SYMBOL) {
				return value;
			}

			if (DEV && prop === PROXY_PATH_SYMBOL) {
				return update_path;
			}

			var s = track(prop, 0);

			if (s !== undefined) {
				var v = get(s);
				if (v !== UNINITIALIZED) return v;

				// A deleted own property may reveal an inherited one
				target = DEV && is_proxied_array ? inspectable_prototype : prototype;
			}

			return Reflect.get(target, prop, receiver);
		},

		getOwnPropertyDescriptor(target, prop) {
			var descriptor = get_descriptor(target, prop);
			var s = track(prop, 1);

			if (s !== undefined) {
				var v = get(s);

				if (v === UNINITIALIZED) return;

				if (!(descriptor && 'value' in descriptor)) {
					descriptor = { enumerable: true, configurable: true, writable: true };
				}

				descriptor.value = v;
			}

			return descriptor;
		},

		has(target, prop) {
			if (prop === STATE_SYMBOL) {
				return true;
			}

			var s = track(prop, 2);

			return s === undefined
				? prop in target
				: get(s) !== UNINITIALIZED || prop in (prototype as object);
		},

		set(target, prop, value, receiver) {
			if (DEV) check_mutation(version);

			var s = sources.get(prop);
			var descriptor = get_descriptor(target, prop);
			var has = s === undefined ? descriptor !== undefined : s.v !== UNINITIALIZED;

			if (!has && descriptor === undefined && prop in target) {
				// Only writable data properties can be shadowed by assignment
				var inherited = get_descriptor(prototype, prop) ?? get_descriptor(object_prototype, prop);
				if (!inherited?.writable || !is_extensible(target)) return true;
			}

			// variable.length = value -> clear all signals with index >= value
			if (is_proxied_array && prop === 'length') {
				for (var i = value; i < s!.v; i += 1) {
					// If the item exists in the original, we need to create a source, else a later
					// read would result in one being created with the value of the original item
					var other_s = sources.get(i + '') ?? (i in target ? create_source(i + '') : undefined);

					if (other_s !== undefined) {
						unchecked_set(other_s, UNINITIALIZED);
					}
				}
			}

			// If we haven't yet created a source for this property, we need to ensure
			// we do so otherwise if we read it later, then the write won't be tracked and
			// the heuristics of effects will be different vs if we had read the proxied
			// object property before writing to that property.
			if (s !== undefined || !has || descriptor!.writable) {
				unchecked_set(s ?? create_source(prop), proxy(value, parent_version));
			}

			// Set the new value before updating any signals so that any listeners get the new value
			if (descriptor?.set) {
				descriptor.set.call(receiver, value);
			}

			if (!has) {
				// If we have mutated an array directly, we might need to
				// signal that length has also changed. Do it before updating metadata
				// to ensure that iterating over the array as a result of a metadata update
				// will not cause the length to be out of sync.
				if (is_proxied_array && typeof prop === 'string') {
					var ls = sources.get('length')!;

					// (a name that is not an index is `NaN` or not whole)
					if ((prop as any) % 1 === 0 && (prop as any) >= ls.v) {
						unchecked_set(ls, +prop + 1);
					}
				}

				unchecked_increment(version);
			}

			return true;
		},

		ownKeys(target) {
			get(version);

			var keys = new Set(Reflect.ownKeys(target));

			for (var [key, source] of sources) {
				// (as far as `get(source)` can tell, without tracking it: a teardown
				// sees the value from before the change)
				if ((get_old_value(source) ?? source).v !== UNINITIALIZED) keys.add(key);
				else keys.delete(key);
			}

			return [...keys];
		},

		setPrototypeOf() {
			e.state_prototype_fixed();
		}
	});
}

function get_label(path: string, prop: string | symbol): string {
	if (typeof prop === 'symbol') return `${path}[Symbol(${prop.description ?? ''})]`;
	if (regex_is_valid_identifier.test(prop)) return `${path}.${prop}`;
	return /^\d+$/.test(prop) ? `${path}[${prop}]` : `${path}['${prop}']`;
}

export function get_proxied_value(value: any): any {
	try {
		if (value !== null && typeof value === 'object' && STATE_SYMBOL in value) {
			return value[STATE_SYMBOL];
		}
	} catch {
		// the above if check can throw an error if the value in question
		// is the contentWindow of an iframe on another domain, in which
		// case we want to just return the value (because it's definitely
		// not a proxied value) so we don't break any JavaScript interacting
		// with that iframe (such as various payment companies client side
		// JavaScript libraries interacting with their iframes on the same
		// domain)
	}

	return value;
}

export function is(a: any, b: any): boolean {
	return Object.is(get_proxied_value(a), get_proxied_value(b));
}

// Keep $inspect batching when a source falls back to an inherited array method
const inspectable_prototype = DEV ? inspectable_array(array_prototype) : array_prototype;

const ARRAY_MUTATING_METHODS = new Set([
	'copyWithin',
	'fill',
	'pop',
	'push',
	'reverse',
	'shift',
	'sort',
	'splice',
	'unshift'
]);

/**
 * Wrap array mutating methods so $inspect is triggered only once and
 * to prevent logging an array in intermediate state (e.g. with an empty slot)
 */
function inspectable_array(array: any[]): any[] {
	return new Proxy(array, {
		get(target, prop, receiver) {
			var value = Reflect.get(target, prop, receiver);
			if (!ARRAY_MUTATING_METHODS.has(prop as string)) {
				return value;
			}

			return function (this: any[], ...args: any[]) {
				defer_eager_effects();
				try {
					return value.apply(this, args);
				} finally {
					flush_deferred_eager_effects();
				}
			};
		}
	});
}
