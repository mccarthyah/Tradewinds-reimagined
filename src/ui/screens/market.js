// The public market: the heart of the game.
import { raceBrief } from './exchange.js';
import { PORTS_BY_ID, PORTS } from '../../data/ports.js';
import { go, hud, navTabs, ticker, save, refresh, toast, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney, formatDate, shortDate } from '../../core/util.js';
import { cargoUsed, cargoFree, capacityOf, captainStats } from '../../core/state.js';
import { marketRows, fairBand, fairness, sellPrice, isIllegalAt, marketEpoch } from '../../core/economy.js';
import { questTick, tradeBuy, tradeSell, tradeMax } from '../../core/actions.js';
import { goodIcon } from '../../art/svg.js';
import { icon } from '../../art/icons.js';
import { sfx } from '../audio.js';

export function renderMarket(root, G) {
  const s = G.state;
  const port = PORTS_BY_ID[s.port];
  const smuggling = G.params.smuggle === true;
  const rows = marketRows(s, s.port, { smuggle: smuggling });
  const visible = rows.filter((r) => !r.hidden);
  const used = cargoUsed(s);
  const free = cargoFree(s);
  const stats = captainStats(s);

  root.innerHTML = `
  ${hud(s, 'market')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">${escapeHtml(port.name)} · ${escapeHtml(port.sea)}</div>
          <h2>The Public Market</h2>
          ${raceBrief(s, true)}
        </div>
        <div class="screen-actions">
          ${navTabs('market')}
          <button class="btn btn-sm ${smuggling ? 'btn-coral' : 'btn-ghost'}" data-action="toggle-smuggle">
            ${smuggling ? 'Quiet Market: On' : 'Ask for the Quiet Market'}
          </button>
        </div>
      </div>

      <div class="hold-strip panel" style="padding:12px 16px">
        <span class="stat-label">${icon('anchor')} Hold</span>
        <div class="meter"><i style="width:${(used / capacityOf(s)) * 100}%"></i></div>
        <span class="small">${used} of ${capacityOf(s)} crates · ${free} free</span>
        <span class="chip gold">Purse ${formatMoney(s.money)} cr</span>
        ${s.heat > 0 ? `<span class="chip ${s.heat >= 50 ? 'bad' : 'dim'}">Heat ${Math.round(s.heat)}</span>` : ''}
      </div>

      <div class="screen-scroll">
        <div class="market-cards" aria-label="Commodities (compact)">
          ${visible.map((r) => marketCard(s, r)).join('')}
        </div>
        <div class="panel market-scroll" style="overflow:hidden">
          <div class="market-note">
            <span><b>Buys at</b> — what the market charges you.</span>
            <span><b>Sells at</b> — what it pays you.</span>
            <span><b>vs. usual</b> — today’s price against the commodity’s usual price across the Verge.</span>
          </div>
          <table class="market-table wide">
            <thead>
              <tr>
                <th>Commodity</th>
                <th class="num">Buys at</th>
                <th class="num">Sells at</th>
                <th class="num">vs. usual</th>
                <th class="num">In hold</th>
                <th style="text-align:right">Trade</th>
              </tr>
            </thead>
            <tbody>
              ${visible.map((r) => marketRow(s, r)).join('')}
            </tbody>
          </table>
        </div>
        <div class="row wrap" style="justify-content:space-between;margin-top:12px;gap:10px">
          <span class="tiny muted">Local staple: ${escapeHtml(rows.find((r) => r.good.id === port.specialty)?.good.name || '—')} (cheap here). Local demand: ${port.demand.map((d) => escapeHtml(rows.find((r) => r.good.id === d)?.good.name || d)).join(', ')} (dear here).</span>
          <button class="btn btn-xs btn-ghost" data-action="goto" data-screen="chart">Back to Chart</button>
        </div>
      </div>
    </div>
  </div>
  ${ticker(s)}`;
  bindArrows();
}

const VERDICTS = {
  bargain: 'Bargain',
  cheap: 'Cheap',
  fair: 'Fair',
  dear: 'Dear',
  ruinous: 'Ruinous',
};

function marketCard(s, r) {
  const held = s.cargo[r.good.id] || 0;
  const canBuy = r.stock > 0 && s.money >= r.buy && cargoFree(s) > 0;
  const band = fairBand(s, s.port, r.good.id);
  const f = fairness(s, s.port, r.good.id);
  const cls = band === 'bargain' || band === 'cheap' ? 'down' : band === 'dear' || band === 'ruinous' ? 'up' : 'flat';
  const label = VERDICTS[band];
  return `<article class="market-card">
    <header>
      <span class="glyph">${goodIcon(r.good.glyph, { size: 27 })}</span>
      <div class="name">${escapeHtml(r.good.name)}${r.illegal ? ' <span class="tag" style="color:var(--coral-hi)">!</span>' : ''}</div>
      ${held ? `<span class="chip">${held} aboard</span>` : ''}
    </header>
    <div class="prices">
      <span>Buy <b class="price-buy">${formatMoney(r.buy)}</b></span>
      <span>Sell <b class="price-sell">${formatMoney(r.sell)}</b></span>
      <span class="trend ${cls}">${label}</span>
    </div>
    <div class="actions">
      <button class="btn btn-xs" data-action="buy" data-good="${r.good.id}" ${canBuy ? '' : 'disabled'}>Buy</button>
      <button class="btn btn-xs" data-action="buy-max" data-good="${r.good.id}" ${canBuy ? '' : 'disabled'}>Max</button>
      <button class="btn btn-xs btn-ghost" data-action="sell" data-good="${r.good.id}" ${held ? '' : 'disabled'}>Sell</button>
      <button class="btn btn-xs btn-ghost" data-action="sell-max" data-good="${r.good.id}" ${held ? '' : 'disabled'}>All</button>
    </div>
  </article>`;
}

function marketRow(s, r) {
  const held = s.cargo[r.good.id] || 0;
  const canBuy = r.stock > 0 && s.money >= r.buy && cargoFree(s) > 0;
  const band = fairBand(s, s.port, r.good.id);
  const f = fairness(s, s.port, r.good.id);
  const cls = band === 'bargain' || band === 'cheap' ? 'down' : band === 'dear' || band === 'ruinous' ? 'up' : 'flat';
  const arrow = band === 'bargain' ? '▼▼' : band === 'cheap' ? '▼' : band === 'fair' ? '—' : band === 'dear' ? '▲' : '▲▲';
  const pctOff = Math.round(Math.abs(1 - f) * 100);
  const tip = f < 1 ? `${pctOff}% below the usual price — a buyer’s market` : `${pctOff}% above the usual price — a seller’s market`;
  const verdict = `<span class="trend ${cls}" data-tip="${tip}">${arrow} ${VERDICTS[band]}</span>`;
  // Where else does this cargo fetch more? Show best price aboard.
  let bestNote = '';
  if (held) {
    const best = bestSellFor(s, r.good.id);
    if (best && best.price > r.sell * 1.06) {
      bestNote = `<div class="good-tag" style="color:var(--sage)">worth about ${formatMoney(best.price)} at ${escapeHtml(best.port)}</div>`;
    }
  }
  return `
  <tr class="${held ? 'in-hold' : ''}">
    <td>
      <div class="good-cell">
        <span class="glyph">${goodIcon(r.good.glyph, { size: 30 })}</span>
        <div>
          <div class="good-name">${escapeHtml(r.good.name)} ${r.illegal ? `<span class="tag" style="color:var(--coral-hi)">Contraband</span>` : `<span class="good-tag">${escapeHtml(r.good.tag)}</span>`}</div>
          <div class="good-tag">${escapeHtml(r.good.desc)}</div>
          ${bestNote}
        </div>
      </div>
    </td>
    <td class="num price-buy">${formatMoney(r.buy)}</td>
    <td class="num price-sell">${formatMoney(r.sell)}</td>
    <td class="num">${verdict}</td>
    <td class="num" style="color:${held ? 'var(--parchment)' : 'var(--muted)'}">${held || '—'}</td>
    <td>
      <div class="actions">
        <button class="btn btn-xs" data-action="buy" data-good="${r.good.id}" ${canBuy ? '' : 'disabled'} data-tip="Buy 1 at ${r.buy}">Buy</button>
        <button class="btn btn-xs" data-action="buy-max" data-good="${r.good.id}" ${canBuy ? '' : 'disabled'}>Max</button>
        <button class="btn btn-xs ${r.illegal ? 'btn-coral' : 'btn-ghost'}" data-action="sell" data-good="${r.good.id}" ${held ? '' : 'disabled'}>Sell</button>
        <button class="btn btn-xs btn-ghost" data-action="sell-max" data-good="${r.good.id}" ${held ? '' : 'disabled'}>All</button>
      </div>
    </td>
  </tr>`;
}

function bestSellFor(s, goodId) {
  let best = null;
  for (const p of Object.values(PORTS)) {
    if (p.id === s.port) continue;
    if (!(s.discovered || []).includes(p.id)) continue;
    const price = sellPrice(s, p.id, goodId);
    if (!best || price > best.price) {
      const port = p;
      best = { port: port.name, price };
    }
  }
  return best;
}

function bindArrows() {
  // Number key shortcuts: hold shift + click? Keep it simple: arrow-free.
}

function doTrade(d, mode) {
  const s = G.state;
  let res;
  if (mode === 'buy') res = tradeBuy(s, d.good, Number(d.qty) || 1);
  else if (mode === 'buymax') {
    const rows = marketRows(s, s.port, { smuggle: true });
    const row = rows.find((r) => r.good.id === d.good);
    const qty = Math.min(cargoFree(s), Math.floor(s.money / row.buy), Math.max(1, Math.floor(row.stock * 0.6)));
    res = tradeBuy(s, d.good, qty);
  } else if (mode === 'sell') res = tradeSell(s, d.good, 1);
  else res = tradeMax(s, d.good, 'sell');
  if (!res.ok) {
    toast(res.msg, 'bad');
    return;
  }
  toast(res.msg, res.caught ? 'bad' : 'good');
  if (mode.startsWith('sell')) sfx.sell();
  else sfx.coin();
  questTick(s);
  save(true);
  refresh();
}

defineActions({
  buy: (d) => doTrade(d, 'buy'),
  'buy-max': (d) => doTrade(d, 'buymax'),
  sell: (d) => doTrade(d, 'sell'),
  'sell-max': (d) => doTrade(d, 'sellmax'),
  'toggle-smuggle': () => {
    G.params.smuggle = !G.params.smuggle;
    refresh();
  },
});
