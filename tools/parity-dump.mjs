// Dump a deterministic trace of the web build's rules, for comparison against
// the Godot build. Both write the same JSON shape; tools/parity.mjs compares them.
//
//   node tools/parity-dump.mjs > /tmp/web.json
//
// Everything here is seeded: the market is a pure function of the seed, and the
// state's RNG is the same integer stream the Godot port implements, so the two
// builds must land on identical numbers.
import { writeFileSync } from 'node:fs';
import { races } from '../src/core/exchange.js';
import { GOODS } from '../src/data/goods.js';
import { PORTS } from '../src/data/ports.js';
import { SHIPS } from '../src/data/ships.js';
import { newGame, netWorth } from '../src/core/state.js';
import { hashString, stateRandom } from '../src/core/rng.js';
import { priceFor, buyPrice, sellPrice, stockFor, fairBand } from '../src/core/economy.js';
import {
  battleAction, questTick, payContract, tradeSell, bankDeposit, tradeBuy, travelCost, travelCostForShip, battleSetup, advanceDay,
} from '../src/core/actions.js';

const SEED = 'parity-fixed-seed';

// A deterministic RNG: the same LCG the state itself uses.
function seededState(seed) {
  const state = newGame('mara');
  state.seed = seed;
  state.rng = hashString(seed);
  return state;
}

const trace = { seed: SEED, prices: {}, stocks: {}, bands: {}, derived: {}, trade: {}, voyage: {}, battle: {} };

// --- Prices, stock and fairness bands, for every (port, good) pair.
const s0 = seededState(SEED);
for (const p of PORTS) {
  for (const g of GOODS) {
    const key = `${p.id}|${g.id}`;
    trace.prices[key] = { buy: buyPrice(s0, p.id, g.id), sell: sellPrice(s0, p.id, g.id), fair: priceFor(s0, p.id, g.id) };
    trace.stocks[key] = stockFor(s0, p.id, g.id);
    trace.bands[key] = fairBand(s0, p.id, g.id);
  }
}

// --- Derived values on a fixed state.
const s1 = seededState(SEED);
s1.money = 6000;
s1.capacity = 30;
trace.derived.upkeep = (function upkeepPerDay() {
  // recomputed inline to avoid importing the whole state module's helpers
  const base = SHIPS.find((x) => x.id === s1.ship.id).upkeep;
  return base + Math.round(s1.ship.crew * 0.22);
})();

// --- A trade sequence, with the RNG stepped between actions.
const s2 = seededState(SEED);
const tradeLog = [];
for (const [good, qty] of [['chandlery', 5], ['salt', 3], ['rice', 4]]) {
  const r = tradeBuy(s2, good, qty);
  tradeLog.push({ good, qty, ok: r.ok, money: s2.money, cargo: { ...s2.cargo } });
}
trace.trade = { log: tradeLog, money: s2.money, used: Object.values(s2.cargo).reduce((a, b) => a + b, 0) };

// --- Voyage costs from Gullhaven to every port.
const s3 = seededState(SEED);
for (const p of PORTS) {
  if (p.id === 'gullhaven') continue;
  const base = travelCost('gullhaven', p.id);
  const ship = travelCostForShip(s3, p.id);
  trace.voyage[p.id] = { days: ship.days, dist: Math.round(base.dist * 1e6) / 1e6, food: ship.foodCost };
}

// --- A battle, driven to a conclusion by a fixed policy.
const s4 = seededState(SEED);
s4.ship.guns = 30;
s4.ship.hull = 200;
s4.ship.maxHull = 200;
const b = battleSetup(s4, 'pirate', 0.5);
trace.battle.setup = {
  enemyName: b.enemy.name, enemyHull: b.enemy.hull, enemyGuns: b.enemy.guns,
  enemyCrew: b.enemy.crew, wind: b.wind,
  playerGuns: b.player.guns, lootMoney: b.loot.money, lootGood: b.loot.good, lootQty: b.loot.qty,
};
// Consume the same RNG draws in the same order the Godot side will.
const rounds = [];
let guard = 0;
while (!b.over && guard < 40) {
  rounds.push({ round: b.round, playerHull: b.player.hull, enemyHull: b.enemy.hull });
  // Deterministic policy: broadside until the enemy is low, then board.
  const act = b.enemy.hull <= b.enemy.maxHull * 0.72 ? 'board' : 'broadside';
  const out = battleAction(s4, act);
  if (out.done) break;
  guard += 1;
}
trace.battle.rounds = rounds;
trace.battle.final = {
  over: b.over, result: b.result, playerHull: b.player.hull, enemyHull: b.enemy.hull,
  money: s4.money, morale: s4.morale,
  rep: { ...s4.rep },
};

// Compare progression and prolonged battles as well as initial prices.
trace.stories = {};
trace.tactics = [];
for (const [id, port] of [['mara', 'crescent'], ['idris', 'ketah'], ['seraphine', 'ironhold']]) {
  const s = newGame(id);
  s.port = port;
  questTick(s);
  s.money = 20000;
  s.letters.push({ kind: 'passage' });
  s.relics.push('saint_anchor');
  questTick(s);
  questTick(s);
  if (id === 'mara') payContract(s);
  trace.stories[id] = [s.stats.quests, s.quests[0].stage, s.money];
  for (let seed = 1; seed <= 12; seed++) {
    const st = newGame(id);
    st.rng = seed;
    const duel = battleSetup(st);
    for (const action of ['broadside', 'manoeuvre', 'broadside', 'repair', 'broadside', 'board']) {
      if (!st.battle) break;
      battleAction(st, action);
      trace.tactics.push([duel.player.hull, duel.enemy.hull, duel.player.crew, duel.enemy.crew,
        duel.player.reload, duel.player.repairs, duel.player.advantage, duel.result]);
    }
  }
}
const customs = seededState('probe');
customs.rng = 3;
customs.cargo.ivory = 8;
tradeSell(customs, 'ivory', 8);
bankDeposit(customs, 1000);
advanceDay(customs, 6);
trace.accounts = [customs.money, customs.bank, netWorth(customs), customs.cargo.ivory || 0, customs.heat];

// --- The RNG stream itself: 12 draws from a fixed seed.
const race = seededState(SEED);
tradeBuy(race, 'chandlery', 8);
race.port = 'crescent';
tradeSell(race, 'chandlery', 3);
trace.exchange = [races(race)];
tradeSell(race, 'chandlery', 5);
trace.exchange.push(race.money, races(race));
for (let i = 0; i < 8; i++) {
  advanceDay(race, 10);
  trace.exchange.push(races(race).map(q => [q, priceFor(race, q.from, q.good), stockFor(race, q.to, q.good)]));
}

const rs = seededState(SEED);
trace.rng = Array.from({ length: 12 }, () => Math.round(stateRandom(rs) * 1e9) / 1e9);

const out = JSON.stringify(trace, null, 1);
const target = process.argv[2];
if (target) {
  writeFileSync(target, out);
  console.log(`wrote ${target}`);
} else {
  process.stdout.write(out);
}
