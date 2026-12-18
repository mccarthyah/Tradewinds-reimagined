extends SceneTree

## Headless smoke test. Runs the real rules against a real save-shaped state,
## with no rendering, so the port can be verified in CI or on a build box:
##
##   godot --headless --path godot -s res://tests/smoke.gd
##
## Exits 0 when every assertion holds, 1 otherwise.

var failures := 0
var checks := 0

func check(cond: bool, why: String) -> void:
	checks += 1
	if not cond:
		failures += 1
		printerr("FAIL: ", why)
	else:
		print("ok   ", why)


func _init() -> void:
	print("Tradewinds — headless smoke test\n")
	run_all()

func run_all() -> void:

	# --- Data integrity
	check(Data.GOODS.size() == 12, "twelve commodities")
	check(Data.PORTS.size() == 12, "twelve harbours")
	check(Data.SHIPS.size() == 6, "six hulls")
	check(Data.CONSORTS.size() == 3, "three consort classes")
	check(Data.CAPTAINS.size() == 3, "three captains")

	for p in Data.PORTS:
		check(not Data.good(p.specialty).is_empty(), "%s has a real specialty" % p.name)
		for d in p.demand:
			check(not Data.good(d).is_empty(), "%s demand '%s' exists" % [p.name, d])

	# --- New voyage shape
	var st := GameState.new_voyage("mara")
	check(st.money == 6000, "Mara starts with 6000 crowns")
	check(st.ship.id == "sloop", "starts in the Coastal Sloop")
	check(st.cargo_free() == 30, "sloop holds 30 crates")
	check(st.quests.size() == 1, "one starting quest")
	check(st.log.size() == 1, "one opening log entry")
	check(Data.port(st.port).name == "Gullhaven", "starts at Gullhaven")

	# --- Determinism: same seed, same prices
	var a := GameState.new_voyage("mara")
	var b := GameState.new_voyage("mara")
	a.seed_str = "fixed-seed"
	b.seed_str = "fixed-seed"
	check(Economy.buy_price(a, "gullhaven", "salt") == Economy.buy_price(b, "gullhaven", "salt"),
		"prices are deterministic for a seed")
	check(Economy.buy_price(a, "gullhaven", "salt") != Economy.sell_price(a, "gullhaven", "salt"),
		"buy and sell differ (spread exists)")

	# --- Specialty pricing: a port's own good is cheap there
	var salt_at_stoneharrow := Economy.price_for(a, "stoneharrow", "salt")
	var salt_at_gullhaven := Economy.price_for(a, "gullhaven", "salt")
	check(salt_at_stoneharrow < salt_at_gullhaven, "specialty port is cheaper for its own good")

	# --- Trading
	var before := a.money
	var r := Actions.trade_buy(a, "chandlery", 5)
	check(bool(r.ok), "can buy chandlery at Gullhaven")
	check(a.money < before, "buying costs money")
	check(int(a.cargo.get("chandlery", 0)) == 5, "cargo lands in the hold")
	var sell := Actions.trade_sell(a, "chandlery", 5)
	check(bool(sell.ok), "can sell the chandlery again")
	check(int(a.cargo.get("chandlery", 0)) == 0, "sold cargo leaves the hold")

	# Hold limit
	a.cargo = {}
	a.capacity = 3
	var over := Actions.trade_buy(a, "salt", 50)
	check(int(a.cargo.get("salt", 0)) <= 3, "cannot exceed the hold")

	# --- Illegal goods raise heat in a Crown port
	var c := GameState.new_voyage("idris")
	c.port = "gullhaven"
	c.cargo = {"powder": 10}
	var heat_before := c.heat
	var il := Actions.trade_sell(c, "powder", 10)
	check(bool(il.ok), "contraband can be sold under the counter")
	check(c.heat > heat_before, "selling contraband raises heat")
	check(Data.illegal_at("gullhaven", "powder"), "powder is illegal at a Crown port")
	check(not Data.illegal_at("ashfall", "powder"), "powder is legal in a pirate cove")

	# --- Voyage: days pass, ports change, charts fill in
	var d := GameState.new_voyage("seraphine")
	var day_before := d.day
	var known_before := d.discovered.size()
	var card := Actions.begin_voyage(d, "crescent")
	check(d.day > day_before, "sailing takes time")
	Actions.apply_hazard(d, card.hazard)
	d.flags.erase("pending_fight")
	Actions.arrive_at(d, "crescent")
	check(d.port == "crescent", "arrived at Port Crescent")
	check(d.discovered.size() >= known_before, "chart does not lose knowledge")
	check(d.discovered.has("crescent"), "arrived port is charted")

	check(Actions.travel_cost("gullhaven", "spicereach").days >= 1, "far ports take at least a day")
	check(Actions.travel_cost("gullhaven", "stoneharrow").days <
		Actions.travel_cost("gullhaven", "silvershoal").days, "near ports are faster than far ones")

	# --- Battle: a fight resolves and mutates the world
	var e := GameState.new_voyage("idris")
	e.ship.guns = 30
	e.ship.hull = 200
	e.ship.max_hull = 200
	var bt := Actions.battle_setup(e, "pirate", 0.5)
	check(not bt.is_empty(), "battle can be set up")
	check(int(bt.enemy.hull) > 0, "the enemy has a hull")
	var guard := 0
	while not bool(bt.over) and guard < 40:
		Actions.battle_action(e, "broadside")
		guard += 1
	check(guard < 40, "battle terminates")
	check(e.battle == null, "battle state is cleared afterwards")
	check(str(bt.get("result", "")) != "", "battle recorded a result")

	# --- Ship purchase and upgrades
	var f := GameState.new_voyage("mara")
	f.money = 200000
	var ship_res := Actions.buy_ship(f, "brig")
	check(bool(ship_res.ok), "can buy the Brigantine")
	check(f.ship.id == "brig", "now sailing the brig")
	check(f.capacity == 60, "hold matches the new hull")
	var up := Actions.buy_upgrade(f, "storeroom")
	check(bool(up.ok), "fitted the storeroom")
	check(f.capacity == 68, "storeroom adds 8 hold")
	check(not bool(Actions.buy_upgrade(f, "storeroom").ok), "cannot fit the same upgrade twice")

	# --- Consorts
	var g := GameState.new_voyage("mara")
	g.money = 100000
	var base_hold := g.capacity_of()
	var cons := Actions.commission_consort(g, "barge")
	check(bool(cons.ok), "commissioned a Salt Barge")
	check(g.capacity_of() == base_hold + 52, "consort hold adds to the convoy")
	check(g.fleet_ships().size() == 1, "one consort in company")
	check(g.upkeep_per_day() > GameState.new_voyage("mara").upkeep_per_day(), "consorts cost upkeep")
	Actions.commission_consort(g, "picket")
	Actions.commission_consort(g, "ketch")
	var fourth := Actions.commission_consort(g, "picket")
	check(not bool(fourth.ok), "cannot exceed three consorts")

	# --- Bank & loans
	var h := GameState.new_voyage("mara")
	var dep := Actions.bank_deposit(h, 1000)
	check(bool(dep.ok) and int(h.bank) == 1000, "deposit moves money into the bank")
	check(bool(Actions.bank_withdraw(h, 400).ok) and int(h.bank) == 600, "withdrawal works")
	var loan := Actions.take_loan(h, 1000)
	check(bool(loan.ok), "can take a Guild loan")
	check(h.debt == 1120, "loan carries a 12% fee")
	var past := Actions.take_loan(h, 999999)
	check(not bool(past.ok), "credit limit is enforced")

	# --- Quests tick and complete
	var q := GameState.new_voyage("mara")
	var quest: Dictionary = q.quests[0]
	q.port = "crescent"
	Actions.quest_tick(q)
	check(int(quest.stage) == 1, "reaching Port Crescent advances the starter quest")
	q.money = 20000
	Actions.quest_tick(q)
	check(int(quest.stage) == 2, "amassing 15,000 crowns advances stage two")
	Actions.quest_tick(q)
	check(not quest.get("done", false), "return requires explicit payment")
	check(Actions.pay_contract(q).ok and q.money == 7500, "pay 15,000 and receive 2,500 once")
	check(not Actions.pay_contract(q).ok, "cannot pay twice")

	# --- Save round-trip
	var s := GameState.new_voyage("seraphine")
	s.add_cargo("silk", 7)
	s.money = 4321
	s.day = 12
	var test_path := "res://.godot/voyage-test-%d.json" % OS.get_process_id()
	s.rng.next()
	check(s.save(test_path), "save writes to isolated slot")
	var loaded := GameState.load_game(test_path)
	check(loaded != null, "save reads back")
	if loaded != null:
		check(loaded.money == 4321, "money survives the round trip")
		check(loaded.day == 12, "day survives the round trip")
		check(int(loaded.cargo.get("silk", 0)) == 7, "cargo survives the round trip")
		check(loaded.captain_id == "seraphine", "captain survives the round trip")
		check(loaded.seed_str == s.seed_str, "seed survives, so markets do too")
		check(loaded.rng_seed == s.rng_seed, "rng state survives")
		check(loaded.rng.next() == s.rng.next(), "next draw survives reload")
	s.money = 100
	check(s.save(test_path), "second save rotates backup")
	var damaged := FileAccess.open(test_path, FileAccess.WRITE)
	if damaged != null:
		damaged.store_string("{")
		damaged.close()
	var fallback := GameState.load_game(test_path)
	check(fallback != null and fallback.money == 4321, "truncated save recovers from backup")
	GameState.clear_save(test_path)

	# --- Events all resolve without crashing
	var ev_state := GameState.new_voyage("mara")
	for ev in SeaEvents.EVENTS:
		for choice in ev.choices:
			var res := SeaEvents.resolve(ev_state, ev.id, choice.id)
			check(res.has("text"), "event %s / %s resolves" % [ev.id, choice.id])
	ev_state.flags.erase("pending_fight")

	var merchant := GameState.new_voyage("mara")
	Actions.trade_buy(merchant, "chandlery", 8)
	check(Exchange.shift(merchant, "gullhaven", "chandlery", 1) == -15, "race surplus")
	merchant.port = "crescent"
	Actions.trade_sell(merchant, "chandlery", 3)
	merchant = GameState.from_dict(JSON.parse_string(JSON.stringify(merchant.to_dict())))
	check(Exchange.races(merchant)[0].sold == 3, "partial race saved")
	var purse := merchant.money
	var delivery := Actions.trade_sell(merchant, "chandlery", 5)
	check(merchant.money - purse == delivery.revenue + 650, "race prize paid")
	check(Exchange.shift(merchant, "crescent", "chandlery", 1) == 0, "shortage resolved")
	Actions.advance_day(merchant, 13)
	check(Exchange.races(merchant)[0].wins == 1 and Exchange.races(merchant)[0].losses == 0, "win retained")
	check(Exchange.races(merchant)[1].losses == 1 and Exchange.races(merchant)[1].leg == 1, "rival advances")
	var legacy_race := merchant.to_dict()
	legacy_race.flags.erase("exchange")
	check(Exchange.races(GameState.from_dict(legacy_race))[0].start == 14, "old save opens fresh races")

	# --- Ending thresholds
	var end_state := GameState.new_voyage("mara")
	check(Actions.determine_ending(end_state).key == "retired", "a fresh captain would retire quietly")
	end_state.money = 300000
	check(Actions.determine_ending(end_state).key == "baron", "300k makes a baron")
	end_state.money = 600000
	check(Actions.determine_ending(end_state).key == "legend", "600k makes a legend")

	print("\n%d checks, %d failures" % [checks, failures])
	quit(1 if failures > 0 else 0)
