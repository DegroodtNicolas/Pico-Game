// Post-build sanity check (`npm run check:dist`): the production build must be
// installable and fully precached, with only relative URLs (GitHub Pages sub-path safe).
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const dist = 'dist';
const errors = [];
const fail = (m) => errors.push(m);

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
if (!existsSync(dist)) {
  console.error('dist/ missing: run `npm run build` first');
  process.exit(1);
}
const files = walk(dist).map((f) => relative(dist, f).split(sep).join('/'));

const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
if (sw.includes('__VERSION__') || sw.includes('/*PRECACHE*/')) fail('sw.js placeholders were not replaced');
const match = sw.match(/const PRECACHE = (\[.*?\]);/s);
const precache = match ? JSON.parse(match[1]) : [];
for (const f of files.filter((f) => f !== 'sw.js')) {
  if (!precache.includes(`./${f}`)) fail(`not precached: ${f}`);
}
if (!precache.includes('./')) fail('"./" (app shell) not precached');

const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
if (manifest.display !== 'standalone') fail('manifest.display must be standalone');
for (const icon of manifest.icons) if (!files.includes(icon.src)) fail(`manifest icon missing: ${icon.src}`);
if (!manifest.icons.some((i) => i.sizes === '192x192') || !manifest.icons.some((i) => i.sizes === '512x512')) {
  fail('manifest needs 192 and 512 icons');
}
if (manifest.start_url.startsWith('/') || manifest.scope.startsWith('/')) fail('manifest start_url/scope must be relative');

const html = readFileSync(join(dist, 'index.html'), 'utf8');
if (/(?:src|href)="\/(?!\/)/.test(html)) fail('index.html has root-absolute URLs (breaks GitHub Pages sub-path)');
if (/https?:\/\/(?!www\.w3\.org)/.test(html)) fail('index.html references an external URL');

if (errors.length) {
  console.error('check:dist FAILED\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`check:dist OK (${precache.length} precached entries)`);
