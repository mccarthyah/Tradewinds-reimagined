import { vessel } from './fleet.js';
import { landmark } from './landmarks.js';
import { hashString, mulberry32 } from '../core/rng.js';

// Scenery uses its own stream. Returning to town never rerolls a voyage.
export function harbourSvg(port, day, hull = 'sloop') {
  const seed = hashString(port.id);
  const rand = mulberry32(seed);
  const [sky, haze, sun, water] = [
    ['#215970', '#ffc28a', '#ffe5a2', '#276977'],
    ['#101d39', '#875b70', '#fae7bf', '#243858'],
    ['#16667e', '#ffdeb0', '#fff8d2', '#28858a'],
  ][(seed + day) % 3];
  const accent = { guild: '#54c7af', crown: '#ffcb5a', free: '#ff7852' }[port.faction] || '#ebe3bd';
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const ridge = (base, height) => `M0 130 ${repeat(31, i => `L${40*i} ${base - Math.floor(rand()*height)} `)}V130Z`;
  const peaks = ridge(112, 55);
  const hills = ridge(124, 38);
  const town = repeat(32, i => {
    const x = i < 12 ? i * 33 : 572 + i * 20;
    const h = 14 + Math.floor(rand() * 32);
    const roof = i % 5 === 0 ? 24 : 10;
    return `<g transform="translate(${x} ${126-h})">
      <path d="M-3 0L10 -${roof} 23 0H20V${h}H0V0Z" fill="${i % 3 ? '#153742' : '#1c4750'}"/>
      <path d="M10 -${roof}L23 0H10Z" fill="${accent}" opacity=".4"/>
      <path d="M5 6v5m5-5v5m5-5v5" stroke="#ffd889" stroke-width="2" opacity="${rand().toFixed(2)}"/>
    </g>`;
  });
  const glints = repeat(95, i => `M${Math.floor(rand()*1220)} ${133 + i*19%58}h${5+Math.floor(rand()*37)} `);
  return `<svg class="harbour-view" aria-hidden="true" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="harbour-sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
      <linearGradient id="harbour-tide" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="#092732"/></linearGradient>
    </defs>
    <rect width="1200" height="130" fill="url(#harbour-sky)"/>
    <circle cx="706" cy="68" r="56" fill="${sun}" opacity=".13"/><circle cx="706" cy="68" r="36" fill="${sun}"/>
    <path d="M485 60h164l-62-5-26-8-24 5ZM738 38h250l-65-5-58-8-49 8Z" fill="${sun}" opacity=".32"/>
    <path d="${peaks}" fill="#254154" opacity=".42"/><path d="${hills}" fill="#214453" opacity=".68"/>
    ${town}
    <g transform="translate(988 108) scale(2.1)">${landmark(port.id)}</g>
    <path d="M761 130l30-13 34-2 36-8 61 17v6Z M787 119l7-66h15l8 66Z M787 53h29l-14-13Z" fill="#102f3b"/>
    <path d="M794 61h14l2 17h-18Z" fill="${accent}"/><path d="M793 54h16v6h-16Z" fill="#ffda86"/>
    <circle class="beacon" cx="801" cy="57" r="13" fill="#ffe09a" opacity=".45"/>
    <path d="M815 119h385v12H790Z" fill="#10242c"/>
    <rect y="130" width="1200" height="60" fill="url(#harbour-tide)"/>
    <path d="M676 133h55m-61 5h72m-55 6h42m-69 8h81m-62 9h44m-72 12h102" stroke="${sun}" stroke-width="3" opacity=".55"/>
    <path class="wave-glints" d="${glints}" stroke="#9dded1" opacity=".55" stroke-width="1.5"/>
    <g class="harbour-gulls" fill="none" stroke="#142e38" stroke-width="2">
      <path d="M512 38q8-2 12 5q3-8 13-8M545 32q4-1 8 4q3-5 8-5M542 54q7-2 10 4q4-6 11-7"/>
    </g>
    <g class="harbour-ship"><g transform="translate(503 50)">${vessel(hull, 204)}</g></g>
  </svg>`;
}
