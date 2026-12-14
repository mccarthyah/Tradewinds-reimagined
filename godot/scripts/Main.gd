extends Control

## Tradewinds — Godot port of the Coral Verge trading game.
##
## This scene owns the whole shell: title screen, the captain's ledger (the
## top bar), the eight harbour tabs, the voyage card, battle and modals. The
## rules live in Actions/GameState/Economy; this file only draws and routes.

const Ui := preload("res://scripts/Ui.gd")
const ScreenChart := preload("res://scripts/screens/Chart.gd")
const ScreenPort := preload("res://scripts/screens/Port.gd")
const ScreenMarket := preload("res://scripts/screens/Market.gd")
const ScreenShipyard := preload("res://scripts/screens/Shipyard.gd")
const ScreenTavern := preload("res://scripts/screens/Tavern.gd")
const ScreenPalace := preload("res://scripts/screens/Palace.gd")
const ScreenCareer := preload("res://scripts/screens/Career.gd")
const ScreenJournal := preload("res://scripts/screens/Journal.gd")
const TitleScreenScript := preload("res://scripts/TitleScreen.gd")

const TABS := [
	{"id": "chart", "label": "Chart"},
	{"id": "port", "label": "Harbour"},
	{"id": "market", "label": "Market"},
	{"id": "shipyard", "label": "Shipyard"},
	{"id": "tavern", "label": "Tavern"},
	{"id": "palace", "label": "Palace"},
	{"id": "career", "label": "Career"},
	{"id": "journal", "label": "Journal"},
]

var state: GameState = null
var tab := "chart"
var modal_open := false

var root_back: ColorRect
var header: HBoxContainer
var tab_bar: HBoxContainer
var content: Control
var toast_box: VBoxContainer
var modal_layer: Control
var title_layer: Control

var screens := {}


func _ready() -> void:
	theme = SeaTheme.build(get_window())
	_build_shell()
	_show_title()


# --- Shell ---------------------------------------------------------------

func _build_shell() -> void:
	root_back = ColorRect.new()
	root_back.color = SeaTheme.INK
	root_back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(root_back)

	var sea := SeaBackdrop.new()
	sea.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(sea)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 18)
	margin.add_theme_constant_override("margin_right", 18)
	margin.add_theme_constant_override("margin_top", 12)
	margin.add_theme_constant_override("margin_bottom", 12)
	add_child(margin)

	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 10)
	margin.add_child(col)

	header = HBoxContainer.new()
	header.add_theme_constant_override("separation", 18)
	header.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	header.custom_minimum_size = Vector2(0, 58)
	header.visible = false
	col.add_child(header)

	tab_bar = HBoxContainer.new()
	tab_bar.add_theme_constant_override("separation", 6)
	tab_bar.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	tab_bar.visible = false
	col.add_child(tab_bar)

	content = Control.new()
	content.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content.visible = false
	col.add_child(content)

	modal_layer = Control.new()
	modal_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(modal_layer)

	toast_box = VBoxContainer.new()
	toast_box.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	toast_box.position = Vector2(-220, -110)
	toast_box.custom_minimum_size = Vector2(440, 0)
	toast_box.add_theme_constant_override("separation", 6)
	toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(toast_box)

	title_layer = Control.new()
	title_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(title_layer)


func _show_title() -> void:
	header.visible = false
	tab_bar.visible = false
	content.visible = false
	for c in title_layer.get_children():
		c.queue_free()

	var t: Control = TitleScreenScript.new()
	t.game = self
	t.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	title_layer.add_child(t)


func start_game(captain_id: String) -> void:
	state = GameState.new_voyage(captain_id)
	_enter_game()


func continue_game() -> void:
	var loaded := GameState.load_game()
	if loaded == null:
		toast("That voyage could not be read. Starting a new one.")
		return
	state = loaded
	_enter_game()


func _enter_game() -> void:
	title_layer.visible = false
	for c in title_layer.get_children():
		c.queue_free()
	header.visible = true
	tab_bar.visible = true
	content.visible = true
	_build_tabs()
	for s in screens.values():
		s.queue_free()
	screens.clear()
	_register_screens()
	go(tab)
	_autosave()
	# A voyage in progress may be mid-battle when the save was written; the
	# battle state is intentionally not persisted, so just carry on in port.
	if not state.quests.is_empty():
		Actions.quest_tick(state)
	_refresh_header()


func _register_screens() -> void:
	screens = {
		"chart": ScreenChart.new(),
		"port": ScreenPort.new(),
		"market": ScreenMarket.new(),
		"shipyard": ScreenShipyard.new(),
		"tavern": ScreenTavern.new(),
		"palace": ScreenPalace.new(),
		"career": ScreenCareer.new(),
		"journal": ScreenJournal.new(),
	}
	for id in screens:
		var s: Control = screens[id]
		s.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		s.visible = false
		s.game = self
		content.add_child(s)


func _build_tabs() -> void:
	for c in tab_bar.get_children():
		c.queue_free()
	for t in TABS:
		var b := Button.new()
		b.text = t.label
		b.toggle_mode = true
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_override("font", SeaTheme.display_font())
		b.add_theme_font_size_override("font_size", 19)
		b.pressed.connect(go.bind(t.id))
		tab_bar.add_child(b)


func go(id: String) -> void:
	tab = id
	if state == null:
		return
	var i := 0
	for t in TABS:
		var b: Button = tab_bar.get_child(i)
		b.button_pressed = (t.id == id)
		i += 1
	for sid in screens:
		screens[sid].visible = (sid == id)
	if screens.has(id):
		screens[id].refresh()
	_refresh_header()


func refresh_all() -> void:
	_refresh_header()
	if screens.has(tab) and screens[tab].visible:
		screens[tab].refresh()
	_autosave()


func _refresh_header() -> void:
	if state == null:
		return
	for c in header.get_children():
		c.queue_free()
	var st: GameState = state
	var sp := st.ship_def()

	var left := VBoxContainer.new()
	left.add_theme_constant_override("separation", -4)
	left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(left)
	var title := SeaTheme.heading("%s  ·  %s" % [st.ship.name, Data.port(st.port).name], 24)
	title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	title.autowrap_mode = TextServer.AUTOWRAP_OFF
	left.add_child(title)
	var sub := Ui.nowrap("%s  ·  Day %d  ·  %s  ·  %s" % [
		st.captain.name, st.day, st.rank_name(), st.faction_label(int(st.rep.guild)) + " with the Guild"], 15, SeaTheme.MUTED)
	sub.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	left.add_child(sub)

	var right := HBoxContainer.new()
	right.add_theme_constant_override("separation", 20)
	header.add_child(right)
	right.add_child(_stat_block("Crowns", Ui.money(st.money), SeaTheme.GOLD))
	right.add_child(_stat_block("Hold", "%d / %d" % [st.cargo_used(), st.capacity_of()], SeaTheme.PARCHMENT))
	right.add_child(_stat_block("Hull", "%d / %d" % [int(st.ship.hull), int(st.ship.max_hull)],
		SeaTheme.GOOD if int(st.ship.hull) > int(st.ship.max_hull) * 0.4 else SeaTheme.BAD))
	right.add_child(_stat_block("Heat", "%d" % st.heat,
		SeaTheme.BAD if st.heat > 60 else (SeaTheme.GOLD if st.heat > 25 else SeaTheme.MUTED)))
	if st.debt > 0:
		right.add_child(_stat_block("Debt", Ui.money(st.debt), SeaTheme.CORAL))
	if st.bank > 1:
		right.add_child(_stat_block("Bank", Ui.money(int(st.bank)), SeaTheme.SAGE))
	if not st.fleet_ships().is_empty():
		right.add_child(_stat_block("Convoy", "%d ship%s" % [st.fleet_ships().size(),
			"s" if st.fleet_ships().size() > 1 else ""], SeaTheme.BRASS_HI))


func _stat_block(caption: String, value: String, color: Color) -> Control:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", -6)
	var cap := Ui.nowrap(caption.to_upper(), 11, SeaTheme.MUTED.darkened(0.1))
	cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	v.add_child(cap)
	var val := Ui.nowrap(value, 20, color)
	val.add_theme_font_override("font", SeaTheme.display_font())
	val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	v.add_child(val)
	return v


# --- Modal plumbing ------------------------------------------------------

func show_modal(node: Control) -> void:
	modal_open = true
	modal_layer.mouse_filter = Control.MOUSE_FILTER_STOP
	var shade := ColorRect.new()
	shade.color = Color(0.01, 0.05, 0.06, 0.78)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	modal_layer.add_child(shade)
	var centre := CenterContainer.new()
	centre.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	centre.add_child(node)
	modal_layer.add_child(centre)


func close_modal() -> void:
	modal_open = false
	modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for c in modal_layer.get_children():
		c.queue_free()


func modal_panel(min_width := 620) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", SeaTheme.card())
	p.custom_minimum_size = Vector2(min_width, 0)
	return p


func toast(text: String, good := true) -> void:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", SeaTheme.card(SeaTheme.GOOD if good else SeaTheme.BAD))
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(Ui.label(text, 17, SeaTheme.PARCHMENT))
	toast_box.add_child(p)
	var tw := create_tween()
	tw.tween_interval(2.4)
	tw.tween_property(p, "modulate:a", 0.0, 0.5)
	tw.tween_callback(p.queue_free)


func result_toast(res: Dictionary) -> void:
	if not res.has("msg"):
		return
	toast(str(res.msg), bool(res.get("ok", true)))


func _autosave() -> void:
	if state != null:
		state.save()


## Keyboard shortcuts, the way a sailing captain would want them: number
## keys for the eight tabs, Escape to close a modal, Space/Enter to advance.
func _unhandled_input(event: InputEvent) -> void:
	if state == null:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.keycode
		if k >= KEY_1 and k <= KEY_8:
			var idx: int = k - KEY_1
			if idx < TABS.size() and not modal_open:
				go(TABS[idx].id)
				get_viewport().set_input_as_handled()
			return
		if k == KEY_S and not modal_open:
			go("shipyard")
			get_viewport().set_input_as_handled()
			return
		if k == KEY_M and not modal_open:
			go("market")
			get_viewport().set_input_as_handled()
			return
		if k == KEY_C and not modal_open:
			go("chart")
			get_viewport().set_input_as_handled()
			return
		if k == KEY_J and not modal_open:
			go("journal")
			get_viewport().set_input_as_handled()
			return


# --- Voyage flow ---------------------------------------------------------

func sail_to(port_id: String) -> void:
	if state == null or state.port == port_id:
		return
	if modal_open:
		return
	var p := Data.port(port_id)
	var cost := Actions.travel_cost_for_ship(state, port_id)
	var panel := modal_panel(640)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	panel.add_child(body)
	body.add_child(SeaTheme.heading("Make for %s" % p.name, 28))
	body.add_child(Ui.label(p.epithet, 18, SeaTheme.BRASS))
	body.add_child(Ui.prose(p.blurb))
	body.add_child(Ui.line())
	body.add_child(Ui.label("Passage: %d day%s  ·  %s  ·  victuals %s" % [
		cost.days, "s" if int(cost.days) > 1 else "", Data.port(state.port).name, Ui.money(int(cost.food_cost))],
		18, SeaTheme.PARCHMENT_DIM))
	var hazards := Ui.small("Pirates grow bolder with heat (%d). A convoy is a harder target." % state.heat, SeaTheme.MUTED)
	body.add_child(hazards)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	row.alignment = BoxContainer.ALIGNMENT_END
	body.add_child(row)
	var cancel := Ui.button("Stay in port")
	cancel.pressed.connect(close_modal)
	row.add_child(cancel)
	var go_btn := Ui.button("Weigh anchor", true)
	go_btn.pressed.connect(func():
		close_modal()
		_do_voyage(port_id))
	row.add_child(go_btn)
	show_modal(panel)


func _do_voyage(port_id: String) -> void:
	var card := Actions.begin_voyage(state, port_id)
	_refresh_header()

	# Hazard first: a squall or a patrol resolves before the event.
	var hazard_lines := []
	if card.hazard != "nothing":
		hazard_lines = Actions.apply_hazard(state, card.hazard)
	var pending_fight = state.flags.get("pending_fight", null)
	state.flags.erase("pending_fight")

	var after := func():
		if card.event != null:
			_show_event(card.event)
		else:
			_arrive(port_id)

	if pending_fight != null:
		_show_voyage_card(card.hazard, hazard_lines, func():
			start_battle(str(pending_fight.kind), float(pending_fight.strength), after))
	elif card.event != null:
		_show_voyage_card(card.hazard, hazard_lines, func():
			_show_event(card.event))
	else:
		_show_voyage_card(card.hazard, hazard_lines, after, port_id)


func _show_voyage_card(hazard: String, lines: Array, on_continue: Callable, arriving: String = "") -> void:
	var panel := modal_panel(660)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	panel.add_child(body)
	var titles := {
		"nothing": "An Easy Passage", "squall": "A Squall", "calm": "The Horse Latitudes",
		"pirates": "Pirates in the Offing", "crown_sweep": "A Crown Sweep", "shoals": "Uncharted Shoals",
		"flotsam": "Flotsam", "fog": "Fog Bank",
	}
	body.add_child(SeaTheme.heading(str(titles.get(hazard, "At Sea")), 28))
	for line in lines:
		body.add_child(Ui.prose(str(line)))
	if lines.is_empty():
		body.add_child(Ui.prose("The passage is quiet: good wind, clean water, and a crew with nothing to complain about."))
	body.add_child(Ui.line())
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_END
	body.add_child(row)
	var btn := Ui.button("Carry on", true)
	btn.pressed.connect(func():
		close_modal()
		on_continue.call())
	row.add_child(btn)
	show_modal(panel)


func _show_event(event_id: String) -> void:
	var ev := SeaEvents.by_id(event_id)
	if ev.is_empty():
		_arrive(state.pending_voyage.to if state.pending_voyage != null else state.port)
		return
	var panel := modal_panel(720)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	panel.add_child(body)
	body.add_child(SeaTheme.heading(ev.title, 28))
	body.add_child(Ui.prose(ev.text))
	body.add_child(Ui.line())

	var buttons := VBoxContainer.new()
	buttons.add_theme_constant_override("separation", 8)
	body.add_child(buttons)
	for c in ev.choices:
		var b := Ui.button(str(c.label))
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(func():
			close_modal()
			_resolve_event(event_id, str(c.id)))
		buttons.add_child(b)
	show_modal(panel)


func _resolve_event(event_id: String, choice_id: String) -> void:
	var res := SeaEvents.resolve(state, event_id, choice_id)
	_refresh_header()
	var panel := modal_panel(700)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	panel.add_child(body)
	body.add_child(SeaTheme.heading("The Sea Decides", 26))
	body.add_child(Ui.prose(res.text))
	for line in res.effects:
		body.add_child(Ui.small("· " + str(line), SeaTheme.BRASS_HI))
	body.add_child(Ui.line())
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_END
	body.add_child(row)
	var fight = res.fight
	var btn := Ui.button("Beat to quarters" if fight != null else "Carry on", true)
	btn.pressed.connect(func():
		close_modal()
		if fight != null:
			start_battle(str(fight.kind), float(fight.strength), func(): _arrive(_target_port()))
		else:
			_arrive(_target_port()))
	row.add_child(btn)
	show_modal(panel)


func _target_port() -> String:
	if state.pending_voyage != null:
		return str(state.pending_voyage.to)
	return state.port


func _arrive(port_id: String) -> void:
	var p := Actions.arrive_at(state, port_id)
	Actions.quest_tick(state)
	state.clamp_all()
	_refresh_header()
	toast("Anchored at %s." % p.name)
	if tab == "chart":
		go("port")
	else:
		go(tab)
	_autosave()


# --- Battle --------------------------------------------------------------

func start_battle(kind: String, strength: float, on_end: Callable) -> void:
	var b := Actions.battle_setup(state, kind, strength)
	var panel := modal_panel(900)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 12)
	panel.add_child(body)

	var title := SeaTheme.heading("Beat to Quarters", 30, SeaTheme.CORAL_HI)
	body.add_child(title)
	var sub := Ui.label("A %s runs out her guns. The wind is %s." % [
		"patrol cutter" if kind == "crown" else "raider", str(b.wind)], 19, SeaTheme.BRASS)
	body.add_child(sub)

	var bars := HBoxContainer.new()
	bars.add_theme_constant_override("separation", 26)
	body.add_child(bars)
	var you := _combatant_block(b.player, "Your Ship", SeaTheme.GOOD)
	var foe := _combatant_block(b.enemy, str(b.enemy.name), SeaTheme.BAD)
	bars.add_child(you)
	bars.add_child(foe)

	# The battle log is a plain VBox of labels inside a ScrollContainer. A
	# RichTextLabel with fit_content fights the layout when rows are added.
	var log_scroll := ScrollContainer.new()
	log_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	log_scroll.custom_minimum_size = Vector2(0, 148)
	log_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.add_child(log_scroll)
	var logbox := Ui.vbox(3)
	logbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	log_scroll.add_child(logbox)
	_push_log(logbox, "Action stations. %s is closing." % b.enemy.name)

	body.add_child(Ui.line())
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 8)
	body.add_child(actions)
	var action_buttons := {}
	for a in [["broadside", "Fire broadside"], ["manoeuvre", "Manoeuvre"], ["board", "Board her"],
			["repair", "Repair damage"], ["surrender", "Strike colours"]]:
		var btn := Ui.button(a[1])
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.pressed.connect(func():
			var res := Actions.battle_action(state, a[0])
			for line in res.events:
				_push_log(logbox, str(line))
			_refresh_battle(you, foe, b)
			_refresh_header()
			if res.done:
				for key in action_buttons:
					action_buttons[key].disabled = true
				var wrap := HBoxContainer.new()
				wrap.alignment = BoxContainer.ALIGNMENT_END
				body.add_child(wrap)
				var away := Ui.button("Secure the ship", true)
				away.pressed.connect(func():
					close_modal()
					state.clamp_all()
					on_end.call()
					_autosave())
				wrap.add_child(away))
		action_buttons[a[0]] = btn
		actions.add_child(btn)
	show_modal(panel)


func _combatant_block(who: Dictionary, caption: String, accent: Color) -> Control:
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 4)
	box.add_child(Ui.label(caption, 22, accent, SeaTheme.display_font()))
	box.add_child(Ui.small("Guns %d  ·  Crew %d" % [who.guns, who.crew], SeaTheme.MUTED))
	var hull := ProgressBar.new()
	hull.max_value = 100
	hull.value = 100.0 * int(who.hull) / maxf(1.0, float(who.max_hull))
	hull.custom_minimum_size = Vector2(0, 16)
	hull.show_percentage = false
	var fill := StyleBoxFlat.new()
	fill.bg_color = accent
	fill.set_corner_radius_all(4)
	hull.add_theme_stylebox_override("fill", fill)
	box.add_child(hull)
	box.set_meta("hull_bar", hull)
	box.set_meta("hull_label", Ui.small("Hull %d / %d" % [who.hull, who.max_hull], SeaTheme.PARCHMENT_DIM))
	box.add_child(box.get_meta("hull_label"))
	return box


func _refresh_battle(you: Control, foe: Control, b: Dictionary) -> void:
	for pair in [[you, b.player], [foe, b.enemy]]:
		var box: Control = pair[0]
		var who: Dictionary = pair[1]
		var bar: ProgressBar = box.get_meta("hull_bar")
		bar.value = 100.0 * int(who.hull) / maxf(1.0, float(who.max_hull))
		var lbl: Label = box.get_meta("hull_label")
		lbl.text = "Hull %d / %d  ·  Crew %d" % [who.hull, who.max_hull, who.crew]


func _push_log(box: VBoxContainer, line: String) -> void:
	var l := Ui.flow(line, 18, SeaTheme.PARCHMENT_DIM, SeaTheme.body_font())
	box.add_child(l)
	# Keep the newest line in view once layout has settled.
	await get_tree().process_frame
	if is_instance_valid(box) and box.get_parent() is ScrollContainer:
		var sc: ScrollContainer = box.get_parent()
		await get_tree().process_frame
		if is_instance_valid(sc):
			sc.scroll_vertical = int(sc.get_v_scroll_bar().max_value)


# --- Callbacks used by screens -------------------------------------------

func do_action(res: Dictionary) -> void:
	result_toast(res)
	refresh_all()


func on_battle_needed(kind: String, strength: float) -> void:
	start_battle(kind, strength, func(): go(tab))


# ---------------------------------------------------------------------------

class SeaBackdrop:
	extends Control

	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var r := get_viewport_rect().size
		draw_rect(Rect2(Vector2.ZERO, r), SeaTheme.INK, true)
		# A deep-sea gradient, faked in bands: cheap and looks like dusk water.
		var bands := 26
		for i in bands:
			var t := float(i) / bands
			var c := SeaTheme.INK.lerp(SeaTheme.TEAL, 1.0 - pow(t, 1.6) * 0.55)
			c.a = 1.0
			draw_rect(Rect2(0, r.y * t, r.x, r.y / bands + 1.0), c, true)
		# Lantern glow in the upper left, the way the web build's title art sits.
		for i in 12:
			var rad := 90.0 + i * 46.0
			var a := 0.016 * (1.0 - i / 12.0)
			draw_circle(Vector2(r.x * 0.16, r.y * 0.18), rad, Color(SeaTheme.BRASS_HI.r, SeaTheme.BRASS_HI.g, SeaTheme.BRASS_HI.b, a))
		# Horizon rule and a suggestion of swells.
		draw_line(Vector2(0, r.y * 0.62), Vector2(r.x, r.y * 0.62), Color(SeaTheme.BRASS.r, SeaTheme.BRASS.g, SeaTheme.BRASS.b, 0.10), 1.0)
		for i in 7:
			var y := r.y * (0.68 + i * 0.045)
			var phase := i * 1.3
			var pts := PackedVector2Array()
			var x := 0.0
			while x <= r.x:
				pts.append(Vector2(x, y + sin(x / 140.0 + phase) * (3.0 + i)))
				x += 24.0
			draw_polyline(pts, Color(SeaTheme.SAGE.r, SeaTheme.SAGE.g, SeaTheme.SAGE.b, 0.055), 1.4)
