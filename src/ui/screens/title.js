import { hasSave, clearSave } from '../../core/state.js';
import { continueGame, go, modal, closeModal } from '../app.js';
import { defineActions } from '../registry.js';
import { sfx } from '../audio.js';

export const CREDITS_BODY = `
  <div class="manual">
    <p><em>A clean-room reimagining, built from a blank page.</em> Every port, captain, commodity, ship and line of dialogue in this game was written and drawn for this project. No art, text, names or data from any published game are used.</p>
    <p>The video below was used only as a design brief — it describes what players love about classic age-of-sail trading games: <strong>buy low and sell high, sail between ports, fight or flee, bribe the authorities, chase quests from governors, and grow from a deckhand into a legend.</strong></p>
    <p style="margin-top:16px"><a href="https://youtu.be/YPc_h54xuIQ" target="_blank" rel="noopener noreferrer">This 20 Year Old Pirate game is Ridiculously Fun! — AndySlaps (YouTube)</a></p>
    <p class="small muted">Fonts: Cinzel, Cormorant Garamond and IM Fell English (SIL Open Font License). Paintings and icons generated/illustrated for this project.</p>
  </div>
`;

export function renderTitle(root, G) {
  const saved = hasSave();
  root.innerHTML = `
    <section class="scene title-scene">
      <div class="title-bg"></div>
      <div class="title-content">
        <svg class="title-crest" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="none" stroke="#b99a5b" stroke-opacity=".6" stroke-width=".8"/>
          <circle cx="32" cy="32" r="24" fill="none" stroke="#b99a5b" stroke-opacity=".3" stroke-width=".6" stroke-dasharray="2 4"/>
          <path d="M32 8 36.5 27.5 56 32 36.5 36.5 32 56 27.5 36.5 8 32 27.5 27.5Z" fill="#d8b768"/>
          <path d="M32 20 34 30 44 32 34 34 32 44 30 34 20 32 30 30Z" fill="#0a2028"/>
        </svg>
        <h1>TRADEWINDS</h1>
        <div class="title-tag">A Voyage of Fortune</div>
        <p class="title-epigraph">Across the Coral Verge, twelve harbours keep twelve different prices for the same crate of salt. Buy low. Sell high. Outrun the gallows.</p>
        <div class="title-menu">
          <button class="btn btn-primary" data-action="title-new">Begin a New Voyage</button>
          <button class="btn" data-action="title-continue" ${saved ? '' : 'disabled'}>Continue Saved Voyage</button>
          <button class="btn btn-ghost" data-action="title-help">How to Play</button>
          <button class="btn btn-ghost" data-action="title-credits">About This Voyage</button>
        </div>
      </div>
      <div class="title-foot">A CLEAN-ROOM REIMAGINING · ORIGINAL WORK · 1721</div>
    </section>`;
}

defineActions({
  'title-new': () => {
    if (hasSave()) {
      modal({
        title: 'Abandon the Logged Voyage?',
        kicker: 'A new hand at the wheel',
        body: `<p class="prose">A voyage is already logged. Beginning anew will overwrite that captain’s record.</p>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-close-modal>Keep the Old Log</button>
          <button class="btn btn-primary" data-action="title-confirm-new">Begin Anew</button>
        </div>`,
        closable: true,
      });
    } else {
      go('captain');
    }
  },
  'title-confirm-new': () => {
    closeModal();
    go('captain');
  },
  'title-continue': () => continueGame(),
  'title-help': () => {
    import('../app.js').then((m) => m.ACTIONS['open-help']());
  },
  'title-credits': () => {
    modal({ title: 'About This Voyage', kicker: 'Provenance', body: CREDITS_BODY, closable: true });
  },
});
