extends Control

## The journal: the full log, quests in progress, and everything you own.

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

	col.add_child(Ui.heading("The Journal", 34))
	col.add_child(Ui.small("What you have done, what you owe, and what the sea still has in store.", SeaTheme.BRASS))

	# --- Quests
	if not st.quests.is_empty():
		col.add_child(Ui.display("Quests", 26))
		for q in st.quests:
			var done := int(q.get("done", 0)) == 1
			var card := Ui.panel(SeaTheme.GOOD if done else SeaTheme.BRASS)
			var body := Ui.vbox(4)
			card.add_child(body)
			var head := Ui.hbox(8)
			var seal := Ui.contract_seal(str(q.get("kind", "")))
			if seal != null:
				head.add_child(seal)
			var title := Ui.flow(str(q.title), 24, SeaTheme.GOOD if done else SeaTheme.BRASS_HI)
			title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			head.add_child(title)
			head.add_child(Ui.pill("Complete" if done else "Stage %d / %d" % [mini(int(q.stage) + 1, q.stages.size()), q.stages.size()],
				SeaTheme.GOOD if done else SeaTheme.BRASS_HI))
			body.add_child(head)
			body.add_child(Ui.small("From %s" % str(q.get("giver", "—")), SeaTheme.MUTED))
			body.add_child(Ui.prose(str(q.get("desc", ""))))
			for i in q.stages.size():
				var stage: Dictionary = q.stages[i]
				var colr := SeaTheme.MUTED
				var mark := "·"
				if i < int(q.stage):
					colr = SeaTheme.GOOD
					mark = "✓"
				elif i == int(q.stage):
					colr = SeaTheme.BRASS_HI
					mark = "•"
				var line := Ui.hbox(8)
				line.add_child(Ui.label(mark, 17, colr))
				var objective := Ui.flow(str(stage.text), 18, colr)
				objective.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				line.add_child(objective)
				body.add_child(line)
			col.add_child(card)

	# --- Manifest
	col.add_child(Ui.line())
	var mhead := Ui.hbox(10)
	mhead.add_child(Ui.display("Manifest", 26))
	mhead.add_child(Ui.spacer())
	mhead.add_child(Ui.small("%d / %d crates" % [st.cargo_used(), st.capacity_of()], SeaTheme.BRASS_HI))
	col.add_child(mhead)
	if st.cargo.is_empty():
		col.add_child(Ui.prose("The hold is empty, which is either a fresh start or a wasted voyage."))
	else:
		for gid in st.cargo:
			var g := Data.good(gid)
			var row := Ui.hbox(10)
			row.add_child(Ui.illustration(gid, 34, 34))
			var l := Ui.label("%s  ×%d" % [g.name, int(st.cargo[gid])], 19, SeaTheme.PARCHMENT)
			l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			row.add_child(l)
			row.add_child(Ui.small("sells here for %s" % Ui.money(Economy.sell_price(st, st.port, gid)), SeaTheme.GOOD))
			col.add_child(row)

	if not st.relics.is_empty() or not st.ship.upgrades.is_empty():
		col.add_child(Ui.line())
		col.add_child(Ui.display("Relics & Fittings Aboard", 26))
		for item in Data.RELICS + Data.UPGRADES:
			if not (st.relics.has(item.id) or st.ship.upgrades.has(item.id)):
				continue
			var row := Ui.hbox(10)
			row.add_child(Ui.illustration(item.id, 40, 40))
			row.add_child(Ui.label(item.name, 19, SeaTheme.PARCHMENT))
			col.add_child(row)

	# --- Fleet
	var fleet: Array = st.fleet_ships()
	if not fleet.is_empty():
		col.add_child(Ui.line())
		col.add_child(Ui.display("Convoy", 26))
		for f in fleet:
			var d := Data.consort(f.id)
			var row := Ui.hbox(10)
			row.add_child(Ui.label("%s  ·  %s" % [f.name, d.name], 19, SeaTheme.PARCHMENT))
			row.add_child(Ui.spacer())
			row.add_child(Ui.small("hull %d / %d  ·  +%d hold  ·  %d guns" % [
				int(f.hull), int(f.max_hull), int(d.hold), int(d.guns)], SeaTheme.MUTED))
			col.add_child(row)

	# --- Log
	col.add_child(Ui.line())
	col.add_child(Ui.display("The Log", 26))
	var logbox := Ui.vbox(4)
	col.add_child(logbox)
	for entry in st.log:
		var row := Ui.hbox(10)
		var d := Ui.small("D%d" % int(entry.day), SeaTheme.BRASS)
		d.custom_minimum_size = Vector2(40, 0)
		row.add_child(d)
		var l := Ui.flow(str(entry.text), 17, SeaTheme.PARCHMENT_DIM)
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(l)
		logbox.add_child(row)
