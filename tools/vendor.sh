#!/usr/bin/env bash
# Fetch the pinned Godot engine (and, if asked, the web export templates)
# into ~/.local so tools/build-godot.sh can run on a fresh machine.
#
#   tools/vendor.sh                      # engine only
#   TEMPLATES_URL=https://… tools/vendor.sh   # engine + web templates
#
# The templates are the reason this script exists: the official
# export_templates.tpz bundles every platform and is ~1.3 GB, while the web
# build needs two zips totalling ~60 MB. Point TEMPLATES_URL at an archive
# that unpacks to web_nothreads_release.zip and web_nothreads_debug.zip.
set -euo pipefail

VERSION="4.7.2-stable"
ENGINE="Godot_v${VERSION}_linux.x86_64"
BIN_DIR="${HOME}/.local/bin"
TPL_DIR="${XDG_DATA_HOME:-${HOME}/.local/share}/godot/export_templates/4.7.2.stable"

say() { printf '  %s\n' "$*"; }

mkdir -p "$BIN_DIR" "$TPL_DIR"

if [[ -x "$BIN_DIR/godot" ]] && "$BIN_DIR/godot" --version 2>/dev/null | grep -q '^4\.7\.2'; then
  say "engine already present: $("$BIN_DIR/godot" --version | head -1)"
else
  say "downloading $ENGINE"
  url="https://github.com/godotengine/godot/releases/download/${VERSION}/${ENGINE}.zip"
  curl -fsSL -o /tmp/godot-engine.zip "$url"
  unzip -q -o /tmp/godot-engine.zip -d /tmp/godot-engine
  install -m 0755 "/tmp/godot-engine/${ENGINE}" "$BIN_DIR/godot"
  rm -rf /tmp/godot-engine.zip /tmp/godot-engine
  say "installed to $BIN_DIR/godot"
fi

if [[ -n "${TEMPLATES_URL:-}" ]]; then
  say "downloading web export templates"
  curl -fsSL "$TEMPLATES_URL" -o /tmp/godot-web-templates.zip
  unzip -q -o /tmp/godot-web-templates.zip -d "$TPL_DIR"
  rm -f /tmp/godot-web-templates.zip
  say "installed to $TPL_DIR"
elif [[ -f "$TPL_DIR/web_nothreads_release.zip" ]]; then
  say "web templates already present"
else
  say "no TEMPLATES_URL set and no web templates installed"
  say "the engine alone can run the game but cannot export it for the web"
fi
