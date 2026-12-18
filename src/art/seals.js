// Three silhouettes keep allegiances readable even without faction colours.
export const factionSeals = {
  crown: ['#c9a227', 'M10 8h44v24q0 16-22 26Q10 48 10 32Z',
    '<path d="m17 23 8 6 7-12 7 12 8-6-4 16H21z"/><path d="M21 43h22" fill="none" stroke="#f2e6c9"/>'],
  guild: ['#4f8a8b', 'M32 4 59 32 32 60 5 32Z',
    '<path d="m32 17 10 9-10 9-10-9zM21 29l9 9-9 9-9-9zM43 29l9 9-9 9-9-9z"/>'],
  free: ['#c65f3f', 'M8 12h48L47 32l9 20H8Z',
    '<path d="m29 17 13 20H18z"/><path d="M15 41h33l-7 7H23z"/><path d="M29 17v24" fill="none"/>'],
};

export function factionSeal(id) {
  if (!Object.hasOwn(factionSeals, id)) return '';
  const [color, border, mark] = factionSeals[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64"><path d="${border}" fill="${color}" stroke="#06161b" stroke-width="4" stroke-linejoin="round"/><g fill="#f2e6c9" stroke="#06161b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${mark}</g></svg>`;
}
