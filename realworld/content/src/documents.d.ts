// a markdown document is a component, see mdsvex in vite.config.ts
declare module '*.md' {
	const component: import('svelte').Component;
	export default component;
	export const metadata: Record<string, unknown>;
	export const plugin_data: import('mdsvex').PluginData | undefined;
}
