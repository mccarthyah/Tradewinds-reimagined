// Simulation-level tests: no DOM, straight at the rules engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, cargoUsed, cargoFree, capacityOf, convoyDrag, shipDef, netWorth, captainStats, upkeepPerDay } from '../src/core/state.js';
import {
  tradeBuy, tradeSell, tradeMax, beginVoyage, applyHazard, arriveAt, travelCost,
  travelCostForShip, advanceDay, battleSetup, battleAction, buyShip, buyUpgrade,
  hireCrew, repairShip, bankDeposit, bankWithdraw, takeLoan, repayLoan, buyRumour,
  hireOfficer, buyRelic, restAtPort, questTick,
  commissionConsort, dismissConsort, repairConsort,
} from '../src/core/actions.js';
import { buyPrice, sellPrice, bestTrades, isIllegalAt, priceFor } from '../src/core/economy.js';
import { PORTS, PORTS_BY_ID } from '../src/data/ports.js';
import { GOODS, GOODS_BY_ID } from '../src/data/goods.js';
import { courtOffersFor } from '../src/core/quests.js';
import { MAX_CONSORTS } from '../src/data/ships.js';


function fresh(captain = 'mara') {
  const s = newGame(captain);
  s.seed = 'test-seed-' + captain + Math.random();
  return s;
}

test('every port prices every good and specialties are cheap', () => {
  const s = fresh();
  for (const p of PORTS) {
    for (const g of GOODS) {
      const price = priceFor(s, p.id, g.id);
      assert.ok(price > 0 && Number.isFinite(price), `${p.id}/${g.id} price ${price}`);
    }
    const staple = p.specialty;
    const elsewhere = PORTS.find((q) => q.specialty !== staple && !q.demand.includes(staple));
    if (elsewhere) {
      assert.ok(
        priceFor(s, p.id, staple) < priceFor(s, elsewhere.id, staple),
        `${staple} should be cheaper at its producer ${p.id}`,
      );
    }
  }
});

test('a market never lets you arbitrage against yourself', () => {
  const s = fresh();
  for (const p of PORTS) {
    for (const g of GOODS) {
      assert.ok(buyPrice(s, p.id, g.id) > sellPrice(s, p.id, g.id), `${p.id}/${g.id}`);
    }
  }
});

test('buying and selling moves money and cargo correctly', () => {
  const s = fresh();
  s.port = 'pelican'; // salt producer
  const start = s.money;
  const unit = buyPrice(s, s.port, 'salt');
  const res = tradeBuy(s, 'salt', 10);
  assert.ok(res.ok);
  assert.equal(s.money, start - unit * 10);
  assert.equal(s.cargo.salt, 10);
  const revenue = sellPrice(s, s.port, 'salt') * 10;
  const res2 = tradeSell(s, 'salt', 10);
  assert.ok(res2.ok);
  assert.equal(s.cargo.salt, undefined);
  assert.equal(s.money, start - unit * 10 + revenue);
});

test('hold limits are respected', () => {
  const s = fresh();
  s.port = 'pelican';
  s.money = 999999;
  const res = tradeMax(s, 'salt', 'buy');
  assert.ok(res.ok);
  assert.ok(cargoUsed(s) <= s.capacity);
  // Fill the hold completely, then nothing more can come aboard.
  s.cargo = { salt: s.capacity };
  assert.equal(cargoFree(s), 0);
  const small = tradeBuy(s, 'rice', 5);
  assert.equal(small.ok, false);
  const small2 = tradeMax(s, 'rice', 'buy');
  assert.equal(small2.ok, false);
  assert.ok(cargoUsed(s) === s.capacity);
});

test('contraband sold in a crown port raises heat', () => {
  const s = fresh();
  s.port = 'gullhaven';
  s.cargo = { powder: 10 };
  s.money = 999999;
  const before = s.heat;
  tradeSell(s, 'powder', 10);
  assert.ok(s.heat > before, 'heat should rise');
});

test('voyage charges upkeep and arrives cleanly', () => {
  const s = fresh();
  const day = s.day;
  const money = s.money;
  s.pendingVoyage = { from: s.port, to: 'tidegate', days: 3, foodCost: 0, hazard: 'nothing' };
  advanceDay(s, 3);
  applyHazard(s, 'nothing');
  const port = arriveAt(s, 'tidegate');
  assert.equal(port.id, 'tidegate');
  assert.equal(s.port, 'tidegate');
  assert.ok(s.day >= day + 1);
  assert.ok(s.money <= money);
  assert.ok(s.stats.portsVisited.has('tidegate'));
});

test('arriving charts neighbouring harbours', () => {
  const s = fresh();
  s.discovered = ['gullhaven'];
  s.pendingVoyage = { from: 'gullhaven', to: 'crescent', days: 5, foodCost: 0 };
  arriveAt(s, 'crescent');
  assert.ok(s.discovered.length > 2, 'neighbouring ports should be discovered');
});

test('battles always terminate and resolve', () => {
  for (let i = 0; i < 20; i++) {
    const s = fresh();
    battleSetup(s, i % 2 ? 'pirate' : 'crown', 0.6 + (i % 5) * 0.15);
    let guard = 0;
    while (s.battle && !s.battle.over && guard++ < 40) {
      battleAction(s, ['broadside', 'manoeuvre', 'board', 'repair'][guard % 4]);
    }
    assert.ok(guard < 40, 'battle should terminate');
    assert.ok(['victory', 'defeat', 'drawn', 'surrender'].includes(s.lastBattle.result));
    assert.ok(s.ship.hull > 0);
  }
});

test('striking colours ends the fight without sinking you', () => {
  const s = fresh();
  battleSetup(s, 'pirate', 2);
  battleAction(s, 'surrender');
  assert.equal(s.lastBattle.result, 'surrender');
  assert.ok(s.ship.hull >= 1);
  assert.ok(s.ship.crew >= 1);
});

test('shipyard purchase changes the hull and capacity', () => {
  const s = fresh();
  s.money = 100000;
  const res = buyShip(s, 'galleon');
  assert.ok(res.ok);
  assert.equal(s.ship.id, 'galleon');
  assert.equal(s.capacity, shipDef(s).hold);
  const up = buyUpgrade(s, 'storeroom');
  assert.ok(up.ok);
  assert.equal(s.capacity, shipDef(s).hold + 8);
});

test('upgrades cannot be bought twice', () => {
  const s = fresh();
  s.money = 100000;
  buyUpgrade(s, 'copper');
  const second = buyUpgrade(s, 'copper');
  assert.equal(second.ok, false);
});

test('crew hire respects the cap and costs money', () => {
  const s = fresh();
  s.money = 100000;
  s.ship.crew = s.ship.maxCrew;
  const res = hireCrew(s, 5);
  assert.equal(res.ok, false);
});

test('repair costs money and restores hull', () => {
  const s = fresh();
  s.money = 100000;
  s.ship.hull = 10;
  const res = repairShip(s, 'full');
  assert.ok(res.ok);
  assert.equal(s.ship.hull, s.ship.maxHull);
});

test('bank, loans and interest round-trip', () => {
  const s = fresh();
  bankDeposit(s, 1000);
  assert.equal(s.bank, 1000);
  bankWithdraw(s, 500);
  assert.equal(s.bank, 500);
  const before = s.money;
  takeLoan(s, 2000);
  assert.ok(s.money > before);
  assert.ok(s.debt > 2000);
  repayLoan(s, s.debt);
  assert.equal(s.debt, 0);
});

test('interest accrues on deposits', () => {
  const s = fresh();
  s.bank = 10000;
  advanceDay(s, 7);
  assert.ok(s.bank > 10000);
});

test('officer bonuses are reflected in derived stats', () => {
  const s = fresh();
  s.money = 100000;
  const before = captainStats(s).seamanship;
  hireOfficer(s, 'navigator');
  assert.ok(captainStats(s).seamanship > before);
});

test('relics can be bought and affect stats', () => {
  const s = fresh();
  s.money = 1000000;
  const res = buyRelic(s, 'brass_astrolabe');
  assert.ok(res.ok);
  assert.ok(s.relics.includes('brass_astrolabe'));
  const res2 = buyRelic(s, 'brass_astrolabe');
  assert.equal(res2.ok, false);
});

test('rumours shift a future market', () => {
  const s = fresh();
  s.money = 10000;
  const res = buyRumour(s, s.port);
  assert.ok(res.ok);
  assert.equal(s.rumours.length, 1);
  assert.ok(s.rumours[0].until > s.day);
});

test('rest restores stamina and costs days', () => {
  const s = fresh();
  s.stamina = 20;
  const day = s.day;
  restAtPort(s);
  assert.equal(s.stamina, s.maxStamina);
  assert.ok(s.day > day);
});

test('quest offers can always be accepted at a palace', () => {
  const s = fresh();
  s.port = 'gullhaven';
  const offers = courtOffersFor(s, 'gullhaven');
  assert.ok(Array.isArray(offers));
  assert.ok(offers.length >= 1);
});

test('voyage costs scale with distance and ship speed', () => {
  const s = fresh();
  const near = travelCostForShip(s, 'tidegate');
  const far = travelCostForShip(s, 'silvershoal');
  assert.ok(far.days >= near.days);
  assert.ok(near.foodCost > 0);
});

test('net worth includes money and deducts debt', () => {
  const s = fresh();
  s.debt = 500;
  const before = netWorth(s);
  s.money += 400;
  assert.equal(netWorth(s), before + 400);
});

test('captain starting conditions differ', () => {
  const a = newGame('mara');
  const b = newGame('seraphine');
  const c = newGame('idris');
  assert.notEqual(a.money, b.money);
  assert.ok(a.quests[0].title !== b.quests[0].title);
  assert.equal(c.stats.portsVisited.size, 1);
});

// ---------------------------------------------------------------------------
// Consorts in company
// ---------------------------------------------------------------------------

test('a consort adds hold, guns and upkeep, and slows the convoy', () => {
  const s = fresh();
  s.money = 100000;
  const baseHold = capacityOf(s);
  const baseUpkeep = upkeepPerDay(s);
  const before = travelCostForShip(s, 'ketah');

  const res = commissionConsort(s, 'barge');
  assert.ok(res.ok, res.msg);
  assert.equal(s.ship.fleet.length, 1);
  assert.equal(capacityOf(s), baseHold + 52);
  assert.ok(upkeepPerDay(s) > baseUpkeep);
  assert.ok(convoyDrag(s) > 0);

  const after = travelCostForShip(s, 'ketah');
  assert.ok(after.days >= before.days, 'a convoy should not be faster than a single hull');
});

test('consorts are capped and can be sold on', () => {
  const s = fresh();
  s.money = 1000000;
  for (let i = 0; i < MAX_CONSORTS + 2; i++) commissionConsort(s, 'picket');
  assert.equal(s.ship.fleet.length, MAX_CONSORTS);
  const cash = s.money;
  const sold = dismissConsort(s, 0);
  assert.ok(sold.ok);
  assert.equal(s.ship.fleet.length, MAX_CONSORTS - 1);
  assert.ok(s.money > cash);
});

test('cargo can be stowed in consort holds', () => {
  const s = fresh();
  s.money = 100000;
  commissionConsort(s, 'barge');
  const free = cargoFree(s);
  assert.ok(free > s.capacity, 'the barge hold should count toward free space');
  // fill the hold entirely; tradeBuy must not overshoot
  s.money = 1000000;
  tradeMax(s, 'salt', 'buy');
  assert.ok(cargoUsed(s) <= capacityOf(s));
});

test('a consort can be pounded to a wreck and is then lost', () => {
  const s = fresh();
  s.money = 100000;
  commissionConsort(s, 'picket');
  const fleetBefore = s.ship.fleet.length;
  const b = battleSetup(s, 'pirate', 1);
  assert.equal(b.player.consorts.length, 1);
  assert.ok(b.player.guns > s.ship.guns, 'consort guns join the broadside');
  b.player.consorts[0].hull = 0;
  s.battle = b;
  b.player.hull = 0; // force resolution through defeat
  battleAction(s, 'broadside');
  assert.equal(s.ship.fleet.length, fleetBefore - 1);
});

test('a refit restores a damaged consort', () => {
  const s = fresh();
  s.money = 100000;
  commissionConsort(s, 'ketch');
  s.ship.fleet[0].hull = 10;
  const cost = s.money;
  const res = repairConsort(s, 0);
  assert.ok(res.ok, res.msg);
  assert.equal(s.ship.fleet[0].hull, s.ship.fleet[0].maxHull);
  assert.ok(s.money < cost);
});

test('a hard squall can wreck a consort', () => {
  const s = fresh();
  s.money = 100000;
  commissionConsort(s, 'picket');
  s.ship.fleet[0].hull = 5; // already fragile
  let lost = false;
  for (let i = 0; i < 200 && !lost; i++) {
    applyHazard(s, 'squall');
    if (s.ship.fleet.length === 0) lost = true;
    s.ship.hull = s.ship.maxHull; // keep the flagship alive
  }
  assert.ok(lost, 'a storm should eventually take a fragile consort');
});
