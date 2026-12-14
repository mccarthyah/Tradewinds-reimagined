// The chart: choose a destination and sail.
import { raceBrief } from './exchange.js';
import { PORTS, PORTS_BY_ID } from '../../data/ports.js';
import { chartSvg, compassRose } from '../../art/svg.js';
import { go, hud, navTabs, ticker, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney } from '../../core/util.js';
import { travelCostForShip, beginVoyage, arriveAt, applyHazard, questTick } from '../../core/actions.js';
import { bestTrades } from '../../core/economy.js';
import { save, refresh, toast } from '../app.js';
import { sfx } from '../audio.js';
import { icon } from '../../art/icons.js';

export function renderChart(root, G) {
  const s = G.state;
  if (G.selectedPort === null || G.selectedPort === s.port) G.selectedPort = null;

  const selected = G.selectedPort ? PORTS_BY_ID[G.selectedPort] : null;
  const cost = selected ? travelCostForShip(s, selected.id) : null;
  const port = PORTS_BY_ID[s.port];
  const trades = bestTrades(s, s.port, 2);

  const portrait = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 720px)').matches;
  root.innerHTML = `
  ${hud(s, 'chart')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head" style="margin-bottom:12px">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">The Chart Room</div>
          <h2>${escapeHtml(port.name)}</h2>
          ${raceBrief(s)}
        </div>
        <div class="screen-actions">
          ${navTabs('chart')}
        </div>
      </div>

      <div class="chart-wrap">
        ${chartSvg(PORTS, { discovered: s.discovered || [], current: s.port, selected: selected?.id, portrait })}
        <div class="chart-overlay">
          <details class="chart-card panel">
            <summary>Today's public prices</summary>
            <div class="sub">${trades.length ? `The <b>${escapeHtml(trades[0].good.name)}</b> at ${escapeHtml(trades[0].target.name)} is paying well.` : 'Prices are flat on your chart. A patient captain waits — or sails somewhere new.'}</div>
            ${trades.map((t) => `
              <div class="voyage-line"><span>${escapeHtml(t.good.name)} → ${escapeHtml(t.target.name)}</span><strong>${formatMoney(t.buy)} → ${formatMoney(t.sell)}</strong></div>
            `).join('')}
          </details>
        </div>
        <div class="chart-legend">
          <span><i class="swatch" style="color:#c9a227;background:#c9a227"></i>Crown</span>
          <span><i class="swatch" style="color:#4f8a8b;background:#4f8a8b"></i>Salt Guild</span>
          <span><i class="swatch" style="color:#c65f3f;background:#c65f3f"></i>Free Captains</span>
          <span><i class="swatch" style="color:#8fa39b"></i>Unsurveyed</span>
        </div>
        <div class="compass-deco">${compassRose({ size: 190 })}</div>
        ${selected ? selectedCard(s, selected, cost) : ''}
      </div>
    </div>
  </div>
  ${ticker(s)}`;
  bindChart();
}

function selectedCard(s, p, cost) {
  const known = (s.discovered || []).includes(p.id);
  const here = p.id === s.port;
  const factionColor = { crown: 'gold', guild: 'good', free: 'coral', none: '' }[p.faction];
  return `
  <div class="chart-selected card">
    <div class="row" style="justify-content:space-between">
      <h3>${escapeHtml(known ? p.name : 'Unsurveyed Waters')}</h3>
      <span class="chip ${factionColor}">${escapeHtml(p.faction === 'free' ? 'Free Captains' : p.faction === 'guild' ? 'Salt Guild' : p.faction === 'crown' ? 'Crown' : 'Unaligned')}</span>
    </div>
    <div class="epithet">${escapeHtml(known ? p.epithet : 'No chart names this harbour yet.')}</div>
    <p class="blurb">${escapeHtml(known ? p.blurb : 'Sail there and see. That is how charts are made.')}</p>
    <div class="voyage-line"><span>Passage</span><strong>${here ? 'You are here' : `${cost.days} day${cost.days > 1 ? 's' : ''}`}</strong></div>
    <div class="voyage-line"><span>Victuals & berth</span><strong>${here ? '—' : `−${formatMoney(cost.foodCost)} cr`}</strong></div>
    <div class="voyage-line"><span>Sea</span><strong>${escapeHtml(p.sea)}</strong></div>
    <div class="modal-foot" style="margin-top:14px">
      <button class="btn btn-ghost btn-sm" data-action="chart-close">Back</button>
      <button class="btn btn-primary" data-action="sail" data-port="${p.id}" ${here ? 'disabled' : ''}>
        ${here ? 'At Anchor' : `Make Sail for ${escapeHtml(p.name)}`}
      </button>
    </div>
  </div>`;
}

function bindChart() {
  const svg = document.querySelector('.chart-svg');
  if (!svg) return;
  svg.querySelectorAll('.port-mark').forEach((g) => {
    const parent = g.parentElement;
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    if (G.screen === 'chart') refresh();
  }, { passive: true });
}

defineActions({
  'chart-close': () => {
    G.selectedPort = null;
    refresh();
  },
  'chart-select': (d) => {
    G.selectedPort = d.port;
    refresh();
  },
  sail: (d) => {
    const s = G.state;
    saveSailAndGo(s, d.port);
  },
});

function saveSailAndGo(s, toPortId) {
  const voyage = beginVoyage(s, toPortId);
  sfx.sail();
  save(true);
  // route to voyage overlay / battle / port
  go('voyage', { to: toPortId });
}

// export so modals can use
export { saveSailAndGo };
