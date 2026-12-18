// Application shell: state, routing, HUD, modal system.
import { newGame, saveState, loadState, hasSave, clearSave, cargoUsed, netWorth, rankOf, addLog, clampAll, captainStats } from '../core/state.js';
import { formatMoney, formatDate, escapeHtml, clamp } from '../core/util.js';
import { sfx, setSound, soundEnabled, unlockAudio } from './audio.js';
import { icon } from '../art/icons.js';
import { PORTS_BY_ID } from '../data/ports.js';
import { renderTitle } from './screens/title.js';
import { renderCaptainSelect } from './screens/captain.js';
import { renderStory } from './screens/story.js';
import { renderChart } from './screens/chart.js';
import { renderVoyage } from './screens/voyage.js';
import { renderEncounter } from './screens/encounter.js';
import { renderPort } from './screens/port.js';
import { renderMarket } from './screens/market.js';
import { renderShipyard, renderBank, renderTavern, renderPalace, renderCareer } from './screens/offices.js';
import { renderJournal } from './screens/journal.js';
import { renderBattle } from './screens/battle.js';
import { renderEnding } from './screens/ending.js';
import { renderSettings, renderHelp } from './screens/modals.js';

export const app = document.getElementById('app');
export const modalRoot = document.getElementById('modal-root');
export const toastRoot = document.getElementById('toasts');

export const G = {
  state: null,
  screen: 'title',
  params: {},
  selectedPort: null,
  battleUI: null,
  lastMoney: 0,
};

export { ACTIONS, defineActions } from './registry.js';
import { ACTIONS, defineActions } from './registry.js';

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const ROUTES = {
  title: renderTitle,
  captain: renderCaptainSelect,
  story: renderStory,
  chart: renderChart,
  voyage: renderVoyage,
  encounter: renderEncounter,
  port: renderPort,
  market: renderMarket,
  shipyard: renderShipyard,
  bank: renderBank,
  tavern: renderTavern,
  palace: renderPalace,
  career: renderCareer,
  journal: renderJournal,
  battle: renderBattle,
  ending: renderEnding,
};

export function render({ keepModal = false } = {}) {
  if (!keepModal) closeModal();
  const fn = ROUTES[G.screen] || renderTitle;
  app.innerHTML = '';
  fn(app, G);
  triggerButtons(app);
  afterRender();
}

function afterRender() {
  // Restore focus outlines only for keyboard users.
  document.body.classList.add('pointer-mode');
  // update money flash
  if (G.state) {
    const el = document.querySelector('[data-hud="money"]');
    if (el && G.lastMoney !== 0) {
      const diff = G.state.money - G.lastMoney;
      if (diff > 0.5) el.classList.add('flash-up');
      if (diff < -0.5) el.classList.add('flash-down');
      setTimeout(() => el.classList.remove('flash-up', 'flash-down'), 720);
    }
    G.lastMoney = G.state.money;
  }
}

export function go(screen, params = {}) {
  G.screen = screen;
  G.params = params;
  render();
  window.scrollTo(0, 0);
}

// Re-render just the screen (fast path after state mutation).
export function refresh() {
  if (G.state) clampAll(G.state);
  render({ keepModal: false });
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export function save(quiet = false) {
  if (!G.state) return;
  try {
    saveState(G.state);
  } catch {
    toast('Could not save this voyage. Check available storage.', 'bad');
    return false;
  }
  if (!quiet) toast("Voyage recorded in the captain’s log.", 'gold');
  return true;
}

export function loadGame() {
  const s = loadState();
  if (!s) {
    toast('No saved voyage found.', 'bad');
    return false;
  }
  G.state = s;
  G.lastMoney = s.money;
  G.battleUI = null;
  return true;
}

export function startGame(captainId) {
  G.state = newGame(captainId);
  G.lastMoney = G.state.money;
  go('story', { mode: 'prologue' });
}

export function resetToTitle() {
  closeModal();
  G.state = null;
  G.battleUI = null;
  go('title');
}

export function continueGame() {
  if (!loadGame()) return;
  if (G.state.ending) {
    go('ending');
    return;
  }
  const s = G.state;
  if (s.battle || s.battleResultPending) return go('battle');
  if (s.pendingVoyage && s.voyageEvent) return go('encounter');
  if (s.pendingVoyage) return go('voyage');
  go('chart');
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

export function toast(text, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = escapeHtml(text);
  toastRoot.appendChild(el);
  sfx.toast();
  setTimeout(() => {
    el.style.transition = 'opacity 400ms, transform 400ms';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 420);
  }, 3600);
}

// ---------------------------------------------------------------------------
// Modal system
// ---------------------------------------------------------------------------

let modalEscHandler = null;

export function closeModal() {
  modalRoot.innerHTML = '';
  if (modalEscHandler) {
    document.removeEventListener('keydown', modalEscHandler);
    modalEscHandler = null;
  }
}

export function modal({ title, kicker, body, wide = false, closable = true, actions = [], onClose = null }) {
  modalRoot.innerHTML = '';
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title || 'Dialog')}">
      <div class="modal-head">
        ${kicker ? `<div class="eyebrow" style="margin-bottom:8px">${escapeHtml(kicker)}</div>` : ''}
        ${title ? `<h2>${title}</h2>` : ''}
      </div>
      <div class="modal-body">${body || ''}</div>
    </div>`;
  modalRoot.appendChild(backdrop);

  const close = () => {
    closeModal();
    if (onClose) onClose();
  };
  if (closable) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    modalEscHandler = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', modalEscHandler);
  }
  const closeBtn = backdrop.querySelector('[data-close-modal]');
  if (closeBtn) closeBtn.addEventListener('click', close);

  triggerButtons(backdrop);

  const first = backdrop.querySelector('.btn-primary, .btn-coral, .btn');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);

  return { root: backdrop, close };
}

export function triggerButtons(scope = modalRoot) {
  scope.querySelectorAll('[data-action]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      sfx.click();
      const fn = ACTIONS[btn.dataset.action];
      if (fn) fn(btn.dataset, btn);
      else console.warn('Unknown action', btn.dataset.action);
    });
    if (btn.getAttribute('role') === 'button' && !btn.dataset.keybound) {
      btn.dataset.keybound = '1';
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
      });
    }
  });
}

// ---------------------------------------------------------------------------
// Global keyboard: number keys pick modal choices
// ---------------------------------------------------------------------------

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  const scope = modalRoot.childElementCount ? modalRoot : app;
  const choices = scope.querySelectorAll('.modal-choice');
  if (choices.length && /^[1-9]$/.test(e.key)) {
    const i = Number(e.key) - 1;
    if (choices[i]) choices[i].click();
  }
});

document.addEventListener('pointerdown', () => {
  document.body.classList.remove('pointer-mode');
  unlockAudio();
}, { once: false });

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

export function boot() {
  // A small debug handle, only when explicitly asked for with ?dev.
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('dev')) {
    globalThis.__G = Object.assign(G, { refresh, save, go });
  }
  // Restore preferences before the first paint.
  try {
    const prefs = JSON.parse(localStorage.getItem('tradewinds-reimagined:prefs') || '{}');
    if (prefs.sound === false) setSound(false);
  } catch { /* ignore */ }
  go('title');
  // Auto-save on tab hide so a closed tab does not lose progress.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && G.state && !G.state.ending) {
      save(true);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  boot();
});

// ---------------------------------------------------------------------------
// Shared HUD
// ---------------------------------------------------------------------------

export function hud(state, activeTab = '') {
  const rank = rankOf(state);
  const stats = captainStats(state);
  const worth = netWorth(state);
  const port = PORTS_BY_ID[state.port];
  const lowStamina = state.stamina <= 20;
  const hot = state.heat >= 60;
  return `
  <header class="hud">
    <div class="hud-inner">
      <div class="brand">
        <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="none" stroke="#b99a5b" stroke-opacity=".55" stroke-width="1"/>
          <circle cx="32" cy="32" r="23" fill="none" stroke="#b99a5b" stroke-opacity=".25" stroke-width="1" stroke-dasharray="2 4"/>
          <path d="M32 10 36 28 54 32 36 36 32 54 28 36 10 32 28 28Z" fill="#d8b768" fill-opacity=".92"/>
          <circle cx="32" cy="32" r="3.4" fill="#0a2028"/>
        </svg>
        <div class="brand-text">
          <div class="brand-name">TRADEWINDS</div>
          <div class="brand-sub">${escapeHtml(state.captain.name)} · ${escapeHtml(rank.name)}</div>
        </div>
      </div>

      <div class="stat-strip">
        <div class="stat money">
          <div class="stat-label">${icon('coin')} Crowns</div>
          <div class="stat-value" data-hud="money">${formatMoney(state.money)}<span class="unit">cr</span></div>
        </div>
        <div class="stat">
          <div class="stat-label">${icon('chest')} Fortune</div>
          <div class="stat-value">${formatMoney(worth)}<span class="unit">cr</span></div>
        </div>
        <div class="stat">
          <div class="stat-label">${icon('anchor')} Port</div>
          <div class="stat-value" style="font-size:.86rem">${escapeHtml(port?.name || 'At sea')}</div>
        </div>
        ${(state.ship.fleet || []).length ? `
        <div class="stat convoy-stat">
          <div class="stat-label">${icon('ship')} Convoy</div>
          <div class="stat-value">${state.ship.fleet.length + 1}<span class="unit">hulls</span></div>
        </div>` : ''}
        <div class="stat">
          <div class="stat-label">${icon('hourglass')} Date</div>
          <div class="stat-value" style="font-size:.84rem;font-weight:600">${formatDate(state.day)}</div>
        </div>
        <div class="stat meter-stat">
          <div class="stat-label">${icon('ship')} Hull</div>
          <div class="meter hull" data-tip="Hull integrity — ${state.ship.hull} / ${state.ship.maxHull}"><i style="width:${(state.ship.hull / state.ship.maxHull) * 100}%"></i></div>
        </div>
        <div class="stat meter-stat">
          <div class="stat-label">${icon('moon')} Stamina</div>
          <div class="meter stamina" data-tip="Captain's stamina — rest at port when it runs low"><i style="width:${(state.stamina / state.maxStamina) * 100}%"></i></div>
        </div>
        <div class="stat meter-stat">
          <div class="stat-label">${icon('crew')} Crew</div>
          <div class="meter" data-tip="Crew morale — ${state.morale}%"><i style="width:${state.morale}%"></i></div>
        </div>
        
      </div>

      <div class="hud-actions">
        ${hot ? `<span class="chip bad" data-tip="The Crown is watching. Heat falls slowly, and pardons can be bought at the palace.">${icon('warning')} Wanted</span>` : ''}
        ${lowStamina ? `<span class="chip bad" data-tip="Rest at port to restore stamina.">${icon('moon')} Weary</span>` : ''}
        <button class="icon-btn" data-action="open-settings" aria-label="Settings" data-tip="Settings">${icon('gear')}</button>
        <button class="icon-btn" data-action="open-help" aria-label="How to play" data-tip="How to play">${icon('help')}</button>
        <button class="icon-btn" data-action="save-game" aria-label="Save game" data-tip="Save voyage">${ICONS_SAVE}</button>
      </div>
    </div>
  </header>`;
}

const ICONS_SAVE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v6h7V3M8 21v-7h8v7"/></svg>`;

export function navTabs(active) {
  const tabs = [
    ['chart', 'Chart', 'map'],
    ['port', 'Harbour', 'anchor'],
    ['market', 'Market', 'scales'],
    ['shipyard', 'Shipyard', 'ship'],
    ['tavern', 'Tavern', 'tankard'],
    ['palace', 'Palace', 'crown'],
    ['career', 'Ledger', 'book'],
    ['journal', 'Log', 'scroll'],
  ];
  return `<nav class="nav-tabs" aria-label="Main navigation">
    ${tabs
      .map(
        ([id, label, ic]) =>
          `<button class="nav-tab ${active === id ? 'active' : ''}" data-action="nav" data-screen="${id}">${label}</button>`,
      )
      .join('')}
  </nav>`;
}

export function ticker(state) {
  const entry = (state.log || [])[0];
  if (!entry) return '';
  return `<div class="ticker"><span class="label">Ship's Log</span><span class="text" data-action="nav" data-screen="journal">Day ${entry.day} — ${escapeHtml(entry.text)}</span></div>`;
}

// Shared actions available on most screens
defineActions({
  nav: (d) => {
    if (!G.state) return;
    const target = d.screen;
    if (target === 'port' || target === 'market' || target === 'shipyard' || target === 'palace' || target === 'tavern') {
      go(target === 'palace' || target === 'tavern' ? target : target);
      return;
    }
    go(target);
  },
  'save-game': () => {
    save();
  },
  'open-settings': () => openSettings(),
  'open-help': () => openHelp(),
  'close-modal': () => closeModal(),
  title: () => {
    resetToTitle();
  },
});

function openSettings() {
  renderSettings(modal, G);
}

function openHelp() {
  renderHelp(modal, G);
}
