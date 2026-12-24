import type { Member } from '#lib/types.js';

declare global {
	namespace App {
		interface Locals {
			member: Member | null;
		}
		interface PageData {
			title?: string;
		}
	}
}

export {};
