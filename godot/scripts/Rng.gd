extends RefCounted
class_name Rng

## Deterministic PRNG, arithmetic-identical to the web build's `stateRandom`.
##
## The web version is a 32-bit LCG followed by a mulberry32-style finalizer:
##
##   rng = (imul(rng ^ 0x9e3779b9, 1664525) + 1013904223) >>> 0
##   t   = imul(rng ^ (rng >>> 15), 1 | rng)
##   t   = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t
##   out = (t ^ (t >>> 14)) >>> 0 / 2^32
##
## Two details make or break bit-parity with JS, and both bit the port once:
##
##  * `>>>` in JS yields a *signed* 32-bit value (it is ToInt32 after the
##    shift), and `Math.imul` coerces its arguments with ToInt32. So `ushr`
##    must return an int32, not an unsigned value, or `1 | rng` differs and
##    every subsequent draw diverges.
##  * The final division needs the *unsigned* reading of the same bits.
##
## `hash_string` and `imul` are the plain FNV-1a and 32-bit multiply that the
## JS side uses, so the two agree from the very first seed.

const GOLDEN := -1640531527  # 0x9e3779b9 read as int32


static func u32(v: int) -> int:
	return v & 0xFFFFFFFF


static func imul(a: int, b: int) -> int:
	var low := (a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)
	low = low & 0xFFFFFFFF
	if low >= 0x80000000:
		low -= 0x100000000
	return low


## Logical right shift, handed back the way JS's >>> does: as an int32.
static func ushr(v: int, n: int) -> int:
	var u := v & 0xFFFFFFFF
	if n <= 0:
		return to_i32(u)
	return to_i32((u >> n) & ((1 << (32 - n)) - 1))


static func to_i32(v: int) -> int:
	var w := v & 0xFFFFFFFF
	if w >= 0x80000000:
		w -= 0x100000000
	return w


## A single draw from mulberry32, seeded by a hash. The economy uses this (via
## `mulberry32(h)()` in JS) for its price noise and stock levels, and it is a
## *different* generator from the state stream above -- do not confuse the two.
static func mulberry32(seed_value: int) -> float:
	var a := to_i32(seed_value)
	a = to_i32(a + 0x6d2b79f5)
	var t := imul(a ^ ushr(a, 15), 1 | a)
	t = (t + imul(t ^ ushr(t, 7), 61 | t)) ^ t
	return float(u32(t ^ ushr(t, 14))) / 4294967296.0


static func hash_string(s: String) -> int:
	var h := 2166136261
	for i in s.length():
		h ^= s.unicode_at(i)
		h = imul(h, 16777619)
	return u32(h)


class Stream:
	var a: int

	func _init(seed_value: int) -> void:
		a = Rng.to_i32(seed_value)

	func _raw() -> int:
		a = Rng.to_i32(Rng.imul(a ^ Rng.GOLDEN, 1664525) + 1013904223)
		var t := a
		t = Rng.imul(t ^ Rng.ushr(t, 15), 1 | t)
		t = (t + Rng.imul(t ^ Rng.ushr(t, 7), 61 | t)) ^ t
		return Rng.u32(t ^ Rng.ushr(t, 14))

	func next() -> float:
		return float(_raw()) / 4294967296.0

	func range_f(a_min: float, a_max: float) -> float:
		return a_min + next() * (a_max - a_min)

	func int(n_min: int, n_max: int) -> int:
		return int(floor(n_min + next() * (n_max - n_min + 1)))

	func pick(arr: Array):
		if arr.is_empty():
			return null
		return arr[int(floor(next() * arr.size()))]

	func chance(p: float) -> bool:
		return next() < p

	func weighted(entries: Array):
		var total := 0.0
		for e in entries:
			total += float(e.weight)
		var roll := next() * total
		for e in entries:
			roll -= float(e.weight)
			if roll <= 0.0:
				return e.value
		return entries[entries.size() - 1].value
