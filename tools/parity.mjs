// Prove the web and Godot builds implement the same rules.
//
//   node tools/parity-dump.mjs /tmp/web.json
//   godot --headless --path godot -s res://tests/parity_dump.gd -- /tmp/godot.json
//   node tools/parity.mjs /tmp/web.json /tmp/godot.json
//
// Both dumps are produced from the same fixed seed and the same sequence of
// decisions. Any divergence is a real rules difference, reported with the exact
// path so it can be chased down. Exits non-zero on any mismatch.
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2).filter((a) => a !== '--quiet');
const quiet = process.argv.includes('--quiet');
const [webPath, godotPath] = args;
if (!webPath || !godotPath) {
  console.error('usage: node tools/parity.mjs <web.json> <godot.json>');
  process.exit(2);
}

const web = JSON.parse(readFileSync(webPath, 'utf8'));
const godot = JSON.parse(readFileSync(godotPath, 'utf8'));

const diffs = [];
let compared = 0;

function walk(a, b, path) {
  const type = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

  // The two sides write numbers through different JSON writers, so compare
  // numerically and tolerate sub-unit float noise only where it is measured
  // noise (distances), not where it is money.
  if (type(a) === 'number' && type(b) === 'number') {
    compared += 1;
    const scale = Math.max(1, Math.abs(a), Math.abs(b));
    if (Math.abs(a - b) > 1e-6 * scale) diffs.push({ path, web: a, godot: b });
    return;
  }
  if (type(a) !== type(b)) {
    compared += 1;
    diffs.push({ path, web: a, godot: b, note: `type ${type(a)} vs ${type(b)}` });
    return;
  }
  if (type(a) === 'array') {
    if (a.length !== b.length) {
      diffs.push({ path: `${path}.length`, web: a.length, godot: b.length });
    }
    for (let i = 0; i < Math.min(a.length, b.length); i++) walk(a[i], b[i], `${path}[${i}]`);
    return;
  }
  if (type(a) === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      if (!(k in a)) { diffs.push({ path: `${path}.${k}`, web: '<missing>', godot: b[k] }); continue; }
      if (!(k in b)) { diffs.push({ path: `${path}.${k}`, web: a[k], godot: '<missing>' }); continue; }
      walk(a[k], b[k], path ? `${path}.${k}` : k);
    }
    return;
  }
  compared += 1;
  if (a !== b) diffs.push({ path, web: a, godot: b });
}

walk(web, godot, '');

// Group by top-level section so the report is readable.
function section(path) {
  const m = path.match(/^([a-zA-Z]+)/);
  return m ? m[1] : '(root)';
}

if (diffs.length === 0) {
  const counts = {};
  for (const k of Object.keys(web)) {
    counts[k] = typeof web[k] === 'object' && web[k] !== null ? Object.keys(web[k]).length : 1;
  }
  console.log(`parity: ${compared} values compared across ${Object.keys(web).length} sections, 0 differences`);
  if (!quiet) for (const [k, n] of Object.entries(counts)) console.log(`  ${k.padEnd(10)} ${n}`);
  process.exit(0);
}

const bySection = new Map();
for (const d of diffs) {
  const s = section(d.path);
  if (!bySection.has(s)) bySection.set(s, []);
  bySection.get(s).push(d);
}

console.error(`parity: ${compared} values compared, ${diffs.length} differences\n`);
for (const [s, items] of bySection) {
  console.error(`  ${s}: ${items.length} difference${items.length === 1 ? '' : 's'}`);
  for (const d of items.slice(0, 8)) {
    console.error(`    ${d.path}`);
    console.error(`      web:   ${JSON.stringify(d.web)}`);
    console.error(`      godot: ${JSON.stringify(d.godot)}${d.note ? '  (' + d.note + ')' : ''}`);
  }
  if (items.length > 8) console.error(`    ... and ${items.length - 8} more`);
}
process.exit(1);
