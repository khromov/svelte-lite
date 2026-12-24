export interface Toast {
	id: number;
	message: string;
	tone: 'success' | 'info' | 'error';
	/** In milliseconds */
	duration: number;
	action?: { label: string; run: () => void };
}

class Toasts {
	#next = 0;
	items = $state<Toast[]>([]);

	show(message: string, { tone = 'success', duration = 5000, action }: Partial<Omit<Toast, 'id' | 'message'>> = {}) {
		const id = this.#next++;
		// more than three at a time are in the way
		this.items = [...this.items.slice(-2), { id, message, tone, duration, action }];
		return id;
	}

	dismiss(id: number) {
		this.items = this.items.filter((toast) => toast.id !== id);
	}
}

/** Only ever filled in the browser */
export const toasts = new Toasts();
