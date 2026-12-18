// Economy simulation: does a sensible trader actually get richer?
// Usage: node tools/sim.mjs [voyages]
import { newGame, cargoFree, cargoUsed, capacityOf, shipDef, netWorth, upkeepPerDay, convoyDrag } from '../src/core/state.js';
import { PORTS, PORTS_BY_ID } from '../src/data/ports.js';
import { GOODS } from '../src/data/goods.js';
import { buyPrice, sellPrice, bestTrades } from '../src/core/economy.js';
import { tradeBuy, tradeSell, travelCostForShip, advanceDay, arriveAt, commissionConsort } from '../src/core/actions.js';

const VOYAGES = Number(process.argv[2] || 60);
const runs = Number(process.argv[3] || 5);
const results = [];
const CAPTAINS_IDS = ['mara','idris','seraphine'];

for (let r = 0; r < runs; r++) {
  const s = newGame(CAPTAINS_IDS[r % CAPTAINS_IDS.length]);
  s.seed = `sim-${r}`;
  s.money = 6000;
  s.cargo = {};
  s.capacity = shipDef(s).hold;
  let voyage = 0;
  const start = s.money;
  while (voyage < VOYAGES) {
    // A prudent captain adds a consort once she can afford one and the hold is the bottleneck.
    if (voyage > 6 && s.money > 14000 && s.ship.fleet.length < 2) {
      const pickId = s.ship.fleet.length === 0 ? 'picket' : 'ketch';
      commissionConsort(s, pickId);
    }
    // find the best profitable trade from here, preferring bigger margins
    const opts = [];
    for (const p of PORTS) {
      if (p.id === s.port) continue;
      const cost = travelCostForShip(s, p.id);
      for (const g of GOODS) {
        const buy = buyPrice(s, s.port, g.id);
        const sell = sellPrice(s, p.id, g.id);
        if (sell - buy <= 2) continue;
        // use the whole hold: a convoy that cannot fill its crates is just a wage bill
        const qty = Math.min(cargoFree(s), Math.floor(s.money / (buy * 1.15)), Math.max(30, Math.floor(capacityOf(s) * 0.85)));
        if (qty < 3) continue;
        const profit = (sell - buy) * qty - cost.foodCost;
        // per-day efficiency matters: a big margin on a 9-day haul may be worse
        opts.push({ p, g, buy, sell, qty, profit, days: cost.days, rate: profit / cost.days });
      }
    }
    if (!opts.length) { voyage++; continue; }
    opts.sort((a, b) => b.rate - a.rate);
    const best = opts[0];
    // head to a source port first if we are not at one; sim buys at current port
    const buyRes = tradeBuy(s, best.g.id, best.qty);
    if (!buyRes.ok) {
      // pick next candidate
      const alt = opts.find((o) => tradeBuy(s, o.g.id, o.qty).ok);
      if (!alt) { advanceDay(s, 3); voyage++; continue; }
    }
    // travel: advance days and upkeep, plus a little weather
    advanceDay(s, best.days);
    if (Math.random() < 0.3) {
      // a squall: lose some cargo or take hull damage
      if (Math.random() < 0.5 && Object.keys(s.cargo).length) {
        const id = Object.keys(s.cargo)[0];
        const lost = Math.ceil(s.cargo[id] * 0.15);
        s.cargo[id] -= lost;
        if (s.cargo[id] <= 0) delete s.cargo[id];
      } else {
        s.ship.hull = Math.max(10, s.ship.hull - 8);
        s.money = Math.max(0, s.money - 120);
      }
    }
    // sell all of that good at destination
    const qtyHeld = s.cargo[best.g.id] || 0;
    if (qtyHeld) {
      const before = s.money;
      // we are not physically at port yet; emulate sell at destination price
      s.money += sellPrice(s, best.p.id, best.g.id) * qtyHeld;
      delete s.cargo[best.g.id];
      arriveAt(s, best.p.id);
    }
    s.money = Math.max(0, s.money);
    voyage++;
  }
  results.push({ seed: r, start, end: s.money, net: s.money - start, days: s.day, voyage, fleet: s.ship.fleet.length });
}

for (const r of results) {
  console.log(`seed ${r.seed}: ${r.start} → ${r.end} cr (+${r.net}) in ${r.days} days / ${r.voyage} voyages / ${r.fleet} consorts`);
}
const avg = results.reduce((a, r) => a + r.end, 0) / results.length;
console.log(`average ending purse: ${Math.round(avg)} crowns`);
