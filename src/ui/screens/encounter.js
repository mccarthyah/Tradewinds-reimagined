// Sea encounters: a card of choices resolved by checks or combat.
import { SEA_EVENTS_BY_ID } from '../../data/events.js';
import { go, hud, save, refresh, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml } from '../../core/util.js';
import { resolveEventChoice } from '../../core/events.js';
import { arriveAt, battleSetup, questTick } from '../../core/actions.js';
import { PORTS_BY_ID } from '../../data/ports.js';
import { icon } from '../../art/icons.js';
import { sfx } from '../audio.js';

export function renderEncounter(root, G) {
  const s = G.state;
  const ev = SEA_EVENTS_BY_ID[s.voyageEvent];
  if (!ev) {
    go('chart');
    return;
  }
  G.outcome = G.outcome || null;
  root.innerHTML = `
  ${hud(s, 'chart')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">Encounter at Sea</div>
          <h2>${escapeHtml(ev.title)}</h2>
        </div>
      </div>
      <div class="screen-scroll" style="display:flex;justify-content:center">
        <div class="panel panel-pad sail-fade" style="width:min(780px,100%);align-self:start">
          <p class="prose" style="font-size:1.1rem">${escapeHtml(ev.text)}</p>
          ${G.outcome
            ? `<div class="modal-outcome" style="margin-top:20px">${G.outcome}</div>
               <div class="modal-foot">
                 ${G.outcomeFight ? `<button class="btn btn-coral" data-action="encounter-fight">Beat to Quarters</button>` : ''}
                 ${!G.outcomeFight ? `<button class="btn btn-primary" data-action="encounter-done">Make Harbour</button>` : ''}
               </div>`
            : `<div class="modal-choices" style="margin-top:22px">
                 ${ev.choices.map((c, i) => `
                   <button class="modal-choice btn" data-action="encounter-choose" data-i="${i}">
                     <span class="label"><span class="muted tiny" style="font-family:var(--font-display);margin-right:8px">${i + 1}</span>${escapeHtml(c.label)}</span>
                     ${c.check ? `<span class="hint">Requires a check of ${escapeHtml(c.check.stat)} against ${c.check.difficulty}.</span>` : ''}
                     ${c.fight ? `<span class="hint">Leads to ship-to-ship battle.</span>` : ''}
                   </button>`).join('')}
               </div>`}
          ${!G.outcome ? `<p class="tiny muted center" style="margin-top:16px">Press ${'1'}–${ev.choices.length} to choose.</p>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

defineActions({
  'encounter-choose': (d) => {
    const s = G.state;
    const ev = SEA_EVENTS_BY_ID[s.voyageEvent];
    const choice = ev.choices[Number(d.i)];
    const res = resolveEventChoice(s, ev, choice);
    if (res.success !== undefined) sfx[res.success ? 'coin' : 'hit']();
    save(true);
    G.outcome = res.text;
    if (res.fight) {
      // Offer the fight
      G.outcomeFight = res.fight;
      refresh();
      return;
    }
    refresh();
  },
  'encounter-fight': () => {
    const s = G.state;
    const fight = G.outcomeFight;
    G.outcomeFight = null;
    G.outcome = null;
    battleSetup(s, fight.kind, fight.strength);
    save(true);
    go('battle');
  },
  'encounter-done': () => {
    const s = G.state;
    const voyage = s.pendingVoyage;
    G.outcome = null;
    G.outcomeFight = null;
    if (voyage) {
      arriveAt(s, voyage.to);
      s.hazardResolved = false;
      s.lastHazardLog = null;
      s.voyageEvent = null;
      s.pendingVoyage = null;
      questTick(s);
    }
    save(true);
    sfx.gulls();
    go('port');
  },
});
