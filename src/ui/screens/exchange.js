import { travelCostForShip } from '../../core/actions.js';
import { races } from '../../core/exchange.js';
import { PORTS_BY_ID } from '../../data/ports.js';
import { GOODS_BY_ID } from '../../data/goods.js';
import { defineActions } from '../registry.js';
import { modal, go, G } from '../app.js';

const portName = id => PORTS_BY_ID[id].name;
const cargo = q => GOODS_BY_ID[q.good].name;

// Estimate the remaining passage, including a trip to collect missing cargo.
export function arrivalDay(s, q) {
  const start = q.aboard + q.sold < q.goal ? q.from : s.port;
  const days = (from, to) => from === to ? 0 : travelCostForShip(s, to, from).days;
  return s.day + days(s.port, start) + days(start, q.to);
}

function estimate(s, q) {
  const eta = arrivalDay(s, q);
  return eta < q.due ? `Expected arrival on day ${eta}` : `Too late at current speed · arrival on day ${eta}`;
}

export function raceBrief(s, market = false) {
  const open = races(s).filter(q => !q.won);
  const timely = open.filter(r => arrivalDay(s, r) < r.due);
  const local = timely.find(q => [q.from, q.to].includes(s.port));
  const q = local || timely.find(r => r.aboard || r.sold) || timely[0];
  let text = open.length ? '<span>No delivery in reach at current speed.</span>' : '<span>All races won. Awaiting new departures.</span>';
  if (q) {
    const need = q.goal - q.sold - q.aboard;
    const buying = need > 0 && q.from === s.port;
    const action = need > 0 ? `Buy ${need} ${cargo(q)} at ${portName(q.from)}`
      : `Sell ${q.goal - q.sold} ${cargo(q)} at ${portName(q.to)}`;
    text = `<span>${action} · before day ${q.due} · +${q.prize} cr</span>`;
    if (market && buying) text += `<button class="btn btn-xs" data-action="buy" data-good="${q.good}" data-qty="${need}">Buy ×${need}</button>`;
  }
  return `<div class="race-brief small"><button class="btn btn-xs" data-action="races">Merchant races</button>${text}</div>`;
}

export function raceBoard(s) {
  const link = id => `<button class="btn btn-sm" data-action="race-port" data-port="${id}">${id === s.port ? 'Market' : 'Chart'} · ${portName(id)}</button>`;
  return `<p>Buy at the named port, then sell at the destination before your rival arrives. Partial deliveries count. Prices return to normal when either ship wins.</p>
    ${races(s).map(q => `<section class="race-entry">
      <h3>${q.name} · ${q.ship}</h3>
      <p class="small muted">Your record · ${q.wins} won · ${q.losses} missed</p>
      ${q.won ? `<p>You won ${q.prize} cr. Next departure on day ${q.due}.</p>` : `
        <p>${q.headline} in ${portName(q.to)}.</p>
        <b>${q.goal} × ${cargo(q)} · sell before day ${q.due} · bonus ${q.prize} cr</b>
        <p class="small">${q.aboard} aboard · ${q.sold}/${q.goal} delivered · ${estimate(s, q)}</p>
        <div class="race-brief">Buy −${q.discount}% ${link(q.from)} <span>→</span> Sell +${q.premium}% ${link(q.to)}</div>`}
    </section>`).join('')}
    <button class="btn" data-close-modal>Close</button>`;
}

defineActions({
  races: () => modal({ title: 'Merchant races', kicker: `Day ${G.state.day}`, body: raceBoard(G.state), wide: true }),
  'race-port': ({ port }) => {
    if (port === G.state.port) return go('market');
    G.selectedPort = port;
    go('chart');
  },
});
