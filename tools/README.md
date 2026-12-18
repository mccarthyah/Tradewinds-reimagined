# Tools

- `tools/sim.mjs` — economy simulation. Runs an "optimal" trader for N voyages
  across several seeds and prints the ending purse, so balance changes can be
  checked for runaway growth. `node tools/sim.mjs 40 6`.
- `tools/chart-preview.mjs` — rasterises the procedural chart and ship art to
  PNGs for visual review. It expects `@resvg/resvg-js` to be installed
  (`npm i --no-save @resvg/resvg-js`) and writes to `/tmp`.
- `tools/smoke.mjs` / `tools/render-screen.mjs` — DOM-shim harnesses used for
  development; `npm test` uses `tests/playthrough.test.mjs`.
