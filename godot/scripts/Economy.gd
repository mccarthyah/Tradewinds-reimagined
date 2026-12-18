extends RefCounted
class_name Economy

## Seeded prices and stock also reflect the current races, rumours and crew.

const EPOCH_DAYS := 2

static func market_epoch(day: int) -> int:
	return int(floor((day - 1) / float(EPOCH_DAYS)))

static func good_noise(seed: String, port_id: String, good_id: String, epoch: int) -> float:
	var h := Rng.hash_string("%s|%s|%s|%d" % [seed, port_id, good_id, epoch])
	return 0.86 + Rng.mulberry32(h) * 0.28

static func season_wave(seed: String, port_id: String, good_id: String, day: int) -> float:
	var h := Rng.hash_string("%s|wave|%s|%s" % [seed, port_id, good_id])
	var phase := float(h % 628) / 100.0
	return 1.0 + 0.1 * sin(day / 8.5 + phase)

static func port_factor(port: Dictionary, good: Dictionary) -> float:
	if port.is_empty():
		return 1.0
	if port.specialty == good.id:
		return 0.6
	if port.demand.has(good.id):
		return 1.45
	return 1.0

static func relic_trade_bonus(state: GameState) -> float:
	var bonus := 0.0
	if state.relics.has("pearl_compass"):
		bonus += 0.04
	if state.officers.has("bosun"):
		bonus += 0.02
	if state.officers.has("purser"):
		bonus += 0.01
	return bonus

static func price_for(state: GameState, port_id: String, good_id: String, day := -1) -> int:
	var p := Data.port(port_id)
	var g := Data.good(good_id)
	if g.is_empty():
		return 0
	var d := state.day if day < 0 else day
	var epoch := market_epoch(d)
	var mult := port_factor(p, g) * good_noise(state.seed_str, port_id, good_id, epoch) * season_wave(state.seed_str, port_id, good_id, d)

	mult *= 1.0 + Exchange.shift(state, port_id, good_id, d) / 100.0
	for r in state.rumours:
		if r.get("port", "") == port_id and r.get("good", "") == good_id and int(r.get("until", 0)) >= d:
			mult *= 1.0 + float(r.delta)

	var rep_bonus: float = clamp(float(state.rep.get("guild", 0)), -50.0, 50.0) * 0.0008
	var relic := relic_trade_bonus(state)
	var factor := 1.12 if (g.tag == "Contraband" and state.heat > 50) else 1.0
	return max(1, int(round(float(g.base) * mult * factor * (1.0 - rep_bonus - relic))))

static func buy_price(state: GameState, port_id: String, good_id: String) -> int:
	var g := Data.good(good_id)
	var price := price_for(state, port_id, good_id)
	var sly := 0.0
	if g.get("tag", "") == "Contraband":
		sly = clamp(float(state.heat), 0.0, 100.0) * 0.0008
	return max(1, int(round(price * (1.035 + sly))))

static func sell_price(state: GameState, port_id: String, good_id: String) -> int:
	return max(1, int(round(price_for(state, port_id, good_id) * 0.965)))

static func fairness(state: GameState, port_id: String, good_id: String) -> float:
	var g := Data.good(good_id)
	return float(price_for(state, port_id, good_id)) / float(g.base)

static func fair_band(state: GameState, port_id: String, good_id: String) -> String:
	var f := fairness(state, port_id, good_id)
	if f < 0.7: return "bargain"
	if f < 0.9: return "cheap"
	if f <= 1.1: return "fair"
	if f <= 1.35: return "dear"
	return "ruinous"

static func stock_for(state: GameState, port_id: String, good_id: String) -> int:
	var h := Rng.hash_string("%s|stock|%s|%s|%d" % [state.seed_str, port_id, good_id, market_epoch(state.day)])
	var base := 30 + int(floor(Rng.mulberry32(h) * 90.0))
	var shift := Exchange.shift(state, port_id, good_id, state.day)
	return int(floor(base * (1.5 if shift < 0 else 0.6 if shift > 0 else 1.0)))

static func best_trades(state: GameState, from_port: String, limit := 3) -> Array:
	var out := []
	for target in Data.PORTS:
		if target.id == from_port:
			continue
		for g in Data.GOODS:
			if Data.illegal_at(from_port, g.id) or Data.illegal_at(target.id, g.id):
				continue
			var buy := buy_price(state, from_port, g.id)
			var sell := sell_price(state, target.id, g.id)
			var margin := sell - buy
			if margin <= 0:
				continue
			if not state.discovered.has(target.id):
				continue
			var pct := float(margin) / float(buy)
			out.append({"good": g, "port": target, "buy": buy, "sell": sell, "margin": margin,
				"score": margin * min(1.0, pct * 4.0)})
	out.sort_custom(func(a, b): return a.score > b.score)
	return out.slice(0, limit)
