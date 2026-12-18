// Market simulation.
// Seeded prices and stock also reflect the current races, rumours and crew.
import { marketShift } from './exchange.js';
import { GOODS, GOODS_BY_ID } from '../data/goods.js';
import { PORTS_BY_ID } from '../data/ports.js';
import { hashString, mulberry32 } from './rng.js';
import { clamp } from './util.js';

export const EPOCH_DAYS = 2; // markets re-roll every 2 days

export function marketEpoch(day) {
  return Math.floor((day - 1) / EPOCH_DAYS);
}

function goodNoise(seed, portId, goodId, epoch) {
  const h = hashString(`${seed}|${portId}|${goodId}|${epoch}`);
  const r = mulberry32(h)();
  return 0.86 + r * 0.28; // ±14% noise
}

function seasonWave(seed, portId, goodId, day) {
  const h = hashString(`${seed}|wave|${portId}|${goodId}`);
  const phase = (h % 628) / 100; // 0..6.28
  return 1 + 0.1 * Math.sin(day / 8.5 + phase);
}

// Factors that make a market cheap or dear.
export function portFactor(port, good) {
  if (!port) return 1;
  if (port.specialty === good.id) return 0.6;
  if (port.demand.includes(good.id)) return 1.45;
  // neighbours of a specialty are slightly cheap too
  return 1;
}

export function priceFor(state, portId, goodId, day = state.day) {
  const port = PORTS_BY_ID[portId];
  const good = GOODS_BY_ID[goodId];
  if (!port || !good) return 0;
  const epoch = marketEpoch(day);
  let mult = portFactor(port, good) * goodNoise(state.seed, portId, goodId, epoch) * seasonWave(state.seed, portId, goodId, day);

  mult *= 1 + marketShift(state, portId, goodId, day) / 100;
  // Rumours shift prices for a limited window.
  for (const r of state.rumours || []) {
    if (r.port === portId && r.good === goodId && r.until >= day) {
      mult *= 1 + r.delta;
    }
  }

  // Guild reputation grants mild better prices, as does the Pearl Compass.
  const rep = state.rep?.guild ?? 0;
  const repBonus = clamp(rep, -50, 50) * 0.0008;
  const relic = relicTradeBonus(state);
  const factor = good.tag === 'Contraband' ? state.heat > 50 ? 1.12 : 1 : 1;
  return Math.max(1, Math.round(good.base * mult * factor * (1 - repBonus - relic)));
}

function relicTradeBonus(state) {
  let bonus = 0;
  if (state.relics?.includes('pearl_compass')) bonus += 0.04;
  if (state.officers?.includes('bosun')) bonus += 0.02;
  if (state.officers?.includes('purser')) bonus += 0.01;
  return bonus;
}

// A modest spread keeps honest single-market arbitrage impossible while still
// letting a well-informed captain profit from buying at a specialty port.
export function buyPrice(state, portId, goodId) {
  const good = GOODS_BY_ID[goodId];
  const price = priceFor(state, portId, goodId);
  const sly = good?.tag === 'Contraband' ? clamp(state.heat, 0, 100) * 0.0008 : 0;
  return Math.max(1, Math.round(price * (1.035 + sly)));
}

export function sellPrice(state, portId, goodId) {
  const price = priceFor(state, portId, goodId);
  return Math.max(1, Math.round(price * 0.965));
}

// Compare today's price to the base fair value, which is what players actually
// need to judge a deal: "is this cheap, or am I being robbed?"
export function fairness(state, portId, goodId) {
  const good = GOODS_BY_ID[goodId];
  const price = priceFor(state, portId, goodId);
  return price / good.base;
}

// Trend compared to the fair base value, for the little arrows.
export function priceTrend(state, portId, goodId) {
  const f = fairness(state, portId, goodId);
  if (f > 1.12) return 1;
  if (f < 0.88) return -1;
  return 0;
}

export function fairBand(state, portId, goodId) {
  const f = fairness(state, portId, goodId);
  if (f < 0.7) return 'bargain';
  if (f < 0.9) return 'cheap';
  if (f <= 1.1) return 'fair';
  if (f <= 1.35) return 'dear';
  return 'ruinous';
}

// Which goods are illegal at this port (contraband is only illegal where there
// is a customs authority, i.e. not in pirate coves).
export function isIllegalAt(port, good) {
  if (!port || !good) return false;
  if (good.tag !== 'Contraband' && good.id !== 'ivory') return false;
  return port.faction === 'crown' || port.faction === 'guild';
}

export function marketRows(state, portId, { smuggle = false } = {}) {
  const port = PORTS_BY_ID[portId];
  return GOODS.map((good) => {
    const illegal = isIllegalAt(port, good);
    const hidden = illegal && !smuggle && port.faction !== 'free';
    return {
      good,
      buy: buyPrice(state, portId, good.id),
      sell: sellPrice(state, portId, good.id),
      trend: priceTrend(state, portId, good.id),
      illegal,
      hidden,
      stock: stockFor(state, portId, good.id),
    };
  });
}

export function stockFor(state, portId, goodId) {
  const h = hashString(`${state.seed}|stock|${portId}|${goodId}|${marketEpoch(state.day)}`);
  const r = mulberry32(h)();
  const base = 30 + Math.floor(r * 90);
  const shift = marketShift(state, portId, goodId);
  return Math.floor(base * (shift < 0 ? 1.5 : shift > 0 ? 0.6 : 1));
}

// Rank the best opportunities right now (used by the "Market Whispers" panel
// and by the navigator's hint).
export function bestTrades(state, fromPortId, limit = 3) {
  const out = [];
  for (const target of Object.values(PORTS_BY_ID)) {
    if (target.id === fromPortId) continue;
    for (const good of GOODS) {
      if (isIllegalAt(PORTS_BY_ID[fromPortId], good) || isIllegalAt(target, good)) continue;
      const buy = buyPrice(state, fromPortId, good.id);
      const sell = sellPrice(state, target.id, good.id);
      const margin = sell - buy;
      if (margin <= 0) continue;
      const pctMargin = margin / buy;
      // Only suggest routes the captain has charted; unknowns are a gamble.
      if (!(state.discovered || []).includes(target.id)) continue;
      out.push({ good, target, buy, sell, margin, pctMargin });
    }
  }
  out.sort((a, b) => b.margin * Math.min(1, b.pctMargin * 4) - a.margin * Math.min(1, a.pctMargin * 4));
  return out.slice(0, limit);
}
