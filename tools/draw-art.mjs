// Bake the shared web vectors for Godot's texture importer.
import { mkdirSync, writeFileSync } from 'node:fs';
import { landmarkSvg } from '../src/art/landmarks.js';
import { atlas } from '../src/art/atlas.js';
import { PORTS } from '../src/data/ports.js';
import { GOODS } from '../src/data/goods.js';
import { goodIcon } from '../src/art/cargo.js';
import { vessel } from '../src/art/fleet.js';
import { SHIPS, CONSORTS, NAVAL_UPGRADES } from "../src/data/ships.js";
import { RELICS } from "../src/data/crew.js";
import { fittingIcon } from "../src/art/fittings.js";
import { factionSeals, factionSeal } from "../src/art/seals.js";

const dir = new URL('../godot/assets/art/illustrations/', import.meta.url);
mkdirSync(dir, { recursive: true });
function bake(id, svg) {
  if (!svg) throw new Error(`Missing illustration for ${id}`);
  writeFileSync(new URL(id+'.svg', dir), svg+'\n');
}
bake('verge', atlas(PORTS));
for (const p of PORTS) bake(p.id, landmarkSvg(p.id));
for (const g of GOODS) bake(g.id, goodIcon(g.glyph, { size: 96 }));
for (const ship of [...SHIPS, ...CONSORTS]) bake(ship.id, vessel(ship.id, 480));
bake('raider', vessel('brig', 480, '#ed6546'));
bake('patrol', vessel('frigate', 480, '#ffc549'));

for (const ship of SHIPS) bake(ship.id+'-torn', vessel(ship.id, 480, undefined, true));
bake('raider-torn', vessel('brig', 480, '#ed6546', true));
bake('patrol-torn', vessel('frigate', 480, '#ffc549', true));

for (const item of [...RELICS, ...NAVAL_UPGRADES]) bake(item.id, fittingIcon(item.id));

for (const id of Object.keys(factionSeals)) bake(`seal-${id}`, factionSeal(id));
