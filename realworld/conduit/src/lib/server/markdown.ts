import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/** HTML of what somebody wrote in the editor. Only what is harmless is let through */
export function renderMarkdown(markdown: string) {
	return sanitizeHtml(marked.parse(markdown, { async: false }), {
		allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
		allowedAttributes: {
			...sanitizeHtml.defaults.allowedAttributes,
			code: ['class'],
			th: ['align'],
			td: ['align']
		}
	});
}
