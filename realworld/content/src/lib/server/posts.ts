import type { PluginData } from 'mdsvex';

export interface PostSummary {
	slug: string;
	title: string;
	description: string;
	/** ISO date */
	date: string;
	author: string;
	tags: string[];
	/** File name in lib/assets/covers, without the extension */
	cover: string;
	minutes: number;
}

type Data = { metadata?: Record<string, unknown>; plugin_data?: PluginData };

const documents = import.meta.glob<Data>('../content/blog/*.md', { query: '?data', eager: true });

/** Newest first */
export const posts: PostSummary[] = Object.entries(documents)
	.map(([path, { metadata, plugin_data }]) => {
		const slug = path.split('/').at(-1)!.replace('.md', '');
		const page = plugin_data?.page as { minutes: number } | undefined;
		return {
			...(metadata as Omit<PostSummary, 'slug' | 'minutes'>),
			slug,
			minutes: page?.minutes ?? 1
		};
	})
	.sort((a, b) => b.date.localeCompare(a.date));

export const tags = [...new Set(posts.flatMap((post) => post.tags))].sort();
