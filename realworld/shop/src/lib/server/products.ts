import type { Badge, Category, CategorySlug, Colour, Variant, View } from '../types.ts';

export const categories: Category[] = [
	{
		slug: 'jackets',
		name: 'Jackets',
		description:
			'Shells, down and fleece for weather that changes its mind. Every jacket can be repaired at our workshop for as long as you own it.'
	},
	{
		slug: 'knitwear',
		name: 'Knitwear',
		description:
			'Wool from Norwegian and Shetland farms, knitted in Røros. Heavy enough to replace a jacket, soft enough to forget about.'
	},
	{
		slug: 'shirts',
		name: 'Tees & shirts',
		description: 'Everyday layers in organic cotton, linen and fine merino, cut to be worn on their own or under a knit.'
	},
	{
		slug: 'bags',
		name: 'Bags',
		description: 'Recycled canvas and welded seams. From a hip pack for the ferry to a duffel for the whole winter.'
	},
	{
		slug: 'accessories',
		name: 'Accessories',
		description: 'The small things that decide whether you stay out: hats, mittens, socks and scarves.'
	}
];

const palette = {
	oat: ['Oat', '#d8cbb3'],
	snow: ['Snow', '#e9e7e0'],
	stone: ['Stone', '#a8a496'],
	charcoal: ['Charcoal', '#4d5157'],
	ink: ['Ink', '#272c33'],
	moss: ['Moss', '#66724c'],
	spruce: ['Spruce', '#2f4d45'],
	fjord: ['Fjord', '#47678a'],
	sky: ['Sky', '#9ab8cc'],
	heather: ['Heather', '#8d8299'],
	berry: ['Berry', '#7f3045'],
	clay: ['Clay', '#bc6242'],
	ochre: ['Ochre', '#cf9a3c']
} satisfies Record<string, [name: string, hex: string]>;

type ColourId = keyof typeof palette;

/** What the illustration shows, see scripts/images.ts */
export type Kind =
	| 'tee'
	| 'pocket-tee'
	| 'long-sleeve'
	| 'striped'
	| 'henley'
	| 'base-layer'
	| 'shirt'
	| 'overshirt'
	| 'flannel'
	| 'sweater'
	| 'light-sweater'
	| 'cardigan'
	| 'roll-neck'
	| 'cable'
	| 'fair-isle'
	| 'half-zip'
	| 'knit-vest'
	| 'hoodie'
	| 'shell'
	| 'wind-shell'
	| 'down'
	| 'down-vest'
	| 'parka'
	| 'raincoat'
	| 'fleece'
	| 'fleece-vest'
	| 'softshell'
	| 'quilted'
	| 'anorak'
	| 'backpack'
	| 'roll-top'
	| 'tote'
	| 'duffel'
	| 'hip-pack'
	| 'dry-bag'
	| 'beanie'
	| 'cap'
	| 'scarf'
	| 'socks'
	| 'mittens'
	| 'gaiter';

export interface CatalogueEntry {
	slug: string;
	name: string;
	category: CategorySlug;
	kind: Kind;
	tagline: string;
	description: string;
	material: string;
	features: string[];
	care: string[];
	colours: Colour[];
	sizes: string[];
	variants: Variant[];
	views: View[];
	badge: Badge | null;
	/** Position in the "newest" order, 0 is the newest */
	age: number;
	/** Position in the "featured" order */
	rank: number;
}

interface Definition {
	name: string;
	kind: Kind;
	tagline: string;
	description: string;
	features: string[];
	/** Where it is not that of the category */
	material?: string;
	colours: ColourId[];
	/** In euros. A record when it depends on the size */
	price: number | Record<string, number>;
	/** The price before the sale */
	was?: number;
	/** In euros, on top of the price */
	surcharge?: Partial<Record<ColourId, number>>;
	sizes?: string[];
	badge?: Badge;
	/** Units in stock where it is not what `stockOf` makes up. `*` is every colour or size */
	stock?: Record<string, number>;
	age: number;
	rank: number;
}

const CLOTHING = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const materials: Record<CategorySlug, { material: string; care: string[] }> = {
	shirts: {
		material: '100% organic cotton, 180 g/m². Knitted and sewn in Porto, Portugal.',
		care: ['Machine wash at 30 °C', 'Hang to dry', 'Do not bleach']
	},
	knitwear: {
		material: '100% new wool, 5-gauge. Spun and knitted in Røros, Norway.',
		care: ['Air it out instead of washing', 'Wool programme at 30 °C if you must', 'Dry flat']
	},
	jackets: {
		material: '100% recycled polyamide with a PFAS-free water repellent finish.',
		care: ['Close all zips before washing', 'Machine wash at 40 °C', 'Tumble dry low to revive the finish']
	},
	bags: {
		material: '500D recycled polyester canvas with a TPU coating, aluminium hardware.',
		care: ['Wipe clean with a damp cloth', 'Do not machine wash']
	},
	accessories: {
		material: '80% merino wool, 20% recycled polyamide.',
		care: ['Wool programme at 30 °C', 'Reshape while damp']
	}
};

const definitions: Record<CategorySlug, Record<string, Definition>> = {
	jackets: {
		'rondane-shell': {
			name: 'Rondane 3L Shell',
			kind: 'shell',
			tagline: 'Three-layer storm shell',
			description:
				'The jacket you put on when everybody else turns back. Three bonded layers keep out driving rain and still let you climb without steaming up, and the hood turns with your head instead of over your eyes.',
			features: ['20,000 mm water column', 'Two-way pit zips', 'Helmet-compatible hood', 'RECCO reflector', '412 g in size M'],
			colours: ['clay', 'fjord', 'ink'],
			price: 399,
			badge: 'Bestseller',
			stock: { 'clay-s': 0, 'clay-m': 3, 'ink-xxl': 0 },
			age: 14,
			rank: 1
		},
		'rondane-wind-shell': {
			name: 'Rondane Wind Shell',
			kind: 'wind-shell',
			tagline: 'Packs into its own pocket',
			description:
				'A single layer of ripstop that weighs less than an apple. It stops wind and a passing shower, then disappears into its own chest pocket for the way down.',
			features: ['98 g in size M', 'Stows in the chest pocket', 'Elastic cuffs and hem'],
			colours: ['sky', 'ochre'],
			price: 179,
			age: 3,
			rank: 15
		},
		'sylan-down-jacket': {
			name: 'Sylan Down Jacket',
			kind: 'down',
			tagline: '750-fill traceable down',
			description:
				'Warm enough for a February morning at the bus stop and light enough to live at the bottom of a pack. The down can be traced to the farm with the number on the inside label.',
			features: ['750 cuin responsible down', 'Stitch-through baffles', 'Two hand pockets and one inside', 'Packs to the size of a bottle'],
			material: 'Shell of 20D recycled polyamide, filled with 90/10 grey duck down (RDS certified).',
			colours: ['spruce', 'ochre', 'ink'],
			price: 329,
			surcharge: { ochre: 20 },
			badge: 'Bestseller',
			stock: { 'ochre-*': 4, 'ochre-xl': 0 },
			age: 20,
			rank: 2
		},
		'sylan-down-vest': {
			name: 'Sylan Down Vest',
			kind: 'down-vest',
			tagline: 'The jacket without the arms',
			description:
				'The same down as the Sylan jacket around the part of you that needs it most. Fits over a heavy knit, and under the Rondane shell.',
			features: ['750 cuin responsible down', 'High collar', 'Elastic armholes'],
			material: 'Shell of 20D recycled polyamide, filled with 90/10 grey duck down (RDS certified).',
			colours: ['berry', 'stone'],
			price: 165,
			was: 219,
			badge: 'Sale',
			age: 31,
			rank: 21
		},
		'femund-parka': {
			name: 'Femund Parka',
			kind: 'parka',
			tagline: 'For standing still in the cold',
			description:
				'A long parka for people who wait: for a bite, for a bus, for the light. Recycled insulation keeps its warmth when wet, and the pockets take a thermos.',
			features: ['Synthetic insulation, 180 g/m²', 'Two-way front zip with storm flap', 'Four insulated pockets', 'Rated for −25 °C'],
			colours: ['moss', 'ink'],
			price: 449,
			stock: { 'moss-xs': 0, 'moss-m': 2 },
			age: 9,
			rank: 8
		},
		'femund-raincoat': {
			name: 'Femund Raincoat',
			kind: 'raincoat',
			tagline: 'A dry walk to work',
			description:
				'Welded seams, a peaked hood and a cut that covers the top of your legs. Made for Bergen, which has rain on 240 days of the year.',
			features: ['Welded seams', 'Snap front over a zip', 'Reaches mid-thigh'],
			material: 'Recycled polyester with a solvent-free polyurethane coating.',
			colours: ['ochre', 'spruce'],
			price: 249,
			badge: 'New',
			age: 0,
			rank: 6
		},
		'hardanger-fleece': {
			name: 'Hardanger Fleece',
			kind: 'fleece',
			tagline: 'High-pile, recycled',
			description:
				'Thick pile on the outside, a smooth face on the inside, and one pocket in a colour that does not match. The first thing we ever made, and still the one people keep the longest.',
			features: ['Made from 38 recycled bottles', 'Contrast chest pocket', 'Boxy fit'],
			material: '100% recycled polyester, 340 g/m². Pockets in recycled polyamide.',
			colours: ['oat', 'heather', 'fjord'],
			price: 129,
			badge: 'Bestseller',
			age: 38,
			rank: 3
		},
		'hardanger-fleece-vest': {
			name: 'Hardanger Fleece Vest',
			kind: 'fleece-vest',
			tagline: 'Core warmth, free arms',
			description: 'High-pile fleece for the hours around the edges of the day. Wear it over a tee in September and under a parka in January.',
			features: ['Recycled polyester pile', 'Contrast chest pocket', 'Bound armholes'],
			material: '100% recycled polyester, 340 g/m². Pockets in recycled polyamide.',
			colours: ['charcoal', 'clay'],
			price: 99,
			age: 33,
			rank: 24
		},
		'jotun-softshell': {
			name: 'Jotun Softshell',
			kind: 'softshell',
			tagline: 'Stretch for steep ground',
			description:
				'A double-weave that moves with you, dries on you and shrugs off snow. Most days in the mountains are softshell days, whatever the salesperson told you.',
			features: ['Four-way stretch', 'Abrasion-resistant shoulders', 'Chest pocket fits a phone'],
			material: '88% recycled polyamide, 12% elastane, 230 g/m².',
			colours: ['charcoal', 'spruce'],
			price: 199,
			age: 26,
			rank: 19
		},
		'trysil-quilted-jacket': {
			name: 'Trysil Quilted Jacket',
			kind: 'quilted',
			tagline: 'A jacket that behaves indoors',
			description: 'Light quilting with a clean front and a corduroy collar. Goes over a shirt, under a coat and into meetings.',
			features: ['Recycled 60 g/m² insulation', 'Corduroy collar', 'Snap front'],
			colours: ['stone', 'ink'],
			price: 149,
			was: 189,
			badge: 'Sale',
			age: 29,
			rank: 22
		},
		'varanger-anorak': {
			name: 'Varanger Anorak',
			kind: 'anorak',
			tagline: 'Over the head, out the door',
			description:
				'A waxed cotton blend with a deep front pocket for a map, a hat and lunch. It starts stiff and ends up shaped like you.',
			features: ['65% recycled polyester, 35% organic cotton', 'Kangaroo pocket with flap', 'Side zip for getting in and out'],
			material: '65% recycled polyester, 35% organic cotton, waxed with beeswax and paraffin.',
			colours: ['clay', 'moss', 'sky'],
			price: 219,
			badge: 'New',
			age: 1,
			rank: 7
		}
	},
	knitwear: {
		'roros-crew': {
			name: 'Røros Crew',
			kind: 'sweater',
			tagline: 'The everyday wool jumper',
			description:
				'A plain crew neck in undyed-soft Norwegian wool. No pattern to get tired of, and dense enough that wind has to work for it.',
			features: ['5-gauge jersey', 'Ribbed cuffs and hem', 'Regular fit'],
			colours: ['oat', 'fjord', 'berry'],
			price: 149,
			badge: 'Bestseller',
			age: 36,
			rank: 4
		},
		'roros-cardigan': {
			name: 'Røros Cardigan',
			kind: 'cardigan',
			tagline: 'With corozo nut buttons',
			description: 'The Røros wool, opened down the front. Leave it on the back of a chair and it will be borrowed.',
			features: ['Corozo buttons', 'Two patch pockets', 'V-neck'],
			colours: ['charcoal', 'moss'],
			price: 169,
			age: 28,
			rank: 20
		},
		'tynset-roll-neck': {
			name: 'Tynset Roll Neck',
			kind: 'roll-neck',
			tagline: 'Replaces the scarf',
			description: 'A tall, soft collar that stands on its own and folds once. Fine lambswool, so that it can go straight against the neck.',
			features: ['Super-soft lambswool', 'Fully fashioned shoulders', 'Slim fit'],
			material: '100% Geelong lambswool, 12-gauge. Knitted in Røros, Norway.',
			colours: ['snow', 'ink', 'clay'],
			price: 159,
			age: 12,
			rank: 10
		},
		'alvdal-fisherman': {
			name: 'Alvdal Fisherman',
			kind: 'cable',
			tagline: 'Cables with a purpose',
			description:
				'Cables trap air, and air is what keeps you warm. This is the heaviest thing we knit: 940 grams of it in size M.',
			features: ['Hand-finished cables', 'Saddle shoulders', 'Oiled wool, naturally water repellent'],
			colours: ['spruce', 'oat'],
			price: 189,
			stock: { 'oat-m': 1, 'oat-l': 2 },
			age: 7,
			rank: 5
		},
		'folldal-fair-isle': {
			name: 'Folldal Fair Isle',
			kind: 'fair-isle',
			tagline: 'A yoke from 1952',
			description: 'The pattern comes from a jumper in the Folldal mining museum. We asked, they said yes, and one euro of each goes back to them.',
			features: ['Seamless circular yoke', 'Four colours of wool', 'Relaxed fit'],
			colours: ['fjord', 'berry'],
			price: 199,
			badge: 'New',
			age: 2,
			rank: 9
		},
		'kvikne-half-zip': {
			name: 'Kvikne Half-Zip',
			kind: 'half-zip',
			tagline: 'Regulates like a mid-layer',
			description: 'Open on the way up, closed on the way down. A wool mid-layer that looks right at dinner afterwards.',
			features: ['Two-way brass zip', 'Stand collar', 'Merino and lambswool blend'],
			colours: ['stone', 'spruce'],
			price: 165,
			age: 17,
			rank: 23
		},
		'tolga-lambswool-vest': {
			name: 'Tolga Lambswool Vest',
			kind: 'knit-vest',
			tagline: 'Warm core, free arms',
			description: 'A sleeveless knit for desks near windows. Deep V, ribbed armholes, and room for a shirt underneath.',
			features: ['7-gauge lambswool', 'Ribbed armholes', 'Regular fit'],
			colours: ['heather', 'oat'],
			price: 79,
			was: 109,
			badge: 'Sale',
			age: 35,
			rank: 30
		},
		'engerdal-light-crew': {
			name: 'Engerdal Light Crew',
			kind: 'light-sweater',
			tagline: 'Wool for the warm months',
			description: 'Fine merino with the weight of a sweatshirt. For the evening after a hot day, and for aeroplanes.',
			features: ['12-gauge merino', 'Does not itch', 'Machine washable'],
			material: '100% extra-fine merino, 12-gauge. Knitted in Biella, Italy.',
			colours: ['sky', 'ochre', 'charcoal'],
			price: 119,
			age: 11,
			rank: 14
		},
		'rendalen-wool-hoodie': {
			name: 'Rendalen Wool Hoodie',
			kind: 'hoodie',
			tagline: 'A hoodie that breathes',
			description: 'Boiled wool terry in the shape of the thing you already wear every weekend, minus the smell after the third day.',
			features: ['Boiled wool terry', 'Double-layer hood', 'Kangaroo pocket'],
			colours: ['moss', 'ink'],
			price: 139,
			age: 5,
			rank: 12
		}
	},
	shirts: {
		'hamar-tee': {
			name: 'Hamar Tee',
			kind: 'tee',
			tagline: 'The heavyweight basic',
			description: 'A plain tee in a cotton heavy enough to keep its shape. Pre-washed, so the size you buy is the size you keep.',
			features: ['240 g/m² organic cotton', 'Pre-shrunk', 'Ribbed collar with elastane'],
			colours: ['oat', 'ink', 'moss'],
			price: 39,
			badge: 'Bestseller',
			age: 41,
			rank: 11
		},
		'hamar-pocket-tee': {
			name: 'Hamar Pocket Tee',
			kind: 'pocket-tee',
			tagline: 'For a pencil or a ticket',
			description: 'The Hamar tee with a chest pocket that is deep enough to use.',
			features: ['240 g/m² organic cotton', 'Chest pocket', 'Boxy fit'],
			colours: ['fjord', 'snow'],
			price: 42,
			age: 34,
			rank: 25
		},
		'lom-merino-tee': {
			name: 'Lom Merino Tee',
			kind: 'tee',
			tagline: 'Four days, one tee',
			description: 'Fine merino that dries on the body and does not smell. Pack one, wear it all week, and see who notices.',
			features: ['150 g/m² merino, 18.5 micron', 'Flat seams', 'Odour resistant'],
			material: '100% merino wool, 18.5 micron, 150 g/m². Mulesing-free, sewn in Porto, Portugal.',
			colours: ['charcoal', 'clay', 'spruce'],
			price: 79,
			age: 16,
			rank: 13
		},
		'lom-merino-long-sleeve': {
			name: 'Lom Merino Long Sleeve',
			kind: 'long-sleeve',
			tagline: 'A base layer in disguise',
			description: 'The Lom tee with full sleeves and a longer back that stays tucked in under a harness or a hip belt.',
			features: ['150 g/m² merino', 'Dropped back hem', 'Flat seams'],
			material: '100% merino wool, 18.5 micron, 150 g/m². Mulesing-free, sewn in Porto, Portugal.',
			colours: ['ink', 'heather'],
			price: 95,
			age: 15,
			rank: 26
		},
		'vaga-henley': {
			name: 'Vågå Henley',
			kind: 'henley',
			tagline: 'Three buttons, waffle knit',
			description: 'A waffle knit holds warm air without weight. Good on its own on a cool evening, better under an overshirt.',
			features: ['Organic cotton waffle', 'Three corozo buttons', 'Ribbed cuffs'],
			colours: ['oat', 'moss'],
			price: 59,
			age: 23,
			rank: 27
		},
		'otta-overshirt': {
			name: 'Otta Overshirt',
			kind: 'overshirt',
			tagline: 'Half shirt, half jacket',
			description: 'Brushed cotton twill with two proper pockets. Wear it open over a tee for nine months of the year.',
			features: ['320 g/m² brushed twill', 'Two flap pockets', 'Corozo buttons'],
			material: '100% organic cotton twill, 320 g/m², brushed on the inside.',
			colours: ['ochre', 'fjord'],
			price: 129,
			age: 8,
			rank: 16
		},
		'otta-flannel': {
			name: 'Otta Flannel',
			kind: 'flannel',
			tagline: 'Brushed on both sides',
			description: 'Yarn-dyed checks in a flannel that is soft from the first day and softer in the tenth year.',
			features: ['Yarn-dyed organic cotton', 'Brushed on both sides', 'Curved hem'],
			material: '100% organic cotton flannel, 210 g/m², yarn-dyed.',
			colours: ['berry', 'spruce'],
			price: 99,
			age: 6,
			rank: 17
		},
		'sel-linen-shirt': {
			name: 'Sel Linen Shirt',
			kind: 'shirt',
			tagline: 'Creases included',
			description: 'European linen, garment-washed. It looks best about two hours after ironing, so you may as well not.',
			features: ['Belgian linen, 160 g/m²', 'Garment-washed', 'Mother-of-pearl buttons'],
			material: '100% European linen, 160 g/m². Garment-washed in Guimarães, Portugal.',
			colours: ['snow', 'sky'],
			price: 65,
			was: 89,
			badge: 'Sale',
			age: 32,
			rank: 28
		},
		'ringebu-stripe': {
			name: 'Ringebu Stripe',
			kind: 'striped',
			tagline: 'Sailor stripes, inland',
			description: 'A long-sleeved cotton jersey in narrow stripes. The nearest sea is 180 kilometres away, and we do not care.',
			features: ['Organic cotton jersey', 'Boat neck', 'Straight fit'],
			colours: ['snow', 'fjord'],
			price: 55,
			age: 13,
			rank: 29
		},
		'dovre-base-layer': {
			name: 'Dovre Base Layer',
			kind: 'base-layer',
			tagline: 'Zip-neck merino',
			description: 'A close-fitting merino layer with a zip to let off steam and thumb loops for the walk back in the dark.',
			features: ['200 g/m² merino', 'Quarter zip', 'Thumb loops'],
			material: '100% merino wool, 19 micron, 200 g/m². Mulesing-free, sewn in Porto, Portugal.',
			colours: ['ink', 'ochre'],
			price: 85,
			age: 10,
			rank: 31
		}
	},
	bags: {
		'glomma-daypack': {
			name: 'Glomma Daypack',
			kind: 'backpack',
			tagline: 'A pack for most days',
			description:
				'One large compartment, one pocket you can reach without taking it off, and a sleeve for a laptop. The 28 litre version adds a hip belt.',
			features: ['Padded 16" laptop sleeve', 'Side pockets for a bottle', 'Sternum strap', 'Hip belt on 28 L'],
			colours: ['moss', 'ink', 'ochre'],
			price: { '20 L': 119, '28 L': 149 },
			badge: 'Bestseller',
			stock: { 'ochre-28-l': 0 },
			age: 24,
			rank: 18
		},
		'glomma-roll-top': {
			name: 'Glomma Roll-Top',
			kind: 'roll-top',
			tagline: 'Rolls shut, stays dry',
			description: 'Welded like a dry bag and carried like a backpack. Cycle through a river, if that is your commute.',
			features: ['Waterproof to IPX6', 'Removable laptop sleeve', 'Reflective daisy chain'],
			colours: ['fjord', 'charcoal'],
			price: { '25 L': 159, '35 L': 189 },
			age: 4,
			rank: 32
		},
		'nidelva-tote': {
			name: 'Nidelva Tote',
			kind: 'tote',
			tagline: 'Stands up on its own',
			description: 'Heavy canvas with a flat base, so it stays upright on a boat, in a boot and next to a desk.',
			features: ['18 oz organic canvas', 'Inside zip pocket', 'Carries 20 kg'],
			material: '18 oz organic cotton canvas with vegetable-tanned leather.',
			colours: ['oat', 'spruce'],
			price: 59,
			sizes: ['One size'],
			age: 22,
			rank: 33
		},
		'mjosa-duffel': {
			name: 'Mjøsa Duffel',
			kind: 'duffel',
			tagline: 'For the roof of the bus',
			description: 'A duffel with backpack straps, lash points and a mouth that opens all the way. The 90 litre one has carried a small stove to Svalbard.',
			features: ['Removable backpack straps', 'U-shaped opening', 'Bar-tacked lash points'],
			colours: ['clay', 'ink'],
			price: { '40 L': 129, '60 L': 149, '90 L': 179 },
			age: 19,
			rank: 34
		},
		'otra-hip-pack': {
			name: 'Otra Hip Pack',
			kind: 'hip-pack',
			tagline: 'Phone, keys, waffles',
			description: 'Two litres for the things you need every ten minutes. Works across the chest on a bike.',
			features: ['2 L', 'Key clip', 'Water-repellent zip'],
			colours: ['berry', 'sky'],
			price: 49,
			sizes: ['One size'],
			age: 18,
			rank: 35
		},
		'lagen-dry-bag': {
			name: 'Lågen Dry Bag',
			kind: 'dry-bag',
			tagline: 'Keeps the sleeping bag dry',
			description: 'A simple roll-closed sack with welded seams and a window of colour that you can find in the bottom of a canoe.',
			features: ['Welded seams', 'D-ring', 'Oval base'],
			colours: ['ochre', 'fjord'],
			price: { '8 L': 24, '13 L': 29, '20 L': 35 },
			age: 40,
			rank: 36
		}
	},
	accessories: {
		'fell-beanie': {
			name: 'Fell Beanie',
			kind: 'beanie',
			tagline: 'Ribbed merino',
			description: 'A close rib in merino with a deep fold. Pull it down when the wind picks up, and forget that it is there.',
			features: ['Double layer over the ears', 'One size, stretches', 'Recycled woven label'],
			colours: ['ochre', 'ink', 'berry'],
			price: 35,
			sizes: ['One size'],
			badge: 'Bestseller',
			age: 37,
			rank: 37
		},
		'trail-cap': {
			name: 'Trail Cap',
			kind: 'cap',
			tagline: 'Folds into a pocket',
			description: 'Five panels, a short soft peak and a fabric that dries on a handlebar in ten minutes.',
			features: ['Foldable peak', 'Quick-drying ripstop', 'Adjustable clip'],
			material: '100% recycled polyester ripstop.',
			colours: ['moss', 'stone'],
			price: 32,
			sizes: ['One size'],
			age: 21,
			rank: 38
		},
		'birch-scarf': {
			name: 'Birch Scarf',
			kind: 'scarf',
			tagline: 'Two metres of lambswool',
			description: 'Woven in a mill that has made blankets since 1897, on the loom they use for the good ones.',
			features: ['190 × 35 cm', 'Lambswool', 'Twisted fringe'],
			material: '100% lambswool, woven in Lillehammer, Norway.',
			colours: ['heather', 'clay'],
			price: 49,
			was: 69,
			sizes: ['One size'],
			badge: 'Sale',
			age: 30,
			rank: 39
		},
		'ridge-hiking-socks': {
			name: 'Ridge Hiking Socks',
			kind: 'socks',
			tagline: 'Cushioned where it counts',
			description: 'Terry loops under the heel and toe and nothing you can feel at the seam. Guaranteed for life: send us the hole.',
			features: ['Lifetime guarantee', 'Hand-linked toe seam', 'Sold as a pair'],
			colours: ['charcoal', 'spruce'],
			price: 19,
			sizes: ['36–38', '39–41', '42–44', '45–47'],
			age: 39,
			rank: 40
		},
		'frost-mittens': {
			name: 'Frost Mittens',
			kind: 'mittens',
			tagline: 'Boiled wool, fleece lined',
			description: 'Fingers keep each other warm. Boiled wool outside, brushed fleece inside, and a cuff that goes over your sleeve.',
			features: ['Boiled wool shell', 'Fleece lining', 'Clip to keep them together'],
			material: 'Outside 100% boiled wool, lining 100% recycled polyester fleece.',
			colours: ['oat', 'fjord'],
			price: 45,
			sizes: ['S', 'M', 'L'],
			age: 25,
			rank: 41
		},
		'drift-neck-gaiter': {
			name: 'Drift Neck Gaiter',
			kind: 'gaiter',
			tagline: 'A scarf without ends',
			description: 'A tube of soft merino. Wear it as a scarf, a hat, a headband or a filter for bad coffee.',
			features: ['150 g/m² merino', 'Seamless', 'UPF 30'],
			material: '100% merino wool, 18.5 micron, 150 g/m².',
			colours: ['ink', 'clay'],
			price: 25,
			sizes: ['One size'],
			age: 27,
			rank: 42
		}
	}
};

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function hash(text: string) {
	let h = 2166136261;
	for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
	return (h >>> 0) / 2 ** 32;
}

/** Mostly well stocked, some low, a few gone. The same after every start of the server */
function stockOf(sku: string) {
	const x = hash(sku);
	if (x < 0.06) return 0;
	if (x < 0.2) return 1 + Math.floor(hash(sku + '!') * 4);
	return 8 + Math.floor(x * 30);
}

function create(category: CategorySlug, slug: string, definition: Definition): CatalogueEntry {
	const { price, was, surcharge = {}, stock = {} } = definition;
	const sizes = typeof price === 'object' ? Object.keys(price) : (definition.sizes ?? CLOTHING);

	const variants = definition.colours.flatMap((colour) =>
		sizes.map((size): Variant => {
			const extra = surcharge[colour] ?? 0;
			const key = `${colour}-${slugify(size)}`;
			const sku = `${slug}.${key}`;
			return {
				sku,
				colour,
				size,
				price: ((typeof price === 'object' ? price[size] : price) + extra) * 100,
				compareAt: was ? (was + extra) * 100 : null,
				stock: stock[key] ?? stock[`${colour}-*`] ?? stockOf(sku)
			};
		})
	);

	return {
		slug,
		category,
		name: definition.name,
		kind: definition.kind,
		tagline: definition.tagline,
		description: definition.description,
		features: definition.features,
		material: definition.material ?? materials[category].material,
		care: materials[category].care,
		colours: definition.colours.map((id) => ({ id, name: palette[id][0], hex: palette[id][1] })),
		sizes,
		variants,
		views: category === 'bags' || category === 'accessories' ? ['front', 'detail'] : ['front', 'back', 'detail'],
		badge: definition.badge ?? null,
		age: definition.age,
		rank: definition.rank
	};
}

export const catalogue: CatalogueEntry[] = categories.flatMap(({ slug: category }) =>
	Object.entries(definitions[category]).map(([slug, definition]) => create(category, slug, definition))
);
