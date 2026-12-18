// The ship's log and active errands.
import { go, hud, navTabs, ticker, save, refresh, toast, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatDate } from '../../core/util.js';
import { questTick } from '../../core/actions.js';
import { PORTS_BY_ID } from '../../data/ports.js';
import { GOODS_BY_ID } from '../../data/goods.js';

export function renderJournal(root, G) {
  const s = G.state;
  const quests = s.quests || [];
  const active = quests.filter((q) => !q.done);
  const done = quests.filter((q) => q.done);
  root.innerHTML = `
  ${hud(s, 'journal')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">Written in the captain’s hand</div>
          <h2>The Ship’s Log</h2>
          <div class="sub">${formatDate(s.day)} · ${s.stats.daysAtSea} days at sea</div>
        </div>
        <div class="screen-actions">${navTabs('journal')}
          <button class="btn btn-sm btn-ghost" data-action="goto" data-screen="chart">Back to Chart</button>
        </div>
      </div>
      <div class="port-columns">
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head"><h3>Log</h3><span class="chip dim">${(s.log || []).length} ${(s.log || []).length === 1 ? 'entry' : 'entries'}</span></div>
          <div class="card-body scroll-y">
            <div class="journal-list">
              ${(s.log || []).length ? (s.log || []).slice(0, 80).map((e) => `
                <div class="journal-entry ${e.kind === 'bad' ? 'bad' : e.kind === 'trade' ? 'trade' : e.kind === 'quest' ? 'quest' : ''}">
                  <div class="when">Day ${e.day}</div>
                  <div class="what">${escapeHtml(e.text)}</div>
                </div>`).join('') : '<p class="muted small">Nothing yet. The blank page is the captain’s oldest enemy.</p>'}
            </div>
          </div>
        </div>
        <div class="panel" style="display:flex;flex-direction:column;min-height:0">
          <div class="card-head"><h3>Errands</h3><span class="chip gold">${active.length} in progress</span></div>
          <div class="card-body scroll-y">
            ${active.length ? active.map((q) => `
              <div class="quest-card card" style="margin-bottom:12px">
                <div style="font-family:var(--font-display);font-size:1rem;letter-spacing:.03em">${escapeHtml(q.title)}</div>
                <p class="small muted" style="margin:6px 0 0">${escapeHtml(q.desc || '')}</p>
                <ul class="stages">
                  ${q.stages.map((st, i) => `
                    <li class="${i < q.stage ? 'done' : i === q.stage ? 'current' : ''}">
                      <span class="dot">${i < q.stage ? '✓' : ''}</span><span>${escapeHtml(st.text)}</span>
                    </li>`).join('')}
                </ul>
                <div class="tiny muted" style="margin-top:6px">Reward: ${q.reward?.money ? `${q.reward.money.toLocaleString()} crowns` : '—'}${q.reward?.rep ? ` · reputation` : ''}</div>
              </div>`).join('') : '<p class="muted small">No errands in hand. Visit a palace or guildhall.</p>'}
            ${done.length ? `<div class="rule" style="margin:14px 0">◈</div><h4 style="margin-bottom:8px">Completed</h4>
              ${done.map((q) => `<div class="ledger-row"><span class="k">${escapeHtml(q.title)}</span><span class="v">✓</span></div>`).join('')}` : ''}
          </div>
        </div>
      </div>
    </div>
  </div>
  ${ticker(s)}`;

  defineActions({});
}
