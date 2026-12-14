// The Coral Verge: twelve ports scattered across three seas.
// All places, factions and persons are invented for this game.
//
// faction values are reputations: negative = hostile, positive = friendly.
// specialty / demand drive the economy (see economy.js).

export const FACTIONS = {
  crown: {
    id: 'crown',
    name: 'The Crown of Aldemar',
    short: 'Crown',
    color: '#c9a227',
    moto: 'Order, tariffs, and the King’s peace.',
  },
  guild: {
    id: 'guild',
    name: 'The Salt Guild',
    short: 'Guild',
    color: '#4f8a8b',
    moto: 'A fair price for everything, and everything for a fair price.',
  },
  free: {
    id: 'free',
    name: 'The Free Captains',
    short: 'Free Captains',
    color: '#c65f3f',
    moto: 'The sea keeps no ledgers.',
  },
  none: {
    id: 'none',
    name: 'Unaligned',
    short: 'Unaligned',
    color: '#9a9078',
    moto: '',
  },
};

export const PORTS = [
  {
    id: 'gullhaven',
    name: 'Gullhaven',
    epithet: 'The Old Anchorage',
    faction: 'crown',
    size: 2,
    x: 0.235,
    y: 0.625,
    sea: 'Verge Sea',
    specialty: 'chandlery',
    demand: ['relics', 'tea'],
    blurb:
      'The capital of the Coral Verge, where the Crown’s customs men count every barrel twice and tax it thrice. Safe harbour, dear victuals.',
    desc: 'Stone quays, the Governor’s palace, and enough clerks to sink a fleet.',
  },
  {
    id: 'crescent',
    name: 'Port Crescent',
    epithet: 'The Serpent’s Bazaar',
    faction: 'guild',
    size: 2,
    x: 0.555,
    y: 0.405,
    sea: 'Verge Sea',
    specialty: 'silk',
    demand: ['salt', 'powder'],
    blurb:
      'A crescent of white houses around a green bay. Silk, spice and contracts change hands here faster than the tide.',
    desc: 'The Salt Guild’s counting houses overlook a bazaar that never quite closes.',
  },
  {
    id: 'tidegate',
    name: 'Tidegate',
    epithet: 'The Lamplit Stair',
    faction: 'guild',
    size: 1,
    x: 0.415,
    y: 0.755,
    sea: 'Verge Sea',
    specialty: 'chandlery',
    demand: ['rum', 'cocoa'],
    blurb:
      'A steep little town of stairs and lanterns. Its rope-walks supply half the rigging on the Verge.',
    desc: 'Quiet, industrious, and full of people who know exactly what your cargo is worth.',
  },
  {
    id: 'ashfall',
    name: 'Ashfall Cove',
    epithet: 'The Black Anchorage',
    faction: 'free',
    size: 1,
    x: 0.085,
    y: 0.795,
    sea: 'Verge Sea',
    specialty: 'powder',
    demand: ['silk', 'pearls'],
    blurb:
      'A lawless cove beneath a burnt-out volcano. No customs, no questions, no refunds.',
    desc: 'Pirate haven. The tavern keeper is also the judge, and the judge is also the hangman.',
  },
  {
    id: 'stoneharrow',
    name: 'Stoneharrow',
    epithet: 'The Cold Quay',
    faction: 'crown',
    size: 1,
    x: 0.145,
    y: 0.255,
    sea: 'Iron Reach',
    specialty: 'salt',
    demand: ['rum', 'pearls'],
    blurb:
      'Grey walls, grey weather, grey people — and the finest salt-works in the northern reach.',
    desc: 'The Crown’s northern garrison. The garrison is, mostly, a customs house with a cannon.',
  },
  {
    id: 'ironhold',
    name: 'Ironhold',
    epithet: 'The Furnace Port',
    faction: 'crown',
    size: 2,
    x: 0.375,
    y: 0.195,
    sea: 'Iron Reach',
    specialty: 'powder',
    demand: ['relics', 'spice'],
    blurb:
      'Foundries and mast-sheds. Ironhold builds the King’s ships, and sells the King’s secrets by night.',
    desc: 'Soot-black docks and a shipyard that never sleeps.',
  },
  {
    id: 'kelpwick',
    name: 'Kelpwick',
    epithet: 'The Misty Bight',
    faction: 'guild',
    size: 1,
    x: 0.585,
    y: 0.185,
    sea: 'Iron Reach',
    specialty: 'rum',
    demand: ['silk', 'ivory'],
    blurb:
      'Seaweed roofs and a distillery in every hollow. The rum is rough; the prices are not.',
    desc: 'A bight of reed-roofed distilleries wrapped in grey mist.',
  },
  {
    id: 'verdant',
    name: 'Verdant Quay',
    epithet: 'The Green Terrace',
    faction: 'guild',
    size: 2,
    x: 0.795,
    y: 0.275,
    sea: 'Iron Reach',
    specialty: 'cocoa',
    demand: ['rice', 'spice'],
    blurb:
      'Terraced groves climb straight off the quay. Cocoa, coffee and a very polite revolution.',
    desc: 'Cocoa groves and coffee terraces above a busy, well-swept harbour.',
  },
  {
    id: 'spicereach',
    name: 'Spice Reach',
    epithet: 'The Furthest Haven',
    faction: 'crown',
    size: 2,
    x: 0.935,
    y: 0.585,
    sea: 'Far Shoals',
    specialty: 'spice',
    demand: ['chandlery', 'tea'],
    blurb:
      'The last Crown port before the open ocean. Pepper, cinnamon and long odds on the voyage home.',
    desc: 'The Far Shoals’ lonely capital: a fort, a church, and a market that smells wonderful.',
  },
  {
    id: 'pelican',
    name: 'Pelican Flats',
    epithet: 'The White Shallows',
    faction: 'guild',
    size: 1,
    x: 0.765,
    y: 0.835,
    sea: 'Far Shoals',
    specialty: 'salt',
    demand: ['cocoa', 'ivory'],
    blurb:
      'Flat salt-pans glitter for miles. Every road here is a plank and every citizen can swim.',
    desc: 'A driftwood town on stilts amid the salt pans.',
  },
  {
    id: 'silvershoal',
    name: 'Silver Shoal',
    epithet: 'The Moon Road',
    faction: 'free',
    size: 1,
    x: 0.895,
    y: 0.865,
    sea: 'Far Shoals',
    specialty: 'pearls',
    demand: ['rice', 'powder'],
    blurb:
      'A reef of pearl divers and wreckers. Everything here is beautiful and half of it is stolen.',
    desc: 'Pearl divers’ huts on a reef that glows at dusk.',
  },
  {
    id: 'ketah',
    name: 'Ketah Bazaar',
    epithet: 'The Warm Wind',
    faction: 'free',
    size: 2,
    x: 0.665,
    y: 0.555,
    sea: 'Verge Sea',
    specialty: 'rice',
    demand: ['chandlery', 'rum'],
    blurb:
      'Rice barges, river traders and no single authority. The Bazaar’s only law is that everyone gets paid.',
    desc: 'A river-mouth market town where the Free Captains have, mostly, stopped fighting.',
  },
];

export const PORTS_BY_ID = Object.fromEntries(PORTS.map((p) => [p.id, p]));

// Office interiors available at every port, keyed to the office id.
export const OFFICES = {
  market: {
    id: 'market',
    name: 'The Public Market',
    blurb: 'Salt, silk, spice and sentiment. Ask what the price is; never ask why.',
    art: 'office-despatch.jpg',
  },
  shipyard: {
    id: 'shipyard',
    name: 'The Shipyard',
    blurb: 'The clerks will sell you a ship. The shipwrights will sell you a better one.',
    art: 'office-chandlery.jpg',
  },
  bank: {
    id: 'bank',
    name: 'The Counting House',
    blurb: 'Money is safer here than in your hold. Marginally.',
    art: 'office-bank.jpg',
  },
  syndicate: {
    id: 'syndicate',
    name: 'The Tavern Syndicate',
    blurb: 'A quiet booth, a loud tab, and men who ask only what you can carry.',
    art: 'office-tavern.jpg',
  },
  palace: {
    id: 'palace',
    name: 'The Governor’s Office',
    blurb: 'Letters of marque, pardons, and the occasional discreet errand.',
    art: 'office-palace.jpg',
  },
  guildhall: {
    id: 'guildhall',
    name: 'The Guildhall',
    blurb: 'The Guild keeps the only honest scales in the Verge. The Guild decides what honest means.',
    art: 'office-guild.jpg',
  },
};

export function harborRelation(port, faction) {
  if (!port) return 'neutral';
  if (port.faction === faction) return 'friendly';
  if (port.faction === 'free' && faction === 'crown') return 'hostile';
  if (port.faction === 'crown' && faction === 'free') return 'hostile';
  if (port.faction === 'guild') return 'neutral';
  return 'neutral';
}
