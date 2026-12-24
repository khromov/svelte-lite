import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { categoryBySlug, productBySlug, related } from '#lib/server/catalogue.ts';
import { TODAY, fieldErrors } from '#lib/server/checkout.ts';
import { addReview, reviewsOf } from '#lib/server/reviews.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const product = productBySlug(params.slug);
	if (!product) error(404, 'We do not have this product');

	const { slug, name } = categoryBySlug(product.category)!;
	return { product, category: { slug, name }, reviews: reviewsOf(params.slug), related: related(params.slug, 4) };
};

const review = z.object({
	rating: z.coerce.number('Choose a number of stars').int().min(1, 'Choose a number of stars').max(5),
	author: z.string().trim().min(1, 'Enter a name').max(40, 'That is a little long'),
	title: z.string().trim().min(1, 'Give your review a title').max(80, 'Keep the title under 80 characters'),
	body: z.string().trim().min(20, 'Tell us a little more, at least 20 characters').max(600)
});

export const actions: Actions = {
	review: async ({ request, params }) => {
		if (!productBySlug(params.slug)) error(404, 'We do not have this product');

		const values = Object.fromEntries(await request.formData());
		const { success, data, error: problem } = review.safeParse(values);
		if (!success) return fail(400, { errors: fieldErrors(problem) });

		addReview(params.slug, data, TODAY);
		return { saved: true };
	}
};
