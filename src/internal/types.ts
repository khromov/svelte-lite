/** Anything except a function */
export type NotFunction<T> = T extends Function ? never : T;

declare global {
	// devalue references this type, but it isn't included in every lib that an app is checked with.
	// Use an interface so it merges with the built-in declaration when checking with newer libs.
	interface Float16Array {}
}
