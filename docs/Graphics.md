# Graphics review

The title painting, office interiors and captain portraits establish a strong style. The best new art will use the same deep blue-green shadows, cream highlights, ink outlines and warm brass accents. Keep names, prices, instructions and dialogue in the interface so they stay legible as the window changes size.

## What still needs art

These are suggested additions to the game. The existing screens load without these illustrations.

| Priority | Screen | Missing artwork | Suggested first pass |
| --- | --- | --- | --- |
| 1 | Encounters at sea | 10 story illustrations | Start with the dark ship in *A Ship With No Lamps*, the creature in *The Long Back* and the false lights in *Lanterns on the Rocks*. Use a wide composition with the subject near the centre. |
| 2 | Merchant races | Three rival portraits and identifying pennants | Give Nell Rook, Oswin Reed and Tala Penn distinct faces and colours. Repeat their pennants in the race board and route indicators. |
| 3 | Tavern | Six officer portraits | Draw the bosun, gunner, carpenter, surgeon, navigator and purser as a matched group. Reuse their headshots once hired. |
| 4 | Passage and battle | Weather and damage states | Differentiate calm, fog, squalls, shoals and debris. Add a torn-sail state for badly damaged ships and a sinking or retreating pose. |
| 5 | Tavern, journal and shipyard | Six relic icons and six upgrade icons | Use the cargo miniatures as the size and contrast reference. Reuse owned-item icons in the journal. |
| 6 | Factions and contracts | Three heraldic seals | Give the Crown, Salt Guild and Free Captains a distinct shape alongside the existing faction colours. Repeat each seal on relevant orders. |
| 7 | Market and retirement | A dedicated waterfront market painting and three closing scenes | Show the trading stalls in a short banner. Commission separate scenes for a quiet retirement, a merchant fortune and a legendary voyage. |

## What is covered

- All 12 ports have an individual chart landmark that also appears in the animated harbour. The terrain behind the skyline still shares the same visual structure.
- The chart includes coastlines, shallows, ports, survey lines and the selected course.
- All six flagships, three consorts and two enemy colour variants have illustrated profiles. The two opponents use the brig and frigate hulls.
- All 12 commodities have distinct colour icons.
- Existing art covers all three playable captains, the title and six office interiors.

## Maintaining the artwork

The web edition draws the original vectors from `src/art/atlas.js`, `landmarks.js`, `fleet.js` and `cargo.js`. After editing them, run `node tools/draw-art.mjs` to refresh the 36 SVG textures in `godot/assets/art/illustrations/`. Import the Godot project before testing or exporting.

Run `node --test tests/regression.test.mjs` to check the generated copies against the source vectors. The Godot journey test checks that all illustrations load and that the first journal objective has enough width to wrap.
