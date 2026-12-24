/**
 * The data of the site, in memory. It starts with the articles in `seed/articles` and what
 * `seed/index.ts` adds to them, and is gone when the server stops.
 */
import { seed } from './seed/index.ts';

export interface UserRecord {
	id: number;
	username: string;
	email: string;
	/** `salt:hash`, see password.ts */
	password: string;
	bio: string | null;
	image: string | null;
	following: Set<number>;
}

export interface ArticleRecord {
	id: number;
	slug: string;
	title: string;
	description: string;
	body: string;
	tagList: string[];
	createdAt: string;
	updatedAt: string;
	authorId: number;
	favoritedBy: Set<number>;
}

export interface CommentRecord {
	id: number;
	articleId: number;
	authorId: number;
	body: string;
	createdAt: string;
	updatedAt: string;
}

export interface Database {
	users: Map<number, UserRecord>;
	/** Newest first */
	articles: ArticleRecord[];
	/** Newest first */
	comments: CommentRecord[];
	/** Token of a session to the id of its user */
	sessions: Map<string, number>;
}

export const db: Database = { ...seed(), sessions: new Map() };

/** The next free id in a collection */
export function nextId(records: Iterable<{ id: number }>) {
	let max = 0;
	for (const { id } of records) max = Math.max(max, id);
	return max + 1;
}

export function findUser(username: string) {
	for (const user of db.users.values()) {
		if (user.username.toLowerCase() === username.toLowerCase()) return user;
	}
}
