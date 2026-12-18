extends PanelContainer

## Static scenery behind the existing convoy, drawn in normalized coordinates.
var hazard: String

func _init(kind: String) -> void:
	hazard = kind
	add_theme_stylebox_override("panel", StyleBoxEmpty.new())
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	resized.connect(queue_redraw)

func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, size / Vector2(640, 120))
	var squall := hazard == "squall"
	var fog := hazard == "fog"
	var calm := hazard == "calm"
	var sky := Color("344952" if squall else ("829d99" if fog else ("d4ac6c" if calm else "39676c")))
	draw_rect(Rect2(0, 0, 640, 120), sky)
	if not (squall or fog):
		draw_circle(Vector2(508, 34), 22, Color("f2e6c9"))
	draw_rect(Rect2(0, 75, 640, 45), Color("183f45" if not fog else "577875"))
	for i in 18:
		var p := Vector2(i * 97 % 640, 80 + i * 13 % 39)
		var crest := 7 if squall else (0 if calm else 2)
		draw_polyline(PackedVector2Array([p, p + Vector2(13, -crest), p + Vector2(32, 0)]), Color("9bc2b2"), 1.5, true)
	match hazard:
		"squall":
			for i in 56:
				var p := Vector2(i * 61 % 652, i * 23 % 118)
				draw_line(p, p + Vector2(-9, 15), Color("bacdc881"), 1)
		"fog":
			for i in 6:
				draw_rect(Rect2(i * 111 % 310 - 40, 22 + i * 15, 390, 12), Color("e0e8d849"))
		"shoals":
			for x in [30, 68, 520, 550, 605]:
				draw_colored_polygon(PackedVector2Array([Vector2(x - 20, 106), Vector2(x, 83 - x % 15), Vector2(x + 17, 95), Vector2(x + 27, 108)]), Color("233037"))
		"flotsam":
			for x in [42, 105, 501, 582]:
				var y := 85 + int(x) % 19
				var crate := Rect2(x, y, 16, 12)
				draw_rect(crate, Color("b58453"))
				draw_rect(crate, Color("392e25"), false, 2)
				draw_line(crate.position, crate.end, Color("392e25"), 2)
