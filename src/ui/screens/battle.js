// The battle screen: original turn-based broadside duel.
import { go, hud, save, refresh, toast, G } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney, clamp } from '../../core/util.js';
import { battleAction, arriveAt, questTick } from '../../core/actions.js';
import { cargoFree } from '../../core/state.js';
import { GOODS_BY_ID } from '../../data/goods.js';
import { shipSilhouette } from '../../art/svg.js';
import { icon } from '../../art/icons.js';
import { sfx } from '../audio.js';

export function renderBattle(root, G) {
  const s = G.state;
  const b = s.battle || (s.battleResultPending && s.lastBattle);
  if (!b) {
    // Battle finished; return to port or voyage
    go('chart');
    return;
  }
  const pPct = clamp(b.player.hull / b.player.maxHull, 0, 1);
  const ePct = clamp(b.enemy.hull / b.enemy.maxHull, 0, 1);
  const over = b.over;

  root.innerHTML = `
  ${hud(s, 'chart')}
  <div class="stage">
    <div class="stage-inner">
      <div class="screen-head" style="margin-bottom:10px">
        <div class="titles">
          <div class="eyebrow" style="margin-bottom:6px">Action at Sea · Round ${b.round}</div>
          <h2>${b.kind === 'crown' ? 'The Crown Cuts You Off' : 'Pirates Aboard the Horizon'}</h2>
          <div class="sub">${escapeHtml(b.wind)}</div>
        </div>
        <div class="screen-actions">
          <span class="chip gold">${icon('ship')} Your hull ${Math.round(b.player.hull)}</span>
          <span class="chip ${b.kind === 'crown' ? 'gold' : 'coral'}">${escapeHtml(b.enemy.name)}</span>
        </div>
      </div>
      <div class="battle">
        <div class="battle-sea" id="battle-sea">
          <div class="horizon"></div>
          <div class="moon"></div>
          <svg class="waves" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 90c80-22 160 22 240 0s160 22 240 0 160 22 240 0 160 22 240 0 160 22 240 0v210H0Z" fill="#082028" fill-opacity=".5"/>
            <path d="M0 150c80-18 160 18 240 0s160 18 240 0 160 18 240 0 160 18 240 0 160 18 240 0v150H0Z" fill="#061a20" fill-opacity=".8"/>
          </svg>
          <div class="ship-group ${b.player.hull <= 0 ? 'sunk' : ''}" id="player-ship">
            <div class="silhouette">${shipSilhouette(s.ship.id, { width: 230 })}</div>
            <div class="ship-plate">
              <div class="name"><span>${escapeHtml(s.ship.name)}</span><span>${Math.round(b.player.hull)} / ${b.player.maxHull}</span></div>
              <div class="meter hull"><i style="width:${pPct * 100}%"></i></div>
              <div class="sub"><span>${b.player.guns} guns</span><span>${b.player.crew} hands</span></div>
            </div>
          </div>
          ${(b.player.consorts || []).length ? `
          <div class="consort-line">
            ${b.player.consorts.map((c) => `
              <div class="consort-pip ${c.hull <= 0 ? 'sunk' : ''}">
                <span class="cp-name">${escapeHtml(c.name)}</span>
                <div class="meter hull"><i style="width:${Math.max(0, (c.hull / c.maxHull) * 100)}%"></i></div>
              </div>`).join('')}
          </div>` : ''}
          <div class="ship-group enemy ${b.enemy.hull <= 0 ? 'sunk' : ''}" id="enemy-ship">
            <div class="silhouette">${shipSilhouette(b.kind === 'crown' ? 'frigate' : 'brig', { width: 230, pennant: b.kind === 'crown' ? '#ffc549' : '#ed6546' })}</div>
            <div class="ship-plate">
              <div class="name"><span>${escapeHtml(b.enemy.name)}</span><span>${Math.round(b.enemy.hull)} / ${b.enemy.maxHull}</span></div>
              <div class="meter heat"><i style="width:${ePct * 100}%"></i></div>
              <div class="sub"><span>${b.enemy.guns} guns</span><span>${b.enemy.crew} hands</span></div>
            </div>
          </div>
        </div>

        <div class="battle-log" id="battle-log">
          ${b.log.length ? b.log.slice(-9).map((l) => `<p>${escapeHtml(l)}</p>`).join('')
            : `<p>The drum beats to quarters. ${escapeHtml(b.enemy.name)} is closing fast${(b.player.consorts || []).length ? `, and your consorts take their stations off her bow` : ''}.</p>`}
        </div>

        ${over ? battleResultPanel(s, b) : battleActions(b)}
      </div>
    </div>
  </div>`;
  scrollLog();
}

function battleActions(b) {
  return `<div class="battle-actions">
    <button class="btn btn-primary battle-action" data-action="fight" data-mode="broadside">
      <span class="label">${b.player.reload ? 'Reload' : 'Fire Broadside'}</span><span class="hint">${b.player.reload ? 'Other actions also reload.' : b.player.advantage ? 'Wind advantage +30%' : 'Reload next turn.'}</span>
    </button>
    <button class="btn battle-action" data-action="fight" data-mode="manoeuvre">
      <span class="label">Wear Ship</span><span class="hint">Gain 30% on your next shot.</span>
    </button>
    <button class="btn battle-action" data-action="fight" data-mode="board">
      <span class="label">Board Her</span><span class="hint">Best when her hull is below 70%.</span>
    </button>
    <button class="btn battle-action" data-action="fight" data-mode="repair" ${b.player.repairs === 0 || b.player.hull >= b.player.maxHull ? 'disabled' : ''}>
      <span class="label">Repair Below Decks</span><span class="hint">${b.player.repairs ?? 2} repair kits left.</span>
    </button>
    <button class="btn btn-ghost battle-action" data-action="fight" data-mode="surrender">
      <span class="label">Strike Colours</span><span class="hint">Lose cargo, keep the crew.</span>
    </button>
  </div>`;
}

function battleResultPanel(s, b) {
  const lost = (b.player.consorts || []).filter((c) => c.hull <= 0);
  const win = b.result === 'victory';
  const draw = b.result === 'drawn';
  return `
  <div class="panel panel-pad sail-fade" style="text-align:center">
    <div class="eyebrow" style="margin-bottom:8px">${win ? 'Victory' : draw ? 'Disengaged' : 'Beaten'}</div>
    <h3 style="font-size:1.4rem;text-transform:none;letter-spacing:.02em;font-family:var(--font-display);color:${win ? 'var(--gold)' : 'var(--coral-hi)'}">
      ${win ? 'The day is yours.' : draw ? 'Both ships slip away.' : 'You strike your colours.'}
    </h3>
    <p class="prose small" style="max-width:560px;margin:10px auto 18px">
      ${win ? 'Prize money counted, wounded carried below, the sea smoothed with blood and oil. Your crew will tell this story badly and often.' :
        draw ? 'Neither ship can press the advantage. You part with hard words and a list of repairs.' :
        'You lose cargo, coin and face — but not your crew, and not your ship. The sea keeps its debts and settles them slowly.'}
    </p>
    ${lost.length ? `<p class="tiny muted" style="margin:-6px 0 14px">Lost with all hands: ${lost.map((c) => escapeHtml(c.name)).join(', ')}.</p>` : ''}
    <div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap">
      <button class="btn btn-primary" data-action="battle-continue">Continue the Voyage</button>
    </div>
  </div>`;
}

function scrollLog() {
  const el = document.getElementById('battle-log');
  if (el) el.scrollTop = el.scrollHeight;
}

defineActions({
  fight: (d) => {
    const s = G.state;
    if (!s.battle || s.battle.over) return;
    const b = s.battle;
    const before = [b.player.hull, b.enemy.hull];
    const firing = d.mode === 'broadside' && !s.battle.player.reload;
    const res = battleAction(s, d.mode);
    if (!res) return;
    // animate
    if (firing) {
      sfx.cannon();
    } else if (d.mode === 'board') {
      sfx.hit();
    } else {
      sfx.click();
    }
    save(true);
    refresh();
    showExchange(b, before, firing);
    if (res.done) {
      const b = res.battle;
      if (b?.result === 'victory') sfx.victory();
      else sfx.defeat();
    }
  },
  'battle-continue': () => {
    const s = G.state;
    if (!s.battleResultPending) return;
    s.battleResultPending = false;
    s.battle = null;
    s.pendingFight = null;
    // Return to the voyage if one was in progress
    if (s.pendingVoyage) {
      if (s.pendingVoyage.event) {
        s.voyageEvent = s.pendingVoyage.event;
        save(true);
        go('encounter');
        return;
      }
      if (s.pendingVoyage.to) {
        arriveAt(s, s.pendingVoyage.to);
        s.pendingVoyage = null;
        s.hazardResolved = false;
        s.voyageEvent = null;
        questTick(s);
      }
    }
    save(true);
    go('port');
  },
});

// Use actual rendered ship centres, including when the battle is in a narrow window.
function showExchange(b, before, firing) {
  const sea = document.getElementById('battle-sea');
  if (!sea) return;
  const ships = ['player', 'enemy'].map(id => sea.querySelector(`#${id}-ship`));
  if (ships.some(ship => !ship)) return;
  const bounds = sea.getBoundingClientRect();
  const targets = ships.map(ship => {
    const box = ship.querySelector('.silhouette').getBoundingClientRect();
    return { x: box.left + box.width / 2 - bounds.left, y: box.top + box.height * 0.8 - bounds.top };
  });
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (firing && !reduced) {
    const ball = document.createElement('div');
    ball.className = 'battle-cannon';
    ball.style.left = `${targets[0].x}px`;
    ball.style.top = `${targets[0].y}px`;
    ball.style.setProperty('--dx', `${targets[1].x - targets[0].x}px`);
    ball.style.setProperty('--dy', `${targets[1].y - targets[0].y}px`);
    sea.appendChild(ball);
    setTimeout(() => ball.remove(), 550);
  }
  [b.player, b.enemy].forEach((side, i) => {
    const delta = Math.round(side.hull - before[i]);
    if (!delta || (i === 0 && b.result === 'defeat')) return;
    const label = document.createElement('strong');
    label.className = 'hull-change';
    label.textContent = `${delta > 0 ? '+' : ''}${delta} hull`;
    label.style.left = `${targets[i].x}px`;
    label.style.top = `${Math.max(52, targets[i].y - 45)}px`;
    label.style.color = delta > 0 ? '#94f3be' : '#ffb195';
    setTimeout(() => {
      if (!sea.isConnected) return;
      sea.appendChild(label);
      if (!reduced && delta < 0) ships[i].classList.add('hit');
      setTimeout(() => label.remove(), 1250);
    }, i && firing && !reduced ? 360 : 0);
  });
}
