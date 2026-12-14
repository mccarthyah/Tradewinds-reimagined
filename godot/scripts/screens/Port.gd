extends Control

## The harbour: where you are, what your ship is doing, and the six offices
## you can walk into.

var game

func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		c.queue_free()
	var st: GameState = game.state
	var p := Data.port(st.port)

	var scroll := Ui.scroll(Ui.vbox(14))
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	var col: VBoxContainer = scroll.get_child(0)

	# --- Hero, painted with the faction's harbour scene the way the web build
	# fills .port-hero. Only the name, epithet and faction chip sit on the
	# painting; the blurb follows underneath, as it does on the web, so a long
	# description can never be clipped by a picture.
	# A fixed height: the panel has no content of its own to derive a minimum
	# from (the painting is a child rect), so without one it collapses to zero.
	var hero := SeaTheme.backdrop(SeaTheme.faction_hero(str(p.faction)), 190.0)
	hero.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hero.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	col.add_child(hero)
	var hmargin := MarginContainer.new()
	for side in ["left", "right", "top", "bottom"]:
		hmargin.add_theme_constant_override("margin_" + side, 22)
	hero.add_child(hmargin)
	var hbody := Ui.vbox(4)
	hbody.size_flags_vertical = Control.SIZE_SHRINK_END
	hmargin.add_child(hbody)
	hbody.add_child(Ui.heading(p.name, 40))
	hbody.add_child(Ui.label(p.epithet, 22, SeaTheme.BRASS))
	var faction: Dictionary = Data.FACTIONS.get(p.faction, Data.FACTIONS.none)
	var chip_wrap := Ui.hbox(0)
	chip_wrap.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	chip_wrap.add_child(Ui.pill(faction.name, Color(faction.color)))
	hbody.add_child(chip_wrap)

	var blurb := Ui.prose(p.blurb)
	col.add_child(blurb)
	col.add_child(Ui.small("%s  ·  Specialty: %s  ·  Demand: %s" % [
		p.sea, Data.good(p.specialty).name, ", ".join(p.demand.map(func(g): return Data.good(g).name))], SeaTheme.MUTED))

	# --- Ship status
	var two := Ui.hbox(14)
	col.add_child(two)
	var ship_card := Ui.panel()
	ship_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	two.add_child(ship_card)
	var sc := Ui.vbox(8)
	ship_card.add_child(sc)
	var def := st.ship_def()
	sc.add_child(Ui.display("%s  ·  %s" % [st.ship.name, def.name], 24))
	sc.add_child(_bar_row("Hull", int(st.ship.hull), int(st.ship.max_hull), SeaTheme.GOOD))
	sc.add_child(_bar_row("Crew", int(st.ship.crew), int(st.ship.max_crew), SeaTheme.SAGE))
	sc.add_child(_bar_row("Hold", st.cargo_used(), st.capacity_of(), SeaTheme.BRASS_HI))
	sc.add_child(_bar_row("Stamina", st.stamina, st.max_stamina, SeaTheme.CORAL_HI))
	sc.add_child(_bar_row("Morale", st.morale, 100, SeaTheme.GOLD))
	sc.add_child(Ui.small("Upkeep %s a day  ·  Guns %d  ·  %s knots  ·  %s" % [
		Ui.money(st.upkeep_per_day()), int(def.guns) + (3 if st.ship.upgrades.has("longnines") else 0),
		str(def.speed), st.rank_name()], SeaTheme.MUTED))

	var office_card := Ui.panel()
	office_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	two.add_child(office_card)
	var oc := Ui.vbox(8)
	office_card.add_child(oc)
	oc.add_child(Ui.display("Ashore", 24))
	var offices := [
		["market", "The Public Market", "Buy low, sell high, and never ask why."],
		["shipyard", "The Shipyard", "Hulls, guns, sheathing and the occasional refit."],
		["tavern", "The Tavern", "Rumours, officers, and relics of dubious provenance."],
		["palace", "The Governor's Office", "Letters of passage and pardons, for a consideration."],
		["bank", "The Counting House", "Deposits, withdrawals, and the Guild loan."],
	]
	for o in offices:
		var row := Ui.hbox(8)
		var txt := Ui.vbox(-4)
		txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		txt.add_child(Ui.label(o[1], 19, SeaTheme.PARCHMENT))
		txt.add_child(Ui.small(o[2], SeaTheme.MUTED))
		row.add_child(txt)
		var b := Ui.button("Enter")
		b.pressed.connect(func(): game.go(o[0]))
		row.add_child(b)
		oc.add_child(row)

	# --- Log
	var log_card := Ui.panel()
	col.add_child(log_card)
	var lc := Ui.vbox(6)
	log_card.add_child(lc)
	var head := Ui.hbox(8)
	head.add_child(Ui.display("The Log", 24))
	head.add_child(Ui.spacer())
	var rest := Ui.button("Rest ashore")
	rest.disabled = st.stamina >= st.max_stamina
	rest.pressed.connect(func(): game.do_action(Actions.rest_at_port(st)))
	head.add_child(rest)
	lc.add_child(head)
	var shown := 0
	for entry in st.log:
		if shown >= 12:
			break
		shown += 1
		var row := Ui.hbox(10)
		row.add_child(Ui.small("D%d" % int(entry.day), SeaTheme.BRASS))
		var l := Ui.flow(str(entry.text), 17, _kind_color(str(entry.get("kind", "info"))))
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(l)
		lc.add_child(row)


func _bar_row(caption: String, value: int, max_value: int, color: Color) -> Control:
	var row := Ui.hbox(10)
	var l := Ui.small(caption.to_upper(), SeaTheme.MUTED)
	l.custom_minimum_size = Vector2(78, 0)
	row.add_child(l)
	var bar := ProgressBar.new()
	bar.max_value = maxf(1.0, float(max_value))
	bar.value = float(value)
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(0, 14)
	bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var fill := StyleBoxFlat.new()
	fill.bg_color = color
	fill.set_corner_radius_all(4)
	bar.add_theme_stylebox_override("fill", fill)
	row.add_child(bar)
	var v := Ui.label("%d / %d" % [value, max_value], 16, SeaTheme.PARCHMENT_DIM)
	v.custom_minimum_size = Vector2(86, 0)
	v.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	row.add_child(v)
	return row


func _kind_color(kind: String) -> Color:
	match kind:
		"bad": return SeaTheme.BAD
		"trade": return SeaTheme.GOLD
		"travel": return SeaTheme.PARCHMENT
		"quest": return SeaTheme.BRASS_HI
		"crew": return SeaTheme.SAGE
		"relic": return Color("#c9a2d8")
		"politics": return Color("#8faecb")
		"gossip": return SeaTheme.CORAL_HI
		"rest": return SeaTheme.GOOD
	return SeaTheme.PARCHMENT_DIM
