extends Control

## The chart: twelve harbours laid out on the three seas of the Coral Verge.
## Undiscovered ports are hazed over but still visible, as on a real chart
## that has been traded around; you learn their names by making port nearby.

var game  # Main

var map_canvas: Control
var detail: VBoxContainer
var selected := ""
var layout: BoxContainer
var info_panel: PanelContainer


func _ready() -> void:
	resized.connect(_layout_chart, CONNECT_DEFERRED)


func _layout_chart() -> void:
	if not is_instance_valid(layout) or size.x <= 0 or size.y <= 0:
		return
	var portrait := size.y > size.x
	layout.vertical = portrait
	info_panel.custom_minimum_size.x = 0 if portrait else 460
	info_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	info_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_canvas.portrait_labels = portrait
	map_canvas.custom_minimum_size = Vector2(0, minf(size.x / MapCanvas.PLATE_ASPECT, size.y * 0.58)) if portrait else Vector2(minf(maxf(0, size.x - 474), size.y * MapCanvas.PLATE_ASPECT), 0)
	map_canvas.size_flags_horizontal = Control.SIZE_FILL
	map_canvas.size_flags_vertical = Control.SIZE_FILL
	for control in detail.find_children("*", "Control", true, false):
		if not (control is Label or control is BaseButton):
			continue
		if not control.has_meta("chart_font_size"):
			control.set_meta("chart_font_size", control.get_theme_font_size("font_size"))
		var normal_size: int = control.get_meta("chart_font_size")
		var target := roundi(normal_size * 1.55) if portrait else normal_size
		if control.get_theme_font_size("font_size") != target:
			control.add_theme_font_size_override("font_size", target)
		if control is OptionButton:
			var popup := (control as OptionButton).get_popup()
			var popup_size := 36 if portrait else 24
			if popup.get_theme_font_size("font_size") != popup_size:
				popup.add_theme_font_size_override("font_size", popup_size)


func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		remove_child(c)
		c.queue_free()
	if selected == "":
		selected = game.state.port

	layout = BoxContainer.new()
	layout.add_theme_constant_override("separation", 14)
	layout.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(layout)

	map_canvas = MapCanvas.new()
	map_canvas.game = game
	map_canvas.selected = selected
	map_canvas.on_select = func(id): selected = id; refresh()
	map_canvas.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_canvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	layout.add_child(map_canvas)

	info_panel = Ui.panel()
	layout.add_child(info_panel)
	detail = Ui.vbox(10)
	info_panel.add_child(Ui.scroll(detail))
	_build_detail()
	_layout_chart()


func _build_detail() -> void:
	for c in detail.get_children():
		c.queue_free()
	var st: GameState = game.state
	if selected == "":
		selected = st.port
	var p := Data.port(selected)
	var here := selected == st.port
	var known := st.discovered.has(selected)

	var chooser := OptionButton.new()
	chooser.mouse_filter = Control.MOUSE_FILTER_PASS
	chooser.add_theme_font_override("font", ThemeDB.fallback_font)
	chooser.add_theme_font_size_override("font_size", 24)
	chooser.get_popup().add_theme_font_override("font", ThemeDB.fallback_font)
	chooser.get_popup().add_theme_font_size_override("font_size", 24)
	for port in Data.PORTS:
		chooser.add_item(port.name if st.discovered.has(port.id) else "Uncharted · %s" % port.sea)
		if port.id == selected:
			chooser.select(chooser.item_count - 1)
	chooser.item_selected.connect(func(index):
		selected = Data.PORTS[index].id
		refresh()
		detail.get_child(0).grab_focus.call_deferred())
	detail.add_child(chooser)
	detail.add_child(Ui.heading(p.name, 30))
	detail.add_child(game.race_button())
	detail.add_child(Ui.flow(p.epithet, 19, SeaTheme.BRASS))
	var faction: Dictionary = Data.FACTIONS.get(p.faction, Data.FACTIONS.none)
	detail.add_child(Ui.pill(faction.short, Color(faction.color)))
	detail.add_child(Ui.line())
	detail.add_child(Ui.prose(p.blurb))
	detail.add_child(Ui.flow("%s  ·  %s" % [p.sea, p.desc], 16, SeaTheme.MUTED))

	if not known:
		detail.add_child(Ui.line())
		detail.add_child(Ui.flow("Uncharted. Sail there to survey this harbour.", 17, SeaTheme.CORAL_HI))

	detail.add_child(Ui.line())
	detail.add_child(Ui.flow("Specialty: %s  ·  Demand: %s" % [
		Data.good(p.specialty).name, ", ".join(p.demand.map(func(g): return Data.good(g).name))], 17, SeaTheme.BRASS_HI))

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
		detail.add_child(Ui.small("TODAY’S PUBLIC PRICES", SeaTheme.BRASS_HI))
		for t in trades:
			var line := Ui.hbox(6)
			var l := Ui.label("%s to %s" % [t.good.name, t.port.name], 17, SeaTheme.PARCHMENT)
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

	# The atlas uses normalized ports on a 1000 × 620 artboard.
	const PLATE_ASPECT := 1000.0 / 620.0
	var plate := SeaTheme.texture("res://assets/art/illustrations/verge.svg")
	var redraw_clock := 0.0
	var portrait_labels := false

	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
		gui_input.connect(_on_gui_input)

	func _plate_rect() -> Rect2:
		var width := minf(size.x, size.y * PLATE_ASPECT)
		var extent := Vector2(width, width / PLATE_ASPECT)
		return Rect2((size - extent) * 0.5, extent)

	func _rect_of(p: Dictionary) -> Rect2:
		var chart := _plate_rect()
		var point := chart.position + Vector2(float(p.x), float(p.y)) * chart.size
		return Rect2(point - Vector2(9, 9), Vector2(18, 18))

	func _on_gui_input(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			var st = game.state
			for p in Data.PORTS:
				if _rect_of(p).grow(19 if portrait_labels else 10).has_point(event.position):
					on_select.call(p.id)
					return

	func _process(dt: float) -> void:
		if not is_visible_in_tree():
			return
		redraw_clock += dt
		if redraw_clock >= 1.0 / 20.0:
			redraw_clock = 0
			queue_redraw()

	func _draw() -> void:
		var st = game.state
		var chart := _plate_rect()
		var s := chart.size
		if s.x < 1 or s.y < 1:
			return
		draw_rect(Rect2(Vector2.ZERO, size), SeaTheme.INK_2)
		draw_texture_rect(plate, chart, false)
		draw_rect(chart, Color(SeaTheme.BRASS, 0.5), false, 1.5)

		# Sea labels, in the three reaches.
		var seas := {"Verge Sea": Vector2(0.36, 0.52), "Iron Reach": Vector2(0.42, 0.07), "Far Shoals": Vector2(0.81, 0.69)}
		var f := ThemeDB.fallback_font
		for name in seas:
			var at: Vector2 = seas[name]
			draw_string(f, chart.position + at * s, name.to_upper(),
				HORIZONTAL_ALIGNMENT_LEFT, -1, 27 if portrait_labels else 19, Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.82))

		# Wind rose, bottom left.
		var c := chart.position + Vector2(minf(110, s.x * 0.15), s.y - 54)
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
			if p.id == selected:
				var target := _rect_of(p).get_center()
				_dashed_line(home_pt, target, SeaTheme.GOLD, 2.6, 7.0, 5.0)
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
			var radius := 9.0 if int(p.size) == 2 else 7.0
			draw_circle(centre, radius + 3, SeaTheme.INK, true, -1, true)
			if p.id == selected:
				draw_circle(centre, radius + 9.0, Color(SeaTheme.BRASS_HI.r, SeaTheme.BRASS_HI.g, SeaTheme.BRASS_HI.b, 0.13))
				draw_arc(centre, radius + 9.0, 0, TAU, 40, SeaTheme.BRASS_HI, 2.2, true)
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
			var fsize := 28 if portrait_labels else (18 if int(p.size) == 2 else 16)
			var label_col := SeaTheme.PARCHMENT if known else SeaTheme.MUTED
			if p.id == st.port:
				label_col = SeaTheme.BRASS_HI
			var text_size := f.get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
			var pos := Vector2(clampf(centre.x - text_size.x / 2 - (29 if p.id == "pelican" else 0), chart.position.x + 6, chart.end.x - text_size.x - 6),
				minf(centre.y + (34 if portrait_labels else 26), chart.end.y - 6))
			draw_string_outline(f, pos, name, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, 4, SeaTheme.INK)
			draw_string(f, pos, name, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, label_col)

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
