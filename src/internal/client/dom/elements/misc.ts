import { FORM_RESET_HANDLER } from '../../constants.ts';
import { clear_text_content, get_first_child } from '../operations.ts';
import { queue_micro_task } from '../task.ts';
import { hydrating } from '../../flags.ts';

export function autofocus(dom: HTMLElement, value: boolean): void {
	if (value) {
		const body = document.body;
		dom.autofocus = true;

		queue_micro_task(() => {
			if (document.activeElement === body) {
				dom.focus();
			}
		});
	}
}

/**
 * The child of a textarea actually corresponds to the defaultValue property, so we need
 * to remove it upon hydration to avoid a bug when someone resets the form value.
 */
export function remove_textarea_child(dom: HTMLTextAreaElement): void {
	if (hydrating && get_first_child(dom) !== null) {
		clear_text_content(dom);
	}
}

export function add_form_reset_listener(): void {
	// (a second call does nothing: it is the same function, and so the same listener.)
	// In the capture phase to guarantee we get noticed of it (no possibility of stopPropagation)
	document.addEventListener('reset', on_form_reset, true);
}

function on_form_reset(event: Event): void {
	if (event.target instanceof HTMLFormElement) {
		// Needs to happen one tick later or else the dom properties of the form
		// elements have not updated to their reset values yet
		queueMicrotask(function callback() {
			if (event.eventPhase) {
				// Native events can run microtasks between listeners, before a later
				// listener cancels the reset. Wait until dispatch has finished.
				setTimeout(callback);
			} else if (!event.defaultPrevented) {
				// A control named `elements` can shadow the form's collection.
				for (var element of Reflect.get(HTMLFormElement.prototype, 'elements', event.target)) {
					(element as any)[FORM_RESET_HANDLER]?.();
				}
			}
		});
	}
}
