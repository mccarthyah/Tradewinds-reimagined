// Original nautical UI marks. Regenerate with node tools/draw-menu.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
const dir = new URL('../godot/assets/art/menu/', import.meta.url);
mkdirSync(dir, { recursive: true });
const save = (id, width, height, body) => writeFileSync(new URL(`${id}.svg`, dir),
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>\n`);
const icons = {
  chart: 'M16 3l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM16 13v6m-3-3h6',
  port: 'M16 9v18M10 13h12M5 18v4l4-3m18-1v4l-4-3M5 22q11 12 22 0M13 6a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  market: 'M4 12h24L24 5H8zM6 12v14h20V12M10 26v-8h12v8M4 27h24',
  shipyard: 'M4 21h24l-5 7H9zM16 4v17m0-15 8 11h-8M13 9l-6 8h6',
  tavern: 'M7 10h16v16H7zM23 13h4v8h-4M5 27h20M11 14v8m4-8v8m4-8v8M8 10V7q4-5 8 0 4-4 7 0v3',
  palace: 'M4 10 16 4l12 6zM7 12v12m6-12v12m6-12v12m6-12v12M4 26h24M2 29h28',
  career: 'M16 3l4 8 9 1-6 6 2 9-9-4-9 4 2-9-6-6 9-1z',
  journal: 'M16 8Q9 4 3 7v17q7-3 13 1 6-4 13-1V7q-6-3-13 1v17M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1',
  continue: 'M16 4a12 12 0 1 1-10 5M4 4v7h7M13 10l8 6-8 6z',
  new: 'M4 22h24l-5 6H9zM16 4v18M16 8l9 11H7zM16 4l8 1-8 3',
  back: 'M26 16H6m8-8-8 8 8 8',
  menu: 'M5 8h22M5 16h22M5 24h22',
  settings: 'M5 8h22M5 16h22M5 24h22M11 5v6M21 13v6M14 21v6',
  help: 'M3 16a13 13 0 1 0 26 0 13 13 0 0 0-26 0M12 11q0-4 4-4t4 4q0 3-4 5v3m0 4v1',
  credits: 'M8 4h16v24H8zM11 9h10m-10 5h10m-10 5h5m3 4 2 2 4-4',
};
for (const [id, path] of Object.entries(icons)) {
  save(id, 32, 32, `<path d="${path}" fill="none" stroke="#0a2027" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#f2d799" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
}
const palette = {
  normal: ['244c50', '102b34', '9b7844'], hover: ['376367', '163942', 'e0bd76'],
  pressed: ['674c2e', '292b26', 'd8b768'], primary: ['536348', '203e3d', 'efce82'],
  'primary-hover': ['687457', '2b5048', 'ffe4a4'],
};
for (const [id, [top, bot, rim]] of Object.entries(palette)) {
  save(`plate-${id}`, 48, 48, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#${top}"/><stop offset="1" stop-color="#${bot}"/></linearGradient></defs><path d="M8 1h32l7 7v32l-7 7H8l-7-7V8z" fill="url(#g)" stroke="#${rim}" stroke-width="2"/><path d="M10 5h28l5 5v28l-5 5H10l-5-5V10z" fill="none" stroke="#${rim}" opacity=".45"/><path d="m5 10 5-5m28 0 5 5m0 28-5 5m-28 0-5-5" stroke="#f2d799" stroke-width="1.5"/>`);
}
save('emblem', 192, 192, '<circle cx="96" cy="96" r="87" fill="#102e36" stroke="#d8b768" stroke-width="4"/><circle cx="96" cy="96" r="73" fill="none" stroke="#6f9a8d" stroke-width="2" stroke-dasharray="2 5"/><path d="M96 27l12 55 57 14-57 12-12 57-12-57-57-12 57-14z" fill="#d8b768" stroke="#06161b" stroke-width="4"/><path d="M96 35v61l-59 0 49-11zM96 96h59l-49 11-10 50z" fill="#f2e6c9"/><circle cx="96" cy="96" r="10" fill="#c65f3f" stroke="#102e36" stroke-width="3"/>');
