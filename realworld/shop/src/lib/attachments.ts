import type { Attachment } from 'svelte/attachments';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/** Moves the focus into a dialog, keeps it there, and gives it back when the dialog closes */
export const trapFocus: Attachment<HTMLElement> = (node) => {
	const previous = document.activeElement;
	const focusable = () => [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => element.offsetParent);

	(node.querySelector<HTMLElement>('[data-autofocus]') ?? node).focus({ preventScroll: true });

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Tab') return;
		const elements = focusable();
		const first = elements[0];
		const last = elements.at(-1);
		if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
			event.preventDefault();
			last?.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first?.focus();
		}
	}

	node.addEventListener('keydown', onkeydown);
	return () => {
		node.removeEventListener('keydown', onkeydown);
		if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
	};
};

/** Keeps the page behind a dialog from scrolling */
export const lockScroll: Attachment = () => {
	const { overflow } = document.documentElement.style;
	document.documentElement.style.overflow = 'hidden';
	return () => {
		document.documentElement.style.overflow = overflow;
	};
};

/** Calls back when the element scrolls into or out of view */
export function inView(callback: (visible: boolean) => void): Attachment<HTMLElement> {
	return (node) => {
		const observer = new IntersectionObserver(([entry]) => callback(entry.isIntersecting));
		observer.observe(node);
		return () => observer.disconnect();
	};
}

/** Calls back for a click or a focus change outside of the element */
export function outside(callback: () => void): Attachment<HTMLElement> {
	return (node) => {
		const check = (event: Event) => {
			if (!node.contains(event.target as Node)) callback();
		};
		document.addEventListener('pointerdown', check);
		document.addEventListener('focusin', check);
		return () => {
			document.removeEventListener('pointerdown', check);
			document.removeEventListener('focusin', check);
		};
	};
}
