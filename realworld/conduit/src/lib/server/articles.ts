import { error } from '@sveltejs/kit';
import { PAGE_SIZE } from '#lib/constants.ts';
import type { Article, ArticlePreview, Errors, User } from '#lib/types.ts';
import { db, findUser, nextId, type ArticleRecord } from './db.ts';
import { requireUser, toProfile } from './users.ts';
import { Validation } from './validate.ts';

interface ArticleInput {
	title: string;
	description: string;
	body: string;
	tagList: string[];
}

function toPreview(record: ArticleRecord, viewer: User | null): ArticlePreview {
	const { slug, title, description, tagList, createdAt, updatedAt, favoritedBy } = record;
	const user = viewer && findUser(viewer.username);
	return {
		slug,
		title,
		description,
		tagList,
		createdAt,
		updatedAt,
		favorited: !!user && favoritedBy.has(user.id),
		favoritesCount: favoritedBy.size,
		author: toProfile(db.users.get(record.authorId)!, viewer)
	};
}

function toArticle(record: ArticleRecord, viewer: User | null): Article {
	return { ...toPreview(record, viewer), body: record.body };
}

export function articleRecord(slug: string) {
	return (
		db.articles.find((article) => article.slug === slug) ??
		error(404, 'This article does not exist, or its author has deleted it')
	);
}

/** The article, if it is the viewer's own */
function ownArticle(slug: string, viewer: User | null) {
	const record = articleRecord(slug);
	if (record.authorId !== requireUser(viewer).id) {
		error(403, 'Only its author can change an article');
	}
	return record;
}

function pageOf(records: ArticleRecord[], page: number, viewer: User | null) {
	const offset = (page - 1) * PAGE_SIZE;
	return {
		articles: records.slice(offset, offset + PAGE_SIZE).map((record) => toPreview(record, viewer)),
		articlesCount: records.length
	};
}

/** `?page=` of a list, starting at 1 */
export function pageNumber(url: URL) {
	const page = Number(url.searchParams.get('page') ?? 1);
	return Number.isInteger(page) && page > 0 ? page : error(400, 'There is no such page');
}

export function listArticles(
	filter: { tag?: string; author?: string; favorited?: string },
	page: number,
	viewer: User | null
) {
	const author = filter.author && findUser(filter.author)?.id;
	const favorited = filter.favorited && findUser(filter.favorited)?.id;

	const records = db.articles.filter(
		(article) =>
			(!filter.tag || article.tagList.includes(filter.tag)) &&
			(!filter.author || article.authorId === author) &&
			(!filter.favorited || (favorited && article.favoritedBy.has(favorited)))
	);
	return pageOf(records, page, viewer);
}

/** Articles by the people that the viewer follows */
export function feedArticles(page: number, viewer: User | null) {
	const { following } = requireUser(viewer);
	return pageOf(
		db.articles.filter((article) => following.has(article.authorId)),
		page,
		viewer
	);
}

export function getArticle(slug: string, viewer: User | null) {
	return toArticle(articleRecord(slug), viewer);
}

/** For the editor */
export function getOwnArticle(slug: string, viewer: User | null) {
	return toArticle(ownArticle(slug, viewer), viewer);
}

function slugify(title: string) {
	const base =
		title
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[^\w\s-]/g, '')
			.trim()
			.replace(/[\s_-]+/g, '-') || 'article';

	let slug = base;
	for (let i = 2; db.articles.some((article) => article.slug === slug); i++) slug = `${base}-${i}`;
	return slug;
}

function validate({ title, description, body }: ArticleInput) {
	const validation = new Validation();
	validation.required({ title, description, body });
	return validation;
}

export function createArticle(
	input: ArticleInput,
	viewer: User | null
): { article: Article } | { errors: Errors } {
	const author = requireUser(viewer);
	const validation = validate(input);
	if (validation.failed) return { errors: validation.errors };

	const now = new Date().toISOString();
	const record: ArticleRecord = {
		id: nextId(db.articles),
		slug: slugify(input.title),
		...input,
		createdAt: now,
		updatedAt: now,
		authorId: author.id,
		favoritedBy: new Set()
	};
	db.articles.unshift(record);

	return { article: toArticle(record, viewer) };
}

export function updateArticle(
	slug: string,
	input: ArticleInput,
	viewer: User | null
): { article: Article } | { errors: Errors } {
	const record = ownArticle(slug, viewer);
	const validation = validate(input);
	if (validation.failed) return { errors: validation.errors };

	if (input.title !== record.title) record.slug = slugify(input.title);
	Object.assign(record, input, { updatedAt: new Date().toISOString() });

	return { article: toArticle(record, viewer) };
}

export function deleteArticle(slug: string, viewer: User | null) {
	const record = ownArticle(slug, viewer);
	db.articles = db.articles.filter((article) => article !== record);
	db.comments = db.comments.filter((comment) => comment.articleId !== record.id);
}

export function setFavorite(slug: string, viewer: User | null, favorited: boolean) {
	const user = requireUser(viewer);
	const record = articleRecord(slug);
	if (favorited) record.favoritedBy.add(user.id);
	else record.favoritedBy.delete(user.id);
	return toArticle(record, viewer);
}

/** Most used first */
export function popularTags(limit = 20) {
	const uses = new Map<string, number>();
	for (const tag of db.articles.flatMap((article) => article.tagList)) {
		uses.set(tag, (uses.get(tag) ?? 0) + 1);
	}
	return [...uses]
		.sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
		.slice(0, limit)
		.map(([tag]) => tag);
}
