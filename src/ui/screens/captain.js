import { CAPTAINS } from '../../data/captains.js';
import { go, startGame } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml } from '../../core/util.js';

export function renderCaptainSelect(root, G) {
  root.innerHTML = `
  <section class="scene captain-scene">
    <div class="scene-bg"></div>
    <div class="captain-inner">
      <div class="captain-head">
        <div class="eyebrow" style="margin-bottom:10px">Choose Your Captain</div>
        <h2>Three Lives, One Sea</h2>
        <p>Each captain begins with a different purse, a different quarrel, and a different first errand.</p>
      </div>
      <div class="captain-grid">
        ${CAPTAINS.map((c) => captainCard(c)).join('')}
      </div>
      <div class="captain-foot">
        <button class="btn btn-ghost" data-action="back-title">Return to the Title</button>
        <span class="muted small">Every voyage is saved to this browser. Choose well; the sea does not refund.</span>
      </div>
    </div>
  </section>`;
}

function statBar(label, val) {
  return `<div class="s"><span>${label}</span><b>${val}</b></div>`;
}

function captainCard(c) {
  return `
  <button class="captain-card" data-action="choose-captain" data-id="${c.id}" aria-label="Choose ${escapeHtml(c.name)}">
    <span class="portrait-seal">${escapeHtml(c.title)}</span>
    <div class="art"><img src="/art/portraits/${c.portrait}" alt="" loading="eager"></div>
    <div class="body">
      <div class="title-tiny">${escapeHtml(c.title)}</div>
      <h3>${escapeHtml(c.name)}</h3>
      <p class="blurb">${escapeHtml(c.blurb)}</p>
      <div class="stats">
        ${statBar('Seamanship', c.stats.seamanship)}
        ${statBar('Charm', c.stats.charisma)}
        ${statBar('Nerve', c.stats.nerve)}
        ${statBar('Guile', c.stats.guile)}
      </div>
      <div class="trait bonus">✦ ${escapeHtml(c.bonus.desc)}</div>
      <div class="pick-hint">Sail as ${escapeHtml(c.name.split(' ')[0])}</div>
    </div>
  </button>`;
}

defineActions({
  'back-title': () => go('title'),
  'choose-captain': (d) => {
    startGame(d.id);
  },
});
