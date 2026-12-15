extends Control

## The title screen: three captains, a sea, and a promise. Also the only
## place the game ever reads a save from disk.

var game

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_build()


func _build(choosing := false) -> void:
	for c in get_children():
		c.queue_free()

	# The title painting, with the drawn night scene as a fallback if the
	# texture is ever missing from the pack.
	# Reserve the full height of the viewport for the column, so the captain
	# cards are not squeezed by the title block above them.
	var bg: Control = null
	if SeaTheme.texture(SeaTheme.ART_TITLE) != null:
		bg = SeaTheme.backdrop(SeaTheme.ART_TITLE, 0.0, 0)
	else:
		bg = TitleArt.new()
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 56)
	margin.add_theme_constant_override("margin_right", 56)
	margin.add_theme_constant_override("margin_top", 30)
	margin.add_theme_constant_override("margin_bottom", 24)
	add_child(margin)

	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = 12
	scroll.follow_focus = true
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	margin.add_child(scroll)

	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 12)
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col.custom_minimum_size = Vector2(0, maxf(0.0, get_viewport_rect().size.y - 64.0))
	scroll.add_child(col)

	var mark := Ui.label("A CLEAN-ROOM REIMAGINING", 14, SeaTheme.BRASS)
	var masthead := Ui.hbox(9)
	var emblem := TextureRect.new()
	emblem.texture = SeaTheme.texture("res://assets/art/menu/emblem.svg")
	emblem.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	emblem.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	emblem.custom_minimum_size = Vector2(36, 36)
	emblem.mouse_filter = Control.MOUSE_FILTER_IGNORE
	masthead.add_child(emblem)
	masthead.add_child(mark)
	masthead.add_child(Ui.spacer())
	var guide := Ui.button("How to play")
	Ui.decorate_menu(guide, "help", true)
	guide.pressed.connect(game.show_guide)
	masthead.add_child(guide)
	var credits := Ui.button("Credits")
	Ui.decorate_menu(credits, "credits", true)
	credits.pressed.connect(_show_credits)
	masthead.add_child(credits)
	col.add_child(masthead)
	col.add_child(Ui.label("Tradewinds", 56, SeaTheme.PARCHMENT, SeaTheme.black_font()))
	col.add_child(Ui.label("A Voyage of Fortune", 24, SeaTheme.BRASS_HI, SeaTheme.display_font()))
	var invitation := Ui.prose("Twelve harbours. Three seas. Build a fleet and make your fortune.")
	invitation.add_theme_color_override("font_color", SeaTheme.PARCHMENT)
	invitation.add_theme_color_override("font_outline_color", SeaTheme.INK)
	invitation.add_theme_constant_override("outline_size", 4)
	col.add_child(invitation)

	col.add_child(Ui.line())

	var has_save := GameState.has_save(game.save_path)
	if has_save and not choosing:
		var row := Ui.hbox(12)
		var cont := Ui.button("Continue your voyage")
		Ui.decorate_menu(cont, "continue", false, true)
		cont.pressed.connect(func(): game.continue_game())
		row.add_child(cont)
		var fresh := Ui.button("New voyage")
		Ui.decorate_menu(fresh, "new")
		fresh.pressed.connect(func(): _show_captains())
		row.add_child(fresh)
		col.add_child(row)
		cont.grab_focus.call_deferred()
	else:
		col.add_child(Ui.display("Choose your captain", 26, SeaTheme.BRASS_HI))
		# Give the captain cards the run of the screen; with portraits they need
		# more height than the title block alone leaves them.
		var cards := _captain_row()
		col.add_child(cards)
		cards.get_child(0).grab_focus.call_deferred()
		if has_save:
			var back := Ui.button("Back to saved voyage")
			Ui.decorate_menu(back, "back")
			back.pressed.connect(func(): _build())
			col.add_child(back)

	if has_save and not choosing:
		col.add_child(Ui.small("Your voyage saves automatically on this device.", SeaTheme.PARCHMENT))



func _show_captains() -> void:
	_build(true)


func _captain_row() -> Control:
	var row := Ui.hbox(14)
	for cap in Data.CAPTAINS:
		var card := Ui.panel(Color(cap.accent))
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.size_flags_vertical = Control.SIZE_EXPAND_FILL
		# Portrait down the left, text down the right. A portrait above the
		# text only gets a banner-strip of height, which crops to hats.
		var split := Ui.hbox(12)
		card.add_child(split)
		var portrait_path := SeaTheme.ART_PORTRAITS % str(cap.id)
		if SeaTheme.texture(portrait_path) != null:
			split.add_child(SeaTheme.cover_side(portrait_path, 124.0))
		var body := Ui.vbox(8)
		body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		split.add_child(body)
		body.add_child(Ui.label(str(cap.name), 24, SeaTheme.PARCHMENT, SeaTheme.display_font()))
		body.add_child(Ui.label(str(cap.title), 17, Color(cap.accent).lightened(0.38)))
		body.add_child(Ui.flow(str(cap.blurb), 18, SeaTheme.PARCHMENT_DIM, ThemeDB.fallback_font))
		var stats := Ui.hbox(10)
		for key in ["seamanship", "charisma", "nerve", "guile"]:
			var v := int(cap.stats.get(key, 0))
			var box := Ui.vbox(-2)
			box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var cap_l := Ui.data_label(str(key).substr(0, 3).to_upper(), 15, SeaTheme.MUTED)
			box.add_child(cap_l)
			box.add_child(Ui.data_label(str(v), 20, SeaTheme.PARCHMENT))
			stats.add_child(box)
		var space := Control.new()
		space.size_flags_vertical = Control.SIZE_EXPAND_FILL
		body.add_child(space)
		body.add_child(stats)
		body.add_child(Ui.small("Starts with %s" % Ui.money(int(cap.start_money)), SeaTheme.GOLD))
		# The "Sail as ..." button used to sit here, but the scroll container
		# clipped it at 900px; the whole card is the button instead.
		var cid := str(cap.id)
		card.focus_mode = Control.FOCUS_ALL
		card.focus_entered.connect(func(): card.add_theme_stylebox_override("panel", SeaTheme.card(SeaTheme.GOLD)))
		card.focus_exited.connect(func(): card.add_theme_stylebox_override("panel", SeaTheme.card(Color(cap.accent))))
		card.mouse_filter = Control.MOUSE_FILTER_STOP
		card.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		card.gui_input.connect(func(ev):
			if ev.is_action_pressed("ui_accept") or (ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT):
				card.accept_event()
				if GameState.has_save(game.save_path):
					game.confirm_action("Start a new voyage?", "This replaces your current voyage.", game.start_game.bind(cid))
				else:
					game.start_game(cid))
		body.add_child(Ui.flow("“%s”" % str(cap.trait), 18, SeaTheme.MUTED))
		var action := Ui.hbox(6)
		var sail := TextureRect.new()
		sail.texture = SeaTheme.texture("res://assets/art/menu/new.svg")
		sail.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		sail.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		sail.custom_minimum_size = Vector2(20, 20)
		sail.mouse_filter = Control.MOUSE_FILTER_IGNORE
		action.add_child(sail)
		action.add_child(Ui.label("Sail as %s" % str(cap.name).split(" ")[0], 24, SeaTheme.BRASS_HI, ThemeDB.fallback_font))
		body.add_child(action)
		row.add_child(card)
	return row


func _show_credits() -> void:
	var panel: Control = game.modal_panel(620)
	var body := Ui.vbox(10)
	panel.add_child(body)
	body.add_child(Ui.heading("Credits", 28))
	body.add_child(Ui.prose("Tradewinds is an original work. Every name, harbour, commodity and line of prose "
		+ "in it was written for this project; no assets or text are taken from any published game."))
	body.add_child(Ui.line())
	body.add_child(Ui.small("Type — Cinzel and Cormorant (SIL Open Font License)", SeaTheme.MUTED))
	body.add_child(Ui.small("Illustration — drawn and generated for this project", SeaTheme.MUTED))
	body.add_child(Ui.small("Engine — Godot 4.7.2 stable, GL Compatibility renderer", SeaTheme.MUTED))
	body.add_child(Ui.line())
	var row := Ui.hbox(8)
	row.alignment = BoxContainer.ALIGNMENT_END
	var close := Ui.button("Back", true)
	close.pressed.connect(func(): game.close_modal())
	row.add_child(close)
	body.add_child(row)
	game.show_modal(panel)


# --- Background art -------------------------------------------------------

class TitleArt:
	extends Control

	var t := 0.0

	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		set_process(true)

	func _process(dt: float) -> void:
		t += dt
		queue_redraw()

	func _draw() -> void:
		var s := size
		# Sky: dusk over deep water.
		var bands := 40
		for i in bands:
			var f := float(i) / bands
			var c := Color("#0a1c22").lerp(Color("#173a40"), f)
			if f > 0.55:
				c = Color("#173a40").lerp(Color("#0a2028"), (f - 0.55) / 0.45)
			draw_rect(Rect2(0, s.y * f, s.x, s.y / bands + 1.0), c, true)

		# Low sun, a brass disc half-swallowed by the sea.
		var sun := Vector2(s.x * 0.74, s.y * 0.58)
		for i in 22:
			var r := 30.0 + i * 12.0
			var a := 0.030 * (1.0 - i / 22.0)
			draw_circle(sun, r, Color(SeaTheme.BRASS_HI.r, SeaTheme.BRASS_HI.g, SeaTheme.BRASS_HI.b, a))
		draw_circle(sun, 26.0, Color("#e8c98a"))

		# Sea, with slow swells.
		var horizon := s.y * 0.60
		draw_rect(Rect2(0, horizon, s.x, s.y - horizon), Color("#081b21"), true)
		for i in 26:
			var y := horizon + pow(float(i) / 26.0, 1.5) * (s.y - horizon)
			var amp := 2.0 + i * 0.45
			var pts := PackedVector2Array()
			var x := 0.0
			while x <= s.x:
				pts.append(Vector2(x, y + sin(x / 190.0 + t * 0.5 + i) * amp))
				x += 22.0
			draw_polyline(pts, Color(SeaTheme.SAGE.r, SeaTheme.SAGE.g, SeaTheme.SAGE.b, 0.05 + 0.02 * (1.0 - i / 26.0)), 1.2)

		# A distant ship on the horizon, becalmed, lantern lit.
		var ship_pt := Vector2(s.x * 0.80, horizon - 4)
		var dcol := Color(0.02, 0.05, 0.06, 0.85)
		draw_colored_polygon(PackedVector2Array([
			ship_pt + Vector2(-26, 0), ship_pt + Vector2(26, 0),
			ship_pt + Vector2(18, 7), ship_pt + Vector2(-18, 7)]), dcol)
		draw_line(ship_pt + Vector2(0, 0), ship_pt + Vector2(0, -42), dcol, 1.5)
		draw_colored_polygon(PackedVector2Array([
			ship_pt + Vector2(1, -40), ship_pt + Vector2(20, -14), ship_pt + Vector2(1, -14)]), dcol)
		draw_colored_polygon(PackedVector2Array([
			ship_pt + Vector2(-1, -36), ship_pt + Vector2(-16, -14), ship_pt + Vector2(-1, -14)]), dcol)
		var flick := 0.55 + 0.45 * sin(t * 3.1)
		draw_circle(ship_pt + Vector2(0, -44), 2.2, Color(SeaTheme.BRASS_HI.r, SeaTheme.BRASS_HI.g, SeaTheme.BRASS_HI.b, flick))

		# Vignette.
		for i in 8:
			var a := 0.05 * (1.0 - i / 8.0)
			draw_rect(Rect2(i * 3, i * 3, s.x - i * 6, s.y - i * 6), Color(0, 0, 0, a), false, 6.0)
