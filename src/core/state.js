// Game state construction, persistence and derived values.
import { newExchange, capCargo } from './exchange.js';
import { CAPTAINS, CAPTAINS_BY_ID } from '../data/captains.js';
import { SHIPS_BY_ID, CONSORTS_BY_ID } from '../data/ships.js';
import { PORTS_BY_ID } from '../data/ports.js';
import { hashString } from './rng.js';
import { clamp, deepClone } from './util.js';

export const SAVE_KEY = 'tradewinds-reimagined:save:v1';
export const SAVE_VERSION = 1;

export function newGame(captainId) {
  const captain = CAPTAINS_BY_ID[captainId] || CAPTAINS[0];
  const seed = `verge-${captainId}-${Date.now().toString(36)}`;
  const state = {
    version: SAVE_VERSION,
    seed,
    rng: hashString(seed),
    captainId: captain.id,
    captain: {
      name: captain.name,
      title: captain.title,
      stats: { ...captain.stats },
      bonus: captain.bonus,
    },
    day: 1,
    // Start money differs by captain; every captain also starts with a ship.
    money: captainStartMoney(captain.id),
    debt: 0,
    ship: {
      id: 'sloop',
      name: 'The Quiet Ledger',
      hull: SHIPS_BY_ID.sloop.hull,
      maxHull: SHIPS_BY_ID.sloop.hull,
      crew: SHIPS_BY_ID.sloop.crew,
      maxCrew: SHIPS_BY_ID.sloop.crew,
      guns: SHIPS_BY_ID.sloop.guns,
      upgrades: [],
      fleet: [],
    },
    cargo: {},
    capacity: SHIPS_BY_ID.sloop.hold,
    officers: [],
    relics: [],
    port: 'gullhaven',
    flags: { exchange: newExchange(1) },
    rep: { crown: 0, guild: 10, free: 0 },
    stamina: 100,
    maxStamina: 100,
    heat: 0,
    morale: 60,
    rumour: null,
    rumours: [],
    quests: [],
    log: [],
    charts: {},
    discovered: ['gullhaven', 'crescent', 'tidegate', 'ketah'],
    letters: [],
    stats: {
      daysAtSea: 0,
      portsVisited: new Set(),
      battles: 0,
      battlesWon: 0,
      bestSale: 0,
      biggestHull: 0,
      quests: 0,
    },
    tutorialSeen: {},
    settings: { sound: true, reduceMotion: false },
    ending: null,
  };
  state.stats.portsVisited = new Set([state.port]);
  // apply per-captain starting flavour
  if (captain.id === 'seraphine') {
    state.ship.name = 'The Longitude';
    state.relics.push('brass_astrolabe');
    state.rep.crown = -6;
  } else if (captain.id === 'idris') {
    state.ship.name = 'The Salt Debt';
    state.rep.free = -8;
    state.rep.crown = 6;
  } else {
    state.ship.name = 'The Quiet Ledger';
    state.rep.guild = 18;
  }
  // Starting quests (one per captain, tying their origin into play).
  state.quests.push(starterQuest(captain.id));
  const openings = {
    mara: 'Signed the articles at Gullhaven. The Quiet Ledger is mine, and so is the debt.',
    idris: 'Cast off from Gullhaven before the Guild could change its mind about the sloop.',
    seraphine: 'Slipped Gullhaven at first light. Nobody at the Admiralty expects this hull to float.',
  };
  state.log.unshift({
    day: 1,
    text: openings[captain.id] || openings.mara,
    kind: 'travel',
    id: 'opening',
  });
  return state;
}

function captainStartMoney(id) {
  if (id === 'mara') return 6000;
  if (id === 'seraphine') return 5000;
  if (id === 'idris') return 4000;
  return 5000;
}

function starterQuest(captainId) {
  const base = {
    id: 'starter',
    kind: 'story',
    title: 'A Beginning',
    stages: [],
    stage: 0,
    accepted: 1,
  };
  if (captainId === 'mara') {
    return {
      ...base,
      title: 'The Missing Sister',
      giver: 'Mara Vell',
      desc: 'Your sister Iora was last seen at Port Crescent, keeping the Guild’s books. Find out who is holding her, and why the ledger’s pages end mid-sentence.',
      stages: [
        { kind: 'reach', port: 'crescent', text: 'Make port in Port Crescent and ask about Iora.', done: 0 },
        { kind: 'money', text: 'Amass 15,000 crowns to buy her contract.', done: 0, requireMoney: 15000 },
        { kind: 'payment', port: 'crescent', text: 'Pay the Guild 15,000 crowns at the Port Crescent office.', done: 0 },
      ],
      reward: { money: 2500, rep: { guild: 8 }, log: 'Iora is free. Somewhere behind her eyes, the sea is still counting.' },
    };
  }
  if (captainId === 'idris') {
    return {
      ...base,
      title: 'The Brother’s Wake',
      giver: 'Idris Kahal',
      desc: 'Your brother Kallu vanished collecting a debt on the Salt Guild’s behalf. The debt was never paid. Find out what became of him.',
      stages: [
        { kind: 'reach', port: 'ketah', text: 'Make port in Ketah Bazaar and ask the Free Captains.', done: 0 },
        { kind: 'relic', text: 'Recover a relic the Captain’s Court wants — any relic will do.', done: 0 },
        { kind: 'reach', port: 'ketah', text: 'Return to Ketah Bazaar with the relic.', done: 0 },
      ],
      reward: { money: 1800, rep: { free: 12 }, log: 'The Captain’s Court tells you where Kallu went. You do not sleep that night.' },
    };
  }
  return {
    ...base,
    title: 'The Stolen Chart',
    giver: 'Seraphine Quill',
    desc: 'Your father’s charts were sold to the Crown at Ironhold. Recover the survey that shows the safe channels east of the Far Shoals.',
    stages: [
      { kind: 'reach', port: 'ironhold', text: 'Make port in Ironhold and find the Admiralty’s survey office.', done: 0 },
      { kind: 'letter', text: 'Obtain a letter of passage from the Governor’s office (or bribe the clerk).', done: 0 },
      { kind: 'reach', port: 'ironhold', text: 'Return to Ironhold and present it.', done: 0 },
    ],
    reward: { money: 2200, rep: { crown: 10 }, log: 'The survey is yours — and with it, a channel the Crown’s frigates cannot follow.' },
  };
}

export function saveState(state) {
  const clone = deepClone(state);
  clone.stats.portsVisited = Array.from(state.stats.portsVisited || []);
  clone.log = (state.log || []).slice(-200);
  localStorage.setItem(SAVE_KEY, JSON.stringify(clone));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SAVE_VERSION) return null;
    parsed.stats.portsVisited = new Set(parsed.stats.portsVisited || []);
    // Guard against partial saves from older builds.
    parsed.flags ??= {};
    parsed.flags.exchange ??= newExchange(parsed.day);
    parsed.rumours = parsed.rumours || [];
    parsed.quests = parsed.quests || [];
    parsed.discovered = parsed.discovered || ['gullhaven'];
    parsed.relics = parsed.relics || [];
    parsed.officers = parsed.officers || [];
    parsed.letters = parsed.letters || [];
    parsed.ship = parsed.ship || {};
    parsed.ship.fleet = parsed.ship.fleet || [];
    // Consorts lost to older rules may not have a hull value any more.
    parsed.ship.fleet = parsed.ship.fleet.filter((f) => f && CONSORTS_BY_ID[f.id]);
    // Older versions allowed accepting the same contract more than once.
    const ids = new Set();
    parsed.quests = parsed.quests.filter(q => {
      if (!q.id) return true;
      if (ids.has(q.id)) return false;
      ids.add(q.id);
      return true;
    });
    const story = parsed.quests.find(q => q.id === 'starter');
    if (story) story.stages = starterQuest(parsed.captainId).stages;
    // A serialized consort reference is a copy. Restore its identity after loading.
    for (const c of parsed.battle?.player?.consorts || []) {
      c.ref = parsed.ship.fleet.find(f => f.name === c.name);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function hasSave() {
  return !!localStorage.getItem(SAVE_KEY);
}

// --- Derived values -------------------------------------------------------

export function shipDef(state) {
  return SHIPS_BY_ID[state.ship.id] || SHIPS_BY_ID.sloop;
}

// Consorts sail in company; they are separate hulls, not commands.
export function fleetShips(state) {
  return (state.ship?.fleet || []).filter(Boolean);
}

export function fleetConsortDefs(state) {
  return fleetShips(state).map((f) => CONSORTS_BY_ID[f.id]).filter(Boolean);
}

// The functional hold: your own plus every consort's share.
export function capacityOf(state) {
  const extra = fleetConsortDefs(state).reduce((n, c) => n + c.hold, 0);
  return Math.max(0, (state.capacity || 0) + extra);
}

export function cargoUsed(state) {
  return Object.values(state.cargo).reduce((s, n) => s + n, 0);
}

export function cargoFree(state) {
  return Math.max(0, capacityOf(state) - cargoUsed(state));
}

export function fleetPower(state) {
  const s = shipDef(state);
  return Math.round(state.ship.guns * (s.hull / 62) * (state.ship.hull / state.ship.maxHull));
}

export function upkeepPerDay(state) {
  const base = shipDef(state).upkeep;
  const crewShare = Math.round(state.ship.crew * 0.22);
  const consorts = fleetConsortDefs(state).reduce((n, c) => n + c.upkeep, 0);
  return base + crewShare + consorts;
}

// A convoy is only as fast as its slowest consort.
export function convoyDrag(state) {
  return fleetConsortDefs(state).reduce((n, c) => n + c.drag, 0);
}

export function netWorth(state) {
  const cargoValue = Object.entries(state.cargo).reduce((s, [id, qty]) => s + qty * 40, 0);
  return state.money + Math.floor(state.bank || 0) + cargoValue - state.debt;
}

export function captainStats(state) {
  const s = { ...state.captain.stats };
  const bonusStat = state.captain.bonus?.stat;
  if (bonusStat) s[bonusStat] = (s[bonusStat] || 0) + (state.captain.bonus.value || 0);
  // Relics and morale sway checks.
  if (state.relics?.includes('drowned_crown')) s.nerve += 4;
  if (state.relics?.includes('brass_astrolabe')) s.seamanship += 5;
  if (state.officers?.includes('navigator')) s.seamanship += 4;
  if (state.relics?.includes('bosun_whistle')) s.charisma += 3;
  if (state.morale >= 75) s.charisma += 3;
  if (state.morale <= 25) s.charisma -= 4;
  return s;
}

export function rankOf(state) {
  const w = netWorth(state);
  if (w >= 250000) return { rank: 7, name: 'Pirate Queen' };
  if (w >= 120000) return { rank: 6, name: 'Sea Baron' };
  if (w >= 60000) return { rank: 5, name: 'Merchant Prince' };
  if (w >= 30000) return { rank: 4, name: 'Wealthy Trader' };
  if (w >= 15000) return { rank: 3, name: 'Shipmaster' };
  if (w >= 6000) return { rank: 2, name: 'Free Trader' };
  return { rank: 1, name: 'Deckhand' };
}

export function factionLabel(rep) {
  if (rep >= 40) return 'Champion';
  if (rep >= 20) return 'Trusted';
  if (rep >= 5) return 'Friendly';
  if (rep > -5) return 'Neutral';
  if (rep > -20) return 'Distrusted';
  if (rep > -40) return 'Hostile';
  return 'Hunted';
}

export function portOf(state) {
  return PORTS_BY_ID[state.port] || PORTS_BY_ID.gullhaven;
}

export function addLog(state, text, kind = 'info') {
  state.log.unshift({ day: state.day, text, kind, id: `${state.day}-${Math.random().toString(36).slice(2, 6)}` });
  if (state.log.length > 200) state.log.pop();
}

export function addCargo(state, goodId, qty) {
  state.cargo[goodId] = (state.cargo[goodId] || 0) + qty;
  if (state.cargo[goodId] <= 0) delete state.cargo[goodId];
  if (qty < 0) capCargo(state, goodId, state.cargo[goodId] || 0);
}

export function adjustRep(state, changes) {
  const gain = state.relics?.includes('drowned_crown') ? 1.5 : 1;
  for (const [faction, delta] of Object.entries(changes || {})) {
    if (!(faction in state.rep)) continue;
    state.rep[faction] = clamp(state.rep[faction] + delta * gain, -100, 100);
  }
}

// Total cargo value at current port's sell prices (requires economy).
export function clampAll(state) {
  state.stamina = clamp(state.stamina, 0, state.maxStamina);
  state.morale = clamp(state.morale, 0, 100);
  state.heat = clamp(state.heat, 0, 100);
  for (const f of Object.keys(state.rep)) state.rep[f] = clamp(state.rep[f], -100, 100);
  if (state.money < 0) state.money = 0;
  if (state.ship.hull < 1) state.ship.hull = 1;
}
