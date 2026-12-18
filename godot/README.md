# Tradewinds — Godot edition

The same game, rebuilt natively in **Godot 4.7.2** and exported to WebAssembly
for the browser. Sailing, trading, consorts, sea events, battles, quests and
saves are all implemented here; the *content* (twelve harbours, three captains,
twelve commodities, the prose) is shared with the web build and is original to
this project.

Godot is the only published game. The prototype in `../src` is kept for parity
and regression tests, not shipped. See [Build plans](../docs/Build-plans.md)
for desktop, mobile and web packaging and release checks.

## Run it

Open `godot/project.godot` in Godot 4.7.2 and press **F5**. Restart the
editor after changing graphics drivers. On Windows the project uses ANGLE
(Direct3D 11) first, caps the game at 60 FPS and skips redundant draws on
static screens. Other platforms keep their existing renderer settings.

```bash
# Desktop, from the repository root
godot --path godot

# Web, into godot/build/web/
GODOT=/path/to/Godot_v4.7.2-stable_linux.x86_64 tools/build-godot.sh
python3 -m http.server 8123 --directory godot/build/web    # then open :8123
```

`vendor.sh` will fetch the pinned engine and (given a URL) the web export
templates into `~/.local`, so a fresh machine needs one command.

## Rules, not rendering, in tests

The rules layer has no rendering dependency and is covered by a headless suite:

```bash
godot --headless --path godot -s res://tests/smoke.gd
```

The suite checks data integrity, deterministic pricing, the buy/sell
spread, specialty and demand pricing, hold limits, contraband and heat, voyage
timing, battle termination, ship purchase and hull sizing, every upgrade,
consorts including the three-ship cap, the bank and loan limits, quest stages
through to completion and reward, isolated save round-tripping and recovery from a truncated file, every sea event and every
choice resolving, and the three ending thresholds. Exits non-zero on any failure,
so it is safe to put in CI.

Use `godot --headless --path godot -s res://tests/journey.gd` to exercise
the menus, restart a voyage, finish a battle and confirm retirement. The
two suites use temporary slots under `res://.godot/` after import.

## Layout

| Path | What lives there |
| --- | --- |
| `scripts/Data.gd` | Every noun in the game: goods, ports, factions, hulls, upgrades, consorts, officers, relics, captains. |
| `scripts/Rng.gd` | Deterministic PRNG, arithmetic-identical to the web build so a voyage replays the same. |
| `scripts/Economy.gd` | Seeded prices, available stock, fairness bands and trade recommendations. |
| `scripts/Exchange.gd` | Merchant circuits, temporary shortages, eligible cargo and delivery awards. |
| `scripts/SeaView.gd` | Animated harbour and battle views with hull feedback. |
| `scripts/Actions.gd` | Every rule that changes the world: trading, time, voyages, battle, shipyard, bank, tavern, quests. |
| `scripts/GameState.gd` | The voyage itself: construction, derived values, and JSON saves to `user://`. |
| `scripts/SeaEvents.gd` | Ten voyage encounters with checks, effects and fights. |
| `scripts/Theme.gd` | The palette and type from the web build's design system, as one Godot `Theme`. |
| `scripts/Main.gd` | The shell: title, header ledger, eight tabs, voyage cards, battle, modals. |
| `scripts/screens/` | One file per tab: Chart, Port, Market, Shipyard, Tavern, Palace, Career, Journal. |
| `tests/smoke.gd` | The headless rules suite described above. |

## Notes on the port

- **GL Compatibility** renderer throughout: it is the only backend that reliably
  runs the wasm export on mid-range mobile GPUs.
- **No threads** (`web_nothreads_*` templates). Threaded builds need
  `SharedArrayBuffer` and cross-origin isolation headers, which GitHub Pages
  cannot set. The single-threaded build works on Pages as-is.
- The UI is built in code rather than in `.tscn` files, which keeps the whole
  interface reviewable as diffs and avoids binary scene churn.
- Saves go to `user://voyage.json` with a rotating `.bak` file. The browser export uses Godot’s persistent virtual filesystem.
- The web export under `godot/build/web/` is tracked. Rebuild it with Godot 4.7.2 after source changes. The static build copies it to `_site/` as the only playable edition.

## Keyboard

`1`–`8` switch between the eight tabs, `C` chart, `M` market, `S` shipyard,
`J` journal, `H` help, and `Esc` Settings while no other dialog is open. Use Tab to navigate controls and Enter to activate the focused control.
