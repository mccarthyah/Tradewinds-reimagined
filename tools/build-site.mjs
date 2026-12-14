// Build the static site for GitHub Pages.
//
// The game is hand-written ES modules + DOM, served by server.mjs in development
// from the repo root (with /public mounted at /). GitHub Pages serves this repo
// from a *project* subpath (https://<user>.github.io/<repo>/), so root-absolute
// URLs like /art/title.jpg would resolve to the wrong place. This script mirrors
// the dev server's layout into _site/ and rewrites those URLs to be relative.
//
// If a Godot web export has been produced (godot/build/web/), it is copied to
// _site/godot/ as a second, engine-native build of the same game. The export is
// deliberately NOT committed: it is a 40 MB wasm payload, and CI builds it.
//
// Usage: node tools/build-site.mjs
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '_site');

// Files the browser needs. Everything else (tests, tools, server) stays out.
const COPY = ['index.html', 'src', 'styles'];
const PUBLIC = ['fonts', 'art'];

const say = (msg) => console.log(`  ${msg}`);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

// Root-absolute URLs have to become relative to whatever file references them.
// A stylesheet lives in styles/, so /fonts/x -> ../fonts/x; anything the browser
// resolves from index.html (markup or JS-generated) is relative to the site root.
function rewrite(text, { from }) {
  const prefix = from === 'styles' ? '../' : '';
  return text
    .replace(/url\((['"]?)\/(fonts|art)\//g, (_, q, dir) => `url(${q}${prefix}${dir}/`)
    .replace(/(href|src)="\/(art|fonts|styles|src)\//g, (_, attr, dir) => `${attr}="${dir}/`)
    // JS templates that build <img src="/art/..."> strings.
    .replace(/(["'`])\/(art|fonts)\//g, (_, q, dir) => `${q}${dir}/`);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const item of COPY) {
  await cp(join(ROOT, item), join(OUT, item), { recursive: true });
}
for (const dir of PUBLIC) {
  await cp(join(ROOT, 'public', dir), join(OUT, dir), { recursive: true });
}

// Rewrite every HTML/CSS/JS file we just copied.
let touched = 0;
for (const file of await walk(OUT)) {
  if (!/\.(html|css|js|mjs)$/.test(file)) continue;
  const before = await readFile(file, 'utf8');
  const scope = relative(OUT, file).split(/[\\/]/)[0];
  const after = rewrite(before, { from: scope === 'styles' ? 'styles' : 'root' });
  if (after !== before) {
    await writeFile(file, after);
    touched += 1;
  }
}

// Belt and braces: a swept check so a stray absolute path never ships silently.
const leftovers = [];
for (const file of await walk(OUT)) {
  if (!/\.(html|css|js|mjs)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  const hits = text.match(/(url\(|src=|href=)[\"']?\/(art|fonts|styles|src)\//g);
  if (hits) leftovers.push(`${relative(OUT, file)}: ${hits.slice(0, 3).join(', ')}`);
}

// Optional: the Godot build, if one has been exported into the repo.
const GODOT_EXPORT = join(ROOT, 'godot', 'build', 'web');
try {
  await cp(GODOT_EXPORT, join(OUT, 'godot'), {
    recursive: true,
    filter: (src) => !src.endsWith('.import'),
  });
  const godotFiles = await walk(join(OUT, 'godot'));
  say(`included the Godot build (${godotFiles.length} files) at /godot/`);
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
  say('no Godot build present (godot/build/web/), skipping /godot/');
}

// Jekyll ignores files/dirs beginning with an underscore (and we have none, but
// this also keeps the build predictable if that ever changes).
await writeFile(join(OUT, '.nojekyll'), '');

const files = await walk(OUT);
const bytes = (await Promise.all(files.map(async (f) => (await readFile(f)).length))).reduce((a, b) => a + b, 0);

say(`wrote ${files.length} files (${(bytes / 1024 / 1024).toFixed(1)} MB) to _site/`);
say(`rewrote root-absolute URLs in ${touched} file(s)`);
if (leftovers.length) {
  console.error('\nAbsolute URLs that survived the rewrite:');
  for (const l of leftovers) console.error(`  ${l}`);
  process.exitCode = 1;
} else {
  say('no root-absolute URLs remaining');
}
