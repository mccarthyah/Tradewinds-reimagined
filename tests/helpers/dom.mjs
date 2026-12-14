// A tiny DOM harness so the UI can be exercised in Node without a browser.
import { Window } from 'happy-dom';

export function makeDom() {
  const window = new Window({ url: 'http://localhost:5173/' });
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.HTMLElement = window.HTMLElement;
  globalThis.customElements = window.customElements;
  globalThis.localStorage = window.localStorage;
  globalThis.location = window.location;
  globalThis.AudioContext = undefined;
  globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  window.scrollTo = () => {};
  document.body.innerHTML = `
    <div id="grain"></div>
    <main id="app"></main>
    <div id="toasts" role="status"></div>
    <div id="modal-root"></div>`;
  return window;
}

export function click(selector) {
  const el = document.querySelector(selector);
  if (!el) throw new Error(`No element for selector ${selector}`);
  el.click();
  return el;
}

export function clickText(text) {
  const els = Array.from(document.querySelectorAll('button, [data-action]'));
  const el = els.find((e) => (e.textContent || '').replace(/\s+/g, ' ').toLowerCase().includes(text.toLowerCase()));
  if (!el) throw new Error(`No clickable element containing “${text}”`);
  el.click();
  return el;
}
