// The voyage interstitial: passage, hazard, and sea encounters.
import { PORTS_BY_ID } from '../../data/ports.js';
import { SEA_EVENTS_BY_ID } from '../../data/events.js';
import { go, hud, refresh, toast, save, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney } from '../../core/util.js';
import { applyHazard, arriveAt, questTick, battleSetup } from '../../core/actions.js';
import { resolveEventChoice } from '../../core/events.js';
import { sfx } from '../audio.js';
import { shipSilhouette } from '../../art/svg.js';

export function renderVoyage(root, G) {
  const s = G.state;
  const voyage = s.pendingVoyage;
  if (!voyage) {
    go('chart');
    return;
  }
  const from = PORTS_BY_ID[voyage.from];
  const to = PORTS_BY_ID[voyage.to];
  const hazardLog = s.lastHazardLog || [];

  // Resolve hazard once, then render.
  root.innerHTML = `
  ${hud(s, 'chart')}
  <div class="stage">
    <div class="stage-inner" style="justify-content:center;align-items:center">
      <div class="panel panel-pad" style="width:min(760px,100%);text-align:center">
        <div class="eyebrow" style="margin-bottom:12px">At Sea</div>
        <h2 style="font-size:clamp(1.5rem,3vw,2.2rem);font-weight:900">${escapeHtml(from.name)} <span style="color:var(--brass)">→</span> ${escapeHtml(to.name)}</h2>
        <div style="margin:20px auto 8px;display:flex;justify-content:center;gap:90px;align-items:flex-end">
          <div class="row" style="gap:20px;opacity:.5">${shipSilhouette('sloop', { width: 120, color: '#8fa39b' })}</div>
          <div class="row" style="gap:20px;opacity:.9">${shipSilhouette(s.ship.id, { width: 170, color: '#d9c48c' })}</div>
        </div>
        <div class="voyage-track" aria-hidden="true">
          ${Array.from({ length: Math.min(12, voyage.days) }, (_, i) => `<i style="--i:${i}"></i>`).join('')}
        </div>
        <div class="prose" style="max-width:540px;margin:14px auto 0">
          <p>${voyage.days} day${voyage.days > 1 ? 's' : ''} under sail, ${formatMoney(voyage.foodCost)} crowns in victuals, berthing and the crew's keep.</p>
          ${hazardLog.map((l) => `<p class="muted">${escapeHtml(l)}</p>`).join('')}
        </div>
        <div class="modal-foot" style="justify-content:center">
          <button class="btn btn-primary" data-action="voyage-continue">${s.pendingFight ? 'Beat to Quarters' : voyage.event ? 'Look to the Horizon' : 'Make Harbour'}</button>
        </div>
      </div>
    </div>
  </div>`;
  if (!s.hazardResolved) {
    // Hazard resolution occurs on entry.
    s.hazardResolved = true;
    const logs = applyHazard(s, voyage.hazard);
    s.lastHazardLog = logs;
    save(true);
    return renderVoyage(root, G);
  }
}

defineActions({
  'voyage-continue': () => {
    const s = G.state;
    const voyage = s.pendingVoyage;
    if (!voyage) return go('chart');
    if (s.pendingFight) {
      const fight = s.pendingFight;
      s.pendingFight = null;
      battleSetup(s, fight.kind, fight.strength);
      go('battle');
      return;
    }
    if (voyage.event) {
      s.voyageEvent = voyage.event;
      go('encounter');
      return;
    }
    arriveAt(s, voyage.to);
    s.hazardResolved = false;
    s.lastHazardLog = null;
    questTick(s);
    save(true);
    sfx.gulls();
    go('port');
  },
  'arrive-harbour': () => {
    const s = G.state;
    arriveAt(s, s.pendingVoyage.to);
    s.hazardResolved = false;
    save(true);
    go('port');
  },
});
