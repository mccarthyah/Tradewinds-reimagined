// The harbour screen: who is here, what the hold carries, what to do next.
import { harbourSvg } from '../../art/harbour.js';
import { raceBrief } from './exchange.js';
import { PORTS_BY_ID, OFFICES } from '../../data/ports.js';
import { GOODS_BY_ID } from '../../data/goods.js';
import { go, hud, navTabs, ticker, save, refresh, toast, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney } from '../../core/util.js';
import { cargoUsed, cargoFree, capacityOf, shipDef, netWorth } from '../../core/state.js';
import { sellPrice, isIllegalAt } from '../../core/economy.js';
import { restAtPort, questTick } from '../../core/actions.js';
import { courtOffersFor } from '../../core/quests.js';
import { goodIcon } from '../../art/svg.js';
import { icon } from '../../art/icons.js';
import { sfx } from '../audio.js';

const OFFICE_META = {
  market: { icon: 'scales', sub: 'Buy and sell the twelve commodities', screen: 'market' },
  shipyard: { icon: 'ship', sub: 'Ships, refits and repairs', screen: 'shipyard' },
  bank: { icon: 'chest', sub: 'Deposits, interest and loans', screen: 'bank' },
  syndicate: { icon: 'tankard', sub: 'Crew, rumours and quiet work', screen: 'tavern' },
  palace: { icon: 'crown', sub: 'Errands, pardons and letters', screen: 'palace' },
  guildhall: { icon: 'anchor', sub: 'Guild contracts and reputations', screen: 'palace' },
};

export function renderPort(root, G) {
  const s = G.state;
  const port = PORTS_BY_ID[s.port];
  const here = Object.keys(s.cargo).map((id) => ({
    good: GOODS_BY_ID[id],
    qty: s.cargo[id],
    sell: sellPrice(s, s.port, id),
    illegal: isIllegalAt(port, GOODS_BY_ID[id]),
  }));
  const used = cargoUsed(s);
  const free = cargoFree(s);
  const offers = courtOffersFor(s, s.port);
  const activeQuests = (s.quests || []).filter((q) => !q.done);

  const offices = ['market', 'shipyard', 'bank'];
  if (port.faction === 'crown') offices.push('palace');
  else if (port.faction === 'guild') offices.push('guildhall');
  offices.push('syndicate');

  root.innerHTML = `
  ${hud(s, 'port')}
  <div class="stage">
    <div class="stage-inner harbour-screen">
      <div class="port-hero">
        ${harbourSvg(port, s.day, s.ship.id)}
        <div class="port-hero-top">
          <div>
            <div class="eyebrow" style="margin-bottom:6px">${escapeHtml(port.sea)}</div>
            <h2>${escapeHtml(port.name)}</h2>
            <div class="epithet">${escapeHtml(port.epithet)}</div>
            <div class="chips">
              <span class="chip ${port.faction === 'crown' ? 'gold' : port.faction === 'guild' ? 'good' : 'coral'}">${escapeHtml(port.faction === 'free' ? 'Free Captains' : port.faction === 'guild' ? 'Salt Guild' : 'Crown of Aldemar')}</span>
              <span class="chip dim">${escapeHtml(port.desc)}</span>
              ${s.heat >= 50 ? `<span class="chip bad">${icon('warning')} Crown attention: ${Math.round(s.heat)}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
      <div class="screen-actions harbour-nav">${navTabs('port')}</div>

      <div class="office-grid">
        ${offices.map((id) => {
          const meta = OFFICE_META[id];
          const badge = id === 'palace' || id === 'guildhall' ? (offers.length ? `${offers.length} errand${offers.length > 1 ? 's' : ''}` : '') : '';
          return `<button class="office-card" data-action="goto" data-screen="${meta.screen === 'palace' ? (id === 'guildhall' ? 'palace' : 'palace') : meta.screen}" data-office="${id}">
            <span class="office-icon">${icon(meta.icon)}</span>
            <h4>${escapeHtml(OFFICES[id === 'guildhall' ? 'guildhall' : id].name)}</h4>
            <div class="office-sub">${escapeHtml(meta.sub)}</div>
            ${badge ? `<span class="badge">${badge}</span>` : ''}
          </button>`;
        }).join('')}
      </div>

      <div class="port-columns">
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head">
            <h3>The Hold</h3>
            <span class="chip ${free === 0 ? 'bad' : ''}">${used} / ${capacityOf(s)} crates</span>
          </div>
          <div class="card-body scroll-y">
            <div class="hold-strip">
              <div class="meter"><i style="width:${(used / capacityOf(s)) * 100}%"></i></div>
              <div class="hold-ticks">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round((used / capacityOf(s)) * 10) ? 'on' : ''}"></i>`).join('')}</div>
              <span class="small muted">${free} free</span>
              <button class="btn btn-xs" data-action="goto" data-screen="market">Trade</button>
            </div>
            ${here.length
              ? `<table class="hold-table">
                  <thead><tr><th>Cargo</th><th class="num">Qty</th><th class="num">Value here</th><th></th></tr></thead>
                  <tbody>
                  ${here.map((h) => `
                    <tr class="${h.illegal ? 'illegal' : ''}">
                      <td class="name">${goodIcon(h.good.glyph, { size: 23 })} ${escapeHtml(h.good.name)}${h.illegal ? ' <span class="tag" style="color:var(--coral-hi)">contraband</span>' : ''}</td>
                      <td class="num">${h.qty}</td>
                      <td class="num">${formatMoney(h.sell * h.qty)}</td>
                      <td style="text-align:right"><button class="btn btn-xs" data-action="quick-sell" data-good="${h.good.id}">Sell all</button></td>
                    </tr>`).join('')}
                  </tbody>
                </table>`
              : `<p class="muted small" style="margin:8px 0 0">The hold is empty. A captain with an empty hold is merely a tourist.</p>`}
          </div>
        </div>

        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head">
            <h3>Harbour News</h3>
            <span class="chip dim">${formatMoney(netWorth(s))} fortune</span>
          </div>
          <div class="card-body scroll-y">
            ${raceBrief(s)}
            ${activeQuests.length
              ? `<h4 style="margin-bottom:8px">Active Errands</h4>
                 ${activeQuests.map((q) => `
                   <div style="margin-bottom:12px">
                     <div style="font-family:var(--font-display);font-size:.8rem;letter-spacing:.06em;color:var(--parchment)">${escapeHtml(q.title)}</div>
                     <div class="small muted" style="margin:3px 0 5px">${escapeHtml(q.stages[q.stage]?.text || '')}</div>
                     <div class="meter" style="height:5px"><i style="width:${(q.stage / q.stages.length) * 100}%"></i></div>
                   </div>`).join('')}
                 <div class="rule" style="margin:14px 0">◈</div>`
              : ''}
            ${offers.length
              ? `<h4 style="margin-bottom:8px">Work Offered Here</h4>
                 ${offers.map((o) => `<div class="ledger-row"><span class="k">${escapeHtml(o.title)}</span><span class="v gold">${formatMoney(o.reward)} cr</span></div>`).join('')}
                 <button class="btn btn-sm btn-primary" style="margin-top:12px" data-action="open-office-quests">Visit the ${port.faction === 'crown' ? 'Governor' : 'Guildhall'}</button>
                 <div class="rule" style="margin:14px 0">◈</div>`
              : `<p class="muted small">No official errands today. Officials are resting from being official.</p>
                 <div class="rule" style="margin:14px 0">◈</div>`}
            <div class="row wrap" style="gap:8px">
              <button class="btn btn-sm" data-action="rest">${icon('moon')} Rest ashore</button>
              <button class="btn btn-sm btn-ghost" data-action="goto" data-screen="career">Open the Ledger</button>
            </div>
            <p class="tiny muted" style="margin-top:12px">Resting costs days and victuals, but restores stamina and morale. Stamina is spent on every passage.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
  ${ticker(s)}`;
}

defineActions({
  goto: (d) => {
    G.office = d.office || null;
    go(d.screen, { smuggle: d.smuggle === '1' });
  },
  'open-office-quests': () => {
    go('palace');
  },
  refresh,
  rest: () => {
    const res = restAtPort(G.state);
    if (!res.ok) return toast(res.msg, 'bad');
    toast(`Rested ${res.days} day${res.days > 1 ? 's' : ''}. Stamina restored.`, 'good');
    questTick(G.state);
    save(true);
    refresh();
  },
  'quick-sell': (d) => {
    import('../../core/actions.js').then(({ tradeMax }) => {
      const res = tradeMax(G.state, d.good, 'sell');
      if (!res.ok) return toast(res.msg, 'bad');
      toast(res.msg, res.caught ? 'bad' : 'good');
      questTick(G.state);
      sfx.sell();
      save(true);
      refresh();
    });
  },
});
