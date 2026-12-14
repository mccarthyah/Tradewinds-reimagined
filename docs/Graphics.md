# Graphics review

The title painting, office interiors and captain portraits establish a strong style. The best new art will use the same deep blue-green shadows, cream highlights, ink outlines and warm brass accents. Keep names, prices, instructions and dialogue in the interface so they stay legible as the window changes size.

## What still needs art

The Godot edition covers all seven priorities from the original review. The table tracks the illustrations not yet wired into the separate JavaScript edition.

| Priority | Screen | Missing artwork | Suggested first pass |
| --- | --- | --- | --- |
| 2 | Merchant races (browser edition) | Three rival portraits and identifying pennants | The Godot race board already shows custom portraits and pennants on its route buttons. |
| 3 | Tavern (browser edition) | Six officer portraits | Godot already shows all six portraits on the hiring cards and keeps them visible after hiring. |
| 4 | Passage and battle (browser edition) | Weather and damage states | Godot now depicts calm, fog, squalls, shoals and flotsam, plus torn sails and retreat on disengagement. |
| 5 | Tavern, journal and shipyard (browser edition) | Six relic icons and six upgrade icons | Godot displays all twelve miniatures and reuses owned-item icons in the journal. |
| 6 | Factions and contracts (browser edition) | Three heraldic seals | Godot uses distinct seals in harbours and faction standings, and repeats the issuer’s seal on offers, accepted contracts, and Crown papers. |
| 7 | Market and retirement (browser edition) | A waterfront market painting and three closing scenes | Godot shows a short waterfront banner and a different painting for each retirement tier. |

## What is covered

- Godot has illustrated title controls and navigation tabs, with five scalable button plates and a matching compass emblem for the title, app icon and boot splash. Regenerate the menu SVGs with `node tools/draw-menu.mjs`, then refresh the boot PNG with `godot --headless --path godot --script ../tools/draw-boot-emblem.gd`.

- All 10 encounters at sea have story illustrations in both editions. The matching JPEGs live in `public/art/encounters/` and `godot/assets/art/encounters/`, keyed by event ID.
- All 12 ports have an individual chart landmark that also appears in the animated harbour. The terrain behind the skyline still shares the same visual structure.
- The chart includes coastlines, shallows, ports, survey lines and the selected course.
- All six flagships, three consorts and two enemy colour variants have illustrated profiles. The two opponents use the brig and frigate hulls.
- All 12 commodities have distinct colour icons.
- Existing art covers all three playable captains, the title and six office interiors.

## Maintaining the artwork

The web edition draws the original vectors from `src/art/atlas.js`, `landmarks.js`, `fleet.js`, `cargo.js`, `fittings.js` and `seals.js`. After editing them, run `node tools/draw-art.mjs` to refresh the SVG textures in `godot/assets/art/illustrations/`. Import the Godot project before testing or exporting.

Run `node --test tests/regression.test.mjs` to check the generated copies against the source vectors. The Godot journey test checks that all illustrations load and that the first journal objective has enough width to wrap.
