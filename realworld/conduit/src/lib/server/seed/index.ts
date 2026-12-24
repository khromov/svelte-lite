import type { ArticleRecord, CommentRecord, UserRecord } from '../db.ts';
import { hashPassword } from '../password.ts';
import { comments } from './comments.ts';
import { SEED_PASSWORD, users } from './users.ts';

const files = import.meta.glob<string>('./articles/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

const list = (value: string) => value.split(', ').filter(Boolean);

/** The front matter (`key: value` lines between two `---`) and what comes after it */
function parse(file: string) {
	const [, matter, body] = /^---\n([\s\S]*?)\n---\n+([\s\S]*)$/.exec(file)!;
	const meta = Object.fromEntries(
		matter.split('\n').map((line) => {
			const colon = line.indexOf(':');
			return [line.slice(0, colon), line.slice(colon + 1).trim()];
		})
	);
	return { meta, body: body.trimEnd() };
}

export function seed() {
	const ids = new Map(users.map(({ username }, i) => [username, i + 1]));
	const id = (username: string) => {
		const found = ids.get(username);
		if (!found) throw new Error(`Nobody in the seed is called ${username}`);
		return found;
	};

	// one hash for all of them: it is slow by design
	const password = hashPassword(SEED_PASSWORD);

	const userRecords = new Map<number, UserRecord>(
		users.map(({ username, bio, image, following }) => [
			id(username),
			{
				id: id(username),
				username,
				email: `${username}@conduit.example`,
				password,
				bio,
				image,
				following: new Set(following.map(id))
			}
		])
	);

	const articleRecords: ArticleRecord[] = Object.entries(files)
		.map(([path, file]) => ({ slug: path.slice('./articles/'.length, -'.md'.length), ...parse(file) }))
		.sort((a, b) => a.meta.date.localeCompare(b.meta.date))
		.map(({ slug, meta, body }, i) => ({
			id: i + 1,
			slug,
			title: meta.title,
			description: meta.description,
			body,
			tagList: list(meta.tags),
			createdAt: new Date(meta.date).toISOString(),
			updatedAt: new Date(meta.date).toISOString(),
			authorId: id(meta.author),
			favoritedBy: new Set(list(meta.favorites).map(id))
		}));
	const articleIds = new Map(articleRecords.map((article) => [article.slug, article.id]));

	const commentRecords: CommentRecord[] = comments
		.toSorted(([, , a], [, , b]) => a.localeCompare(b))
		.map(([slug, author, date, body], i) => {
			const createdAt = new Date(date).toISOString();
			return {
				id: i + 1,
				articleId: articleIds.get(slug)!,
				authorId: id(author),
				body,
				createdAt,
				updatedAt: createdAt
			};
		});

	return {
		users: userRecords,
		articles: articleRecords.reverse(),
		comments: commentRecords.reverse()
	};
}
