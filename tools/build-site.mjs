// Publish only the committed Godot web export. The old browser prototype is
// retained for tests, but its HTML, scripts and assets never enter _site.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';

const source = new URL('../godot/build/web/', import.meta.url);
const output = new URL('../_site/', import.meta.url);
const files = [
  'index.html', 'index.js', 'index.wasm', 'index.pck', 'index.png',
  'index.audio.worklet.js',
  'index.audio.position.worklet.js',
];

// Validate before removing the previous successful output. Never fall back
// to a different game if a committed export is missing or incomplete.
for (const file of files) {
  const info = await stat(new URL(file, source)).catch(() => null);
  if (!info?.isFile() || info.size === 0) throw new Error(`Missing Godot export: ${file}. Run npm run godot:build.`);
}
// A stable pack URL could load stale game code after Pages publishes a new
// index.html. Address the pack by content while keeping the page URL and save
// origin unchanged.
const pack = await readFile(new URL('index.pck', source));
const revision = createHash('sha256').update(pack).digest('hex').slice(0, 16);
const packName = `index.${revision}.pck`;
const shell = await readFile(new URL('index.html', source), 'utf8');
const configLine = /const GODOT_CONFIG = (\{[^\n]*\});/;
const match = shell.match(configLine);
if (!match) throw new Error('Cannot find the Godot export configuration.');
const config = JSON.parse(match[1]);
config.mainPack = packName;
config.fileSizes = { [packName]: pack.length, 'index.wasm': (await stat(new URL('index.wasm', source))).size };
const icons = await Promise.all([
  ['ship-tab.png', 'icon', 'image/png', '32x32', 'index.icon.png'],
  ['ship-bookmark.svg', 'icon', 'image/svg+xml', 'any'],
  ['ship-bookmark.png', 'apple-touch-icon', 'image/png', '180x180', 'index.apple-touch-icon.png'],
].map(async ([source, rel, type, sizes, legacy]) => {
  const bytes = await readFile(new URL(`../assets/web/${source}`, import.meta.url));
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const name = source.replace(/\.[^.]+$/, (ext) => `.${hash}${ext}`);
  return { name, bytes, legacy, link: `<link rel="${rel}" type="${type}" sizes="${sizes}" href="${name}">` };
}));
const html = shell.replace(configLine, () => `const GODOT_CONFIG = ${JSON.stringify(config)};`)
  .replace(/<link\b[^>]*rel="(?:icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('</head>', `${icons.map(({ link }) => `  ${link}`).join('\n')}\n</head>`);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files.filter((name) => name !== 'index.html' && name !== 'index.pck')) {
  await cp(new URL(file, source), new URL(file, output));
}
for (const { name, bytes, legacy } of icons) {
  await writeFile(new URL(name, output), bytes);
  if (legacy) await writeFile(new URL(legacy, output), bytes);
}
await writeFile(new URL('index.html', output), html);
await writeFile(new URL(packName, output), pack);
await writeFile(new URL('.nojekyll', output), '');

// Preserve old links under the project subpath, with no second game copy.
const legacy = new URL('godot/', output);
await mkdir(legacy);
await writeFile(new URL('index.html', legacy), `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Tradewinds moved</title>
<meta http-equiv="refresh" content="0; url=../">
<p><a href="../">Play Tradewinds</a></p>
</html>\n`);
console.log(`Published ${files.length} Godot export files at _site/ and a redirect at _site/godot/.`);
