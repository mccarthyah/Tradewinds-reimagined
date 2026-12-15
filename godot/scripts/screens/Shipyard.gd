extends Control

## The shipyard: buy a bigger hull, fit upgrades, patch the planking, hire
## hands, and commission (or dismiss) convoy consorts.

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

	col.add_child(Ui.heading("The Shipyard", 34))
	col.add_child(Ui.small("Clerks will sell you a ship. Shipwrights will sell you a better one.", SeaTheme.BRASS))
	var banner := SeaTheme.office_banner("shipyard")
	if banner != null:
		col.add_child(banner)

	# --- Repair and crew
	var top := Ui.hbox(14)
	col.add_child(top)
	var repairs := Ui.panel()
	repairs.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var flagship := Ui.vbox(2)
	flagship.add_child(Ui.illustration(st.ship.id, 236, 142))
	var vessel_name := Ui.display(st.ship_def().name, 19, SeaTheme.BRASS_HI)
	vessel_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	flagship.add_child(vessel_name)
	top.add_child(flagship)
	top.add_child(repairs)
	var rc := Ui.vbox(8)
	repairs.add_child(rc)
	rc.add_child(Ui.display("Refit", 24))
	var missing := int(st.ship.max_hull) - int(st.ship.hull)
	rc.add_child(Ui.small("Hull %d / %d  ·  %d points missing at 4 crowns each" % [
		int(st.ship.hull), int(st.ship.max_hull), missing], SeaTheme.MUTED))
	var rrow := Ui.hbox(8)
	var full := Ui.button("Repair all (%s)" % Ui.money(missing * 4), true)
	full.disabled = missing <= 0 or st.money < missing * 4
	full.pressed.connect(func(): game.do_action(Actions.repair_ship(st, "full")))
	rrow.add_child(full)
	var half_points := int(ceil(missing / 2.0))
	var half := Ui.button("Patch half (%s)" % Ui.money(half_points * 4))
	half.disabled = missing <= 0 or st.money < half_points * 4
	half.pressed.connect(func(): game.do_action(Actions.repair_ship(st, "half")))
	rrow.add_child(half)
	rc.add_child(rrow)

	var crew_room := int(st.ship.max_crew) - int(st.ship.crew)
	rc.add_child(Ui.line())
	rc.add_child(Ui.small("Crew %d / %d  ·  hands sign on at 18 crowns" % [int(st.ship.crew), int(st.ship.max_crew)], SeaTheme.MUTED))
	var crow := Ui.hbox(8)
	for n in [5, 20]:
		var b := Ui.button("Hire %d (%s)" % [n, Ui.money(n * 18)])
		b.disabled = crew_room <= 0 or st.money < mini(n, crew_room) * 18
		b.pressed.connect(func(): game.do_action(Actions.hire_crew(st, n)))
		crow.add_child(b)
	rc.add_child(crow)

	# --- Upgrades
	col.add_child(Ui.line())
	col.add_child(Ui.display("Refits & Fittings", 26))
	var ugrid := Ui.vbox(6)
	col.add_child(ugrid)
	for u in Data.UPGRADES:
		var fitted: bool = st.ship.upgrades.has(u.id)
		var card := Ui.panel(SeaTheme.GOOD if fitted else SeaTheme.BRASS)
		var row := Ui.hbox(12)
		card.add_child(row)
		row.add_child(Ui.illustration(u.id, 48, 48))
		var txt := Ui.vbox(-2)
		txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		txt.add_child(Ui.label(u.name, 19, SeaTheme.GOOD if fitted else SeaTheme.PARCHMENT))
		txt.add_child(Ui.flow(u.desc, 16, SeaTheme.MUTED))
		row.add_child(txt)
		if fitted:
			row.add_child(Ui.pill("Fitted", SeaTheme.GOOD))
		else:
			var b := Ui.button(Ui.money(int(u.price)))
			b.disabled = st.money < int(u.price)
			b.pressed.connect(func(): game.do_action(Actions.buy_upgrade(st, u.id)))
			row.add_child(b)
		ugrid.add_child(card)

	# --- Hulls for sale
	col.add_child(Ui.line())
	col.add_child(Ui.display("Hulls for Sale", 26))
	var current := str(st.ship.id)
	for s in Data.SHIPS:
		if s.id == current:
			continue
		var card := Ui.panel()
		var row := Ui.hbox(12)
		card.add_child(row)
		var txt := Ui.vbox(-2)
		txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(Ui.illustration(s.id, 158, 94))
		txt.add_child(Ui.label("%s  ·  %s" % [s.name, s.klass], 20, SeaTheme.PARCHMENT))
		txt.add_child(Ui.flow("Hull %d  ·  Guns %d  ·  Crew %d  ·  Hold %d  ·  %s kn  ·  upkeep %s/day" % [
			s.hull, s.guns, s.crew, s.hold, str(s.speed), Ui.money(int(s.upkeep))], 16, SeaTheme.MUTED))
		txt.add_child(Ui.flow(s.blurb, 16, SeaTheme.MUTED.darkened(0.15)))
		row.add_child(txt)
		var b := Ui.button(Ui.money(int(s.price)), true)
		b.disabled = st.money < int(s.price)
		b.pressed.connect(func(): game.do_action(Actions.buy_ship(st, s.id)))
		row.add_child(b)
		col.add_child(card)

	# --- Consorts
	col.add_child(Ui.line())
	var chead := Ui.hbox(10)
	chead.add_child(Ui.display("Consorts in Company", 26))
	chead.add_child(Ui.spacer())
	chead.add_child(Ui.small("%d of %d berths" % [st.fleet_ships().size(), Data.MAX_CONSORTS], SeaTheme.BRASS_HI))
	col.add_child(chead)
	col.add_child(Ui.flow("Consorts add hold and guns, and take fire meant for you. A consort beaten to a wreck is lost for good.", 22, SeaTheme.MUTED))

	var fleet: Array = st.fleet_ships()
	if fleet.is_empty():
		col.add_child(Ui.prose("No consorts yet. Even a Picket Cutter turns a knife-fight into an argument."))
	for i in fleet.size():
		var f: Dictionary = fleet[i]
		var d := Data.consort(f.id)
		var card := Ui.panel(SeaTheme.BRASS_HI)
		var row := Ui.hbox(12)
		card.add_child(row)
		var txt := Ui.vbox(-2)
		txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(Ui.illustration(f.id, 100, 60))
		txt.add_child(Ui.label("%s  ·  %s" % [f.name, d.name], 19, SeaTheme.PARCHMENT))
		txt.add_child(Ui.small("Hull %d / %d  ·  +%d hold  ·  %d guns  ·  upkeep %s/day" % [
			int(f.hull), int(f.max_hull), int(d.hold), int(d.guns), Ui.money(int(d.upkeep))], SeaTheme.MUTED))
		row.add_child(txt)
		var rep := Ui.button("Refit (%s)" % Ui.money((int(f.max_hull) - int(f.hull)) * 3))
		var idx := i
		rep.disabled = int(f.hull) >= int(f.max_hull)
		rep.pressed.connect(func(): game.do_action(Actions.repair_consort(st, idx)))
		row.add_child(rep)
		var sell := Ui.button("Sell on")
		sell.pressed.connect(func(): game.do_action(Actions.dismiss_consort(st, idx)))
		row.add_child(sell)
		col.add_child(card)

	if st.fleet_ships().size() < Data.MAX_CONSORTS:
		for d in Data.CONSORTS:
			var card := Ui.panel()
			var row := Ui.hbox(12)
			card.add_child(row)
			var txt := Ui.vbox(-2)
			txt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			row.add_child(Ui.illustration(d.id, 112, 68))
			txt.add_child(Ui.label("%s  ·  %s" % [d.name, d.klass], 19, SeaTheme.PARCHMENT))
			txt.add_child(Ui.flow("+%d hold  ·  %d guns  ·  hull %d  ·  upkeep %s/day  ·  %s" % [
				int(d.hold), int(d.guns), int(d.hull), Ui.money(int(d.upkeep)), d.blurb], 16, SeaTheme.MUTED))
			row.add_child(txt)
			var b := Ui.button(Ui.money(int(d.price)))
			b.disabled = st.money < int(d.price)
			b.pressed.connect(func(): game.do_action(Actions.commission_consort(st, d.id)))
			row.add_child(b)
			col.add_child(card)
