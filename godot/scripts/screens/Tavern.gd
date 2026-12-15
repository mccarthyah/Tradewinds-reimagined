extends Control

## The tavern: buy a rumour, sign on an officer, and (when the mood takes the
## house) buy a relic off a man who will not give his name twice.

var game

func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		c.queue_free()
	var st: GameState = game.state

	var scroll := Ui.scroll(Ui.vbox(14))
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	var col: VBoxContainer = scroll.get_child(0)

	col.add_child(Ui.heading("The Tavern", 34))
	col.add_child(Ui.small("A quiet booth, a loud tab, and men who ask only what you can carry.", SeaTheme.BRASS))
	var banner := SeaTheme.office_banner("tavern")
	if banner != null:
		col.add_child(banner)

	# --- Rumours
	var rcard := Ui.panel()
	col.add_child(rcard)
	var rc := Ui.vbox(8)
	rcard.add_child(rc)
	rc.add_child(Ui.display("Gossip & Rumours", 25))
	rc.add_child(Ui.prose("Buy a whisper for 120 crowns. Prices shift at a port you are not standing in, for a week or two."))
	var rrow := HFlowContainer.new()
	rrow.add_theme_constant_override("h_separation", 8)
	rrow.add_theme_constant_override("v_separation", 6)
	var buy := Ui.button("Buy a rumour (%s)" % Ui.money(120), true)
	buy.disabled = st.money < 120
	buy.pressed.connect(func(): game.do_action(Actions.buy_rumour(st, st.port)))
	rrow.add_child(buy)
	var bidx := 0
	for r in st.rumours:
		bidx += 1
		if bidx > 6:
			break
		var delta := float(r.delta)
		rrow.add_child(Ui.pill("%s %s at %s" % [Data.good(r.good).name,
			("+" if delta > 0 else "") + str(int(round(delta * 100))) + "%", Data.port(r.port).name],
			SeaTheme.CORAL_HI if delta > 0 else SeaTheme.GOOD))
	rc.add_child(rrow)
	if st.rumours.is_empty():
		rc.add_child(Ui.small("Nobody has told you anything worth the price of a drink. Yet.", SeaTheme.MUTED))

	# --- Officers
	col.add_child(Ui.line())
	col.add_child(Ui.display("Sign on an Officer", 26))
	for role in Data.CREW_ROLES:
		var hired: bool = st.officers.has(role.id)
		var card := Ui.panel(SeaTheme.GOOD if hired else SeaTheme.BRASS)
		var row := Ui.hbox(12)
		card.add_child(row)
		var art := SeaTheme.texture("res://assets/art/officers/%s.jpg" % role.id)
		if art != null:
			var portrait := TextureRect.new()
			portrait.texture = art
			portrait.custom_minimum_size = Vector2(72, 72)
			portrait.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE
			row.add_child(portrait)
		var txt := Ui.vbox(-2)
		txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		txt.add_child(Ui.label(role.name, 19, SeaTheme.GOOD if hired else SeaTheme.PARCHMENT))
		txt.add_child(Ui.flow(role.desc, 16, SeaTheme.MUTED))
		row.add_child(txt)
		if hired:
			row.add_child(Ui.pill("Aboard", SeaTheme.GOOD))
		else:
			var b := Ui.button(Ui.money(int(role.price)))
			b.disabled = st.money < int(role.price)
			b.pressed.connect(func(): game.do_action(Actions.hire_officer(st, role.id)))
			row.add_child(b)
		col.add_child(card)

	# --- Relic offer
	var offer := Actions.relic_offer(st, st.port)
	if not offer.is_empty():
		col.add_child(Ui.line())
		var card := Ui.panel(Color("#c9a2d8"))
		var body := Ui.vbox(8)
		card.add_child(body)
		body.add_child(Ui.display("A Man With a Box", 25))
		var title := Ui.hbox(10)
		title.add_child(Ui.illustration(offer.id, 48, 48))
		title.add_child(Ui.label(offer.name, 21, Color("#d8b6e6")))
		body.add_child(title)
		body.add_child(Ui.prose(offer.desc))
		var row := Ui.hbox(8)
		var b := Ui.button("Buy for %s" % Ui.money(int(offer.price)), true)
		b.disabled = st.money < int(offer.price)
		var rid := str(offer.id)
		b.pressed.connect(func(): game.do_action(Actions.buy_relic(st, rid)))
		row.add_child(b)
		row.add_child(Ui.small("Effects apply the moment it is aboard.", SeaTheme.MUTED))
		body.add_child(row)
		col.add_child(card)

	if not st.relics.is_empty():
		col.add_child(Ui.line())
		col.add_child(Ui.display("Relics Aboard", 24))
		for rid in st.relics:
			var r := Data.relic(rid)
			var row := Ui.hbox(10)
			row.add_child(Ui.illustration(rid, 40, 40))
			row.add_child(Ui.pill(r.name, Color("#c9a2d8")))
			var l := Ui.flow(r.desc, 16, SeaTheme.MUTED)
			l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			row.add_child(l)
			col.add_child(row)
