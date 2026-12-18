// The three playable captains of the Coral Verge. Original characters.
export const CAPTAINS = [
  {
    id: 'mara',
    name: 'Mara Vell',
    title: 'The Ledger’s Daughter',
    portrait: 'captain-mara.jpg',
    accent: '#4f8a8b',
    stats: { seamanship: 40, charisma: 55, nerve: 40, guile: 62 }, // rebalanced legacy shape
    traits: [
      'Once a clerk, never again.',
      'A Silver Tongue',
    ],
    blurb:
      'Raised in the Guild’s counting houses, Mara Vell left with the account books and a plan. She trades on information as much as cargo, and she has never yet paid full price for anything.',
    story:
      'Her mother was a guildmistress, her father was a debt, and her sister is still — somewhere — a hostage of the Salt Guild. Vell was raised in the counting house at the end of the quay, and learned two things before she could read: every cargo has a secret price, and every secret has a cargo. She begins the game with 6,000 crowns, a small private loan, and no ship.',
    bonus: { stat: 'guile', value: 6, desc: '+6 Guile. Guild agents give you slightly better terms.' },
    bgColor: '#123034',
  },
  {
    id: 'idris',
    name: 'Idris Kahal',
    title: 'The Salt-Scarred',
    portrait: 'captain-idris.jpg',
    accent: '#c65f3f',
    stats: { seamanship: 58, charisma: 40, nerve: 55, guile: 38 },
    traits: [
      'Salt in the blood.',
      'A Debt Collector',
    ],
    blurb:
      'Idris Kahal once collected the Free Captains’ debts with a boarding axe and a smile. He burned that life in a single night and now works to build something the sea cannot take back.',
    story:
      'Kahal was born in the hull of a fisher in Port Crescent and raised on three things: salt, rope and silence. For years he was the Free Captains’ collector — the man who came for what was owed. He burned that life along with a warehouse and now has one aim: to find his brother and buy them both a better end than the sea usually offers. He begins with 4,000 crowns and a reputation the sea has not yet forgiven.',
    bonus: { stat: 'seamanship', value: 6, desc: '+6 Seamanship. Your crew follow you farther in storms.' },
    bgColor: '#2c1c17',
  },
  {
    id: 'seraphine',
    name: 'Seraphine Quill',
    title: 'The Longitude Keeper',
    portrait: 'captain-seraphine.jpg',
    accent: '#c9a227',
    stats: { seamanship: 42, charisma: 40, nerve: 62, guile: 40 },
    traits: [
      'Every sea has a pattern.',
      'A Debt Unpaid',
    ],
    blurb:
      'Half cartographer, half smuggler, Seraphine Quill has charted three seas that official maps insist do not exist. She has a talent for being exactly where the Crown’s navy is not.',
    story:
      'Seraphine Quill was nine when the Crown’s surveyors bought her father’s charts for a fraction of their worth. She has spent the years since drawing a better map of the Coral Verge — one the Crown cannot confiscate because the Crown has never seen it. She begins with 5,000 crowns, a sloop the Crown believes to be sunk, and a quarrel with every admiralty in three seas.',
    bonus: { stat: 'nerve', value: 6, desc: '+6 Nerve. Royal Navy encounters start with slightly less menace.' },
    bgColor: '#2a2418',
  },
];

export const CAPTAINS_BY_ID = Object.fromEntries(CAPTAINS.map((c) => [c.id, c]));

// Naming guards for the original crew members.
export const COMPANIONS = [
  { id: 'tamsen', name: 'Tamsen Rooke', role: 'First Mate', portrait: null },
  { id: 'silas', name: 'Silas Vane', role: 'Navigator', portrait: null },
];
