import type { Attachment } from 'svelte/attachments';

/** Marks an element with the class `reveal` once it scrolls into view (see app.css) */
export const reveal: Attachment<HTMLElement> = (node) => {
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.add('is-revealed');
			observer.disconnect();
		},
		{ rootMargin: '0px 0px -12% 0px' }
	);
	observer.observe(node);
	return () => observer.disconnect();
};
