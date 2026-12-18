// Each merchant sails a closed circuit. A leg opens a surplus at departure
// and a shortage at the next port. The calendar never consumes encounter RNG.
import { hashString } from './rng.js';

const ROUTES = [
  {"name": "Nell Rook", "ship": "Red Finch", "days": 10, "goal": 8, "prize": 650, "legs": [
    ["gullhaven", "chandlery", "A gale tore through the rigging lofts"],
    ["crescent", "silk", "The court ordered new ceremonial banners"],
    ["ironhold", "tea", "The foundry crews are working double shifts"],
    ["tidegate", "tea", "A dock fire ruined the tea warehouses"]]},
  {"name": "Oswin Reed", "ship": "Millstone", "days": 13, "goal": 14, "prize": 1000, "legs": [
    ["ketah", "rice", "A flood spoiled the grain stores"],
    ["pelican", "rice", "An influx of miners emptied the granaries"],
    ["stoneharrow", "salt", "Heavy rain closed the salt pans"],
    ["verdant", "cocoa", "The bazaar lost a cocoa caravan"]]},
  {"name": "Tala Penn", "ship": "Blue Hour", "days": 16, "goal": 6, "prize": 1250, "legs": [
    ["silvershoal", "pearls", "The jewellers won a royal commission"],
    ["ashfall", "relics", "A collector opened a private gallery"],
    ["spicereach", "spice", "A blight withered the pepper crop"],
    ["kelpwick", "rum", "The pearl fleet is stocking up for a long season"]]}
];

export function newExchange(day) {
  return ROUTES.map(() => ({
    start: day, leg: 0, wins: 0, losses: 0, aboard: 0, sold: 0, won: false,
  }));
}

function quote(seed, i, round) {
  const route = ROUTES[i];
  const [from, good, headline] = route.legs[round.leg % route.legs.length];
  const [to] = route.legs[(round.leg + 1) % route.legs.length];
  const roll = round.leg === 0 ? 0 : hashString(`${seed}|race|${i}|${round.leg}`);
  const due = round.start + route.days + (roll % 3);
  return { name: route.name, ship: route.ship, goal: route.goal, prize: route.prize,
    from, to, good, headline, due, discount: 15 + roll % 6, premium: 35 + roll % 11 };
}

export function races(state) {
  return state.flags.exchange.map((r, i) => ({ ...r, ...quote(state.seed, i, r) }));
}

export function marketShift(state, port, good, day = state.day) {
  for (const [i, r] of (state.flags?.exchange ?? []).entries()) {
    if (r.won || day < r.start || ROUTES[i].legs[r.leg % 4][1] !== good) continue;
    const q = quote(state.seed, i, r);
    if (day >= q.due) continue;
    if (port === q.from) return -q.discount;
    if (port === q.to) return q.premium;
  }
  return 0;
}

export function tickExchange(state, log) {
  state.flags.exchange.forEach((r, i) => {
    const q = quote(state.seed, i, r);
    if (state.day < q.due) return;
    if (!r.won) {
      r.losses++;
      log(state, `${q.name} won aboard ${q.ship}. The shortage has ended.`, 'trade');
    }
    Object.assign(r, { start: state.day, leg: r.leg + 1, sold: 0, aboard: 0, won: false });
  });
}

export function recordPurchase(state, good, qty) {
  state.flags.exchange.forEach((r, i) => {
    const q = quote(state.seed, i, r);
    if (!r.won && good === q.good && state.port === q.from) r.aboard += qty;
  });
}

export function capCargo(state, good, remaining) {
  state.flags.exchange.forEach((r, i) => {
    if (r.aboard && quote(state.seed, i, r).good === good) r.aboard = Math.min(r.aboard, remaining);
  });
}

// Call before removing sold crates. Other losses are capped by addCargo.
export function recordSale(state, good, qty) {
  for (const [i, r] of state.flags.exchange.entries()) {
    const q = quote(state.seed, i, r);
    if (r.won || good !== q.good || state.port !== q.to || !r.aboard) continue;
    const count = Math.min(qty, r.aboard, q.goal - r.sold);
    r.aboard -= count;
    r.sold += count;
    if (r.sold < q.goal) return '';
    r.won = true;
    r.wins++;
    state.money += q.prize;
    return ` Beat ${q.name} to port! +${q.prize} cr. Normal prices resume.`;
  }
  return '';
}
