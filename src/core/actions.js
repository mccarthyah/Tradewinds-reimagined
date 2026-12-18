// Game rules: the actions that advance the world.
// Everything here is deterministic given state.rng, so saves replay.
import { tickExchange, recordPurchase, recordSale } from './exchange.js';
import { PORTS, PORTS_BY_ID } from '../data/ports.js';
import { GOODS_BY_ID, ILLEGAL_GOODS } from '../data/goods.js';
import { SHIPS_BY_ID, UPGRADES_BY_ID, CONSORTS_BY_ID, MAX_CONSORTS } from '../data/ships.js';
import { CREW_BY_ID, RELICS, RELICS_BY_ID } from '../data/crew.js';
import { HAZARD_TABLE, SEA_EVENTS } from '../data/events.js';
import { buildQuestFromOffer, courtOffersFor } from './quests.js';
import { netWorth, addCargo, addLog, adjustRep, cargoFree, cargoUsed, capacityOf, clampAll, captainStats, shipDef, upkeepPerDay, convoyDrag, fleetShips } from './state.js';
import { buyPrice, sellPrice, isIllegalAt, stockFor } from './economy.js';
import { stateRng } from './rng.js';
import { clamp } from './util.js';

export function getRng(state) {
  return stateRng(state);
}

// ---------------------------------------------------------------------------
// Trading
// ---------------------------------------------------------------------------

export function tradeBuy(state, goodId, qty) {
  const good = GOODS_BY_ID[goodId];
  if (!good) return { ok: false, msg: 'No such cargo.' };
  qty = Math.min(qty, cargoFree(state), Math.floor(stockFor(state, state.port, goodId) * 0.6));
  if (qty <= 0) return { ok: false, msg: 'Hold is full.' };
  const price = buyPrice(state, state.port, goodId);
  const cost = price * qty;
  if (cost > state.money) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= cost;
  addCargo(state, goodId, qty);
  recordPurchase(state, goodId, qty);
  addLog(state, `Bought ${qty} × ${good.name} at ${state.port} for ${cost} cr.`, 'trade');
  return { ok: true, msg: `Bought ${qty} ${good.name}.`, qty, cost };
}

export function tradeSell(state, goodId, qty) {
  const good = GOODS_BY_ID[goodId];
  if (!good) return { ok: false, msg: 'No such cargo.' };
  qty = Math.min(qty, state.cargo[goodId] || 0);
  if (qty <= 0) return { ok: false, msg: 'None in the hold.' };
  const price = sellPrice(state, state.port, goodId);
  const revenue = price * qty;
  state.money += revenue;
  state.stats.bestSale = Math.max(state.stats.bestSale, revenue);
  const bonus = recordSale(state, goodId, qty);
  addCargo(state, goodId, -qty);

  // Contraband sold in a lawful port raises heat.
  const port = PORTS_BY_ID[state.port];
  const illegal = isIllegalAt(port, good);
  if (illegal) {
    state.heat = clamp(state.heat + qty * 3, 0, 100);
    if (qty >= 3) {
      // chance of a customs sting
      const rng = getRng(state);
      if (rng.chance(0.08 + state.heat / 900)) {
        const fine = Math.min(state.money, 200 + qty * 35);
        state.money -= fine;
        adjustRep(state, { crown: -6 });
        state.heat = clamp(state.heat + 10, 0, 100);
        addLog(state, `Customs caught the ${good.name} sale. Fine of ${fine} cr.`, 'bad');
        state.rumours = state.rumours || [];
        return { ok: true, msg: `Sold ${qty} ${good.name} — but customs were watching. Fined ${fine} cr.`, qty, revenue, caught: true };
      }
    }
  }

  state.money = Math.round(state.money);
  addLog(state, `Sold ${qty} × ${good.name} at ${state.port} for ${revenue} cr.${bonus}`, 'trade');
  return { ok: true, msg: `Sold ${qty} ${good.name} for ${revenue} cr.${bonus}`, qty, revenue, illegal };
}

// Buy or sell the full possible amount.
export function tradeMax(state, goodId, mode) {
  if (mode === 'buy') {
    const price = buyPrice(state, state.port, goodId);
    const qty = Math.min(cargoFree(state), Math.floor(state.money / price), Math.floor(stockFor(state, state.port, goodId) * 0.6));
    return tradeBuy(state, goodId, qty);
  }
  return tradeSell(state, goodId, state.cargo[goodId] || 0);
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

export function advanceDay(state, days = 1) {
  for (let i = 0; i < days; i++) {
    state.day += 1;
    tickExchange(state, addLog);
    state.stats.daysAtSea += 1;
    // daily upkeep
    if (state.money >= upkeepPerDay(state)) {
      state.money -= upkeepPerDay(state);
    } else {
      state.money = 0;
      state.morale = clamp(state.morale - 2, 0, 100);
    }
    if (state.debt > 0) {
      const rate = 0.004;
      state.debt = Math.round(state.debt * (1 + rate));
      // weekly debt service
      if (state.day % 7 === 0 && state.money > 0) {
        const service = Math.min(state.money, Math.round(state.debt * 0.06));
        state.money -= service;
        state.debt -= service;
      }
    }
    // interest on banked money
    if ((state.bank || 0) > 0) {
      const rate = state.officers?.includes('purser') ? 0.0105 : 0.009;
      if (state.day % 7 === 0) state.bank = Math.round(state.bank * (1 + rate) * 100) / 100;
    }
    // rumour expiry
    if (state.rumours?.length) state.rumours = state.rumours.filter((r) => r.until >= state.day);
    // heat cools slowly
    if (state.day % 3 === 0) state.heat = clamp(state.heat - 1, 0, 100);
  }
  clampAll(state);
}

function voyageWord(days) {
  if (days <= 2) return 'a short run';
  if (days <= 5) return 'a few days';
  if (days <= 8) return 'a week';
  return 'a long passage';
}

export function travelCost(fromPortId, toPortId) {
  const a = PORTS_BY_ID[fromPortId];
  const b = PORTS_BY_ID[toPortId];
  if (!a || !b) return { days: 1, dist: 0 };
  const dx = (a.x - b.x) * 1.5;
  const dy = a.y - b.y;
  const dist = Math.hypot(dx, dy);
  const days = Math.max(1, Math.round(dist * 9 + 1));
  return { days, dist };
}

export function travelCostForShip(state, toPortId, fromPortId = state.port) {
  const { days, dist } = travelCost(fromPortId, toPortId);
  const s = shipDef(state);
  const speedMod = 5.6 / (s.speed + (state.ship.upgrades.includes('copper') ? 0.35 : 0)) * (1 + convoyDrag(state));
  const navigator = state.officers?.includes('navigator') ? 0.92 : 1;
  const relic = state.relics?.includes('brass_astrolabe') ? 0.95 : 1;
  const finalDays = Math.max(1, Math.round(days * speedMod * navigator * relic));
  const foodCost = finalDays * upkeepPerDay(state);
  return { days: finalDays, dist, foodCost };
}

// ---------------------------------------------------------------------------
// Sailing & encounters
// ---------------------------------------------------------------------------

// Begin a voyage. Returns a "voyage card" that the UI can present, ending in
// either arrival or an encounter modal.
export function beginVoyage(state, toPortId) {
  const cost = travelCostForShip(state, toPortId);
  const rng = getRng(state);
  const from = state.port;
  advanceDay(state, cost.days);
  state.stamina = clamp(state.stamina - 4 - cost.days, 0, state.maxStamina);
  state.morale = clamp(state.morale - 1, 0, 100);

  // roll for a hazard; the first few days at sea are deliberately quiet
  const calmFactor = state.day < 8 && !state.stats.battles ? 0.45 : 1;
  // A convoy is a harder target; pirates weigh the odds before closing.
  const convoyDeterrent = Math.min(0.45, fleetShips(state).length * 0.15);
  const hazardEntries = HAZARD_TABLE.map((h) => ({
    value: h.id,
    weight: h.id === 'pirates'
      ? Math.max(1, Math.round(h.weight * (calmFactor < 1 ? 0.3 : 1) * (1 - convoyDeterrent)))
      : (h.id === 'crown_sweep' && calmFactor < 1 ? Math.max(1, h.weight * 0.3) : h.weight),
  }));
  const hazard = rng.weighted(hazardEntries);

  const result = {
    from,
    to: toPortId,
    days: cost.days,
    foodCost: cost.foodCost,
    hazard,
    event: null,
    fight: null,
    arrived: false,
  };

  // The event system only triggers a real "event" on some voyages.
  const eventChance = hazard === 'nothing' ? 0.06 : 0.55;
  if (rng.chance(eventChance)) {
    const pool = SEA_EVENTS.filter((e) => state.day >= (e.minDay || 1));
    const pick = rng.weighted(pool.map((e) => ({ value: e.id, weight: e.weight })));
    const ev = SEA_EVENTS.find((e) => e.id === pick);
    if (ev) {
      result.event = ev.id;
    }
  }
  if (!result.event) {
    result.arrived = true;
  }
  // Time and upkeep are charged here so the voyage card reflects them.
  addLog(state, `Sailed ${voyageWord(cost.days)} from ${PORTS_BY_ID[from].name} for ${toPortId ? PORTS_BY_ID[toPortId].name : 'unknown waters'}.`, 'travel');
  state.pendingVoyage = result;
  state.hazardResolved = false;
  state.lastHazardLog = null;
  state.voyageEvent = null;
  state.pendingFight = null;
  return result;
}

// Apply a voyage's non-event hazard (squall damage etc).
export function applyHazard(state, hazard) {
  const rng = getRng(state);
  const relicHull = state.relics?.includes('saint_anchor') ? 0.6 : 1;
  const copper = state.ship.upgrades.includes('copper') ? 0.7 : 1;
  const log = [];
  switch (hazard) {
    case 'squall': {
      const dmg = Math.round((6 + rng.int(0, 10)) * relicHull * copper);
      state.ship.hull = Math.max(1, state.ship.hull - dmg);
      state.stamina = clamp(state.stamina - 3, 0, state.maxStamina);
      state.morale = clamp(state.morale - 2, 0, 100);
      log.push(`A squall struck the topsails. Hull damaged for ${dmg}.`);
      // A consort can be driven onto the rocks in a hard blow.
      const fleet = fleetShips(state);
      if (fleet.length && rng.chance(0.12)) {
        const victim = rng.pick(fleet);
        victim.hull = Math.max(0, victim.hull - Math.round(victim.maxHull * 0.4));
        if (victim.hull <= 0) {
          loseConsort(state, victim);
          log.push(`The ${victim.name} was driven onto the rocks and broke up. She is lost.`);
        } else {
          log.push(`The ${victim.name} was driven onto the rocks. She is badly holed (${victim.hull}/${victim.maxHull}).`);
        }
      }
      break;
    }
    case 'calm': {
      const days = 1 + rng.int(0, 2);
      advanceDay(state, days);
      state.stamina = clamp(state.stamina - 2, 0, state.maxStamina);
      log.push(`${days} day${days > 1 ? 's' : ''} becalmed, sails slack in the heat.`);
      break;
    }
    case 'pirates': {
      const strength = 0.7 + rng.next() * 0.6 + state.heat / 250;
      state.pendingFight = { kind: 'pirate', strength };
      log.push('Pirates in the offing. Beat to quarters.');
      break;
    }
    case 'crown_sweep': {
      const strength = 0.8 + rng.next() * 0.5;
      state.pendingFight = { kind: 'crown', strength };
      log.push('A Crown patrol cuts across your bow.');
      break;
    }
    case 'shoals': {
      const dmg = Math.round((8 + rng.int(0, 14)) * relicHull * copper);
      state.ship.hull = Math.max(1, state.ship.hull - dmg);
      state.ship.crew = Math.max(1, state.ship.crew - 1);
      log.push(`Uncharted shoals tore at the keel for ${dmg} hull.`);
      break;
    }
    case 'flotsam': {
      const good = rng.pick(ILLEGAL_GOODS.concat(['salt', 'rice', 'tea', 'cocoa']));
      const qty = Math.min(cargoFree(state), rng.int(2, 6));
      if (qty > 0) {
        addCargo(state, good, qty);
        log.push(`Salvaged ${qty} crates of ${GOODS_BY_ID[good].name} from the flotsam.`);
      } else {
        log.push('Plenty of flotsam, but no room in the hold.');
      }
      break;
    }
    case 'fog': {
      state.stamina = clamp(state.stamina - 2, 0, state.maxStamina);
      log.push('A fog bank swallowed the ship for a day. The navigator read the lead line like scripture.');
      break;
    }
    default:
      log.push('An uneventful passage.');
  }
  state.lastHazardLog = log;
  return log;
}

// Arrive: pay food cost, mark discovered, bump stats.
export function arriveAt(state, toPortId) {
  const voyage = state.pendingVoyage;
  const port = PORTS_BY_ID[toPortId];
  state.port = toPortId;
  state.discovered = Array.from(new Set([...(state.discovered || []), toPortId]));
  state.stats.portsVisited.add(toPortId);
  state.pendingVoyage = null;
  // Crown attention cools as voyages accumulate
  if (state.heat > 0) {
    state.heat = clamp(state.heat - Math.max(1, Math.round((voyage?.days || 3) / 4)), 0, 100);
  }
  // Making port charts the neighbouring waters: reveal nearby harbours.
  for (const p of Object.values(PORTS_BY_ID)) {
    if (state.discovered.includes(p.id)) continue;
    const dx = (p.x - port.x) * 1.5;
    const dy = p.y - port.y;
    if (Math.hypot(dx, dy) < 0.34) {
      state.discovered.push(p.id);
      addLog(state, `Chartmakers mark ${p.name} on your chart.`, 'travel');
    }
  }
  addLog(state, `Anchored at ${port.name} (${port.epithet}).`, 'travel');
  clampAll(state);
  return port;
}

// ---------------------------------------------------------------------------
// Battle (turn-based, original design)
// ---------------------------------------------------------------------------

export function battleSetup(state, kind = 'pirate', strength = 1) {
  const rng = getRng(state);
  const stat = captainStats(state);
  // Consorts add their guns to every broadside and their hull as a shield.
  const consorts = (state.ship.fleet || []).filter(Boolean).map((f) => ({
    ref: f,
    def: CONSORTS_BY_ID[f.id],
    name: f.name,
    hull: f.hull,
    maxHull: f.maxHull,
  }));
  const consortGuns = consorts.reduce((n, c) => n + (c.def ? c.def.guns : 0), 0);
  const player = {
    name: state.ship.name,
    hull: state.ship.hull,
    maxHull: state.ship.maxHull,
    guns: state.ship.guns + Math.round(stat.seamanship / 18) + consortGuns,
    crew: state.ship.crew,
    morale: state.morale,
    kind: 'player',
    over: false,
    reload: 0,
    repairs: 2,
    advantage: false,
    boardBonus: stat.nerve / 10,
    consorts,
  };

  let enemy;
  if (kind === 'crown') {
    const base = SHIPS_BY_ID.brig;
    enemy = {
      name: 'Crown Cutter',
      hull: Math.round(96 * strength),
      maxHull: Math.round(96 * strength),
      guns: Math.round((8 + rng.int(0, 3)) * strength),
      crew: Math.round(28 * strength),
      kind: 'crown',
      over: false,
      reload: 0,
      boardBonus: 0,
    };
  } else {
    const names = ['The Broken Drum', 'Blackwake', 'The Widow’s Dowry', 'Six Bells', 'The Marrow', 'Hand of Mercy', 'Rum and Ruin'];
    enemy = {
      name: rng.pick(names),
      hull: Math.round(84 * strength),
      maxHull: Math.round(84 * strength),
      guns: Math.round((7 + rng.int(0, 4)) * strength),
      crew: Math.round(26 * strength),
      kind: 'pirate',
      over: false,
      reload: 0,
      boardBonus: 0,
    };
  }

  const battle = {
    player,
    enemy,
    kind,
    strength,
    round: 1,
    log: [],
    over: false,
    result: null,
    surrendered: false,
    loot: null,
    wind: rng.pick(['Following wind', 'Cross wind', 'Light airs', 'Fresh gale']),
  };
  battle.loot = estimateLoot(state, kind, strength);
  state.lastBattle = null;
  state.battleResultPending = false;
  state.battle = battle;
  return battle;
}

function estimateLoot(state, kind, strength) {
  const rng = getRng(state);
  const money = Math.round((260 + rng.int(0, 520)) * strength * (kind === 'crown' ? 0.7 : 1.3));
  const goodPool = kind === 'crown' ? ['powder', 'spice'] : ['rum', 'ivory', 'silk', 'pearls'];
  const good = rng.pick(goodPool);
  return { money, good, qty: Math.round(3 + rng.int(0, 7) * strength) };
}

// Battle action: 'broadside' | 'manoeuvre' | 'board' | 'repair' | 'surrender'
export function battleAction(state, action) {
  const b = state.battle;
  if (!b || b.over) return null;
  const rng = getRng(state);
  const events = [];

  if (action === 'surrender') {
    b.over = true;
    b.result = 'surrender';
    const port = PORTS_BY_ID[state.port];
    // lose some cargo & money, survive
    const cargoIds = Object.keys(state.cargo);
    if (cargoIds.length) {
      const id = rng.pick(cargoIds);
      const lost = Math.ceil(state.cargo[id] / 2);
      addCargo(state, id, -lost);
      events.push(`You strike your colours. They take ${lost} crates of ${GOODS_BY_ID[id].name}.`);
    }
    const toll = Math.min(state.money, Math.round(300 * b.strength));
    state.money -= toll;
    events.push(`A toll of ${toll} crowns ensures your crew are not sold along with the cargo.`);
    if (b.kind === 'crown') {
      state.heat = clamp(state.heat + 20, 0, 100);
      adjustRep(state, { crown: -10 });
    } else {
      adjustRep(state, { free: -4 });
    }
    b.player.hull = Math.max(1, Math.round(b.player.hull * 0.75));
    b.log.push(...events);
    finishBattle(state, b);
    return { battle: b, events, done: true };
  }

  // Any non-firing turn reloads. A repeated attack spends the turn loading.
  const loading = b.player.reload > 0;
  b.player.reload = 0;
  b.player.repairs ??= 2;
  if (action === 'broadside' && loading) action = 'reload';
  if (action === 'repair' && b.player.repairs <= 0) action = 'reload';
  // Player acts
  let playerLog;
  switch (action) {
    case 'reload':
      playerLog = 'The crew reloads. Ready to fire next turn.';
      break;
    case 'broadside': {
      playerLog = fireBroadside(state, b, b.player, b.enemy, rng);
      b.player.reload = 1;
      b.player.advantage = false;
      break;
    }
    case 'manoeuvre': {
      const stat = captainStats(state);
      const roll = stat.seamanship + rng.int(0, 30);
      if (roll >= 50) {
        b.player.advantage = true;
        playerLog = 'You wear ship into the wind’s eye and gain the weather gauge. Your next broadside gains 30% damage.';
        b.wind = 'Gained the wind';
      } else {
        b.player.hull = Math.max(0, b.player.hull - 3);
        playerLog = 'The manoeuvre clips your own rigging. Small damage, worse embarrassment.';
      }
      break;
    }
    case 'repair': {
      const stat = captainStats(state);
      b.player.repairs--;
      const heal = Math.min(b.player.maxHull - b.player.hull,
        Math.round(5 + stat.seamanship / 10 + (state.officers.includes('carpenter') ? 4 : 0)));
      b.player.hull = Math.min(b.player.maxHull, b.player.hull + heal);
      if (state.officers.includes('carpenter')) b.player.crew = Math.min(state.ship.maxCrew, b.player.crew + 1);
      playerLog = `The carpenter shores up the hull (+${heal}).`;
      break;
    }
    case 'board': {
      if (b.enemy.hull > b.enemy.maxHull * 0.72) {
        playerLog = 'Their crew beat you back from the rail. She is too hale to be boarded.';
        b.player.crew = Math.max(1, b.player.crew - 1);
      } else {
        const stat = captainStats(state);
        const attack = b.player.crew * (1 + stat.nerve / 100) + (rng.int(0, 10) + b.player.boardBonus);
        const defense = b.enemy.crew * (0.55 + 0.6 * b.enemy.hull / b.enemy.maxHull + rng.next() * 0.35);
        if (attack > defense) {
          b.enemy.over = true;
          b.enemy.hull = 0;
          b.player.crew = Math.max(1, b.player.crew - Math.round(b.enemy.crew * 0.35));
          playerLog = 'The boarding action carries the deck. She strikes her colours.';
          b.log.push(playerLog);
          b.over = true;
          b.result = 'victory';
          victoryTally(state, b, events, rng, false);
          b.log.push(...events);
          finishBattle(state, b);
          return { battle: b, events, done: true };
        }
        b.player.crew = Math.max(1, b.player.crew - rng.int(2, 5));
        playerLog = 'Bloody work at the rail, and no ground gained. You lose a few good hands.';
      }
      break;
    }
    default:
      return null;
  }
  b.log.push(playerLog);
  events.push(playerLog);

  // Enemy acts
  if (b.enemy.hull > 0 && !b.over) {
    const enemyLog = enemyTurn(state, b, rng);
    if (enemyLog) {
      b.log.push(enemyLog);
      events.push(enemyLog);
    }
  }

  // Check resolution
  if (b.player.hull <= 0) {
    b.over = true;
    b.result = 'defeat';
    events.push('Your ship is beaten to a wreck. You strike your colours and hope for mercy.');
    state.money = Math.max(0, Math.round(state.money * 0.6));
    state.heat = clamp(state.heat + 12, 0, 100);
    b.player.hull = Math.max(8, Math.round(state.ship.maxHull * 0.2));
    adjustRep(state, b.kind === 'crown' ? { crown: -8 } : { free: -6 });
    finishBattle(state, b);
    return { battle: b, events, done: true };
  }
  if (b.enemy.hull <= 0) {
    b.over = true;
    b.result = 'victory';
    victoryTally(state, b, events, rng, true);
    finishBattle(state, b);
    return { battle: b, events, done: true };
  }

  b.round += 1;
  if (b.round > 18) {
    b.over = true;
    b.result = 'drawn';
    events.push('Both ships disengage, too battered to press the matter further.');
    finishBattle(state, b);
    return { battle: b, events, done: true };
  }
  return { battle: b, events, done: false };
}

function fireBroadside(state, b, shooter, target, rng) {
  const offGun = shooter.kind === 'player'
    ? 1.16 * (state.officers.includes('gunner') ? 1.15 : 1) * (shooter.advantage ? 1.3 : 1)
    : 0.76;
  const acc = rng.range(0.55, 1.0) * (shooter.kind === 'player' ? 1 : 0.92);
  const dmg = Math.round(shooter.guns * 2.4 * acc * offGun);
  target.hull = Math.max(0, target.hull - dmg);
  const crewLost = Math.round(rng.range(0, 2) * (shooter.kind === 'player' ? 1 : 1.1));
  target.crew = Math.max(1, target.crew - crewLost);
  return shooter.kind === 'player'
    ? `Your broadside lands home. ${b.enemy.name} takes ${dmg} hull damage.`
    : `Their broadside tears through your rigging for ${dmg} hull.`;
}

function enemyTurn(state, b, rng) {
  const e = b.enemy;
  if (e.reload > 0) {
    e.reload -= 1;
    return `${e.name} reloads her guns in the smoke.`;
  }
  // A consort in the line will take some of the fire meant for you.
  const consorts = (b.player.consorts || []).filter((c) => c.hull > 0);
  if (consorts.length && rng.chance(0.3)) {
    const c = rng.pick(consorts);
    const acc = rng.range(0.6, 1.0);
    const dmg = Math.round(e.guns * 2.2 * acc);
    c.hull = Math.max(0, c.hull - dmg);
    e.reload = 1;
    if (c.hull <= 0) {
      return `${e.name} concentrates her fire on the ${c.name}. The consort is beaten to a wreck and goes down.`;
    }
    return `${e.name} splits her fire. The ${c.name} takes ${dmg} hull.`;
  }
  const style = rng.weighted([
    { value: 'broadside', weight: 60 },
    { value: 'board', weight: e.crew > b.player.crew ? 20 : 4 },
    { value: 'repair', weight: e.hull < e.maxHull * 0.35 ? 12 : 2 },
  ]);
  if (style === 'repair') {
    e.hull = Math.min(e.maxHull, e.hull + Math.round(e.maxHull * 0.08));
    e.reload = 1;
    return `${e.name}’s carpenter plugs a hole amidships.`;
  }
  if (style === 'board') {
    const attack = e.crew * (1 + rng.next() * 0.3);
    const def = b.player.crew * (1 + (captainStats(state).nerve || 0) / 120);
    if (attack > def) {
      const hurt = rng.int(3, 8);
      b.player.crew = Math.max(1, b.player.crew - hurt);
      b.player.hull = Math.max(0, b.player.hull - rng.int(2, 8));
      return `${e.name} boards you in the smoke. You lose ${hurt} hands before they are driven back.`;
    }
    e.crew = Math.max(1, e.crew - rng.int(2, 5));
    return `They try to board, but your crew hold the rail.`;
  }
  const log = fireBroadside(state, b, e, b.player, rng);
  e.reload = 1;
  return log;
}

function victoryTally(state, b, events, rng, withPlunder) {
  state.stats.battlesWon += 1;
  const loot = b.loot;
  const gold = Math.round(loot.money * (0.7 + rng.next() * 0.5));
  state.money += gold;
  events.push(`Prize money: ${gold} crowns.`);
  state.morale = clamp(state.morale + 8, 0, 100);
  if (withPlunder) {
    const room = cargoFree(state);
    const qty = Math.min(room, loot.qty);
    if (qty > 0) {
      addCargo(state, loot.good, qty);
      events.push(`Plunder: ${qty} crates of ${GOODS_BY_ID[loot.good].name}.`);
    }
  }
  if (b.kind === 'crown') {
    state.heat = clamp(state.heat + 12, 0, 100);
    adjustRep(state, { crown: -14, free: 6 });
    events.push('You have sunk a ship of the Crown. The Free Captains will hear of it, and so will the Admiralty.');
  } else {
    adjustRep(state, { free: -4, crown: 4, guild: 3 });
    events.push('Another pirate sent to the bottom. The Crown’s patrols will be slightly warmer toward you.');
  }
}

function finishBattle(state, b) {
  state.stats.battles += 1;
  state.ship.hull = Math.max(1, Math.round(b.player.hull));
  state.ship.crew = Math.max(1, Math.min(state.ship.maxCrew, b.player.crew));
  // Consorts carry their damage home; those pounded to nothing are lost.
  for (const c of b.player.consorts || []) {
    if (!c.ref) continue;
    if (c.hull <= 0) {
      loseConsort(state, c.ref);
    } else {
      c.ref.hull = Math.max(1, Math.round(c.hull));
    }
  }
  b.log.push('The crew patch the ship through the night.');
  state.battle = null;
  state.lastBattle = b;
  state.battleResultPending = true;
  clampAll(state);
}

// ---------------------------------------------------------------------------
// Shipyard, bank, tavern, palace
// ---------------------------------------------------------------------------

export function buyShip(state, shipId) {
  const def = SHIPS_BY_ID[shipId];
  if (!def) return { ok: false, msg: 'No such ship.' };
  if (state.money < def.price) return { ok: false, msg: 'Not enough crowns.' };
  const newHold = def.hold + (state.ship.upgrades.includes('storeroom') ? 8 : 0);
  if (cargoUsed(state) > capacityOf(state) - state.capacity + newHold)
    return { ok: false, msg: 'Sell excess cargo before buying a smaller ship.' };
  state.money -= def.price;
  // Trade in the old hull for a small sum.
  const old = shipDef(state);
  const tradeIn = Math.round(old.price * 0.35 * (state.ship.hull / state.ship.maxHull));
  state.money += tradeIn;
  const hullBonus = (state.ship.upgrades.includes('doubled') ? 14 : 0) + (state.relics.includes('saint_anchor') ? 10 : 0);
  const crewBonus = state.ship.upgrades.includes('quarter') ? 6 : 0;
  state.ship = {
    id: shipId,
    name: state.ship.name,
    hull: def.hull + hullBonus,
    maxHull: def.hull + hullBonus,
    crew: def.crew + crewBonus,
    maxCrew: def.crew + crewBonus,
    guns: def.guns + (state.ship.upgrades.includes('longnines') ? 3 : 0),
    upgrades: state.ship.upgrades,
    fleet: state.ship.fleet || [],
  };
  state.capacity = newHold;
  addLog(state, `Commissioned the ${def.name}. Old hull traded in for ${tradeIn} cr.`, 'trade');
  return { ok: true, msg: `The ${def.name} is yours.`, tradeIn };
}

// ---------------------------------------------------------------------------
// Consorts
// ---------------------------------------------------------------------------

export function commissionConsort(state, consortId) {
  const def = CONSORTS_BY_ID[consortId];
  if (!def) return { ok: false, msg: 'No such consort.' };
  if (fleetShips(state).length >= MAX_CONSORTS) return { ok: false, msg: `A captain can keep ${MAX_CONSORTS} consorts in company, and no more.` };
  if (state.money < def.price) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= def.price;
  state.ship.fleet = state.ship.fleet || [];
  state.ship.fleet.push({ id: consortId, hull: def.hull, maxHull: def.hull, name: consortName(state, def) });
  addLog(state, `The ${def.name} joins your convoy. She adds ${def.hold} crates of hold and ${def.guns} guns.`, 'trade');
  return { ok: true, msg: `${def.name} joins the convoy.` };
}

// Consorts are named like ships, not like classes: the Cutter could be the Wren.
const CONSORT_NAMES = [
  'The Wren', 'Little Credit', 'Second Thought', 'The Ferryman', 'Salt Widow',
  'Mercy Me', 'The Quiet Word', 'Bad Penny', 'The Long Odds', 'Harrow’s Folly',
  'Small Hours', 'The Kind Lie', 'Nothing Ventured', 'The Last Laugh',
];

function consortName(state, def) {
  const taken = new Set(fleetShips(state).map((f) => f.name));
  return CONSORT_NAMES.find((n) => !taken.has(n)) || `The ${def.klass}`;
}

export function dismissConsort(state, index) {
  const ship = fleetShips(state)[index];
  if (!ship) return { ok: false, msg: 'No such consort.' };
  const def = CONSORTS_BY_ID[ship.id];
  if (cargoUsed(state) > capacityOf(state) - def.hold)
    return { ok: false, msg: 'Sell excess cargo before releasing this consort.' };
  // She is sold on at a fraction of her worth, less what the sea has taken.
  const sale = Math.round(def.price * 0.3 * (ship.hull / ship.maxHull));
  state.money += sale;
  state.ship.fleet.splice(findFleetIndex(state, index), 1);
  addLog(state, `Sold the ${def.name} on for ${sale} cr.`, 'trade');
  return { ok: true, msg: `Sold on for ${sale} crowns.`, sale };
}

function findFleetIndex(state, index) {
  let n = -1;
  for (let i = 0; i < state.ship.fleet.length; i++) {
    if (!state.ship.fleet[i]) continue;
    n += 1;
    if (n === index) return i;
  }
  return -1;
}

export function repairConsort(state, index) {
  const ship = fleetShips(state)[index];
  if (!ship) return { ok: false, msg: 'No such consort.' };
  const missing = ship.maxHull - ship.hull;
  if (missing <= 0) return { ok: false, msg: 'She is already sound.' };
  const cost = Math.round(missing * 3);
  if (state.money < cost) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= cost;
  ship.hull = ship.maxHull;
  addLog(state, `The ${CONSORTS_BY_ID[ship.id].name} is refitted for ${cost} cr.`, 'trade');
  return { ok: true, msg: 'Consort refitted.' };
}

// Called when a consort is pounded to nothing in battle.
export function loseConsort(state, ship) {
  const def = CONSORTS_BY_ID[ship.id];
  const i = state.ship.fleet.indexOf(ship);
  if (i >= 0) state.ship.fleet.splice(i, 1);
  for (const id of Object.keys(state.cargo).sort()) {
    const lost = Math.min(state.cargo[id], cargoUsed(state) - capacityOf(state));
    if (lost <= 0) break;
    addCargo(state, id, -lost);
    addLog(state, 'Lost ' + lost + ' crates of ' + GOODS_BY_ID[id].name + ' with the consort.', 'bad');
  }
  addLog(state, `The ${ship.name || def.name} is beaten to a wreck and lost with all hands.`, 'bad');
  return { ok: true, msg: `The ${def.name} is lost.` };
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES_BY_ID[upgradeId];
  if (!up) return { ok: false, msg: 'Not available.' };
  if (state.ship.upgrades.includes(upgradeId)) return { ok: false, msg: 'Already fitted.' };
  if (state.money < up.price) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= up.price;
  state.ship.upgrades.push(upgradeId);
  if (upgradeId === 'doubled') {
    state.ship.maxHull += 14;
    state.ship.hull += 14;
  }
  if (upgradeId === 'quarter') {
    state.ship.maxCrew += 6;
    state.ship.crew += 6;
  }
  if (upgradeId === 'storeroom') state.capacity += 8;
  if (upgradeId === 'longnines') state.ship.guns += 3;
  addLog(state, `Fitted ${up.name}.`, 'trade');
  return { ok: true, msg: `${up.name} fitted.` };
}

export function hireCrew(state, n = 5) {
  const ship = SHIPS_BY_ID[state.ship.id];
  const room = state.ship.maxCrew - state.ship.crew;
  const want = Math.min(n, room);
  if (want <= 0) return { ok: false, msg: 'Crew is full.' };
  const cost = want * 18;
  if (state.money < cost) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= cost;
  state.ship.crew += want;
  state.morale = clamp(state.morale + 2, 0, 100);
  addLog(state, `Hired ${want} hands for ${cost} cr.`, 'crew');
  return { ok: true, msg: `Hired ${want} hands.`, cost };
}

export function repairShip(state, mode = 'full') {
  const missing = state.ship.maxHull - state.ship.hull;
  if (missing <= 0) return { ok: false, msg: 'The hull is sound.' };
  const perPoint = 4;
  const points = mode === 'half' ? Math.ceil(missing / 2) : missing;
  const cost = points * perPoint;
  if (state.money < cost) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= cost;
  state.ship.hull += points;
  addLog(state, `Repairs: ${points} hull for ${cost} cr.`, 'crew');
  return { ok: true, msg: `Repaired ${points} hull.`, cost };
}

export function bankDeposit(state, amount) {
  if (!state.bank) state.bank = 0;
  amount = Math.min(amount, state.money);
  if (amount <= 0) return { ok: false, msg: 'Nothing to deposit.' };
  state.money -= amount;
  state.bank += amount;
  addLog(state, `Deposited ${amount} cr at the counting house.`, 'trade');
  return { ok: true, msg: `Deposited ${amount} cr.` };
}

export function bankWithdraw(state, amount) {
  if (!state.bank) state.bank = 0;
  amount = Math.min(amount, Math.floor(state.bank));
  if (amount <= 0) return { ok: false, msg: 'Nothing in the bank.' };
  state.money += amount;
  state.bank -= amount;
  questTick(state);
  addLog(state, `Withdrew ${amount} cr.`, 'trade');
  return { ok: true, msg: `Withdrew ${amount} cr.` };
}

export function takeLoan(state, amount) {
  const limit = 4000 + Math.max(0, state.rep.guild) * 60;
  if (state.debt + amount > limit) return { ok: false, msg: 'The Guild will not lend that much to a face like yours.' };
  state.money += amount;
  state.debt += Math.round(amount * 1.12);
  addLog(state, `Borrowed ${amount} cr from the Salt Guild.`, 'trade');
  return { ok: true, msg: `Borrowed ${amount} cr.` };
}

export function repayLoan(state, amount) {
  amount = Math.min(amount, state.money, state.debt);
  if (amount <= 0) return { ok: false, msg: 'Nothing to repay.' };
  state.money -= amount;
  state.debt -= amount;
  addLog(state, `Repaid ${amount} cr of the Guild loan.`, 'trade');
  return { ok: true, msg: `Repaid ${amount} cr.` };
}

export function buyRumour(state, portId) {
  const price = 120;
  if (state.money < price) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= price;
  return freeRumour(state, portId);
}

export function freeRumour(state, portId = state.port) {
  const rng = getRng(state);
  const goodPool = Object.keys(GOODS_BY_ID);
  const good = rng.pick(goodPool);
  const portPool = PORTS.filter((p) => p.id !== portId).map((p) => p.id);
  const targetPort = rng.pick(portPool);
  const delta = rng.range(-0.3, 0.42);
  const until = state.day + 9 + rng.int(0, 5);
  const rumour = { good, port: targetPort, delta, until, bought: state.day };
  state.rumours = state.rumours || [];
  state.rumours.push(rumour);
  addLog(state, `Harbour rumour: ${GOODS_BY_ID[good].name} at ${PORTS_BY_ID[targetPort].name} is shifting.`, 'gossip');
  return { ok: true, rumour, msg: `A deckhand tells you ${GOODS_BY_ID[good].name} will be ${delta > 0 ? 'dear' : 'cheap'} at ${PORTS_BY_ID[targetPort].name}.` };
}

export function hireOfficer(state, roleId) {
  const role = CREW_BY_ID[roleId];
  if (!role) return { ok: false, msg: 'Unknown position.' };
  if (state.officers.includes(roleId)) return { ok: false, msg: 'Position already filled.' };
  if (state.money < role.price) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= role.price;
  state.officers.push(roleId);
  addLog(state, `Signed on a ${role.name} for ${role.price} cr.`, 'crew');
  return { ok: true, msg: `${role.name} signed on.` };
}

export function offerRelic(state, portId) {
  // A relic appears in the palace/market at some ports. Deterministic window.
  const rng = getRng(state);
  const h = state.day + portId.length * 7;
  if (h % 3 !== 0) return null;
  const pool = RELICS.filter((r) => !state.relics.includes(r.id));
  if (!pool.length) return null;
  const relic = pool[(h + portId.charCodeAt(0)) % pool.length];
  return relic;
}

export function buyRelic(state, relicId) {
  const relic = RELICS_BY_ID[relicId];
  if (!relic) return { ok: false, msg: 'No such relic.' };
  if (state.relics.includes(relicId)) return { ok: false, msg: 'Already aboard.' };
  if (state.money < relic.price) return { ok: false, msg: 'Not enough crowns.' };
  state.money -= relic.price;
  state.relics.push(relicId);
  questTick(state);
  if (relic.effect === 'hull') {
    state.ship.maxHull += 10;
    state.ship.hull += 10;
  }
  addLog(state, `The ${relic.name} comes aboard.`, 'relic');
  return { ok: true, msg: `${relic.name} is yours.` };
}

// ---------------------------------------------------------------------------
// Palace errands
// ---------------------------------------------------------------------------

export function buyLetterOfPassage(state) {
  if (state.money < 2400) return { ok: false, msg: 'The clerk wants 2,400 crowns.' };
  state.money -= 2400;
  state.letters.push({ kind: 'passage', day: state.day });
  questTick(state);
  state.heat = clamp(state.heat - 12, 0, 100);
  adjustRep(state, { crown: 4 });
  addLog(state, 'Purchased a letter of passage. Customs will be less tedious.', 'politics');
  return { ok: true, msg: 'A letter of passage, sealed and stamped.' };
}

export function requestPardon(state) {
  const cost = 3200 + Math.max(0, -state.rep.crown) * 60;
  if (state.money < cost) return { ok: false, msg: `The Governor requires ${cost} crowns in surety.` };
  state.money -= cost;
  state.heat = 0;
  state.rep.crown = Math.max(state.rep.crown, 10);
  addLog(state, 'The Governor grants a pardon, for a consideration.', 'politics');
  return { ok: true, msg: 'You are, on paper, an honest woman or man again.' };
}

export function acceptCourtOffer(state, offer) {
  const current = courtOffersFor(state, state.port).find(o => o.id === offer?.id);
  const quest = current && buildQuestFromOffer(state, current);
  if (!quest) return { ok: false, msg: 'The office has no more work for you today.' };
  state.quests.push(quest);
  addLog(state, `Accepted the governor’s errand: ${quest.title}.`, 'quest');
  return { ok: true, quest };
}

// ---------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------

export function payContract(state) {
  const q = state.quests.find(q => q.id === 'starter' && !q.done);
  if (q?.stages[q.stage]?.kind !== 'payment' || state.port !== 'crescent' || state.money < 15000)
    return { ok: false, msg: 'Bring 15,000 crowns to the Port Crescent office.' };
  state.money -= 15000;
  q.stage++;
  completeQuest(state, q);
  return { ok: true, msg: 'Iora is free. The Guild returns 2,500 crowns.' };
}

export function questTick(state) {
  // Called after moving ports / time to advance active quests.
  for (const quest of state.quests) {
    if (quest.done) continue;
    const stage = quest.stages[quest.stage];
    if (!stage) continue;
    let advance = false;
    switch (stage.kind) {
      case 'reach':
        advance = state.port === stage.port;
        break;
      case 'money':
        advance = state.money >= stage.requireMoney;
        break;
      case 'deliver':
        if (state.cargo[stage.good] >= stage.qty && state.port === stage.port) {
          addCargo(state, stage.good, -stage.qty);
          advance = true;
        }
        break;
      case 'relic':
        advance = (state.relics || []).length > 0;
        break;
      case 'letter':
        advance = (state.letters || []).some((l) => l.kind === 'passage');
        break;
      case 'kill':
        advance = (state.stats.battlesWon || 0) >= (stage.requireBattles || 1);
        break;
      default:
        break;
    }
    if (advance) {
      quest.stage += 1;
      addLog(state, `Quest “${quest.title}”: ${stage.text} — done.`, 'quest');
      if (quest.stage >= quest.stages.length) {
        completeQuest(state, quest);
      }
    }
  }
}

function completeQuest(state, quest) {
  quest.done = 1;
  state.stats.quests += 1;
  // The Verge crowns its legends when word spreads far enough.
  if (netWorth(state) >= 500000 && !state.ending && !state.flags?.crowned) {
    state.flags = state.flags || {};
    state.flags.crowned = true;
    addLog(state, 'Word of your fortune reaches every harbour at once. The Free Captains have begun calling you the Pirate Queen.', 'quest');
  }
  if (quest.reward) {
    if (quest.reward.money) state.money += quest.reward.money;
    if (quest.reward.rep) adjustRep(state, quest.reward.rep);
    if (quest.reward.log) addLog(state, quest.reward.log, 'quest');
  }
  addLog(state, `Quest complete: ${quest.title}.`, 'quest');
}

// ---------------------------------------------------------------------------
// Stamina / rest / endgame
// ---------------------------------------------------------------------------

export function restAtPort(state) {
  if (state.stamina >= state.maxStamina) return { ok: false, msg: 'You are already rested.' };
  const days = Math.min(7, Math.ceil((state.maxStamina - state.stamina) / 22));
  advanceDay(state, days);
  state.stamina = state.maxStamina;
  state.morale = clamp(state.morale + 8, 0, 100);
  addLog(state, `Rested ashore for ${days} day${days > 1 ? 's' : ''}.`, 'rest');
  return { ok: true, days };
}

export function determineEnding(state) {
  const worth = netWorth(state);
  if (worth >= 500000) return { key: 'legend', title: 'The Pirate Queen of the Verge' };
  if (worth >= 250000) return { key: 'baron', title: 'Sea Baron of the Coral Verge' };
  return { key: 'retired', title: 'A Captain at Rest' };
}
