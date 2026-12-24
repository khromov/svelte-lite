import type { User } from '#lib/types.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			user: User | null;
		}
		interface PageData {
			user: User | null;
		}
	}
}

export {};
