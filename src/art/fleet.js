// Ship portraits face right, with their waterline at y=134.
// Each mast specifies position, masthead, full sail width and square sail count.
const fleet = {
  sloop:    [40, 185, 16, '#47bcaf', [[121, 12, 77, 0]]],
  brig:     [30, 194, 21, '#e87b48', [[82, 17, 60, 2], [147, 28, 55, 2]]],
  schooner: [18, 202, 15, '#70bc80', [[93, 11, 61, 0], [151, 25, 49, 0]]],
  frigate:  [18, 203, 21, '#619aca', [[53, 28, 45, 2], [107, 9, 55, 3], [161, 22, 47, 2]]],
  galleon:  [19, 199, 30, '#db8540', [[66, 25, 43, 0], [102, 9, 65, 2], [163, 19, 51, 2]]],
  manowar:  [9, 211, 31, '#ce493b', [[49, 20, 53, 2], [108, 7, 63, 3], [172, 19, 58, 3]]],
  picket:   [49, 173, 13, '#54c4cf', [[110, 31, 51, 0]]],
  ketch:    [35, 181, 19, '#d8ae4b', [[68, 49, 32, 0], [126, 18, 59, 2]]],
  barge:    [20, 203, 23, '#91a896', [[122, 52, 79, 1]]],
};
const ink = '#081e28';
const gold = '#efb65d';
const linen = '#ffe8b4';
const shadow = '#cc9356';
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const path = (d, fill, stroke = ink, weight = 1.4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;

function canvas([x, top, width, count], deck, flag, isMain, torn) {
  const y = top + 11;
  const h = deck - y - 4;
  const mast = path(`M${x} ${top}V${deck+4}`, 'none', '#291e19', 3) +
    path(`M${x+1} ${top}V${deck}`, 'none', gold, 0.8) +
    path(`M${x} ${top}q-9 4 -21 0l6 4 -10 4 25-1Z`, flag, ink, 1);
  if (!count) {
    // A gaff with a cut-away foot.
    return mast + `<g transform="translate(${x-3} ${y})">
      ${path(`M0 0L-${width*.7} 18Q-${width*.65} ${h*.58} -${width} ${h-7}L${torn ? `-5 ${h-13} -15 ${h-7} -9 ${h-18} 0 ${h-26}` : `0 ${h}`}Z`, linen)}
      ${path(`M-1 1L-${width*.7} 18Q-${width*.65} ${h*.58} -${width} ${h-7}Q-${width*.48} ${h*.55} -${width*.58} 21Z`, shadow, 'none')}
      ${path(`M-4 12L-${width*.55} 27M-4 ${h-7}L-${width*.77} ${h-12}M-12 9Q-10 30-16 ${h-8}`, 'none', shadow, 1)}
      ${path(`M-4 4L-${width*.65} 20L-${width*.62} 26L-4 10Z`, flag, 'none')}
    </g>`;
  }
  return mast + repeat(count, i => {
    const w = width * (1 - (count-i-1)*0.16) / 2;
    const height = h / count - 2;
    return `<g transform="translate(${x} ${y + i*h/count})">
      ${path(`M-${w} 0H${w}`, 'none', ink, 3)}
      ${path(`M-${w-3} 0H${w-3}Q${w+4} ${height/2} ${w} ${height}Q0 ${height-5} ${torn ? `5 ${height-2}L2 ${height*.38} -6 ${height*.8} -11 ${height*.56} -${w} ${height}` : `-${w} ${height}`}Q-${w-6} ${height/2} -${w-3} 0Z`, linen)}
      ${path(`M-${w-3} 1Q-${w-6} ${height/2} -${w-1} ${height-1}Q0 ${height-6} ${w-1} ${height-1}Q-${w-5} ${height*.61} -${w-3} 1Z`, shadow, 'none')}
      ${repeat(3, j => path(`M${(j-1)*w*.43} 1q4 ${height/2} 0 ${height-5}`, 'none', '#dfb77c', .8))}
      ${i === 0 ? path(`M-${w-2} 3H${w-3}l1 4H-${w-3}Z`, flag, 'none') : ''}
      ${isMain && i === count-1 ? path('M0 4l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z',flag,'none') : ''}
    </g>`;
  });
}

export function vessel(id, width = 220, pennant, torn = false) {
  if (!Object.hasOwn(fleet, id)) return '';
  const [stern, bow, depth, livery, masts] = fleet[id];
  const trim = pennant || livery;
  const deck = 134 - depth;
  const [front, high] = masts.at(-1);
  const raised = depth > 22 ? 13 : 6;
  const ports = Math.floor((bow - stern - 45) / 12);
  const wake = 'M4 134q15-3 31 0t32 0h117l28-5-7 5 25-1-34 4H51ZM63 141h65l-40 2ZM147 140h37l-18 2Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="vessel" width="${width}" height="${width*.6}" viewBox="0 0 240 144" stroke-linejoin="round" aria-hidden="true">
    ${path(wake,'#78b9b3','none')}
    ${path(`M${stern} ${deck-5}L${masts.map(([x,y])=> `${x} ${y+6}`).join(' ')}L${bow+21} ${deck-15}L${bow-4} ${deck}`,'none','#e6c387',1)}
    ${path(`M${front+4} ${high+20}L${bow+13} ${deck-14}L${front+8} ${deck-5}Q${front+20} ${deck-24} ${front+4} ${high+20}Z`,linen)}
    ${path(`M${front+14} ${high+35}L${bow+3} ${deck-15}L${front+14} ${deck-8}L${bow-9} ${deck-18}Z`,shadow,'none')}
    ${masts.map(m=>canvas(m,deck,trim,m[1] === Math.min(...masts.map(a=>a[1])),torn)).join('')}
    ${path(`M${bow-15} ${deck+3}l39-20`,'none',gold,2.4)}
    ${path(`M${stern} ${deck-raised}h28l7 ${raised}H${bow-26}l6-5h25q-8 ${depth} -31 ${depth+5}H${stern+24}Q${stern} 123 ${stern} ${deck-raised}Z`,'#442622',ink,2)}
    ${path(`M${stern+1} ${deck-raised}h27l7 ${raised}H${bow-26}l6-5h24l-5 8Q118 ${deck+12} ${stern+3} ${deck+3}Z`,trim,ink,1)}
    ${path(`M${stern+4} ${deck+4}Q120 ${deck+14} ${bow} ${deck+3}L${bow-8} ${deck+10}Q120 ${deck+21} ${stern+9} ${deck+11}Z`,'#b36c36',gold,1)}
    ${repeat(ports,i=>`<rect x="${stern+22+i*12}" y="${deck+6+3*Math.sin(Math.PI*i/ports)}" width="6" height="5" fill="${ink}"/>`)}
    ${repeat(4,i=>`<rect x="${stern+4+i*6}" y="${deck-raised+2}" width="4" height="${raised-1}" fill="#ffe09b" stroke="${ink}"/>`)}
    ${depth>22 ? path(`M${stern+15} 125Q120 134 ${bow-15} 122`,'none',gold,2) : ''}
    ${path(`M${stern+18} 133H${bow-22}l16-5-8 6H${stern+20}Z`,'#ffecc6','none')}
  </svg>`;
}
