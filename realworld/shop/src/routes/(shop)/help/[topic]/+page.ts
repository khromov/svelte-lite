import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

const topics: Record<string, { title: string; intro: string; sections: Array<{ title: string; text: string }> }> = {
	shipping: {
		title: 'Shipping and returns',
		intro: 'We send to nine countries from our own warehouse in Lillehammer.',
		sections: [
			{ title: 'What does delivery cost?', text: 'Standard delivery is €6.90, and free from €150. A pick-up point is €4.90 and express is €16.90, whatever you order.' },
			{ title: 'When will it arrive?', text: 'Orders before 14:00 leave the same day. In Norway, Sweden and Denmark that means 2–4 working days, and 4–6 elsewhere.' },
			{ title: 'How do I send something back?', text: 'Use the label in the box within 60 days. You have the money back three days after the parcel is with us. Things that were worn outside come back to you.' },
			{ title: 'Can I exchange a size?', text: 'Yes, for free. Write the size you want on the form in the box, and we send it as soon as yours is on its way.' }
		]
	},
	repairs: {
		title: 'Repairs',
		intro: 'Six people in our workshop do nothing else. Most repairs take two weeks.',
		sections: [
			{ title: 'What do you repair?', text: 'Anything we ever made: zips, seams, holes, delaminated shells, lost buttons. If it cannot be saved, we say so and send you a voucher for half of its price.' },
			{ title: 'What does it cost?', text: 'Nothing, for as long as you own it. That includes the postage. A tip for the workshop buys cinnamon buns.' },
			{ title: 'How do I send it in?', text: 'Wash it first, please. Then print the label from your order, or write to repairs@tind.example with a picture of the damage.' }
		]
	},
	sizes: {
		title: 'Finding your size',
		intro: 'Our clothes are cut for layers. Take the size you always take.',
		sections: [
			{ title: 'I am between two sizes', text: 'Take the smaller one for tees and base layers, and the larger one for shells, parkas and anything that goes over a knit.' },
			{ title: 'How do I measure myself?', text: 'Chest: around the widest part, under the arms. Waist: where your trousers sit. Sleeve: from the neck over the shoulder to the wrist.' },
			{ title: 'Do you have tall sizes?', text: 'Not as a separate range. Sleeves are two centimetres longer than usual from size M, which is enough for most.' }
		]
	}
};

export const load: PageLoad = ({ params }) => {
	const topic = topics[params.topic];
	if (!topic) error(404, 'We have not written about that');
	return { topic };
};
