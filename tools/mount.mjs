import { makeDom } from '../tests/helpers/dom.mjs';
makeDom();
const shell = await import('../src/ui/app.js');
console.log('G', shell.G && Object.keys(shell.G));
const app = document.getElementById('app');
shell.G.state = null;
shell.G.screen = 'title';
try { shell.render(); } catch(e) { console.log('ERROR', e.message); }
console.log('len', app.innerHTML.length, 'scene', !!app.querySelector('.title-scene'));
