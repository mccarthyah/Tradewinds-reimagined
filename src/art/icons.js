// Small line icons for the interface. All hand-authored SVG.
const wrap = (body, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;

export const ICONS = {
  compass: wrap(`<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5Z"/>`),
  map: wrap(`<path d="M3 6.5 8.5 4l7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20Z"/><path d="M8.5 4v13.5M15.5 6.5V20"/>`),
  anchor: wrap(`<circle cx="12" cy="5" r="2"/><path d="M12 7v13M5 13c0 4 3.5 6 7 6s7-2 7-6M8 11H4M20 11h-4"/>`),
  coin: wrap(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 9.5h3.8a1.7 1.7 0 0 1 0 3.4H10a1.7 1.7 0 0 0 0 3.4h4.4"/>`),
  ship: wrap(`<path d="M4 15c2.5 2 13 2 16 0l-2 4c-3.5 1.4-9 1.4-12 0Z"/><path d="M12 4v9M12 4 6 12h6M12 6l4 6h-4"/>`),
  scroll: wrap(`<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6"/><path d="M6 4a2 2 0 0 0 0 4h11M9 11h6M9 14.5h6"/>`),
  book: wrap(`<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 5.5v15M8 7h8M8 10h6"/>`),
  tankard: wrap(`<path d="M5 6h11v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><path d="M16 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M5 6l1-2h9l1 2M8 10v5M12 10v5"/>`),
  crown: wrap(`<path d="M4 17h16l1-9-5 3-4-6-4 6-5-3Z"/><path d="M6 20h12"/>`),
  scales: wrap(`<path d="M12 4v16M7 20h10M4 8h16"/><path d="M6 8 3 14a3 3 0 0 0 6 0ZM18 8l-3 6a3 3 0 0 0 6 0Z"/>`),
  key: wrap(`<circle cx="8" cy="8" r="3.5"/><path d="M10.5 10.5 20 20M17 17l2-2M14.5 14.5 16.5 16.5"/>`),
  hourglass: wrap(`<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>`),
  gear: wrap(`<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.5 7l2.5 1.5M17 15.5l2.5 1.5M4.5 17 7 15.5M17 8.5 19.5 7M2.5 12h3M18.5 12h3"/>`),
  help: wrap(`<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2-2.5 3.8"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>`),
  soundOn: wrap(`<path d="M4 9.5h3L12 6v12l-5-3.5H4Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>`),
  soundOff: wrap(`<path d="M4 9.5h3L12 6v12l-5-3.5H4Z"/><path d="m16.5 9.5 4 5M20.5 9.5l-4 5"/>`),
  close: wrap(`<path d="M6 6l12 12M18 6 6 18"/>`),
  arrow: wrap(`<path d="M4 12h16M14 6l6 6-6 6"/>`),
  sale: wrap(`<path d="M4 12 12 4h8v8l-8 8Z"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/>`),
  crew: wrap(`<circle cx="9" cy="8" r="2.6"/><path d="M4 20c0-3 2.2-5 5-5s5 2 5 5"/><circle cx="17" cy="9" r="2"/><path d="M15 14.6c2.6 0 5 1.6 5 4.4"/>`),
  warning: wrap(`<path d="M12 3 2.8 20h18.4Z"/><path d="M12 9.5v5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>`),
  skull: wrap(`<path d="M12 3c4.5 0 7 3 7 6.5 0 2-1 3.2-1 5V17H6v-2.5c0-1.8-1-3-1-5C5 6 7.5 3 12 3Z"/><circle cx="9.3" cy="9.5" r="1.3"/><circle cx="14.7" cy="9.5" r="1.3"/><path d="M10 14h4M10.5 17v3M13.5 17v3"/>`),
  chest: wrap(`<path d="M4 10h16v9H4Z"/><path d="M4 10V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M4 13h16M12 10v6"/>`),
  moon: wrap(`<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>`),
};

export function icon(name, cls = '') {
  return `<span class="i ${cls}" aria-hidden="true">${ICONS[name] || ICONS.compass}</span>`;
}
