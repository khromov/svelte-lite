import { error } from '@sveltejs/kit';
import type { Comment, Errors, User } from '#lib/types.ts';
import { articleRecord } from './articles.ts';
import { db, nextId, type CommentRecord } from './db.ts';
import { requireUser, toProfile } from './users.ts';
import { Validation } from './validate.ts';

function toComment(record: CommentRecord, viewer: User | null): Comment {
	const { id, createdAt, updatedAt, body } = record;
	return { id, createdAt, updatedAt, body, author: toProfile(db.users.get(record.authorId)!, viewer) };
}

export function listComments(slug: string, viewer: User | null) {
	const article = articleRecord(slug);
	return db.comments
		.filter((comment) => comment.articleId === article.id)
		.map((comment) => toComment(comment, viewer));
}

export function addComment(
	slug: string,
	body: string,
	viewer: User | null
): { comment: Comment } | { errors: Errors } {
	const author = requireUser(viewer);
	const article = articleRecord(slug);

	const validation = new Validation();
	validation.required({ body });
	if (validation.failed) return { errors: validation.errors };

	const now = new Date().toISOString();
	const record: CommentRecord = {
		id: nextId(db.comments),
		articleId: article.id,
		authorId: author.id,
		body: body.trim(),
		createdAt: now,
		updatedAt: now
	};
	db.comments.unshift(record);

	return { comment: toComment(record, viewer) };
}

export function deleteComment(slug: string, id: number, viewer: User | null) {
	const user = requireUser(viewer);
	const article = articleRecord(slug);
	const record = db.comments.find((comment) => comment.id === id && comment.articleId === article.id);

	if (!record) error(404, 'This comment does not exist');
	if (record.authorId !== user.id) error(403, 'Only its author can delete a comment');
	db.comments = db.comments.filter((comment) => comment !== record);
}
