extends RefCounted
class_name Actions

## Every rule that changes the world lives here, one function per player
## decision. Ported from the web build with the same numbers, so balance
## carries over: same spreads, same fines, same hazard table.

# --- Trading --------------------------------------------------------------

static func trade_buy(state: GameState, good_id: String, qty: int) -> Dictionary:
	var g := Data.good(good_id)
	if g.is_empty():
		return {"ok": false, "msg": "No such cargo."}
	qty = mini(qty, state.cargo_free())
	qty = mini(qty, int(floor(Economy.stock_for(state, state.port, good_id) * 0.6)))
	if qty <= 0:
		return {"ok": false, "msg": "Hold is full."}
	var price := Economy.buy_price(state, state.port, good_id)
	var cost := price * qty
	if cost > state.money:
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= cost
	state.add_cargo(good_id, qty)
	Exchange.purchase(state, good_id, qty)
	state.add_log("Bought %d × %s at %s for %d cr." % [qty, g.name, Data.port(state.port).name, cost], "trade")
	return {"ok": true, "msg": "Bought %d %s." % [qty, g.name], "qty": qty, "cost": cost}

static func trade_sell(state: GameState, good_id: String, qty: int) -> Dictionary:
	var g := Data.good(good_id)
	if g.is_empty():
		return {"ok": false, "msg": "No such cargo."}
	qty = mini(qty, int(state.cargo.get(good_id, 0)))
	if qty <= 0:
		return {"ok": false, "msg": "None in the hold."}
	var price := Economy.sell_price(state, state.port, good_id)
	var revenue := price * qty
	state.money += revenue
	state.stats.best_sale = maxi(int(state.stats.best_sale), revenue)
	var bonus := Exchange.sale(state, good_id, qty)
	state.add_cargo(good_id, -qty)

	if Data.illegal_at(state.port, good_id):
		state.heat = int(clamp(state.heat + qty * 3, 0, 100))
		if qty >= 3 and state.rng.chance(0.08 + state.heat / 900.0):
			var fine := mini(state.money, 200 + qty * 35)
			state.money -= fine
			state.adjust_rep({"crown": -6})
			state.heat = int(clamp(state.heat + 10, 0, 100))
			state.add_log("Customs caught the %s sale. Fine of %d cr." % [g.name, fine], "bad")
			return {"ok": true, "msg": "Sold %d %s — but customs were watching. Fined %d cr." % [qty, g.name, fine],
				"qty": qty, "revenue": revenue, "caught": true}

	state.money = int(round(state.money))
	state.add_log("Sold %d × %s at %s for %d cr." % [qty, g.name, Data.port(state.port).name, revenue] + bonus, "trade")
	return {"ok": true, "msg": "Sold %d %s for %d cr." % [qty, g.name, revenue] + bonus, "qty": qty, "revenue": revenue}

static func trade_max(state: GameState, good_id: String, mode: String) -> Dictionary:
	if mode == "buy":
		var price := Economy.buy_price(state, state.port, good_id)
		var qty := mini(state.cargo_free(), int(floor(state.money / float(price))))
		qty = mini(qty, int(floor(Economy.stock_for(state, state.port, good_id) * 0.6)))
		return trade_buy(state, good_id, qty)
	return trade_sell(state, good_id, int(state.cargo.get(good_id, 0)))

# --- Time -----------------------------------------------------------------

static func advance_day(state: GameState, days := 1) -> void:
	for i in days:
		state.day += 1
		Exchange.advance(state)
		state.stats.days_at_sea = int(state.stats.days_at_sea) + 1
		var upkeep := state.upkeep_per_day()
		if state.money >= upkeep:
			state.money -= upkeep
		else:
			state.money = 0
			state.morale = int(clamp(state.morale - 2, 0, 100))
		if state.debt > 0:
			state.debt = int(round(state.debt * 1.004))
			if state.day % 7 == 0 and state.money > 0:
				var service := mini(state.money, int(round(state.debt * 0.06)))
				state.money -= service
				state.debt -= service
		if state.bank > 0:
			var rate := 0.0105 if state.officers.has("purser") else 0.009
			if state.day % 7 == 0:
				state.bank = round(state.bank * (1.0 + rate) * 100.0) / 100.0
		if not state.rumours.is_empty():
			state.rumours = state.rumours.filter(func(r): return int(r.until) >= state.day)
		if state.day % 3 == 0:
			state.heat = int(clamp(state.heat - 1, 0, 100))
	state.clamp_all()

static func voyage_word(days: int) -> String:
	if days <= 2: return "a short run"
	if days <= 5: return "a few days"
	if days <= 8: return "a week"
	return "a long passage"

static func travel_cost(from_id: String, to_id: String) -> Dictionary:
	var a := Data.port(from_id)
	var b := Data.port(to_id)
	var dx := (float(a.x) - float(b.x)) * 1.5
	var dy := float(a.y) - float(b.y)
	var dist := sqrt(dx * dx + dy * dy)
	return {"days": maxi(1, int(round(dist * 9.0 + 1.0))), "dist": dist}

static func travel_cost_for_ship(state: GameState, to_id: String, from_id := "") -> Dictionary:
	var base := travel_cost(state.port if from_id == "" else from_id, to_id)
	var speed := float(state.ship_def().speed)
	if state.ship.upgrades.has("copper"):
		speed += 0.35
	var speed_mod := 5.6 / speed * (1.0 + state.convoy_drag())
	var nav := 0.92 if state.officers.has("navigator") else 1.0
	var relic := 0.95 if state.relics.has("brass_astrolabe") else 1.0
	var final_days := maxi(1, int(round(float(base.days) * speed_mod * nav * relic)))
	var food := final_days * state.upkeep_per_day()
	return {"days": final_days, "dist": base.dist, "food_cost": food}

# --- Voyage ---------------------------------------------------------------

static func begin_voyage(state: GameState, to_id: String) -> Dictionary:
	var cost := travel_cost_for_ship(state, to_id)
	var rng := state.rng
	var from_id := state.port
	advance_day(state, int(cost.days))
	state.stamina = int(clamp(state.stamina - 4 - int(cost.days), 0, state.max_stamina))
	state.morale = int(clamp(state.morale - 1, 0, 100))

	var calm := 1.0
	if state.day < 8 and int(state.stats.battles) == 0:
		calm = 0.45
	var deterrent := minf(0.45, state.fleet_ships().size() * 0.15)
	var entries := []
	for h in Data.HAZARD_TABLE:
		var w := float(h.weight)
		if h.id == "pirates":
			w = maxf(1.0, round(w * (0.3 if calm < 1.0 else 1.0) * (1.0 - deterrent)))
		elif h.id == "crown_sweep" and calm < 1.0:
			w = maxf(1.0, w * 0.3)
		entries.append({"value": h.id, "weight": w})
	var hazard = rng.weighted(entries)

	var result := {
		"from": from_id, "to": to_id, "days": int(cost.days),
		"food_cost": cost.food_cost, "hazard": hazard, "event": null,
		"arrived": false,
	}
	var ev_chance := 0.06 if hazard == "nothing" else 0.55
	if rng.chance(ev_chance):
		result.event = SeaEvents.roll(state)
	if result.event == null:
		result.arrived = true
	state.add_log("Sailed %s from %s for %s." % [voyage_word(int(cost.days)), Data.port(from_id).name, Data.port(to_id).name], "travel")
	state.pending_voyage = result
	return result

static func apply_hazard(state: GameState, hazard: String) -> Array:
	var rng := state.rng
	var relic_hull := 0.6 if state.relics.has("saint_anchor") else 1.0
	var copper := 0.7 if state.ship.upgrades.has("copper") else 1.0
	var out := []
	match hazard:
		"squall":
			var dmg := int(round((6 + rng.int(0, 10)) * relic_hull * copper))
			state.ship.hull = maxi(1, int(state.ship.hull) - dmg)
			state.stamina = int(clamp(state.stamina - 3, 0, state.max_stamina))
			state.morale = int(clamp(state.morale - 2, 0, 100))
			out.append("A squall struck the topsails. Hull damaged for %d." % dmg)
			var fleet := state.fleet_ships()
			if not fleet.is_empty() and rng.chance(0.12):
				var victim = rng.pick(fleet)
				victim.hull = maxi(0, int(victim.hull) - int(round(int(victim.max_hull) * 0.4)))
				if int(victim.hull) <= 0:
					lose_consort(state, victim)
					out.append("The %s was driven onto the rocks and broke up. She is lost." % victim.name)
				else:
					out.append("The %s was driven onto the rocks. She is badly holed (%d/%d)." % [victim.name, victim.hull, victim.max_hull])
		"calm":
			var days := 1 + rng.int(0, 2)
			advance_day(state, days)
			state.stamina = int(clamp(state.stamina - 2, 0, state.max_stamina))
			out.append("%d day%s becalmed, sails slack in the heat." % [days, "s" if days > 1 else ""])
		"pirates":
			var strength := 0.7 + rng.next() * 0.6 + state.heat / 250.0
			state.flags["pending_fight"] = {"kind": "pirate", "strength": strength}
			out.append("Pirates in the offing. Beat to quarters.")
		"crown_sweep":
			var strength := 0.8 + rng.next() * 0.5
			state.flags["pending_fight"] = {"kind": "crown", "strength": strength}
			out.append("A Crown patrol cuts across your bow.")
		"shoals":
			var dmg := int(round((8 + rng.int(0, 14)) * relic_hull * copper))
			state.ship.hull = maxi(1, int(state.ship.hull) - dmg)
			state.ship.crew = maxi(1, int(state.ship.crew) - 1)
			out.append("Uncharted shoals tore at the keel for %d hull." % dmg)
		"flotsam":
			var pool := ["ivory", "powder", "salt", "rice", "tea", "cocoa"]
			var good = rng.pick(pool)
			var qty := mini(state.cargo_free(), rng.int(2, 6))
			if qty > 0:
				state.add_cargo(good, qty)
				out.append("Salvaged %d crates of %s from the flotsam." % [qty, Data.good(good).name])
			else:
				out.append("Plenty of flotsam, but no room in the hold.")
		"fog":
			state.stamina = int(clamp(state.stamina - 2, 0, state.max_stamina))
			out.append("A fog bank swallowed the ship for a day. The navigator read the lead line like scripture.")
		_:
			out.append("An uneventful passage.")
	return out

static func arrive_at(state: GameState, to_id: String) -> Dictionary:
	var voyage = state.pending_voyage
	var p := Data.port(to_id)
	state.port = to_id
	if not state.discovered.has(to_id):
		state.discovered.append(to_id)
	state.pending_voyage = null
	if state.heat > 0:
		var days := 3
		if voyage != null:
			days = int(voyage.days)
		state.heat = int(clamp(state.heat - maxi(1, int(round(days / 4.0))), 0, 100))
	for other in Data.PORTS:
		if state.discovered.has(other.id):
			continue
		var dx := (float(other.x) - float(p.x)) * 1.5
		var dy := float(other.y) - float(p.y)
		if sqrt(dx * dx + dy * dy) < 0.34:
			state.discovered.append(other.id)
			state.add_log("Chartmakers mark %s on your chart." % other.name, "travel")
	state.add_log("Anchored at %s (%s)." % [p.name, p.epithet], "travel")
	state.clamp_all()
	return p

# --- Battle ---------------------------------------------------------------

static func battle_setup(state: GameState, kind := "pirate", strength := 1.0) -> Dictionary:
	var rng := state.rng
	var stat := state.captain_stats()
	var consorts := []
	var consort_guns := 0
	for f in state.fleet_ships():
		var d := Data.consort(f.id)
		consorts.append({"ref": f, "def": d, "name": f.name, "hull": int(f.hull), "max_hull": int(f.max_hull)})
		consort_guns += int(d.guns)
	var player := {
		"name": state.ship.name,
		"hull": int(state.ship.hull),
		"max_hull": int(state.ship.max_hull),
		"guns": int(state.ship.guns) + int(round(int(stat.seamanship) / 18.0)) + consort_guns,
		"crew": int(state.ship.crew),
		"kind": "player",
		"over": false,
		"reload": 0,
		"advantage": false, "repairs": 2,
		"board_bonus": int(stat.nerve) / 10.0,
		"consorts": consorts,
	}
	var enemy := {}
	if kind == "crown":
		enemy = {
			"name": "Crown Cutter", "hull": int(round(96 * strength)), "max_hull": int(round(96 * strength)),
			"guns": int(round((8 + rng.int(0, 3)) * strength)), "crew": int(round(28 * strength)),
			"kind": "crown", "over": false, "reload": 0, "board_bonus": 0,
		}
	else:
		enemy = {
			"name": rng.pick(Data.PIRATE_NAMES), "hull": int(round(84 * strength)), "max_hull": int(round(84 * strength)),
			"guns": int(round((7 + rng.int(0, 4)) * strength)), "crew": int(round(26 * strength)),
			"kind": "pirate", "over": false, "reload": 0, "board_bonus": 0,
		}
	# Draw order matters: the web build picks the wind, then rolls the loot.
	# Reversing these two silently desynchronises every later draw in a fight.
	var wind = rng.pick(["Following wind", "Cross wind", "Light airs", "Fresh gale"])
	var loot := _estimate_loot(state, kind, strength)
	var battle := {
		"player": player, "enemy": enemy, "kind": kind, "strength": strength,
		"round": 1, "log": [], "over": false, "result": null, "surrendered": false,
		"loot": loot,
		"wind": wind,
	}
	state.battle = battle
	return battle

static func _estimate_loot(state: GameState, kind: String, strength: float) -> Dictionary:
	var rng := state.rng
	var money_amt := int(round((260 + rng.int(0, 520)) * strength * (0.7 if kind == "crown" else 1.3)))
	var pool := ["powder", "spice"] if kind == "crown" else ["rum", "ivory", "silk", "pearls"]
	var good = rng.pick(pool)
	return {"money": money_amt, "good": good, "qty": int(round(3 + rng.int(0, 7) * strength))}

static func battle_action(state: GameState, action: String) -> Dictionary:
	var b = state.battle
	if b == null or b.over:
		return {"done": true, "events": []}
	var rng := state.rng
	var events := []

	if action == "surrender":
		b.over = true
		b.result = "surrender"
		var ids := state.cargo.keys()
		if not ids.is_empty():
			var id = rng.pick(ids)
			var lost := int(ceil(int(state.cargo[id]) / 2.0))
			state.add_cargo(id, -lost)
			events.append("You strike your colours. They take %d crates of %s." % [lost, Data.good(id).name])
		var toll := mini(state.money, int(round(300 * float(b.strength))))
		state.money -= toll
		events.append("A toll of %d crowns ensures your crew are not sold along with the cargo." % toll)
		if b.kind == "crown":
			state.heat = int(clamp(state.heat + 20, 0, 100))
			state.adjust_rep({"crown": -10})
		else:
			state.adjust_rep({"free": -4})
		b.player.hull = maxi(1, int(round(int(b.player.hull) * 0.75)))
		b.log.append_array(events)
		_finish_battle(state, b)
		return {"done": true, "events": events, "result": "surrender"}

	# All non-firing actions load the next volley.
	if (action == "broadside" and b.player.reload > 0) or (action == "repair" and b.player.repairs <= 0):
		action = "reload"
	b.player.reload = 0
	var player_log := ""
	match action:
		"reload":
			player_log = "The crew reloads. Ready to fire next turn."
		"broadside":
			player_log = _fire_broadside(state, b, b.player, b.enemy, rng)
			b.player.reload = 1
			b.player.advantage = false
		"manoeuvre":
			var stat := state.captain_stats()
			if int(stat.seamanship) + rng.int(0, 30) >= 50:
				b.player.advantage = true
				player_log = "You wear ship into the wind's eye and gain the weather gauge. Your next broadside gains 30% damage."
				b.wind = "Gained the wind"
			else:
				b.player.hull = maxi(0, int(b.player.hull) - 3)
				player_log = "The manoeuvre clips your own rigging. Small damage, worse embarrassment."
		"repair":
			var stat := state.captain_stats()
			b.player.repairs -= 1
			var heal := mini(int(b.player.max_hull) - int(b.player.hull),
				int(round(5 + int(stat.seamanship) / 10.0 + (4 if state.officers.has("carpenter") else 0))))
			b.player.hull = mini(int(b.player.max_hull), int(b.player.hull) + heal)
			if state.officers.has("carpenter"):
				b.player.crew = mini(int(state.ship.max_crew), int(b.player.crew) + 1)
			player_log = "The carpenter shores up the hull (+%d)." % heal
		"board":
			if int(b.enemy.hull) > int(b.enemy.max_hull) * 0.72:
				player_log = "Their crew beat you back from the rail. She is too hale to be boarded."
				b.player.crew = maxi(1, int(b.player.crew) - 1)
			else:
				var stat := state.captain_stats()
				var attack := int(b.player.crew) * (1.0 + int(stat.nerve) / 100.0) + (rng.int(0, 10) + float(b.player.board_bonus))
				var defense := int(b.enemy.crew) * (0.55 + 0.6 * int(b.enemy.hull) / int(b.enemy.max_hull) + rng.next() * 0.35)
				if attack > defense:
					b.enemy.over = true
					b.enemy.hull = 0
					b.player.crew = maxi(1, int(b.player.crew) - int(round(int(b.enemy.crew) * 0.35)))
					b.log.append("The boarding action carries the deck. She strikes her colours.")
					b.over = true
					b.result = "victory"
					_victory_tally(state, b, events, rng, false)
					b.log.append_array(events)
					_finish_battle(state, b)
					return {"done": true, "events": events, "result": "victory"}
				b.player.crew = maxi(1, int(b.player.crew) - rng.int(2, 5))
				player_log = "Bloody work at the rail, and no ground gained. You lose a few good hands."
		_:
			return {"done": false, "events": []}

	b.log.append(player_log)
	events.append(player_log)

	if int(b.enemy.hull) > 0 and not b.over:
		var enemy_log := _enemy_turn(state, b, rng)
		if enemy_log != "":
			b.log.append(enemy_log)
			events.append(enemy_log)

	if int(b.player.hull) <= 0:
		b.over = true
		b.result = "defeat"
		events.append("Your ship is beaten to a wreck. You strike your colours and hope for mercy.")
		state.money = maxi(0, int(round(state.money * 0.6)))
		state.heat = int(clamp(state.heat + 12, 0, 100))
		b.player.hull = maxi(8, int(round(int(state.ship.max_hull) * 0.2)))
		state.adjust_rep({"crown": -8} if b.kind == "crown" else {"free": -6})
		_finish_battle(state, b)
		return {"done": true, "events": events, "result": "defeat"}
	if int(b.enemy.hull) <= 0:
		b.over = true
		b.result = "victory"
		_victory_tally(state, b, events, rng, true)
		_finish_battle(state, b)
		return {"done": true, "events": events, "result": "victory"}

	b.round = int(b.round) + 1
	if int(b.round) > 18:
		b.over = true
		b.result = "drawn"
		events.append("Both ships disengage, too battered to press the matter further.")
		_finish_battle(state, b)
		return {"done": true, "events": events, "result": "drawn"}
	return {"done": false, "events": events}

static func _fire_broadside(state: GameState, b: Dictionary, shooter: Dictionary, target: Dictionary, rng: Rng.Stream) -> String:
	var off_gun := 0.76
	if shooter.kind == "player":
		off_gun = 1.16 * (1.15 if state.officers.has("gunner") else 1.0) * (1.3 if shooter.advantage else 1.0)
	var acc := rng.range_f(0.55, 1.0) * (1.0 if shooter.kind == "player" else 0.92)
	var dmg := int(round(int(shooter.guns) * 2.4 * acc * off_gun))
	target.hull = maxi(0, int(target.hull) - dmg)
	var crew_lost := int(round(rng.range_f(0.0, 2.0) * (1.0 if shooter.kind == "player" else 1.1)))
	target.crew = maxi(1, int(target.crew) - crew_lost)
	if shooter.kind == "player":
		return "Your broadside lands home. %s takes %d hull damage." % [b.enemy.name, dmg]
	return "Their broadside tears through your rigging for %d hull." % dmg

static func _enemy_turn(state: GameState, b: Dictionary, rng: Rng.Stream) -> String:
	var e: Dictionary = b.enemy
	if int(e.reload) > 0:
		e.reload = int(e.reload) - 1
		return "%s reloads her guns in the smoke." % e.name
	var live := []
	for c in b.player.consorts:
		if int(c.hull) > 0:
			live.append(c)
	if not live.is_empty() and rng.chance(0.3):
		var c = rng.pick(live)
		var dmg := int(round(int(e.guns) * 2.2 * rng.range_f(0.6, 1.0)))
		c.hull = maxi(0, int(c.hull) - dmg)
		e.reload = 1
		if int(c.hull) <= 0:
			return "%s concentrates her fire on the %s. The consort is beaten to a wreck and goes down." % [e.name, c.name]
		return "%s splits her fire. The %s takes %d hull." % [e.name, c.name, dmg]
	var style = rng.weighted([
		{"value": "broadside", "weight": 60.0},
		{"value": "board", "weight": 20.0 if int(e.crew) > int(b.player.crew) else 4.0},
		{"value": "repair", "weight": 12.0 if int(e.hull) < int(e.max_hull) * 0.35 else 2.0},
	])
	if style == "repair":
		e.hull = mini(int(e.max_hull), int(e.hull) + int(round(int(e.max_hull) * 0.08)))
		e.reload = 1
		return "%s's carpenter plugs a hole amidships." % e.name
	if style == "board":
		var attack := int(e.crew) * (1.0 + rng.next() * 0.3)
		var def := int(b.player.crew) * (1.0 + int(state.captain_stats().nerve) / 120.0)
		if attack > def:
			var hurt := rng.int(3, 8)
			b.player.crew = maxi(1, int(b.player.crew) - hurt)
			b.player.hull = maxi(0, int(b.player.hull) - rng.int(2, 8))
			return "%s boards you in the smoke. You lose %d hands before they are driven back." % [e.name, hurt]
		e.crew = maxi(1, int(e.crew) - rng.int(2, 5))
		return "They try to board, but your crew hold the rail."
	var log := _fire_broadside(state, b, e, b.player, rng)
	e.reload = 1
	return log

static func _victory_tally(state: GameState, b: Dictionary, events: Array, rng: Rng.Stream, with_plunder: bool) -> void:
	state.stats.battles_won = int(state.stats.battles_won) + 1
	var loot: Dictionary = b.loot
	var gold := int(round(int(loot.money) * (0.7 + rng.next() * 0.5)))
	state.money += gold
	events.append("Prize money: %d crowns." % gold)
	state.morale = int(clamp(state.morale + 8, 0, 100))
	if with_plunder:
		var room := state.cargo_free()
		var qty := mini(room, int(loot.qty))
		if qty > 0:
			state.add_cargo(loot.good, qty)
			events.append("Plunder: %d crates of %s." % [qty, Data.good(loot.good).name])
	if b.kind == "crown":
		state.heat = int(clamp(state.heat + 12, 0, 100))
		state.adjust_rep({"crown": -14, "free": 6})
		events.append("You have sunk a ship of the Crown. The Free Captains will hear of it, and so will the Admiralty.")
	else:
		state.adjust_rep({"free": -4, "crown": 4, "guild": 3})
		events.append("Another pirate sent to the bottom. The Crown's patrols will be slightly warmer toward you.")

static func _finish_battle(state: GameState, b: Dictionary) -> void:
	state.stats.battles = int(state.stats.battles) + 1
	state.ship.hull = maxi(1, int(round(int(b.player.hull))))
	state.ship.crew = maxi(1, mini(int(state.ship.max_crew), int(b.player.crew)))
	for c in b.player.consorts:
		if c.get("ref") == null:
			continue
		if int(c.hull) <= 0:
			lose_consort(state, c.ref)
		else:
			c.ref.hull = maxi(1, int(round(int(c.hull))))
	b.log.append("The crew patch the ship through the night.")
	state.battle = null
	state.last_battle = b
	state.clamp_all()

# --- Shipyard -------------------------------------------------------------

static func buy_ship(state: GameState, ship_id: String) -> Dictionary:
	var def := Data.ship(ship_id)
	if not Data.ship(ship_id).has("price"):
		return {"ok": false, "msg": "No such ship."}
	if state.money < int(def.price):
		return {"ok": false, "msg": "Not enough crowns."}
	var new_hold := int(def.hold) + (8 if state.ship.upgrades.has("storeroom") else 0)
	if state.cargo_used() > state.capacity_of() - state.capacity + new_hold:
		return {"ok": false, "msg": "Sell excess cargo before buying a smaller ship."}
	state.money -= int(def.price)
	var old := state.ship_def()
	var trade_in := int(round(int(old.price) * 0.35 * (int(state.ship.hull) / float(state.ship.max_hull))))
	state.money += trade_in
	var upgrades: Array = state.ship.upgrades
	var hull := int(def.hull) + (14 if upgrades.has("doubled") else 0) + (10 if state.relics.has("saint_anchor") else 0)
	var crew := int(def.crew) + (6 if upgrades.has("quarter") else 0)
	state.ship = {
		"id": ship_id, "name": state.ship.name,
		"hull": hull, "max_hull": hull,
		"crew": crew, "max_crew": crew, "guns": int(def.guns) + (3 if upgrades.has("longnines") else 0),
		"upgrades": upgrades, "fleet": state.ship.get("fleet", []),
	}
	state.capacity = new_hold
	state.add_log("Commissioned the %s. Old hull traded in for %d cr." % [def.name, trade_in], "trade")
	return {"ok": true, "msg": "The %s is yours." % def.name, "trade_in": trade_in}

static func buy_upgrade(state: GameState, upgrade_id: String) -> Dictionary:
	var up := Data.upgrade(upgrade_id)
	if up.is_empty():
		return {"ok": false, "msg": "Not available."}
	if state.ship.upgrades.has(upgrade_id):
		return {"ok": false, "msg": "Already fitted."}
	if state.money < int(up.price):
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= int(up.price)
	state.ship.upgrades.append(upgrade_id)
	match upgrade_id:
		"doubled":
			state.ship.max_hull = int(state.ship.max_hull) + 14
			state.ship.hull = int(state.ship.hull) + 14
		"quarter":
			state.ship.max_crew = int(state.ship.max_crew) + 6
			state.ship.crew = int(state.ship.crew) + 6
		"storeroom":
			state.capacity += 8
		"longnines":
			state.ship.guns = int(state.ship.guns) + 3
	state.add_log("Fitted %s." % up.name, "trade")
	return {"ok": true, "msg": "%s fitted." % up.name}

static func commission_consort(state: GameState, consort_id: String) -> Dictionary:
	var def := Data.consort(consort_id)
	if def.is_empty():
		return {"ok": false, "msg": "No such consort."}
	if state.fleet_ships().size() >= Data.MAX_CONSORTS:
		return {"ok": false, "msg": "A captain can keep %d consorts in company, and no more." % Data.MAX_CONSORTS}
	if state.money < int(def.price):
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= int(def.price)
	var taken := []
	for f in state.fleet_ships():
		taken.append(f.name)
	var name := "The %s" % def.klass
	for n in Data.CONSORT_NAMES:
		if not taken.has(n):
			name = n
			break
	state.ship.fleet.append({"id": consort_id, "hull": int(def.hull), "max_hull": int(def.hull), "name": name})
	state.add_log("The %s joins your convoy. She adds %d crates of hold and %d guns." % [def.name, def.hold, def.guns], "trade")
	return {"ok": true, "msg": "%s joins the convoy." % def.name}

static func dismiss_consort(state: GameState, index: int) -> Dictionary:
	var fleet := state.fleet_ships()
	if index < 0 or index >= fleet.size():
		return {"ok": false, "msg": "No such consort."}
	var ship_ref: Dictionary = fleet[index]
	var def := Data.consort(ship_ref.id)
	if state.cargo_used() > state.capacity_of() - int(def.hold):
		return {"ok": false, "msg": "Sell excess cargo before releasing this consort."}
	var sale := int(round(int(def.price) * 0.3 * (int(ship_ref.hull) / float(ship_ref.max_hull))))
	state.money += sale
	state.ship.fleet.erase(ship_ref)
	state.add_log("Sold the %s on for %d cr." % [def.name, sale], "trade")
	return {"ok": true, "msg": "Sold on for %d crowns." % sale, "sale": sale}

static func repair_consort(state: GameState, index: int) -> Dictionary:
	var fleet := state.fleet_ships()
	if index < 0 or index >= fleet.size():
		return {"ok": false, "msg": "No such consort."}
	var ship_ref: Dictionary = fleet[index]
	var missing := int(ship_ref.max_hull) - int(ship_ref.hull)
	if missing <= 0:
		return {"ok": false, "msg": "She is already sound."}
	var cost := missing * 3
	if state.money < cost:
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= cost
	ship_ref.hull = int(ship_ref.max_hull)
	state.add_log("The %s is refitted for %d cr." % [Data.consort(ship_ref.id).name, cost], "trade")
	return {"ok": true, "msg": "Consort refitted."}

static func lose_consort(state: GameState, ship_ref: Dictionary) -> void:
	var def := Data.consort(ship_ref.id)
	state.ship.fleet.erase(ship_ref)
	var ids := state.cargo.keys()
	ids.sort()
	for id in ids:
		var lost := mini(int(state.cargo[id]), state.cargo_used() - state.capacity_of())
		if lost <= 0:
			break
		state.add_cargo(id, -lost)
		state.add_log("Lost %d crates of %s with the consort." % [lost, Data.good(id).name], "bad")
	state.add_log("The %s is beaten to a wreck and lost with all hands." % ship_ref.get("name", def.get("name", "consort")), "bad")

static func hire_crew(state: GameState, n := 5) -> Dictionary:
	var room := int(state.ship.max_crew) - int(state.ship.crew)
	var want := mini(n, room)
	if want <= 0:
		return {"ok": false, "msg": "Crew is full."}
	var cost := want * 18
	if state.money < cost:
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= cost
	state.ship.crew = int(state.ship.crew) + want
	state.morale = int(clamp(state.morale + 2, 0, 100))
	state.add_log("Hired %d hands for %d cr." % [want, cost], "crew")
	return {"ok": true, "msg": "Hired %d hands." % want, "cost": cost}

static func repair_ship(state: GameState, mode := "full") -> Dictionary:
	var missing := int(state.ship.max_hull) - int(state.ship.hull)
	if missing <= 0:
		return {"ok": false, "msg": "The hull is sound."}
	var points := int(ceil(missing / 2.0)) if mode == "half" else missing
	var cost := points * 4
	if state.money < cost:
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= cost
	state.ship.hull = int(state.ship.hull) + points
	state.add_log("Repairs: %d hull for %d cr." % [points, cost], "crew")
	return {"ok": true, "msg": "Repaired %d hull." % points, "cost": cost}

# --- Counting house ------------------------------------------------------

static func bank_deposit(state: GameState, amount: int) -> Dictionary:
	amount = mini(amount, state.money)
	if amount <= 0:
		return {"ok": false, "msg": "Nothing to deposit."}
	state.money -= amount
	state.bank += amount
	state.add_log("Deposited %d cr at the counting house." % amount, "trade")
	return {"ok": true, "msg": "Deposited %d cr." % amount}

static func bank_withdraw(state: GameState, amount: int) -> Dictionary:
	amount = mini(amount, int(floor(state.bank)))
	if amount <= 0:
		return {"ok": false, "msg": "Nothing in the bank."}
	state.money += amount
	state.bank -= amount
	state.add_log("Withdrew %d cr." % amount, "trade")
	return {"ok": true, "msg": "Withdrew %d cr." % amount}

static func take_loan(state: GameState, amount: int) -> Dictionary:
	var limit := 4000 + maxi(0, int(state.rep.guild)) * 60
	if state.debt + amount > limit:
		return {"ok": false, "msg": "The Guild will not lend that much to a face like yours."}
	state.money += amount
	state.debt += int(round(amount * 1.12))
	state.add_log("Borrowed %d cr from the Salt Guild." % amount, "trade")
	return {"ok": true, "msg": "Borrowed %d cr." % amount}

static func repay_loan(state: GameState, amount: int) -> Dictionary:
	amount = mini(amount, mini(state.money, state.debt))
	if amount <= 0:
		return {"ok": false, "msg": "Nothing to repay."}
	state.money -= amount
	state.debt -= amount
	state.add_log("Repaid %d cr of the Guild loan." % amount, "trade")
	return {"ok": true, "msg": "Repaid %d cr." % amount}

# --- Tavern --------------------------------------------------------------

static func buy_rumour_free(state: GameState) -> Dictionary:
	var rng := state.rng
	var good_pool := []
	for g in Data.GOODS:
		good_pool.append(g.id)
	var good = rng.pick(good_pool)
	var port_pool := []
	for p in Data.PORTS:
		if p.id != state.port:
			port_pool.append(p.id)
	var target = rng.pick(port_pool)
	var delta := rng.range_f(-0.3, 0.42)
	var until := state.day + 9 + rng.int(0, 5)
	var rumour := {"good": good, "port": target, "delta": delta, "until": until, "bought": state.day}
	state.rumours.append(rumour)
	state.add_log("A rumour, freely given: %s at %s is shifting." % [Data.good(good).name, Data.port(target).name], "gossip")
	return {"ok": true, "rumour": rumour}

static func buy_rumour(state: GameState, port_id: String) -> Dictionary:
	if state.money < 120:
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= 120
	var r := buy_rumour_free(state)
	var rumour: Dictionary = r.rumour
	return {"ok": true, "msg": "A deckhand tells you %s will be %s at %s." % [
		Data.good(rumour.good).name, "dear" if float(rumour.delta) > 0 else "cheap", Data.port(rumour.port).name], "rumour": rumour}

static func hire_officer(state: GameState, role_id: String) -> Dictionary:
	var role := {}
	for r in Data.CREW_ROLES:
		if r.id == role_id:
			role = r
	if role.is_empty():
		return {"ok": false, "msg": "Unknown position."}
	if state.officers.has(role_id):
		return {"ok": false, "msg": "Position already filled."}
	if state.money < int(role.price):
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= int(role.price)
	state.officers.append(role_id)
	state.add_log("Signed on a %s for %d cr." % [role.name, role.price], "crew")
	return {"ok": true, "msg": "%s signed on." % role.name}

static func buy_relic(state: GameState, relic_id: String) -> Dictionary:
	var relic := Data.relic(relic_id)
	if relic.is_empty():
		return {"ok": false, "msg": "No such relic."}
	if state.relics.has(relic_id):
		return {"ok": false, "msg": "Already aboard."}
	if state.money < int(relic.price):
		return {"ok": false, "msg": "Not enough crowns."}
	state.money -= int(relic.price)
	state.relics.append(relic_id)
	if relic.effect == "hull":
		state.ship.max_hull = int(state.ship.max_hull) + 10
		state.ship.hull = int(state.ship.hull) + 10
	state.add_log("The %s comes aboard." % relic.name, "relic")
	return {"ok": true, "msg": "%s is yours." % relic.name}

static func relic_offer(state: GameState, port_id: String) -> Dictionary:
	var h := state.day + port_id.length() * 7
	if h % 3 != 0:
		return {}
	var pool := []
	for r in Data.RELICS:
		if not state.relics.has(r.id):
			pool.append(r)
	if pool.is_empty():
		return {}
	return pool[(h + port_id.unicode_at(0)) % pool.size()]

# --- Palace --------------------------------------------------------------

static func buy_letter_of_passage(state: GameState) -> Dictionary:
	if state.money < 2400:
		return {"ok": false, "msg": "The clerk wants 2,400 crowns."}
	state.money -= 2400
	state.letters.append({"kind": "passage", "day": state.day})
	state.heat = int(clamp(state.heat - 12, 0, 100))
	state.adjust_rep({"crown": 4})
	state.add_log("Purchased a letter of passage. Customs will be less tedious.", "politics")
	return {"ok": true, "msg": "A letter of passage, sealed and stamped."}

static func request_pardon(state: GameState) -> Dictionary:
	var cost := 3200 + maxi(0, -int(state.rep.crown)) * 60
	if state.money < cost:
		return {"ok": false, "msg": "The Governor requires %d crowns in surety." % cost}
	state.money -= cost
	state.heat = 0
	state.rep.crown = maxi(int(state.rep.crown), 10)
	state.add_log("The Governor grants a pardon, for a consideration.", "politics")
	return {"ok": true, "msg": "You are, on paper, an honest woman or man again."}

# --- Quests --------------------------------------------------------------

static func court_offers(st: GameState) -> Array:
	var roll := (st.day * 7 + st.port.length() * 13 + st.port.unicode_at(1)) % 5
	var other := Data.PORTS.filter(func(p): return p.id != st.port)
	var jobs := []
	if roll % 3 == 0:
		var target: Dictionary = other[(roll * 3) % other.size()]
		jobs.append(_contract("royal", st.day, "A Royal Dispatch", "The Governor",
			{"kind": "reach", "port": target.id, "text": "Carry the sealed letter to %s." % target.name},
			2200, {"crown": 10}))
	elif roll % 3 == 2:
		var good: String = ["cocoa", "spice", "rum", "salt", "tea"][(roll * 2) % 5]
		var ports := other.filter(func(p): return p.demand.has(good))
		if not ports.is_empty():
			var dest: Dictionary = ports[roll % ports.size()]
			var qty := 6 + roll % 4
			jobs.append(_contract("delivery", st.day, "A Cargo for %s" % dest.name, "The Guild",
				{"kind": "deliver", "port": dest.id, "good": good, "qty": qty,
				"text": "Deliver %d crates of %s to %s." % [qty, Data.good(good).name, dest.name]},
				1400, {"guild": 8}))
	else:
		jobs.append(_contract("hunt", st.day, "Pirate Hunting", "The Governor",
			{"kind": "kill", "require_battles": int(st.stats.battles_won) + 1, "text": "Win a battle at sea."},
			1800, {"crown": 8, "free": -6}))
	if (roll + 3) % 4 == 0 or jobs.is_empty():
		jobs.append(_contract("chart", st.day, "A Survey Errand", "The Navigators’ Circle",
			{"kind": "reach", "port": other[0].id, "text": "Take soundings on the passage to %s." % other[0].name},
			1100, {"guild": 5}))
	var available := []
	for job in jobs:
		if not st.quests.any(func(q): return q.id == job.id or (q.kind == job.kind and not q.get("done", false))):
			available.append(job)
	return available

static func _contract(kind: String, day: int, title: String, giver: String, stage: Dictionary, reward: int, rep: Dictionary) -> Dictionary:
	return {"id": "%s_%d" % [kind, day], "kind": kind, "title": title, "giver": giver,
		"desc": "Reward of %d crowns." % reward, "stage": 0, "stages": [stage],
		"reward": {"money": reward, "rep": rep}}

static func accept_offer(st: GameState, id: String) -> Dictionary:
	for job in court_offers(st):
		if job.id == id:
			st.quests.append(job)
			st.add_log("Accepted %s." % job.title, "quest")
			return {"ok": true, "msg": "Accepted %s." % job.title}
	return {"ok": false, "msg": "This errand is no longer available."}

static func pay_contract(st: GameState) -> Dictionary:
	for q in st.quests:
		if q.id != "starter" or q.get("done", false) or st.captain_id != "mara":
			continue
		if int(q.stage) == 2 and st.port == "crescent" and st.money >= 15000:
			st.money -= 15000
			q.stage = 3
			_complete_quest(st, q)
			return {"ok": true, "msg": "Iora is free. The Guild returns 2,500 crowns."}
	return {"ok": false, "msg": "Bring 15,000 crowns to the Port Crescent office."}

static func quest_tick(state: GameState) -> void:
	for quest in state.quests:
		if int(quest.get("done", 0)) == 1:
			continue
		var stage_idx := int(quest.stage)
		if stage_idx >= quest.stages.size():
			continue
		var stage: Dictionary = quest.stages[stage_idx]
		var advance := false
		match stage.kind:
			"reach":
				advance = state.port == stage.port
			"money":
				advance = state.money >= int(stage.require_money)
			"deliver":
				if int(state.cargo.get(stage.good, 0)) >= int(stage.qty) and state.port == stage.port:
					state.add_cargo(stage.good, -int(stage.qty))
					advance = true
			"relic":
				advance = not state.relics.is_empty()
			"letter":
				advance = state.letters.any(func(l): return l.kind == "passage")
			"kill":
				advance = int(state.stats.battles_won) >= int(stage.get("require_battles", 1))
		if advance:
			quest.stage = stage_idx + 1
			state.add_log("Quest “%s”: %s — done." % [quest.title, stage.text], "quest")
			if int(quest.stage) >= quest.stages.size():
				_complete_quest(state, quest)

static func _complete_quest(state: GameState, quest: Dictionary) -> void:
	quest.done = 1
	state.stats.quests = int(state.stats.quests) + 1
	var reward: Dictionary = quest.get("reward", {})
	if reward.has("money"):
		state.money += int(reward.money)
	if reward.has("rep"):
		state.adjust_rep(reward.rep)
	if reward.has("log"):
		state.add_log(str(reward.log), "quest")
	state.add_log("Quest complete: %s." % quest.title, "quest")

# --- Rest ----------------------------------------------------------------

static func rest_at_port(state: GameState) -> Dictionary:
	if state.stamina >= state.max_stamina:
		return {"ok": false, "msg": "You are already rested."}
	var days := mini(7, int(ceil((state.max_stamina - state.stamina) / 22.0)))
	advance_day(state, days)
	state.stamina = state.max_stamina
	state.morale = int(clamp(state.morale + 8, 0, 100))
	state.add_log("Rested ashore for %d day%s." % [days, "s" if days > 1 else ""], "rest")
	return {"ok": true, "days": days}

static func determine_ending(state: GameState) -> Dictionary:
	var worth := state.net_worth()
	if worth >= 500000:
		return {"key": "legend", "title": "The Pirate Queen of the Verge"}
	if worth >= 250000:
		return {"key": "baron", "title": "Sea Baron of the Coral Verge"}
	return {"key": "retired", "title": "A Captain at Rest"}
