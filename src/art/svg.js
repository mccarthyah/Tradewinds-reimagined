// Procedural ink-and-wash SVG art. Everything here is drawn from scratch.
// Keep it cheap: returns SVG strings for inline use.

const ink = '#0d1a1c';

export function goodIcon(glyph, { size = 18, color = 'currentColor' } = {}) {
  const s = size;
  const p = {
    salt: `<path d="M4 14h12M5 14l1-4h8l1 4M7 10l1-2h4l1 2" />`,
    grain: `<path d="M12 4v14M8 7c2 0 4 2 4 4M16 7c-2 0-4 2-4 4M8 11c2 0 4 2 4 4M16 11c-2 0-4 2-4 4" />`,
    leaf: `<path d="M5 17c0-7 5-12 13-12 0 8-5 13-13 12Z" /><path d="M8 14c2-4 5-6 8-7" />`,
    thread: `<path d="M5 6c4-3 10 3 14 0M5 12c4-3 10 3 14 0M5 18c4-3 10 3 14 0" />`,
    bottle: `<path d="M10 3h4v3l2 4v8a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8l2-4V3Z" /><path d="M8 14h8" />`,
    pepper: `<path d="M14 4c3 0 5 2 5 5 0 5-4 10-9 10-2 0-3-2-2-4 2 0 4-2 5-5 .6-2 0-4 1-6Z" /><path d="M14 4c0-1 .5-2 2-2" />`,
    tusk: `<path d="M7 3c6 1 10 6 10 13 0 3-2 5-5 5 2-3 2-6 0-10-1.6-3.4-4-5-8-5-.6 0-1-.2-1-.8 0-.7.5-1 1.2-1C5.6 3.4 6.3 3.2 7 3Z" />`,
    keg: `<path d="M7 4h10l-1 3h-8L7 4Zm-1 4h12v2h1v4h-1v2H6v-2H5v-4h1V8Z" /><path d="M9 8v6M15 8v6" />`,
    rope: `<circle cx="9" cy="10" r="5" /><circle cx="9" cy="10" r="2" /><path d="M13 14c2 1 4 2 6 4" />`,
    relic: `<path d="M12 3l3 4 4 1-2 4 2 4-4 1-3 4-3-4-4-1 2-4-2-4 4-1 3-4Z" />`,
    pod: `<path d="M12 4c5 2 6 9 2 15-2 3-5 2-6 0C6 13 7 6 12 4Z" /><path d="M12 6v12" />`,
    pearl: `<circle cx="12" cy="12" r="6" /><path d="M9 10c0-1 1-2 2-2" />`,
  }[glyph] || `<circle cx="12" cy="12" r="6" />`;
  return `<svg class="good-icon" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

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
export function shipSilhouette(id, { width = 220, color = '#d9c48c' } = {}) {
  const art = {
    sloop: { hull: 'M18 44c9 6 40 8 58 3l-5 8c-12 3-34 3-45-1l-8-10Z', sails: 'M46 44 52 16l18 28Z', jib: 'M44 30 30 14l3 16Z', masts: 'M50 44V12M72 44V36' },
    brig: { hull: 'M8 42c14 8 56 10 82 3l-7 11c-18 4-46 3-60-2L8 42Z', sails: 'M34 42 40 12l22 30ZM64 42l4-22 20 22Z', jib: 'M38 22 22 10l4 12Z', masts: 'M40 42V10M68 42V18' },
    schooner: { hull: 'M10 43c13 7 58 8 79 2l-6 10c-17 4-44 3-58-2L10 43Z', sails: 'M32 43 42 12l24 31ZM70 43 74 18l20 25Z', jib: 'M42 24 26 10l3 14Z', masts: 'M42 43V10M76 43V16' },
    frigate: { hull: 'M6 40c17 9 66 11 92 3l-8 13c-21 6-52 5-68-2L6 40Z', sails: 'M28 40 34 8l26 32ZM60 40 66 12l26 28ZM86 40l4-14 10 14Z', jib: 'M32 20 14 6l4 14Z', masts: 'M34 40V6M66 40V10M94 40V24' },
    galleon: { hull: 'M4 38c20 11 70 13 98 4l-9 16c-23 7-56 6-72-2L4 38Z', sails: 'M22 38 28 6l26 32ZM54 38 60 10l28 28ZM84 38l4-12 8 12Z', jib: 'M26 18 8 4l4 14Z', masts: 'M28 38V4M60 38V8M90 38V22' },
    manowar: { hull: 'M2 36c23 13 76 15 108 4l-10 18c-25 8-62 6-80-2L2 36Z', sails: 'M18 36 24 2l28 34ZM50 36 56 4l30 32ZM84 36l4-14 10 14Z', jib: 'M22 14 2 0l4 14Z', masts: 'M24 36V0M56 36V2M88 36V20' },
  }[id];
  if (!art) return '';
  const mastXs = [...art.masts.matchAll(/M(\d+)/g)].map((m) => Number(m[1]));
  return `<svg viewBox="0 0 116 62" width="${width}" height="${width * 0.535}" aria-hidden="true">
    <g fill="none" stroke="${color}" stroke-width="1.1" stroke-linecap="round" opacity=".9">
      <path d="${art.masts}"/>
      <path d="M6 52c18 3 32-2 52 0s34 3 52 0" opacity=".4"/>
    </g>
    <g fill="${color}" stroke="${color}" stroke-width="0.6" stroke-linejoin="round">
      <path d="${art.hull}"/>
      <path d="${art.sails}" fill-opacity=".5"/>
      <path d="${art.jib}" fill-opacity=".32"/>
    </g>
    <g fill="${color}" stroke="none">
      ${mastXs.map((x) => `<circle cx="${x}" cy="5" r="1.3"/>`).join('')}
    </g>
  </svg>`;
}

// The chart: a procedurally drawn map of the Coral Verge.
// Sea lanes are quadratic curves; ports are drawn as little harbour marks.
export function chartSvg(ports, {
  width = 1000,
  height = 620,
  discovered = [],
  current = null,
  portrait = false,
} = {}) {
  const styles = portrait ? `
    <style>
      .port-label { font-size: 35px; letter-spacing: 2px; }
      .port-sub { font-size: 22px; }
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

  const isles = [
    // small decorative atolls (deterministic)
    [120, 120, 34, 18], [300, 90, 22, 12], [520, 120, 40, 20], [700, 60, 26, 14],
    [880, 150, 30, 16], [80, 420, 30, 14], [250, 480, 18, 10], [430, 560, 34, 16],
    [640, 300, 16, 9], [820, 420, 26, 12], [960, 340, 18, 9], [520, 470, 22, 10],
    [180, 300, 24, 11], [730, 760, 20, 10], [390, 700, 26, 12],
  ];

  const isleMarkup = isles
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="islet" />`)
    .join('');

  const marks = ports
    .map((p) => {
      const [x, y] = at(p);
      const known = discovered.includes(p.id);
      const cls = `port-mark ${known ? 'known' : 'unknown'} ${p.id === current ? 'current' : ''} ${p.faction}`;
      return `<g class="${cls}" data-action="chart-select" data-port="${p.id}" tabindex="0" role="button" aria-label="${known ? p.name : 'Unsurveyed waters'}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle r="15" class="halo" />
        <circle r="4" class="dot" />
        <path class="anchor" d="M-7 6 7 6M0 2v9M-4 5c0 3 4 4 4 4s4-1 4-4" />
        <text y="-14" text-anchor="middle" class="port-label">${known ? p.name : '· · ·'}</text>
        <text y="32" text-anchor="middle" class="port-sub">${known ? p.epithet : 'unsurveyed'}</text>
      </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" preserveAspectRatio="xMidYMid meet" aria-label="Chart of the Coral Verge">
    ${styles}
    <defs>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#123a40"/>
        <stop offset=".5" stop-color="#0d2c34"/>
        <stop offset="1" stop-color="#081f27"/>
      </linearGradient>
      <radialGradient id="glow" cx=".5" cy=".35" r=".75">
        <stop offset="0" stop-color="#f3dcaa" stop-opacity=".08"/>
        <stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <filter id="roughen"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
      <pattern id="waves" width="120" height="46" patternUnits="userSpaceOnUse">
        <path d="M0 23c20-8 40 8 60 0s40 8 60 0" fill="none" stroke="#7fb0ad" stroke-opacity=".055" stroke-width="1.2"/>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#sea)"/>
    <rect width="${width}" height="${height}" fill="url(#waves)"/>
    <rect width="${width}" height="${height}" fill="url(#glow)"/>
    ${isleMarkup}
    <g filter="url(#roughen)" stroke="none">
      ${lanes.join('')}
    </g>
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
