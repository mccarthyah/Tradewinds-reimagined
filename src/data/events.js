// Sea events: everything that can happen while you are underway.
// Any choice may carry requirements and may chain a fight or a check.
//
// checks: { stat, difficulty }  where stat reads from captain stats
// outcomes: { text, effects: [...], fight?: {...}, check?: {...} }

export const SEA_EVENTS = [
  {
    id: 'merchant_hail',
    title: 'A Sail on the Horizon',
    weight: 6,
    minDay: 1,
    text: 'A two-masted trader hails you across a glass flat sea: her mainmast is sprung and her carpenter has run off with the carpenter’s wife. The master offers coin for a spar and a spare pair of hands.',
    choices: [
      {
        id: 'help',
        label: 'Send a spar and two hands.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'money', value: 320 }, { kind: 'rep', faction: 'guild', value: 6 }],
        outcome: 'The trader passes over four fat purses and a jar of very good brandy. Word will get around the Guild that your flag can be trusted.',
      },
      {
        id: 'tow',
        label: 'Offer to tow her in — for a price.',
        check: { stat: 'guile', difficulty: 35 },
        success: {
          text: 'The master swallows hard and pays. You tow her to the nearest buoy with great ceremony.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'money', value: 780 }, { kind: 'rep', faction: 'guild', value: 2 }],
        },
        failure: {
          text: 'The master laughs in your face, cuts the hawser, and limps off under jury rig. You waste an afternoon.',
          effects: [{ kind: 'days', value: 1 }],
        },
      },
      {
        id: 'leave',
        label: 'Wish her luck and keep your course.',
        effects: [],
        outcome: 'You dip your colours and pass by. The sea is large and your hold is not.',
      },
    ],
  },
  {
    id: 'derelict',
    title: 'A Ship With No Lamps',
    weight: 5,
    minDay: 2,
    text: 'A schooner drifts without lights, her sails in rags. There is no answer from her deck, and the gulls are unusually interested.',
    choices: [
      {
        id: 'board',
        label: 'Board her.',
        check: { stat: 'nerve', difficulty: 38 },
        success: {
          text: 'Empty hammocks, a cold galley, and a strongbox nobody thought to lock. You leave with coin and a strange, clean feeling.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'money', value: 1150 }, { kind: 'morale', value: 4 }],
        },
        failure: {
          text: 'Fever is aboard — the crew lie below, sweating in their hammocks. You take what you can and burn the rest. Half your boarding party is sick for a week.',
          effects: [{ kind: 'days', value: 2 }, { kind: 'money', value: 400 }, { kind: 'crew', value: -3 }],
        },
      },
      {
        id: 'salvage_rig',
        label: 'Strip her rigging and leave the rest.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'cargo', good: 'chandlery', value: 6 }],
        outcome: 'Good canvas, good rope, and no questions asked. Six crates of chandlery for your hold.',
      },
      {
        id: 'sink',
        label: 'She is a plague ship. Sink her.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'rep', faction: 'crown', value: 3 }, { kind: 'morale', value: -2 }],
        outcome: 'Your gunner puts a shot through her waterline with grim efficiency. The sea takes her quietly.',
      },
    ],
  },
  {
    id: 'storm',
    title: 'Green Water',
    weight: 6,
    minDay: 3,
    text: 'The glass drops like a hanged man. By dusk the sea is running green and the wind has opinions. The crew look at you and wait.',
    choices: [
      {
        id: 'heave_to',
        label: 'Heave to and ride it out.',
        effects: [{ kind: 'days', value: 2 }, { kind: 'hull', value: -8 }, { kind: 'stamina', value: -6 }],
        outcome: 'Two days of hammering and prayer. You come out of it with a sprung plank and a great deal of respect for the sea.',
      },
      {
        id: 'run',
        label: 'Run before the wind.',
        check: { stat: 'seamanship', difficulty: 42 },
        success: {
          text: 'You fly before the storm like a gull before a whip, and gain a day on every honest ship in the Verge.',
          effects: [{ kind: 'days', value: 0 }, { kind: 'stamina', value: -3 }, { kind: 'morale', value: 5 }],
        },
        failure: {
          text: 'A cross-sea takes your foremast over the side. The carpenter earns his rum tonight, but the ship limps.',
          effects: [{ kind: 'days', value: 2 }, { kind: 'hull', value: -26 }, { kind: 'crew', value: -2 }],
        },
      },
      {
        id: 'harbour',
        label: 'Turn for the nearest harbour.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'money', value: -140 }, { kind: 'hull', value: -3 }],
        outcome: 'You run for shelter and pay a pilot’s fee and a berth. The storm passes in the night, muttering.',
      },
    ],
  },
  {
    id: 'privateer',
    title: 'Colours Half- Raised',
    weight: 5,
    minDay: 3,
    text: 'A Crown cutter idles across your bow with her guns run out. An officer raises a speaking trumpet. "Heave to for inspection, by order of the Governor."',
    choices: [
      {
        id: 'comply',
        label: 'Heave to and let them search.',
        resolve: 'search',
        outcome: 'The boarding party is thorough, bored, and open to a small gift. They leave with your dignity and, possibly, your contraband.',
      },
      {
        id: 'bribe',
        label: 'Offer the officer a purse.',
        check: { stat: 'guile', difficulty: 34 },
        success: {
          text: 'The officer weighs your purse, finds it heavier than his conscience, and wishes you a pleasant voyage.',
          effects: [{ kind: 'money', value: -260 }, { kind: 'rep', faction: 'crown', value: -2 }],
        },
        failure: {
          text: 'The officer is insulted. Deeply. You are fined for attempted bribery, and your name goes in a book.',
          effects: [{ kind: 'money', value: -900 }, { kind: 'rep', faction: 'crown', value: -12 }, { kind: 'days', value: 1 }],
        },
      },
      {
        id: 'flee',
        label: 'Run out your guns and run.',
        fight: { kind: 'crown', strength: 0.75 },
      },
      {
        id: 'surrender',
        label: 'Surrender the goods.',
        resolve: 'confiscate',
        outcome: 'They take the contraband, thank you for your cooperation, and note that you were "unusually well-dressed for a smuggler".',
      },
    ],
  },
  {
    id: 'pirate_sail',
    title: 'The Wrong Flag',
    weight: 6,
    minDay: 2,
    text: 'A black-hulled brig rounds the point under a chequered flag. Her crew are already making ready and someone aboard her is singing.',
    choices: [
      {
        id: 'fight',
        label: 'Beat to quarters.',
        fight: { kind: 'pirate', strength: 1 },
      },
      {
        id: 'run',
        label: 'Crowd on sail and run for it.',
        check: { stat: 'seamanship', difficulty: 45 },
        success: {
          text: 'Your sails are better trimmed and your luck is better paid. She falls astern, still singing.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'stamina', value: -4 }],
        },
        failure: {
          text: 'She has the wind and the cheek. Grapnels bite, and it is fight or drown.',
          fight: { kind: 'pirate', strength: 1.15 },
        },
      },
      {
        id: 'pay',
        label: 'Offer a toll to be on your way.',
        effects: [{ kind: 'money', value: -600 }, { kind: 'rep', faction: 'free', value: 4 }],
        outcome: 'The pirate captain takes your coin, salutes with two fingers, and recommends a tavern in Ketah.',
      },
    ],
  },
  {
    id: 'whale',
    title: 'The Long Back',
    weight: 4,
    minDay: 2,
    text: 'A great whale surfaces alongside and simply travels with you for a day, blowing, patient, enormous. The crew whisper about omens.',
    choices: [
      {
        id: 'respect',
        label: 'Keep a respectful distance and say nothing.',
        effects: [{ kind: 'morale', value: 6 }, { kind: 'stamina', value: 4 }],
        outcome: 'The whale leaves at dusk. The crew are quieter and steadier than they have been in weeks. Some things are worth more than cargo.',
      },
      {
        id: 'harvest',
        label: 'Put a boat in the water.',
        effects: [{ kind: 'cargo', good: 'ivory', value: 3 }, { kind: 'morale', value: -6 }, { kind: 'rep', faction: 'guild', value: -5 }],
        outcome: 'Three crates of sea ivory, and a crew who will not look at you. The Guild fines you for unlicensed whaling.',
      },
    ],
  },
  {
    id: 'drifting_crates',
    title: 'Cargo Adrift',
    weight: 5,
    minDay: 1,
    text: 'Crates bob in a long line across the swell, stencilled in a hand you almost recognise. Something has gone badly wrong for someone, recently.',
    choices: [
      {
        id: 'gather',
        label: 'Fish them out.',
        check: { stat: 'nerve', difficulty: 25 },
        success: {
          text: 'Nine crates of good trade goods, and not a soul to claim them.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'cargo', good: 'random', value: 9 }],
        },
        failure: {
          text: 'The crates are lashed together and half-awash; hauling them costs you a spar and a day.',
          effects: [{ kind: 'days', value: 2 }, { kind: 'cargo', good: 'random', value: 3 }, { kind: 'hull', value: -5 }],
        },
      },
      {
        id: 'leave',
        label: 'Leave them. Mark the position for the wreckers.',
        effects: [{ kind: 'rep', faction: 'guild', value: 4 }, { kind: 'money', value: 90 }],
        outcome: 'You log the position and the Guild’s salvage men pay you a finder’s fee. It is not the exciting answer, but it is the right one.',
      },
    ],
  },
  {
    id: 'saint',
    title: 'A Priest on the Water',
    weight: 3,
    minDay: 4,
    text: 'A monastery boat hails you, carrying a very old priest and a very new leak. He is bound for the next port and can pay only in blessings and information.',
    choices: [
      {
        id: 'take',
        label: 'Take him aboard.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'rep', faction: 'crown', value: 6 }, { kind: 'rumour', value: 1 }],
        outcome: 'The old man blesses your keel, your crew, and — after two glasses — your prospects. He also mentions a cargo glut two ports over that will make you money.',
      },
      {
        id: 'refuse',
        label: 'You cannot spare the delay.',
        effects: [{ kind: 'rep', faction: 'crown', value: -3 }],
        outcome: 'His boat rows away, the old man already bailing with his hat. You feel the season turn slightly against you.',
      },
    ],
  },
  {
    id: 'mutiny',
    title: 'A Gathering at the Bow',
    weight: 3,
    minDay: 6,
    text: 'The crew have stopped singing. There is a knot of them at the bow and they have chosen a spokesman with a scar and a bad memory for your last share-out.',
    choices: [
      {
        id: 'pay',
        label: 'Raise their share and pour the rum.',
        effects: [{ kind: 'money', value: -480 }, { kind: 'morale', value: 12 }],
        outcome: 'The rum does the talking. By midnight they are singing again, and the scarred man is singing loudest.',
      },
      {
        id: 'punish',
        label: 'Have the spokesman flogged at the mast.',
        check: { stat: 'nerve', difficulty: 45 },
        success: {
          text: 'Discipline restored, respect lowered. Nobody speaks to you for a week, but the work gets done.',
          effects: [{ kind: 'morale', value: -8 }, { kind: 'crew', value: 1 }],
        },
        failure: {
          text: 'The flogging is bungled and the crew turn ugly. You lose hands — some to the boat, some to the brig.',
          effects: [{ kind: 'morale', value: -20 }, { kind: 'crew', value: -6 }, { kind: 'days', value: 1 }],
        },
      },
      {
        id: 'talk',
        label: 'Sit down with them and hear it out.',
        check: { stat: 'charm', difficulty: 40 },
        success: {
          text: 'You talk until the lantern is low, and by the end of it they are laughing. Nobody remembers who had the knife.',
          effects: [{ kind: 'morale', value: 6 }, { kind: 'stamina', value: -3 }],
        },
        failure: {
          text: 'They wanted a captain, and for one long evening they decided it would not be you. It ends. You keep the ship. You lose two hands.',
          effects: [{ kind: 'crew', value: -2 }, { kind: 'morale', value: -10 }, { kind: 'money', value: -300 }],
        },
      },
    ],
  },
  {
    id: 'wreckers',
    title: 'Lanterns on the Rocks',
    weight: 3,
    minDay: 5,
    text: 'Welcome lights on a reef you do not recognise, swinging slowly, exactly as a harbour light would. The navigator is staring at the chart and shaking their head.',
    choices: [
      {
        id: 'investigate',
        label: 'Investigate the lights.',
        check: { stat: 'seamanship', difficulty: 40 },
        success: {
          text: 'You come in from the wrong quarter and catch a dozen wreckers on the rocks with a bullseye lantern and a criminally bad map. They flee; you sell the lantern and keep their haul.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'money', value: 620 }, { kind: 'rep', faction: 'guild', value: 4 }],
        },
        failure: {
          text: 'The lights are bait and the wreckers are professionals. You escape the reef with a scraped keel and a lighter hold.',
          effects: [{ kind: 'days', value: 1 }, { kind: 'hull', value: -14 }, { kind: 'money', value: -260 }],
        },
      },
      {
        id: 'avoid',
        label: 'Steer well wide and post a watch.',
        effects: [{ kind: 'days', value: 1 }, { kind: 'stamina', value: -2 }],
        outcome: 'You stand off, double the watch, and lose a day to caution. The navigator sleeps better for it.',
      },
    ],
  },
];

export const SEA_EVENTS_BY_ID = Object.fromEntries(SEA_EVENTS.map((e) => [e.id, e]));

// Storm/encounter types that can trigger between ports, keyed by sea.
export const HAZARD_TABLE = [
  { id: 'squall', name: 'Squall', weight: 10, minDay: 1 },
  { id: 'calm', name: 'The Horse Latitudes', weight: 7, minDay: 1 },
  { id: 'pirates', name: 'Pirate sail', weight: 9, minDay: 2 },
  { id: 'crown_sweep', name: 'Crown sweep', weight: 7, minDay: 3 },
  { id: 'shoals', name: 'Uncharted shoals', weight: 6, minDay: 1 },
  { id: 'flotsam', name: 'Flotsam', weight: 5, minDay: 1 },
  { id: 'fog', name: 'Fog bank', weight: 6, minDay: 1 },
  { id: 'nothing', name: 'An easy passage', weight: 16, minDay: 1 },
];

// Town office events (things that happen at the palace or the tavern).
export const COURT_EVENTS = [
  {
    id: 'governor_offer',
    title: 'An Errand for the Crown',
    weight: 1,
    text: 'The Governor’s clerk slides a folded letter across the desk. "His Excellency requires a discreet delivery to a port where his Excellency’s flag is not currently popular. The Crown pays well. The Crown also has a long memory."',
    choices: [
      {
        id: 'accept',
        label: 'Accept the letter.',
        acceptQuest: 'royal_dispatch',
      },
      {
        id: 'decline',
        label: 'A privateer must keep her own counsel.',
        effects: [{ kind: 'rep', faction: 'crown', value: -5 }],
        outcome: 'The clerk’s pen scratches. Somewhere, in a very large book, your name moves down a list. *Note that declined offers may not come again soon.*',
      },
    ],
  },
  {
    id: 'guild_charter',
    title: 'The Guild Wants a Witness',
    weight: 1,
    text: 'The Salt Guild asks you to testify about a recent voyage — and, subtly, to testify in a particular direction. The fee is generous. The truth is negotiable.',
    choices: [
      {
        id: 'honest',
        label: 'Tell the truth, so far as it helps.',
        check: { stat: 'charm', difficulty: 30 },
        success: {
          text: 'You thread the needle beautifully. The Guild pays and nobody perjury-adjacent is the wiser.',
          effects: [{ kind: 'money', value: 700 }, { kind: 'rep', faction: 'guild', value: 6 }],
        },
        failure: {
          text: 'Your testimony collapses under a clerk’s polite questions. The Guild pays a reduced fee and remembers your face.',
          effects: [{ kind: 'money', value: 120 }, { kind: 'rep', faction: 'guild', value: -6 }],
        },
      },
      {
        id: 'lie',
        label: 'Say exactly what they want to hear.',
        effects: [{ kind: 'money', value: 1400 }, { kind: 'rep', faction: 'guild', value: 12 }, { kind: 'rep', faction: 'crown', value: -9 }],
        outcome: 'You lie fluently and profitably. The Crown will eventually hear a garbled version of what you said, and it will matter.',
      },
      {
        id: 'refuse',
        label: 'Refuse politely. Your ledger is your own.',
        effects: [{ kind: 'rep', faction: 'guild', value: -4 }, { kind: 'stamina', value: 3 }],
        outcome: 'The Guild is not used to refusal. You have made a small enemy and a large point.',
      },
    ],
  },
];
