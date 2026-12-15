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
	title.add_child(Ui.flow(p.name + "  ·  " + game.race_brief(), 20, SeaTheme.PARCHMENT, ThemeDB.fallback_font))
	head.add_child(title)
	var heat_pill := Ui.pill("Heat %d" % st.heat, SeaTheme.BAD if st.heat > 60 else SeaTheme.MUTED)
	head.add_child(game.race_button())
	head.add_child(heat_pill)
	if p.faction == "free":
		head.add_child(Ui.pill("No customs", SeaTheme.GOOD))
	else:
		var tog := Ui.button("Hide contraband" if show_contraband else "Show contraband")
		tog.pressed.connect(func(): show_contraband = not show_contraband; refresh())
		head.add_child(tog)

	var banner := Ui.art_strip("res://assets/art/market-waterfront.jpg", 104.0)
	if banner != null:
		outer.add_child(banner)

	# Match the row cards’ inner margin.
	var header := Ui.hbox(12)
	var header_margin := MarginContainer.new()
	header_margin.add_theme_constant_override("margin_left", 16)
	header_margin.add_theme_constant_override("margin_right", 34)
	header_margin.add_child(header)
	outer.add_child(header_margin)
	var widths := [220, 125, 130, 130, 160, 78]
	var labels := ["Good", "Tag", "Buy", "Sell", "Deal", "Stock"]
	for i in labels.size():
		var l := Ui.data_label(str(labels[i]), 26, SeaTheme.BRASS_HI)
		l.custom_minimum_size = Vector2(widths[i], 0)
		header.add_child(l)
	var act_hdr := Ui.data_label("Trade", 26, SeaTheme.BRASS_HI)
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
	var cargo := Ui.hbox(9)
	cargo.custom_minimum_size = Vector2(widths[0], 0)
	cargo.add_child(Ui.illustration(g.id, 39, 39))
	var namebox := Ui.vbox(-2)
	namebox.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	namebox.add_child(Ui.data_label(g.name, 30))
	var owned := int(st.cargo.get(g.id, 0))
	if owned > 0:
		namebox.add_child(Ui.data_label("Hold: %d" % owned, 20, SeaTheme.BRASS_HI))
	cargo.add_child(namebox)
	row.add_child(cargo)

	var tag := Ui.vbox(-2)
	tag.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	tag.custom_minimum_size = Vector2(widths[1], 0)
	var tag_color := SeaTheme.CORAL_HI if illegal else SeaTheme.PARCHMENT_DIM
	tag.add_child(Ui.data_label(str(g.tag), 25, tag_color))
	if illegal:
		tag.add_child(Ui.data_label("Customs", 20, SeaTheme.CORAL_HI))
	row.add_child(tag)

	var buy := Economy.buy_price(st, st.port, g.id)
	var sell := Economy.sell_price(st, st.port, g.id)
	var buy_l := Ui.data_label(Ui.money(buy), 30, Color("#ffc09f"))
	buy_l.custom_minimum_size = Vector2(widths[2], 0)
	row.add_child(buy_l)
	var sell_l := Ui.data_label(Ui.money(sell), 30, Color("#bde6ca"))
	sell_l.custom_minimum_size = Vector2(widths[3], 0)
	row.add_child(sell_l)

	var band := Economy.fair_band(st, st.port, g.id)
	var deal := Ui.vbox(-2)
	deal.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	deal.custom_minimum_size = Vector2(widths[4], 0)
	deal.add_child(Ui.data_label(band.capitalize(), 27, Ui.band_color(band).lerp(SeaTheme.PARCHMENT, 0.33)))
	var fair := Economy.fairness(st, st.port, g.id)
	deal.add_child(Ui.data_label("%d%% of fair" % int(round(fair * 100.0)), 23, SeaTheme.PARCHMENT_DIM))
	row.add_child(deal)

	var stock := Economy.stock_for(st, st.port, g.id)
	var stock_l := Ui.data_label(str(stock), 29)
	stock_l.custom_minimum_size = Vector2(widths[5], 0)
	row.add_child(stock_l)

	var btns := Ui.hbox(6)
	btns.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btns.alignment = BoxContainer.ALIGNMENT_END
	var can_buy := st.cargo_free() > 0 and st.money >= buy
	var b1 := Ui.button("Max")
	b1.disabled = not can_buy
	b1.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, _max_affordable(st, g.id))))
	btns.add_child(b1)
	var amount := 10
	for q in Exchange.races(st):
		if q.from == st.port and q.good == g.id and not q.won and q.goal > q.aboard + q.sold and game.race_arrival(q) < q.due:
			amount = int(q.goal - q.aboard - q.sold)
	var b10 := Ui.button("×%d" % amount)
	b10.disabled = not can_buy or amount > _max_affordable(st, g.id)
	b10.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, amount)))
	btns.add_child(b10)
	var s_all := Ui.button("Sell all")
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
