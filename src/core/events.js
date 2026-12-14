// Resolve sea-event choices, checks and effects. Returns playable outcomes.
import { PORTS_BY_ID } from '../data/ports.js';
import { GOODS_BY_ID, GOODS } from '../data/goods.js';
import { captainStats, addCargo, adjustRep, addLog, cargoFree, clampAll } from './state.js';
import { advanceDay } from './actions.js';

export function resolveEventChoice(state, event, choice) {
  const rng = () => Math.random();
  const result = { text: '', effects: [], fight: null, ram: false };

  // Special resolutions that require game data
  if (choice.resolve === 'search') return resolveSearch(state);
  if (choice.resolve === 'confiscate') return resolveConfiscate(state);

  // A stat check first
  if (choice.check) {
    const stats = captainStats(state);
    const statName = choice.check.stat;
    const statVal = stats[statName] || 40;
    const roll = statVal + Math.floor(rng() * 60);
    const success = roll >= choice.check.difficulty;
    const branch = success ? choice.success : choice.failure;
    result.success = success;
    result.text = branch.text;
    applyEffects(state, branch.effects || []);
    if (branch.fight) result.fight = branch.fight;
    return result;
  }

  if (choice.fight) {
    result.fight = choice.fight;
    result.text = choice.outcome || 'Steel it is.';
    return result;
  }

  if (choice.effects) applyEffects(state, choice.effects);
  if (choice.outcome) result.text = choice.outcome;
  if (choice.acceptQuest) {
    // The royal despatch chain
    import('./quests-helpers.js').catch(() => {});
  }
  clampAll(state);
  return result;
}

function applyEffects(state, effects) {
  for (const e of effects) {
    switch (e.kind) {
      case 'days':
        if (e.value > 0) advanceDay(state, e.value);
        break;
      case 'money':
        state.money = Math.max(0, state.money + e.value);
        break;
      case 'rep':
        adjustRep(state, { [e.faction]: e.value });
        break;
      case 'morale':
        state.morale = Math.max(0, Math.min(100, state.morale + e.value));
        break;
      case 'crew':
        state.ship.crew = Math.max(1, Math.min(state.ship.maxCrew, state.ship.crew + e.value));
        break;
      case 'stamina':
        state.stamina = Math.max(0, Math.min(state.maxStamina, state.stamina + e.value));
        break;
      case 'hull':
        state.ship.hull = Math.max(1, Math.min(state.ship.maxHull, state.ship.hull + e.value));
        break;
      case 'cargo': {
        const good =
          e.good === 'random'
            ? GOODS[Math.floor(Math.random() * GOODS.length)].id
            : e.good;
        const qty = Math.min(e.value, cargoFree(state));
        if (qty > 0 && good) addCargo(state, good, qty);
        break;
      }
      case 'rumour':
        state.rumourHints = (state.rumourHints || 0) + (e.value || 1);
        break;
      default:
        break;
    }
  }
}

function resolveSearch(state) {
  const result = { text: '', effects: [] };
  const illegal = Object.keys(state.cargo).filter((id) => GOODS_BY_ID[id]?.tag === 'Contraband' || id === 'ivory');
  const hasBribe = state.money >= 250;
  if (!illegal.length) {
    result.text = 'The boarding party finds nothing more incriminating than a great deal of salt and an unusually philosophical parrot. They wish you a good day.';
    return result;
  }
  const medallion = state.relics?.includes('salt_medallion');
  const searchRoll = Math.random();
  if (medallion && searchRoll < 0.55) {
    result.text = 'The searchers pass within a foot of the false bulkhead and do not see it. The medallion grows warm in your pocket. They leave, puzzled.';
    state.heat = Math.max(0, state.heat - 4);
    return result;
  }
  if (searchRoll < 0.4) {
    result.text = 'The boarding party is thorough, bored, and open to a small gift. They file a report that describes your hold as "cabbages, mostly".';
    state.money = Math.max(0, state.money - 250);
    adjustRep(state, { crown: -2 });
    state.heat = Math.max(0, state.heat - 3);
    return result;
  }
  // caught
  const lost = [];
  for (const id of illegal) {
    const qty = state.cargo[id];
    addCargo(state, id, -qty);
    lost.push(`${qty} ${GOODS_BY_ID[id].name}`);
  }
  const fine = Math.min(state.money, 400 + illegal.length * 150);
  state.money -= fine;
  state.heat = Math.min(100, state.heat + 22);
  adjustRep(state, { crown: -10 });
  addLog(state, `Customs seized ${lost.join(', ')} and fined you ${fine} cr.`, 'bad');
  result.text = `Customs finds the false bulkhead. They seize ${lost.join(', ')} and fine you ${fine} crowns. The officer suggests, insincerely, that you have a pleasant voyage.`;
  result.seized = true;
  return result;
}

function resolveConfiscate(state) {
  const result = { text: '', seized: true };
  const illegal = Object.keys(state.cargo).filter((id) => GOODS_BY_ID[id]?.tag === 'Contraband' || id === 'ivory');
  if (!illegal.length) {
    result.text = 'There is nothing to confiscate. The officer is almost disappointed. "We will be watching you anyway," she says, and means it.';
    state.heat = Math.min(100, state.heat + 3);
    return result;
  }
  for (const id of illegal) {
    addCargo(state, id, -state.cargo[id]);
  }
  state.heat = Math.max(0, state.heat - 12);
  adjustRep(state, { crown: 4 });
  result.text = 'You hand over the contraband with a clear conscience and a heavy heart. The Crown logs your cooperation. It is, in its way, worth something.';
  return result;
}
