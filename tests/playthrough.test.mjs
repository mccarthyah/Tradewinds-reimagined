// End-to-end-ish smoke test: drives the real UI with a DOM shim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDom } from './helpers/dom.mjs';

const win = makeDom();
const shell = await import('../src/ui/app.js');
const { ACTIONS } = await import('../src/ui/registry.js');

shell.G.screen = 'title';
shell.render();

async function click(sel) {
  const el = document.querySelector(sel);
  assert.ok(el, `selector ${sel}`);
  el.click();
  return el;
}
async function clickText(txt) {
  const els = [...document.querySelectorAll('button')];
  const el = els.find((e) => e.textContent.toLowerCase().includes(txt.toLowerCase()));
  assert.ok(el, `button "${txt}"`);
  el.click();
  return el;
}
const G = shell.G;

test('title screen renders', () => {
  assert.ok(document.querySelector('.title-scene'));
  assert.match(document.querySelector('.title-content h1').textContent, /TRADEWINDS/);
});

test('new voyage → captain select', () => {
  click('[data-action="title-new"]');
  assert.ok(document.querySelector('.captain-grid'));
  assert.equal(document.querySelectorAll('.captain-card').length, 3);
});

test('choose captain → story → chart', async () => {
  click('[data-action="choose-captain"][data-id="mara"]');
  assert.equal(G.screen, 'story');
  assert.ok(G.state);
  assert.ok(document.querySelector('.story-text'));
  await clickText('Set Sail');
  assert.equal(G.screen, 'chart');
  assert.ok(document.querySelector('.chart-svg'));
  
});

test('chart has 12 ports and selectable destination', () => {
  assert.equal(document.querySelectorAll('.port-mark').length, 12);
  // select Port Crescent
  const mark = [...document.querySelectorAll('.port-mark')].find((m) => m.textContent.includes('Port Crescent'));
  assert.ok(mark);
  // trigger the delegated handler manually
  ACTIONS['chart-select']({ port: 'crescent' });
  assert.ok(document.querySelector('.chart-selected'));
});

test('sailing to another port resolves a voyage', async () => {
  G.state.rng = 12345;
  G.state.discovered = ['gullhaven', 'crescent', 'tidegate', 'ketah'];
  ACTIONS.sail({ port: 'crescent' });
  assert.equal(G.screen, 'voyage');
  // click continue through any encounter
  let guard = 0;
  while (G.screen !== 'port' && guard++ < 8) {
    if (G.screen === 'voyage') {
      const btns = [...document.querySelectorAll('[data-action="voyage-continue"]')];
      assert.ok(btns.length, 'voyage continue button');
      btns[0].click();
    } else if (G.screen === 'encounter') {
      const choices = document.querySelectorAll('.modal-choice');
      if (choices.length) choices[0].click();
      else await clickText('Make Harbour');
    } else if (G.screen === 'battle') {
      break;
    } else {
      break;
    }
  }
  assert.ok(guard < 8, 'voyage should resolve');
  assert.ok(['port', 'battle'].includes(G.screen), `ended on ${G.screen}`);
});

test('market buys and sells', () => {
  ACTIONS.goto({ screen: 'market' });
  assert.equal(G.screen, 'market');
  const before = G.state.money;
  ACTIONS.buy({ good: 'salt' });
  assert.ok(G.state.money < before, 'buying spends money');
  const held = G.state.cargo.salt;
  assert.ok(held > 0);
  ACTIONS['sell-max']({ good: 'salt' });
  assert.equal(G.state.cargo.salt, undefined);
});

test('shipyard renders every ship', () => {
  ACTIONS.goto({ screen: 'shipyard' });
  assert.ok(document.querySelector('.ship-cards'));
  assert.ok(document.querySelectorAll('.ship-card').length >= 6);
});

test('bank deposits and withdraws', async () => {
  ACTIONS.goto({ screen: 'bank' });
  const m0 = G.state.money;
  const res = (await import('../src/core/actions.js')).bankDeposit(G.state, 500);
  assert.ok(res.ok);
  assert.equal(G.state.money, m0 - 500);
  (await import('../src/core/actions.js')).bankWithdraw(G.state, 500);
  assert.equal(G.state.money, m0);
});

test('tavern renders officers and rumours', async () => {
  ACTIONS.goto({ screen: 'tavern' });
  assert.ok(document.querySelectorAll('.officer-card').length >= 6);
  const res = (await import('../src/core/actions.js')).hireOfficer(G.state, 'gunner');
  if (G.state.money < 1100) {
    G.state.money += 2000;
  }
  const ok = (await import('../src/core/actions.js')).hireOfficer(G.state, 'gunner');
  assert.ok(ok.ok || G.state.officers.includes('gunner'));
});

test('palace offers errands', () => {
  G.state.port = 'gullhaven';
  ACTIONS.goto({ screen: 'palace' });
  assert.ok(document.querySelector('.letter-list') || document.querySelector('.quest-card'));
});

test('journal renders the log', () => {
  ACTIONS.goto({ screen: 'journal' });
  assert.ok(document.querySelector('.journal-list'));
});

test('career ledger renders', () => {
  ACTIONS.goto({ screen: 'career' });
  assert.ok(document.querySelector('.ledger-grid'));
});

test('save & load round-trips', () => {
  shell.save(true);
  assert.ok(localStorage.getItem('tradewinds-reimagined:save:v1'));
  shell.G.state = null;
  assert.ok(shell.loadGame());
  assert.ok(shell.G.state.captain.name.includes('Mara'));
});

test('battle flow resolves', async () => {
  const { battleSetup, battleAction } = await import('../src/core/actions.js');
  G.state.ship.hull = G.state.ship.maxHull;
  battleSetup(G.state, 'pirate', 0.5);
  assert.ok(G.state.battle);
  let guard = 0;
  while (G.state.battle && !G.state.battle.over && guard++ < 30) {
    battleAction(G.state, 'broadside');
  }
  assert.ok(guard < 30);
  assert.ok(['victory', 'defeat', 'drawn', 'surrender'].includes(G.state.lastBattle.result));
});
