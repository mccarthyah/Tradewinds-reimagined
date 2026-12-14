// Guards cross-implementation parity: the web build and the Godot port must
// produce identical numbers from identical seeds.
//
// The Godot half needs a real engine, so this test skips cleanly when one is
// not available (a plain `npm test` on a machine without Godot). Run it for
// real with GODOT=/path/to/godot npm test, or via tools/parity.sh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GODOT = process.env.GODOT || 'godot';
const root = fileURLToPath(new URL('..', import.meta.url));

function haveGodot() {
  try {
    const r = spawnSync(GODOT, ['--version'], { encoding: 'utf8', timeout: 20000 });
    return r.status === 0 && /^4\.7/.test((r.stdout || '').trim());
  } catch {
    return false;
  }
}

const available = haveGodot();

test('web and Godot produce identical rules traces', { skip: !available && 'Godot 4.7.2 not on PATH (set GODOT=...)' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'parity-'));
  const webPath = join(dir, 'web.json');
  const godotPath = join(dir, 'godot.json');
  try {
    execFileSync(process.execPath, [join(root, 'tools/parity-dump.mjs'), webPath], { stdio: 'pipe' });

    // Godot writes into its own user:// sandbox as well as the path we pass;
    // HOME is left alone so it uses the caller's templates.
    const run = spawnSync(GODOT, [
      '--headless', '--path', join(root, 'godot'),
      '-s', 'res://tests/parity_dump.gd', '--', godotPath,
    ], { encoding: 'utf8', timeout: 120000 });
    assert.equal(run.status, 0, `Godot dump failed: ${run.stderr || run.stdout}`);

    const web = JSON.parse(readFileSync(webPath, 'utf8'));
    const godot = JSON.parse(readFileSync(godotPath, 'utf8'));

    // Compare every leaf. Numbers must match to within float noise only.
    const diffs = [];
    const walk = (a, b, path) => {
      if (typeof a === 'number' && typeof b === 'number') {
        const scale = Math.max(1, Math.abs(a), Math.abs(b));
        if (Math.abs(a - b) > 1e-6 * scale) diffs.push(`${path}: ${a} vs ${b}`);
        return;
      }
      if (a && b && typeof a === 'object' && typeof b === 'object') {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          walk(a[k], b[k], path ? `${path}.${k}` : k);
        }
        return;
      }
      if (a !== b) diffs.push(`${path}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
    };
    walk(web, godot, '');
    assert.equal(diffs.length, 0, `parity broke:\n  ${diffs.slice(0, 20).join('\n  ')}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
