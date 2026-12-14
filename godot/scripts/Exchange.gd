extends RefCounted
class_name Exchange

## Same circuits as src/core/exchange.js. Each good belongs to one circuit.
const ROUTES := [
	{"art": "nell", "name": "Nell Rook", "ship": "Red Finch", "days": 10, "goal": 8, "prize": 650, "legs": [
		["gullhaven", "chandlery", "A gale tore through the rigging lofts"],
		["crescent", "silk", "The court ordered new ceremonial banners"],
		["ironhold", "tea", "The foundry crews are working double shifts"],
		["tidegate", "tea", "A dock fire ruined the tea warehouses"]]},
	{"art": "oswin", "name": "Oswin Reed", "ship": "Millstone", "days": 13, "goal": 14, "prize": 1000, "legs": [
		["ketah", "rice", "A flood spoiled the grain stores"],
		["pelican", "rice", "An influx of miners emptied the granaries"],
		["stoneharrow", "salt", "Heavy rain closed the salt pans"],
		["verdant", "cocoa", "The bazaar lost a cocoa caravan"]]},
	{"art": "tala", "name": "Tala Penn", "ship": "Blue Hour", "days": 16, "goal": 6, "prize": 1250, "legs": [
		["silvershoal", "pearls", "The jewellers won a royal commission"],
		["ashfall", "relics", "A collector opened a private gallery"],
		["spicereach", "spice", "A blight withered the pepper crop"],
		["kelpwick", "rum", "The pearl fleet is stocking up for a long season"]]}
]

static func open(day: int) -> Array:
	var standings := []
	for route in ROUTES:
		standings.append({"start": day, "leg": 0, "wins": 0, "losses": 0, "aboard": 0, "sold": 0, "won": false})
	return standings

static func races(st: GameState) -> Array:
	var out := []
	for i in ROUTES.size():
		var r: Dictionary = st.flags.exchange[i]
		var route: Dictionary = ROUTES[i]
		var leg := int(r.leg)
		var origin: Array = route.legs[leg % route.legs.size()]
		var dest: Array = route.legs[(leg + 1) % route.legs.size()]
		var roll := 0 if leg == 0 else Rng.hash_string("%s|race|%d|%d" % [st.seed_str, i, leg])
		var q := r.duplicate()
		q.merge({"art": route.art, "name": route.name, "ship": route.ship, "goal": route.goal, "prize": route.prize,
			"from": origin[0], "to": dest[0], "good": origin[1], "headline": origin[2],
			"due": int(r.start) + int(route.days) + roll % 3,
			"discount": 15 + roll % 6, "premium": 35 + roll % 11})
		out.append(q)
	return out

static func shift(st: GameState, port: String, good: String, day: int) -> int:
	for i in ROUTES.size():
		var r: Dictionary = st.flags.exchange[i]
		var route: Dictionary = ROUTES[i]
		var leg := int(r.leg)
		var source: Array = route.legs[leg % route.legs.size()]
		if r.won or day < r.start or source[1] != good:
			continue
		var roll := 0 if leg == 0 else Rng.hash_string("%s|race|%d|%d" % [st.seed_str, i, leg])
		if day >= int(r.start) + int(route.days) + roll % 3:
			continue
		if port == source[0]:
			return -(15 + roll % 6)
		if port == route.legs[(leg + 1) % route.legs.size()][0]:
			return 35 + roll % 11
	return 0

static func advance(st: GameState) -> void:
	var quotes := races(st)
	for i in quotes.size():
		var q: Dictionary = quotes[i]
		if st.day < q.due:
			continue
		var r: Dictionary = st.flags.exchange[i]
		if not r.won:
			r.losses += 1
			st.add_log("%s won aboard %s. The shortage has ended." % [q.name, q.ship], "trade")
		r.merge({"start": st.day, "leg": int(r.leg) + 1, "sold": 0, "aboard": 0, "won": false}, true)

static func purchase(st: GameState, good: String, qty: int) -> void:
	var quotes := races(st)
	for i in quotes.size():
		var q: Dictionary = quotes[i]
		if not q.won and q.good == good and st.port == q.from:
			st.flags.exchange[i].aboard += qty

static func cap_cargo(st: GameState, good: String, remaining: int) -> void:
	for i in ROUTES.size():
		var r: Dictionary = st.flags.exchange[i]
		var legs: Array = ROUTES[i].legs
		if r.aboard > 0 and legs[int(r.leg) % legs.size()][1] == good:
			r.aboard = mini(int(r.aboard), remaining)

static func sale(st: GameState, good: String, qty: int) -> String:
	var quotes := races(st)
	for i in quotes.size():
		var q: Dictionary = quotes[i]
		if q.won or q.good != good or st.port != q.to or q.aboard <= 0:
			continue
		var r: Dictionary = st.flags.exchange[i]
		var count := mini(qty, mini(int(r.aboard), int(q.goal - q.sold)))
		r.aboard -= count
		r.sold += count
		if r.sold < q.goal:
			return ""
		r.won = true
		r.wins += 1
		st.money += int(q.prize)
		return " Beat %s to port! +%d cr. Normal prices resume." % [q.name, q.prize]
	return ""
