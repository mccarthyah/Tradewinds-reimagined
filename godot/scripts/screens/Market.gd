extends Control

## The market. Every good shows today's buy and sell price, how fair that is
## against its base value, and whether the customs men care. Contraband is
## hidden behind a "smuggle" toggle unless you are in a free port.

var game
var show_contraband := false
var trade_scroll: ScrollContainer
var shown_port := ""
var compact := false

func _ready() -> void:
	# Don't replace children while the editor's embedded window is resizing them.
	resized.connect(_on_resized, CONNECT_DEFERRED)

func _on_resized() -> void:
	if is_visible_in_tree() and is_instance_valid(trade_scroll) and compact != _compact_layout():
		refresh()

func _compact_layout() -> bool:
	var viewport := get_viewport_rect().size
	return viewport.y > viewport.x or size.x < 1180.0

func _restore_scroll(scroll: ScrollContainer, position: int) -> void:
	await get_tree().process_frame
	if is_instance_valid(scroll) and scroll == trade_scroll:
		scroll.scroll_vertical = position

func refresh() -> void:
	if game == null or game.state == null:
		return
	var st: GameState = game.state
	var position_before := trade_scroll.scroll_vertical if is_instance_valid(trade_scroll) and shown_port == st.port else 0
	shown_port = st.port
	compact = _compact_layout()
	for c in get_children():
		remove_child(c)
		c.queue_free()
	var p := Data.port(st.port)

	var outer := Ui.vbox(12)
	outer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(outer)

	var head := BoxContainer.new()
	head.vertical = compact
	head.add_theme_constant_override("separation", 10)
	outer.add_child(head)
	var title := Ui.vbox(-4)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_child(Ui.heading("The Public Market", 32))
	title.add_child(Ui.flow(p.name + "  ·  " + game.race_brief(), 20, SeaTheme.PARCHMENT, ThemeDB.fallback_font))
	head.add_child(title)
	var controls: Container = HFlowContainer.new() if compact else Ui.hbox(10)
	head.add_child(controls)
	var heat_pill := Ui.pill("Heat %d" % st.heat, SeaTheme.BAD if st.heat > 60 else SeaTheme.MUTED)
	controls.add_child(game.race_button())
	controls.add_child(heat_pill)
	if p.faction == "free":
		controls.add_child(Ui.pill("No customs", SeaTheme.GOOD))
	else:
		var tog := Ui.button("Hide contraband" if show_contraband else "Show contraband")
		tog.pressed.connect(func(): show_contraband = not show_contraband; refresh())
		controls.add_child(tog)

	var banner := Ui.art_strip("res://assets/art/market-waterfront.jpg", 104.0)
	if banner != null and not compact:
		outer.add_child(banner)

	var widths := [200, 110, 112, 112, 144, 72]
	if not compact:
		# Match the row cards’ inner margin.
		var header := Ui.hbox(12)
		var header_margin := MarginContainer.new()
		header_margin.add_theme_constant_override("margin_left", 16)
		header_margin.add_theme_constant_override("margin_right", 34)
		header_margin.add_child(header)
		outer.add_child(header_margin)
		var labels := ["Good", "Tag", "Buy", "Sell", "Deal", "Supply"]
		for i in labels.size():
			var l := Ui.data_label(str(labels[i]), 26, SeaTheme.BRASS_HI)
			l.custom_minimum_size = Vector2(widths[i], 0)
			if labels[i] == "Supply":
				l.tooltip_text = "Market supply determines how many crates you can buy per order."
			header.add_child(l)
		var act_hdr := Ui.data_label("Trade", 26, SeaTheme.BRASS_HI)
		act_hdr.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		act_hdr.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		header.add_child(act_hdr)

	var list := Ui.vbox(6)
	trade_scroll = Ui.scroll(list)
	outer.add_child(trade_scroll)
	_restore_scroll(trade_scroll, position_before)

	for g in Data.GOODS:
		var illegal := Data.illegal_at(st.port, g.id)
		if illegal and not show_contraband and p.faction != "free":
			continue
		list.add_child(_compact_card(st, g, illegal) if compact else _row(st, g, widths, illegal))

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

	row.add_child(_trade_buttons(st, g, false))
	return card


func _compact_card(st: GameState, g: Dictionary, illegal: bool) -> Control:
	var card := Ui.panel(SeaTheme.BAD if illegal else SeaTheme.BRASS)
	var body := Ui.vbox(10)
	card.add_child(body)
	var title := Ui.hbox(12)
	body.add_child(title)
	title.add_child(Ui.illustration(g.id, 56, 56))
	title.add_child(Ui.data_label(g.name, 40))
	title.add_child(Ui.spacer())
	title.add_child(Ui.data_label("Hold: %d" % int(st.cargo.get(g.id, 0)), 33))
	if illegal:
		body.add_child(Ui.data_label("Contraband · customs risk", 31, SeaTheme.CORAL_HI))
	var figures := Ui.hbox(24)
	body.add_child(figures)
	var band := Economy.fair_band(st, st.port, g.id)
	for figure in [
		["Buy", Ui.money(Economy.buy_price(st, st.port, g.id)), Color("#ffc09f")],
		["Sell", Ui.money(Economy.sell_price(st, st.port, g.id)), Color("#bde6ca")],
		["Supply", str(Economy.stock_for(st, st.port, g.id)), SeaTheme.PARCHMENT],
		["Buy price", band.capitalize(), Ui.band_color(band).lerp(SeaTheme.PARCHMENT, 0.33)],
	]:
		var cell := Ui.vbox(2)
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cell.add_child(Ui.data_label(figure[0], 30, SeaTheme.BRASS_HI))
		cell.add_child(Ui.data_label(figure[1], 36, figure[2]))
		figures.add_child(cell)
	body.add_child(_trade_buttons(st, g, true))
	return card


func _trade_buttons(st: GameState, g: Dictionary, large: bool) -> HBoxContainer:
	var btns := Ui.hbox(6)
	btns.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btns.alignment = BoxContainer.ALIGNMENT_END
	var max_buy := _max_affordable(st, g.id)
	var owned := int(st.cargo.get(g.id, 0))
	var exact := Ui.button("Trade…")
	exact.disabled = max_buy == 0 and owned == 0
	exact.pressed.connect(_show_quantity.bind(g.id))
	btns.add_child(exact)
	var buy_max := Ui.button("Max")
	buy_max.tooltip_text = "Buy the maximum you can afford and carry"
	buy_max.disabled = max_buy == 0
	buy_max.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, max_buy)))
	btns.add_child(buy_max)
	var amount := 10
	for q in Exchange.races(st):
		if q.from == st.port and q.good == g.id and not q.won and q.goal > q.aboard + q.sold and game.race_arrival(q) < q.due:
			amount = int(q.goal - q.aboard - q.sold)
	var batch := Ui.button("×%d" % amount)
	batch.tooltip_text = "Buy %d crates" % amount
	batch.disabled = amount > max_buy
	batch.pressed.connect(func(): game.do_action(Actions.trade_buy(st, g.id, amount)))
	btns.add_child(batch)
	var sell_all := Ui.button("Sell all")
	sell_all.disabled = owned <= 0
	sell_all.pressed.connect(func(): game.do_action(Actions.trade_sell(st, g.id, owned)))
	btns.add_child(sell_all)
	if large:
		for button in btns.get_children():
			button.add_theme_font_size_override("font_size", 40)
			button.custom_minimum_size.y = 124
			button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return btns


func _show_quantity(id: String) -> void:
	var st: GameState = game.state
	var panel: PanelContainer = game.modal_panel(930 if compact else 760)
	var body := Ui.vbox(14)
	panel.add_child(body)
	body.add_child(Ui.heading("Trade %s" % Data.good(id).name, 42 if compact else 34))
	var limits := [_max_affordable(st, id), int(st.cargo.get(id, 0))]
	var prices := [Economy.buy_price(st, st.port, id), Economy.sell_price(st, st.port, id)]
	for i in 2:
		if limits[i] <= 0:
			continue
		var buying := i == 0
		var mode := "Buy" if buying else "Sell"
		var limit: int = limits[i]
		var price: int = prices[i]
		body.add_child(Ui.data_label("%s · %s each · up to %d" % [mode, Ui.money(price), limit], 34 if compact else 26))
		var row := Ui.hbox(8)
		body.add_child(row)
		var qty := SpinBox.new()
		qty.min_value = 1
		qty.max_value = limit
		qty.step = 1
		qty.value = 1
		qty.get_line_edit().add_theme_font_override("font", ThemeDB.fallback_font)
		qty.get_line_edit().add_theme_font_size_override("font_size", 36 if compact else 27)
		qty.custom_minimum_size.x = 135
		var minus := Ui.button("−")
		minus.pressed.connect(func(): qty.value -= 1)
		row.add_child(minus)
		row.add_child(qty)
		var plus := Ui.button("+")
		plus.pressed.connect(func(): qty.value += 1)
		row.add_child(plus)
		var max_button := Ui.button("Max")
		max_button.pressed.connect(func(): qty.value = limit)
		row.add_child(max_button)
		var confirm := Ui.button("", true)
		confirm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var update := func(value: float): confirm.text = "%s %d · %s" % [mode, int(value), Ui.money(int(value) * price)]
		qty.value_changed.connect(update)
		update.call(qty.value)
		confirm.pressed.connect(func():
			var count := int(qty.value)
			game.close_modal()
			game.do_action(Actions.trade_buy(st, id, count) if buying else Actions.trade_sell(st, id, count)))
		row.add_child(confirm)
		if compact:
			for button in [minus, plus, max_button, confirm]:
				button.custom_minimum_size.y = 76
				button.add_theme_font_size_override("font_size", 34)
	if Data.illegal_at(st.port, id) and limits[1] > 0:
		body.add_child(Ui.flow("Selling contraband can raise heat and trigger a fine."))
	var done := Ui.button("Cancel")
	done.pressed.connect(game.close_modal)
	body.add_child(done)
	game.show_modal(panel)


func _max_affordable(st: GameState, good_id: String) -> int:
	var price := maxi(1, Economy.buy_price(st, st.port, good_id))
	var qty := mini(st.cargo_free(), int(floor(st.money / float(price))))
	return mini(qty, int(floor(Economy.stock_for(st, st.port, good_id) * 0.6)))
