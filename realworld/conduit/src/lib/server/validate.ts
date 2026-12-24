import type { Errors } from '#lib/types.ts';

/** Collects the messages of the API's 422 responses */
export class Validation {
	errors: Errors = {};

	add(field: string, message: string) {
		(this.errors[field] ??= []).push(message);
	}

	/** Every value has to have something in it */
	required(values: Record<string, string>) {
		for (const [field, value] of Object.entries(values)) {
			if (!value.trim()) this.add(field, "can't be blank");
		}
	}

	email(value: string) {
		if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) this.add('email', 'is invalid');
	}

	get failed() {
		return Object.keys(this.errors).length > 0;
	}
}
