extends RefCounted
class_name Data

## Static game data for the Coral Verge, ported from the web build.
## Everything here is original to this project (see README: clean-room).

const GOODS := [
	{"id": "salt", "name": "Salt", "base": 32, "volatility": 0.16, "tag": "Bulky",
		"desc": "Course-rocksalt from the Pelican Flats. Heavy, humble, and wanted in every kitchen on the Verge."},
	{"id": "rice", "name": "Rice", "base": 54, "volatility": 0.15, "tag": "Bulk",
		"desc": "Mill-rice from Ketah. Keeps well, feeds fleets, and never starts an argument."},
	{"id": "tea", "name": "Tea", "base": 96, "volatility": 0.19, "tag": "Luxury",
		"desc": "Silver-needle tea from the western isles. Fragile, fragrant, and worth its weight in gossip."},
	{"id": "silk", "name": "Silk", "base": 190, "volatility": 0.24, "tag": "Luxury",
		"desc": "Sea-silk woven in the Crescent. One bolt buys a cottage; two bolts attract the wrong questions."},
	{"id": "rum", "name": "Rum", "base": 118, "volatility": 0.22, "tag": "Spirit",
		"desc": "Blackstrap rum, thick as tar and twice as cheerful. Smugglers call it \"sweet water\"."},
	{"id": "spice", "name": "Spices", "base": 168, "volatility": 0.26, "tag": "Luxury",
		"desc": "Pepper, clove and false-cinnamon from the Spice Reach. Light in the hold, heavy in the purse."},
	{"id": "ivory", "name": "Sea Ivory", "base": 245, "volatility": 0.28, "tag": "Contraband",
		"desc": "Carved whale-tooth and rare shell. The Governor's men have opinions about this one."},
	{"id": "powder", "name": "Gunpowder", "base": 205, "volatility": 0.27, "tag": "Contraband",
		"desc": "Kegs of black powder. Sold openly in pirate coves; sold under the counter everywhere else."},
	{"id": "chandlery", "name": "Chandlery", "base": 72, "volatility": 0.14, "tag": "Bulk",
		"desc": "Rope, tar, canvas and lamp oil. Cheapest where the forests and rope-walks are."},
	{"id": "relics", "name": "Relics", "base": 420, "volatility": 0.34, "tag": "Rare",
		"desc": "Drowned saints, brass instruments and luckless idols. Collectors pay absurd sums; so do priests."},
	{"id": "cocoa", "name": "Cocoa", "base": 85, "volatility": 0.18, "tag": "Bulk",
		"desc": "Bitter beans from the Verdant Coast. Brewed by the rich, stolen by the poor."},
	{"id": "pearls", "name": "Pearl", "base": 340, "volatility": 0.30, "tag": "Luxury",
		"desc": "Moon-pale pearls from the Silver Shoals. Small, gleaming, and terribly easy to lose at cards."},
]

const PORTS := [
	{"id": "gullhaven", "name": "Gullhaven", "epithet": "The Old Anchorage", "faction": "crown", "size": 2,
		"x": 0.235, "y": 0.625, "sea": "Verge Sea", "specialty": "chandlery", "demand": ["relics", "tea"],
		"blurb": "The capital of the Coral Verge, where the Crown's customs men count every barrel twice and tax it thrice. Safe harbour, dear victuals.",
		"desc": "Stone quays, the Governor's palace, and enough clerks to sink a fleet."},
	{"id": "crescent", "name": "Port Crescent", "epithet": "The Serpent's Bazaar", "faction": "guild", "size": 2,
		"x": 0.555, "y": 0.405, "sea": "Verge Sea", "specialty": "silk", "demand": ["salt", "powder"],
		"blurb": "A crescent of white houses around a green bay. Silk, spice and contracts change hands here faster than the tide.",
		"desc": "The Salt Guild's counting houses overlook a bazaar that never quite closes."},
	{"id": "tidegate", "name": "Tidegate", "epithet": "The Lamplit Stair", "faction": "guild", "size": 1,
		"x": 0.415, "y": 0.755, "sea": "Verge Sea", "specialty": "chandlery", "demand": ["rum", "cocoa"],
		"blurb": "A steep little town of stairs and lanterns. Its rope-walks supply half the rigging on the Verge.",
		"desc": "Quiet, industrious, and full of people who know exactly what your cargo is worth."},
	{"id": "ashfall", "name": "Ashfall Cove", "epithet": "The Black Anchorage", "faction": "free", "size": 1,
		"x": 0.085, "y": 0.795, "sea": "Verge Sea", "specialty": "powder", "demand": ["silk", "pearls"],
		"blurb": "A lawless cove beneath a burnt-out volcano. No customs, no questions, no refunds.",
		"desc": "Pirate haven. The tavern keeper is also the judge, and the judge is also the hangman."},
	{"id": "stoneharrow", "name": "Stoneharrow", "epithet": "The Cold Quay", "faction": "crown", "size": 1,
		"x": 0.145, "y": 0.255, "sea": "Iron Reach", "specialty": "salt", "demand": ["rum", "pearls"],
		"blurb": "Grey walls, grey weather, grey people — and the finest salt-works in the northern reach.",
		"desc": "The Crown's northern garrison. The garrison is, mostly, a customs house with a cannon."},
	{"id": "ironhold", "name": "Ironhold", "epithet": "The Furnace Port", "faction": "crown", "size": 2,
		"x": 0.375, "y": 0.195, "sea": "Iron Reach", "specialty": "powder", "demand": ["relics", "spice"],
		"blurb": "Foundries and mast-sheds. Ironhold builds the King's ships, and sells the King's secrets by night.",
		"desc": "Soot-black docks and a shipyard that never sleeps."},
	{"id": "kelpwick", "name": "Kelpwick", "epithet": "The Misty Bight", "faction": "guild", "size": 1,
		"x": 0.585, "y": 0.185, "sea": "Iron Reach", "specialty": "rum", "demand": ["silk", "ivory"],
		"blurb": "Seaweed roofs and a distillery in every hollow. The rum is rough; the prices are not.",
		"desc": "A bight of reed-roofed distilleries wrapped in grey mist."},
	{"id": "verdant", "name": "Verdant Quay", "epithet": "The Green Terrace", "faction": "guild", "size": 2,
		"x": 0.795, "y": 0.275, "sea": "Iron Reach", "specialty": "cocoa", "demand": ["rice", "spice"],
		"blurb": "Terraced groves climb straight off the quay. Cocoa, coffee and a very polite revolution.",
		"desc": "Cocoa groves and coffee terraces above a busy, well-swept harbour."},
	{"id": "spicereach", "name": "Spice Reach", "epithet": "The Furthest Haven", "faction": "crown", "size": 2,
		"x": 0.935, "y": 0.585, "sea": "Far Shoals", "specialty": "spice", "demand": ["chandlery", "tea"],
		"blurb": "The last Crown port before the open ocean. Pepper, cinnamon and long odds on the voyage home.",
		"desc": "The Far Shoals' lonely capital: a fort, a church, and a market that smells wonderful."},
	{"id": "pelican", "name": "Pelican Flats", "epithet": "The White Shallows", "faction": "guild", "size": 1,
		"x": 0.765, "y": 0.835, "sea": "Far Shoals", "specialty": "salt", "demand": ["cocoa", "ivory"],
		"blurb": "Flat salt-pans glitter for miles. Every road here is a plank and every citizen can swim.",
		"desc": "A driftwood town on stilts amid the salt pans."},
	{"id": "silvershoal", "name": "Silver Shoal", "epithet": "The Moon Road", "faction": "free", "size": 1,
		"x": 0.895, "y": 0.865, "sea": "Far Shoals", "specialty": "pearls", "demand": ["rice", "powder"],
		"blurb": "A reef of pearl divers and wreckers. Everything here is beautiful and half of it is stolen.",
		"desc": "Pearl divers' huts on a reef that glows at dusk."},
	{"id": "ketah", "name": "Ketah Bazaar", "epithet": "The Warm Wind", "faction": "free", "size": 2,
		"x": 0.665, "y": 0.555, "sea": "Verge Sea", "specialty": "rice", "demand": ["chandlery", "rum"],
		"blurb": "Rice barges, river traders and no single authority. The Bazaar's only law is that everyone gets paid.",
		"desc": "A river-mouth market town where the Free Captains have, mostly, stopped fighting."},
]

const FACTIONS := {
	"crown": {"name": "The Crown of Aldemar", "short": "Crown", "color": "#c9a227"},
	"guild": {"name": "The Salt Guild", "short": "Guild", "color": "#4f8a8b"},
	"free": {"name": "The Free Captains", "short": "Free Captains", "color": "#c65f3f"},
	"none": {"name": "Unaligned", "short": "Unaligned", "color": "#9a9078"},
}

const SHIPS := [
	{"id": "sloop", "name": "Coastal Sloop", "klass": "Sloop", "price": 2600, "hull": 62, "guns": 4,
		"crew": 14, "speed": 6.0, "hold": 30, "upkeep": 9,
		"blurb": "Nimble and cheap. She can slip past a blockade and into almost any cove."},
	{"id": "brig", "name": "Brigantine", "klass": "Brig", "price": 7400, "hull": 104, "guns": 10,
		"crew": 34, "speed": 5.2, "hold": 60, "upkeep": 22,
		"blurb": "The honest trader's workhorse. Enough guns to make a pirate think twice."},
	{"id": "schooner", "name": "Verdant Schooner", "klass": "Schooner", "price": 9800, "hull": 86, "guns": 8,
		"crew": 30, "speed": 6.7, "hold": 50, "upkeep": 20,
		"blurb": "Fast fore-and-aft rig. Outruns trouble; rarely has to shoot at it."},
	{"id": "frigate", "name": "Crown Frigate", "klass": "Frigate", "price": 21000, "hull": 176, "guns": 22,
		"crew": 92, "speed": 5.0, "hold": 84, "upkeep": 52,
		"blurb": "A warship with a cargo problem. Bring a fortune and a flag of convenience."},
	{"id": "galleon", "name": "Aldemar Galleon", "klass": "Galleon", "price": 26500, "hull": 198, "guns": 16,
		"crew": 110, "speed": 4.3, "hold": 132, "upkeep": 58,
		"blurb": "A floating warehouse with a temper. Slow, and worth every coin after one good run."},
	{"id": "manowar", "name": "First-Rate Man o' War", "klass": "Man o' War", "price": 64000, "hull": 320, "guns": 44,
		"crew": 210, "speed": 4.1, "hold": 160, "upkeep": 120,
		"blurb": "The Crown's fist. Few captains ever own one; fewer ever need to fire a shot from it."},
]

const UPGRADES := [
	{"id": "copper", "name": "Copper Sheathing", "price": 2200,
		"desc": "Lowers drag; +0.35 speed and less storm damage."},
	{"id": "doubled", "name": "Doubled Planking", "price": 1900,
		"desc": "+14 hull; the sea is less persuasive."},
	{"id": "longnines", "name": "Long Nines", "price": 3200,
		"desc": "+3 guns and longer opening broadsides."},
	{"id": "quarter", "name": "Quarters Refit", "price": 1500,
		"desc": "+6 crew capacity and faster repair at sea."},
	{"id": "storeroom", "name": "Storeroom Conversion", "price": 1400,
		"desc": "+8 hold capacity."},
	{"id": "colors", "name": "False Colors", "price": 2000,
		"desc": "Customs are slower to suspect you; pirates are less likely to open fire at range."},
]

const CONSORTS := [
	{"id": "picket", "name": "Picket Cutter", "klass": "Cutter", "price": 3200, "hull": 34, "guns": 5,
		"hold": 16, "upkeep": 15, "drag": 0.03,
		"blurb": "A quick little consort that ranges ahead and looks useful in a fight. Cheap enough to risk."},
	{"id": "ketch", "name": "Gun Ketch", "klass": "Ketch", "price": 9600, "hull": 64, "guns": 13,
		"hold": 22, "upkeep": 34, "drag": 0.06,
		"blurb": "Broad-beamed and heavily armed for her size. She turns a two-ship fight into an argument."},
	{"id": "barge", "name": "Salt Barge", "klass": "Barge", "price": 7400, "hull": 52, "guns": 2,
		"hold": 52, "upkeep": 26, "drag": 0.11,
		"blurb": "Little more than a floating warehouse with a mast. Slow, but she nearly doubles a small hold."},
]

const MAX_CONSORTS := 3

const CREW_ROLES := [
	{"id": "bosun", "name": "Bosun", "desc": "+8% cargo handling: buy and sell prices improve by a hair.", "price": 900},
	{"id": "gunner", "name": "Gunner", "desc": "+15% broadside damage in battle.", "price": 1100},
	{"id": "carpenter", "name": "Carpenter", "desc": "Repairs 25% more of the hull after every fight.", "price": 950},
	{"id": "surgeon", "name": "Surgeon", "desc": "Lose far fewer hands when boarding and in storms.", "price": 1050},
	{"id": "navigator", "name": "Navigator", "desc": "+1 exploration range and +0.5 speed on long voyages.", "price": 1250},
	{"id": "purser", "name": "Purser", "desc": "+6% interest at the counting house; sharper at the market.", "price": 1000},
]

const RELICS := [
	{"id": "brass_astrolabe", "name": "The False Astrolabe", "price": 2600, "effect": "nav",
		"desc": "It never agrees with the sky, and yet the stars obey it. The navigator will not sleep in the same cabin as it."},
	{"id": "bosun_whistle", "name": "The Bosun's Second Whistle", "price": 1800, "effect": "crew",
		"desc": "Blow it and every man aboard hears it in both ears at once. They work faster. They cry a little."},
	{"id": "salt_medallion", "name": "The Salt Medallion", "price": 2200, "effect": "smuggle",
		"desc": "A bronze disc poured from the first salt-pan of the Verge. Customs men say it smells of the open sea and bad paperwork."},
	{"id": "pearl_compass", "name": "The Pearl Compass", "price": 3100, "effect": "trade",
		"desc": "A needle of moon-pearl in a case of whalebone. It points, unfailingly, toward the nearest profitable market."},
	{"id": "drowned_crown", "name": "The Drowned Crown", "price": 4400, "effect": "renown",
		"desc": "Belonged, allegedly, to a king the sea declined to drown. The Crown would very much like it back. The Crown can wait."},
	{"id": "saint_anchor", "name": "The Anchor of Saint Wick", "price": 3800, "effect": "hull",
		"desc": "Rusty, bent, and absolutely immovable. Ships anchored beside it have never once dragged in a storm."},
]

const CAPTAINS := [
	{"id": "mara", "name": "Mara Vell", "title": "The Ledger's Daughter",
		"stats": {"seamanship": 40, "charisma": 55, "nerve": 40, "guile": 62},
		"bonus": {"stat": "guile", "value": 6},
		"blurb": "Raised in the Guild's counting houses, Mara Vell left with the account books and a plan. She trades on information as much as cargo, and she has never yet paid full price for anything.",
		"start_money": 6000, "accent": "#4f8a8b",
		"trait": "Once a clerk, never again."},
	{"id": "idris", "name": "Idris Kahal", "title": "The Salt-Scarred",
		"stats": {"seamanship": 58, "charisma": 40, "nerve": 55, "guile": 38},
		"bonus": {"stat": "seamanship", "value": 6},
		"blurb": "Idris Kahal once collected the Free Captains' debts with a boarding axe and a smile. He burned that life in a single night and now works to build something the sea cannot take back.",
		"start_money": 4000, "accent": "#c65f3f",
		"trait": "Salt in the blood."},
	{"id": "seraphine", "name": "Seraphine Quill", "title": "The Longitude Keeper",
		"stats": {"seamanship": 42, "charisma": 40, "nerve": 62, "guile": 40},
		"bonus": {"stat": "nerve", "value": 6},
		"blurb": "Half cartographer, half smuggler, Seraphine Quill has charted three seas that official maps insist do not exist. She has a talent for being exactly where the Crown's navy is not.",
		"start_money": 5000, "accent": "#c9a227",
		"trait": "Every sea has a pattern."},
]

const CONSORT_NAMES := [
	"The Wren", "Little Credit", "Second Thought", "The Ferryman", "Salt Widow",
	"Mercy Me", "The Quiet Word", "Bad Penny", "The Long Odds", "Harrow's Folly",
	"Small Hours", "The Kind Lie", "Nothing Ventured", "The Last Laugh",
]

const PIRATE_NAMES := [
	"The Broken Drum", "Blackwake", "The Widow’s Dowry", "Six Bells",
	"The Marrow", "Hand of Mercy", "Rum and Ruin",
]

const HAZARD_TABLE := [
	{"id": "nothing", "weight": 34},
	{"id": "squall", "weight": 12},
	{"id": "calm", "weight": 7},
	{"id": "pirates", "weight": 14},
	{"id": "crown_sweep", "weight": 7},
	{"id": "shoals", "weight": 7},
	{"id": "flotsam", "weight": 8},
	{"id": "fog", "weight": 6},
]

static func good(id: String) -> Dictionary:
	for g in GOODS:
		if g.id == id:
			return g
	return {}

static func port(id: String) -> Dictionary:
	for p in PORTS:
		if p.id == id:
			return p
	return PORTS[0]

static func ship(id: String) -> Dictionary:
	for s in SHIPS:
		if s.id == id:
			return s
	return SHIPS[0]

static func upgrade(id: String) -> Dictionary:
	for u in UPGRADES:
		if u.id == id:
			return u
	return {}

static func consort(id: String) -> Dictionary:
	for c in CONSORTS:
		if c.id == id:
			return c
	return {}

static func relic(id: String) -> Dictionary:
	for r in RELICS:
		if r.id == id:
			return r
	return {}

static func captain(id: String) -> Dictionary:
	for c in CAPTAINS:
		if c.id == id:
			return c
	return CAPTAINS[0]

static func is_contraband(good_id: String) -> bool:
	var g := good(good_id)
	return not g.is_empty() and g.tag == "Contraband"

static func illegal_at(port_id: String, good_id: String) -> bool:
	var p := port(port_id)
	var g := good(good_id)
	if p.is_empty() or g.is_empty():
		return false
	if g.tag != "Contraband" and good_id != "ivory":
		return false
	return p.faction == "crown" or p.faction == "guild"
