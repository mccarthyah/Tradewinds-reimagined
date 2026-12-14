// Renders one game screen to a standalone HTML file for screenshotting.
// Usage: node tools/render-screen.mjs <screen> <out.html> [setup-json]
import { makeDom } from '../tests/helpers/dom.mjs';
import { writeFileSync, readFileSync } from 'node:fs';

const [, , screen = 'title', out = '/tmp/screen.html', setup = '{}'] = process.argv;
makeDom();
const shell = await import('../src/ui/app.js');
const reg = await import('../src/ui/registry.js');
const { newGame } = await import('../src/core/state.js');
shell.G.screen = screen === 'title' ? 'title' : 'chart';
if (screen !== 'title') {
  shell.G.state = newGame(JSON.parse(setup).captain || 'mara');
  shell.G.lastMoney = shell.G.state.money;
  if (screen === 'captain') { shell.G.state = null; shell.G.screen = 'captain'; }
  if (screen === 'story') shell.G.screen = 'story';
  if (screen === 'title') shell.G.screen = 'title';
  if (screen === 'chart') shell.G.screen = 'chart';
  if (screen === 'port') shell.G.screen = 'port';
  if (screen === 'market') shell.G.screen = 'market';
  if (screen === 'shipyard') shell.G.screen = 'shipyard';
  if (screen === 'bank') shell.G.screen = 'bank';
  if (screen === 'tavern') shell.G.screen = 'tavern';
  if (screen === 'palace') shell.G.screen = 'palace';
  if (screen === 'career') shell.G.screen = 'career';
  if (screen === 'journal') shell.G.screen = 'journal';
  if (screen === 'battle') {
    const { battleSetup } = await import('../src/core/actions.js');
    shell.G.state.port = 'crescent'; shell.G.state.ship.hull -= 12;
    battleSetup(shell.G.state, 'pirate', 0.8);
    shell.G.screen = 'battle';
  }
  if (screen === 'voyage') {
    const { beginVoyage } = await import('../src/core/actions.js');
    shell.G.state.discovered = ['gullhaven','crescent','tidegate','ketah'];
    beginVoyage(shell.G.state, 'crescent');
    shell.G.screen = 'voyage';
  }
  // seed some state for richer screenshots
  if (['market','port','shipyard','bank','palace','career'].includes(screen)) {
    shell.G.state.cargo = { salt: 12, tea: 6, rum: 3, pearl: 2 };
    shell.G.state.money = 14280;
    shell.G.state.day = 23;
    shell.G.state.rep = { crown: 14, guild: 32, free: -8 };
    shell.G.state.officers = ['gunner','carpenter'];
    shell.G.state.bank = 4200;
    shell.G.state.debt = 1500;
    shell.G.state.heat = 24;
    shell.G.state.morale = 72;
    shell.G.state.stamina = 63;
    shell.G.state.log = [
      { day: 22, text: 'Sold 18 × Salt at Port Crescent for 1,962 cr.', kind: 'trade' },
      { day: 21, text: 'Bought 6 × Tea at Tidegate for 512 cr.', kind: 'trade' },
      { day: 20, text: 'A squall struck the topsails. Hull damaged for 11.', kind: 'bad' },
      { day: 18, text: 'Anchored at Port Crescent (The Serpent’s Bazaar).', kind: 'travel' },
    ];
  }
  if (screen === 'palace') shell.G.state.port = 'gullhaven';
}
shell.render();
await new Promise((r) => setTimeout(r, 60));

// compose a full HTML document with the CSS inlined
const css = ['base','game','screens'].map((f) => readFileSync(`styles/${f}.css`, 'utf8')).join('\n');
const body = document.getElementById('app').innerHTML;
const modal = document.getElementById('modal-root').innerHTML;
writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Cinzel';src:url('file:///home/user/Tradewinds-reimagined/public/fonts/Cinzel-Black.ttf');font-weight:900}
@font-face{font-family:'Cinzel';src:url('file:///home/user/Tradewinds-reimagined/public/fonts/Cinzel-SemiBold.ttf');font-weight:600}
@font-face{font-family:'Cormorant';src:url('file:///home/user/Tradewinds-reimagined/public/fonts/Cormorant-Regular.ttf');font-weight:400}
@font-face{font-family:'Cormorant';src:url('file:///home/user/Tradewinds-reimagined/public/fonts/Cormorant-Medium.ttf');font-weight:500}
@font-face{font-family:'Fell';src:url('file:///home/user/Tradewinds-reimagined/public/fonts/IMFellEnglish-Regular.ttf')}
body{background:#06161b}
${css.replaceAll("url('/art/", "url('file:///home/user/Tradewinds-reimagined/public/art/").replaceAll("url('/fonts/", "url('file:///home/user/Tradewinds-reimagined/public/fonts/")}
</style></head><body><div id="app">${body}</div><div id="modal-root">${modal}</div></body></html>`);
console.log('wrote', out, body.length);
