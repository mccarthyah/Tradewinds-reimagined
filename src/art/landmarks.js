// Tiny hand-inked landmarks for both the sea chart and waterfront.
// Coordinates run from (-36,-44) to (36,8), with the quay at y=6.
const line = '#102933';
const gold = '#ffc76b';
const terra = '#d67449';
const sand = '#ebd59e';
const path = (d, fill, stroke = line, w = 1.4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const move = (x, y, scale, art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const row = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
const house = (roof, wall) => path('M-8 6V-6H8V6Z', wall) + path('M-11-6L-2-15 11-6Z', roof) +
  path('M-4 0V-3M1 6V0H4V6', line, line, 2);
const palm = path('M-2 5Q4-13-2-24Q7-16 2 5Z', '#b57e44') +
  path('M0-22Q-8-33-17-18L-5-22Q-14-18-10-9L0-20Q12-10 9-7 13-14 5-21L17-15Q18-25 3-25L11-31Q6-34 0-27Q-6-36-11-32Z', '#67a267');
const tower = path('M-8 6V-21H8V6Z', sand) + path('M-10-21L0-34 10-21Z',terra) +
  path('M0-34V-43L13-40 0-37Z',gold) + path('M-3-11V-16M3-11V-16M-3 5V-3H3V5',line,line,2.3);
const hill = path('M-32 6L-10-26 8-29 31 6Z','#466c51');
const mast = path('M0-29V0H-14L-8 5H9L16-2 0 0Z', '#843d28') + path('M-2-26L-12-6-2-4ZM2-21L12-6 2-5Z',sand);
const roof = (x,y,s) => move(x,y,s,house('#37a29a','#fff3cf'));

const marks = {
  gullhaven: () => path('M-27 6V-10H27V6Z','#cda360') + move(-19,0,.69,tower) + move(18,0,.69,tower) + tower,
  crescent: () => roof(-14,-9,.86) + roof(14,-9,.84) + path('M-10 2V-17Q0-39 10-17V2Z',sand) +
    path('M-11-16Q-11-25 0-31 11-25 11-16Z', '#50b1a4') + roof(-22,0,.92) + roof(-7,0,1) + roof(10,0,.9) + roof(23,0,.8),
  tidegate: () => hill + move(-7,-18,.92,house(terra,sand)) + move(6,-8,.85,house(terra,sand)) +
    path('M-20 4H-9V0H1V-5H11V-9H18V-12H25V4Z', gold),
  ashfall: () => path('M-36 6L-19-13-11-34-3-31 10-34 17-18 35 6Z','#544c50') +
    path('M-36 6L-19-13-11-34-3-31-14-9-9-11-21 6Z', '#b76e49') +
    path('M-10-33L-3-30 9-33M-3-29L-4-21 2-17-2-8','none','#e89654',2.4),
  stoneharrow: () => path('M-26 5V-23H-21V-18H-16V-23H-11V-11H9V-23H15V-18H20V-23H26V5Z', '#a2ac9d') +
    path('M-5 6V-2Q0-10 5-2V6M-19-8V-12M17-8V-12',line,line,3),
  ironhold: () => path('M-22 1L-19-29H-13L-10 1M0 1L3-36H10L13 1M16 0L18-23H24L26 0Z','#ac6747') +
    path('M-29 6V-8L-11-17V-8L7-17V-8L27-17V6Z','#774032') +
    path('M-21 0V-5M-14 0V-5M-2 0V-5M5 0V-5M15 0V-5M22 0V-5','none',gold,3),
  kelpwick: () => move(-13,0,1.12,house('#6d9362',sand)) + move(4,-9,1,house('#79ad79',sand)) +
    move(17,0,1,house('#76a363',sand)),
  verdant: () => hill + path('M-28 3L-15-8H20L28 3Z M-15-10L-10-17H9L17-10Z','#b4b863') +
    move(-17,-5,.88,palm) + move(12,-6,.81,palm),
  spicereach: () => move(-15,0,.87,palm) + move(14,0,.82,palm) + move(0,0,.95,tower),
  pelican: () => path('M-32 2L-19-15 27-18 33 1-13 6Z','#b1d8cd') +
    path('M-24-6L29-9M-9-16L-17 3M9-15L6 3','none','#fff6d3',2) + move(14,-12,.8,house(terra,sand)),
  silvershoal: () => move(-9,0,1.15,mast) + move(16,0,.74,mast) +
    path('M-33 4H-9M-3 6H25M9 1H32','none','#ffe9bd',1.7),
  ketah: () => move(-18,-3,.95,palm) + path('M-25 6V-10H26V6Z', '#bc7e46') +
    row(5,i=>move(i*10-20,0,1,path('M-5-15H5L7-6Q0 0-7-6Z',i%2 ? sand : terra))) +
    path('M-29-16L0-25 29-16Z',gold),
};
export function landmark(id) {
  return marks[id]();
}
export function landmarkSvg(id) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="216" height="156" viewBox="-36 -44 72 52">${landmark(id)}</svg>`;
}
