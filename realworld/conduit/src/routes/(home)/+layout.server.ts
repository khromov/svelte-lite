import { popularTags } from '#lib/server/articles.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({ tags: popularTags() });
