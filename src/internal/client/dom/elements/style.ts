import { STYLE_CACHE } from '../../constants.ts';
import { hydrating } from '../../flags.ts';

type Styles = Record<string, any>;

/** `style:` directives, as `[normal, important]` if any of them is `|important` */
type StyleDirectives = Styles | [Styles, Styles];

/** `[normal]` or `[normal, important]`, so that the index says whether the directives are `|important` */
function to_array(styles?: StyleDirectives): Styles[] {
	return ([] as Styles[]).concat(styles as any);
}

/** The style of an element that is nowhere, for the browser to parse a `style` attribute with */
var scratch: CSSStyleDeclaration | undefined;

/**
 * `css` as the browser writes it after parsing it, without the declarations of the properties
 * that the `directives` set.
 *
 * Svelte has a CSS parser of its own for this, `to_style`, which the server has to use and the
 * browser does not. It takes out the declarations with the name of a directive. Removing a
 * property from a parsed style does more: it also takes `margin-top` out of `margin: 1em`. So
 * a property is only removed if `css` has its name in it
 */
function parse(css: string, directives: Styles[] = []): string {
	var style = (scratch ??= document.createElement('p').style);
	var lower = css.toLowerCase();

	style.cssText = css;

	for (var styles of directives) {
		for (var key in styles) {
			if (lower.includes(key.toLowerCase())) style.removeProperty(key);
		}
	}

	return style.cssText;
}

export function set_style(
	dom: Element & ElementCSSInlineStyle,
	value: string | null,
	prev_styles?: StyleDirectives,
	next_styles?: StyleDirectives
): StyleDirectives | undefined {
	if (hydrating || (dom as any)[STYLE_CACHE] !== value) {
		// the attribute as a whole: what `value` declares, then the directives, which win
		var css: string | null = value;

		if (next_styles) {
			css = value ? parse(value, to_array(next_styles)) : '';

			to_array(next_styles).forEach((styles, important) => {
				for (var key in styles) {
					if (styles[key] != null && styles[key] !== '') {
						css += ` ${key}: ${styles[key]}${important ? ' !important' : ''};`;
					}
				}
			});

			css = css.trim() || null;
		}

		if (
			!hydrating ||
			(css !== dom.getAttribute('style') &&
				// The server wrote `value` as it is, where this has it as the browser writes it. If
				// both come to the same once they are parsed, the attribute is left alone
				!(next_styles && value && parse(css as string) === dom.style.cssText))
		) {
			if (css == null) {
				dom.removeAttribute('style');
			} else {
				dom.style.cssText = css;
			}
		}

		(dom as any)[STYLE_CACHE] = value;
	} else if (next_styles) {
		to_array(next_styles).forEach((styles, important) => {
			var prev = to_array(prev_styles)[important];

			for (var key in styles) {
				if (styles[key] !== prev?.[key]) {
					// (an empty value removes the property)
					dom.style.setProperty(key, styles[key] ?? '', important ? 'important' : '');
				}
			}
		});
	}

	return next_styles;
}
