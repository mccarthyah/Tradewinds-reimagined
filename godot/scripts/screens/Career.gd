extends Control

## The captain's own ledger: stats, standing, deeds, and what the Verge thinks
## you are worth.

var game

func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		c.queue_free()
	var st: GameState = game.state
	var cap := st.captain
	var stats := st.captain_stats()

	var scroll := Ui.scroll(Ui.vbox(14))
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	var col: VBoxContainer = scroll.get_child(0)

	# --- Hero: who you are, with the portrait down the left of the text.
	var hero := Ui.panel()
	col.add_child(hero)
	var split := Ui.hbox(0)
	hero.add_child(split)
	var portrait_path := SeaTheme.ART_PORTRAITS % str(st.captain_id)
	if SeaTheme.texture(portrait_path) != null:
		split.add_child(SeaTheme.cover_side(portrait_path, 150.0))
	var hc := Ui.vbox(6)
	hc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	split.add_child(hc)
	hc.add_child(Ui.heading(str(cap.name), 40))
	hc.add_child(Ui.label(str(cap.title), 21, SeaTheme.BRASS))
	hc.add_child(Ui.prose(str(cap.blurb)))
	hc.add_child(Ui.small("“%s”" % str(cap.get("trait", "")), SeaTheme.MUTED))

	# --- Stats
	var two := Ui.hbox(14)
	col.add_child(two)
	var stats_card := Ui.panel()
	stats_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	two.add_child(stats_card)
	var sc := Ui.vbox(10)
	stats_card.add_child(sc)
	sc.add_child(Ui.display("The Captain", 25))
	for key in ["seamanship", "charisma", "nerve", "guile"]:
		var v := int(stats.get(key, 0))
		var row := Ui.hbox(10)
		var l := Ui.small(key.capitalize().to_upper(), SeaTheme.MUTED)
		l.custom_minimum_size = Vector2(110, 0)
		row.add_child(l)
		var bar := ProgressBar.new()
		bar.max_value = 100
		bar.value = v
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(0, 14)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		var fill := StyleBoxFlat.new()
		fill.bg_color = SeaTheme.BRASS_HI
		fill.set_corner_radius_all(4)
		bar.add_theme_stylebox_override("fill", fill)
		row.add_child(bar)
		var val := Ui.label(str(v), 17, SeaTheme.PARCHMENT)
		val.custom_minimum_size = Vector2(36, 0)
		val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		row.add_child(val)
		sc.add_child(row)
	var bonus: Dictionary = cap.get("bonus", {})
	if bonus.has("stat"):
		sc.add_child(Ui.small("Trait bonus: +%d %s (already counted)" % [int(bonus.value), str(bonus.stat).capitalize()], SeaTheme.GOOD))

	var worth_card := Ui.panel()
	worth_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	two.add_child(worth_card)
	var wc := Ui.vbox(10)
	worth_card.add_child(wc)
	wc.add_child(Ui.display("The Standing", 25))
	wc.add_child(_kv("Rank", st.rank_name(), SeaTheme.GOLD))
	wc.add_child(_kv("Net worth", Ui.money(st.net_worth()), SeaTheme.PARCHMENT))
	wc.add_child(_kv("Crowns in hand", Ui.money(st.money), SeaTheme.GOLD))
	if st.bank > 1:
		wc.add_child(_kv("In the counting house", Ui.money(int(st.bank)), SeaTheme.SAGE))
	if st.debt > 0:
		wc.add_child(_kv("Debt", Ui.money(st.debt), SeaTheme.CORAL))
	wc.add_child(Ui.line())
	for fid in ["crown", "guild", "free"]:
		var f: Dictionary = Data.FACTIONS[fid]
		var v := int(st.rep.get(fid, 0))
		wc.add_child(_kv(f.get("name", fid), "%s (%+d)" % [st.faction_label(v), v], Ui.rep_color(v)))
	wc.add_child(_kv("Heat", str(st.heat), SeaTheme.BAD if st.heat > 60 else SeaTheme.MUTED))

	# --- Deeds
	col.add_child(Ui.line())
	col.add_child(Ui.display("Deeds at Sea", 26))
	var deeds := Ui.hbox(14)
	col.add_child(deeds)
	var facts := [
		["Days at sea", str(int(st.stats.days_at_sea))],
		["Battles fought", str(int(st.stats.battles))],
		["Battles won", str(int(st.stats.battles_won))],
		["Best single sale", Ui.money(int(st.stats.best_sale))],
		["Quests done", str(int(st.stats.quests))],
		["Ports charted", "%d / %d" % [st.discovered.size(), Data.PORTS.size()]],
	]
	for f in facts:
		var box := Ui.panel()
		box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var v := Ui.vbox(-4)
		box.add_child(v)
		v.add_child(Ui.small(str(f[0]).to_upper(), SeaTheme.MUTED))
		v.add_child(Ui.display(str(f[1]), 24, SeaTheme.PARCHMENT))
		deeds.add_child(box)

	# --- The ending
	col.add_child(Ui.line())
	var end := Actions.determine_ending(st)
	var ecard := Ui.panel(SeaTheme.GOLD)
	var ec := Ui.vbox(8)
	ecard.add_child(ec)
	ec.add_child(Ui.display("The Verge's Verdict", 25))
	ec.add_child(Ui.prose("If you retired today, the ballads would call you: %s." % end.title))
	ec.add_child(Ui.flow("500,000 crowns makes a legend. 250,000 makes a baron. Everything else is a life well spent.", 22, SeaTheme.MUTED))
	var retire := Ui.button("Retire a Legend" if st.net_worth() >= 100000 else "Retirement opens at 100,000 crowns", true)
	retire.disabled = st.net_worth() < 100000
	retire.pressed.connect(func():
		game.confirm_action("Retire a Legend?", "Record your final fortune of %s. You may return to sea later." % Ui.money(st.net_worth()), game.retire))
	ec.add_child(retire)
	col.add_child(ecard)


func _kv(k: String, v: String, color: Color) -> Control:
	var row := Ui.hbox(10)
	var l := Ui.small(k, SeaTheme.MUTED)
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(l)
	row.add_child(Ui.label(v, 18, color))
	return row
