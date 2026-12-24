/** The shapes of the RealWorld API: https://docs.realworld.show/specifications/backend/api-response-format/ */

export interface User {
	username: string;
	email: string;
	bio: string | null;
	image: string | null;
}

export interface Profile {
	username: string;
	bio: string | null;
	image: string | null;
	following: boolean;
}

export interface Article {
	slug: string;
	title: string;
	description: string;
	body: string;
	tagList: string[];
	createdAt: string;
	updatedAt: string;
	favorited: boolean;
	favoritesCount: number;
	author: Profile;
}

/** In a list, articles come without their body */
export type ArticlePreview = Omit<Article, 'body'>;

export interface Comment {
	id: number;
	createdAt: string;
	updatedAt: string;
	body: string;
	author: Profile;
}

/** What is wrong with a submission, by field */
export type Errors = Record<string, string[]>;
