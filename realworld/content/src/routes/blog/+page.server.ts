import { posts, tags } from '#lib/server/posts.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ posts, tags });
