// Crew, artefacts, and tavern gossip.
export const CREW_ROLES = [
  { id: 'bosun', name: 'Bosun', desc: '+8% cargo handling: buy and sell prices improve by a hair.', price: 900, effect: 'trade' },
  { id: 'gunner', name: 'Gunner', desc: '+15% broadside damage in battle.', price: 1100, effect: 'guns' },
  { id: 'carpenter', name: 'Carpenter', desc: 'Repairs 25% more of the hull after every fight.', price: 950, effect: 'repair' },
  { id: 'surgeon', name: 'Surgeon', desc: 'Lose far fewer hands when boarding and in storms.', price: 1050, effect: 'crew' },
  { id: 'navigator', name: 'Navigator', desc: '+1 exploration range and +0.5 speed on long voyages.', price: 1250, effect: 'nav' },
  { id: 'purser', name: 'Purser', desc: '+6% interest at the counting house; sharper at the market.', price: 1000, effect: 'bank' },
];

export const CREW_BY_ID = Object.fromEntries(CREW_ROLES.map((c) => [c.id, c]));

// Relics (originals, drawn from Verge folklore).
export const RELICS = [
  {
    id: 'brass_astrolabe',
    name: 'The False Astrolabe',
    price: 2600,
    desc: 'It never agrees with the sky, and yet the stars obey it. The navigator will not sleep in the same cabin as it.',
    effect: 'nav',
    blurb: 'Never lose your way again, even when the sky lies.',
  },
  {
    id: 'bosun_whistle',
    name: 'The Bosun’s Second Whistle',
    price: 1800,
    desc: 'Blow it and every man aboard hears it in both ears at once. They work faster. They cry a little.',
    effect: 'crew',
    blurb: 'Fewer hands lost in storms, mutinies and boarding actions.',
  },
  {
    id: 'salt_medallion',
    name: 'The Salt Medallion',
    price: 2200,
    desc: 'A bronze disc poured from the first salt-pan of the Verge. Customs men say it smells of the open sea and bad paperwork.',
    effect: 'smuggle',
    blurb: 'Contraband searches go badly for the searchers.',
  },
  {
    id: 'pearl_compass',
    name: 'The Pearl Compass',
    price: 3100,
    desc: 'A needle of moon-pearl in a case of whalebone. It points, unfailingly, toward the nearest profitable market.',
    effect: 'trade',
    blurb: 'Buy and sell prices shift in your favour.',
  },
  {
    id: 'drowned_crown',
    name: 'The Drowned Crown',
    price: 4400,
    desc: 'Belonged, allegedly, to a king the sea declined to drown. The Crown would very much like it back. The Crown can wait.',
    effect: 'renown',
    blurb: 'Word of you travels faster; reputations shift further with each deed.',
  },
  {
    id: 'saint_anchor',
    name: 'The Anchor of Saint Wick',
    price: 3800,
    desc: 'Rusty, bent, and absolutely immovable. Ships anchored beside it have never once dragged in a storm.',
    effect: 'hull',
    blurb: 'The hull weathers storms and cannon far better.',
  },
];

export const RELICS_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Tavern rumours give you an edge on a future market.
export const RUMOUR_TEMPLATES = [
  {
    id: 'blight',
    kind: 'supply',
    text: 'The {good} growers in {port} lost their crop to blight. Buy early.',
    goodDelta: 0.35,
    weight: 3,
  },
  {
    id: 'wreck',
    kind: 'supply',
    text: 'A {good} convoy went aground off {port}. Whatever’s left will be cheap for a fortnight.',
    goodDelta: -0.3,
    weight: 3,
  },
  {
    id: 'festival',
    kind: 'demand',
    text: 'They’re planning a grand festival at {port}. {good} will be scarce and dearly bought.',
    goodDelta: 0.32,
    weight: 3,
  },
  {
    id: 'embargo',
    kind: 'demand',
    text: 'The Governor of {port} has barred {good} from the market. Bring some in and name your price.',
    goodDelta: 0.45,
    weight: 2,
  },
  {
    id: 'naval',
    kind: 'danger',
    text: 'A Crown squadron is sweeping the {sea} for contraband. Light your lanterns and smile.',
    goodDelta: 0,
    weight: 2,
  },
  {
    id: 'pirate',
    kind: 'danger',
    text: 'The {captain} has been seen off {port}, flying a friendly flag. Do not wave back.',
    goodDelta: 0,
    weight: 2,
  },
  {
    id: 'salvage',
    kind: 'loot',
    text: 'Wreckers say there’s salvage in the shoals near {port}: crates and casks, if you don’t mind the sharks.',
    goodDelta: 0,
    weight: 2,
  },
  {
    id: 'shipyard',
    kind: 'trade',
    text: 'The shipyard at {port} has an unfinished hull they must sell cheap. Ask for the foreman.',
    goodDelta: 0,
    weight: 2,
  },
];

export const RUMOUR_PRICE = 120;
