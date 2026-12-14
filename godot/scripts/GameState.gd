extends RefCounted
class_name GameState

## The whole voyage. Mirrors the web build's save shape closely enough that
## rules read the same, but keys are snake_case and containers are typed.

const SAVE_PATH := "user://voyage.json"
const SAVE_VERSION := 1

var version := SAVE_VERSION
var seed_str := ""
var rng_seed := 0
var captain_id := "mara"
var captain := {}
var day := 1
var money := 5000
var bank := 0.0
var debt := 0
var ship := {}
var cargo := {}
var capacity := 30
var officers: Array = []
var relics: Array = []
var port := "gullhaven"
var rep := {"crown": 0, "guild": 10, "free": 0}
var stamina := 100
var max_stamina := 100
var heat := 0
var morale := 60
var rumours: Array = []
var log: Array = []
var discovered: Array = ["gullhaven", "crescent", "tidegate", "ketah"]
var letters: Array = []
var quests: Array = []
var flags := {"exchange": Exchange.open(1)}
var battle = null
var pending_voyage = null
var last_battle = null
var ending = null
var stats := {
	"days_at_sea": 0,
	"battles": 0,
	"battles_won": 0,
	"best_sale": 0,
	"quests": 0,
}

## A single shared stream, seeded per save. Every rule that needs randomness
## steps it exactly once, in the same order as the web build.
var rng: Rng.Stream


static func new_voyage(cid: String) -> GameState:
	var s := GameState.new()
	s.captain_id = cid
	s.captain = Data.captain(cid)
	s.seed_str = "verge-%s-%d" % [cid, Time.get_unix_time_from_system()]
	s.rng_seed = Rng.hash_string(s.seed_str)
	s.rng = Rng.Stream.new(s.rng_seed)
	s.money = int(s.captain.start_money)
	s.ship = {
		"id": "sloop",
		"name": "The Quiet Ledger",
		"hull": 62,
		"max_hull": 62,
		"crew": 14,
		"max_crew": 14,
		"guns": 4,
		"upgrades": [],
		"fleet": [],
	}
	s.capacity = 30
	if cid == "seraphine":
		s.ship.name = "The Longitude"
		s.relics.append("brass_astrolabe")
		s.rep.crown = -6
	elif cid == "idris":
		s.ship.name = "The Salt Debt"
		s.rep.free = -8
		s.rep.crown = 6
	else:
		s.ship.name = "The Quiet Ledger"
		s.rep.guild = 18
	s.quests.append(starter_quest(cid))
	var openings := {
		"mara": "Signed the articles at Gullhaven. The Quiet Ledger is mine, and so is the debt.",
		"idris": "Cast off from Gullhaven before the Guild could change its mind about the sloop.",
		"seraphine": "Slipped Gullhaven at first light. Nobody at the Admiralty expects this hull to float.",
	}
	s.add_log(openings.get(cid, openings.mara), "travel")
	return s


static func starter_quest(cid: String) -> Dictionary:
	if cid == "mara":
		return {
			"id": "starter", "kind": "story", "title": "The Missing Sister", "giver": "Mara Vell",
			"desc": "Your sister Iora was last seen at Port Crescent, keeping the Guild's books. Find out who is holding her, and why the ledger's pages end mid-sentence.",
			"stages": [
				{"text": "Make port in Port Crescent and ask about Iora.", "kind": "reach", "port": "crescent", "done": false},
				{"text": "Amass 15,000 crowns to buy her contract.", "kind": "money", "require_money": 15000, "done": false},
				{"text": "Pay the Guild 15,000 crowns at the Port Crescent office.", "kind": "payment", "port": "crescent", "done": false},
			],
			"stage": 0, "reward": {"money": 2500, "rep": {"guild": 8},
				"log": "Iora is free. Somewhere behind her eyes, the sea is still counting."},
		}
	if cid == "idris":
		return {
			"id": "starter", "kind": "story", "title": "The Brother's Wake", "giver": "Idris Kahal",
			"desc": "Your brother Kallu vanished collecting a debt on the Salt Guild's behalf. The debt was never paid. Find out what became of him.",
			"stages": [
				{"text": "Make port in Ketah Bazaar and ask the Free Captains.", "kind": "reach", "port": "ketah", "done": false},
				{"text": "Recover a relic the Captain's Court wants — any relic will do.", "kind": "relic", "done": false},
				{"text": "Return to Ketah Bazaar with the relic.", "kind": "reach", "port": "ketah", "done": false},
			],
			"stage": 0, "reward": {"money": 1800, "rep": {"free": 12},
				"log": "The Captain's Court tells you where Kallu went. You do not sleep that night."},
		}
	return {
		"id": "starter", "kind": "story", "title": "The Stolen Chart", "giver": "Seraphine Quill",
		"desc": "Your father's charts were sold to the Crown at Ironhold. Recover the survey that shows the safe channels east of the Far Shoals.",
		"stages": [
			{"text": "Make port in Ironhold and find the Admiralty's survey office.", "kind": "reach", "port": "ironhold", "done": false},
			{"text": "Obtain a letter of passage from the Governor's office (or bribe the clerk).", "kind": "letter", "done": false},
			{"text": "Return to Ironhold and present it.", "kind": "reach", "port": "ironhold", "done": false},
		],
		"stage": 0, "reward": {"money": 2200, "rep": {"crown": 10},
			"log": "The survey is yours — and with it, a channel the Crown's frigates cannot follow."},
	}


# --- Derived values ------------------------------------------------------

func ship_def() -> Dictionary:
	return Data.ship(ship.get("id", "sloop"))

func fleet_ships() -> Array:
	return ship.get("fleet", []).filter(func(f): return f != null)

func fleet_defs() -> Array:
	var out := []
	for f in fleet_ships():
		out.append(Data.consort(f.id))
	return out

func capacity_of() -> int:
	var extra := 0
	for c in fleet_defs():
		extra += int(c.hold)
	return max(0, capacity + extra)

func cargo_used() -> int:
	var n := 0
	for k in cargo:
		n += int(cargo[k])
	return n

func cargo_free() -> int:
	return max(0, capacity_of() - cargo_used())

func upkeep_per_day() -> int:
	var base := int(ship_def().upkeep)
	var crew_share := int(round(int(ship.crew) * 0.22))
	var consorts := 0
	for c in fleet_defs():
		consorts += int(c.upkeep)
	return base + crew_share + consorts

func convoy_drag() -> float:
	var d := 0.0
	for c in fleet_defs():
		d += float(c.drag)
	return d

func captain_stats() -> Dictionary:
	var s: Dictionary = captain.stats.duplicate()
	var bonus: Dictionary = captain.get("bonus", {})
	if bonus.has("stat"):
		s[bonus.stat] = int(s.get(bonus.stat, 0)) + int(bonus.value)
	if relics.has("drowned_crown"):
		s.nerve = int(s.nerve) + 4
	if relics.has("brass_astrolabe"):
		s.seamanship = int(s.seamanship) + 5
	if officers.has("navigator"):
		s.seamanship = int(s.seamanship) + 4
	if relics.has("bosun_whistle"):
		s.charisma = int(s.charisma) + 3
	if morale >= 75:
		s.charisma = int(s.charisma) + 3
	if morale <= 25:
		s.charisma = int(s.charisma) - 4
	return s

func net_worth() -> int:
	var cargo_value := 0
	for k in cargo:
		cargo_value += int(cargo[k]) * 40
	return money + int(bank) + cargo_value - debt

func rank_name() -> String:
	var w := net_worth()
	if w >= 250000: return "Pirate Queen"
	if w >= 120000: return "Sea Baron"
	if w >= 60000: return "Merchant Prince"
	if w >= 30000: return "Wealthy Trader"
	if w >= 15000: return "Shipmaster"
	if w >= 6000: return "Free Trader"
	return "Deckhand"

func faction_label(value: int) -> String:
	if value >= 40: return "Champion"
	if value >= 20: return "Trusted"
	if value >= 5: return "Friendly"
	if value > -5: return "Neutral"
	if value > -20: return "Distrusted"
	if value > -40: return "Hostile"
	return "Hunted"

func port_def() -> Dictionary:
	return Data.port(port)


# --- Mutators ------------------------------------------------------------

func add_log(text: String, kind := "info") -> void:
	log.push_front({"day": day, "text": text, "kind": kind})
	if log.size() > 200:
		log.pop_back()

func add_cargo(good_id: String, qty: int) -> void:
	cargo[good_id] = int(cargo.get(good_id, 0)) + qty
	if int(cargo[good_id]) <= 0:
		cargo.erase(good_id)
	if qty < 0:
		Exchange.cap_cargo(self, good_id, int(cargo.get(good_id, 0)))

func adjust_rep(changes: Dictionary) -> void:
	var gain := 1.5 if relics.has("drowned_crown") else 1.0
	for faction in changes:
		if not rep.has(faction):
			continue
		rep[faction] = int(clamp(float(rep[faction]) + float(changes[faction]) * gain, -100.0, 100.0))

func clamp_all() -> void:
	stamina = int(clamp(stamina, 0, max_stamina))
	morale = int(clamp(morale, 0, 100))
	heat = int(clamp(heat, 0, 100))
	for f in rep:
		rep[f] = int(clamp(rep[f], -100, 100))
	if money < 0:
		money = 0
	if int(ship.hull) < 1:
		ship.hull = 1


# --- Persistence ---------------------------------------------------------

func to_dict() -> Dictionary:
	return {
		"version": version,
		"seed_str": seed_str,
		"rng_seed": rng_seed,
		"rng_state": rng.a,
		"captain_id": captain_id,
		"day": day,
		"money": money,
		"bank": bank,
		"debt": debt,
		"ship": ship,
		"cargo": cargo,
		"capacity": capacity,
		"officers": officers,
		"relics": relics,
		"port": port,
		"rep": rep,
		"stamina": stamina,
		"max_stamina": max_stamina,
		"heat": heat,
		"morale": morale,
		"rumours": rumours,
		"log": log.slice(0, 200),
		"discovered": discovered,
		"letters": letters,
		"quests": quests,
		"flags": flags,
		"stats": stats,
		"ending": ending,
		"pending_voyage": pending_voyage,
		"battle": battle,
	}

static func from_dict(d: Dictionary) -> GameState:
	if int(d.get("version", 0)) != SAVE_VERSION:
		return null
	var s := GameState.new()
	s.version = int(d.version)
	s.seed_str = str(d.get("seed_str", ""))
	s.rng_seed = int(d.get("rng_seed", 0))
	s.rng = Rng.Stream.new(int(d.get("rng_state", s.rng_seed)))
	s.captain_id = str(d.get("captain_id", "mara"))
	s.captain = Data.captain(s.captain_id)
	s.day = int(d.get("day", 1))
	s.money = int(d.get("money", 0))
	s.bank = float(d.get("bank", 0.0))
	s.debt = int(d.get("debt", 0))
	s.ship = d.get("ship", {})
	s.cargo = d.get("cargo", {})
	s.capacity = int(d.get("capacity", 30))
	s.officers = d.get("officers", [])
	s.relics = d.get("relics", [])
	s.port = str(d.get("port", "gullhaven"))
	s.rep = d.get("rep", {"crown": 0, "guild": 0, "free": 0})
	s.stamina = int(d.get("stamina", 100))
	s.max_stamina = int(d.get("max_stamina", 100))
	s.heat = int(d.get("heat", 0))
	s.morale = int(d.get("morale", 60))
	s.rumours = d.get("rumours", [])
	s.log = d.get("log", [])
	s.discovered = d.get("discovered", ["gullhaven"])
	s.letters = d.get("letters", [])
	s.quests = d.get("quests", [])
	for quest in s.quests:
		if quest.get("id") == "starter":
			quest.stages = starter_quest(s.captain_id).stages
	s.flags = d.get("flags", {}).duplicate(true)
	if not s.flags.has("exchange"):
		s.flags.exchange = Exchange.open(s.day)
	s.stats = d.get("stats", {"days_at_sea": 0, "battles": 0, "battles_won": 0, "best_sale": 0, "quests": 0})
	s.ending = d.get("ending", null)
	if s.ship.is_empty():
		return null
	if not s.ship.has("fleet"):
		s.ship.fleet = []
	s.pending_voyage = d.get("pending_voyage")
	s.battle = d.get("battle")
	if s.battle != null:
		# JSON duplicates nested dictionaries. Reconnect the live fleet hulls.
		for c in s.battle.player.consorts:
			c.ref = null
			for ship_ref in s.ship.fleet:
				if ship_ref.name == c.name:
					c.ref = ship_ref
					break
	return s

func save(path: String = SAVE_PATH) -> bool:
	# Keep one known-good file even if the previous write was interrupted.
	var tmp := path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		return false
	var written := f.store_string(JSON.stringify(to_dict()))
	f.close()
	if not written:
		return false
	var dir := DirAccess.open(path.get_base_dir())
	if dir == null:
		return false
	var name := path.get_file()
	if FileAccess.file_exists(path) and _read_slot(path) != null:
		if dir.rename(name, name + ".bak") != OK:
			return false
	return dir.rename(name + ".tmp", name) == OK

static func has_save(path: String = SAVE_PATH) -> bool:
	return FileAccess.file_exists(path) or FileAccess.file_exists(path + ".bak")

static func _read_slot(path: String) -> GameState:
	if not FileAccess.file_exists(path):
		return null
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(path)) != OK or not json.data is Dictionary:
		return null
	var d: Dictionary = json.data
	if not d.get("ship") is Dictionary or not d.ship.has("id") or not d.get("quests", []) is Array:
		return null
	return from_dict(d)

static func load_game(path: String = SAVE_PATH) -> GameState:
	var s := _read_slot(path)
	return s if s != null else _read_slot(path + ".bak")

static func clear_save(path: String = SAVE_PATH) -> void:
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))
