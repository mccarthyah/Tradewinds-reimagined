import { CAPTAINS_BY_ID } from '../../data/captains.js';
import { PORTS_BY_ID } from '../../data/ports.js';
import { save, go } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml } from '../../core/util.js';

// Opening narration. All original prose.
const PROLOGUES = {
  mara: `
    <p class="lead">The counting house at Gullhaven smells of ink, salt and other people's money. It has smelled that way for as long as Mara Vell can remember, because her family has been counting other people's money for three generations.</p>
    <p>Her mother kept the Guild's books in this very room. Her father left a debt where his name should have been. And her sister Iora — Iora kept the ledgers straight and her own counsel crooked, right up until the morning she walked out of this door with a page torn from the register and did not come back.</p>
    <p>Mara has spent six months learning what that page said. This morning she sold her mother's pearl brooch, borrowed the rest from a clerk with kind eyes and a poor instinct for interest rates, and bought her way onto the smallest deck in the harbour.</p>
    <p>The first entry in her own ledger reads, in her careful hand: <em>Total assets — one ship, six thousand crowns, and a sister to find.</em></p>`,
  idris: `
    <p class="lead">Idris Kahal was twelve when he learned that the sea keeps no ledgers, and thirty when he learned that men do, and that the men who keep ledgers always send someone else to collect.</p>
    <p>For six years he was that someone. He came to the Free Captains with an axe at his belt and a smile that suggested neither was decorative. He was good at it. He was paid to be good at it. And then one night in Ketah there was a warehouse, and a debt he could not put a price on, and a fire that he did not walk out of unchanged.</p>
    <p>His brother Kallu was on that ledger too. Kallu went to collect what was owed and simply never came back. The guild says the account is closed. The sea says otherwise.</p>
    <p>Idris has four thousand crowns, a borrowed sloop, and one intention: to find out what a ledger looks like when it is written in a brother's name.</p>`,
  seraphine: `
    <p class="lead">Seraphine Quill was nine years old when the Admiralty men came to her father's workshop at Ironhold and paid him eleven crowns for thirty years of charts.</p>
    <p>She remembers the number because he wrote it on the back of the receipt, in the careful hand of a man who knows exactly what he has been robbed of. She remembers the way the senior surveyor folded the maps — twice, longways — as though longitude were a thing that could be carried away in a coat pocket.</p>
    <p>Her father never drew another chart. Seraphine has drawn hundreds. Some show seas the Admiralty insists do not exist, which is convenient: a sea that does not exist cannot be patrolled, taxed, or surveyed a second time.</p>
    <p>She has five thousand crowns, a sloop the Crown believes to be at the bottom of the Iron Reach, and a survey office at Ironhold that still, after all these years, holds a chart with her father's name in the corner.</p>`,
};

export function renderStory(root, G) {
  const c = CAPTAINS_BY_ID[G.state.captainId];
  root.innerHTML = `
  <section class="scene story-scene">
    <div class="scene-bg"></div>
    <div class="story-wrap">
      <div class="story-portrait">
        <img src="/art/portraits/${c.portrait}" alt="Portrait of ${escapeHtml(c.name)}">
      </div>
      <div class="story-text sail-fade">
        <div class="kicker">The Coral Verge · 1721</div>
        <h2>${escapeHtml(c.name)}</h2>
        <div class="who">${escapeHtml(c.title)}</div>
        <div class="body">${PROLOGUES[c.id]}</div>
        <div class="story-actions" id="story-actions">
          <button class="btn btn-primary" data-action="begin">Set Sail for ${escapeHtml(PORTS_BY_ID[G.state.port].name)}</button>
          <button class="btn btn-ghost" data-action="story-help">How to Play</button>
        </div>
        <aside class="body intro" style="margin-top:22px">
          <ul class="intro-list">
            <li><strong>The Verge.</strong> Twelve harbours across the Verge Sea, the Iron Reach and the Far Shoals. The Crown takes tariffs, the Salt Guild takes its cut, the Free Captains take everything else.</li>
            <li><strong>The trade.</strong> Twelve commodities, twelve prices. Salt is worth nothing where it is gathered and a small fortune where it is not. Contraband pays ten times over in a pirate cove — and costs ten times over when customs finds it.</li>
            <li><strong>The voyage.</strong> Rest when weary, repair when holed, and take work where it is offered. The Crown’s errands pay best and forgive least.</li>
          </ul>
        </aside>

      </div>
    </div>
  </section>`;
}

defineActions({
  begin: () => {
    save(true);
    go('chart');
  },
  'story-help': () => {
    import('../app.js').then((m) => m.ACTIONS['open-help']());
  },
});
