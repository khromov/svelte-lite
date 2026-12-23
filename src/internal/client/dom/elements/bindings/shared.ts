import { teardown } from '../../../reactivity/effects.ts';
import {
	active_effect,
	active_reaction,
	set_active_effect,
	set_active_reaction
} from '../../../runtime.ts';
import { get_descriptor, is_array } from '../../../../shared/utils.ts';
import { FORM_RESET_HANDLER } from '../../../constants.ts';
import { get_proxied_value, proxy } from '../../../proxy.ts';
import { add_form_reset_listener } from '../misc.ts';

/**
 * Fires the handler once immediately (unless corresponding arg is set to `false`),
 * then listens to the given events until the render effect context is destroyed
 */
export function listen(
	target: EventTarget,
	events: string[],
	handler: (event?: Event) => void,
	call_handler_immediately: boolean = true
): void {
	if (call_handler_immediately) {
		handler();
	}

	for (var name of events) {
		target.addEventListener(name, handler);
	}

	teardown(() => {
		for (var name of events) {
			target.removeEventListener(name, handler);
		}
	});
}

export function without_reactive_context<T>(fn: () => T): T {
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		return fn();
	} finally {
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}

/**
 * Listen to the given event, and then instantiate a global form reset listener if not already done,
 * to notify all bindings when the form is reset.
 *
 * Svelte takes a second handler for the reset from the bindings that need one. Here the one
 * handler of a binding does both: it is called with `true` for a reset, a tick after the
 * event, when the elements of the form have their defaults again. No reaction is running
 * then, which an event that is dispatched from an effect cannot be sure of
 *
 * The listener is a capturing one, so that it runs before a handler on the same element, which
 * has been added already if it is an attribute. That handler should see the new value, as it
 * does in Svelte, where it is delegated
 */
export function listen_to_event_and_reset_event(
	element: HTMLElement & { [FORM_RESET_HANDLER]?: () => void },
	event: string,
	handler: (is_reset?: true) => void
): void {
	element.addEventListener(event, () => without_reactive_context(handler), true);

	// The element has a reset handler already if it is a checkbox with both `bind:group` and
	// `bind:checked`, or an input that `remove_input_defaults` looks after while hydrating
	var prev = element[FORM_RESET_HANDLER];

	element[FORM_RESET_HANDLER] = () => {
		prev?.();
		handler(true);
	};

	add_form_reset_listener();
}

/**
 * A deeply reactive selection may contain proxies of the original option values
 */
export function is_selected(values: any[], value: any): boolean {
	return value !== null && typeof value === 'object'
		? values.some((item) => item === value || get_proxied_value(item) === value)
		: values.includes(value);
}

/**
 * Whether `element` has focus. Inside a shadow root, `document.activeElement`
 * is the shadow host, so ask the element's own root instead. Only a connected element's
 * root is a document or shadow root: a detached one's may be a `<form>`, whose named
 * getter can return a control called `activeElement`. Named controls can shadow the form's
 * own `isConnected` and `getRootNode` too, so read both from the prototype
 */
export function is_focused(element: Node | Window): boolean {
	return (
		get_descriptor(Node.prototype, 'isConnected')!.get!.call(element) &&
		(Node.prototype.getRootNode.call(element) as Document | ShadowRoot).activeElement === element
	);
}

/**
 * The DOM gives us the original option values on every change. Keep the proxies
 * of options that are still selected, since they may contain edits. The compiler calls this
 * where it binds a group of checkboxes or a `<select multiple>` to deeply reactive state
 */
export function proxy_selection(previous: unknown, values: any[]): any[] {
	if (is_array(previous) && values.some((value) => value !== null && typeof value === 'object')) {
		var proxies = new Map();

		for (var item of previous) {
			var original = get_proxied_value(item);
			if (original !== item) proxies.set(original, item);
		}

		for (var i = 0; i < values.length; i++) {
			values[i] = proxies.get(values[i]) ?? values[i];
		}
	}

	return proxy(values);
}
