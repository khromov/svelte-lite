/**
 * Draws the pictures of the products, the hero and the banner, and writes them to static/images as webp.
 *
 *   node scripts/images.ts            all of them
 *   node scripts/images.ts rondane    products whose slug contains this
 *
 * Only needed when the catalogue changes: the pictures are checked in. Takes Chromium from the
 * Playwright of the repository, and `cwebp`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { catalogue, type Kind } from '../src/lib/server/products.ts';

const OUT = path.resolve(import.meta.dirname, '../static/images');
const only = process.argv[2] ?? '';

// --- colours -----------------------------------------------------------------------------------

type RGB = [number, number, number];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => css(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t) as RGB);
const darker = (c: string, t: number) => mix(c, '#10141a', t);
const lighter = (c: string, t: number) => mix(c, '#ffffff', t);
const luminance = (c: string) => { const [r, g, b] = rgb(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };

const ACCENTS: Record<string, string> = {
	oat: '#2f4d45', snow: '#47678a', stone: '#bc6242', charcoal: '#cf9a3c', ink: '#bc6242', moss: '#cf9a3c', spruce: '#d8cbb3',
	fjord: '#cf9a3c', sky: '#2f4d45', heather: '#47678a', berry: '#d8cbb3', clay: '#272c33', ochre: '#2f4d45'
};

// --- pieces -----------------------------------------------------------------------------------

let uid = 0;
interface Look { fill?: string; overlay?: string; folds?: string; shade?: number; line?: number }

/** A piece of cloth: its shape with light from the left, folds and an edge */
function cloth(d: string, base: string, { fill = base, overlay = '', folds = '', shade = 1, line = 0.45 }: Look = {}) {
	const id = `c${uid++}`;
	return `<clipPath id="${id}"><path d="${d}"/></clipPath>
	<path d="${d}" fill="${fill}"/>
	<g clip-path="url(#${id})">${overlay}
		<g filter="url(#blur)" stroke-linecap="round">${folds}</g>
		<path d="${d}" fill="none" stroke="${darker(base, 0.75)}" stroke-width="46" opacity="${0.2 * shade}" filter="url(#blur-wide)"/>
		<rect width="800" height="1000" fill="url(#light)" opacity="${shade}"/>
	</g>
	<path d="${d}" fill="none" stroke="${darker(base, 0.6)}" stroke-width="2.5" opacity="${line}" stroke-linejoin="round"/>`;
}

const mirror = (content: string) => `<g transform="matrix(-1 0 0 1 800 0)">${content}</g>`;
const both = (content: string) => content + mirror(content);
const seam = (d: string, c: string, o = 0.5) => `<path d="${d}" fill="none" stroke="${darker(c, 0.5)}" stroke-width="2.5" opacity="${o}"/>`;
const stitch = (d: string, c: string) =>
	`<path d="${d}" fill="none" stroke="${luminance(c) > 0.5 ? darker(c, 0.35) : lighter(c, 0.35)}" stroke-width="2" stroke-dasharray="7 5" opacity=".6"/>`;
const fold = (d: string, width = 16, o = 0.2) => `<path d="${d}" fill="none" stroke="#0b0f14" stroke-width="${width}" opacity="${o}"/>`;
const shine = (d: string, width = 18, o = 0.16) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" opacity="${o}"/>`;
const ribs = (d: string, base: string, vertical = true) =>
	cloth(d, darker(base, 0.06), { overlay: `<rect width="800" height="1000" fill="url(#${vertical ? 'ribs' : 'ribs-h'})" opacity=".34"/>` });

const label = (x: number, y: number, w = 62, h = 34, ground = '#f4f2ec', ink = '#1d2126') =>
	`<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="2" fill="${ground}"/>
	<path d="M${w * 0.16} ${h * 0.72} L${w * 0.34} ${h * 0.28} L${w * 0.46} ${h * 0.55} L${w * 0.54} ${h * 0.4} L${w * 0.7} ${h * 0.72} Z" fill="${ink}"/>
	<rect x="${w * 0.76}" y="${h * 0.28}" width="${w * 0.08}" height="${h * 0.44}" fill="${ink}"/></g>`;

const zip = (x: number, y1: number, y2: number, c: string, pull = '#d9dbdc') =>
	`<path d="M${x} ${y1} V${y2}" stroke="${c}" stroke-width="13"/><path d="M${x} ${y1} V${y2}" stroke="${darker(c, 0.5)}" stroke-width="5" stroke-dasharray="4 3"/>
	<rect x="${x - 5}" y="${y1 + 4}" width="10" height="34" rx="4" fill="${pull}"/>`;
const slant = (x1: number, y1: number, x2: number, y2: number, c: string) =>
	`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${darker(c, 0.55)}" stroke-width="3" stroke-dasharray="4 3"/>`;
const button = (x: number, y: number, c: string, r = 9) =>
	`<circle cx="${x}" cy="${y + 2}" r="${r}" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="#000" opacity=".25" stroke-width="1.5"/>
	<circle cx="${x - 2.4}" cy="${y}" r="1.5" fill="#000" opacity=".55"/><circle cx="${x + 2.4}" cy="${y}" r="1.5" fill="#000" opacity=".55"/>`;

// --- clothes -----------------------------------------------------------------------------------

interface Cut {
	sleeve: 'short' | 'long' | 'none';
	/** Half the width at the hem */
	width?: number;
	hem?: number;
	curved?: boolean;
	/** How far the neck opening drops at the front */
	drop?: number;
	overlay?: string;
	/** Bands at the hem and cuffs */
	bands?: boolean;
	puffy?: boolean;
	/** The hood has the label */
	hooded?: boolean;
	back: boolean;
}

function shape({ width = 178, hem = 838, curved, drop = 96, back }: Cut) {
	const l = 400 - width, r = 400 + width, neck = back ? 26 : drop;
	const side = (x: number, s: number) => `C ${x + s * 12} ${hem - 150} ${x + s * 16} 560 ${400 - s * 172} 414`;
	const bottom = curved
		? `C ${l + 70} ${hem + 4} ${l + 90} ${hem + 46} 400 ${hem + 48} C ${r - 90} ${hem + 46} ${r - 70} ${hem + 4} ${r} ${hem - 26}`
		: `Q 400 ${hem + 20} ${r} ${hem}`;
	return `M 322 196 C 302 212 262 228 226 244 C 250 300 246 362 228 414 C ${l + 16} 560 ${l + 12} ${hem - 150} ${l} ${curved ? hem - 26 : hem} ${bottom} ${side(r, -1)} C 554 362 550 300 574 244 C 538 228 498 212 478 196 Q 400 ${196 + neck * 1.5} 322 196 Z`;
}

const SHORT = 'M 230 242 C 172 264 142 330 100 450 Q 146 488 204 500 C 220 466 230 440 236 408 C 252 356 250 300 230 242 Z';
const LONG = 'M 230 242 C 172 262 148 340 134 470 C 120 600 110 700 102 800 Q 138 816 178 808 C 192 690 214 560 238 420 C 252 356 250 300 230 242 Z';
const FAT = 'M 230 242 C 156 256 132 340 116 470 C 100 600 94 700 92 792 Q 134 818 184 804 C 204 690 222 560 238 420 C 252 356 250 300 230 242 Z';

function garment(c: string, cut: Cut) {
	const { sleeve, overlay = '', bands, puffy, back } = cut;
	const body = shape(cut);
	const { width = 178, hem = 838 } = cut;
	const l = 400 - width, r = 400 + width;
	const arm = sleeve === 'short' ? SHORT : puffy ? FAT : LONG;
	const arm_folds = sleeve === 'short'
		? fold('M 214 300 C 190 360 180 420 176 480', 20) + shine('M 170 320 L 134 440', 20)
		: fold('M 220 300 C 190 420 176 600 160 780', 22) + fold('M 236 430 L 160 470', 14, 0.24) + fold('M 214 540 L 140 566', 12, 0.18) + fold('M 196 660 L 128 680', 10, 0.14) + shine('M 166 330 C 148 480 134 640 124 780', 18);

	const sleeves = sleeve === 'none' ? '' : both(
		cloth(arm, c, { overlay, folds: arm_folds }) +
		(bands ? ribs('M 101 772 Q 138 792 182 780 L 172 846 Q 138 856 104 842 Z', c) : sleeve === 'short' ? stitch('M 106 436 Q 150 474 208 486', c) : puffy ? '' : seam('M 104 776 Q 140 792 182 784', c))
	);

	// the inside of the back, seen through the neck
	const inside = back ? '' : `<path d="M 322 196 Q 400 176 478 196 Q 400 ${196 + (cut.drop ?? 96) * 1.5} 322 196 Z" fill="${darker(c, 0.42)}"/>` + (cut.hooded ? '' : label(371, 206, 58, 30));

	return inside + sleeves + cloth(body, c, {
		overlay,
		folds:
			fold('M 246 420 C 300 470 330 480 350 540', 20, 0.16) + fold('M 554 420 C 500 480 470 500 452 590', 20, 0.17) +
			fold(`M 300 600 C 320 680 296 760 310 ${hem}`, 18, 0.12) + fold(`M 486 640 C 470 720 500 770 484 ${hem}`, 18, 0.15) +
			fold('M 232 300 C 252 350 250 380 236 420', 16, 0.3) + fold('M 568 300 C 548 350 550 380 564 420', 16, 0.3) +
			shine(`M 290 330 C 300 480 270 640 280 ${hem - 40}`, 34, 0.12) + shine('M 440 420 C 420 560 440 660 420 780', 26, 0.07)
	}) + (bands
		? ribs(`M ${l + 1} ${hem - 42} Q 400 ${hem - 22} ${r - 1} ${hem - 42} L ${r - 10} ${hem + 22} Q 400 ${hem + 42} ${l + 10} ${hem + 22} Z`, c)
		: cut.curved || puffy ? '' : stitch(`M ${l + 2} ${hem - 18} Q 400 ${hem + 2} ${r - 2} ${hem - 18}`, c));
}

/** The band around a neck without a collar */
function collar(c: string, back: boolean, { drop = 96, height = 22, ribbed = true } = {}) {
	const at = (back ? 26 : drop) * 1.5 + 196;
	const d = `M 322 196 Q 400 ${at} 478 196 L 494 204 Q 400 ${at + height * 2.1} 306 204 Z`;
	return ribbed ? ribs(d, c) : cloth(d, darker(c, 0.05), {});
}

function shirt_collar(c: string, back: boolean, fill?: string) {
	if (back) return cloth('M 318 202 C 340 170 460 170 482 202 Q 400 236 318 202 Z', c, { fill });
	const stand = `<path d="M 326 194 Q 400 160 474 194 L 456 214 Q 400 196 344 214 Z" fill="${darker(c, 0.3)}"/>`;
	return stand + both(cloth('M 326 186 C 316 200 308 214 304 230 L 356 292 L 400 236 C 370 226 344 210 326 186 Z', c, { fill, shade: 0.6 }));
}

const placket = (c: string, from: number, to: number, buttons: number, tone: string) =>
	seam(`M 382 ${from} V ${to}`, c) + seam(`M 418 ${from} V ${to}`, c) +
	Array.from({ length: buttons }, (_, i) => button(400, from + 26 + (i * (to - from - 60)) / Math.max(1, buttons - 1), tone)).join('');

const pocket = (x: number, y: number, w: number, h: number, c: string, flap = false) =>
	cloth(`M ${x} ${y} H ${x + w} V ${y + h - 14} L ${x + w / 2} ${y + h} L ${x} ${y + h - 14} Z`, c, { shade: 0.5 }) +
	stitch(`M ${x + 6} ${y + 6} V ${y + h - 20} L ${x + w / 2} ${y + h - 8} L ${x + w - 6} ${y + h - 20} V ${y + 6}`, c) +
	(flap ? cloth(`M ${x - 3} ${y - 6} H ${x + w + 3} V ${y + 24} L ${x + w / 2} ${y + 40} L ${x - 3} ${y + 24} Z`, c, { shade: 0.5 }) + button(x + w / 2, y + 22, lighter(c, 0.4), 7) : '');

function hood(c: string, back: boolean, { up = true, lining = darker(c, 0.35) } = {}) {
	if (back) return cloth('M 306 210 C 290 120 340 66 400 64 C 460 66 510 120 494 210 Q 400 262 306 210 Z', c, { folds: fold('M 400 70 V 230', 10, 0.2) }) + seam('M 400 66 V 236', c);
	if (!up) return cloth('M 300 214 C 292 150 340 112 400 110 C 460 112 508 150 500 214 C 480 250 440 292 400 312 C 360 292 320 250 300 214 Z', c, {}) +
		cloth('M 336 206 C 340 164 370 146 400 146 C 430 146 460 164 464 206 C 450 246 424 270 400 286 C 376 270 350 246 336 206 Z', lining, { shade: 1.3 }) + label(371, 176, 58, 30);
	return cloth('M 302 214 C 284 116 336 58 400 56 C 464 58 516 116 498 214 C 480 262 440 288 400 296 C 360 288 320 262 302 214 Z', c, { folds: shine('M 320 200 C 310 140 340 90 390 76', 16) }) +
		cloth('M 338 210 C 330 140 360 100 400 98 C 440 100 470 140 462 210 C 448 246 424 262 400 268 C 376 262 352 246 338 210 Z', lining, { shade: 1.6 }) + label(371, 158, 58, 30) +
		both(`<path d="M 352 246 C 350 280 354 300 352 330" fill="none" stroke="${ACCENT}" stroke-width="5"/><rect x="347" y="326" width="10" height="22" rx="4" fill="${darker(c, 0.5)}"/>`);
}

const stand = (c: string, back: boolean, h = 58, fill?: string) =>
	back
		? cloth(`M 318 206 C 322 ${200 - h} 478 ${200 - h} 482 206 Q 400 244 318 206 Z`, c, { fill })
		: `<path d="M 322 200 C 326 ${204 - h} 474 ${204 - h} 478 200 Q 400 220 322 200 Z" fill="${darker(c, 0.45)}"/>` + label(371, 184 - h / 3, 58, 28) +
			both(cloth(`M 322 ${206 - h} C 310 180 306 212 312 226 Q 350 268 400 276 V 232 C 396 ${214 - h * 0.3} 378 ${206 - h * 0.7} 350 ${204 - h * 0.92} Q 334 ${202 - h} 322 ${206 - h} Z`, c, { fill, shade: 0.8 }));

let ACCENT = '#cf9a3c';

const V_NECK = 'M 322 196 L 400 372 L 478 196 L 494 204 L 400 412 L 306 204 Z';

function draw(kind: Kind, colour: string, c: string, back: boolean): { art: string; detail: string } {
	const a = (ACCENT = ACCENTS[colour]);
	const chest = '236 178 330 412';
	const knit = '<rect width="800" height="1000" fill="url(#knit)" opacity=".42"/>';
	const horn = luminance(c) > 0.55 ? '#7a5c40' : '#cbb594';
	const patch = (x = 256, y = 770) => label(x, y, 44, 24);

	switch (kind) {
		case 'tee':
		case 'pocket-tee':
			return {
				art: garment(c, { sleeve: 'short', back }) + collar(c, back) + (kind === 'pocket-tee' && !back ? pocket(448, 372, 92, 112, c) : '') + (back ? '' : patch()),
				detail: chest
			};
		case 'long-sleeve':
			return { art: garment(c, { sleeve: 'long', width: 170, back }) + collar(c, back) + (back ? '' : patch(262)), detail: chest };
		case 'striped': {
			const ink = colour === 'snow' ? '#2c4460' : '#e9e7e0';
			const overlay = `<g fill="${ink}">${Array.from({ length: 24 }, (_, i) => `<rect y="${292 + i * 27}" width="800" height="10"/>`).join('')}</g>`;
			return { art: garment(c, { sleeve: 'long', width: 172, overlay, drop: 62, back }) + collar(c, back, { drop: 62, height: 14 }), detail: chest };
		}
		case 'henley': {
			const overlay = '<rect width="800" height="1000" fill="url(#waffle)" opacity=".5"/>';
			return { art: garment(c, { sleeve: 'long', width: 172, overlay, back }) + (back ? '' : cloth('M 380 324 H 420 V 470 H 380 Z', c, { shade: 0.4 }) + [350, 396, 442].map((y) => button(400, y, horn, 8)).join('')) + collar(c, back), detail: chest };
		}
		case 'base-layer':
			return { art: garment(c, { sleeve: 'long', width: 162, back }) + (back ? '' : zip(400, 262, 470, a)) + stand(c, back, 60) + both(seam('M 316 212 C 280 290 262 360 238 420', c, 0.7)) + (back ? '' : zip(400, 226, 300, a)), detail: chest };
		case 'shirt':
			return { art: garment(c, { sleeve: 'long', curved: true, back }) + (back ? seam('M 236 286 Q 400 306 564 286', c) + seam('M 392 298 V 820', c, 0.3) + seam('M 408 298 V 820', c, 0.3) : placket(c, 262, 872, 7, '#f6f4ee') + pocket(452, 376, 88, 104, c)) + shirt_collar(c, back), detail: chest };
		case 'overshirt':
			return { art: garment(c, { sleeve: 'long', width: 186, back }) + (back ? seam('M 236 286 Q 400 306 564 286', c) : placket(c, 262, 846, 6, horn) + pocket(262, 380, 104, 122, c, true) + pocket(434, 380, 104, 122, c, true)) + shirt_collar(c, back), detail: chest };
		case 'flannel': {
			const overlay = '<rect width="800" height="1000" fill="url(#check)"/>';
			return { art: garment(c, { sleeve: 'long', curved: true, overlay, back }) + (back ? seam('M 236 286 Q 400 306 564 286', c) : placket(c, 262, 872, 7, '#e9e2d2') + pocket(262, 380, 92, 108, c)) + shirt_collar(c, back), detail: chest };
		}
		case 'sweater':
		case 'light-sweater':
			return {
				art: garment(c, { sleeve: 'long', bands: true, width: kind === 'sweater' ? 184 : 176, overlay: kind === 'sweater' ? knit : '<rect width="800" height="1000" fill="url(#knit-fine)" opacity=".4"/>', back }) + collar(c, back, { height: kind === 'sweater' ? 34 : 24 }) + (kind === 'sweater' && !back ? label(250, 752, 40, 24) : ''),
				detail: chest
			};
		case 'cable': {
			const twist = (x: number) => Array.from({ length: 11 }, (_, i) => {
				const y = 250 + i * 56;
				return `<path d="M ${x - 18} ${y} C ${x - 18} ${y + 28} ${x + 18} ${y + 28} ${x + 18} ${y + 56}" stroke="${darker(c, 0.4)}" stroke-width="20" fill="none"/><path d="M ${x - 18} ${y} C ${x - 18} ${y + 28} ${x + 18} ${y + 28} ${x + 18} ${y + 56}" stroke="${lighter(c, 0.12)}" stroke-width="14" fill="none"/>
				<path d="M ${x + 18} ${y} C ${x + 18} ${y + 28} ${x - 18} ${y + 28} ${x - 18} ${y + 56}" stroke="${darker(c, 0.4)}" stroke-width="20" fill="none"/><path d="M ${x + 18} ${y} C ${x + 18} ${y + 28} ${x - 18} ${y + 28} ${x - 18} ${y + 56}" stroke="${lighter(c, 0.07)}" stroke-width="14" fill="none"/>`;
			}).join('') + `<path d="M ${x - 38} 200 V 900 M ${x + 38} 200 V 900" stroke="${darker(c, 0.35)}" stroke-width="4" opacity=".6"/>`;
			return { art: garment(c, { sleeve: 'long', bands: true, width: 188, overlay: knit + twist(400) + twist(304) + twist(496) + twist(168) + twist(632), back }) + collar(c, back, { height: 38 }), detail: chest };
		}
		case 'fair-isle': {
			const light = '#ece5d4', warm = colour === 'fjord' ? '#c9793f' : '#d2a24b', deep = darker(c, 0.45);
			const row = (y: number, h: number, id: string) => `<rect y="${y}" width="800" height="${h}" fill="url(#${id})"/>`;
			const overlay = `<pattern id="fi1" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 2 L36 20 L20 38 L4 20 Z M20 13 L13 20 L20 27 L27 20 Z" fill="${light}" fill-rule="evenodd"/></pattern>
				<pattern id="fi2" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20 L10 2 L20 20 Z" fill="${warm}"/></pattern>
				<pattern id="fi3" width="16" height="16" patternUnits="userSpaceOnUse"><rect x="4" y="4" width="8" height="8" fill="${light}"/></pattern>
				<rect y="236" width="800" height="196" fill="${deep}" opacity=".55"/>${row(240, 16, 'fi3')}${row(260, 20, 'fi2')}${row(280, 40, 'fi1')}${row(320, 20, 'fi2')}${row(336, 16, 'fi3')}${row(360, 40, 'fi1')}${row(400, 20, 'fi2')}${row(432, 16, 'fi3')}${knit}`;
			return { art: garment(c, { sleeve: 'long', bands: true, width: 186, overlay, back }) + collar(c, back, { height: 32 }), detail: chest };
		}
		case 'roll-neck':
			return { art: garment(c, { sleeve: 'long', bands: true, width: 170, overlay: '<rect width="800" height="1000" fill="url(#knit-fine)" opacity=".5"/>', drop: 40, back }) + ribs('M 324 214 C 318 170 322 130 330 112 Q 400 96 470 112 C 478 130 482 170 476 214 Q 400 250 324 214 Z', c) + ribs('M 318 176 C 314 140 320 112 328 104 Q 400 88 472 104 C 480 112 486 140 482 176 Q 400 206 318 176 Z', c), detail: '236 88 330 412' };
		case 'half-zip':
			return { art: garment(c, { sleeve: 'long', bands: true, width: 180, overlay: knit, back }) + (back ? '' : zip(400, 262, 440, '#b8965a', '#d8b673')) + stand(c, back, 78) + (back ? '' : zip(400, 224, 300, '#b8965a', '#d8b673')), detail: chest };
		case 'hoodie':
			return { art: garment(c, { sleeve: 'long', bands: true, width: 184, overlay: '<rect width="800" height="1000" fill="url(#fleck)" opacity=".5"/>', back }) + (back ? '' : cloth('M 296 640 H 504 L 548 790 H 252 Z', c, { shade: 0.5 }) + stitch('M 304 648 L 262 784 M 496 648 L 538 784', c)) + hood(c, back, { up: false }) + (back ? '' : both(`<path d="M 372 292 C 366 340 372 370 368 420" fill="none" stroke="${lighter(c, 0.55)}" stroke-width="7" stroke-linecap="round"/>`)), detail: chest };
		case 'cardigan':
			return {
				art: garment(c, { sleeve: 'long', bands: true, width: 182, overlay: knit, drop: 118, back }) + (back ? collar(c, back, { height: 30 }) :
					`<path d="M 322 196 L 400 420 L 478 196 Q 400 176 322 196 Z" fill="${darker(c, 0.5)}"/>` + label(371, 204, 58, 30) + pocket(262, 640, 100, 116, c) + pocket(438, 640, 100, 116, c) +
					both(ribs('M 322 196 L 384 408 V 872 H 414 V 420 L 346 196 L 306 202 Z', c)) + ribs('M 384 412 L 400 420 L 416 412 V 874 H 384 Z', c) + [450, 530, 610, 690, 770, 850].map((y) => button(400, y, horn, 10)).join('')),
				detail: '236 300 330 412'
			};
		case 'knit-vest':
			return {
				art: (back ? '' : `<path d="M 322 196 L 400 390 L 478 196 Q 400 176 322 196 Z" fill="${darker(c, 0.5)}"/>` + label(371, 206, 58, 30)) +
					cloth(back ? shape({ sleeve: 'none', back }) : shape({ sleeve: 'none', back }).replace(/Q 400 \S+ 322 196 Z$/, 'L 400 372 L 322 196 Z'), c, { overlay: knit, folds: fold('M 300 600 C 320 680 296 760 310 838', 18, 0.12) + fold('M 486 640 C 470 720 500 770 484 838', 18, 0.15) + shine('M 290 330 C 300 480 270 640 280 800', 34, 0.12) }) +
					both(ribs('M 226 244 C 250 300 246 362 228 414 L 250 424 C 268 366 270 300 246 236 Z', c)) + (back ? collar(c, back, { height: 28 }) : ribs(V_NECK, c)) +
					ribs('M 224 796 Q 400 818 576 796 L 566 858 Q 400 880 234 858 Z', c),
				detail: chest
			};
		case 'shell':
		case 'wind-shell':
		case 'softshell': {
			const yoke = kind === 'shell' ? '' : kind === 'softshell' ? darker(c, 0.32) : lighter(c, 0.18);
			const overlay = yoke ? `<path d="M 60 200 H 740 V 330 C 640 372 540 380 400 380 C 260 380 160 372 60 330 Z" fill="${yoke}"/>` : '';
			const pull = a;
			return {
				art: (kind === 'softshell' ? '' : hood(c, back)) + garment(c, { sleeve: 'long', width: 180, hem: 850, overlay, drop: 60, hooded: kind !== 'softshell', back }) +
					both(seam('M 316 212 C 288 280 262 350 236 420', c, 0.6) + seam('M 132 476 C 160 470 200 464 230 452', c, 0.3) + cloth('M 100 764 Q 140 782 186 772 L 182 806 Q 140 818 100 802 Z', darker(c, 0.2), { shade: 0.5 })) +
					(back ? label(371, 300, 58, 30, 'transparent', lighter(c, 0.7)) : zip(400, 268, 860, pull) + slant(286, 640, 262, 760, pull) + slant(514, 640, 538, 760, pull) + (kind === 'wind-shell' ? '' : slant(452, 356, 530, 366, pull)) + label(270, 372, 56, 30, 'transparent', lighter(c, 0.75))) +
					(kind === 'softshell' ? stand(c, back, 70, yoke) + (back ? '' : zip(400, 226, 330, pull)) : back ? '' : cloth('M 302 214 Q 350 262 400 272 Q 450 262 498 214 L 508 240 Q 450 300 400 306 Q 350 300 292 240 Z', c, {}) + zip(400, 262, 330, pull)),
				detail: kind === 'softshell' ? chest : '236 80 330 412'
			};
		}
		case 'down':
		case 'down-vest': {
			const overlay = '<rect width="800" height="1000" fill="url(#baffle)"/>';
			const vest = kind === 'down-vest';
			return {
				art: garment(c, { sleeve: vest ? 'none' : 'long', width: 190, hem: 826, overlay, puffy: true, drop: 60, back }) +
					(vest ? both(cloth('M 226 244 C 250 300 246 362 228 414 L 242 420 C 262 366 262 300 240 238 Z', darker(c, 0.3), { shade: 0.4 })) : both(cloth('M 92 786 Q 134 812 186 798 L 182 826 Q 136 838 94 816 Z', darker(c, 0.3), { shade: 0.4 }))) +
					cloth('M 210 818 Q 400 844 590 818 L 588 846 Q 400 872 212 846 Z', darker(c, 0.3), { shade: 0.4 }) +
					(back ? '' : zip(400, 262, 856, darker(c, 0.35), a) + slant(284, 640, 262, 750, darker(c, 0.35)) + slant(516, 640, 538, 750, darker(c, 0.35))) + stand(c, back, 84) + (back ? '' : zip(400, 222, 330, darker(c, 0.35), a) + label(450, 372, 60, 32)),
				detail: chest
			};
		}
		case 'quilted': {
			const cord = darker(c, 0.35);
			return {
				art: garment(c, { sleeve: 'long', width: 186, hem: 842, overlay: '<rect width="800" height="1000" fill="url(#diamond)" opacity=".7"/>', drop: 70, back }) +
					(back ? '' : placket(c, 262, 850, 6, '#c9ccce') + cloth('M 258 620 H 362 V 750 H 258 Z', c, { shade: 0.5 }) + cloth('M 438 620 H 542 V 750 H 438 Z', c, { shade: 0.5 }) + stitch('M 262 640 H 358 M 442 640 H 538', c)) + shirt_collar(cord, back),
				detail: chest
			};
		}
		case 'parka':
		case 'raincoat': {
			const rain = kind === 'raincoat';
			const flap = (x: number, y: number) => cloth(`M ${x} ${y} H ${x + 110} V ${y + 128} H ${x} Z`, c, { shade: 0.5 }) + cloth(`M ${x - 4} ${y - 10} H ${x + 114} V ${y + 30} H ${x - 4} Z`, darker(c, 0.08), { shade: 0.5 }) + button(x + 55, y + 12, '#b7bbbd', 7);
			return {
				art: hood(c, back, { lining: rain ? lighter(a, 0.1) : darker(c, 0.3) }) + garment(c, { sleeve: 'long', width: rain ? 196 : 198, hem: 912, drop: 60, puffy: !rain, hooded: true, back }) + both(cloth('M 96 768 Q 138 792 188 780 L 184 812 Q 138 826 94 806 Z', darker(c, 0.18), { shade: 0.5 })) +
					(back ? seam('M 236 300 Q 400 320 564 300', c) + (rain ? seam('M 400 700 V 926', c) : stitch('M 218 620 Q 400 636 582 620', c)) :
						cloth('M 372 286 H 428 V 930 H 372 Z', darker(c, 0.05), { shade: 0.6 }) + [330, 450, 570, 690, 810].map((y) => button(400, y, '#b7bbbd', 8)).join('') +
						flap(238, 686) + flap(452, 686) + (rain ? '' : stitch('M 218 610 Q 300 622 370 624 M 430 624 Q 500 622 582 610', c) + slant(276, 400, 336, 384, a) + label(464, 380, 60, 32))) +
					(back ? '' : cloth('M 302 214 Q 350 262 400 272 Q 450 262 498 214 L 510 242 Q 450 304 400 312 Q 350 304 290 242 Z', c, {})),
				detail: '236 80 330 412'
			};
		}
		case 'fleece':
		case 'fleece-vest': {
			const vest = kind === 'fleece-vest';
			const overlay = '<rect width="800" height="1000" filter="url(#pile)" opacity=".5"/>';
			return {
				art: garment(c, { sleeve: vest ? 'none' : 'long', width: 188, hem: 832, overlay, drop: 60, back }) +
					(vest ? both(cloth('M 226 244 C 250 300 246 362 228 414 L 242 420 C 262 366 262 300 240 238 Z', a, { shade: 0.4 })) : both(cloth('M 100 768 Q 140 786 186 776 L 180 814 Q 138 824 101 808 Z', a, { shade: 0.5 }))) +
					cloth('M 212 812 Q 400 834 588 812 L 586 838 Q 400 862 214 838 Z', a, { shade: 0.4 }) +
					(back ? '' : zip(400, 262, 848, a) + cloth('M 446 352 H 544 V 468 H 446 Z', a, { shade: 0.5 }) + slant(456, 366, 534, 366, darker(a, 0.3)) + label(470, 402, 50, 28) + slant(284, 640, 262, 750, a) + slant(516, 640, 538, 750, a)) +
					stand(c, back, 76) + (back ? '' : zip(400, 224, 330, a)),
				detail: chest
			};
		}
		case 'anorak':
			return {
				art: hood(c, back) + garment(c, { sleeve: 'long', width: 188, hem: 852, drop: 60, hooded: true, back }) + both(cloth('M 100 764 Q 140 782 186 772 L 182 806 Q 140 818 100 802 Z', darker(c, 0.2), { shade: 0.5 }) + seam('M 316 212 C 288 280 262 350 236 420', c, 0.6)) +
					(back ? label(371, 300, 58, 30) : zip(400, 266, 470, a) + cloth('M 262 530 H 538 V 730 Q 400 746 262 730 Z', c, { shade: 0.6 }) + cloth('M 256 516 H 544 V 580 Q 400 602 256 580 Z', darker(c, 0.12), { shade: 0.6 }) + button(296, 562, '#c5c8c9', 8) + button(504, 562, '#c5c8c9', 8) + label(371, 620, 60, 32)) +
					(back ? '' : cloth('M 302 214 Q 350 262 400 272 Q 450 262 498 214 L 508 240 Q 450 300 400 306 Q 350 300 292 240 Z', c, {}) + zip(400, 262, 330, a)),
				detail: '236 80 330 412'
			};
		default:
			return draw_thing(kind, colour, c, a);
	}
}

// --- bags and small things -----------------------------------------------------------------------

function draw_thing(kind: Kind, colour: string, c: string, a: string): { art: string; detail: string } {
	const canvas = '<rect width="800" height="1000" fill="url(#canvas)" opacity=".4"/>';
	const web = darker(c, 0.55);
	const buckle = (x: number, y: number, w = 44) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="30" rx="5" fill="#17191c"/><rect x="${x - w / 2 + 7}" y="${y + 8}" width="${w - 14}" height="6" rx="3" fill="#4d5157"/>`;

	switch (kind) {
		case 'backpack':
			return {
				art: `<path d="M 356 178 C 356 110 444 110 444 178" fill="none" stroke="${web}" stroke-width="18"/>` + both(`<path d="M 262 300 C 190 420 188 640 236 800" fill="none" stroke="${web}" stroke-width="34"/>`) +
					both(cloth('M 238 560 C 196 580 190 660 194 780 C 198 826 220 840 250 836 Z', darker(c, 0.15), { overlay: canvas })) +
					cloth('M 236 330 C 236 220 290 166 400 166 C 510 166 564 220 564 330 V 800 C 564 852 540 868 500 870 H 300 C 260 868 236 852 236 800 Z', c, { overlay: canvas, folds: fold('M 240 480 Q 400 510 560 480', 18, 0.2) + shine('M 290 240 C 272 400 280 600 284 820', 30, 0.14) }) +
					seam('M 262 340 C 262 246 310 200 400 200 C 490 200 538 246 538 340', c) + `<path d="M 262 344 C 262 246 310 202 400 202 C 490 202 538 246 538 344" fill="none" stroke="${web}" stroke-width="9"/>` +
					cloth('M 270 560 H 530 V 790 C 530 824 514 834 486 834 H 314 C 286 834 270 824 270 790 Z', c, { overlay: canvas, shade: 0.9 }) + slant(292, 582, 508, 582, a) + `<rect x="500" y="578" width="12" height="40" rx="5" fill="${a}"/>` +
					`<path d="M 330 400 H 470" stroke="${web}" stroke-width="22"/><path d="M 356 400 V 440 M 400 400 V 440 M 444 400 V 440" stroke="${web}" stroke-width="8"/>` + label(352, 300, 96, 52),
				detail: '260 180 330 412'
			};
		case 'roll-top':
			return {
				art: both(`<path d="M 262 340 C 194 440 190 660 236 810" fill="none" stroke="${web}" stroke-width="32"/>`) +
					cloth('M 246 270 H 554 L 568 800 C 568 852 544 872 500 872 H 300 C 256 872 232 852 232 800 Z', c, { folds: fold('M 250 330 Q 400 372 552 326', 22, 0.24) + fold('M 280 380 C 330 420 340 520 320 640', 18, 0.14) + shine('M 296 330 C 280 480 284 660 288 840', 30, 0.18) }) +
					cloth('M 226 208 C 226 184 240 176 260 176 H 540 C 560 176 574 184 574 208 V 250 C 574 276 560 284 540 284 H 260 C 240 284 226 276 226 250 Z', darker(c, 0.1), { folds: shine('M 240 206 H 560', 16, 0.24) + fold('M 240 262 H 560', 14, 0.3) }) + seam('M 232 228 H 568', c) +
					`<path d="M 400 170 V 470" stroke="${web}" stroke-width="30"/>` + buckle(400, 330, 56) + cloth('M 268 560 H 532 V 828 H 268 Z', c, { shade: 0.6 }) + slant(286, 584, 514, 584, a) + label(286, 650, 96, 52, 'transparent', lighter(c, 0.8)) + `<path d="M 420 660 H 512 M 420 690 H 480" stroke="${lighter(c, 0.6)}" stroke-width="5"/>`,
				detail: '240 160 330 412'
			};
		case 'tote': {
			const strap = luminance(c) > 0.5 ? '#8a5a3a' : '#caa27a';
			return {
				art: `<path d="M 290 400 C 290 120 510 120 510 400" fill="none" stroke="${darker(strap, 0.3)}" stroke-width="24"/>` +
					cloth('M 188 372 H 612 L 590 822 C 588 846 572 856 550 856 H 250 C 228 856 212 846 210 822 Z', c, { overlay: canvas, folds: fold('M 230 380 C 280 520 250 700 262 850', 26, 0.13) + fold('M 560 390 C 520 520 556 700 530 850', 26, 0.16) + shine('M 320 390 C 330 540 310 700 320 850', 40, 0.12) }) +
					cloth('M 188 372 H 612 L 610 414 H 190 Z', darker(c, 0.08), { overlay: canvas, shade: 0.4 }) + stitch('M 192 406 H 608', c) + cloth('M 206 740 H 594 L 590 822 C 588 846 572 856 550 856 H 250 C 228 856 212 846 210 822 Z', strap, { shade: 0.8 }) +
					`<path d="M 290 470 C 290 180 510 180 510 470" fill="none" stroke="${strap}" stroke-width="24"/><path d="M 290 470 V 740 M 510 470 V 740" stroke="${strap}" stroke-width="24"/>` + label(356, 540, 88, 48),
				detail: '230 340 330 412'
			};
		}
		case 'duffel':
			return {
				art: cloth('M 120 520 C 120 420 160 380 220 374 H 580 C 640 380 680 420 680 520 V 640 C 680 720 640 752 580 756 H 220 C 160 752 120 720 120 640 Z', c, { overlay: canvas, folds: shine('M 170 440 H 630', 34, 0.2) + fold('M 160 700 H 640', 40, 0.24) + fold('M 330 380 C 320 500 330 640 322 750', 16, 0.14) + fold('M 470 380 C 480 500 466 640 478 750', 16, 0.14) }) +
					`<path d="M 176 470 C 200 414 240 402 300 402 H 500 C 560 402 600 414 624 470" fill="none" stroke="${web}" stroke-width="10"/>` + both(cloth('M 122 520 C 122 420 160 380 220 374 C 188 430 188 700 220 756 C 160 752 122 720 122 640 Z', darker(c, 0.18), { overlay: canvas })) +
					both(`<path d="M 290 756 V 470 C 290 330 340 300 400 298" fill="none" stroke="${web}" stroke-width="26"/>` + buckle(290, 600, 40)) + cloth('M 350 286 H 450 V 316 H 350 Z', a, { shade: 0.5 }) + label(346, 520, 108, 58),
				detail: '260 260 330 412'
			};
		case 'hip-pack':
			return {
				art: `<path d="M 180 540 C 60 440 110 260 400 252 C 690 260 740 440 620 540" fill="none" stroke="${web}" stroke-width="30"/>` + buckle(400, 238, 72) +
					cloth('M 168 520 C 176 466 220 448 280 446 H 520 C 580 448 624 466 632 520 L 616 640 C 604 700 560 716 500 718 H 300 C 240 716 196 700 184 640 Z', c, { overlay: canvas, folds: shine('M 210 488 H 590', 26, 0.2) + fold('M 200 680 H 600', 34, 0.24) }) + slant(212, 504, 588, 504, a) + `<rect x="566" y="500" width="12" height="46" rx="5" fill="${a}"/>` +
					cloth('M 226 560 H 574 L 562 660 C 556 690 530 694 500 696 H 300 C 270 694 244 690 238 660 Z', c, { overlay: canvas, shade: 0.7 }) + label(352, 596, 96, 52),
				detail: '330 380 300 375'
			};
		case 'dry-bag':
			return {
				art: cloth('M 276 330 H 524 L 540 800 C 540 850 480 872 400 872 C 320 872 260 850 260 800 Z', c, { folds: fold('M 280 380 C 340 440 330 560 300 700', 20, 0.18) + fold('M 520 400 C 470 480 480 600 510 720', 20, 0.18) + shine('M 340 350 C 320 500 326 680 330 850', 34, 0.24) }) +
					`<path d="M 266 700 Q 400 748 534 700" fill="none" stroke="${darker(c, 0.2)}" stroke-width="4" opacity=".6"/>` + cloth('M 262 270 C 262 250 274 244 290 244 H 510 C 526 244 538 250 538 270 V 310 C 538 334 526 340 510 340 H 290 C 274 340 262 334 262 310 Z', darker(c, 0.1), { folds: shine('M 272 270 H 528', 14, 0.3) }) + seam('M 266 292 H 534', c) +
					`<path d="M 268 262 C 268 150 532 150 532 262" fill="none" stroke="#17191c" stroke-width="22"/>` + buckle(400, 166, 80) + `<rect x="330" y="470" width="140" height="190" rx="8" fill="#fff" opacity=".18"/>` + label(346, 500, 108, 58, 'transparent', '#fff') + `<path d="M 352 590 H 448 M 352 616 H 420" stroke="#fff" stroke-width="6" opacity=".8"/>`,
				detail: '236 230 330 412'
			};
		case 'beanie':
			return {
				art: cloth('M 208 640 C 196 400 270 262 400 258 C 530 262 604 400 592 640 Z', c, { overlay: '<rect width="800" height="1000" fill="url(#ribs-wide)" opacity=".5"/>', folds: fold('M 400 262 C 380 380 392 500 400 640', 20, 0.18) + fold('M 330 290 C 280 400 290 520 300 640', 18, 0.16) + fold('M 470 290 C 520 400 510 520 500 640', 18, 0.18) + shine('M 290 350 C 256 440 256 540 260 640', 30, 0.16) }) +
					cloth('M 192 588 Q 400 640 608 588 C 620 640 620 700 610 752 Q 400 806 190 752 C 180 700 180 640 192 588 Z', darker(c, 0.05), { overlay: '<rect width="800" height="1000" fill="url(#ribs-wide)" opacity=".6"/>' }) + label(358, 668, 84, 46),
				detail: '236 420 330 412'
			};
		case 'cap':
			return {
				art: cloth('M 196 600 C 190 440 270 352 400 348 C 530 352 610 440 604 600 Q 400 560 196 600 Z', c, { folds: shine('M 270 420 C 236 480 232 540 232 590', 26, 0.2) + fold('M 330 366 C 296 440 300 520 308 584', 10, 0.2) }) +
					seam('M 318 362 C 278 440 280 520 288 582 M 482 362 C 522 440 520 520 512 582', c, 0.8) + stitch('M 326 362 C 288 440 290 520 298 582 M 474 362 C 512 440 510 520 502 582', c) + `<ellipse cx="400" cy="348" rx="17" ry="8" fill="${darker(c, 0.3)}"/>` +
					`<circle cx="250" cy="470" r="6" fill="${darker(c, 0.5)}"/><circle cx="550" cy="470" r="6" fill="${darker(c, 0.5)}"/>` +
					cloth('M 190 600 Q 400 548 610 600 C 650 640 650 690 616 706 Q 400 640 184 706 C 150 690 150 640 190 600 Z', darker(c, 0.1), { folds: shine('M 210 636 Q 400 590 590 636', 22, 0.18) + fold('M 196 692 Q 400 628 604 692', 18, 0.3) }) + stitch('M 188 672 Q 400 612 612 672', c) + label(350, 462, 100, 54),
				detail: '250 330 300 375'
			};
		case 'scarf': {
			const fringe = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => `<path d="M ${x + i * 14} ${y} q ${i % 2 ? 4 : -4} 24 ${i % 3 - 1} 54" stroke="${darker(c, i % 2 ? 0.12 : 0.28)}" stroke-width="7" stroke-linecap="round" fill="none"/>`).join('');
			const bars = (y: number) => `<g fill="${a}"><rect x="0" y="${y}" width="800" height="22"/><rect x="0" y="${y + 36}" width="800" height="8"/><rect x="0" y="${y - 22}" width="800" height="8"/></g>`;
			const weave = '<rect width="800" height="1000" fill="url(#canvas)" opacity=".7"/>';
			return {
				art: fringe(436, 836, 11) + cloth('M 424 330 C 520 420 590 560 592 838 H 428 C 430 640 400 480 330 400 Z', darker(c, 0.1), { overlay: weave + bars(760), folds: fold('M 470 420 C 520 560 520 700 512 838', 22, 0.2) + shine('M 440 420 C 480 560 470 700 468 838', 20, 0.14) }) + fringe(212, 876, 12) +
					cloth('M 222 330 C 214 420 208 640 204 878 H 386 C 386 640 392 480 420 360 Z', c, { overlay: weave + bars(800), folds: fold('M 330 420 C 310 560 320 700 312 878', 24, 0.18) + shine('M 262 400 C 250 560 250 720 248 878', 26, 0.18) }) +
					cloth('M 206 270 C 206 180 300 140 400 140 C 500 140 594 180 594 270 C 594 370 500 410 400 410 C 300 410 206 370 206 270 Z M 292 252 C 292 288 340 304 400 304 C 460 304 508 288 508 252 C 508 220 460 206 400 206 C 340 206 292 220 292 252 Z', c, { overlay: weave, folds: fold('M 240 310 Q 400 400 560 310', 20, 0.24) + shine('M 236 240 Q 270 170 400 166', 18, 0.2) }).replaceAll('<path d="M 206', '<path fill-rule="evenodd" clip-rule="evenodd" d="M 206'),
				detail: '200 560 300 375'
			};
		}
		case 'socks': {
			const sock = (tone: string) => {
				const d = 'M 330 170 H 480 C 484 330 476 470 484 590 C 492 650 470 690 420 716 C 360 748 300 800 240 826 C 180 846 140 806 160 756 C 176 716 236 690 286 640 C 330 596 336 500 330 170 Z';
				return cloth(d, tone, { overlay: `<rect width="800" height="1000" fill="url(#knit-fine)" opacity=".5"/><path d="M 120 730 L 262 850 L 100 900 Z" fill="${a}"/><path d="M 500 560 C 440 570 410 620 430 720 L 520 740 Z" fill="${a}"/><rect y="280" width="800" height="16" fill="${a}"/><rect y="306" width="800" height="6" fill="${a}"/>`, folds: fold('M 450 300 C 456 440 440 560 400 660', 18, 0.2) + shine('M 366 200 C 366 400 366 560 330 640', 18, 0.18) }) + ribs('M 326 166 H 484 V 258 H 329 Z', tone);
			};
			return { art: `<g transform="translate(130 -30) rotate(6 400 500)">${sock(darker(c, 0.12))}</g><g transform="translate(-20 40)">${sock(c)}${label(384, 330, 60, 32)}</g>`, detail: '120 560 330 412' };
		}
		case 'mittens': {
			const mitten = cloth('M 300 640 C 296 520 286 420 300 330 C 314 240 380 210 430 236 C 486 262 500 340 498 440 C 530 420 566 420 580 450 C 592 480 560 520 530 556 C 506 584 500 610 500 640 Z', c, { overlay: '<rect width="800" height="1000" fill="url(#fleck)" opacity=".7"/>', folds: fold('M 498 440 C 480 500 484 560 490 640', 18, 0.28) + shine('M 336 300 C 320 420 330 540 332 640', 26, 0.2) }) + ribs('M 292 630 Q 400 650 508 630 L 512 780 Q 400 804 288 780 Z', c) + `<path d="M 290 700 Q 400 722 510 700" stroke="${a}" stroke-width="16" fill="none"/>`;
			return { art: `<g transform="translate(110 -20) rotate(8 400 500)">${mitten}</g><g transform="translate(-10 40) matrix(-1 0 0 1 740 0) rotate(8 400 500)">${mitten}</g>` + label(226, 560, 60, 32), detail: '120 480 330 412' };
		}
		case 'gaiter':
			return {
				art: `<ellipse cx="400" cy="276" rx="150" ry="44" fill="${darker(c, 0.5)}"/>` + label(368, 286, 64, 34) + cloth('M 250 276 C 250 316 330 326 400 326 C 470 326 550 316 550 276 C 566 420 560 600 584 760 C 560 812 480 826 400 826 C 320 826 240 812 216 760 C 240 600 234 420 250 276 Z', c, {
					overlay: `<g fill="none" stroke="${a}" stroke-width="5" opacity=".9"><path d="M 180 640 L 280 520 L 330 580 L 400 470 L 470 580 L 520 520 L 620 640"/><path d="M 180 680 L 280 560 L 330 620 L 400 510 L 470 620 L 520 560 L 620 680" opacity=".5"/></g>`,
					folds: fold('M 256 380 Q 400 440 546 370', 22, 0.2) + fold('M 244 520 Q 380 470 552 540', 20, 0.18) + fold('M 236 660 Q 420 730 570 640', 24, 0.2) + shine('M 320 340 C 300 480 310 640 296 810', 32, 0.18)
				}), detail: '236 300 330 412'
			};
	}
	throw new Error(`No drawing for ${kind} (${colour})`);
}

// --- pages ------------------------------------------------------------------------------------

const DEFS = `<defs>
	<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
	<filter id="blur-wide" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
	<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="6" dy="16" stdDeviation="16" flood-color="#23282e" flood-opacity=".3"/></filter>
	<filter id="pile"><feTurbulence type="fractalNoise" baseFrequency=".045 .06" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 1.9"/></filter>
	<linearGradient id="light"><stop offset=".12" stop-color="#0b0f14" stop-opacity=".1"/><stop offset=".34" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#0b0f14" stop-opacity=".24"/></linearGradient>
	<radialGradient id="ground" cx=".42" cy=".36" r=".85"><stop stop-color="#f4f4f2"/><stop offset="1" stop-color="#dfe0dc"/></radialGradient>
	<linearGradient id="baffle" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="314" spreadMethod="repeat"><stop stop-color="#0b0f14" stop-opacity=".5"/><stop offset=".12" stop-color="#0b0f14" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity=".2"/><stop offset=".72" stop-color="#0b0f14" stop-opacity=".06"/><stop offset="1" stop-color="#0b0f14" stop-opacity=".42"/></linearGradient>
	<pattern id="ribs" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="5" height="12" fill="#0b0f14"/><rect x="7" width="3" height="12" fill="#fff" opacity=".5"/></pattern>
	<pattern id="ribs-h" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="5" fill="#0b0f14"/></pattern>
	<pattern id="ribs-wide" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="8" height="22" fill="#0b0f14" opacity=".7"/><rect x="12" width="6" height="22" fill="#fff" opacity=".5"/></pattern>
	<pattern id="knit" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 0 L7 8 L14 0" fill="none" stroke="#0b0f14" stroke-width="2.4"/><path d="M0 5 L7 13 L14 5" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5"/></pattern>
	<pattern id="knit-fine" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 0 L4 5 L8 0" fill="none" stroke="#0b0f14" stroke-width="1.4"/></pattern>
	<pattern id="waffle" width="16" height="16" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="10" height="10" fill="#0b0f14" opacity=".28"/><rect x="3" y="3" width="10" height="3" fill="#0b0f14" opacity=".3"/></pattern>
	<pattern id="canvas" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5 H3 M3 4.5 H6" stroke="#0b0f14" stroke-width="1.6"/><path d="M4.5 0 V3" stroke="#fff" stroke-width="1"/></pattern>
	<pattern id="fleck" width="46" height="46" patternUnits="userSpaceOnUse"><g fill="#fff"><rect x="4" y="9" width="6" height="2"/><rect x="28" y="4" width="5" height="2"/><rect x="18" y="30" width="6" height="2"/><rect x="38" y="24" width="5" height="2"/></g><g fill="#0b0f14"><rect x="14" y="16" width="6" height="2"/><rect x="34" y="38" width="6" height="2"/><rect x="6" y="40" width="5" height="2"/></g></pattern>
	<pattern id="diamond" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 0 L60 60 M60 0 L0 60" stroke="#0b0f14" stroke-width="3" opacity=".5"/><path d="M0 4 L60 64 M60 4 L0 64 M0 -56 L60 4" stroke="#fff" stroke-width="3" opacity=".22"/></pattern>
	<pattern id="check" width="84" height="84" patternUnits="userSpaceOnUse"><rect width="42" height="84" fill="#0b0f14" opacity=".34"/><rect width="84" height="42" fill="#0b0f14" opacity=".34"/><path d="M63 0 V84 M0 63 H84" stroke="#f3e7cf" stroke-width="3" opacity=".75"/><path d="M21 0 V84 M0 21 H84" stroke="#f3e7cf" stroke-width="1.5" opacity=".35"/></pattern>
</defs>`;

const svg = (content: string, box: string, w: number, h: number) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" style="display:block">${DEFS}${content}</svg>`;

/** Layers of mountains, the nearest the darkest */
function landscape(w: number, h: number, sky: string[], layers: string[], seed: number, sun: { x: number; y: number; r: number }) {
	const random = (i: number) => { const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); };
	const ridge = (y: number, amplitude: number, steps: number, k: number) => {
		let d = `M 0 ${h} L 0 ${y}`;
		let level = 0;
		for (let i = 1; i <= steps; i++) {
			const x = (i / steps) * w;
			level = level * 0.55 + (random(i * 7 + k * 101) - 0.5) * amplitude;
			d += ` L ${(x - w / steps / 2).toFixed(0)} ${(y - Math.abs(level) - random(i + k * 53) * amplitude * 0.35).toFixed(0)} L ${x.toFixed(0)} ${(y - level * 0.4).toFixed(0)}`;
		}
		return d + ` L ${w} ${h} Z`;
	};
	return `<defs><linearGradient id="sky" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${i / (sky.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>
		<radialGradient id="sun"><stop stop-color="#fff6df" stop-opacity=".95"/><stop offset=".18" stop-color="#ffeecb" stop-opacity=".6"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
		<filter id="mist" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="40"/></filter></defs>
		<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="${sun.x}" cy="${sun.y}" r="${sun.r}" fill="url(#sun)"/>` +
		layers.map((c, i) => {
			const y = h * (0.52 + i * (0.42 / layers.length));
			return `<path d="${ridge(y, (h * 0.32) / (1 + i * 0.75), 9 + i * 5, i + 1)}" fill="${c}"/>` + (i < layers.length - 1 ? `<ellipse cx="${w / 2}" cy="${y + h * 0.09}" rx="${w * 0.7}" ry="${h * 0.045}" fill="${lighter(c, 0.45)}" opacity=".5" filter="url(#mist)"/>` : '');
		}).join('');
}

const tent = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="4" rx="150" ry="10" fill="#0b0f14" opacity=".4"/>
	<path d="M -130 0 C -96 -110 -40 -150 0 -150 C 40 -150 96 -110 130 0 Z" fill="#cf7a3a"/><path d="M 0 -150 C 40 -150 96 -110 130 0 H 46 Z" fill="#9d5526"/><path d="M -34 0 L 2 -118 L 46 0 Z" fill="#ffdf9a"/><path d="M -34 0 L 2 -118 L 6 0 Z" fill="#f3b865"/></g>`;
const pines = (points: Array<[number, number, number]>, c: string) => points.map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M 0 -170 L 26 -110 H 14 L 42 -58 H 24 L 58 0 H -58 L -24 -58 H -42 L -14 -110 H -26 Z" fill="${c}"/>`).join('');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-images-'));
const browser = await chromium.launch();
const page = await browser.newPage();
let bytes = 0;
let files = 0;

async function save(markup: string, w: number, h: number, name: string, widths: number[], quality: number) {
	await page.setViewportSize({ width: w, height: h });
	await page.setContent(`<body style="margin:0">${markup}</body>`);
	const png = path.join(temp, 'image.png');
	await page.screenshot({ path: png });
	for (const width of widths) {
		const file = path.join(OUT, `${name}-${width}.webp`);
		fs.mkdirSync(path.dirname(file), { recursive: true });
		execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-resize', String(width), '0', png, '-o', file]);
		bytes += fs.statSync(file).size;
		files++;
	}
}

for (const product of catalogue) {
	if (!product.slug.includes(only)) continue;
	for (const { id, hex } of product.colours) {
		for (const view of product.views) {
			const { art, detail } = draw(product.kind, id, hex, view === 'back');
			const box = view === 'detail' ? detail : '20 0 760 950';
			const ground = '<rect x="-200" y="-200" width="1200" height="1400" fill="url(#ground)"/>';
			await save(svg(`${ground}<g filter="url(#shadow)">${art}</g>`, box, 960, 1200), 960, 1200, `products/${product.slug}-${id}-${view}`, [400, 800], 62);
		}
	}
}

if ('hero'.includes(only) || !only) {
	const hero = landscape(2000, 1100, ['#2d4a5c', '#6f8d99', '#d9b999', '#f1d3ab'], ['#8ba0a5', '#647f86', '#446067', '#2c444a', '#1a2d32'], 3, { x: 1420, y: 470, r: 520 }) +
		tent(1390, 1006, 0.62) + pines([[60, 1080, 1.5], [150, 1100, 1.9], [270, 1096, 1.3], [1760, 1090, 1.6], [1860, 1110, 2.1], [1960, 1090, 1.5], [1660, 1086, 1]], '#101e22');
	await save(svg(hero, '0 0 2000 1100', 2000, 1100), 2000, 1100, 'hero', [960, 2000], 78);
	const repair = landscape(1600, 1000, ['#c9d4d3', '#e6e2d3', '#efe3cb'], ['#a9b6b1', '#83958d', '#5d7268', '#3a5047'], 11, { x: 380, y: 330, r: 420 }) + pines([[80, 1010, 1.4], [200, 1020, 1.8], [330, 1010, 1.2], [1300, 1010, 1.3], [1420, 1020, 1.9], [1540, 1010, 1.5]], '#22332c');
	await save(svg(repair, '0 0 1600 1000', 1600, 1000), 1600, 1000, 'workshop', [800, 1600], 78);
}

await browser.close();
fs.rmSync(temp, { recursive: true });
console.log(`${files} files, ${(bytes / 1e6).toFixed(2)} MB`);
