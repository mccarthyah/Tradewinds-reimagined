// Publish only the committed Godot web export. The old browser prototype is
// retained for tests, but its HTML, scripts and assets never enter _site.
import { cp, mkdir, rm, stat, writeFile } from 'node:fs/promises';

const source = new URL('../godot/build/web/', import.meta.url);
const output = new URL('../_site/', import.meta.url);
const files = [
  'index.html', 'index.js', 'index.wasm', 'index.pck', 'index.png',
  'index.icon.png', 'index.apple-touch-icon.png', 'index.audio.worklet.js',
  'index.audio.position.worklet.js',
];

// Validate before removing the previous successful output. Never fall back
// to a different game if a committed export is missing or incomplete.
for (const file of files) {
  const info = await stat(new URL(file, source)).catch(() => null);
  if (!info?.isFile() || info.size === 0) throw new Error(`Missing Godot export: ${file}. Run npm run godot:build.`);
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await cp(new URL(file, source), new URL(file, output));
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
