import { writeFileSync } from 'node:fs';
import { Resvg } from '/tmp/rs/node_modules/@resvg/resvg-js/index.js';
const { chartSvg, shipSilhouette } = await import('../src/art/svg.js');
const { PORTS } = await import('../src/data/ports.js');
const style = `<style>
    .port-label{font-family:serif;font-weight:600;font-size:13px;letter-spacing:1.5px;fill:#e9dcb9}
    .port-sub{font-family:serif;font-style:italic;font-size:9px;fill:#c8b98f}
    .port-mark .halo{fill:rgba(216,183,104,.07);stroke:#d8b768;stroke-width:1}
    .port-mark.unknown .halo{stroke:#5b6a67;stroke-dasharray:3 4;fill:rgba(0,0,0,0)}
    .port-mark.unknown .dot{fill:#5b6a67}
    .port-mark .dot{fill:#d8b768}
    .port-mark.current .halo{stroke:#e3c887;fill:rgba(216,183,104,.18)}
    .islet{fill:rgba(143,163,155,.1);stroke:rgba(185,154,91,.2)}
    .lane{stroke:rgba(216,183,104,.28);stroke-dasharray:2 6;fill:none}
    .lane.known{stroke:rgba(216,183,104,.5)}
    .chart-caption{font-family:serif;font-size:9px;letter-spacing:3px;fill:rgba(185,154,91,.45)}
  </style>`;
const svg = chartSvg(PORTS, { discovered: ['gullhaven','crescent','tidegate','ketah','stoneharrow'], current: 'gullhaven' })
  .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
  .replace('<defs>', `<defs>${style}`);
writeFileSync('/tmp/chart.png', new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng());
const ids = ['sloop','brig','schooner','frigate','galleon','manowar'];
const ships = ids.map((id,i)=>`<g transform="translate(${20+(i%3)*380},${10+Math.floor(i/3)*130}) scale(2.2)">${shipSilhouette(id,{width:116,color:'#d9c48c'}).replace(/<\/?svg[^>]*>/g,'')}</g>`).join('');
writeFileSync('/tmp/ships.png', new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="280"><rect width="1160" height="280" fill="#0a2028"/>${ships}</svg>`).render().asPng());
console.log('ok');
