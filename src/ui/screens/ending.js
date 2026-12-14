// The final ledger: retire a legend.
import { go, resetToTitle, save } from '../app.js';
import { defineActions } from '../registry.js';
import { escapeHtml, formatMoney } from '../../core/util.js';
import { netWorth, rankOf, clearSave } from '../../core/state.js';
import { CAPTAINS_BY_ID } from '../../data/captains.js';

const ENDINGS = {
  legend: {
    kicker: 'The Coral Verge Remembers',
    text: [
      'They tell it now in every harbour from Stoneharrow to Silver Shoal: the captain who came in with nothing but a quarrel and a name, and left a fleet in her wake.',
      'The Crown keeps a file on you in a locked drawer, and it is longer than the Admiralty’s maps of the Far Shoals. The Salt Guild sends you a ledger every year, blank, in the hope that you will write something they can tax. The Free Captains have offered to name a cove for you; you have not decided whether to be flattered.',
      'Some mornings the sea is empty and the ledger is even, and you are, briefly, the same person who stepped onto a borrowed deck in a borrowed coat. Then the wind shifts, and there is a new cargo somewhere, and a price nobody has yet been paid.',
    ],
  },
  baron: {
    kicker: 'A Fortune, Fairly Looted',
    text: [
      'The Verge does not exactly respect you, but it does keep your ships in the best berths and your name out of certain customs reports.',
      'There is a house above the harbour now with a view of three seas. The Guild has offered a seat at its long table. The Crown has offered a pardon you no longer need. You weigh both offers the way you weigh any cargo: by what they will fetch on a dark night in Ashfall Cove.',
      'A ship leaves at dawn. You will be on it. You are always on it.',
    ],
  },
  retired: {
    kicker: 'A Captain at Rest',
    text: [
      'You sold the ship to a young trader with too much confidence and, you suspect, the same fever you had at that age.',
      'The ledger balances. The sea does not care; it has its own arithmetic. There is salt in the coat you had tailored and never quite broke in, and when the weather turns, you find yourself at the window without meaning to.',
      'They will not name a cove after you. But somewhere out there is a deckhand who will remember that you paid on time, and that is not nothing.',
    ],
  },
};

export function renderEnding(root, G) {
  const s = G.state;
  if (!s.ending) {
    go('chart');
    return;
  }
  const ending = ENDINGS[s.ending.key] || ENDINGS.retired;
  const rank = rankOf(s);
  const captain = CAPTAINS_BY_ID[s.captainId];
  root.innerHTML = `
  <section class="scene ending-scene">
    <div class="ending-bg"></div>
    <div class="ending-content sail-fade">
      <div class="eyebrow" style="margin-bottom:14px">${escapeHtml(ending.kicker)}</div>
      <h1>${escapeHtml(s.ending.title)}</h1>
      <div class="who" style="font-family:var(--font-prose);font-style:italic;color:var(--brass);font-size:1.2rem;margin-top:10px">${escapeHtml(captain.name)} · ${escapeHtml(rank.name)}</div>
      <div class="rule" style="margin:22px auto;max-width:320px"><span class="rule-diamond"></span></div>
      <p class="prose" style="max-width:620px;margin:0 auto">${escapeHtml(ending.text[0])}</p>
      <p class="prose" style="max-width:620px;margin:12px auto 0">${escapeHtml(ending.text[1])}</p>
      <p class="prose" style="max-width:620px;margin:12px auto 0">${escapeHtml(ending.text[2])}</p>
      <div class="ending-stats">
        <div class="ending-stat"><div class="v">${formatMoney(s.ending.worth)}</div><div class="k">Final Fortune</div></div>
        <div class="ending-stat"><div class="v">${s.day}</div><div class="k">Days Sailed</div></div>
        <div class="ending-stat"><div class="v">${s.stats.battlesWon}</div><div class="k">Battles Won</div></div>
        <div class="ending-stat"><div class="v">${s.stats.quests}</div><div class="k">Errands Done</div></div>
      </div>
      <div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap">
        <button class="btn btn-ghost" data-action="ending-continue">Keep Sailing</button>
        <button class="btn btn-primary" data-action="ending-new">A New Voyage</button>
      </div>
      <p class="tiny muted" style="margin-top:18px">Your log is recorded. The tide, however, has not finished with you.</p>
    </div>
  </section>`;

  defineActions({
    'ending-continue': () => {
      s.ending = null;
      save(true);
      go('chart');
    },
    'ending-new': () => {
      clearSave();
      resetToTitle();
    },
  });
}
