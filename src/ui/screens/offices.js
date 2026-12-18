// Shipyard, Bank, Tavern, Palace/Guildhall, and the Ledger (career summary).
import { PORTS_BY_ID } from '../../data/ports.js';
import { SHIPS, SHIPS_BY_ID, NAVAL_UPGRADES, CONSORTS, CONSORTS_BY_ID, MAX_CONSORTS } from '../../data/ships.js';
import { CREW_ROLES, RELICS, RUMOUR_PRICE } from '../../data/crew.js';
import { OFFICES } from '../../data/ports.js';
import { go, hud, navTabs, ticker, save, refresh, toast, modal, closeModal, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney, formatDate, clamp, pct } from '../../core/util.js';
import { cargoUsed, cargoFree, capacityOf, netWorth, rankOf, shipDef, captainStats, factionLabel, upkeepPerDay, fleetShips, convoyDrag, fleetConsortDefs } from '../../core/state.js';
import {
  buyShip, buyUpgrade, hireCrew, repairShip, bankDeposit, bankWithdraw, takeLoan, repayLoan,
  commissionConsort, dismissConsort, repairConsort,
  buyRumour, hireOfficer, offerRelic, buyRelic, buyLetterOfPassage, requestPardon, acceptCourtOffer,
  determineEnding, questTick, payContract,
} from '../../core/actions.js';
import { courtOffersFor } from '../../core/quests.js';
import { shipSilhouette, pennant } from '../../art/svg.js';
import { icon } from '../../art/icons.js';
import { FACTIONS } from '../../data/ports.js';
import { CAPTAINS_BY_ID } from '../../data/captains.js';
import { GOODS_BY_ID } from '../../data/goods.js';
import { sfx } from '../audio.js';

// Each office has a painting; show it as a banner above the working area, the
// way the harbour screen shows the port hero. The .office-art styles have been
// sitting in screens.css since the beginning waiting for this.
function officeHeader(s, title, blurb, active, art) {
  // The screen-head above already carries the title and blurb, so the banner
  // is pure painting -- no caption, nothing to read twice.
  const artBlock = art ? `
      <div class="office-art" style="background-image:url('/art/${escapeHtml(art)}')"></div>` : '';
  return `
  ${hud(s, active)}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">${escapeHtml(PORTS_BY_ID[s.port].name)}</div>
          <h2>${escapeHtml(title)}</h2>
          <div class="sub">${escapeHtml(blurb)}</div>
        </div>
        <div class="screen-actions">${navTabs(active)}
          <button class="btn btn-sm btn-ghost" data-action="goto" data-screen="port">Back to Harbour</button>
        </div>
      </div>
      ${artBlock}`;
}
function officeFooter(s) {
  return `</div></div>${ticker(s)}`;
}

/* ============================ SHIPYARD ============================ */
export function renderShipyard(root, G) {
  const s = G.state;
  const current = shipDef(s);
  const hullPct = s.ship.hull / s.ship.maxHull;
  root.innerHTML = `
  ${officeHeader(s, 'The Shipyard', OFFICES.shipyard.blurb, 'shipyard', OFFICES.shipyard.art)}
    <div class="screen-scroll">
      <div class="office-layout">
        <div style="display:flex;flex-direction:column;gap:14px;min-height:0">
          <div class="panel panel-pad">
            <div class="between" style="margin-bottom:8px">
              <div>
                <h3 style="margin-bottom:4px">Your Command</h3>
                <div style="font-family:var(--font-display);font-size:1.3rem;color:var(--parchment)">${escapeHtml(s.ship.name)}</div>
                <div class="small muted">${escapeHtml(current.name)} · ${escapeHtml(current.klass)}</div>
              </div>
              ${pennant(current.flags?.crown ? FACTIONS.crown.color : '#4f8a8b', { width: 56 })}
            </div>
            <div style="display:flex;justify-content:center;margin:8px 0 14px">
              ${shipSilhouette(current.id, { width: 260 })}
            </div>
            <div class="ship-stats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:.86rem">
              <div><span class="muted">Hull</span><br><b>${Math.round(s.ship.hull)} / ${s.ship.maxHull}</b></div>
              <div><span class="muted">Guns</span><br><b>${s.ship.guns}</b></div>
              <div><span class="muted">Crew</span><br><b>${s.ship.crew} / ${s.ship.maxCrew}</b></div>
              <div><span class="muted">Hold</span><br><b>${s.capacity}${fleetShips(s).length ? ` (+${capacityOf(s) - s.capacity})` : ''} crates</b></div>
              <div><span class="muted">Speed</span><br><b>${current.speed} kn</b></div>
              <div><span class="muted">Upkeep</span><br><b>${upkeepPerDay(s)} cr/day</b></div>
            </div>
            <div class="meter hull" style="margin-top:12px"><i style="width:${hullPct * 100}%"></i></div>
            <div class="row wrap" style="margin-top:14px;gap:8px">
              <button class="btn btn-sm" data-action="repair" data-mode="full" ${hullPct >= 1 ? 'disabled' : ''}>Repair Hull (${formatMoney((s.ship.maxHull - s.ship.hull) * 4)} cr)</button>
              <button class="btn btn-sm btn-ghost" data-action="hire" data-n="5">Hire 5 Hands (90 cr)</button>
              <button class="btn btn-sm btn-ghost" data-action="rename-ship">Rename Ship</button>
            </div>
          </div>
          <div class="panel panel-pad">
            <h3 style="margin-bottom:12px">Refits & Fittings</h3>
            <div class="officer-grid">
              ${NAVAL_UPGRADES.map((u) => {
                const owned = s.ship.upgrades.includes(u.id);
                return `<div class="officer-card ${owned ? 'hired' : ''}">
                  <h4>${escapeHtml(u.name)}</h4>
                  <div class="desc">${escapeHtml(u.desc)}</div>
                  <div class="between"><span class="price">${owned ? 'Fitted' : `${formatMoney(u.price)} cr`}</span>
                  ${owned ? `<span class="chip good">✓</span>` : `<button class="btn btn-xs" data-action="buy-upgrade" data-id="${u.id}" ${s.money < u.price ? 'disabled' : ''}>Fit</button>`}
                  </div></div>`;
              }).join('')}
            </div>
          </div>
          ${consortsPanel(s)}
        </div>
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head"><h3>Hulls for Sale</h3><span class="chip gold">${formatMoney(s.money)} cr</span></div>
          <div class="card-body scroll-y">
            <div class="ship-cards">
              ${SHIPS.map((sh) => {
                const owned = s.ship.id === sh.id;
                const can = s.money + tradeInValue(s) >= sh.price;
                return `<div class="ship-card card ${owned ? 'owned' : ''}">
                  <div style="display:flex;justify-content:center">${shipSilhouette(sh.id, { width: 170 })}</div>
                  <h4>${escapeHtml(sh.name)}</h4>
                  <div class="klass">${escapeHtml(sh.klass)} · ${sh.speed} kn</div>
                  <p class="blurb">${escapeHtml(sh.blurb)}</p>
                  <div class="ship-stats">
                    <span>Hull <b>${sh.hull}</b></span><span>Guns <b>${sh.guns}</b></span>
                    <span>Crew <b>${sh.crew}</b></span><span>Hold <b>${sh.hold}</b></span>
                  </div>
                  <div class="price-row">
                    <span class="price">${formatMoney(sh.price)} cr</span>
                    ${owned
                      ? `<span class="chip gold">Your command</span>`
                      : `<button class="btn btn-xs" data-action="buy-ship" data-id="${sh.id}" ${can ? '' : 'disabled'}>Commission</button>`}
                  </div>
                  ${!owned ? `<div class="tiny muted">Trade-in for your current hull: ${formatMoney(tradeInValue(s))} cr</div>` : ''}
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  ${officeFooter(s)}`;

  defineActions({
    repair: (d) => {
      const res = repairShip(G.state, d.mode);
      toast(res.ok ? res.msg : res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    hire: (d) => {
      const res = hireCrew(G.state, Number(d.n));
      toast(res.ok ? res.msg : res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    'buy-ship': (d) => {
      confirmModal('Commission a Ship', `Take command of the ${SHIPS_BY_ID[d.id].name}? Your current hull will be traded in.`, () => {
        const res = buyShip(G.state, d.id);
        toast(res.ok ? res.msg : res.msg, res.ok ? 'good' : 'bad');
        if (res.ok) { sfx.coin(); save(true); }
        refresh();
      });
    },
    'buy-upgrade': (d) => {
      const res = buyUpgrade(G.state, d.id);
      toast(res.ok ? res.msg : res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { sfx.coin(); save(true); refresh(); }
    },
    'buy-consort': (d) => {
      const res = commissionConsort(G.state, d.id);
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { sfx.coin(); save(true); }
      refresh();
    },
    'dismiss-consort': (d) => {
      const i = Number(d.i);
      confirmModal('Sell On the Consort', 'Sell this consort on at the yard? You lose her hold and her guns.', () => {
        const res = dismissConsort(G.state, i);
        toast(res.msg, res.ok ? 'good' : 'bad');
        if (res.ok) { save(true); }
        refresh();
      });
    },
    'repair-consort': (d) => {
      const res = repairConsort(G.state, Number(d.i));
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    'rename-ship': () => {
      const name = prompt('What will she be called?', G.state.ship.name);
      if (name && name.trim()) {
        G.state.ship.name = name.trim().slice(0, 32);
        save(true);
        refresh();
      }
    },
  });
}

function consortsPanel(s) {
  const fleet = fleetShips(s);
  const drag = Math.round(convoyDrag(s) * 100);
  const upkeep = fleetConsortDefs(s).reduce((n, c) => n + c.upkeep, 0);
  const rows = fleet.length
    ? fleet.map((f, i) => {
        const def = CONSORTS_BY_ID[f.id];
        const pct = Math.max(0, Math.min(1, f.hull / f.maxHull));
        const missing = f.maxHull - f.hull;
        const repairCost = Math.round(missing * 3);
        return `<div class="consort-card">
          <div class="consort-top">
            ${shipSilhouette(def.id, { width: 80 })}
            <div>
              <div class="consort-name">${escapeHtml(f.name || def.name)}</div>
              <div class="tiny muted">${escapeHtml(def.klass)} · ${def.guns} guns · +${def.hold} hold · ${def.upkeep} cr/day</div>
            </div>
            <span class="chip ${pct < 0.5 ? 'bad' : pct < 1 ? 'dim' : 'good'}">${Math.round(f.hull)} / ${f.maxHull}</span>
          </div>
          <div class="meter hull" style="margin:8px 0"><i style="width:${pct * 100}%"></i></div>
          <div class="row wrap" style="gap:6px">
            <button class="btn btn-xs" data-action="repair-consort" data-i="${i}" ${missing <= 0 ? 'disabled' : ''}>Refit (${formatMoney(repairCost)} cr)</button>
            <button class="btn btn-xs btn-ghost" data-action="dismiss-consort" data-i="${i}">Sell On</button>
          </div>
        </div>`;
      }).join('')
    : `<p class="prose small" style="margin-bottom:10px">No consorts in company. A second hull adds hold and guns — and drag, and a wage bill.</p>`;

  return `<div class="panel panel-pad">
    <div class="between" style="margin-bottom:10px">
      <h3>Consorts in Company</h3>
      <span class="chip dim">${fleet.length} / ${MAX_CONSORTS}</span>
    </div>
    ${fleet.length ? `<div class="tiny muted" style="margin-bottom:10px">Convoy drag −${drag}% speed · upkeep ${upkeep} cr/day</div>` : ''}
    ${rows}
    ${fleet.length < MAX_CONSORTS ? `
    <div class="consort-shop">
      ${CONSORTS.map((c) => `
        <div class="consort-option">
          ${shipSilhouette(c.id, { width: 82 })}
          <div>
            <div class="consort-name">${escapeHtml(c.name)}</div>
            <div class="tiny muted">${c.guns} guns · +${c.hold} hold · ${c.upkeep} cr/day · −${Math.round(c.drag * 100)}% speed</div>
          </div>
          <button class="btn btn-xs" data-action="buy-consort" data-id="${c.id}" ${s.money < c.price ? 'disabled' : ''}>${formatMoney(c.price)}</button>
        </div>`).join('')}
    </div>` : `<div class="tiny muted" style="margin-top:8px">Your convoy is at full strength.</div>`}
  </div>`;
}

function tradeInValue(s) {
  const cur = shipDef(s);
  return Math.round(cur.price * 0.35 * (s.ship.hull / s.ship.maxHull));
}

/* ============================ BANK ============================ */
export function renderBank(root, G) {
  const s = G.state;
  const bank = s.bank || 0;
  root.innerHTML = `
  ${officeHeader(s, 'The Counting House', OFFICES.bank.blurb, 'port', OFFICES.bank.art)}
    <div class="screen-scroll">
      <div class="office-layout">
        <div class="panel panel-pad">
          <div class="bank-figures">
            <div class="figure"><div class="k">Purse</div><div class="v">${formatMoney(s.money)}</div><div class="sub">crowns in hand</div></div>
            <div class="figure"><div class="k">On Deposit</div><div class="v">${formatMoney(bank)}</div><div class="sub">earning ${(s.officers.includes('purser') ? 1.05 : 0.9)}% weekly</div></div>
            <div class="figure"><div class="k">Guild Debt</div><div class="v" style="color:${s.debt ? 'var(--coral-hi)' : 'var(--parchment)'}">${formatMoney(s.debt)}</div><div class="sub">interest accrues daily</div></div>
          </div>
          <div class="screen-head" style="margin-bottom:10px"><div class="titles"><h3>Deposit</h3><div class="sub">Coin in the counting house is safe from pirates, customs and your own generosity.</div></div></div>
          <div class="amount-row">
            <label for="amt">Amount</label>
            <input id="amt" type="number" min="0" step="100" value="${Math.min(1000, Math.floor(s.money))}">
            <button class="btn btn-sm" data-action="deposit">Deposit</button>
            <button class="btn btn-sm btn-ghost" data-action="deposit-all">Deposit All</button>
          </div>
          <div class="rule" style="margin:18px 0">◈</div>
          <div class="screen-head" style="margin-bottom:10px"><div class="titles"><h3>Withdraw</h3><div class="sub">The clerks will not ask what it is for. They will, however, remember.</div></div></div>
          <div class="amount-row">
            <label for="amt2">Amount</label>
            <input id="amt2" type="number" min="0" step="100" value="${Math.min(1000, Math.floor(bank))}">
            <button class="btn btn-sm" data-action="withdraw">Withdraw</button>
            <button class="btn btn-sm btn-ghost" data-action="withdraw-all">Withdraw All</button>
          </div>
        </div>
        <div class="panel panel-pad">
          <h3 style="margin-bottom:10px">The Guild’s Loan</h3>
          <p class="prose small">The Salt Guild will advance you up to <b>${formatMoney(4000 + Math.max(0, s.rep.guild) * 60)} crowns</b> against your reputation. Their interest is a rumour, and their collectors are not.</p>
          <div class="amount-row">
            <label for="amt3">Borrow</label>
            <input id="amt3" type="number" min="0" step="500" value="1000">
            <button class="btn btn-sm btn-coral" data-action="borrow">Borrow</button>
          </div>
          <div class="amount-row">
            <label for="amt4">Repay</label>
            <input id="amt4" type="number" min="0" step="500" value="${Math.min(1000, Math.floor(s.debt))}">
            <button class="btn btn-sm" data-action="repay">Repay</button>
            <button class="btn btn-sm btn-ghost" data-action="repay-all" ${s.debt <= 0 ? 'disabled' : ''}>Repay All</button>
          </div>
          <div class="rule" style="margin:18px 0">◈</div>
          <h3 style="margin-bottom:8px">Word from the Guild</h3>
          <div class="rep-row">
            <div class="meta">
              <div class="name">Your standing with the Salt Guild</div>
              <div class="rep-meter"><div class="mid"></div><div class="fill" style="${repFillStyle(s.rep.guild)}"></div></div>
            </div>
            <span class="chip ${s.rep.guild >= 0 ? 'good' : 'bad'}">${factionLabel(s.rep.guild)}</span>
          </div>
          <p class="tiny muted">Better standing means better loan limits, better prices, and men who return your letters.</p>
        </div>
      </div>
    </div>
  ${officeFooter(s)}`;

  defineActions({
    deposit: () => doBank('dep'),
    'deposit-all': () => doBank('depall'),
    withdraw: () => doBank('wd'),
    'withdraw-all': () => doBank('wdall'),
    borrow: () => doBank('borrow'),
    repay: () => doBank('repay'),
    'repay-all': () => doBank('repayall'),
  });
}

function repFillStyle(rep) {
  const p = clamp((rep + 100) / 200, 0, 1);
  const color = rep >= 0 ? '#7fae87' : '#d0705c';
  return `left:${Math.min(50, p * 100)}%;width:${Math.abs(p * 100 - 50)}%;background:${color}`;
}

function amount(id) {
  const el = document.getElementById(id);
  return Math.max(0, Math.floor(Number(el?.value || 0)));
}

function doBank(kind) {
  const s = G.state;
  let res;
  switch (kind) {
    case 'dep': res = bankDeposit(s, amount('amt')); break;
    case 'depall': res = bankDeposit(s, s.money); break;
    case 'wd': res = bankWithdraw(s, amount('amt2')); break;
    case 'wdall': res = bankWithdraw(s, s.bank || 0); break;
    case 'borrow': res = takeLoan(s, amount('amt3')); break;
    case 'repay': res = repayLoan(s, amount('amt4')); break;
    case 'repayall': res = repayLoan(s, s.debt); break;
    default: return;
  }
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok) { sfx.coin(); save(true); refresh(); }
}

/* ============================ TAVERN ============================ */
export function renderTavern(root, G) {
  const s = G.state;
  const port = PORTS_BY_ID[s.port];
  const rumours = (s.rumours || []).filter((r) => r.until >= s.day);
  const relic = offerRelic(s, s.port);
  root.innerHTML = `
  ${officeHeader(s, 'The Tavern Syndicate', OFFICES.syndicate.blurb, 'tavern', OFFICES.syndicate.art)}
    <div class="screen-scroll">
      <div class="office-layout">
        <div style="display:flex;flex-direction:column;gap:14px;min-height:0">
          <div class="panel panel-pad">
            <div class="between" style="margin-bottom:10px">
              <h3>Ship’s Officers</h3>
              <span class="chip dim">${s.officers.length} of ${CREW_ROLES.length} signed</span>
            </div>
            <div class="officer-grid">
              ${CREW_ROLES.map((c) => {
                const hired = s.officers.includes(c.id);
                return `<div class="officer-card card ${hired ? 'hired' : ''}">
                  <h4>${escapeHtml(c.name)}</h4>
                  <div class="desc">${escapeHtml(c.desc)}</div>
                  <div class="between">
                    <span class="price">${hired ? 'Aboard' : `${formatMoney(c.price)} cr`}</span>
                    ${hired ? `<span class="chip good">✓ signed</span>` : `<button class="btn btn-xs" data-action="hire-officer" data-id="${c.id}" ${s.money < c.price ? 'disabled' : ''}>Sign on</button>`}
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>
          ${relic ? `<div class="panel panel-pad">
            <div class="between"><h3>A Curiosity for Sale</h3><span class="chip coral">One of a kind</span></div>
            <div style="font-family:var(--font-display);font-size:1.15rem;margin:10px 0 4px;color:var(--gold)">${escapeHtml(relic.name)}</div>
            <p class="prose small" style="margin-bottom:10px">${escapeHtml(relic.desc)}</p>
            <div class="between">
              <span class="small muted">${escapeHtml(relic.blurb)}</span>
              <button class="btn btn-sm btn-primary" data-action="buy-relic" data-id="${relic.id}" ${s.money < relic.price ? 'disabled' : ''}>${formatMoney(relic.price)} cr</button>
            </div>
          </div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;min-height:0">
          <div class="panel panel-pad">
            <div class="between" style="margin-bottom:8px">
              <h3>Rumours for Sale</h3>
              <button class="btn btn-xs" data-action="buy-rumour" ${s.money < RUMOUR_PRICE ? 'disabled' : ''}>Buy a rumour · ${formatMoney(RUMOUR_PRICE)}</button>
            </div>
            ${rumours.length
              ? `<div class="rumour-list">${rumours.map((r) => `
                   <div class="rumour-item">
                     ${escapeHtml(r.good ? `${GOODS_BY_ID[r.good].name} at ${PORTS_BY_ID[r.port].name} will be ${r.delta > 0 ? 'dearer' : 'cheaper'}` : 'A scrap of harbour gossip')}
                     <span class="until">Good until ${formatDate(r.until)}</span>
                   </div>`).join('')}</div>`
              : `<p class="muted small" style="margin:0">Nothing but the usual lies. Buy one, or listen at the bar for free — the bar’s version is usually better.</p>`}
          </div>
          <div class="panel panel-pad">
            <h3 style="margin-bottom:8px">The Quiet Booth</h3>
            <p class="prose small">A figure in a good coat asks whether you would like to be introduced to the <b>quiet market</b> — where contraband trades openly, and where the Crown’s inspectors are, by arrangement, extremely nearsighted.</p>
            <div class="row wrap" style="gap:8px">
              <button class="btn btn-sm btn-coral" data-action="goto" data-screen="market" data-smuggle="1">Enter the Quiet Market</button>
              <button class="btn btn-sm btn-ghost" data-action="reduce-heat" ${s.heat <= 0 ? 'disabled' : ''}>Pay to Cool the Crown’s Interest · ${formatMoney(Math.max(200, Math.round(s.heat * 22)))}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  ${officeFooter(s)}`;

  defineActions({
    'hire-officer': (d) => {
      const res = hireOfficer(G.state, d.id);
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    'buy-rumour': () => {
      const res = buyRumour(G.state, G.state.port);
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    'buy-relic': (d) => {
      const res = buyRelic(G.state, d.id);
      toast(res.msg, res.ok ? 'gold' : 'bad');
      if (res.ok) { sfx.victory(); save(true); refresh(); }
    },
    'reduce-heat': () => {
      const s = G.state;
      const cost = Math.max(200, Math.round(s.heat * 22));
      if (s.money < cost) return toast('Not enough crowns.', 'bad');
      s.money -= cost;
      s.heat = Math.max(0, s.heat - 35);
      toast('Certain officials have been reminded of their childhoods.', 'good');
      save(true);
      refresh();
    },
  });
}

/* ============================ PALACE / GUILDHALL ============================ */
export function renderPalace(root, G) {
  const s = G.state;
  const port = PORTS_BY_ID[s.port];
  const isCrown = port.faction === 'crown';
  const offers = courtOffersFor(s, s.port);
  const quests = (s.quests || []).filter((q) => !q.done);
  root.innerHTML = `
  ${officeHeader(s, isCrown ? 'The Governor’s Office' : 'The Guildhall', isCrown ? OFFICES.palace.blurb : OFFICES.guildhall.blurb, 'palace', isCrown ? OFFICES.palace.art : OFFICES.guildhall.art)}
    <div class="screen-scroll">
      <div class="office-layout">
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head"><h3>Errands of State & Commerce</h3><span class="chip gold">${escapeHtml(isCrown ? 'By appointment' : 'By invitation')}</span></div>
          <div class="card-body scroll-y">
            ${offers.length
              ? `<div class="letter-list">${offers.map((o) => `
                  <div class="letter-card">
                    <div class="between">
                      <h4>${escapeHtml(o.title)}</h4>
                      <span class="chip gold">${formatMoney(o.reward)} cr</span>
                    </div>
                    <p>${escapeHtml(describeOffer(s, o))}</p>
                    <button class="btn btn-sm btn-primary" data-action="accept-offer" data-id="${o.id}">Accept the Errand</button>
                  </div>`).join('')}</div>`
              : `<p class="prose">There is no more work offered here today. Clerks are shuffling papers, which is what clerks do when they are avoiding work.</p>`}
            <div class="rule" style="margin:18px 0">◈</div>
            <h4 style="margin-bottom:10px">${isCrown ? 'Letters & Pardons' : 'Guild Privileges'}</h4>
            <div class="row wrap" style="gap:8px">
              <button class="btn btn-sm" data-action="buy-letter" ${s.money < 2400 ? 'disabled' : ''}>Letter of Passage · ${formatMoney(2400)}</button>
              <button class="btn btn-sm btn-coral" data-action="pardon" ${s.money < 3200 ? 'disabled' : ''}>Buy a Pardon · ${formatMoney(3200 + Math.max(0, -s.rep.crown) * 60)}</button>
            </div>
            <p class="tiny muted" style="margin-top:10px">A letter of passage lowers Crown heat and calms customs. A pardon wipes the slate entirely — for a price.</p>
          </div>
        </div>
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head"><h3>Your Errands</h3><span class="chip dim">${quests.length} in progress</span></div>
          <div class="card-body scroll-y">
            ${quests.length
              ? quests.map((q) => `
                  <div class="quest-card card" style="margin-bottom:12px">
                    <div style="font-family:var(--font-display);font-size:.96rem;letter-spacing:.03em">${escapeHtml(q.title)}</div>
                    <p class="small muted" style="margin:6px 0 0">${escapeHtml(q.desc || '')}</p>
                    ${q.stages[q.stage]?.kind === 'payment' && s.port === 'crescent'
                       ? `<button class="btn btn-primary" data-action="pay-contract" ${s.money < 15000 ? 'disabled' : ''}>Free Iora · Pay 15,000 cr</button>` : ''}
                     <ul class="stages">
                      ${q.stages.map((st, i) => `
                        <li class="${i < q.stage ? 'done' : i === q.stage ? 'current' : ''}">
                          <span class="dot">${i < q.stage ? '✓' : ''}</span>
                          <span>${escapeHtml(st.text)}</span>
                        </li>`).join('')}
                    </ul>
                  </div>`).join('')
              : `<p class="muted small">No errands in hand. The palace and the guildhall both keep short lists, and both pay for discretion.</p>`}
          </div>
        </div>
      </div>
    </div>
  ${officeFooter(s)}`;

  defineActions({
    'pay-contract': () => confirmModal('Free Iora?', 'Pay the Guild 15,000 crowns to release her contract?', () => {
      const result = payContract(G.state);
      toast(result.msg, result.ok ? 'gold' : 'bad');
      if (result.ok) { save(true); refresh(); }
    }),
    'accept-offer': (d) => {
      const result = acceptCourtOffer(G.state, d);
      if (!result.ok) return toast(result.msg, 'bad');
      toast(`Accepted: ${result.quest.title}`, 'gold');
      questTick(G.state);
      save(true);
      refresh();
    },
    'buy-letter': () => {
      const res = buyLetterOfPassage(G.state);
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (res.ok) { save(true); refresh(); }
    },
    pardon: () => {
      const res = requestPardon(G.state);
      toast(res.msg, res.ok ? 'gold' : 'bad');
      if (res.ok) { sfx.coin(); save(true); refresh(); }
    },
  });
}

function describeOffer(s, o) {
  switch (o.type) {
    case 'dispatch':
      return `Carry a sealed letter to ${PORTS_BY_ID[o.target].name}. Do not open it. Do not lose it. Do not, under any circumstances, read it aloud in a tavern.`;
    case 'delivery':
      return `Bring ${o.qty} crates of ${GOODS_BY_ID[o.good].name} to ${PORTS_BY_ID[o.target].name}. The Guild pays on delivery, not on excuses.`;
    case 'hunt':
      return 'Win one sea battle anywhere in the Verge. The Crown pays a bounty for any freebooter’s colours brought low.';
    case 'chart':
      return 'Sail a sounding passage and report what you find. The Navigators’ Circle pays for the truth, or a reasonable approximation.';
    default:
      return 'An errand, discreet or otherwise.';
  }
}

/* ============================ LEDGER (career) ============================ */
export function renderCareer(root, G) {
  const s = G.state;
  const rank = rankOf(s);
  const stats = captainStats(s);
  const cur = shipDef(s);
  const factions = ['crown', 'guild', 'free'];
  root.innerHTML = `
  ${hud(s, 'career')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head">
        <div class="titles" style="display:flex;align-items:center;gap:16px">
          <img class="career-portrait" src="/art/portraits/${escapeHtml((CAPTAINS_BY_ID[s.captainId]?.portrait) || 'captain-mara.jpg')}" alt="">
          <div>
            <div class="eyebrow" style="margin-bottom:6px">The Captain’s Ledger</div>
            <h2>${escapeHtml(s.captain.name)}</h2>
            <div class="sub">${escapeHtml(rank.name)} · ${formatDate(s.day)}</div>
          </div>
        </div>
        <div class="screen-actions">${navTabs('career')}
          <button class="btn btn-sm btn-ghost" data-action="end-game" ${netWorth(s) < 100000 ? 'disabled' : ''}>Retire a Legend</button>
        </div>
      </div>
      <div class="screen-scroll">
        <div class="ledger-grid">
          <div class="ledger-card card">
            <h3>The Captain</h3>
            <div class="ledger-row"><span class="k">Name</span><span class="v">${escapeHtml(s.captain.name)}</span></div>
            <div class="ledger-row"><span class="k">Title</span><span class="v">${escapeHtml(s.captain.title)}</span></div>
            <div class="ledger-row"><span class="k">Standing</span><span class="v">${escapeHtml(rank.name)}</span></div>
            <div class="ledger-row"><span class="k">Seamanship</span><span class="v">${stats.seamanship}</span></div>
            <div class="ledger-row"><span class="k">Charm</span><span class="v">${stats.charisma}</span></div>
            <div class="ledger-row"><span class="k">Nerve</span><span class="v">${stats.nerve}</span></div>
            <div class="ledger-row"><span class="k">Guile</span><span class="v">${stats.guile}</span></div>
          </div>
          <div class="ledger-card card">
            <h3>Fortune</h3>
            <div class="ledger-row"><span class="k">Crowns in hand</span><span class="v">${formatMoney(s.money)}</span></div>
            <div class="ledger-row"><span class="k">On deposit</span><span class="v">${formatMoney(s.bank || 0)}</span></div>
            <div class="ledger-row"><span class="k">Guild debt</span><span class="v">${formatMoney(s.debt)}</span></div>
            <div class="ledger-row"><span class="k">Net fortune</span><span class="v gold">${formatMoney(netWorth(s))}</span></div>
            <div class="ledger-row"><span class="k">Days at sea</span><span class="v">${s.stats.daysAtSea}</span></div>
            <div class="ledger-row"><span class="k">Ports visited</span><span class="v">${s.stats.portsVisited.size} of 12</span></div>
            <div class="ledger-row"><span class="k">Battles won</span><span class="v">${s.stats.battlesWon}</span></div>
          </div>
          <div class="ledger-card card">
            <h3>Reputation</h3>
            ${factions.map((f) => `
              <div class="rep-row">
                <div class="meta">
                  <div class="name">${escapeHtml(FACTIONS[f].name)}</div>
                  <div class="rep-meter"><div class="mid"></div><div class="fill" style="${repFillStyle(s.rep[f])}"></div></div>
                </div>
                <span class="chip ${s.rep[f] >= 0 ? 'good' : 'bad'}">${factionLabel(s.rep[f])}</span>
              </div>`).join('')}
            <p class="tiny muted">Reputations open ports, close others, and price your sins accordingly.</p>
          </div>
          <div class="ledger-card card">
            <h3>Ship & Crew</h3>
            <div class="ledger-row"><span class="k">Vessel</span><span class="v">${escapeHtml(s.ship.name)}</span></div>
            <div class="ledger-row"><span class="k">Class</span><span class="v">${escapeHtml(cur.name)}</span></div>
            <div class="ledger-row"><span class="k">Hull</span><span class="v">${Math.round(s.ship.hull)} / ${s.ship.maxHull}</span></div>
            <div class="ledger-row"><span class="k">Guns</span><span class="v">${s.ship.guns}</span></div>
            <div class="ledger-row"><span class="k">Crew</span><span class="v">${s.ship.crew} / ${s.ship.maxCrew}</span></div>
            <div class="ledger-row"><span class="k">Morale</span><span class="v">${Math.round(s.morale)}%</span></div>
            <div class="ledger-row"><span class="k">Officers</span><span class="v">${s.officers.length ? s.officers.join(', ') : 'none signed'}</span></div>
          </div>
        </div>
        <div class="action" style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"></div>
      </div>
    </div>
  </div>
  ${ticker(s)}`;

  defineActions({
    'end-game': () => {
      if (netWorth(G.state) < 100000) return;
      confirmModal('Retire a Legend?', 'You will end this voyage and record its final tally. The sea will still be here.', () => {
        const s = G.state;
        const ending = determineEnding(s);
        s.ending = { ...ending, day: s.day, worth: netWorth(s) };
        save(true);
        go('ending');
      });
    },
  });
}

/* ============================ helpers ============================ */
function confirmModal(title, text, onYes) {
  modal({
    title,
    body: `<p class="prose">${escapeHtml(text)}</p>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-close-modal>Not yet</button>
        <button class="btn btn-primary" id="confirm-yes">Yes, do it</button>
      </div>`,
  });
  document.getElementById('confirm-yes')?.addEventListener('click', () => {
    closeModal();
    onYes();
  });
}
