extends Control

## The chart: twelve harbours laid out on the three seas of the Coral Verge.
## Undiscovered ports are hazed over but still visible, as on a real chart
## that has been traded around; you learn their names by making port nearby.

var game  # Main

var map_canvas: Control
var detail: VBoxContainer
var selected := ""


func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		c.queue_free()
	if selected == "":
		selected = game.state.port

	var row := Ui.hbox(14)
	row.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(row)

	map_canvas = MapCanvas.new()
	map_canvas.game = game
	map_canvas.selected = selected
	map_canvas.on_select = func(id): selected = id; refresh()
	map_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_canvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	row.add_child(map_canvas)

	var side := Ui.panel()
	side.custom_minimum_size = Vector2(340, 0)
	row.add_child(side)
	detail = Ui.vbox(10)
	side.add_child(detail)
	_build_detail()


func _build_detail() -> void:
	for c in detail.get_children():
		c.queue_free()
	var st: GameState = game.state
	if selected == "":
		selected = st.port
	var p := Data.port(selected)
	var here := selected == st.port
	var known := st.discovered.has(selected)

	detail.add_child(Ui.heading(p.name, 30))
	detail.add_child(Ui.label(p.epithet, 19, SeaTheme.BRASS))
	var faction: Dictionary = Data.FACTIONS.get(p.faction, Data.FACTIONS.none)
	detail.add_child(Ui.pill(faction.short, Color(faction.color)))
	detail.add_child(Ui.line())
	detail.add_child(Ui.prose(p.blurb))
	detail.add_child(Ui.flow("%s  ·  %s" % [p.sea, p.desc], 16, SeaTheme.MUTED))

	if not known:
		detail.add_child(Ui.line())
		detail.add_child(Ui.label("Uncharted. Sail close and the chartmakers will mark it.", 17, SeaTheme.CORAL_HI))
		return

	detail.add_child(Ui.line())
	detail.add_child(Ui.small("Specialty: %s  ·  Demand: %s" % [
		Data.good(p.specialty).name, ", ".join(p.demand.map(func(g): return Data.good(g).name))], SeaTheme.BRASS_HI))

	if here:
		detail.add_child(Ui.label("You are anchored here.", 18, SeaTheme.GOOD))
	else:
		var cost := Actions.travel_cost_for_ship(st, selected)
		detail.add_child(Ui.label("%d day%s  ·  victuals %s" % [
			cost.days, "s" if int(cost.days) > 1 else "", Ui.money(int(cost.food_cost))], 19, SeaTheme.PARCHMENT))
		var btn := Ui.button("Weigh anchor for %s" % p.name, true)
		btn.pressed.connect(func(): game.sail_to(selected))
		detail.add_child(btn)

	# Trades on the chart: what is worth carrying where you are now.
	var trades := Economy.best_trades(st, st.port, 4)
	if not trades.is_empty():
		detail.add_child(Ui.line())
		detail.add_child(Ui.small("MARKET WHISPERS", SeaTheme.BRASS_HI))
		for t in trades:
			var line := Ui.hbox(6)
			var l := Ui.label("%s → %s" % [t.good.name, t.port.name], 17, SeaTheme.PARCHMENT)
			l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			line.add_child(l)
			line.add_child(Ui.nowrap("+%s" % Ui.money(t.margin), 16, SeaTheme.GOOD))
			detail.add_child(line)


class MapCanvas:
	extends Control

	var game
	var selected := ""
	var on_select: Callable

	var W := 900.0
	var H := 620.0

	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
		gui_input.connect(_on_gui_input)

	func _rect_of(p: Dictionary) -> Rect2:
		var s := size
		var pad := 44.0
		var x := pad + float(p.x) * (s.x - pad * 2.0)
		var y := pad + float(p.y) * (s.y - pad * 2.0)
		return Rect2(x - 9, y - 9, 18, 18)

	func _on_gui_input(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			var st = game.state
			for p in Data.PORTS:
				if _rect_of(p).grow(6).has_point(event.position):
					on_select.call(p.id)
					return

	func _process(_dt: float) -> void:
		queue_redraw()

	func _draw() -> void:
		var st = game.state
		var s := size
		# Chart paper: deep ink with a fine brass grid.
		var paper := StyleBoxFlat.new()
		draw_rect(Rect2(Vector2.ZERO, s), SeaTheme.INK_2, true)
		var grid := Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.07)
		var gx := 0.0
		while gx < s.x:
			draw_line(Vector2(gx, 0), Vector2(gx, s.y), grid, 1.0)
			gx += 56.0
		var gy := 0.0
		while gy < s.y:
			draw_line(Vector2(0, gy), Vector2(s.x, gy), grid, 1.0)
			gy += 56.0
		draw_rect(Rect2(Vector2.ZERO, s), Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.28), false, 1.5)

		# Sea labels, in the three reaches.
		var seas := {"Verge Sea": Vector2(0.36, 0.52), "Iron Reach": Vector2(0.42, 0.11), "Far Shoals": Vector2(0.86, 0.72)}
		var f := SeaTheme.display_font()
		for name in seas:
			var at: Vector2 = seas[name]
			draw_string(f, Vector2(at.x * s.x, at.y * s.y), name.to_upper(),
				HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.30))

		# Wind rose, bottom left.
		var c := Vector2(78, s.y - 78)
		draw_circle(c, 34, Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.05))
		draw_arc(c, 34, 0, TAU, 48, Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.25), 1.0)
		for i in 4:
			var a := i * PI / 2.0
			draw_line(c + Vector2(cos(a), sin(a)) * 6, c + Vector2(cos(a), sin(a)) * 30,
				Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.35), 1.2)
		draw_string(f, c + Vector2(-5, -38), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, SeaTheme.BRASS)

		# Route lines from the current port to everything charted.
		var home := Data.port(st.port)
		var home_pt := _rect_of(home).get_center()
		for p in Data.PORTS:
			if p.id == home.id:
				continue
			if not st.discovered.has(p.id):
				continue
			var pt := _rect_of(p).get_center()
			var dashed := Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.16)
			_dashed_line(home_pt, pt, dashed, 1.0, 7.0, 6.0)

		# Harbours.
		for p in Data.PORTS:
			var r := _rect_of(p)
			var centre := r.get_center()
			var known: bool = st.discovered.has(p.id)
			var faction: Dictionary = Data.FACTIONS.get(p.faction, Data.FACTIONS.none)
			var col := Color(faction.color)
			var radius := 9.0 if int(p.size) == 2 else 6.0
			if p.id == selected:
				draw_circle(centre, radius + 9.0, Color(SeaTheme.BRASS_HI.r, SeaTheme.BRASS_HI.g, SeaTheme.BRASS_HI.b, 0.13))
				draw_arc(centre, radius + 9.0, 0, TAU, 40, SeaTheme.BRASS_HI, 1.6)
			if p.id == st.port:
				# Your anchor: a slow-pulsing ring.
				var t := Time.get_ticks_msec() / 1000.0
				var pulse := 3.0 + 2.5 * sin(t * 2.0)
				draw_arc(centre, radius + 6.0 + pulse, 0, TAU, 40, SeaTheme.PARCHMENT, 1.4)
			if known:
				draw_circle(centre, radius, col)
				draw_arc(centre, radius, 0, TAU, 32, col.lightened(0.45), 1.2)
			else:
				draw_circle(centre, radius, Color(col.r, col.g, col.b, 0.20))
				draw_arc(centre, radius, 0, TAU, 32, Color(col.r, col.g, col.b, 0.45), 1.0)
			var name: String = p.name if known else "?"
			var fsize := 15 if int(p.size) == 2 else 13
			var label_col := SeaTheme.PARCHMENT if known else SeaTheme.MUTED.darkened(0.25)
			if p.id == st.port:
				label_col = SeaTheme.BRASS_HI
			var text_size := f.get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
			draw_string(f, centre + Vector2(-text_size.x / 2.0, radius + 18.0), name,
				HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, label_col)

	func _dashed_line(a: Vector2, b: Vector2, col: Color, width: float, dash: float, gap: float) -> void:
		var total := a.distance_to(b)
		if total < 1.0:
			return
		var dir := (b - a) / total
		var t := 0.0
		while t < total:
			var e := minf(t + dash, total)
			draw_line(a + dir * t, a + dir * e, col, width)
			t = e + gap
