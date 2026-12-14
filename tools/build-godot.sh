#!/usr/bin/env bash
# Build the Godot (engine-native) version of Tradewinds for the web.
#
# The 4.7.2 web export templates are required. Godot looks for them at
#   $HOME/.local/share/godot/export_templates/4.7.2.stable/web_nothreads_{release,debug}.zip
#
# This script is what CI runs, but it also works on a workstation:
#   tools/build-godot.sh                 # export with the installed engine
#   GODOT=/path/to/godot tools/build-godot.sh
#
# The result lands in godot/build/web/ and tools/build-site.mjs copies it to
# _site/godot/. Nothing in build/ is committed: it is a ~40 MB wasm payload.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="$ROOT/godot"
OUT="$PROJECT/build/web"
GODOT="${GODOT:-godot}"
TEMPLATE_VERSION="4.7.2.stable"
TPL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/$TEMPLATE_VERSION"

say() { printf '  %s\n' "$*"; }

if ! command -v "$GODOT" >/dev/null 2>&1; then
  echo "Godot not found at '$GODOT'. Set GODOT=/path/to/godot and retry." >&2
  exit 1
fi

version="$("$GODOT" --version 2>/dev/null | head -1)"
say "engine: $version"
case "$version" in
  4.7.2*) ;;
  *) echo "This project is pinned to Godot 4.7.2 (found $version)." >&2; exit 1 ;;
esac

if [[ ! -f "$TPL_DIR/web_nothreads_release.zip" ]]; then
  echo "Web export template missing." >&2
  echo "  expected: $TPL_DIR/web_nothreads_release.zip" >&2
  echo "  download Godot 4.7.2 export templates and install them for this engine." >&2
  exit 1
fi

say "importing assets"
"$GODOT" --headless --path "$PROJECT" --import >/dev/null 2>&1 || true

say "exporting web build"
mkdir -p "$OUT"
"$GODOT" --headless --path "$PROJECT" --export-release "Web" "$OUT/index.html"

echo
say "wrote $(find "$OUT" -maxdepth 1 -type f | wc -l | tr -d ' ') files to godot/build/web/"
du -sh "$OUT" | awk '{print "  total size: " $1}'
