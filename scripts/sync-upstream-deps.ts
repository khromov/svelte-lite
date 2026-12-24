/**
 * Pins this repo's dependencies to the versions in upstream's lockfile, so that the
 * suite runs on the same jsdom, vitest, parser etc. as it does in the Svelte repo.
 * Expected output in the samples depends on those, down to transitive dependencies.
 *
 * Dependencies that upstream also has are pinned in `devDependencies`, and everything
 * they pull in is pinned through `overrides`. Run this after moving the submodule.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { ROOT, UPSTREAM_ROOT } from '../harness/paths.ts';

type Versions = Record<string, string>;

interface Lockfile {
	importers: Record<
		string,
		Partial<Record<'dependencies' | 'devDependencies', Record<string, { version: string }>>>
	>;
	snapshots: Record<string, { dependencies?: Versions }>;
}

const lock: Lockfile = parse(fs.readFileSync(path.join(UPSTREAM_ROOT, 'pnpm-lock.yaml'), 'utf8'));

/** `4.1.7(@types/node@20.19.17)(jsdom@25.0.1)` → `4.1.7` */
const bare = (version: string) => version.replace(/\(.*$/, '');

/** Everything upstream depends on directly, with the peer suffix that snapshot keys have */
const direct: Versions = {};

for (const importer of ['.', 'packages/svelte']) {
	const { dependencies, devDependencies } = lock.importers[importer];

	for (const [name, { version }] of Object.entries({ ...devDependencies, ...dependencies })) {
		if (!version.startsWith('link:')) direct[name] = version;
	}
}

const package_file = path.join(ROOT, 'package.json');
const pkg = JSON.parse(fs.readFileSync(package_file, 'utf8'));
const own: Versions = pkg.devDependencies;

/** Every version of every package that our shared dependencies pull in */
const closure = new Map<string, Set<string>>();
const queue = Object.keys(own)
	.filter((name) => direct[name])
	.map((name) => `${name}@${direct[name]}`);
const seen = new Set(queue);

for (const key of queue) {
	// optional dependencies are platform-specific binaries, which their parent pins exactly
	for (const [name, version] of Object.entries(lock.snapshots[key]?.dependencies ?? {})) {
		// an aliased dependency has the key of its target as its version
		const child = lock.snapshots[version] ? version : `${name}@${version}`;
		const target = child.slice(0, child.indexOf('@', 1));

		closure.set(target, (closure.get(target) ?? new Set()).add(bare(child.slice(target.length + 1))));

		if (!seen.has(child)) {
			seen.add(child);
			queue.push(child);
		}
	}
}

const overrides: Versions = {};
const ambiguous: string[] = [];

for (const name of [...closure.keys()].sort()) {
	const versions = [...closure.get(name)!];

	if (own[name]) {
		// ours directly, but upstream only has it through something else (vite)
		if (!direct[name] && versions.length === 1) direct[name] = versions[0];
	} else if (versions.length === 1) {
		overrides[name] = versions[0];
	} else {
		ambiguous.push(`${name} (${versions.join(', ')})`);
	}
}

const expected: Versions = { ...overrides };

for (const name of Object.keys(own)) {
	if (!direct[name]) continue;
	expected[name] = own[name] = bare(direct[name]);
}

pkg.overrides = overrides;
fs.writeFileSync(package_file, JSON.stringify(pkg, null, '\t') + '\n');
execFileSync('npm', ['install'], { cwd: ROOT, stdio: 'pipe' });
// `npm install` keeps a second copy of a package that the old versions needed
execFileSync('npm', ['dedupe'], { cwd: ROOT, stdio: 'pipe' });

const mismatched: string[] = [];
const locked = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
const places = Object.keys(locked.packages);

for (const [name, version] of Object.entries(expected)) {
	// What others pull in can also be installed below the package that needs it, where npm puts it
	// if its version went down. An override goes for every copy
	const installed = places
		.filter((place) =>
			own[name] ? place === `node_modules/${name}` : place.endsWith(`node_modules/${name}`)
		)
		.map((place) => path.join(ROOT, place, 'package.json'))
		.filter((file) => fs.existsSync(file))
		.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')).version);

	if (installed.length === 0 || installed.some((found) => found !== version)) {
		const found = installed.join(', ') || 'not installed';
		mismatched.push(`${name}: expected ${version}, found ${found}`);
	}
}

const unpinned = Object.keys(own).filter((name) => !direct[name]);

console.log(
	`Pinned ${Object.keys(expected).length - Object.keys(overrides).length} dependencies ` +
		`and ${Object.keys(overrides).length} overrides to upstream's lockfile`
);
console.log(`Not in upstream's lockfile, left as they are: ${unpinned.join(', ') || 'none'}`);

if (ambiguous.length > 0) {
	console.log(`Upstream has several versions, left to the resolver: ${ambiguous.join(', ')}`);
}

if (mismatched.length > 0) {
	console.log(`\nInstalled versions that differ from upstream's:\n  ${mismatched.join('\n  ')}`);
	process.exit(1);
}
