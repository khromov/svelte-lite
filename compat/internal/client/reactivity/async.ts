// Stands in for upstream src/internal/client/reactivity/async.js
export * from '../../../../src/internal/client/reactivity/async.ts';

/**
 * Svelte's tests call this after each test, to clear the context that an `await` in a component
 * restored. svelte-lite has no `experimental.async`, so there is never one to clear
 */
export function unset_context(): void {}
