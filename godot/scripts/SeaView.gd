extends Control

## A wide harbour or encounter vignette. Only visible scenes redraw, at 24 Hz.
## Scenery has its own random stream and never touches the voyage generator.
const PALETTES := [
	["215970", "ffc28a", "ffe5a2", "276977"],
	["101d39", "875b70", "fae7bf", "243858"],
	["16667e", "ffdeb0", "fff8d2", "28858a"],
]
var battle := false
var landmark: Texture2D
var flagship: Texture2D
var opponent: Texture2D
var torn_flagship: Texture2D
var torn_opponent: Texture2D
var damage := Vector2.ZERO
var retreating := false
var accent := Color("ffcb5a")
var sky := Color("215970")
var haze := Color("ffc28a")
var sun := Color("ffe5a2")
var water := Color("276977")
var ridges: Array[PackedVector2Array] = []
var buildings: Array[Vector3] = []
var glints: Array[Vector3] = []
var elapsed := 0.0
var pending := 0.0
var effect_age := 10.0
var deltas := Vector2i.ZERO
var firing := false


func _init(location: String, day: int, faction: String, hull := "sloop") -> void:
	battle = location == ""
	flagship = SeaTheme.texture("res://assets/art/illustrations/%s.svg" % hull)
	if battle:
		var rival := "patrol" if faction == "crown" else "raider"
		opponent = SeaTheme.texture("res://assets/art/illustrations/%s.svg" % rival)
		torn_flagship = SeaTheme.texture("res://assets/art/illustrations/%s-torn.svg" % hull)
		torn_opponent = SeaTheme.texture("res://assets/art/illustrations/%s-torn.svg" % rival)
	custom_minimum_size.y = 176 if battle else 190
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip_contents = true
	var key := Rng.hash_string(location)
	var rng := RandomNumberGenerator.new()
	rng.seed = key
	var palette: Array = PALETTES[1 if battle else (key + day) % 3]
	sky = Color(palette[0])
	haze = Color(palette[1])
	sun = Color(palette[2])
	water = Color(palette[3])
	if faction != "crown":
		accent = Color("54c7af" if faction == "guild" else "ff7852")
	if not battle:
		landmark = SeaTheme.texture("res://assets/art/illustrations/%s.svg" % location)
		for layer in 2:
			var line := PackedVector2Array([Vector2(0, 130)])
			for i in 31:
				line.append(Vector2(i * 40, 112 + layer * 12 - rng.randf_range(0, 55 - layer * 17)))
			line.append(Vector2(1200, 130))
			ridges.append(line)
		for i in 32:
			buildings.append(Vector3(i * 33 if i < 12 else 572 + i * 20, rng.randf_range(14, 46), rng.randf()))
	for i in 95:
		glints.append(Vector3(rng.randf_range(0, 1220), 133 + i * 19 % 58, rng.randf_range(5, 42)))


func update_damage(combat: Dictionary) -> void:
	var player: Dictionary = combat.player
	var enemy: Dictionary = combat.enemy
	damage = Vector2(1.0 - float(player.hull) / maxf(1, player.max_hull),
		1.0 - float(enemy.hull) / maxf(1, enemy.max_hull))


func impact(player: int, enemy: int, shot: bool) -> void:
	deltas = Vector2i(player, enemy)
	firing = shot
	effect_age = 0.0
	queue_redraw()


func _process(delta: float) -> void:
	if not is_visible_in_tree():
		return
	pending += delta
	if pending < 1.0 / 24.0:
		return
	elapsed += pending
	effect_age += pending
	pending = 0.0
	queue_redraw()


func _poly(points: Array, colour: Color) -> void:
	draw_colored_polygon(PackedVector2Array(points), colour)


func _draw() -> void:
	var scale_xy := size / Vector2(1200, 190)
	draw_set_transform(Vector2.ZERO, 0, scale_xy)
	draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(1200, 0), Vector2(1200, 130), Vector2(0, 130)]),
		PackedColorArray([sky, sky, haze, haze]))
	draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	var disc := Vector2(706, 68) * scale_xy
	draw_circle(disc, size.y * 0.30, Color(sun, 0.13), true, -1, true)
	draw_circle(disc, size.y * 0.19, sun, true, -1, true)
	draw_set_transform(Vector2.ZERO, 0, scale_xy)
	if not battle:
		_town()
	draw_polygon(PackedVector2Array([Vector2(0, 130), Vector2(1200, 130), Vector2(1200, 190), Vector2(0, 190)]),
		PackedColorArray([water, water, Color("092732"), Color("092732")]))
	for p in glints:
		var start := Vector2(p.x - 10 + sin(elapsed + p.y) * 10, p.y + cos(elapsed + p.x))
		draw_line(start, start + Vector2(p.z, 0), Color(sun if absf(p.x - 700) < 40 else Color("9dded1"), 0.58), 1.6)
	if battle:
		_duel(scale_xy)
	else:
		_ship(Vector2(605 + 46 * sin(elapsed * 0.21), 164), scale_xy, false)
		draw_set_transform(Vector2.ZERO, 0, scale_xy)
		var shade := Color("041014", 0.88)
		draw_rect(Rect2(0, 0, 295, 190), shade)
		draw_polygon(PackedVector2Array([Vector2(295, 0), Vector2(540, 0), Vector2(540, 190), Vector2(295, 190)]),
			PackedColorArray([shade, Color.TRANSPARENT, Color.TRANSPARENT, shade]))


func _town() -> void:
	draw_colored_polygon(ridges[0], Color("25415480"))
	draw_colored_polygon(ridges[1], Color("214453b0"))
	for i in buildings.size():
		var p := buildings[i]
		var y := 126 - p.y
		var roof := Vector2(p.x + 10, y - (24 if i % 5 == 0 else 10))
		draw_rect(Rect2(p.x, y, 20, p.y), Color("153742") if i % 3 else Color("1c4750"))
		_poly([Vector2(p.x - 3, y), roof, Vector2(p.x + 23, y)], Color("153742"))
		_poly([roof, Vector2(p.x + 23, y), Vector2(p.x + 10, y)], Color(accent, 0.4))
		for j in 3:
			draw_rect(Rect2(p.x + 4 + j * 5, y + 6, 2, 5), Color(sun, p.z))
	draw_texture_rect(landmark, Rect2(912, 16, 151, 109), false)
	var stone := Color("102f3b")
	_poly([Vector2(760, 130), Vector2(800, 112), Vector2(856, 106), Vector2(1200, 120), Vector2(1200, 130)], stone)
	_poly([Vector2(787, 122), Vector2(794, 53), Vector2(809, 53), Vector2(817, 122)], stone)
	_poly([Vector2(787, 53), Vector2(802, 40), Vector2(816, 53)], stone)
	draw_rect(Rect2(793, 61, 16, 17), accent)
	draw_rect(Rect2(793, 54, 16, 6), sun)
	draw_circle(Vector2(801, 57), 14, Color(sun, pow(maxf(0, cos(elapsed * 1.6)), 6) * 0.65))
	for i in 3:
		var pos := Vector2(565 + sin(elapsed * 0.12) * 65 + i * 21, 42 + sin(elapsed + i * 2) * 9)
		var wing := Vector2(10, -5 + sin(elapsed * 3 + i) * 3)
		draw_line(pos, pos + wing, stone, 2, true)
		draw_line(pos, pos + Vector2(-wing.x, wing.y), stone, 2, true)


func _ship(pos: Vector2, basis: Vector2, flipped: bool) -> void:
	var wave := elapsed * 1.7 + (2.0 if flipped else 0.0)
	var image := opponent if flipped else flagship
	var span := minf(size.x * 0.36, size.y * 1.45) if battle else minf(size.x * 0.24, size.y * 1.08)
	var wear := damage.y if flipped else damage.x
	if wear >= 0.6:
		var damaged := torn_opponent if flipped else torn_flagship
		if damaged != null:
			image = damaged
	var face_left := flipped != retreating
	var zoom := Vector2(-1 if face_left else 1, 1) * span / 240.0
	draw_set_transform((pos + Vector2(0, 3 * sin(wave))) * basis, 0.035 * cos(wave) + wear * (0.15 if face_left else -0.15), zoom)
	draw_texture_rect(image, Rect2(-120, -134, 240, 144), false)


func _duel(basis: Vector2) -> void:
	for i in 2:
		var x := 250.0 + 700.0 * i
		if retreating:
			x += minf(elapsed * 65.0, 460.0) * (-1 if i == 0 else 1)
		var age := effect_age - (0.36 if i and firing else 0.0)
		var hit := age >= 0 and age < 0.38 and deltas[i] < 0
		var shake := sin(age * 55) * 7 if hit else 0.0
		_ship(Vector2(x + shake, 168), basis, i == 1)
		draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
		if hit:
			draw_circle(Vector2(x, 146) * basis, 38 * age / 0.38, Color(sun, 0.85 - age * 2))
		if age >= 0 and age < 1.35 and deltas[i] != 0:
			var pos := Vector2(x * basis.x - 47, 55 - age * 17)
			draw_rect(Rect2(pos - Vector2(0, 21), Vector2(94, 27)), Color("091e28eb"))
			draw_string(ThemeDB.fallback_font, pos, "%+d hull" % deltas[i], HORIZONTAL_ALIGNMENT_CENTER,
				94, 17, Color("94f3be") if deltas[i] > 0 else Color("ffb195"))
	if firing and effect_age < 0.36:
		var t := effect_age / 0.36
		var point := Vector2(280 + t * 640, 144 - sin(t * PI) * 50) * basis
		draw_circle(point, 11, Color(sun, 0.28))
		draw_circle(point, 5, sun)
