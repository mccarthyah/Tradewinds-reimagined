// Settings and the manual, presented as modals.
import { setSound, soundEnabled, sfx } from '../audio.js';
import { escapeHtml } from '../../core/util.js';
import { clearSave } from '../../core/state.js';
import { toast, closeModal, refresh, resetToTitle, save as saveGame, G } from '../app.js';

export function renderSettings(modal, G) {
  const s = G.state;
  const sound = s ? s.settings?.sound !== false : soundEnabled();
  modal({
    title: 'Settings',
    kicker: 'The Captain’s Preferences',
    body: `
      <div class="settings-grid">
        <div class="setting-row">
          <div>
            <div style="font-family:var(--font-display);letter-spacing:.1em">Sound</div>
            <div class="tiny muted">Procedural effects — gulls, cannon, coin.</div>
          </div>
          <button class="toggle" role="switch" aria-pressed="${sound}" data-action="toggle-sound" aria-label="Toggle sound"></button>
        </div>
        <div class="setting-row">
          <div>
            <div style="font-family:var(--font-display);letter-spacing:.1em">Save the Voyage</div>
            <div class="tiny muted">Your progress also saves automatically after every action.</div>
          </div>
          <button class="btn btn-sm" data-action="settings-save">Save Now</button>
        </div>
        <div class="setting-row">
          <div>
            <div style="font-family:var(--font-display);letter-spacing:.1em">Return to Title</div>
            <div class="tiny muted">Your log will be kept. You can continue from the title screen.</div>
          </div>
          <button class="btn btn-sm btn-ghost" data-action="settings-title">Leave the Helm</button>
        </div>
        <div class="setting-row">
          <div>
            <div style="font-family:var(--font-display);letter-spacing:.1em">Burn the Log</div>
            <div class="tiny muted">Delete the saved voyage from this browser. This cannot be undone.</div>
          </div>
          <button class="btn btn-sm btn-coral" data-action="settings-burn">Burn It</button>
        </div>
      </div>
      <div class="modal-foot"><button class="btn btn-primary" data-close-modal>Close</button></div>`,
  });

  const root = document.querySelector('.modal');
  root?.querySelector('[data-action="toggle-sound"]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const now = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(now));
    if (G.state) {
      G.state.settings = G.state.settings || {};
      G.state.settings.sound = now;
    }
    setSound(now);
    try { localStorage.setItem('tradewinds-reimagined:prefs', JSON.stringify({ sound: now })); } catch { /* ignore */ }
    if (now) sfx.coin();
  });
  root?.querySelector('[data-action="settings-save"]')?.addEventListener('click', () => {
    saveGame();
  });
  root?.querySelector('[data-action="settings-title"]')?.addEventListener('click', () => {
    if (G.state && !saveGame(true)) return;
    closeModal();
    resetToTitle();
  });
  root?.querySelector('[data-action="settings-burn"]')?.addEventListener('click', () => {
    clearSave();
    closeModal();
    resetToTitle();
    toast('The log is ash. A new voyage may begin.', 'bad');
  });
}

export function renderHelp(modal, G) {
  modal({
    title: 'How to Play',
    kicker: 'The Navigator’s Primer',
    wide: true,
    body: `
    <div class="manual">
      <h3>The Short Version</h3>
      <p>You are a captain in the Coral Verge, 1721. There are twelve ports and twelve commodities. Every port prices the same goods differently: what is <em>cheap</em> at one quay is <em>dear</em> three days' sail away. Buy low. Sell high. Do not drown.</p>

      <h3>Trading</h3>
      <p>Open a port's <strong>Market</strong> to see what it buys and sells. Each port has a <em>local staple</em> (cheap — it is produced there) and <em>local demand</em> (expensive — the locals want it). Prices shift every 2 days. A buy price is always higher than a sell price at the same quay; the profit is in the <strong>distance between ports</strong>, not in one market alone.</p>
      <ul>
        <li><strong>Max</strong> buys or sells as much as your hold, purse or stock allows.</li>
        <li><strong>Contraband</strong> (gunpowder, sea ivory) trades openly only in pirate coves. Sell it in a Crown or Guild port and you gain <strong>Heat</strong> — and may be caught and fined. Buy rumour-mongering helps you anticipate.</li>
        <li>Better Salt Guild reputation and the right relic tilt prices in your favour by a few percent. A few percent, over a hundred voyages, is a fortune.</li>
      </ul>

      <h3>Sailing</h3>
      <p>The <strong>Chart</strong> shows all twelve ports. Click a port, review the passage cost, and make sail. Every voyage costs days, victuals and stamina, and may bring storms, shoals, piracy or strangers with problems.</p>
      <ul>
        <li><strong>Stamina</strong> falls with every passage. When it runs out you sail badly. Rest ashore (costs days) to restore it.</li>
        <li><strong>Hull</strong> is damaged by storms, shoals and cannon. Repair at any shipyard.</li>
        <li><strong>Morale</strong> affects your crew's willingness to fight and your Charm checks.</li>
      </ul>

      <h3>Battle</h3>
      <p>Combat is turn-based. You and your enemy alternate. Your options:</p>
      <table>
        <tr><th>Action</th><th>Effect</th></tr>
        <tr><td>Fire Broadside</td><td>Fire once, then reload or take another action. Two repair kits per battle.</td></tr>
        <tr><td>Wear Ship</td><td>Reload and try to gain 30% damage on your next broadside.</td></tr>
        <tr><td>Board Her</td><td>Risk boarding only when her hull is below ~72%. Success wins instantly; failure costs hands.</td></tr>
        <tr><td>Repair Below Decks</td><td>Heal some hull instead of firing.</td></tr>
        <tr><td>Strike Colours</td><td>End the fight: you lose cargo and coin, but keep ship and crew.</td></tr>
      </table>
      <p>Winning pirate fights pleases the Crown and the Guild but offends the Free Captains. Sinking the Crown's ships raises your Heat sharply.</p>

      <h3>Offices</h3>
      <ul>
        <li><strong>Shipyard</strong> — buy bigger hulls (more hold, more guns), fit upgrades, repair, hire hands.</li>
        <li><strong>Consorts</strong> — hire up to three escort hulls at the shipyard. Each adds hold space and guns to every broadside, and a consort in the line will take fire meant for you. They cost a daily wage, slow the whole convoy, and can be lost to a storm, a reef or a lucky pirate. Refit a damaged consort before she is driven under.</li>
        <li><strong>Counting House</strong> — deposit crowns for weekly interest, or take a Guild loan when a cargo deal is too good to miss.</li>
        <li><strong>Tavern</strong> — sign officers (each grants a permanent bonus), buy rumours, or pay to cool the Crown's interest.</li>
        <li><strong>Palace / Guildhall</strong> — accept errands, buy letters of passage, and purchase pardons.</li>
      </ul>

      <h3>Errands & Reputation</h3>
      <p>Quests have clear stages shown in your log: reach a port, deliver goods, win a battle, find a relic. The <strong>Crown</strong>, the <strong>Salt Guild</strong> and the <strong>Free Captains</strong> all watch what you do. Every choice moves their opinion. Reputation opens ports, prices and pardons; hostility closes them.</p>

      <h3>Winning</h3>
      <p>There is no single victory screen. The ledger measures your <strong>Fortune</strong> (cash and deposits plus 40 crowns per crate, less debt). At 100,000 crowns you may <em>Retire a Legend</em> from the Ledger screen — and at 500,000 the Verge will remember your name for a generation. Or simply keep sailing. The sea has no credits to roll.</p>

      <h3>Saving</h3>
      <p>Your voyage saves automatically to this browser after every action. The disk icon in the header saves immediately. Settings → Burn the Log clears it.</p>

      <div class="modal-foot"><button class="btn btn-primary" data-close-modal>Back to the Helm</button></div>
    </div>`,
  });
}
