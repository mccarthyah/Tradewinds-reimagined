extends RefCounted
class_name Rng

## Deterministic PRNG, ported from the web build so a voyage replays the same
## way twice. All arithmetic is 32-bit wrapped, matching JS's Math.imul and the
## unsigned shift operators.

static func u32(v: int) -> int:
	return v & 0xFFFFFFFF

static func imul(a: int, b: int) -> int:
	var r := (a * b) & 0xFFFFFFFF
	if r >= 0x80000000:
		r -= 0x100000000
	return r

static func ushr(v: int, n: int) -> int:
	return (v & 0xFFFFFFFF) >> n

static func hash_string(s: String) -> int:
	var h := 2166136261
	for i in s.length():
		h ^= s.unicode_at(i)
		h = imul(h, 16777619)
	return u32(h)


class Stream:
	var a: int

	func _init(seed_value: int) -> void:
		a = seed_value

	func next() -> float:
		a = (a + 0x6d2b79f5) & 0xFFFFFFFF
		if a >= 0x80000000:
			a -= 0x100000000
		var t := Rng.imul(a ^ Rng.ushr(a, 15), 1 | a)
		t = (t + Rng.imul(t ^ Rng.ushr(t, 7), 61 | t)) ^ t
		return float(Rng.ushr(t ^ Rng.ushr(t, 14), 0)) / 4294967296.0

	func range_f(a: float, b: float) -> float:
		return a + next() * (b - a)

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
