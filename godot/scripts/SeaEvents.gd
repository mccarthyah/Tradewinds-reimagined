extends RefCounted
class_name SeaEvents

## Voyage encounters: everything that can happen between two ports.
## Each event offers choices; a choice may apply effects outright, call for a
## captain-stat check, or put you straight into a fight.

const EVENTS := [
	{
		"id": "merchant_hail", "title": "A Sail on the Horizon", "weight": 6.0, "min_day": 1,
		"text": "A two-masted trader hails you across a glass flat sea: her mainmast is sprung and her carpenter has run off with the carpenter's wife. The master offers coin for a spar and a spare pair of hands.",
		"choices": [
			{"id": "help", "label": "Send a spar and two hands.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "money", "value": 320}, {"kind": "rep", "faction": "guild", "value": 6}],
				"outcome": "The trader passes over four fat purses and a jar of very good brandy. Word will get around the Guild that your flag can be trusted."},
			{"id": "tow", "label": "Offer to tow her in — for a price.", "check": {"stat": "guile", "difficulty": 35},
				"success": {"text": "The master swallows hard and pays. You tow her to the nearest buoy with great ceremony.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "money", "value": 780}, {"kind": "rep", "faction": "guild", "value": 2}]},
				"failure": {"text": "The master laughs in your face, cuts the hawser, and limps off under jury rig. You waste an afternoon.",
					"effects": [{"kind": "days", "value": 1}]}},
			{"id": "leave", "label": "Wish her luck and keep your course.", "effects": [],
				"outcome": "You dip your colours and pass by. The sea is large and your hold is not."},
		],
	},
	{
		"id": "derelict", "title": "A Ship With No Lamps", "weight": 5.0, "min_day": 2,
		"text": "A schooner drifts without lights, her sails in rags. There is no answer from her deck, and the gulls are unusually interested.",
		"choices": [
			{"id": "board", "label": "Board her.", "check": {"stat": "nerve", "difficulty": 38},
				"success": {"text": "Empty hammocks, a cold galley, and a strongbox nobody thought to lock. You leave with coin and a strange, clean feeling.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "money", "value": 1150}, {"kind": "morale", "value": 4}]},
				"failure": {"text": "Fever is aboard — the crew lie below, sweating in their hammocks. You take what you can and burn the rest. Half your boarding party is sick for a week.",
					"effects": [{"kind": "days", "value": 2}, {"kind": "money", "value": 400}, {"kind": "crew", "value": -3}]}},
			{"id": "salvage_rig", "label": "Strip her rigging and leave the rest.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "cargo", "good": "chandlery", "value": 6}],
				"outcome": "Good canvas, good rope, and no questions asked. Six crates of chandlery for your hold."},
			{"id": "sink", "label": "She is a plague ship. Sink her.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "rep", "faction": "crown", "value": 3}, {"kind": "morale", "value": -2}],
				"outcome": "Your gunner puts a shot through her waterline with grim efficiency. The sea takes her quietly."},
		],
	},
	{
		"id": "storm", "title": "Green Water", "weight": 6.0, "min_day": 3,
		"text": "The glass drops like a hanged man. By dusk the sea is running green and the wind has opinions. The crew look at you and wait.",
		"choices": [
			{"id": "heave_to", "label": "Heave to and ride it out.",
				"effects": [{"kind": "days", "value": 2}, {"kind": "hull", "value": -8}, {"kind": "stamina", "value": -6}],
				"outcome": "Two days of hammering and prayer. You come out of it with a sprung plank and a great deal of respect for the sea."},
			{"id": "run", "label": "Run before the wind.", "check": {"stat": "seamanship", "difficulty": 42},
				"success": {"text": "You fly before the storm like a gull before a whip, and gain a day on every honest ship in the Verge.",
					"effects": [{"kind": "stamina", "value": -3}, {"kind": "morale", "value": 5}]},
				"failure": {"text": "A cross-sea takes your foremast over the side. The carpenter earns his rum tonight, but the ship limps.",
					"effects": [{"kind": "days", "value": 2}, {"kind": "hull", "value": -26}, {"kind": "crew", "value": -2}]}},
			{"id": "harbour", "label": "Turn for the nearest harbour.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "money", "value": -140}, {"kind": "hull", "value": -3}],
				"outcome": "You run for shelter and pay a pilot's fee and a berth. The storm passes in the night, muttering."},
		],
	},
	{
		"id": "privateer", "title": "Colours Half-Raised", "weight": 5.0, "min_day": 3,
		"text": "A Crown cutter idles across your bow with her guns run out. An officer raises a speaking trumpet. \"Heave to for inspection, by order of the Governor.\"",
		"choices": [
			{"id": "comply", "label": "Heave to and let them search.", "resolve": "search",
				"outcome": "The boarding party is thorough, bored, and open to a small gift. They leave with your dignity and, possibly, your contraband."},
			{"id": "bribe", "label": "Offer the officer a purse.", "check": {"stat": "guile", "difficulty": 34},
				"success": {"text": "The officer weighs your purse, finds it heavier than his conscience, and wishes you a pleasant voyage.",
					"effects": [{"kind": "money", "value": -260}, {"kind": "rep", "faction": "crown", "value": -2}]},
				"failure": {"text": "The officer is insulted. Deeply. You are fined for attempted bribery, and your name goes in a book.",
					"effects": [{"kind": "money", "value": -900}, {"kind": "rep", "faction": "crown", "value": -12}, {"kind": "days", "value": 1}]}},
			{"id": "flee", "label": "Run out your guns and run.", "fight": {"kind": "crown", "strength": 0.75}},
			{"id": "surrender", "label": "Surrender the goods.", "resolve": "confiscate",
				"outcome": "They take the contraband, thank you for your cooperation, and note that you were \"unusually well-dressed for a smuggler\"."},
		],
	},
	{
		"id": "pirate_sail", "title": "The Wrong Flag", "weight": 6.0, "min_day": 2,
		"text": "A black-hulled brig rounds the point under a chequered flag. Her crew are already making ready and someone aboard her is singing.",
		"choices": [
			{"id": "fight", "label": "Beat to quarters.", "fight": {"kind": "pirate", "strength": 1.0}},
			{"id": "run", "label": "Crowd on sail and run for it.", "check": {"stat": "seamanship", "difficulty": 45},
				"success": {"text": "Your sails are better trimmed and your luck is better paid. She falls astern, still singing.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "stamina", "value": -4}]},
				"failure": {"text": "She has the wind and the cheek. Grapnels bite, and it is fight or drown.",
					"fight": {"kind": "pirate", "strength": 1.15}}},
			{"id": "pay", "label": "Offer a toll to be on your way.",
				"effects": [{"kind": "money", "value": -600}, {"kind": "rep", "faction": "free", "value": 4}],
				"outcome": "The pirate captain takes your coin, salutes with two fingers, and recommends a tavern in Ketah."},
		],
	},
	{
		"id": "whale", "title": "The Long Back", "weight": 4.0, "min_day": 2,
		"text": "A great whale surfaces alongside and simply travels with you for a day, blowing, patient, enormous. The crew whisper about omens.",
		"choices": [
			{"id": "respect", "label": "Keep a respectful distance and say nothing.",
				"effects": [{"kind": "morale", "value": 6}, {"kind": "stamina", "value": 4}],
				"outcome": "The whale leaves at dusk. The crew are quieter and steadier than they have been in weeks. Some things are worth more than cargo."},
			{"id": "harvest", "label": "Put a boat in the water.",
				"effects": [{"kind": "cargo", "good": "ivory", "value": 3}, {"kind": "morale", "value": -6}, {"kind": "rep", "faction": "guild", "value": -5}],
				"outcome": "Three crates of sea ivory, and a crew who will not look at you. The Guild fines you for unlicensed whaling."},
		],
	},
	{
		"id": "drifting_crates", "title": "Cargo Adrift", "weight": 5.0, "min_day": 1,
		"text": "Crates bob in a long line across the swell, stencilled in a hand you almost recognise. Something has gone badly wrong for someone, recently.",
		"choices": [
			{"id": "gather", "label": "Fish them out.", "check": {"stat": "nerve", "difficulty": 25},
				"success": {"text": "Nine crates of good trade goods, and not a soul to claim them.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "cargo", "good": "random", "value": 9}]},
				"failure": {"text": "The crates are lashed together and half-awash; hauling them costs you a spar and a day.",
					"effects": [{"kind": "days", "value": 2}, {"kind": "cargo", "good": "random", "value": 3}, {"kind": "hull", "value": -5}]}},
			{"id": "leave", "label": "Leave them. Mark the position for the wreckers.",
				"effects": [{"kind": "rep", "faction": "guild", "value": 4}, {"kind": "money", "value": 90}],
				"outcome": "You log the position and the Guild's salvage men pay you a finder's fee. It is not the exciting answer, but it is the right one."},
		],
	},
	{
		"id": "saint", "title": "A Priest on the Water", "weight": 3.0, "min_day": 4,
		"text": "A monastery boat hails you, carrying a very old priest and a very new leak. He is bound for the next port and can pay only in blessings and information.",
		"choices": [
			{"id": "take", "label": "Take him aboard.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "rep", "faction": "crown", "value": 6}, {"kind": "rumour", "value": 1}],
				"outcome": "The old man blesses your keel, your crew, and — after two glasses — your prospects. He also mentions a cargo glut two ports over that will make you money."},
			{"id": "refuse", "label": "You cannot spare the delay.", "effects": [{"kind": "rep", "faction": "crown", "value": -3}],
				"outcome": "His boat rows away, the old man already bailing with his hat. You feel the season turn slightly against you."},
		],
	},
	{
		"id": "mutiny", "title": "A Gathering at the Bow", "weight": 3.0, "min_day": 6,
		"text": "The crew have stopped singing. There is a knot of them at the bow and they have chosen a spokesman with a scar and a bad memory for your last share-out.",
		"choices": [
			{"id": "pay", "label": "Raise their share and pour the rum.",
				"effects": [{"kind": "money", "value": -480}, {"kind": "morale", "value": 12}],
				"outcome": "The rum does the talking. By midnight they are singing again, and the scarred man is singing loudest."},
			{"id": "punish", "label": "Have the spokesman flogged at the mast.", "check": {"stat": "nerve", "difficulty": 45},
				"success": {"text": "Discipline restored, respect lowered. Nobody speaks to you for a week, but the work gets done.",
					"effects": [{"kind": "morale", "value": -8}, {"kind": "crew", "value": 1}]},
				"failure": {"text": "The flogging is bungled and the crew turn ugly. You lose hands — some to the boat, some to the brig.",
					"effects": [{"kind": "morale", "value": -20}, {"kind": "crew", "value": -6}, {"kind": "days", "value": 1}]}},
			{"id": "talk", "label": "Sit down with them and hear it out.", "check": {"stat": "charisma", "difficulty": 40},
				"success": {"text": "You talk until the lantern is low, and by the end of it they are laughing. Nobody remembers who had the knife.",
					"effects": [{"kind": "morale", "value": 6}, {"kind": "stamina", "value": -3}]},
				"failure": {"text": "They wanted a captain, and for one long evening they decided it would not be you. It ends. You keep the ship. You lose two hands.",
					"effects": [{"kind": "crew", "value": -2}, {"kind": "morale", "value": -10}, {"kind": "money", "value": -300}]}},
		],
	},
	{
		"id": "wreckers", "title": "Lanterns on the Rocks", "weight": 3.0, "min_day": 5,
		"text": "Welcome lights on a reef you do not recognise, swinging slowly, exactly as a harbour light would. The navigator is staring at the chart and shaking their head.",
		"choices": [
			{"id": "investigate", "label": "Investigate the lights.", "check": {"stat": "seamanship", "difficulty": 40},
				"success": {"text": "You come in from the wrong quarter and catch a dozen wreckers on the rocks with a bullseye lantern and a criminally bad map. They flee; you sell the lantern and keep their haul.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "money", "value": 620}, {"kind": "rep", "faction": "guild", "value": 4}]},
				"failure": {"text": "The lights are bait and the wreckers are professionals. You escape the reef with a scraped keel and a lighter hold.",
					"effects": [{"kind": "days", "value": 1}, {"kind": "hull", "value": -14}, {"kind": "money", "value": -260}]}},
			{"id": "avoid", "label": "Steer well wide and post a watch.",
				"effects": [{"kind": "days", "value": 1}, {"kind": "stamina", "value": -2}],
				"outcome": "You stand off, double the watch, and lose a day to caution. The navigator sleeps better for it."},
		],
	},
]

static func by_id(eid: String) -> Dictionary:
	for e in EVENTS:
		if e.id == eid:
			return e
	return {}

## Roll a sea event for the current voyage, weighted by which have unlocked.
static func roll(state: GameState) -> String:
	var pool := []
	for e in EVENTS:
		if state.day >= int(e.min_day):
			pool.append({"value": e.id, "weight": e.weight})
	if pool.is_empty():
		return ""
	return str(state.rng.weighted(pool))

# --- Resolution -----------------------------------------------------------

## Resolve a choice. Returns a card the UI can show:
##   {text, effects: [lines], fight: {kind,strength} or null, done}
static func resolve(state: GameState, event_id: String, choice_id: String) -> Dictionary:
	var ev := by_id(event_id)
	var choice := {}
	for c in ev.get("choices", []):
		if c.id == choice_id:
			choice = c
	if choice.is_empty():
		return {"text": "Nothing happens.", "effects": [], "fight": null}

	var out := {"text": "", "effects": [], "fight": null}

	# Outright actions that are not stat checks.
	if choice.has("check"):
		var stat_name := str(choice.check.stat)
		var difficulty := int(choice.check.difficulty)
		var stats := state.captain_stats()
		var roll_value := int(stats.get(stat_name, 0)) + state.rng.int(0, 20)
		var passed := roll_value >= difficulty
		var branch: Dictionary = choice.success if passed else choice.failure
		out.text = str(branch.get("text", ""))
		out.effects = apply_effects(state, branch.get("effects", []))
		if passed:
			out.effects.push_front("Check passed: %s %d vs %d." % [stat_name.capitalize(), roll_value, difficulty])
		else:
			out.effects.push_front("Check failed: %s %d vs %d." % [stat_name.capitalize(), roll_value, difficulty])
		if branch.has("fight"):
			out.fight = branch.fight
		return out

	if choice.has("resolve"):
		match str(choice.resolve):
			"search":
				out.text = choice.outcome
				out.effects = _resolve_search(state)
			"confiscate":
				out.text = choice.outcome
				out.effects = _resolve_confiscate(state)
		return out

	if choice.has("fight"):
		out.text = "Guns run out. There is no more talking."
		out.fight = choice.fight
		return out

	out.text = str(choice.get("outcome", ""))
	out.effects = apply_effects(state, choice.get("effects", []))
	return out

static func _resolve_search(state: GameState) -> Array:
	## Mirrors the web build's resolveSearch: a medallion can hide contraband,
	## a bribe can satisfy the searchers, and otherwise the hold is seized.
	var out := []
	var illegal := []
	for gid in state.cargo.keys():
		if Data.good(gid).get("tag", "") == "Contraband" or gid == "ivory":
			illegal.append(gid)
	if illegal.is_empty():
		out.append("The boarding party finds nothing more incriminating than a great deal of salt and an unusually philosophical parrot. They wish you a good day.")
		return out

	var medallion := state.relics.has("salt_medallion")
	var roll_value := state.rng.next()
	if medallion and roll_value < 0.55:
		out.append("The searchers pass within a foot of the false bulkhead and do not see it. The medallion grows warm in your pocket. They leave, puzzled.")
		state.heat = maxi(0, state.heat - 4)
		return out
	if state.money >= 250 and roll_value < 0.4:
		out.append("The boarding party is thorough, bored, and open to a small gift. They file a report that describes your hold as \"cabbages, mostly\".")
		state.money = maxi(0, state.money - 250)
		state.adjust_rep({"crown": -2})
		state.heat = maxi(0, state.heat - 3)
		return out

	var lost := []
	for gid in illegal:
		var qty := int(state.cargo[gid])
		state.add_cargo(gid, -qty)
		lost.append("%d %s" % [qty, Data.good(gid).name])
	var fine := mini(state.money, 400 + illegal.size() * 150)
	state.money -= fine
	state.heat = mini(100, state.heat + 22)
	state.adjust_rep({"crown": -10})
	state.add_log("Customs seized %s and fined you %d cr." % [", ".join(lost), fine], "bad")
	out.append("Customs finds the false bulkhead. They seize %s and fine you %d crowns. The officer suggests, insincerely, that you have a pleasant voyage." % [", ".join(lost), fine])
	return out

static func _resolve_confiscate(state: GameState) -> Array:
	var out := []
	var illegal := []
	for gid in state.cargo.keys():
		if Data.good(gid).get("tag", "") == "Contraband" or gid == "ivory":
			illegal.append(gid)
	if illegal.is_empty():
		out.append("There is nothing to confiscate. The officer is almost disappointed. \"We will be watching you anyway,\" she says, and means it.")
		state.heat = mini(100, state.heat + 3)
		return out
	for gid in illegal:
		state.add_cargo(gid, -int(state.cargo[gid]))
	state.heat = maxi(0, state.heat - 12)
	state.adjust_rep({"crown": 4})
	out.append("You hand over the contraband with a clear conscience and a heavy heart. The Crown logs your cooperation. It is, in its way, worth something.")
	return out

## Apply a list of effect dictionaries. Returns human-readable lines.
static func apply_effects(state: GameState, effects: Array) -> Array:
	var out := []
	for e in effects:
		var v := int(e.get("value", 0))
		match str(e.kind):
			"days":
				if v > 0:
					Actions.advance_day(state, v)
					out.append("%d day%s pass." % [v, "s" if v > 1 else ""])
			"money":
				state.money = maxi(0, state.money + v)
				out.append(("Gain %d crowns." % v) if v > 0 else ("Pay %d crowns." % -v))
			"hull":
				state.ship.hull = maxi(1, mini(int(state.ship.max_hull), int(state.ship.hull) + v))
				out.append("Hull %s by %d." % ["repaired" if v > 0 else "damaged", absi(v)])
			"crew":
				state.ship.crew = maxi(1, mini(int(state.ship.max_crew), int(state.ship.crew) + v))
				out.append("%s %d hands." % ["Gained" if v > 0 else "Lost", absi(v)])
			"morale":
				state.morale = int(clamp(state.morale + v, 0, 100))
				out.append("Morale %s." % ("rises" if v > 0 else "falls"))
			"stamina":
				state.stamina = int(clamp(state.stamina + v, 0, state.max_stamina))
				out.append("Stamina %s." % ("restored" if v > 0 else "spent"))
			"rep":
				state.adjust_rep({str(e.faction): v})
				out.append("%s reputation %s." % [str(e.faction).capitalize(), "improves" if v > 0 else "suffers"])
			"cargo":
				var good_id := str(e.get("good", "salt"))
				if good_id == "random":
					good_id = str(state.rng.pick(["salt", "rice", "tea", "cocoa", "rum", "silk"]))
				var room := state.cargo_free()
				var qty := mini(room, v)
				if qty > 0:
					state.add_cargo(good_id, qty)
					out.append("%d crates of %s into the hold." % [qty, Data.good(good_id).name])
				else:
					out.append("No room in the hold for the %s." % Data.good(good_id).name)
			"rumour":
				Actions.buy_rumour_free(state)
				out.append("A rumour worth money, freely given.")
	state.clamp_all()
	return out
