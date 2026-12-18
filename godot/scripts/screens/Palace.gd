extends Control

## The Governor's office and the counting house: the two places where money
## buys you a cleaner name, and the Guild lends you coin at a price.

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

	# A guild port has a Guildhall, not a Governor; the web build makes the
	# same distinction.
	var is_guild := str(p.faction) == "guild"
	col.add_child(Ui.heading("The Guildhall" if is_guild else "The Governor's Office", 34))
	col.add_child(Ui.small("%s  ·  Letters of marque, pardons, and the occasional discreet errand." % p.name, SeaTheme.BRASS))
	# The office painting follows the port's loyalty: the Guildhall for a guild
	# port, the Governor's palace for the Crown.
	var banner := SeaTheme.office_banner("guildhall" if is_guild else "palace")
	if banner != null:
		col.add_child(banner)

	var offers := Actions.court_offers(st)
	if not offers.is_empty():
		col.add_child(Ui.display("Today’s errands", 25))
	for offer in offers:
		var row := Ui.hbox(12)
		var seal := Ui.contract_seal(offer.kind, 40.0)
		if seal != null:
			row.add_child(seal)
		var objective := Ui.flow(offer.stages[0].text)
		objective.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(objective)
		var take := Ui.button("Accept · %s" % Ui.money(offer.reward.money), true)
		take.pressed.connect(func(): game.do_action(Actions.accept_offer(st, offer.id)))
		row.add_child(take)
		col.add_child(row)
	for q in st.quests:
		if q.id == "starter" and st.captain_id == "mara" and int(q.stage) == 2 and st.port == "crescent":
			var pay := Ui.button("Free Iora · Pay the Guild 15,000 crowns", true)
			pay.disabled = st.money < 15000
			pay.pressed.connect(func():
				game.confirm_action("Free Iora?", "Pay the Guild 15,000 crowns to release her contract?",
					func(): game.do_action(Actions.pay_contract(st))))
			col.add_child(pay)

	# --- Standing
	var stand := Ui.panel()
	col.add_child(stand)
	var sc := Ui.vbox(8)
	stand.add_child(sc)
	sc.add_child(Ui.display("Your Standing", 25))
	var reps := Ui.hbox(12)
	for fid in ["crown", "guild", "free"]:
		var f: Dictionary = Data.FACTIONS[fid]
		var v := int(st.rep.get(fid, 0))
		var badge := Ui.hbox(5)
		badge.add_child(Ui.illustration("seal-" + fid, 44, 44))
		var box := Ui.vbox(-2)
		box.add_child(Ui.small(f.get("short", fid).to_upper(), Color(f.color)))
		box.add_child(Ui.label("%s (%+d)" % [st.faction_label(v), v], 18, Ui.rep_color(v)))
		badge.add_child(box)
		reps.add_child(badge)
	sc.add_child(reps)
	sc.add_child(Ui.small("Heat %d — the Crown's interest in your cargo. It cools at sea and after a pardon." % st.heat, SeaTheme.MUTED))

	# --- Papers
	col.add_child(Ui.line())
	col.add_child(Ui.display("Papers & Pardons", 26))
	var papers := Ui.vbox(6)
	col.add_child(papers)

	var letter_card := Ui.panel()
	var lrow := Ui.hbox(12)
	letter_card.add_child(lrow)
	lrow.add_child(Ui.illustration("seal-crown", 40, 40))
	var ltxt := Ui.vbox(-2)
	ltxt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ltxt.add_child(Ui.label("Letter of Passage", 19))
	ltxt.add_child(Ui.flow("Cools your heat by 12 and warms the Crown to you. 2,400 crowns.", 22, SeaTheme.MUTED))
	lrow.add_child(ltxt)
	var lb := Ui.button(Ui.money(2400))
	lb.disabled = st.money < 2400
	lb.pressed.connect(func(): game.do_action(Actions.buy_letter_of_passage(st)))
	lrow.add_child(lb)
	papers.add_child(letter_card)

	var pardon_cost := 3200 + maxi(0, -int(st.rep.crown)) * 60
	var pardon_card := Ui.panel()
	var prow := Ui.hbox(12)
	pardon_card.add_child(prow)
	prow.add_child(Ui.illustration("seal-crown", 40, 40))
	var ptxt := Ui.vbox(-2)
	ptxt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ptxt.add_child(Ui.label("Governor's Pardon", 19))
	ptxt.add_child(Ui.flow("Wipes your heat to zero and sets your Crown standing to at least +10.", 22, SeaTheme.MUTED))
	prow.add_child(ptxt)
	var pb := Ui.button(Ui.money(pardon_cost))
	pb.disabled = st.money < pardon_cost
	pb.pressed.connect(func(): game.do_action(Actions.request_pardon(st)))
	prow.add_child(pb)
	papers.add_child(pardon_card)

	# --- Counting house
	col.add_child(Ui.line())
	col.add_child(Ui.display("The Counting House", 26))
	var vault := SeaTheme.office_banner("bank", 120.0)
	if vault != null:
		col.add_child(vault)
	var bank_card := Ui.panel()
	col.add_child(bank_card)
	var bc := Ui.vbox(8)
	bank_card.add_child(bc)
	bc.add_child(Ui.small("Banked %s  ·  Debt %s  ·  Interest 0.9%% a week (purser: 1.05%%)" % [
		Ui.money(int(st.bank)), Ui.money(st.debt)], SeaTheme.MUTED))

	var amounts := [500, 1000, 2500]
	var brow := HFlowContainer.new()
	for amt in amounts:
		var b := Ui.button("Deposit %s" % Ui.money(amt))
		b.disabled = st.money < amt
		b.pressed.connect(func(): game.do_action(Actions.bank_deposit(st, amt)))
		brow.add_child(b)
	for amt in amounts:
		var b := Ui.button("Withdraw %s" % Ui.money(amt))
		b.disabled = int(st.bank) < amt
		b.pressed.connect(func(): game.do_action(Actions.bank_withdraw(st, amt)))
		brow.add_child(b)
	bc.add_child(brow)

	var loan_limit := 4000 + maxi(0, int(st.rep.guild)) * 60
	bc.add_child(Ui.line())
	bc.add_child(Ui.small("Guild credit to %s (limit %s, 12%% fee on each draw)" % [
		Ui.money(loan_limit), Ui.money(loan_limit)], SeaTheme.MUTED))
	var lrow2 := HFlowContainer.new()
	for amt in [1000, 2000, 4000]:
		var b := Ui.button("Borrow %s" % Ui.money(amt))
		b.disabled = st.debt + amt > loan_limit
		b.pressed.connect(func(): game.do_action(Actions.take_loan(st, amt)))
		lrow2.add_child(b)
	var repay := Ui.button("Repay %s" % Ui.money(mini(st.money, st.debt)))
	repay.disabled = st.debt <= 0 or st.money <= 0
	repay.pressed.connect(func(): game.do_action(Actions.repay_loan(st, mini(st.money, st.debt))))
	lrow2.add_child(repay)
	bc.add_child(lrow2)

	# --- Quests
	if not st.quests.is_empty():
		col.add_child(Ui.line())
		col.add_child(Ui.display("Errands & Letters", 26))
		for q in st.quests:
			var done := int(q.get("done", 0)) == 1
			var card := Ui.panel(SeaTheme.GOOD if done else SeaTheme.BRASS)
			var body := Ui.vbox(4)
			card.add_child(body)
			body.add_child(Ui.label(str(q.title), 20, SeaTheme.GOOD if done else SeaTheme.BRASS_HI))
			body.add_child(Ui.small("From %s" % str(q.get("giver", "the Governor's office")), SeaTheme.MUTED))
			body.add_child(Ui.prose(str(q.get("desc", ""))))
			for i in q.stages.size():
				var stage: Dictionary = q.stages[i]
				var state_mark := "—"
				var colr := SeaTheme.MUTED
				if i < int(q.stage):
					state_mark = "✓"
					colr = SeaTheme.GOOD
				elif i == int(q.stage):
					state_mark = "•"
					colr = SeaTheme.BRASS_HI
				var line := Ui.hbox(8)
				line.add_child(Ui.label(state_mark, 18, colr))
				var objective := Ui.flow(str(stage.text), 22, colr)
				objective.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				line.add_child(objective)
				body.add_child(line)
			col.add_child(card)
