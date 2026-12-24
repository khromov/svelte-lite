import { DEV } from 'esm-env';
import { render_effect, teardown } from '../../../reactivity/effects.ts';
import { is_selected, listen_to_event_and_reset_event } from './shared.ts';
import * as e from '../../../errors.ts';
import { is } from '../../../proxy.ts';
import { queue_micro_task } from '../../task.ts';
import { hydrating } from '../../hydration.ts';
import { untrack } from '../../../runtime.ts';

/** `__value` is where compiled code and attribute spreading keep the `value` of an input, as it was given */
type Input = HTMLInputElement & { __value?: unknown };

export function bind_value(
	input: HTMLInputElement,
	get: () => unknown,
	set: (value: unknown) => void = get
): void {
	/** Whether an `input` event is being handled, and the effect below has not run since */
	var is_typing = false;

	listen_to_event_and_reset_event(input, 'input', async (is_reset) => {
		if (DEV && input.type === 'checkbox') {
			// TODO should this happen in prod too?
			e.bind_invalid_checkbox_value();
		}

		var value: any = is_reset ? input.defaultValue : input.value;
		value = is_numberlike_input(input) ? to_number(value) : value;
		is_typing = true;

		try {
			set(value);
		} finally {
			// Because `{#each ...}` blocks work by updating sources inside the flush, we need to
			// wait for it before checking to see if we should forcibly update the input and reset
			// the selection state. Svelte does that with `tick`, which brings `flushSync` with it.
			// A microtask is enough here: if `set` scheduled a flush, that is in the queue already
			await null;
			is_typing = false;
		}

		// Respect any validation in accessors
		if (value !== (value = get())) {
			var start = input.selectionStart;
			var end = input.selectionEnd;
			var length = input.value.length;

			// the value is coerced on assignment
			input.value = value ?? '';

			// Restore selection
			if (end !== null) {
				var new_length = input.value.length;
				// If cursor was at end and new input is longer, move cursor to new end
				if (start === end && end === length && new_length > length) {
					start = end = new_length;
				}
				input.selectionStart = start;
				input.selectionEnd = Math.min(end, new_length);
			}
		}
	});

	if (
		// If we are hydrating and the value has since changed,
		// then use the updated value from the input instead.
		(hydrating && input.defaultValue !== input.value) ||
		// If defaultValue is set, then value == defaultValue
		// TODO Svelte 6: remove input.value check and set to empty string?
		(untrack(get) == null && input.value)
	) {
		set(is_numberlike_input(input) ? to_number(input.value) : input.value);
	}

	render_effect(() => {
		if (DEV && input.type === 'checkbox') {
			// TODO should this happen in prod too?
			e.bind_invalid_checkbox_value();
		}

		var value = get();

		// The handler above writes what the setter made of it, and keeps the caret where it is, or
		// where the app has put it in the meantime. Writing it here would move that to the end.
		// Only once: if this runs again in the same flush, an `$effect` has changed the value
		if (is_typing) {
			is_typing = false;
			if (input === document.activeElement) return;
		}

		if (is_numberlike_input(input) && value === to_number(input.value)) {
			// handles 0 vs 00 case (see https://github.com/sveltejs/svelte/issues/9959)
			return;
		}

		if (input.type === 'date' && !value && !input.value) {
			// Handles the case where a temporarily invalid date is set (while typing, for example with a leading 0 for the day)
			// and prevents this state from clearing the other parts of the date input (see https://github.com/sveltejs/svelte/issues/7897)
			return;
		}

		// don't set the value of the input if it's the same to allow
		// minlength to work properly
		if (value !== input.value) {
			// the value is coerced on assignment
			input.value = (value ?? '') as string;
		}
	});
}

const pending = new Set<HTMLInputElement[]>();

export function bind_group(
	inputs: HTMLInputElement[],
	group_index: null | [number],
	input: Input,
	get: () => unknown,
	set: (value: unknown) => void = get
): void {
	var is_checkbox = input.type === 'checkbox';
	var binding_group: Input[] = inputs;

	// needs to be let or related code isn't treeshaken out if it's always false
	let hydration_mismatch = false;

	if (group_index !== null) {
		for (var index of group_index) {
			// inside each blocks `inputs` is nested, with one level per index
			binding_group = (binding_group as any)[index] ??= [];
		}
	}

	binding_group.push(input);

	listen_to_event_and_reset_event(input, 'change', (is_reset) => {
		var value = input.__value;

		if (is_reset) {
			// TODO better default value handling
			value = is_checkbox ? [] : null;
		} else if (is_checkbox) {
			value = get_binding_group_value(binding_group, value, input.checked);
		}

		set(value);
	});

	render_effect(() => {
		var value = get();

		// If we are hydrating and the value has since changed, then use the update value
		// from the input instead.
		if (hydrating && input.defaultChecked !== input.checked) {
			hydration_mismatch = true;
			return;
		}

		if (is_checkbox) {
			value = value || [];
			input.checked = is_selected(value as unknown[], input.__value);
		} else {
			input.checked = is(input.__value, value);
		}
	});

	teardown(() => {
		var index = binding_group.indexOf(input);

		if (index !== -1) {
			binding_group.splice(index, 1);
		}
	});

	if (!pending.has(binding_group)) {
		pending.add(binding_group);

		queue_micro_task(() => {
			// necessary to maintain binding group order in all insertion scenarios
			binding_group.sort((a, b) => (a.compareDocumentPosition(b) === 4 ? -1 : 1));
			pending.delete(binding_group);
		});
	}

	queue_micro_task(() => {
		if (hydration_mismatch) {
			var value;

			if (is_checkbox) {
				value = get_binding_group_value(binding_group, value, input.checked);
			} else {
				var hydration_input = binding_group.find((input) => input.checked);
				value = hydration_input?.__value;
			}

			set(value);
		}
	});
}

export function bind_checked(
	input: HTMLInputElement,
	get: () => unknown,
	set: (value: unknown) => void = get
): void {
	listen_to_event_and_reset_event(input, 'change', (is_reset) => {
		set(is_reset ? input.defaultChecked : input.checked);
	});

	if (
		// If we are hydrating and the value has since changed,
		// then use the update value from the input instead.
		(hydrating && input.defaultChecked !== input.checked) ||
		// If defaultChecked is set, then checked == defaultChecked
		untrack(get) == null
	) {
		set(input.checked);
	}

	render_effect(() => {
		var value = get();
		input.checked = Boolean(value);
	});
}

function get_binding_group_value<V>(group: Input[], __value: V, checked: boolean): V[] {
	var value = new Set<V>();

	for (var i = 0; i < group.length; i += 1) {
		if (group[i].checked) {
			value.add(group[i].__value as V);
		}
	}

	if (!checked) {
		value.delete(__value);
	}

	return Array.from(value);
}

function is_numberlike_input(input: HTMLInputElement): boolean {
	var type = input.type;
	return type === 'number' || type === 'range';
}

function to_number(value: string): number | null {
	return value === '' ? null : +value;
}

export function bind_files(
	input: HTMLInputElement,
	get: () => FileList | null,
	set: (value: FileList | null) => void = get
): void {
	listen_to_event_and_reset_event(input, 'change', (is_reset) => {
		// A form reset can empty the input's `FileList` in place, which is then the very
		// object the binding already holds and would not be seen as a change: give the
		// input a new, empty one instead
		if (is_reset && typeof DataTransfer === 'function') {
			input.files = new DataTransfer().files;
		}

		set(input.files);
	});

	if (
		// If we are hydrating and the value has since changed,
		// then use the updated value from the input instead.
		hydrating &&
		input.files
	) {
		set(input.files);
	}

	render_effect(() => {
		input.files = get();
	});
}
