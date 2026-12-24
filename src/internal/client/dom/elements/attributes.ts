import { DEV } from 'esm-env';
import { ATTACHMENT_KEY, NAMESPACE_HTML } from '../../../../constants.ts';
import { is_capture_event } from '../../../../utils.ts';
import { clsx, to_class } from '../../../shared/attributes.ts';
import { get_descriptor, get_prototype_of } from '../../../shared/utils.ts';
import {
	ATTRIBUTES_CACHE,
	FORM_RESET_HANDLER,
	IS_XHTML
} from '../../constants.ts';
import {
	branch,
	destroy_effect,
	effect,
	expressions,
	managed
} from '../../reactivity/effects.ts';
import {
	active_effect,
	active_reaction,
	get,
	set_active_effect,
	set_active_reaction
} from '../../runtime.ts';
import * as w from '../../warnings.ts';
import { queue_micro_task } from '../task.ts';
import {
	init_select,
	select_option,
	set_default_select_value,
	set_selected
} from './bindings/select.ts';
import { set_class } from './class.ts';
import { create_event } from './events.ts';
import { add_form_reset_listener } from './misc.ts';
import { set_style } from './style.ts';
import { set_attribute as set_attribute_op } from '../operations.ts';
import { has_attachment_keys, hydrating, set_hydrating } from '../../flags.ts';

/**
 * What a spread is given: attributes by name, plus `CLASS`, `STYLE` and attachments
 * (`createAttachmentKey()`) by symbol
 */
type Attributes = Record<string | symbol, any>;

/**
 * `CLASS`, once it exists. Compiled code is the only thing that refers to `CLASS`, and only for
 * an element that has both a spread and `class:` directives. In an app without one, a bundler
 * drops `CLASS`, which is marked as pure for that, so that this is never assigned and what
 * `attribute_effect` does for the directives goes too
 */
let class_key: symbol | undefined;

/** The key the compiler puts the `class:` directives of an element with a spread under */
export const CLASS = /* @__PURE__ */ (() => (class_key = Symbol(DEV ? 'class' : '')))();

/** `STYLE`, once it exists. As `class_key`, for an element with a spread and `style:` directives */
let style_key: symbol | undefined;

/** The key the compiler puts the `style:` directives of an element with a spread under */
export const STYLE = /* @__PURE__ */ (() => (style_key = Symbol(DEV ? 'style' : '')))();

const LINK_TAG = IS_XHTML ? 'link' : 'LINK';

/**
 * The value/checked attribute in the template actually corresponds to the defaultValue property, so we need
 * to remove it upon hydration to avoid a bug when someone resets the form value.
 */
export function remove_input_defaults(input: HTMLInputElement): void {
	if (!hydrating) return;

	var already_removed = false;

	// We try and remove the default attributes later, rather than sync during hydration.
	// Doing it sync during hydration has a negative impact on performance, but deferring the
	// work in an idle task alleviates this greatly. If a form reset event comes in before
	// the idle callback, then we ensure the input defaults are cleared just before.
	var remove_defaults = () => {
		if (already_removed) return;
		already_removed = true;

		// Remove the attributes but preserve the values
		if (input.hasAttribute('value')) {
			var value = input.value;
			set_attribute(input, 'value', null);
			input.value = value;
		}

		if (input.hasAttribute('checked')) {
			var checked = input.checked;
			set_attribute(input, 'checked', null);
			input.checked = checked;
		}
	};

	(input as any)[FORM_RESET_HANDLER] = remove_defaults;
	queue_micro_task(remove_defaults);
	add_form_reset_listener();
}

export function set_value(element: Element, value: any): void {
	var attributes = get_attributes(element);

	if (
		attributes.value ===
			(attributes.value =
				// treat null and undefined the same for the initial value
				value ?? undefined) ||
		// Only skip when `value` is a string (e.g. `<input>` / `<textarea>`): numeric
		// getters like `progress.value` and `meter.value` return a clamped number (or `0`
		// when unset), so `element.value === value` can match even when the underlying
		// attribute is stale or missing.
		(typeof value === 'string' && (element as any).value === value)
	) {
		return;
	}

	(element as any).value = value ?? '';
}

export function set_checked(element: Element, checked: boolean): void {
	var attributes = get_attributes(element);

	if (
		attributes.checked ===
		(attributes.checked =
			// treat null and undefined the same for the initial value
			checked ?? undefined)
	) {
		return;
	}

	(element as any).checked = checked;
}

export function set_multiple(select: HTMLSelectElement, value: any): void {
	var multiple = typeof value === 'string' || !!value;
	var attributes = get_attributes(select);
	if (attributes.multiple === multiple) return;

	var initial = hydrating ? false : attributes.multiple === undefined;
	attributes.multiple = multiple;

	if (select.multiple === multiple) return;

	// Removing `multiple` can keep the first selection, whereas parsing a
	// single select keeps the last. Only reconcile this on initial creation.
	var options = initial && !multiple ? select.selectedOptions : null;
	var last = options && options.length > 1 ? options[options.length - 1] : null;
	select.multiple = multiple;

	if (last && !last.selected) {
		// Don't dirty the option — a subsequent defaultValue must still win.
		last.defaultSelected = false;
		last.defaultSelected = true;
	}
}

/**
 * Applies the default checked property without influencing the current checked property.
 */
export function set_default_checked(element: HTMLInputElement, checked: boolean): void {
	const existing_value = element.checked;
	element.defaultChecked = checked;
	element.checked = existing_value;
}

/**
 * Applies the default value property without influencing the current value property.
 */
export function set_default_value(
	element: HTMLInputElement | HTMLTextAreaElement,
	value: string
): void {
	const existing_value = element.value;
	element.defaultValue = value;
	element.value = existing_value;
}

export function set_attribute(
	element: Element,
	attribute: string,
	value: any,
	skip_warning?: boolean
): void {
	var attributes = get_attributes(element);

	if (hydrating) {
		attributes[attribute] = element.getAttribute(attribute);

		if (
			attribute === 'src' ||
			attribute === 'srcset' ||
			(attribute === 'href' && element.nodeName === LINK_TAG)
		) {
			if (!skip_warning) {
				check_src_in_dev_hydration(element, attribute, value ?? '');
			}

			// If we reset these attributes, they would result in another network request, which we want to avoid.
			// We assume they are the same between client and server as checking if they are equal is expensive
			// (we can't just compare the strings as they can be different between client and server but result in the
			// same url, so we would need to create hidden anchor elements to compare them)
			return;
		}
	}

	var previous = attributes[attribute];
	if (previous === (attributes[attribute] = value)) return;

	if (value == null) {
		element.removeAttribute(attribute);
	} else if (typeof value !== 'string' && has_setter(element, attribute)) {
		(element as any)[attribute] = value;
	} else if (
		// while hydrating, skip a number or boolean whose string the server already rendered
		!(
			hydrating &&
			(typeof value === 'number' || typeof value === 'boolean') &&
			previous === String(value)
		)
	) {
		// (Svelte looks for `xlink:` in the name here and sets such an attribute in its namespace.
		// The compiler has `set_xlink_attribute` called for those, so only what gets a name at
		// runtime has to look: a spread and a custom element)
		element.setAttribute(attribute, value);
	}
}

export function set_xlink_attribute(dom: Element, attribute: string, value: string): void {
	dom.setAttributeNS('http://www.w3.org/1999/xlink', attribute, value);
}

/** `set_attribute` for a name that is only known at runtime, which can be `xlink:href` */
function set_attribute_or_xlink(
	element: Element,
	attribute: string,
	value: any,
	skip_warning?: boolean
): void {
	if (attribute.startsWith('xlink:') && value != null) {
		set_xlink_attribute(element, attribute, value);
	} else {
		set_attribute(element, attribute, value, skip_warning);
	}
}

export function set_custom_element_data(node: HTMLElement, prop: string, value: any): void {
	// We need to ensure that setting custom element props, which can
	// invoke lifecycle methods on other custom elements, does not also
	// associate those lifecycle methods with the current active reaction
	// or effect
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;

	// If we're hydrating but the custom element is from Svelte, and it already scaffolded,
	// then it might run block logic in hydration mode, which we have to prevent.
	let was_hydrating = !!hydrating;
	if (hydrating) {
		set_hydrating(false);
	}

	set_active_reaction(null);
	set_active_effect(null);

	try {
		if (
			// `style` should use `set_attribute` rather than the setter
			prop !== 'style' &&
			// Don't compute setters for custom elements while they aren't registered yet,
			// because during their upgrade/instantiation they might add more setters.
			// Instead, fall back to a simple "an object, then set as property" heuristic.
			// customElements may not be available in browser extension contexts
			(!customElements ||
			customElements.get(node.getAttribute('is') || node.nodeName.toLowerCase())
				? has_setter(node, prop)
				: value && typeof value === 'object')
		) {
			(node as any)[prop] = value;
		} else {
			// We did getters etc checks already, stringify before passing to set_attribute
			// to ensure it doesn't invoke the same logic again, and potentially populating
			// the setters cache too early.
			set_attribute_or_xlink(node, prop, value == null ? value : String(value));
		}
	} finally {
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
		if (was_hydrating) {
			set_hydrating(true);
		}
	}
}

/**
 * Spreads attributes onto a DOM element.
 * A key is an event handler (`on...`), a property (if the element has a setter for it and the
 * value is not a string) or an attribute, and `null` or `undefined` removes the attribute.
 * Of the keys, `class`, `style` and `value` are treated differently. `class` can be an object or
 * an array, has the hash that scopes the component's styles added and is merged with the `class:`
 * directives of the element, and `style` is merged with its `style:` directives, as on an element
 * without a spread.
 * On an HTML element a key is matched in lower case, and as the property that goes by another
 * name where there is one: `readonly`, `readOnly` and `READONLY` are all the `readOnly` property.
 * Elsewhere (SVG, MathML) it is used as it is written.
 * Of the elements, `<select>` and `<option>` are treated differently: the `value` and
 * `defaultValue` of a select are for its options, which `select_from_spread` sees to, an option
 * has '' for a value that is `null` or `undefined`, and its `selected` is the attribute.
 * An `<input>` and a custom element are like any other element, apart from `defaultValue` and
 * `defaultChecked`, which are properties of an input
 *
 * `async` and `blockers` only have content with `experimental.async`, which svelte-lite leaves
 * out, and `should_remove_defaults` asks for something a spread does not do here. They are in
 * the signature because the compiler passes the arguments after them by position.
 */
export function attribute_effect(
	element: Element & ElementCSSInlineStyle,
	fn: (...expressions: any) => Attributes,
	sync?: Array<() => any>,
	async?: unknown,
	blockers?: unknown,
	css_hash?: string,
	should_remove_defaults?: boolean,
	skip_warning?: boolean
): void {
	// only with expressions to memoize, so that an app whose spreads have none, and which has
	// no other use for deriveds, does not get them from here
	var values = sync && expressions(sync);

	/** What the element was given the last time, by key */
	var current: Attributes = {};

	/** The listeners by key, and the effects of attachments by symbol */
	var attached: Record<string | symbol, any> = {};

	/** The `defaultValue` and the `defaultChecked` that the element was given */
	var defaults: Record<string, any> = {};

	var is_html = element.namespaceURI === NAMESPACE_HTML;

	// Nothing in compiled code says that the element of a spread is a `<select>`, so every app
	// with a spread has what follows from this. (`localName` is in lower case in an XHTML
	// document too, where `nodeName` is not in upper case)
	var is_select = is_html && element.localName === 'select';
	var is_option = is_html && element.localName === 'option';
	var select = element as unknown as HTMLSelectElement;
	var mounted = false;

	managed(() => {
		var next = values ? fn(...values.map(get)) : fn();

		for (var removed in current) {
			if (!(removed in next)) next[removed] = null;
		}

		var classes = class_key && next[class_key];
		var styles = style_key && next[style_key];

		if (next.class) {
			next.class = clsx(next.class);
		} else if (css_hash || classes) {
			next.class = null; /* so that the loop gets to `class` */
		}

		if (styles) {
			next.style ??= null; /* so that the loop gets to `style` */
		}

		// The template includes `multiple` even when the spread omits it, so that parsing it selects
		// all the options that are `selected`. Without it the last of them is the one to stay
		// selected, where turning `multiple` off keeps the first. Only when the select is created
		if (is_select) next.multiple ??= false;
		var last = hydrating || !is_select || mounted ? undefined : [...select.selectedOptions].pop();

		// since key is captured we use const
		for (const key in next) {
			// let instead of var because referenced in a closure
			let value = next[key];

			var prefix = key[0] + key[1]; // this is faster than key.slice(0, 2)
			if (prefix === '$$') continue;

			if (key === 'class') {
				if (classes) {
					set_class(element, is_html, value, css_hash, current[class_key!], classes);
					continue;
				}

				// Without directives there is nothing to toggle, and the string with the hash in it
				// is an attribute like any other: `null`, which is what '' gives, removes it
				value = to_class(value, css_hash);
			}

			// Without directives there is nothing to merge, and `style` is assigned as the string
			// it is, further down
			if (key === 'style' && styles) {
				set_style(element, value, current[style_key!], styles);
				continue;
			}

			// Removing the `value` attribute of an `<option>` makes its text its value, and
			// setting it to `null` or `undefined` gives the string "null" or "undefined". An
			// option without a spread gets '' for those, and so does this one
			if (key === 'value' && is_option) value ??= '';

			var prev = current[key];

			// Skip if value is unchanged, unless it's `undefined` and the element still has the attribute
			if (value === prev && !(value === undefined && element.hasAttribute(key))) {
				continue;
			}

			current[key] = value;

			// omit event handler attributes regardless of casing, matching SSR
			if (prefix !== 'on' && key.length > 2 && prefix.toLowerCase() === 'on') continue;

			if (prefix === 'on') {
				// One listener per key, which calls the handler of the moment. Svelte removes it when
				// there is no handler anymore. Here it stays, and does nothing until there is one
				// again. (It is not replaced when the handler changes in Svelte either: an event
				// could be "swallowed", as the browser seems to not know yet that a new one exists
				// https://github.com/sveltejs/svelte/issues/11903)
				if (value != null && !attached[key]) {
					var event_name = key.slice(2);
					var capture = is_capture_event(event_name);

					attached[key] = create_event(
						capture ? event_name.slice(0, -7) : event_name,
						element,
						function (this: Element, ...args: unknown[]) {
							current[key]?.apply(this, args);
						},
						{ capture }
					);
				}
			} else if (key === 'selected' && is_option) {
				set_selected(element as HTMLOptionElement, value);
			} else {
				// `{ readonly: false }` has to end up as the `readOnly` property: as an attribute it
				// would be `readonly="false"`, which is read-only
				var name = is_html ? get_property_name(element, key, value) : key;

				// A select's default value is represented by selected options, not a property.
				if (is_select && name === 'defaultValue') continue;

				// The value as it was given, which need not be a string. `bind:group` compares with
				// that of an input, a `<select bind:value>` with that of its options, and
				// `init_select` selects by a select's own again when its options change. Other
				// elements are left alone: a custom element may keep something of its own there
				if (key === 'value' && (is_select || is_option || element.localName === 'input')) {
					(element as any).__value = value;
				}

				var is_string = typeof value === 'string';

				if (name === 'defaultValue' || name === 'defaultChecked') {
					// Properties whatever the value is: there are no attributes of these names. (Svelte
					// assigns `null` and `undefined` too, which an input shows as text)
					(element as any)[name] = defaults[name] = value ?? '';
				} else if (value == null) {
					// The attributes `value` and `checked` are what `defaultValue` and `defaultChecked`
					// set, so they stay if the spread has those
					if (
						!(name === 'value' && defaults.defaultValue) &&
						!(name === 'checked' && defaults.defaultChecked)
					) {
						element.removeAttribute(key);
					}
				} else if (
					// `style` goes through its setter also as a string, because a content security
					// policy can forbid the attribute. So does `value`, because the attribute of an
					// input is only where it starts. (The `value` of an option is its attribute)
					(!is_string || key === 'style' || (key === 'value' && !is_option)) &&
					has_setter(element, name)
				) {
					// a string that the element has as its `value` already is not assigned again:
					// `1e` typed into a number input reads as '', and assigning '' would clear it. The
					// first one is, for a `defaultValue` that comes later not to take its place
					if (!is_string || prev == null || (element as any)[key] !== value) {
						(element as any)[name] = value;
					}
				} else if (typeof value !== 'function') {
					// (`set_attribute` leaves what the server rendered where it can. Once the app is
					// running, `current` knows what the element has, and the cache of `set_attribute`
					// would only repeat that)
					(hydrating ? set_attribute_or_xlink : set_attribute_op)(element, name, value, skip_warning);
				}
			}
		}

		if (is_select) {
			if (last) {
				// This does not dirty the option: a subsequent `defaultValue` must still win
				last.defaultSelected = false;
				last.defaultSelected = true;
			}

			// (the first time, the options are not there yet: see below)
			if (mounted) select_from_spread(select, next);
			mounted = true;
		}

		// the directives, for the next time
		if (class_key) current[class_key] = classes;
		if (style_key) current[style_key] = styles;

		// An attachment arrives under a `createAttachmentKey()` symbol: `{@attach ...}` on a
		// component that spreads its props onto the element, or an object made to be spread,
		// such as SvelteKit's remote `form()`. Each runs until it is replaced or goes away.
		// (Only in an app that makes such a key, see `has_attachment_keys`)
		if (has_attachment_keys) {
			for (let symbol of Object.getOwnPropertySymbols({ ...current, ...next })) {
				let attachment = next[symbol];

				if (symbol.description === ATTACHMENT_KEY && attachment !== current[symbol]) {
					if (attached[symbol]) destroy_effect(attached[symbol]);

					// (what `attach` does for an attachment that does not change)
					attached[symbol] = attachment && branch(() => void effect(() => attachment(element)));
					current[symbol] = attachment;
				}
			}
		}
	});

	if (is_select) {
		// In an effect, so that it runs when the options, which are the children of the select
		// and come after its attributes, are in place. Compiled code leaves `init_select` to
		// the spread, also for a `bind:value` on the select
		effect(() => {
			select_from_spread(select, current, true);
			init_select(select);
		});
	}
}

/**
 * Selects the options that the `value` of a spread on a `<select>` asks for, and marks the ones
 * its `defaultValue` asks for, which a form reset goes back to. When `mounting`, a select
 * without a `value` keeps the selection it has
 */
function select_from_spread(select: HTMLSelectElement, attrs: Attributes, mounting?: boolean) {
	if ('defaultValue' in attrs) {
		set_default_select_value(select, attrs.defaultValue);
	}

	if (mounting || 'value' in attrs) {
		select_option(select, attrs.value, mounting);
	}
}

function get_attributes(element: Element): Attributes {
	return ((element as any)[ATTRIBUTES_CACHE] ??= {});
}

/**
 * The property that `key` stands for on an HTML element, in whatever case it is written:
 * `readonly` is `readOnly`. Svelte has a list of the twelve names that it knows this of. Here a
 * name with a capital in it is looked for among the properties that only this kind of element
 * has, and only for a boolean or an object, which is what the twelve are for: `readonly={false}`
 * as an attribute would be `readonly="false"`, which is read-only, and `srcObject` has no attribute.
 * `defaultValue` and `defaultChecked` have no attribute either, so they are known by name
 */
function get_property_name(element: Element, key: string, value: unknown): string {
	var name = key.toLowerCase();

	// (these two are properties for a string as well: there are no attributes of these names)
	if (name === 'defaultvalue') return 'defaultValue';
	if (name === 'defaultchecked') return 'defaultChecked';

	if (!has_setter(element, name) && (typeof value === 'boolean' || typeof value === 'object')) {
		for (var proto = element; proto !== HTMLElement.prototype; proto = get_prototype_of(proto)) {
			for (var property of Object.keys(proto)) {
				if (property.toLowerCase() === name) return property;
			}
		}
	}

	return name;
}

/**
 * Whether `key` is a property of the element that can be assigned. Svelte collects these once per
 * kind of element. Looking one up takes well under a microsecond, for a value that is not a
 * string and that changed, and there is no cache to keep right for custom elements, which can
 * gain setters when they upgrade
 */
function has_setter(element: Element, key: string): boolean {
	// better safe than sorry, we don't want spread attributes to mess with HTML content
	if (key === 'innerHTML' || key === 'textContent' || key === 'innerText') return false;

	// Stop at Element, from there on there's only unnecessary (and dangerous, like innerHTML) setters we're not interested in
	for (var proto = element; proto !== Element.prototype; proto = get_prototype_of(proto)) {
		if (get_descriptor(proto, key)?.set) return true;
	}

	return false;
}

function check_src_in_dev_hydration(element: any, attribute: string, value: string) {
	if (!DEV) return;
	if (attribute === 'srcset' && srcset_url_equal(element, value)) return;
	if (src_url_equal(element.getAttribute(attribute) ?? '', value)) return;

	w.hydration_attribute_changed(
		attribute,
		element.outerHTML.replace(element.innerHTML, element.innerHTML && '...'),
		String(value)
	);
}

function src_url_equal(element_src: string, url: string): boolean {
	if (element_src === url) return true;
	return new URL(element_src, document.baseURI).href === new URL(url, document.baseURI).href;
}

function split_srcset(srcset: string) {
	return srcset.split(',').map((src) => src.trim().split(' ').filter(Boolean));
}

function srcset_url_equal(element: HTMLSourceElement | HTMLImageElement, srcset: string): boolean {
	var element_urls = split_srcset(element.srcset);
	var urls = split_srcset(srcset);

	return (
		urls.length === element_urls.length &&
		urls.every(
			([url, width], i) =>
				width === element_urls[i][1] &&
				// We need to test both ways because Vite will create an a full URL with
				// `new URL(asset, import.meta.url).href` for the client when `base: './'`, and the
				// relative URLs inside srcset are not automatically resolved to absolute URLs by
				// browsers (in contrast to img.src). This means both SSR and DOM code could
				// contain relative or absolute URLs.
				(src_url_equal(element_urls[i][0], url) || src_url_equal(url, element_urls[i][0]))
		)
	);
}
