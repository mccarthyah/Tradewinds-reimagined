extends Control

## The market. Every good shows today's buy and sell price, how fair that is
## against its base value, and whether the customs men care. Contraband is
## hidden behind a "smuggle" toggle unless you are in a free port.

var game
var show_contraband := false

func refresh() -> void:
	if game == null or game.state == null:
		return
	for c in get_children():
		c.queue_free()
	var st: GameState = game.state
	var p := Data.port(st.port)

	var outer := Ui.vbox(12)
	outer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(outer)

	var head := Ui.hbox(12)
	outer.add_child(head)
	var title := Ui.vbox(-4)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_child(Ui.heading("The Public Market", 32))
	title.add_child(Ui.label("%s  ·  %s" % [p.name, p.epithet], 18, SeaTheme.BRASS))
	head.add_child(title)
	var heat_pill := Ui.pill("Heat %d" % st.heat, SeaTheme.BAD if st.heat > 60 else SeaTheme.MUTED)
	head.add_child(heat_pill)
	if p.faction == "free":
		head.add_child(Ui.pill("No customs", SeaTheme.GOOD))
	else:
		var tog := Ui.button("Hide contraband" if show_contraband else "Show contraband")
		tog.pressed.connect(func(): show_contraband = not show_contraband; refresh())
		head.add_child(tog)

	# Header row
	var grid := GridContainer.new()
	grid.columns = 7
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 6)
	for h in ["Good", "Tag", "Buy", "Sell", "Deal", "Stock", ""]:
		var l := Ui.small(h.to_upper(), SeaTheme.BRASS_HI)
		grid.add_child(l)
	outer.add_child(grid)

	var rows: VBoxContainer = VBoxContainer.new()
	rows.add_theme_constant_override("separation", 8)
	grid.add_child(rows)
	# A GridContainer won't take a VBox for the rows; wrap the whole thing instead.

	# Rebuild as: header row + a scroll of rows.
	outer.remove_child(grid)
	grid.queue_free()
	var header := Ui.hbox(12)
	outer.add_child(header)
	var widths := [190, 130, 96, 96, 110, 74]
	var labels := ["Good", "Tag", "Buy", "Sell", "Deal", "Stock"]
	for i in labels.size():
		var l := Ui.nowrap(str(labels[i]).to_upper(), 16, SeaTheme.BRASS_HI)
		l.custom_minimum_size = Vector2(widths[i], 0)
		header.add_child(l)
	var act_hdr := Ui.nowrap("TRADE", 16, SeaTheme.BRASS_HI)
	act_hdr.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	act_hdr.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	header.add_child(act_hdr)

	var list := Ui.vbox(6)
	outer.add_child(Ui.scroll(list))

	for g in Data.GOODS:
		var illegal := Data.illegal_at(st.port, g.id)
		if illegal and not show_contraband and p.faction != "free":
			continue
		list.add_child(_row(st, g, widths, illegal))

	if list.get_child_count() == 0:
		list.add_child(Ui.prose("Nothing on the scales today but dust and gossip."))


func _row(st: GameState, g: Dictionary, widths: Array, illegal: bool) -> Control:
	var card := Ui.panel(SeaTheme.BAD if illegal else SeaTheme.BRASS)
	var row := Ui.hbox(12)
	card.add_child(row)

	# Name + description
	var namebox := Ui.vbox(-2)
	namebox.custom_minimum_size = Vector2(widths[0], 0)
	namebox.add_child(Ui.label(g.name, 20, SeaTheme.PARCHMENT))
	var owned := int(st.cargo.get(g.id, 0))
	if owned > 0:
		namebox.add_child(Ui.nowrap("Hold: %d" % owned, 16, SeaTheme.BRASS_HI))
	row.add_child(namebox)

	var tag := Ui.vbox(-2)
	tag.custom_minimum_size = Vector2(widths[1], 0)
	var tag_color := SeaTheme.BAD if illegal else SeaTheme.MUTED
	tag.add_child(Ui.nowrap(str(g.tag), 16, tag_color))
	if illegal:
		tag.add_child(Ui.nowrap("CUSTOMS", 16, SeaTheme.BAD))
	row.add_child(tag)

	var buy := Economy.buy_price(st, st.port, g.id)
	var sell := Economy.sell_price(st, st.port, g.id)
	var buy_l := Ui.nowrap(Ui.money(buy), 19, SeaTheme.CORAL_HI)
	buy_l.custom_minimum_size = Vector2(widths[2], 0)
	row.add_child(buy_l)
	var sell_l := Ui.nowrap(Ui.money(sell), 19, SeaTheme.GOOD)
	sell_l.custom_minimum_size = Vector2(widths[3], 0)
	row.add_child(sell_l)

	var band := Economy.fair_band(st, st.port, g.id)
	var deal := Ui.vbox(-2)
	deal.custom_minimum_size = Vector2(widths[4], 0)
	deal.add_child(Ui.nowrap(band.capitalize(), 17, Ui.band_color(band)))
	var fair := Economy.fairness(st, st.port, g.id)
	deal.add_child(Ui.nowrap("%d%% of fair" % int(round(fair * 100.0)), 16, SeaTheme.MUTED))
	row.add_child(deal)

	var stock := Economy.stock_for(st, st.port, g.id)
	var stock_l := Ui.nowrap(str(stock), 18, SeaTheme.MUTED)
	stock_l.custom_minimum_size = Vector2(widths[5], 0)
	row.add_child(stock_l)

	var btns := Ui.hbox(6)
	btns.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btns.alignment = BoxContainer.ALIGNMENT_END
	var can_buy := st.cargo_free() > 0 and st.money >= buy
	var b1 := Ui.button("Buy")
	b1.disabled = not can_buy
	b1.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, _max_affordable(st, g.id))))
	btns.add_child(b1)
	var b10 := Ui.button("×10")
	b10.disabled = not can_buy
	b10.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, 10)))
	btns.add_child(b10)
	var s_all := Ui.button("Sell")
	s_all.disabled = owned <= 0
	s_all.pressed.connect(func(): game.do_action(Actions.trade_sell(st, g.id, owned)))
	btns.add_child(s_all)
	row.add_child(btns)
	return card


func _max_affordable(st: GameState, good_id: String) -> int:
	var price := maxi(1, Economy.buy_price(st, st.port, good_id))
	var qty := mini(st.cargo_free(), int(floor(st.money / float(price))))
	qty = mini(qty, int(floor(Economy.stock_for(st, st.port, good_id) * 0.6)))
	return maxi(1, qty)
