# Tradewinds — A Voyage of Fortune

A **clean-room reimagining** of the classic age-of-sail trading-and-adventure
genre, built as an original browser game. Everything in this repository —
the world, its twelve harbours, three captains, commodities, ships, events and
every line of prose — was written and drawn from scratch for this project. No
assets, names, text or data from any published game are used.

The brief came from a video about a 20-year-old pirate trading game
([AndySlaps — *This 20 Year Old Pirate game is Ridiculously Fun!*](https://youtu.be/YPc_h54xuIQ)):
buy low and sell high, sail between ports, fight or flee, bribe the authorities,
chase quests from governors, and grow from a deckhand into a pirate legend.

## Two builds, one game

The game exists twice, from the same design and the same content:

| | Web | Godot |
| --- | --- | --- |
| Source | `src/` — plain ES modules + DOM | `godot/` — Godot 4.7.2, GDScript |
| Play | `npm start` → :5173 | `godot --path godot` |
| Ships as | `_site/` (static) | `_site/godot/` (wasm) |
| Tests | `npm test` | `godot --headless -s res://tests/smoke.gd` |

Both are deployed to Pages. The Godot edition is the engine-native port; see
[`godot/README.md`](godot/README.md) for its rules suite and layout.

```bash
# Godot: run, test, or export for the web
godot --path godot
godot --headless --path godot -s res://tests/smoke.gd
tools/build-godot.sh          # -> godot/build/web/, then picked up by npm run build
```

## Play

```bash
npm start          # serves the game at http://localhost:5173
```

No build step, no runtime dependencies: plain ES modules, a tiny static server,
and procedural SVG art. The game saves automatically to `localStorage`; the
title screen can continue a saved voyage.

```bash
npm test           # end-to-end-ish UI playthrough tests (happy-dom)
npm run sim        # economy simulation for balance checks
npm run build      # writes the static site to _site/ (for GitHub Pages)
```

### Live site

The game is published to GitHub Pages by `.github/workflows/pages.yml`:
https://mccarthyah.github.io/Tradewinds-reimagined/

Pages serves a *project* site from a subpath (`/<repo>/`), so the handful of
root-absolute URLs in the source (`/art/...`, `/fonts/...`, `/styles/...`) would
resolve to the wrong place. `tools/build-site.mjs` mirrors the dev server's
layout into `_site/` and rewrites those URLs to be relative, then sweeps the
output to prove none are left. The workflow builds and deploys `_site/` on every
push to `main`.

The Godot build is exported by `tools/build-godot.sh` and **committed** at
`godot/build/web/` (~39 MB, almost all of it the engine's wasm), so deploying it
needs no engine and no export templates — `tools/build-site.mjs` copies it to
`_site/godot/`. The export uses the **no-threads** web template, because threaded
builds require `SharedArrayBuffer` and cross-origin-isolation headers that Pages
cannot send.

### Cross-engine checks

The fixed scenarios compare the two implementations.
`tools/parity.sh` boots both on a fixed seed, has each dump a trace of prices,
stocks, fairness bands, trade outcomes, voyage costs, an extended battle sequence, captain story outcomes, account balances, 80 days of merchant races and the raw
RNG stream, and diffs them:

```
$ tools/parity.sh
parity: 3139 values compared across 13 sections, 0 differences
```

`npm start` still runs the same source live from the repo root on
`http://localhost:5173`.


### Regression checks

Run the following from the project root. Import Godot first on a fresh checkout.

```sh
godot --headless --path godot --import
godot --headless --path godot -s res://tests/smoke.gd
godot --headless --path godot -s res://tests/journey.gd
node --test tests/core.test.mjs tests/regression.test.mjs tests/parity.test.mjs
node tools/combat-sim.mjs
```

The two Godot suites write temporary slots under `godot/.godot/`. The journey
test opens the merchant board, buys the requested cargo, plots the destination and plays through the menus with a restart during an encounter, a
battle and retirement. The Node regression tests exercise the rules and
screen actions with a minimal DOM stub. The separate browser-style tests
also need `npm install` for happy-dom. The parity test uses the `GODOT`
environment variable or an executable named `godot` on PATH.

## Artwork

See the [graphics review and missing artwork list](docs/Graphics.md) for visual priorities and instructions for refreshing the shared illustrations.

## What you do

- **Trade** twelve commodities across twelve ports in the Coral Verge. Each
  port has a *local staple* (cheap) and *local demand* (dear); prices re-roll
  every two days. Contraband is legal only in pirate coves — sell it where
  customs can see you and **Heat** rises (with fines attached).
- **Race rival merchants** from the harbour, chart or market. Nell Rook,
  Oswin Reed and Tala Penn each sail a four-port circuit. The departure
  port has extra stock at a discount and the destination pays a premium.
  Buy at the listed source and sell before the deadline. Partial sales
  count. Lost cargo and crates bought elsewhere do not qualify. The
  first ship to finish ends the price changes. The next leg opens on
  the deadline, even if you won early. Older saves start fresh races
  on their current day.
- **Sail** by choosing a heading on the chart. Passages cost days, victuals and
  stamina, and may bring squalls, shoals, piracy, privateers, derelicts,
  priests, mutinies and wreckers.
- **Fight** turn-based ship battles: fire broadsides, wear ship for the weather
  gauge, board when their hull is low, repair below decks, or strike colours.
- **Build** a fleet: six hull classes, refits and fittings, officers with real
  mechanical effects, and relics with strange talents.
- **Keep a convoy**: hire up to three escort consorts — a Picket Cutter, a Gun
  Ketch, a Salt Barge. They add hold space and guns to every broadside, and
  they draw fire that would otherwise hit you. But they cost a daily wage, slow
  the convoy, and can be lost to storm, reef or pirate. A convoy also makes
  pirates think twice before closing.
- **Bank** crowns for 0.9% weekly interest (1.05% with a purser), borrow from the Salt Guild when a cargo
  is too good to miss, and buy pardons when the Crown's interest gets hot.
- **Take errands** from governors and guildhalls — sealed dispatches, cargo
  runs, bounties, survey contracts — and each captain has a personal quest
  tying their origin to the three seas.
- **Finish Mara’s contract** by visiting Port Crescent, raising 15,000 crowns,
  then paying the Guild through the Palace tab at Crescent. The reward is
  2,500 crowns. Court jobs can be accepted once per offer.
- **Three captains**, three openings, three quarrels: Mara Vell (the ledger's
  daughter), Idris Kahal (the salt-scarred), Seraphine Quill (the longitude
  keeper).
- **Reputation** with the Crown, the Salt Guild and the Free Captains changes
  prices, ports and pardons. No single victory screen: retire a legend from the
  Ledger when your fortune is large enough, and the Verge will remember.

## Architecture

```
index.html              shell + font preloads
server.mjs              dependency-free static server (binds 0.0.0.0)
src/
  core/                 simulation, deterministic and testable without a DOM
    state.js            save-game shape, derived values, persistence
    exchange.js         recurring merchants, cargo tracking and shortages
    actions.js          trading, sailing, battle, shipyard, bank, quests
    economy.js          price model (seeded, per port/good/epoch)
    events.js           sea-encounter resolution
    quests.js           quest construction and court offers
    rng.js  util.js     seeded PRNG, dates, formatting
  data/                 pure content: goods, ports, ships, crew, events, captains
  art/                  hand-authored procedural SVG (chart, ships, icons)
  ui/
    app.js              shell, router, HUD, modals, toasts
    screens/            one module per screen, registering actions
    audio.js            synthesised sound effects (no audio files)
styles/                 design system, HUD, screens
public/art              generated paintings (title, offices, portraits)
public/fonts            Cinzel, Cormorant Garamond, IM Fell English (OFL)
tests/                  DOM-shimmed playthrough tests
tools/                  balance simulation (sim.mjs), art previews
```

The simulation is deliberately DOM-free: `src/core` can be driven from Node
(see `tools/sim.mjs`), which is how the economy was balanced. Saves are plain
JSON; the RNG state lives in the save so a reloaded voyage behaves identically.

### Fortune and battle rules

Fortune equals cash plus whole crowns on deposit plus 40 crowns per crate,
less outstanding debt. Retirement opens at 100,000, with higher endings
at 250,000 and 500,000. Keep sailing to return to the same voyage.

Firing takes one turn to reload. Another action also completes the reload.
A successful manoeuvre gives the next attack a 30% bonus. Two repair kits
are available per battle. The combat simulator runs four automated policies
for each captain against 1,000 standard opponents per policy.

### Balance notes

`npm run sim` reports an "optimal trader" run: with two consorts in company,
about 30 voyages take a starting purse of 6k to roughly 145–180k with weather
losses included (a single-hull run lands nearer 115k — a convoy only pays if
the extra hold is actually filled), so a careful
human player — who also fights, quests, and pays fines — lands in the same
order of magnitude. Legend retirement opens at 100k; the 500k ending is a
long-haul goal.

## Credits & provenance

- Design brief: the YouTube video linked above; no content was copied from it
  or from any game.
- Fonts: [Cinzel](https://github.com/NDISCOVER/Cinzel),
  [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) and
  [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English), all under
  the SIL Open Font License (see `public/fonts/OFL-*.txt`).
- Paintings (title scene, office interiors, captain portraits) were generated
  for this project and are original works.
- All code, prose, worldbuilding and SVG art: original, written for this
  repository.

This is a fan-style homage to a genre, not an adaptation: the title reuses a
genre touchstone word, but the game, its world and its content are its own.
