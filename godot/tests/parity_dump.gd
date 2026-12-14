extends SceneTree

## Dump the same deterministic trace as tools/parity-dump.mjs, for the Godot
## implementation. tools/parity.mjs then diffs the two files field by field.
##
##   godot --headless --path godot -s res://tests/parity_dump.gd -- /tmp/godot.json

const SEED := "parity-fixed-seed"
const OUT_PATH := "user://parity.json"


func _init() -> void:
	var target := OUT_PATH
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		target = args[0]

	var trace := {
		"seed": SEED,
		"prices": {},
		"stocks": {},
		"bands": {},
		"derived": {},
		"trade": {},
		"voyage": {},
		"battle": {},
		"rng": [],
	}

	# --- Prices, stock, fairness bands for every (port, good).
	var s0 := _seeded()
	for p in Data.PORTS:
		for g in Data.GOODS:
			var key := "%s|%s" % [p.id, g.id]
			trace.prices[key] = {
				"buy": Economy.buy_price(s0, p.id, g.id),
				"sell": Economy.sell_price(s0, p.id, g.id),
				"fair": Economy.price_for(s0, p.id, g.id),
			}
			trace.stocks[key] = Economy.stock_for(s0, p.id, g.id)
			trace.bands[key] = Economy.fair_band(s0, p.id, g.id)

	# --- Derived values.
	var s1 := _seeded()
	s1.money = 6000
	s1.capacity = 30
	trace.derived.upkeep = s1.upkeep_per_day()

	# --- A trade sequence.
	var s2 := _seeded()
	var trade_log := []
	for pair in [["chandlery", 5], ["salt", 3], ["rice", 4]]:
		var r := Actions.trade_buy(s2, pair[0], int(pair[1]))
		trade_log.append({
			"good": pair[0], "qty": int(pair[1]), "ok": r.ok,
			"money": s2.money, "cargo": s2.cargo.duplicate(),
		})
	trace.trade = {"log": trade_log, "money": s2.money, "used": s2.cargo_used()}

	# --- Voyage costs from Gullhaven to every port.
	var s3 := _seeded()
	for p in Data.PORTS:
		if p.id == "gullhaven":
			continue
		var base := Actions.travel_cost("gullhaven", p.id)
		var ship := Actions.travel_cost_for_ship(s3, p.id)
		trace.voyage[p.id] = {
			"days": ship.days,
			"dist": snappedf(base.dist, 0.000001),
			"food": ship.food_cost,
		}

	# --- A battle, driven to a conclusion by the same fixed policy.
	var s4 := _seeded()
	s4.ship.guns = 30
	s4.ship.hull = 200
	s4.ship.max_hull = 200
	var b := Actions.battle_setup(s4, "pirate", 0.5)
	trace.battle.setup = {
		"enemyName": b.enemy.name, "enemyHull": b.enemy.hull, "enemyGuns": b.enemy.guns,
		"enemyCrew": b.enemy.crew, "wind": b.wind,
		"playerGuns": b.player.guns, "lootMoney": b.loot.money,
		"lootGood": b.loot.good, "lootQty": b.loot.qty,
	}
	var rounds := []
	var guard := 0
	while not bool(b.over) and guard < 40:
		rounds.append({
			"round": b.round, "playerHull": b.player.hull, "enemyHull": b.enemy.hull,
		})
		var act := "board" if int(b.enemy.hull) <= int(b.enemy.max_hull) * 0.72 else "broadside"
		var out := Actions.battle_action(s4, act)
		if out.done:
			break
		guard += 1
	trace.battle.rounds = rounds
	trace.battle.final = {
		"over": b.over, "result": b.result, "playerHull": b.player.hull,
		"enemyHull": b.enemy.hull, "money": s4.money, "morale": s4.morale,
		"rep": s4.rep.duplicate(),
	}

	trace.stories = {}
	trace.tactics = []
	for pair in [["mara", "crescent"], ["idris", "ketah"], ["seraphine", "ironhold"]]:
		var story := GameState.new_voyage(pair[0])
		story.port = pair[1]
		Actions.quest_tick(story)
		story.money = 20000
		story.letters.append({"kind": "passage"})
		story.relics.append("saint_anchor")
		Actions.quest_tick(story)
		Actions.quest_tick(story)
		if pair[0] == "mara":
			Actions.pay_contract(story)
		trace.stories[pair[0]] = [story.stats.quests, story.quests[0].stage, story.money]
		for n in range(1, 13):
			var st := GameState.new_voyage(pair[0])
			st.rng = Rng.Stream.new(n)
			var duel := Actions.battle_setup(st)
			for action in ["broadside", "manoeuvre", "broadside", "repair", "broadside", "board"]:
				if st.battle == null:
					break
				Actions.battle_action(st, action)
				trace.tactics.append([duel.player.hull, duel.enemy.hull, duel.player.crew, duel.enemy.crew,
					duel.player.reload, duel.player.repairs, duel.player.advantage, duel.result])
	var customs := _seeded()
	customs.seed_str = "probe"
	customs.rng = Rng.Stream.new(3)
	customs.cargo.ivory = 8
	Actions.trade_sell(customs, "ivory", 8)
	Actions.bank_deposit(customs, 1000)
	Actions.advance_day(customs, 6)
	trace.accounts = [customs.money, customs.bank, customs.net_worth(), customs.cargo.get("ivory", 0), customs.heat]

	# --- The RNG stream itself.
	var race := _seeded()
	Actions.trade_buy(race, "chandlery", 8)
	race.port = "crescent"
	Actions.trade_sell(race, "chandlery", 3)
	trace.exchange = [Exchange.races(race)]
	Actions.trade_sell(race, "chandlery", 5)
	trace.exchange.append(race.money)
	trace.exchange.append(Exchange.races(race))
	for cycle in 8:
		Actions.advance_day(race, 10)
		var quotes := []
		for q in Exchange.races(race):
			quotes.append([q, Economy.price_for(race, q.from, q.good), Economy.stock_for(race, q.to, q.good)])
		trace.exchange.append(quotes)

	var rs := _seeded()
	var draws := []
	for i in 12:
		draws.append(snappedf(rs.rng.next(), 0.000000001))
	trace.rng = draws

	var f := FileAccess.open(target, FileAccess.WRITE)
	if f == null:
		printerr("cannot write ", target)
		quit(1)
		return
	f.store_string(JSON.stringify(trace, " "))
	f.close()
	print("wrote ", target)
	quit(0)


## The same fixed state the JS dump builds: Mara's new game, fixed seed and a
## freshly-hashed RNG, before any rule has stepped it.
func _seeded() -> GameState:
	var s := GameState.new_voyage("mara")
	s.seed_str = SEED
	s.rng_seed = Rng.hash_string(SEED)
	s.rng = Rng.Stream.new(s.rng_seed)
	return s
