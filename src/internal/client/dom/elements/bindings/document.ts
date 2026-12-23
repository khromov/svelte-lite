import { listen, without_reactive_context } from './shared.ts';
import { listen_to_window_focus } from './window.ts';

export function bind_active_element(update: (active_element: Element | null) => void): void {
	listen(document, ['focusin', 'focusout'], (event) => {
		if (event && event.type === 'focusout' && (event as FocusEvent).relatedTarget) {
			// Wait for focusin to avoid temporarily resetting to `document.body`.
			return;
		}

		// Removing the focused element fires `focusout` while an effect is running
		without_reactive_context(() => update(document.activeElement));
	});
}

export function bind_document_focused(set: (focused: boolean) => void): void {
	listen_to_window_focus(['focus', 'blur'], () => document.hasFocus(), set);
}

export function bind_body_focused(set: (focused: boolean) => void): void {
	// Moving focus between the body and an iframe can fire only window blur/focus.
	var update = listen_to_window_focus(
		['focus', 'blur'],
		() => {
			var active = document.activeElement;
			// Chrome can retain the iframe as activeElement when the window loses focus.
			return active === document.body || (active?.nodeName === 'IFRAME' && !document.hasFocus());
		},
		set,
		false
	);

	bind_active_element(update);
}
