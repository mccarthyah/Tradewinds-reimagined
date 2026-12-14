#!/usr/bin/env bash
# Prove the two builds agree, end to end, in one command.
#
#   tools/parity.sh
#
# Boots both implementations on the same fixed seed, has each dump a trace of
# prices, stocks, fairness bands, trade outcomes, voyage costs, a full battle
# and the raw RNG stream, then diffs the two. Exits non-zero on any difference.
#
# Needs a Godot 4.7.2 binary. Set GODOT=/path/to/godot, or have `godot` on PATH.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GODOT="${GODOT:-godot}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if ! command -v "$GODOT" >/dev/null 2>&1; then
  echo "Godot not found at '$GODOT'. Set GODOT=/path/to/godot and retry." >&2
  exit 1
fi

say() { printf '  %s\n' "$*"; }

say "dumping the web build's rules"
node "$ROOT/tools/parity-dump.mjs" "$TMP/web.json" >/dev/null

say "dumping the Godot build's rules"
"$GODOT" --headless --path "$ROOT/godot" \
  -s res://tests/parity_dump.gd -- "$TMP/godot.json" 2>&1 | grep -E 'wrote|ERROR' || true

if [[ ! -s "$TMP/godot.json" ]]; then
  echo "The Godot side produced no trace; the export or scripts are broken." >&2
  exit 1
fi

echo
node "$ROOT/tools/parity.mjs" "$TMP/web.json" "$TMP/godot.json"
