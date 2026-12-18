import { SEA_EVENTS } from '../src/data/events.js';
import { readFileSync } from 'node:fs';
import { atlas } from '../src/art/atlas.js';
import { vessel } from '../src/art/fleet.js';
import { landmarkSvg } from '../src/art/landmarks.js';
import { goodIcon, chartSvg } from '../src/art/svg.js';
import { SHIPS, CONSORTS } from '../src/data/ships.js';
import { GOODS } from '../src/data/goods.js';
import { PORTS } from '../src/data/ports.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { races, marketShift } from '../src/core/exchange.js';
import { stockFor, priceFor } from '../src/core/economy.js';
import { addCargo, newGame, capacityOf, netWorth, cargoUsed, loadState, saveState } from '../src/core/state.js';
import * as rules from '../src/core/actions.js';
import { courtOffersFor } from '../src/core/quests.js';
import { bestTrades, isIllegalAt } from '../src/core/economy.js';
import { PORTS_BY_ID } from '../src/data/ports.js';

// Exercise real action handlers and markup without a browser or a player's storage.
const element = () => ({
  innerHTML: '', querySelectorAll: () => [], querySelector: () => null,
  addEventListener() {}, appendChild() {}, classList: { add() {}, remove() {} },
});
const app = element();
const modal = element();
const toasts = element();
let dialog;
modal.appendChild = child => { dialog = child; };
const store = new Map();
globalThis.window = { scrollTo() {}, addEventListener() {} };
globalThis.document = {
  createElement: () => ({ ...element(), style: {}, remove() {} }),
  getElementById: id => ({ app, toasts, 'modal-root': modal }[id] || null),
  querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, body: element(),
};
globalThis.localStorage = {
  setItem: (key, value) => store.set(key, value),
  getItem: key => store.get(key),
};
const { G, ACTIONS, continueGame, save } = await import('../src/ui/app.js');

test('victory, defeat, surrender and draw each survive reload and arrive once', () => {
  for (const expected of ['victory', 'defeat', 'surrender', 'drawn']) {
    const s = G.state = newGame('mara');
    s.rng = 12345;
    const card = rules.beginVoyage(s, 'crescent');
    card.event = null;
    const b = rules.battleSetup(s);
    if (expected === 'victory') b.enemy.hull = 1;
    if (expected === 'defeat') {
      b.player.hull = 0;
      b.enemy.reload = 1;
    }
    if (expected === 'drawn') b.round = 18;
    save(true);
    continueGame();
    assert.equal(G.screen, 'battle');
    ACTIONS.fight({ mode: expected === 'surrender' ? expected : 'broadside' });
    assert.equal(G.state.lastBattle.result, expected);
    const balance = G.state.money;
    continueGame();
    assert.match(app.innerHTML, /battle-continue/);
    ACTIONS['battle-continue']();
    ACTIONS['battle-continue']();
    assert.equal(G.screen, 'port');
    assert.equal(G.state.port, 'crescent');
    assert.equal(G.state.pendingVoyage, null);
    assert.equal(G.state.money, balance);
    assert.equal(G.state.quests[0].stage, 1);
    assert.equal(G.state.stats.battles, 1);
  }
});

test('an encounter fight is consumed even after resuming the choice and result', () => {
  const s = G.state = newGame('mara');
  rules.beginVoyage(s, 'crescent').event = 'pirate_sail';
  ACTIONS['voyage-continue']();
  ACTIONS['encounter-choose']({ i: 0 });
  continueGame();
  assert.match(app.innerHTML, /encounter-fight/);
  ACTIONS['encounter-fight']();
  ACTIONS.fight({ mode: 'surrender' });
  continueGame();
  ACTIONS['battle-continue']();
  assert.equal(G.screen, 'port');
  assert.equal(G.state.port, 'crescent');
});

test('legacy stories migrate, all captains finish and payment cannot repeat', () => {
  for (const [id, port] of [['mara', 'crescent'], ['idris', 'ketah'], ['seraphine', 'ironhold']]) {
    const old = newGame(id);
    old.quests[0].stages = [{ id: 'reach' }];
    saveState(old);
    const s = loadState();
    rules.arriveAt(s, port);
    rules.questTick(s);
    assert.equal(s.quests[0].stage, 1);
    s.money = 20000;
    s.relics.push('saint_anchor');
    s.letters.push({ kind: 'passage' });
    rules.questTick(s);
    rules.arriveAt(s, 'gullhaven');
    rules.questTick(s);
    assert.equal(s.stats.quests, 0);
    rules.arriveAt(s, port);
    rules.questTick(s);
    if (id === 'mara') {
      assert.equal(s.stats.quests, 0);
      assert.ok(rules.payContract(s).ok);
      assert.equal(s.money, 7500);
      assert.equal(rules.payContract(s).ok, false);
    }
    rules.questTick(s);
    assert.equal(s.stats.quests, 1);
  }
});

test('duplicate court offers cannot stack', () => {
  const s = newGame('mara');
  s.day = 2;
  const dispatch = courtOffersFor(s, s.port).find(o => o.type === 'dispatch');
  assert.ok(rules.acceptCourtOffer(s, dispatch).ok);
  assert.equal(rules.acceptCourtOffer(s, dispatch).ok, false);
  rules.arriveAt(s, dispatch.target);
  rules.questTick(s);
  rules.questTick(s);
  assert.equal(s.money, 8200);
});

test('a customs fine does not leave sold cargo aboard', () => {
  const s = newGame('mara');
  s.seed = 'probe';
  s.rng = 3;
  s.cargo.ivory = 8;
  assert.ok(rules.tradeSell(s, 'ivory', 8).caught);
  assert.equal(s.money, 7616);
  assert.equal(cargoUsed(s), 0);
  assert.equal(rules.tradeSell(s, 'ivory', 8).ok, false);
});

test('deposits preserve fortune and accrue the quoted weekly interest', () => {
  const s = newGame('mara');
  s.money = 100000;
  rules.bankDeposit(s, s.money);
  assert.equal(netWorth(s), 100000);
  rules.advanceDay(s, 6);
  assert.equal(s.bank, 100900);
  s.bank = 500000;
  assert.equal(rules.determineEnding(s).key, 'legend');
  s.debt = 1;
  assert.equal(rules.determineEnding(s).key, 'baron');
});

test('quoted expenses match passage and suggestions are legal at both ends', () => {
  const s = newGame('mara');
  for (let i = 1; i <= 1000; i++) {
    s.seed = 'start-' + i;
    const [tip] = bestTrades(s, s.port, 1);
    assert.ok(tip && !isIllegalAt(PORTS_BY_ID[s.port], tip.good) && !isIllegalAt(tip.target, tip.good));
  }
  const card = rules.beginVoyage(s, 'crescent');
  assert.equal(s.money, 6000 - card.foodCost);
  assert.match(s.log[0].text, /Gullhaven/);
});

test('voluntary downsizing protects goods and forced loss reconciles capacity', () => {
  const s = newGame('mara');
  s.money = 100000;
  rules.commissionConsort(s, 'picket');
  s.cargo.salt = capacityOf(s);
  assert.equal(rules.dismissConsort(s, 0).ok, false);
  assert.equal(cargoUsed(s), 46);
  rules.loseConsort(s, s.ship.fleet[0]);
  assert.equal(cargoUsed(s), capacityOf(s));
});

test('reload consumes a turn and a manoeuvre bonus lasts one attack', () => {
  const s = newGame('idris');
  s.rng = 42;
  const b = rules.battleSetup(s);
  rules.battleAction(s, 'broadside');
  const hull = b.enemy.hull;
  rules.battleAction(s, 'broadside');
  assert.equal(b.enemy.hull, hull);
  rules.battleAction(s, 'manoeuvre');
  assert.equal(b.player.advantage, true);
  rules.battleAction(s, 'broadside');
  assert.equal(b.player.advantage, false);
});

test('merchant deliveries survive reload, pay once and close the local market event', () => {
  const s = newGame('mara');
  const q = races(s)[0];
  const quiet = structuredClone(s);
  quiet.flags.exchange[0].won = true;
  assert.ok(priceFor(s, q.from, q.good) < priceFor(quiet, q.from, q.good));
  assert.ok(stockFor(s, q.to, q.good) < stockFor(quiet, q.to, q.good));
  assert.ok(rules.tradeBuy(s, q.good, 9).ok);
  s.port = q.to;
  rules.tradeSell(s, q.good, 3);
  saveState(s);
  const back = loadState();
  assert.equal(races(back)[0].sold, 3);
  const purse = back.money;
  const sale = rules.tradeSell(back, q.good, 5);
  assert.equal(back.money - purse, sale.revenue + q.prize);
  assert.equal(marketShift(back, q.to, q.good), 0);
  assert.equal(priceFor(back, q.to, q.good), priceFor(quiet, q.to, q.good));
  const paid = back.money;
  assert.equal(rules.tradeSell(back, q.good, 1).revenue, back.money - paid);
  rules.advanceDay(back, q.due - back.day);
  assert.equal(races(back)[0].wins, 1);
  assert.equal(races(back)[0].losses, 0);
});

test('replacement crates and late deliveries do not earn race credit', () => {
  const s = newGame('mara');
  const q = races(s)[0];
  rules.tradeBuy(s, q.good, 8);
  addCargo(s, q.good, -4);
  s.port = q.to;
  rules.tradeBuy(s, q.good, 5);
  rules.tradeSell(s, q.good, 8);
  assert.equal(races(s)[0].sold, 4);
  rules.advanceDay(s, q.due - s.day);
  rules.tradeSell(s, q.good, 1);
  assert.equal(races(s)[0].losses, 1);
  assert.equal(races(s)[0].sold, 0);
  assert.equal(races(s)[0].aboard, 0);
  delete s.flags.exchange;
  saveState(s);
  assert.equal(races(loadState())[0].start, s.day);
});

test('every leg can be sailed by each starting captain before the earliest deadline', () => {
  for (const captain of ['mara', 'idris', 'seraphine']) {
    const s = newGame(captain);
    const deadlines = races(s).map(q => q.due - s.day);
    for (let leg = 0; leg < 4; leg++) {
      s.flags.exchange.forEach(r => r.leg = leg);
      races(s).forEach((q, i) => {
        s.port = q.from;
        assert.ok(rules.travelCostForShip(s, q.to).days < deadlines[i], `${captain} ${q.from} to ${q.to}`);
      });
    }
  }
});

test('harbour, race board and market actions plot a delivery and flag missed deadlines', () => {
  const s = G.state = newGame('mara');
  ACTIONS.goto({ screen: 'port' });
  assert.match(app.innerHTML, /harbour-ship/);
  ACTIONS.races();
  assert.match(dialog.innerHTML, /Nell Rook/);
  assert.match(dialog.innerHTML, /Expected arrival on day/);
  ACTIONS['race-port']({ port: s.port });
  assert.equal(G.screen, 'market');
  assert.match(app.innerHTML, /data-qty="8"/);
  ACTIONS.buy({ good: 'chandlery', qty: '8' });
  assert.equal(races(s)[0].aboard, 8);
  ACTIONS['race-port']({ port: 'crescent' });
  assert.equal(G.screen, 'chart');
  assert.equal(G.selectedPort, 'crescent');
  rules.advanceDay(s, 9);
  ACTIONS.races();
  assert.match(dialog.innerHTML, /Too late at current speed/);
});

test('the two editions use the same illustrations for all ports, goods and ships', () => {
  function matches(id, svg) {
    const file = new URL(`../godot/assets/art/illustrations/${id}.svg`, import.meta.url);
    assert.ok(svg && !/NaN|undefined/.test(svg), id);
    assert.equal(readFileSync(file, 'utf8').trim(), svg, `Regenerate ${id} with node tools/draw-art.mjs`);
  }
  matches('verge', atlas(PORTS));
  for (const p of PORTS) matches(p.id, landmarkSvg(p.id));
  for (const good of GOODS) matches(good.id, goodIcon(good.glyph, {size: 96}));
  for (const ship of [...SHIPS, ...CONSORTS]) matches(ship.id, vessel(ship.id, 480));
  matches('raider', vessel('brig', 480, '#ed6546'));
  matches('patrol', vessel('frigate', 480, '#ffc549'));
});

test('chart keeps every destination clickable and marks the intended course', () => {
  for (const portrait of [true, false]) {
    const svg = chartSvg(PORTS, {current: 'gullhaven', selected: 'crescent', portrait});
    assert.equal(svg.match(/data-action="chart-select"/g).length, PORTS.length);
    assert.match(svg, /selected [^"]+" data-action="chart-select" data-port="crescent"/);
    assert.match(svg, /stroke-dasharray="7 5"/);
  }
});


test('every sea encounter has matching art for both builds', () => {
  for (const { id } of SEA_EVENTS) {
    const web = readFileSync(new URL(`../public/art/encounters/${id}.jpg`, import.meta.url));
    const godot = readFileSync(new URL(`../godot/assets/art/encounters/${id}.jpg`, import.meta.url));
    assert.deepEqual(web.subarray(0, 2), Buffer.from([0xff, 0xd8]), `${id} is a JPEG`);
    assert.ok(web.equals(godot), `${id} matches across builds`);
  }
});
