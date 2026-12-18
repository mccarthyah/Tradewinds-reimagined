// Ships of the Coral Verge. Original ship names and stats.
// hull: structural hit points. guns: broadside weight. crew: hands needed to
// fight her well. speed: knots (abstract). hold: crates of cargo.
export const SHIPS = [
  {
    id: 'sloop',
    name: 'Coastal Sloop',
    klass: 'Sloop',
    price: 2600,
    hull: 62,
    guns: 4,
    crew: 14,
    speed: 6.0,
    hold: 30,
    upkeep: 9,
    blurb: 'Nimble and cheap. She can slip past a blockade and into almost any cove.',
  },
  {
    id: 'brig',
    name: 'Brigantine',
    klass: 'Brig',
    price: 7400,
    hull: 104,
    guns: 10,
    crew: 34,
    speed: 5.2,
    hold: 60,
    upkeep: 22,
    blurb: 'The honest trader’s workhorse. Enough guns to make a pirate think twice.',
  },
  {
    id: 'schooner',
    name: 'Verdant Schooner',
    klass: 'Schooner',
    price: 9800,
    hull: 86,
    guns: 8,
    crew: 30,
    speed: 6.7,
    hold: 50,
    upkeep: 20,
    blurb: 'Fast fore-and-aft rig. Outruns trouble; rarely has to shoot at it.',
  },
  {
    id: 'frigate',
    name: 'Crown Frigate',
    klass: 'Frigate',
    price: 21000,
    hull: 176,
    guns: 22,
    crew: 92,
    speed: 5.0,
    hold: 84,
    upkeep: 52,
    blurb: 'A warship with a cargo problem. Bring a fortune and a flag of convenience.',
    flags: { crown: 15 },
  },
  {
    id: 'galleon',
    name: 'Aldemar Galleon',
    klass: 'Galleon',
    price: 26500,
    hull: 198,
    guns: 16,
    crew: 110,
    speed: 4.3,
    hold: 132,
    upkeep: 58,
    blurb: 'A floating warehouse with a temper. Slow, and worth every coin after one good run.',
    flags: { guild: 12 },
  },
  {
    id: 'manowar',
    name: 'First-Rate Man o’ War',
    klass: 'Man o’ War',
    price: 64000,
    hull: 320,
    guns: 44,
    crew: 210,
    speed: 4.1,
    hold: 160,
    upkeep: 120,
    blurb: 'The Crown’s fist. Few captains ever own one; fewer ever need to fire a shot from it.',
    flags: { crown: 20 },
  },
];

export const SHIPS_BY_ID = Object.fromEntries(SHIPS.map((s) => [s.id, s]));

export const NAVAL_UPGRADES = [
  { id: 'copper', name: 'Copper Sheathing', price: 2200, desc: 'Lowers drag; +0.35 speed and less storm damage.' },
  { id: 'doubled', name: 'Doubled Planking', price: 1900, desc: '+14 hull; the sea is less persuasive.' },
  { id: 'longnines', name: 'Long Nines', price: 3200, desc: '+3 guns and longer opening broadsides.' },
  { id: 'quarter', name: 'Quarters Refit', price: 1500, desc: '+6 crew capacity and faster repair at sea.' },
  { id: 'storeroom', name: 'Storeroom Conversion', price: 1400, desc: '+8 hold capacity.' },
  { id: 'colors', name: 'False Colors', price: 2000, desc: 'Customs are slower to suspect you; pirates are less likely to open fire at range.' },
];

export const UPGRADES_BY_ID = Object.fromEntries(NAVAL_UPGRADES.map((u) => [u.id, u]));

// Escort consorts. They are not commands of their own: they sail with you,
// adding hold space and guns, but they drag the convoy and eat into the purse.
// A consort that is beaten to a wreck in battle is lost for good.
export const CONSORTS = [
  {
    id: 'picket',
    name: 'Picket Cutter',
    klass: 'Cutter',
    price: 3200,
    hull: 34,
    guns: 5,
    hold: 16,
    upkeep: 15,
    drag: 0.03,
    blurb: 'A quick little consort that ranges ahead and looks useful in a fight. Cheap enough to risk.',
  },
  {
    id: 'ketch',
    name: 'Gun Ketch',
    klass: 'Ketch',
    price: 9600,
    hull: 64,
    guns: 13,
    hold: 22,
    upkeep: 34,
    drag: 0.06,
    blurb: 'Broad-beamed and heavily armed for her size. She turns a two-ship fight into an argument.',
  },
  {
    id: 'barge',
    name: 'Salt Barge',
    klass: 'Barge',
    price: 7400,
    hull: 52,
    guns: 2,
    hold: 52,
    upkeep: 26,
    drag: 0.11,
    blurb: 'Little more than a floating warehouse with a mast. Slow, but she nearly doubles a small hold.',
  },
];

export const CONSORTS_BY_ID = Object.fromEntries(CONSORTS.map((c) => [c.id, c]));
export const MAX_CONSORTS = 3;
