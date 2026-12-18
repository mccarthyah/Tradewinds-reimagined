// A single chart plate for both engines. Positions are in normalized port space.
import { landmark } from './landmarks.js';
import { hashString, mulberry32 } from '../core/rng.js';

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const palettes = [
  ['#427665', '#285854'],
  ['#6e7770', '#394c52'],
  ['#76915e', '#396455'],
];

function island(key, x, y, rx, ry, type) {
  const rng = mulberry32(hashString(key));
  const [land, shade] = palettes[type];
  const n = rx > 30 ? 48 : 18;
  const coast = 'M' + repeat(n, i => {
    const a = i * Math.PI * 2 / n;
    const r = .84 + rng()*.26 + Math.sin(3*a+rx)*.13 + Math.sin(7*a+ry)*.08;
    return `${Math.round(Math.cos(a)*rx*r)},${Math.round(Math.sin(a)*ry*r)} `;
  }) + 'Z';
  const feature = rx > 30 ? `<g transform="scale(${Math.min(rx/55, .86)})">${landmark(key)}</g>` : '';
  return `<g transform="translate(${x} ${y})" stroke-linejoin="round">
    <path d="${coast}" stroke="#326f76" stroke-width="16" fill="none" opacity=".4"/>
    <path d="${coast}" stroke="#48918a" stroke-width="8" fill="none" opacity=".65"/>
    <path d="${coast}" stroke="#d2b679" stroke-width="2.5" fill="${land}"/>
    <path d="${coast}" transform="scale(.82 .78)" fill="${shade}" opacity=".5"/>
    ${feature}
  </g>`;
}

// Leave a bay on the seaward side of every marker.
const coasts = {
  gullhaven: [-30,-20,55,37,0], crescent: [28,-25,54,32,2],
  tidegate: [-22,-15,38,28,0], ashfall: [-23,-22,45,38,1],
  stoneharrow: [-22,-31,47,41,1], ironhold: [-34,-26,62,44,1],
  kelpwick: [-12,-20,39,25,0], verdant: [36,-21,66,40,2],
  spicereach: [-33,-25,63,34,2], pelican: [-36,-19,54,26,0],
  silvershoal: [12,-20,37,24,1], ketah: [24,-16,43,26,2],
};

export function atlas(ports, width = 1500, height = 930) {
  const rng = mulberry32(1721);
  const plates = ports.map(p => {
    const [dx,dy,rx,ry,type] = coasts[p.id];
    const x = Math.round(p.x*1000) + dx;
    const y = Math.round(p.y*620) + dy;
    return island(p.id,x,y,rx,ry,type) + repeat(2, i =>
      island(p.id+i,Math.max(23,Math.min(977,x + (i ? 1 : -1)*(rx+13))),y + (i ? -11 : 19), 7+rng()*7, 4+rng()*4,type));
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="${width}" height="${height}" preserveAspectRatio="none">
    <defs><linearGradient id="depth" x2="0" y2="1"><stop stop-color="#14454e"/><stop offset="1" stop-color="#07202c"/></linearGradient></defs>
    <rect width="1000" height="620" fill="url(#depth)"/>
    <path stroke="#a5cbba" opacity=".09" fill="none" d="${repeat(18,i=>`M${i*60} 0v620M0 ${i*60}h1000`)}"/>
    <path stroke="#99c6ba" opacity=".22" fill="none" d="${repeat(190,()=>`M${Math.floor(rng()*995)} ${Math.floor(rng()*618)}q4-3 8 0t8 0`)}"/>
    <path stroke="#c5b880" opacity=".09" fill="none" d="${repeat(16,i=>`M480 325l${Math.round(Math.cos(i*Math.PI/8)*720)} ${Math.round(Math.sin(i*Math.PI/8)*720)}`)}"/>
    ${plates.join('')}
  </svg>`;
}
