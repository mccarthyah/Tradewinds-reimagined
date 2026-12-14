import { makeDom } from '../tests/helpers/dom.mjs';
makeDom();
const appJs = await import('../src/ui/app.js');
appJs.boot();
appJs.render();
await new Promise(r => setTimeout(r, 50));
const app = document.getElementById('app');
console.log('html length', app.innerHTML.length);
console.log('title rendered:', !!app.querySelector('.title-scene'));
