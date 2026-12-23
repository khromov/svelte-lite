import { escape_html } from '../../escaping.ts';
import { has_own_property, is_array } from './utils.ts';

type Styles = Record<string, any>;

/**
 * `<div translate={false}>` should be rendered as `<div translate="no">` and _not_
 * `<div translate="false">`, which is equivalent to `<div translate="yes">`. There
 * may be other odd cases that need to be added to this list in future
 */
const replacements: Record<string, Map<any, string>> = {
	translate: new Map([
		[true, 'yes'],
		[false, 'no']
	])
};

export function attr<V>(name: string, value: V, is_boolean = false): string {
	// attribute hidden for values other than "until-found" behaves like a boolean attribute
	if (name === 'hidden' && value !== 'until-found') {
		is_boolean = true;
	}
	// `''` is a present boolean attribute, as it is in markup and on the client
	if (value == null || (is_boolean && !value && value !== '')) return '';
	const normalized =
		(has_own_property.call(replacements, name) && replacements[name].get(value)) || value;
	const assignment = is_boolean ? `=""` : `="${escape_html(normalized, true)}"`;
	return ` ${name}${assignment}`;
}

/**
 * Preserve Svelte's historical handling of falsy values at the top level.
 * TODO Svelte 6 revisit this, and likely turn all falsy values into the empty string
 */
export function clsx(value: any): any {
	return typeof value === 'object' ? merge_classes('', value) : (value ?? '');
}

const whitespace = /[ \t\n\r\f\v\u00a0\ufeff]+/;

/** Like the clsx package, but `false` can remove classes added earlier, even across nested arrays */
function merge_classes(classname: string, value: any): string {
	if (value) {
		if (typeof value === 'string' || typeof value === 'number') {
			classname = classname ? classname + ' ' + value : '' + value;
		} else if (is_array(value)) {
			for (var item of value) {
				classname = merge_classes(classname, item);
			}
		} else if (typeof value === 'object') {
			for (var key in value) {
				if (value[key]) {
					classname = merge_classes(classname, key);
				} else if (value[key] === false) {
					classname = remove_classes(classname, key);
				}
			}
		}
	}

	return classname;
}

/**
 * Removes every class in `names` from `classname`, each with the separator that
 * follows it, or with the preceding one for the last class
 */
function remove_classes(classname: string, names: string): string {
	var removed = new Set(names.split(whitespace));
	var is_last = false;

	classname = classname.replace(
		/([^ \t\n\r\f\v\u00a0\ufeff]+)([ \t\n\r\f\v\u00a0\ufeff]|$)/g,
		(match, name, separator) => {
			if (!removed.has(name)) return match;
			is_last = !separator;
			return '';
		}
	);

	return is_last ? classname.slice(0, -1) : classname;
}

export function to_class(
	value: any,
	hash?: string | null,
	directives?: Record<string, boolean>
): string | null {
	var classname: string = value == null ? '' : '' + value;

	if (hash) {
		classname = classname ? classname + ' ' + hash : hash;
	}

	if (directives) {
		for (var key of Object.keys(directives)) {
			if (directives[key]) {
				classname = classname ? classname + ' ' + key : key;
			} else if (classname.includes(key)) {
				classname = remove_classes(classname, key);
			}
		}
	}

	return classname === '' ? null : classname;
}

function append_styles(styles: Styles, important = false) {
	var separator = important ? ' !important;' : ';';
	var css = '';

	for (var key of Object.keys(styles)) {
		var value = styles[key];
		if (value != null && value !== '') {
			css += ' ' + key + ': ' + value + separator;
		}
	}

	return css;
}

function to_css_name(name: string): string {
	if (name[0] !== '-' || name[1] !== '-') {
		return name.toLowerCase();
	}
	return name;
}

export function to_style(value: any, styles?: Styles | [Styles, Styles]): string | null {
	if (styles) {
		var new_style = '';

		var normal_styles: Styles | undefined;
		var important_styles: Styles | undefined;

		if (Array.isArray(styles)) {
			normal_styles = styles[0];
			important_styles = styles[1];
		} else {
			normal_styles = styles;
		}

		if (value) {
			value = String(value).trim();

			var in_str: boolean | '"' | "'" = false;
			var in_apo = 0;

			var reserved_names: string[] = [];

			if (normal_styles) {
				reserved_names.push(...Object.keys(normal_styles).map(to_css_name));
			}
			if (important_styles) {
				reserved_names.push(...Object.keys(important_styles).map(to_css_name));
			}

			var start_index = 0;
			var property = '';
			var name: string | null = null;

			const len = value.length;
			for (var i = 0; i <= len; i++) {
				var c = value[i];

				if (in_str) {
					if (in_str === c) {
						in_str = false;
					}
				} else if (c === '/' && value[i + 1] === '*') {
					// Omit comments from both the property name and the emitted declaration.
					var end = value.indexOf('*/', i + 2);
					if (end === -1) break;

					property += value.slice(start_index, i);
					i = end + 1;
					start_index = i + 1;
				} else if (c === '"' || c === "'") {
					in_str = c;
				} else if (c === '(') {
					in_apo++;
				} else if (c === ')') {
					in_apo--;
				} else if (in_apo === 0) {
					if (c === ':' && name === null) {
						name = to_css_name((property + value.slice(start_index, i)).trim());
					} else if (c === ';' || i === len) {
						if (name !== null && !reserved_names.includes(name)) {
							property += value.slice(start_index, i);
							new_style += ' ' + property.trim() + ';';
						}

						start_index = i + 1;
						property = '';
						name = null;
					}
				}
			}
		}

		if (normal_styles) {
			new_style += append_styles(normal_styles);
		}

		if (important_styles) {
			new_style += append_styles(important_styles, true);
		}

		new_style = new_style.trim();
		return new_style === '' ? null : new_style;
	}

	return value == null ? null : String(value);
}
