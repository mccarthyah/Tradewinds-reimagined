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
var save_path := GameState.SAVE_PATH
var focus_before_modal: Control
var tab := "chart"
var modal_open := false

var root_back: ColorRect
var sea: Control
var header: HBoxContainer
var tab_bar: GridContainer
var content: Control
var toast_box: VBoxContainer
var modal_layer: Control
var title_layer: Control

var screens := {}
var navigation_expanded := false
var navigation_portrait := false
var settings_open := false


func _ready() -> void:
	theme = SeaTheme.build(get_window())
	_build_shell()
	get_viewport().size_changed.connect(_layout_navigation, CONNECT_DEFERRED)
	_show_title()


# --- Shell ---------------------------------------------------------------

func _build_shell() -> void:
	root_back = ColorRect.new()
	root_back.color = SeaTheme.INK
	root_back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(root_back)

	sea = SeaBackdrop.new()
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

	tab_bar = GridContainer.new()
	tab_bar.columns = 5
	tab_bar.add_theme_constant_override("h_separation", 8)
	tab_bar.add_theme_constant_override("v_separation", 6)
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


func _clear_screens() -> void:
	for screen in screens.values():
		screen.queue_free()
	screens.clear()
	SeaTheme.clear_texture_cache()


func _show_title() -> void:
	sea.hide()
	header.visible = false
	tab_bar.visible = false
	content.visible = false
	_clear_screens()
	title_layer.show()
	for c in title_layer.get_children():
		c.queue_free()

	var t: Control = TitleScreenScript.new()
	t.game = self
	t.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	title_layer.add_child(t)
	modal_layer.move_to_front()


func start_game(captain_id: String) -> void:
	tab = "chart"
	state = GameState.new_voyage(captain_id)
	_enter_game()


func continue_game() -> void:
	var loaded := GameState.load_game(save_path)
	if loaded == null:
		toast("That voyage could not be read.")
		return
	state = loaded
	_enter_game()


func _enter_game() -> void:
	title_layer.visible = false
	for c in title_layer.get_children():
		c.queue_free()
	_clear_screens()
	sea.show()
	header.visible = true
	tab_bar.visible = true
	content.visible = true
	_build_tabs()
	_register_screens()
	if state.ending != null:
		go("career")
		_show_ending()
		return
	if state.pending_voyage != null:
		go("chart")
		_resume_voyage()
		return
	if not state.quests.is_empty():
		Actions.quest_tick(state)
	go(tab)
	_autosave()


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
		tab_bar.remove_child(c)
		c.queue_free()
	for t in TABS:
		var b := Button.new()
		b.name = "Nav_" + t.id
		b.text = t.label
		Ui.decorate_menu(b, t.id, true)
		b.toggle_mode = true
		b.focus_mode = Control.FOCUS_ALL
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(go.bind(t.id))
		tab_bar.add_child(b)
	var help := Ui.button("Help")
	Ui.decorate_menu(help, "help", true)
	help.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	help.tooltip_text = "Open the Captain’s Guide (H)"
	help.pressed.connect(show_guide)
	tab_bar.add_child(help)
	var settings := Ui.button("Settings")
	Ui.decorate_menu(settings, "settings", true)
	settings.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	settings.pressed.connect(show_settings)
	tab_bar.add_child(settings)
	var menu := Ui.button("Menu")
	menu.name = "MoreNavigation"
	Ui.decorate_menu(menu, "menu", true)
	menu.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	menu.pressed.connect(func():
		navigation_expanded = not navigation_expanded
		_layout_navigation())
	tab_bar.add_child(menu)
	_layout_navigation()


func _layout_navigation() -> void:
	if not is_instance_valid(tab_bar) or not tab_bar.visible or tab_bar.get_child_count() < TABS.size() + 3:
		return
	var viewport := get_viewport_rect().size
	var portrait := viewport.y > viewport.x
	if portrait != navigation_portrait:
		navigation_expanded = false
	navigation_portrait = portrait
	var menu := tab_bar.get_node("MoreNavigation") as Button
	tab_bar.move_child(menu, -1)
	var wide_min := 8.0 * (TABS.size() + 1)
	var regular_count := TABS.size() + 2
	for i in regular_count:
		var button := tab_bar.get_child(i) as Button
		button.visible = not portrait or navigation_expanded or i < 3
		wide_min += button.get_combined_minimum_size().x
	menu.visible = portrait
	menu.text = "Less" if navigation_expanded else "Menu"
	menu.tooltip_text = "Hide other destinations" if navigation_expanded else "Show all destinations and settings"
	if portrait:
		tab_bar.move_child(menu, 3)
	tab_bar.columns = 4 if portrait else (regular_count if viewport.x - 36 >= wide_min else 5)
	tab_bar.queue_sort()



func go(id: String) -> void:
	tab = id
	if state == null:
		return
	var tab_button: Button
	for t in TABS:
		var b := tab_bar.get_node("Nav_" + t.id) as Button
		b.button_pressed = t.id == id
		if b.button_pressed:
			tab_button = b
	if navigation_portrait:
		navigation_expanded = false
		_layout_navigation()
	for sid in screens:
		screens[sid].visible = (sid == id)
	if screens.has(id):
		screens[id].refresh()
		if tab_button != null and tab_button.visible:
			tab_button.grab_focus()
		elif navigation_portrait:
			tab_bar.get_node("MoreNavigation").grab_focus()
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
	v.add_theme_constant_override("separation", -3)
	var cap := Ui.nowrap(caption.to_upper(), 14, SeaTheme.MUTED)
	cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	v.add_child(cap)
	var val := Ui.nowrap(value, 20, color)
	val.add_theme_font_override("font", SeaTheme.display_font())
	val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	v.add_child(val)
	return v


# --- Modal plumbing ------------------------------------------------------

func confirm_action(title: String, message: String, confirm: Callable) -> void:
	var panel := modal_panel()
	var body := Ui.vbox(14)
	panel.add_child(body)
	body.add_child(Ui.heading(title))
	body.add_child(Ui.prose(message))
	var row := Ui.hbox(12)
	row.alignment = BoxContainer.ALIGNMENT_END
	body.add_child(row)
	var cancel := Ui.button("Cancel")
	cancel.pressed.connect(close_modal)
	row.add_child(cancel)
	var accept := Ui.button("Confirm", true)
	accept.pressed.connect(func():
		close_modal()
		confirm.call())
	row.add_child(accept)
	show_modal(panel)


func retire() -> void:
	if state.net_worth() < 100000 or state.ending != null:
		return
	state.ending = Actions.determine_ending(state)
	state.ending.worth = state.net_worth()
	state.ending.day = state.day
	state.add_log("Retired as %s." % state.ending.title, "quest")
	_autosave()
	_show_ending()


func _show_ending() -> void:
	var panel := modal_panel(720)
	var body := Ui.vbox(16)
	panel.add_child(body)
	body.add_child(Ui.heading(state.ending.title, 30))
	var tales := {
		"legend": "Twelve harbours fly your colours. Even the Crown leaves a berth open in case you change your mind.",
		"baron": "You own the finest house above the harbour. The first ship you bought still has pride of place on the mantel.",
		"retired": "The ledger balances at last. On windy mornings you still catch yourself checking the tide."
	}
	var ending_key: String = str(state.ending.key)
	if not tales.has(ending_key):
		ending_key = "retired"
	var scene := Ui.art_strip("res://assets/art/endings/%s.jpg" % ending_key, 300.0)
	if scene != null:
		body.add_child(scene)
	body.add_child(Ui.prose(tales[ending_key]))
	body.add_child(Ui.display("%s · %s" % [state.captain.name, Ui.money(state.ending.worth)], 24))
	body.add_child(Ui.small("Day %d · %d battles won · %d errands completed" % [state.day, state.stats.battles_won, state.stats.quests]))
	var resume := Ui.button("Keep sailing", true)
	resume.pressed.connect(func():
		close_modal()
		state.ending = null
		go("chart")
		_autosave())
	body.add_child(resume)
	var home := Ui.button("Return to title")
	home.pressed.connect(func():
		close_modal()
		state = null
		_show_title())
	body.add_child(home)
	show_modal(panel)


func race_button() -> Button:
	var button := Ui.button("Merchant races")
	button.pressed.connect(show_races)
	return button


func race_arrival(q: Dictionary) -> int:
	var start: String = q.from if q.aboard + q.sold < q.goal else state.port
	var eta: int = state.day
	if state.port != start:
		eta += int(Actions.travel_cost_for_ship(state, start).days)
	if start != q.to:
		eta += int(Actions.travel_cost_for_ship(state, q.to, start).days)
	return eta


func race_brief() -> String:
	var active := {}
	var late := false
	for q in Exchange.races(state):
		if q.won:
			continue
		if race_arrival(q) >= q.due:
			late = true
			continue
		if state.port == q.from or state.port == q.to:
			active = q
			break
		if active.is_empty() or q.aboard > 0:
			active = q
	if active.is_empty():
		return "No delivery in reach at current speed." if late else "All races won. Awaiting new departures."
	var buy := int(active.goal - active.sold - active.aboard)
	return "%s %d %s at %s · before day %d · +%d cr" % [
		"Buy" if buy > 0 else "Sell", buy if buy > 0 else active.goal - active.sold,
		Data.good(active.good).name, Data.port(active.from if buy > 0 else active.to).name, active.due, active.prize]


func _race_port(id: String) -> void:
	close_modal()
	if state.port == id:
		go("market")
	else:
		screens.chart.selected = id
		go("chart")


func show_races() -> void:
	var panel := modal_panel(850)
	var body := Ui.vbox(10)
	panel.add_child(body)
	body.add_child(Ui.heading("Merchant races  ·  Day %d" % state.day, 28))
	body.add_child(Ui.flow("Buy at the first port and sell at the second. Partial deliveries count. The first ship to finish ends the shortage."))
	var list := Ui.vbox(7)
	var scroll := Ui.scroll(list)
	scroll.custom_minimum_size.y = 480
	body.add_child(scroll)
	var races := Exchange.races(state)
	for i in races.size():
		var q: Dictionary = races[i]
		var art_id: String = Exchange.ROUTES[i].art
		list.add_child(Ui.line())
		var rival := Ui.hbox(10)
		list.add_child(rival)
		var portrait := TextureRect.new()
		portrait.texture = SeaTheme.texture("res://assets/art/rivals/%s.jpg" % art_id)
		portrait.custom_minimum_size = Vector2(62, 62)
		portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE
		rival.add_child(portrait)
		var pennant := SeaTheme.texture("res://assets/art/rivals/%s.svg" % art_id)
		var title := Ui.display("%s  ·  %s     /     %d won, %d missed" % [q.name, q.ship, q.wins, q.losses], 21)
		title.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		rival.add_child(title)
		if q.won:
			list.add_child(Ui.small("You won %d cr. Next departure on day %d." % [q.prize, q.due]))
			continue
		var eta := race_arrival(q)
		var timing := "Too late at current speed" if eta >= q.due else "Expected arrival"
		list.add_child(Ui.flow("%s in %s.  %s · day %d" % [q.headline, Data.port(q.to).name, timing, eta],
			16, SeaTheme.CORAL_HI if eta >= q.due else SeaTheme.MUTED))
		list.add_child(Ui.label("%d × %s  ·  %d aboard  ·  %d/%d delivered  ·  sell before day %d  ·  +%d cr" % [
			q.goal, Data.good(q.good).name, q.aboard, q.sold, q.goal, q.due, q.prize], 18, SeaTheme.BRASS))
		var row := Ui.hbox(12)
		list.add_child(row)
		for id in [q.from, q.to]:
			var deal := "Buy -%d%%" % q.discount if id == q.from else "Sell +%d%%" % q.premium
			var btn := Ui.button("%s · %s (%s)" % [deal, Data.port(id).name, "market" if id == state.port else "chart"])
			btn.icon = pennant
			btn.add_theme_constant_override("icon_max_width", 28)
			btn.pressed.connect(_race_port.bind(id))
			row.add_child(btn)
	var done := Ui.button("Close")
	done.pressed.connect(close_modal)
	body.add_child(done)
	show_modal(panel)


func show_settings() -> void:
	if modal_open or state == null:
		return
	var panel := modal_panel(1040 if navigation_portrait else 760)
	var body := Ui.vbox(14)
	panel.add_child(body)
	body.add_child(Ui.heading("Settings", 48 if navigation_portrait else 38))
	body.add_child(Ui.flow("Your voyage saves automatically on this device.", 36 if navigation_portrait else 26))
	var resume := Ui.button("Resume voyage")
	Ui.decorate_menu(resume, "back", false, true)
	resume.pressed.connect(close_modal)
	body.add_child(resume)
	if not OS.has_feature("web"):
		var fullscreen := Ui.button("Fullscreen" if get_window().mode != Window.MODE_FULLSCREEN else "Windowed")
		fullscreen.pressed.connect(func():
			var window := get_window()
			window.mode = Window.MODE_WINDOWED if window.mode == Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
			fullscreen.text = "Windowed" if window.mode == Window.MODE_FULLSCREEN else "Fullscreen")
		body.add_child(fullscreen)
	var guide := Ui.button("Captain’s Guide")
	guide.pressed.connect(func():
		close_modal()
		show_guide())
	body.add_child(guide)
	var home := Ui.button("Save & return to title")
	home.pressed.connect(func():
		if not state.save(save_path):
			toast("Could not save. Your voyage is still open.", false)
			return
		close_modal()
		state = null
		navigation_expanded = false
		_show_title())
	body.add_child(home)
	if navigation_portrait:
		for child in body.get_children():
			if child is Button:
				child.add_theme_font_size_override("font_size", 40)
				child.custom_minimum_size.y = 112
	show_modal(panel)
	settings_open = true


func show_guide() -> void:
	if modal_open:
		return
	var panel := modal_panel(760)
	var body := Ui.vbox(12)
	panel.add_child(body)
	body.add_child(Ui.heading("The Captain’s Guide", 30))
	body.add_child(Ui.flow("Start with one cargo and a short passage. Build up your ship as your trade grows.", 18))
	var lessons := [
		["chart", "Pick a nearby port", "Open Chart and select a harbour. Check the travel time and the goods it specialises in or wants before setting sail."],
		["market", "Buy low, sell high", "The Buy price is what you pay; the Sell price is what the market pays you. Look for cheap goods to carry to a port that wants them."],
		["shipyard", "Keep your ship sailing", "Check hull and crew in the top bar. Repair at the Shipyard and hire officers at the Tavern. You can avoid some fights rather than risk your cargo."],
		["journal", "Follow the journal", "Your Journal tracks quest objectives and cargo. The Merchant races board shows timed deals; start with your captain’s first quest if you want a clear destination."],
	]
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	body.add_child(grid)
	for lesson in lessons:
		var card := Ui.panel()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.custom_minimum_size.x = 340
		grid.add_child(card)
		var text := Ui.vbox(6)
		card.add_child(text)
		var title := Ui.hbox(8)
		text.add_child(title)
		var icon := TextureRect.new()
		icon.texture = SeaTheme.texture("res://assets/art/menu/%s.svg" % lesson[0])
		icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
		title.add_child(icon)
		title.add_child(Ui.display(lesson[1], 20))
		text.add_child(Ui.flow(lesson[2], 18, SeaTheme.PARCHMENT_DIM))
	body.add_child(Ui.flow("Keyboard: 1–8 switch tabs · H opens this guide in play · Tab and Enter navigate controls."))
	body.add_child(Ui.flow("Your voyage autosaves on this device. Starting a new voyage replaces the old one."))
	var done := Ui.button("Close guide")
	Ui.decorate_menu(done, "back", false, true)
	done.pressed.connect(close_modal)
	body.add_child(done)
	show_modal(panel)


func show_modal(node: Control) -> void:
	focus_before_modal = get_viewport().gui_get_focus_owner()
	for layer in [tab_bar, content, title_layer]:
		layer.focus_behavior_recursive = Control.FOCUS_BEHAVIOR_DISABLED
	modal_open = true
	modal_layer.mouse_filter = Control.MOUSE_FILTER_STOP
	var shade := ColorRect.new()
	shade.color = Color(0.01, 0.05, 0.06, 0.78)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	modal_layer.add_child(shade)
	var centre := CenterContainer.new()
	centre.add_child(node)
	var viewport_scroll := Ui.scroll(centre)
	viewport_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	viewport_scroll.offset_top = 16
	viewport_scroll.offset_bottom = -16
	modal_layer.add_child(viewport_scroll)
	# Keep short dialogs centered; allow tall dialogs to extend into the scroll area.
	var fit := func(): centre.custom_minimum_size.y = viewport_scroll.size.y
	viewport_scroll.resized.connect(fit)
	fit.call()
	for btn in node.find_children("*", "Button", true, false):
		if not btn.disabled:
			btn.grab_focus()
			break


func close_modal() -> void:
	settings_open = false
	modal_open = false
	modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for c in modal_layer.get_children():
		c.hide()
		c.queue_free()
	for layer in [tab_bar, content, title_layer]:
		layer.focus_behavior_recursive = Control.FOCUS_BEHAVIOR_INHERITED
	if is_instance_valid(focus_before_modal) and focus_before_modal.is_visible_in_tree():
		focus_before_modal.grab_focus()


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
	if state != null and not state.save(save_path):
		toast("Could not save this voyage. Check available storage.", false)


## Keyboard shortcuts, the way a sailing captain would want them: number
## keys for the eight tabs, Escape for Settings, Enter to activate focus.
func _unhandled_input(event: InputEvent) -> void:
	if state == null:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.keycode
		if k == KEY_ESCAPE and (not modal_open or settings_open):
			if settings_open:
				close_modal()
			else:
				show_settings()
			get_viewport().set_input_as_handled()
			return
		if k == KEY_H and not modal_open:
			show_guide()
			get_viewport().set_input_as_handled()
			return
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
	card.lines = hazard_lines
	card.fight = state.flags.get("pending_fight", null)
	state.flags.erase("pending_fight")
	card.phase = "passage"
	_refresh_header()
	_autosave()
	_resume_voyage()


# Persist choices and the current phase, never callbacks or controls.
func _resume_voyage() -> void:
	var card: Dictionary = state.pending_voyage
	match card.get("phase", "passage"):
		"battle":
			_show_battle(state.battle, _after_battle)
		"result":
			_show_result(card.result)
		"event":
			_show_event(card.event)
		"outcome":
			_show_outcome(card.outcome)
		_:
			_show_voyage_card(card.hazard, card.get("lines", []))


func _after_battle() -> void:
	var card: Dictionary = state.pending_voyage
	if card.event != null:
		card.phase = "event"
		_autosave()
		_show_event(card.event)
	else:
		_arrive(card.to)


func _show_voyage_card(hazard: String, lines: Array) -> void:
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
	var formation := Ui.hbox(6)
	formation.alignment = BoxContainer.ALIGNMENT_CENTER
	for escort in state.fleet_ships():
		formation.add_child(Ui.illustration(escort.id, 100, 60))
	formation.add_child(Ui.illustration(state.ship.id, 190, 114))
	var vignette := preload("res://scripts/PassageArt.gd").new(hazard)
	vignette.add_child(formation)
	body.add_child(vignette)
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
		var fight = state.pending_voyage.get("fight")
		if fight != null:
			state.pending_voyage.fight = null
			start_battle(fight.kind, fight.strength, _after_battle)
		else:
			_after_battle())
	row.add_child(btn)
	show_modal(panel)


func _show_event(event_id: String) -> void:
	var ev := SeaEvents.by_id(event_id)
	if ev.is_empty():
		_arrive(state.pending_voyage.to if state.pending_voyage != null else state.port)
		return
	var panel := modal_panel(840)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 12)
	panel.add_child(body)
	body.add_child(SeaTheme.heading(ev.title, 32))
	var picture := Ui.art_strip("res://assets/art/encounters/%s.jpg" % event_id, 335.0, true)
	if picture != null:
		body.add_child(picture)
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
	state.pending_voyage.event = null
	state.pending_voyage.phase = "outcome"
	state.pending_voyage.outcome = res
	_autosave()
	_show_outcome(res)


func _show_outcome(res: Dictionary) -> void:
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
			start_battle(str(fight.kind), float(fight.strength), _after_battle)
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
	if state.pending_voyage != null:
		state.pending_voyage.phase = "battle"
		_autosave()
	_show_battle(b, on_end)


func _show_result(result: Dictionary) -> void:
	var panel := modal_panel(640)
	var body := Ui.vbox(12)
	panel.add_child(body)
	var titles := {"victory": "Victory", "surrender": "Colours struck", "drawn": "Disengaged", "defeat": "Defeat"}
	body.add_child(Ui.heading(titles[result.key]))
	if result.key == "drawn":
		var view := preload("res://scripts/SeaView.gd").new("", state.day, str(result.get("kind", "pirate")), state.ship.id)
		view.retreating = true
		body.add_child(view)
	for line in result.lines:
		body.add_child(Ui.prose(line))
	var away := Ui.button("Secure the ship", true)
	away.pressed.connect(func():
		close_modal()
		_after_battle())
	body.add_child(away)
	show_modal(panel)


func _show_battle(b: Dictionary, on_end: Callable) -> void:
	var panel := modal_panel(900)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 12)
	panel.add_child(body)

	var title := SeaTheme.heading("Beat to Quarters", 30, SeaTheme.CORAL_HI)
	body.add_child(title)
	var sub := Ui.label("A %s runs out her guns. The wind is %s." % [
		"patrol cutter" if b.kind == "crown" else "raider", str(b.wind)], 19, SeaTheme.BRASS)
	body.add_child(sub)
	var view := preload("res://scripts/SeaView.gd").new("", state.day, b.kind, state.ship.id)
	view.update_damage(b)
	body.add_child(view)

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
	log_scroll.scroll_deadzone = 12
	log_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	log_scroll.custom_minimum_size = Vector2(0, 110)
	log_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.add_child(log_scroll)
	var logbox := Ui.vbox(3)
	logbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	log_scroll.add_child(logbox)
	_push_log(logbox, "Action stations. %s is closing." % b.enemy.name)
	for line in b.log.slice(-8):
		_push_log(logbox, line)
	body.add_child(Ui.flow("Each action reloads your ship. Manoeuvre for a chance at +30% damage. Two repairs per battle."))

	body.add_child(Ui.line())
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 8)
	body.add_child(actions)
	var action_buttons := {}
	for a in [["broadside", "Fire broadside"], ["manoeuvre", "Manoeuvre"], ["board", "Board her"],
			["repair", "Repair (2)"], ["surrender", "Strike colours"]]:
		var btn := Ui.button(a[1])
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.pressed.connect(func():
			var before := Vector2i(b.player.hull, b.enemy.hull)
			var shot: bool = a[0] == "broadside" and not b.player.reload
			var res := Actions.battle_action(state, a[0])
			view.update_damage(b)
			view.impact(int(b.player.hull) - before.x, int(b.enemy.hull) - before.y, shot)
			for line in res.events:
				_push_log(logbox, str(line))
			var fire: Button = action_buttons.broadside
			fire.text = "Reload" if b.player.reload else ("Fire +30%" if b.player.advantage else "Fire broadside")
			action_buttons.repair.text = "Repair (%d)" % b.player.repairs
			action_buttons.repair.disabled = b.player.repairs == 0 or b.player.hull == b.player.max_hull
			_refresh_battle(you, foe, b)
			_refresh_header()
			if state.pending_voyage != null:
				if res.done:
					state.pending_voyage.phase = "result"
					state.pending_voyage.result = {"key": b.result, "kind": b.kind, "lines": res.events}
				_autosave()
			if res.done and state.pending_voyage != null:
				close_modal()
				_show_result(state.pending_voyage.result)
				return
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
				wrap.add_child(away)
				away.grab_focus())
		if a[0] == "broadside":
			btn.text = "Reload" if b.player.reload else ("Fire +30%" if b.player.advantage else "Fire broadside")
		if a[0] == "repair":
			btn.text = "Repair (%d)" % b.player.repairs
			btn.disabled = b.player.repairs == 0 or b.player.hull == b.player.max_hull
		action_buttons[a[0]] = btn
		actions.add_child(btn)
	show_modal(panel)


func _combatant_block(who: Dictionary, caption: String, accent: Color) -> Control:
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 4)
	box.add_child(Ui.label(caption, 22, accent, SeaTheme.display_font()))
	box.add_child(Ui.small("Guns %d" % who.guns, SeaTheme.MUTED))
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
	box.set_meta("hull_label", Ui.small("Hull %d / %d  ·  Crew %d" % [who.hull, who.max_hull, who.crew], SeaTheme.PARCHMENT_DIM))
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
	if res.get("ok", false):
		Actions.quest_tick(state)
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
