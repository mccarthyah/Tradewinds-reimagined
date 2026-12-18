// Procedural ink-and-wash SVG art. Everything here is drawn from scratch.
// Keep it cheap: returns SVG strings for inline use.

import { atlas } from './atlas.js';
import { vessel } from './fleet.js';

export { goodIcon } from './cargo.js';

export function compassRose({ size = 120, color = '#b99a5b', opacity = 0.35 } = {}) {
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="0.8" opacity="${opacity}" aria-hidden="true">
    <circle cx="60" cy="60" r="52" />
    <circle cx="60" cy="60" r="38" stroke-dasharray="2 4" />
    <path d="M60 8 66 54 112 60 66 66 60 112 54 66 8 60 54 54Z" fill="${color}" fill-opacity="0.12" />
    <path d="M34 34 54 54M86 34 66 54M86 86 66 66M34 86 54 66" />
    <text x="60" y="6" text-anchor="middle" font-size="7" fill="${color}" stroke="none" font-family="Cinzel, serif">N</text>
  </svg>`;
}

// Ship silhouette for the shipyard and the horizon.
export function shipSilhouette(id, { width = 220, pennant } = {}) {
  return vessel(id, width, pennant);
}

// The chart: a procedurally drawn map of the Coral Verge.
// Sea lanes are quadratic curves; ports are drawn as little harbour marks.
export function chartSvg(ports, {
  width = 1000,
  height = 620,
  discovered = [],
  current = null,
  selected = null,
  portrait = false,
} = {}) {
  const styles = portrait ? `
    <style>
      .port-label { font-size: 25px; letter-spacing: 0; }
      .chart-caption { font-size: 19px; letter-spacing: 4px; }
    </style>` : '';
  const at = (p) => [p.x * width, p.y * height];
  const byId = Object.fromEntries(ports.map((p) => [p.id, p]));
  const lanes = [];
  const drawn = new Set();
  for (const p of ports) {
    for (const q of ports) {
      if (p.id >= q.id) continue;
      const [x1, y1] = at(p);
      const [x2, y2] = at(q);
      const d = Math.hypot(x2 - x1, y2 - y1);
      if (d > Math.min(width, height) * 0.44) continue;
      const key = [p.id, q.id].join('-');
      if (drawn.has(key)) continue;
      drawn.add(key);
      const mx = (x1 + x2) / 2 + (y1 - y2) * 0.14;
      const my = (y1 + y2) / 2 + (x2 - x1) * 0.09;
      const bothKnown = discovered.includes(p.id) && discovered.includes(q.id);
      lanes.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="lane ${bothKnown ? 'known' : ''}" />`);
    }
  }

  const route = current && selected && selected !== current && byId[current] && byId[selected]
    ? `<path d="M${at(byId[current]).join(' ')}L${at(byId[selected]).join(' ')}" stroke="#ffda84" stroke-dasharray="7 5" stroke-width="3" fill="none"/>` : '';
  const plate = atlas(ports, '100%', '100%');

  const marks = ports
    .map((p) => {
      const [x, y] = at(p);
      const known = discovered.includes(p.id);
      const cls = `port-mark ${known ? 'known' : 'unknown'} ${p.id === current ? 'current' : ''} ${p.id === selected ? 'selected' : ''} ${p.faction}`;
      return `<g class="${cls}" data-action="chart-select" data-port="${p.id}" tabindex="0" role="button" aria-label="${known ? p.name : 'Unsurveyed waters'}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle r="${portrait ? 41 : 23}" fill="transparent"/>
        <circle r="15" class="halo" />
        <circle r="${portrait ? 12 : 7}" stroke="#06161b" stroke-width="2" class="dot" />
        <path class="anchor" d="M-7 6 7 6M0 2v9M-4 5c0 3 4 4 4 4s4-1 4-4" />
        <text y="${portrait ? 43 : 34}" text-anchor="${p.id === 'pelican' || p.id === 'spicereach' ? 'end' : p.x < .1 ? 'start' : 'middle'}" class="port-label">${known ? p.name : '?'}</text>
      </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" preserveAspectRatio="xMidYMid meet" aria-label="Chart of the Coral Verge">
    ${styles}
    ${plate}
    <g stroke="none">${lanes.join('')}</g>
    ${route}
    ${marks}
    <g class="chart-frame">
      <rect x="10" y="10" width="${width - 20}" height="${height - 20}" fill="none" stroke="#b99a5b" stroke-opacity=".28"/>
      <rect x="18" y="18" width="${width - 36}" height="${height - 36}" fill="none" stroke="#b99a5b" stroke-opacity=".12"/>
    </g>
    <text x="${width - 34}" y="${height - 34}" text-anchor="end" class="chart-caption">THE CORAL VERGE · SURVEY OF 1721</text>
  </svg>`;
}

// A tiny pennant for faction identity.
export function pennant(color, { width = 46 } = {}) {
  return `<svg viewBox="0 0 46 28" width="${width}" height="${width * 0.61}" aria-hidden="true"><path d="M2 2h42l-12 12 12 12H2Z" fill="${color}" fill-opacity=".85" stroke="#0d1a1c"/></svg>`;
}

export function portraitFrame(url, { name = '', width = 260 } = {}) {
  return `<figure class="portrait" style="--w:${width}px">
    <div class="portrait-inner"><img src="${url}" alt="Portrait of ${name}" loading="lazy"></div>
    <figcaption>${name}</figcaption>
  </figure>`;
}
