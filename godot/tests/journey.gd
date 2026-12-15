extends SceneTree
## UI regression for voyage phases. Never use the player save slot.
var slot := "res://.godot/journey-%d.json" % OS.get_process_id()
var ui
var failures := 0

func _initialize() -> void:
	call_deferred("_run")

func check(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		printerr("FAIL ", message)

func _open() -> void:
	ui = load("res://scenes/Main.tscn").instantiate()
	ui.save_path = slot
	root.add_child(ui)
	await process_frame
	await process_frame

func _reload() -> void:
	ui.queue_free()
	await process_frame
	await _open()
	ui.continue_game()
	await process_frame

func press(label: String) -> void:
	for b in ui.find_children("*", "Button", true, false):
		if b.is_visible_in_tree() and not b.disabled and b.text.begins_with(label):
			b.pressed.emit()
			return
	check(false, "Missing button " + label)

func check_modal_size() -> void:
	var scroller: ScrollContainer = ui.modal_layer.get_child(-1)
	var rect := scroller.get_global_rect()
	check(rect.size.x <= 1280 and rect.size.y <= 800, "modal viewport fits the game at 1280 by 800 " + str(rect))

func has_art(parent: Node, path: String) -> bool:
	var tex := SeaTheme.texture(path)
	if tex == null:
		return false
	for image in parent.find_children("*", "TextureRect", true, false):
		if image.is_visible_in_tree() and image.texture == tex:
			return true
	return false

func _run() -> void:
	root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	var finished = await _journey()
	GameState.clear_save(slot)
	if is_instance_valid(ui):
		ui.queue_free()
	await process_frame
	check(finished == true, "journey did not finish")
	print("Journey failures: ", failures)
	quit(1 if failures else 0)

func _journey() -> bool:
	await _open()
	check(root.gui_get_focus_owner() != null, "captain selection focus")
	press("How to play")
	await process_frame
	check(ui.modal_open, "guide opens before starting a voyage")
	check_modal_size()
	press("Close guide")
	for id in ["continue", "new", "back", "credits", "emblem", "plate-normal", "plate-hover", "plate-pressed", "plate-primary", "plate-primary-hover"]:
		check(SeaTheme.texture("res://assets/art/menu/%s.svg" % id) != null, "menu artwork loads " + id)
	for item in Data.SHIPS + Data.CONSORTS + Data.RELICS + Data.UPGRADES + Data.GOODS + Data.PORTS + [{"id":"verge"}, {"id":"raider"}, {"id":"patrol"}]:
		var tex := SeaTheme.texture("res://assets/art/illustrations/%s.svg" % item.id)
		check(tex != null and tex.get_width() > 0, "illustration loads " + str(item.id))
	for event in SeaEvents.EVENTS:
		var path := "res://assets/art/encounters/%s.jpg" % event.id
		check(SeaTheme.texture(path) != null, "encounter art loads " + str(event.id))
	for route in Exchange.ROUTES:
		for extension in ["jpg", "svg"]:
			check(SeaTheme.texture("res://assets/art/rivals/%s.%s" % [route.art, extension]) != null,
				"race artwork loads for " + route.name + " (" + extension + ")")
	for role in Data.CREW_ROLES:
		check(SeaTheme.texture("res://assets/art/officers/%s.jpg" % role.id) != null,
			"officer portrait loads for " + role.name)
	for ship in Data.SHIPS + [{"id": "raider"}, {"id": "patrol"}]:
		check(SeaTheme.texture("res://assets/art/illustrations/%s-torn.svg" % ship.id) != null,
			"torn sails load for " + ship.id)
	for fid in ["crown", "guild", "free"]:
		check(SeaTheme.texture("res://assets/art/illustrations/seal-%s.svg" % fid) != null, "faction seal loads " + fid)
	var title_art: WeakRef = weakref(SeaTheme.texture(SeaTheme.ART_TITLE))
	ui.start_game("mara")
	await process_frame
	check(title_art.get_ref() == null, "starting a voyage releases the title painting")
	check(ui.tab_bar.get_child(5).position.y > ui.tab_bar.get_child(0).position.y, "navigation has room for two rows")
	for button in ui.tab_bar.get_children():
		check(button.get_theme_font_size("font_size") >= 30, "readable navigation label " + button.text)
		check(button.icon != null and button.get_theme_stylebox("normal") is StyleBoxTexture,
			"illustrated navigation button " + button.text)
		check(button.position.x + button.size.x <= 1244, "navigation button fits " + button.text)
	press("Help")
	await process_frame
	check(ui.modal_open, "guide opens in a voyage")
	check_modal_size()
	press("Close guide")
	for tab in ui.screens:
		ui.go(tab)
		await process_frame
		check(root.gui_get_focus_owner() != null, "focus " + tab)
		for scroll in ui.screens[tab].find_children("*", "ScrollContainer", true, false):
			if scroll.is_visible_in_tree() and scroll.get_child_count() > 0:
				var pane := scroll.get_child(0) as Control
				if pane != null:
					check(pane.size.x <= scroll.size.x + 1, "readable content fits horizontally in " + tab)
		if tab == "chart":
			var map = ui.screens.chart.map_canvas
			var plate: Rect2 = map._plate_rect()
			check(absf(plate.size.aspect() - 1000.0 / 620.0) < 0.001, "chart keeps the original atlas proportions")
			var port := Data.port("gullhaven")
			var point := plate.position + Vector2(port.x, port.y) * plate.size
			check(map._rect_of(port).get_center().is_equal_approx(point), "map markers follow the fitted atlas")
		if tab == "market":
			var labels: Dictionary = {}
			for label in ui.screens.market.find_children("*", "Label", true, false):
				if label.is_visible_in_tree():
					labels[label.text] = label.get_theme_font_size("font_size")
			check(labels.get("Supply", 0) >= 23 and labels.get("Salt", 0) >= 26, "market headings and goods use large text")
			check(has_art(ui.screens.market, "res://assets/art/market-waterfront.jpg"), "waterfront banner appears in market")
		if tab == "journal":
			var readable := false
			for label in ui.screens.journal.find_children("*", "Label", true, false):
				if label.text == ui.state.quests[0].stages[0].text:
					readable = label.size.x > 250
			check(readable, "journal objective visible with room to wrap")
	ui.go("market")
	await process_frame
	var market = ui.screens.market
	market.trade_scroll.scroll_vertical = 130
	var before_scroll: int = market.trade_scroll.scroll_vertical
	market._show_quantity("salt")
	await process_frame
	press("+")
	press("Buy 2")
	await process_frame
	await process_frame
	check(int(ui.state.cargo.get("salt", 0)) == 2, "quantity picker buys an exact amount")
	check(before_scroll > 0 and market.trade_scroll.scroll_vertical == before_scroll, "market retains scroll after trade")
	market._show_quantity("salt")
	await process_frame
	press("Sell 1")
	await process_frame
	check(int(ui.state.cargo.get("salt", 0)) == 1, "quantity picker sells part of the hold")
	market._show_quantity("salt")
	await process_frame
	press("Sell 1")
	await process_frame
	ui._show_event("saint")
	await process_frame
	check_modal_size()
	var priest := SeaTheme.texture("res://assets/art/encounters/saint.jpg")
	var full_art := false
	for image in ui.modal_layer.find_children("*", "TextureRect", true, false):
		if image.texture == priest and image.stretch_mode == TextureRect.STRETCH_KEEP_ASPECT_CENTERED:
			full_art = true
	check(full_art, "the priest illustration is shown without cropping")
	ui.close_modal()
	var tall := ui.modal_panel(700) as PanelContainer
	var rows := Ui.vbox()
	tall.add_child(rows)
	var filler := Control.new()
	filler.custom_minimum_size.y = 1050
	rows.add_child(filler)
	var bottom := Ui.button("Bottom action")
	rows.add_child(bottom)
	ui.show_modal(tall)
	await process_frame
	check_modal_size()
	var scroll := ui.modal_layer.get_child(-1) as ScrollContainer
	scroll.scroll_vertical = 10000
	await process_frame
	check(scroll.scroll_vertical > 0 and scroll.get_global_rect().encloses(bottom.get_global_rect()),
		"tall modal scrolls to the bottom action")
	ui.close_modal()
	ui.go("port")
	await process_frame
	press("Merchant races")
	await process_frame
	check(ui.modal_open, "merchant board opens")
	check_modal_size()
	press("Buy -15% · Gullhaven")
	await process_frame
	check(ui.tab == "market", "local race opens market")
	press("×8")
	await process_frame
	check(ui.state.flags.exchange[0].aboard == 8, "market buys required quantity")
	press("Merchant races")
	await process_frame
	press("Sell +35% · Port Crescent")
	await process_frame
	check(ui.tab == "chart" and ui.screens.chart.selected == "crescent", "race plots destination")
	ui.state.day = 2
	ui.go("palace")
	await process_frame
	press("Accept")
	check(ui.state.quests.size() == 2, "court contract accepted")
	check(not Actions.accept_offer(ui.state, "royal_2").ok, "no duplicate")
	ui.go("chart")
	var card := Actions.begin_voyage(ui.state, "crescent")
	card.hazard = "nothing"
	card.event = "pirate_sail"
	card.phase = "passage"
	ui._autosave()
	await _reload()
	press("Carry on")
	await process_frame
	check_modal_size()
	press("Beat to quarters")
	await _reload()
	press("Beat to quarters")
	await process_frame
	check_modal_size()
	press("Fire broadside")
	await process_frame
	await _reload()
	check(ui.state.battle != null and ui.state.battle.round == 2, "restore combat")
	press("Reload")
	await process_frame
	press("Strike colours")
	var balance = ui.state.money
	await _reload()
	press("Secure the ship")
	await process_frame
	check(ui.state.port == "crescent" and ui.state.pending_voyage == null, "arrive exactly once")
	check(ui.state.money == balance and ui.state.quests[0].stage == 1, "resume without extra charges")
	ui.state.money = 20000
	Actions.quest_tick(ui.state)
	ui.go("palace")
	await process_frame
	press("Free Iora")
	press("Confirm")
	check(ui.state.money == 7500 and ui.state.quests[0].done == 1, "free Iora")
	ui.state.bank = 250000
	ui.go("career")
	await process_frame
	press("Retire a Legend")
	press("Confirm")
	await _reload()
	check(ui.state.ending.key == "baron", "banked fortune counts for retirement")
	check_modal_size()
	check(has_art(ui.modal_layer, "res://assets/art/endings/baron.jpg"), "baron scene appears after reload")
	for ending_key in ["retired", "legend"]:
		ui.close_modal()
		ui.state.ending.key = ending_key
		ui._show_ending()
		await process_frame
		check_modal_size()
		check(has_art(ui.modal_layer, "res://assets/art/endings/%s.jpg" % ending_key), "closing scene appears for " + ending_key)
	press("Keep sailing")
	check(ui.state.ending == null and ui.tab == "chart", "resume retirement")
	press("Settings")
	await process_frame
	check(ui.modal_open and ui.settings_open, "settings opens during a voyage")
	check_modal_size()
	press("Save & return to title")
	await process_frame
	check(ui.state == null and GameState.has_save(slot), "settings saves before returning to title")
	check(ui.screens.is_empty() and ui.content.get_child_count() == 0, "title releases voyage screens")
	check(has_art(ui.title_layer, SeaTheme.ART_TITLE), "title painting reloads after a voyage")
	press("Continue your voyage")
	await process_frame
	check(ui.state != null and ui.state.port == "crescent", "continue restores the saved voyage after settings")
	return true
