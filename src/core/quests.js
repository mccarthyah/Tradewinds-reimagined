// Quest structures and the royal errand chain.
// A quest has stages with kinds: reach, deliver, money, relic, letter, kill.
import { PORTS_BY_ID, PORTS } from '../data/ports.js';
import { GOODS_BY_ID } from '../data/goods.js';

export function buildQuestFromOffer(state, offer) {
  // offer is a plain object from court or a scripted errand.
  if (offer.type === 'dispatch') {
    const target = offer.target || 'ketah';
    const port = PORTS_BY_ID[target];
    return {
      id: `royal_${state.day}_${target}`,
      kind: 'royal',
      title: 'A Royal Dispatch',
      giver: 'The Governor',
      desc: `Carry the Governor’s sealed letter to ${port.name} without opening it. The Governor’s men will be watching, and so will the Free Captains.`,
      stages: [
        { kind: 'reach', port: target, text: `Deliver the sealed letter at ${port.name}.` },
      ],
      stage: 0,
      reward: { money: 2200, rep: { crown: 10 } },
    };
  }
  if (offer.type === 'delivery') {
    const good = offer.good || 'cocoa';
    const port = PORTS_BY_ID[offer.target || 'verdant'];
    return {
      id: `delivery_${state.day}_${good}`,
      kind: 'trade',
      title: `A Cargo for ${port.name}`,
      giver: 'The Guild',
      desc: `Carry ${offer.qty || 8} crates of ${GOODS_BY_ID[good].name} to ${port.name} at a good price.`,
      stages: [
        { kind: 'deliver', good, qty: offer.qty || 8, port: port.id, text: `Bring ${offer.qty || 8} ${GOODS_BY_ID[good].name} to ${port.name}.` },
      ],
      stage: 0,
      reward: { money: 1400, rep: { guild: 8 } },
    };
  }
  if (offer.type === 'hunt') {
    return {
      id: `hunt_${state.day}`,
      kind: 'navy',
      title: 'Pirate Hunting',
      giver: 'The Governor',
      desc: 'The Governor has offered a bounty for any freebooter’s colours. Win a battle at sea.',
      stages: [
        { kind: 'kill', requireBattles: (state.stats.battlesWon || 0) + 1, text: 'Win one sea battle.' },
      ],
      stage: 0,
      reward: { money: 1800, rep: { crown: 8, free: -6 } },
    };
  }
  if (offer.type === 'chart') {
    const target = PORTS.filter((p) => p.id !== state.port)[0];
    return {
      id: `chart_${state.day}`,
      kind: 'trade',
      title: 'A Survey Errand',
      giver: 'The Navigators’ Circle',
      desc: `The Circle pays for a sounding passage between ${PORTS_BY_ID[state.port].name} and ${target.name}.`,
      stages: [{ kind: 'reach', port: target.id, text: `Sail to ${target.name} and report the soundings.` }],
      stage: 0,
      reward: { money: 1100, rep: { guild: 5 } },
    };
  }
  return null;
}

export function applyQuestReward(state, quest) {
  if (!quest.reward) return;
  if (quest.reward.money) state.money += quest.reward.money;
  if (quest.reward.rep) {
    for (const [f, v] of Object.entries(quest.reward.rep)) {
      state.rep[f] = Math.max(-100, Math.min(100, (state.rep[f] || 0) + v));
    }
  }
}

// Court offers change daily at the palace.
export function courtOffersFor(state, portId) {
  const port = PORTS_BY_ID[portId];
  if (!port) return [];
  const seed = (state.day * 7 + portId.length * 13 + portId.charCodeAt(1)) % 5;
  const offers = [];
  if ((seed + 0) % 3 === 0) {
    const targets = PORTS.filter((p) => p.id !== portId);
    const target = targets[(seed * 3) % targets.length];
    offers.push({ id: 'dispatch', type: 'dispatch', title: 'The Sealed Dispatch', target: target.id, reward: 2200 });
  }
  if ((seed + 1) % 3 === 0) {
    const goods = ['cocoa', 'spice', 'rum', 'salt', 'tea'];
    const good = goods[(seed * 2) % goods.length];
    const targets = PORTS.filter((p) => p.id !== portId && p.demand.includes(good));
    const target = targets[seed % targets.length];
    if (target) offers.push({ id: 'delivery', type: 'delivery', title: `The Guild’s Cargo`, good, qty: 6 + (seed % 4), target: target.id, reward: 1400 });
  }
  if ((seed + 2) % 3 === 0) offers.push({ id: 'hunt', type: 'hunt', title: 'The Freebooter Bounty', reward: 1800 });
  if ((seed + 3) % 4 === 0) offers.push({ id: 'chart', type: 'chart', title: 'The Survey Contract', reward: 1100 });
  if (!offers.length) offers.push({ id: 'chart', type: 'chart', title: 'The Survey Contract', reward: 1100 });
  return offers.filter(offer => {
    const candidate = buildQuestFromOffer(state, offer);
    return !state.quests.some(q => q.id === candidate.id ||
      (!q.done && q.id.split('_')[0] === candidate.id.split('_')[0]));
  });
}
