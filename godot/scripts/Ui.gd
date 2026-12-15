extends RefCounted
class_name Ui

## Small widget helpers shared by every screen. Keeping construction in one
## place is what lets the whole UI stay a few hundred readable lines.

## Short single-line text. Wrapping is OFF by default: a wrapping label's
## minimum width collapses to its longest word, which squeezes HBox children
## into slivers. Use wrap() when the text genuinely needs to reflow.
static func label(text: String, size := 19, color := SeaTheme.PARCHMENT, font: Font = null) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", maxi(size, 24) if font == null else size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_font_override("font", ThemeDB.fallback_font if font == null else font)
	l.autowrap_mode = TextServer.AUTOWRAP_OFF
	return l

## High-legibility type for compact data: open letterforms and clear digits.
static func data_label(text: String, size := 24, color := SeaTheme.PARCHMENT) -> Label:
	return label(text, size, color, ThemeDB.fallback_font)

## Body text that reflows. Only use inside a container that hands it the full
## width (a VBox, a Panel, or an entry with SIZE_EXPAND_FILL).
static func flow(text: String, size := 19, color := SeaTheme.PARCHMENT, font: Font = null) -> Label:
	var l := label(text, maxi(size + 2, 19), color, font)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

static func small(text: String, color := SeaTheme.MUTED) -> Label:
	return data_label(text, 22, color)

## A label that must never wrap: captions, stat keys, counters.
static func nowrap(text: String, size := 16, color := SeaTheme.MUTED) -> Label:
	var l := data_label(text, maxi(size, 22), color)
	l.autowrap_mode = TextServer.AUTOWRAP_OFF
	return l

static func prose(text: String) -> Label:
	return flow(text, 24, SeaTheme.PARCHMENT)

static func heading(text: String, size := 28, color := SeaTheme.BRASS_HI) -> Label:
	return label(text, size, color, SeaTheme.display_font())

static func display(text: String, size := 22, color := SeaTheme.PARCHMENT) -> Label:
	return label(text, size, color, SeaTheme.display_font())

static func button(text: String, primary := false) -> Button:
	var b := Button.new()
	b.mouse_filter = Control.MOUSE_FILTER_PASS
	b.text = text
	b.add_theme_font_override("font", ThemeDB.fallback_font)
	b.add_theme_font_size_override("font_size", 24)
	if primary:
		b.add_theme_color_override("font_color", SeaTheme.INK)
		b.add_theme_color_override("font_hover_color", SeaTheme.INK)
		var hot := StyleBoxFlat.new()
		hot.bg_color = SeaTheme.BRASS_HI
		hot.border_color = SeaTheme.BRASS_HI
		hot.set_border_width_all(1)
		hot.set_corner_radius_all(7)
		hot.content_margin_left = 18
		hot.content_margin_right = 18
		hot.content_margin_top = 11
		hot.content_margin_bottom = 11
		var hover := hot.duplicate() as StyleBoxFlat
		hover.bg_color = Color("#f2e6c9")
		b.add_theme_stylebox_override("normal", hot)
		b.add_theme_stylebox_override("hover", hover)
		b.add_theme_stylebox_override("pressed", hot)
	return b

## Nine-slice plates keep engraved corners crisp as labels change width.
static func decorate_menu(b: Button, icon_id: String, compact := false, primary := false) -> void:
	# Use the engine’s sans serif for controls; keep the engraved display type for headings.
	b.add_theme_font_override("font", ThemeDB.fallback_font)
	b.add_theme_font_size_override("font_size", 30)
	b.icon = SeaTheme.texture("res://assets/art/menu/%s.svg" % icon_id)
	b.add_theme_constant_override("icon_max_width", 24 if compact else 28)
	b.add_theme_constant_override("h_separation", 7 if compact else 10)
	var variants := {"normal": "primary" if primary else "normal",
		"hover": "primary-hover" if primary else "hover", "pressed": "pressed", "hover_pressed": "pressed"}
	for state in variants:
		var tex := SeaTheme.texture("res://assets/art/menu/plate-%s.svg" % variants[state])
		if tex == null:
			continue
		var plate := StyleBoxTexture.new()
		plate.texture = tex
		for side in [SIDE_LEFT, SIDE_TOP, SIDE_RIGHT, SIDE_BOTTOM]:
			plate.set_texture_margin(side, 12)
			plate.set_content_margin(side, 11 if compact else 16)
		b.add_theme_stylebox_override(state, plate)
	for state in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(state, SeaTheme.PARCHMENT)


static func panel(accent := SeaTheme.BRASS) -> PanelContainer:
	var p := PanelContainer.new()
	p.mouse_filter = Control.MOUSE_FILTER_PASS
	p.add_theme_stylebox_override("panel", SeaTheme.card(accent))
	return p

static func line() -> HSeparator:
	return HSeparator.new()

static func vbox(sep := 8) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", sep)
	return v

static func hbox(sep := 8) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", sep)
	return h

static func illustration(id: String, width: float, height: float) -> TextureRect:
	var pic := TextureRect.new()
	pic.texture = SeaTheme.texture("res://assets/art/illustrations/%s.svg" % id)
	pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	pic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	pic.custom_minimum_size = Vector2(width, height)
	pic.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	pic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return pic

## Decorative art that crops to its frame without setting the parent's width.
static func art_strip(path: String, height: float, fit := false) -> Control:
	var tex := SeaTheme.texture(path)
	if tex == null:
		return null
	var frame := Control.new()
	frame.custom_minimum_size.y = height
	frame.clip_contents = true
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var image := TextureRect.new()
	image.texture = tex
	image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED if fit else TextureRect.STRETCH_KEEP_ASPECT_COVERED
	image.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(image)
	image.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	return frame

## Show the issuer, not every faction affected by a contract's reward.
static func contract_seal(kind: String, extent := 32.0) -> TextureRect:
	match kind:
		"royal", "hunt":
			return illustration("seal-crown", extent, extent)
		"delivery":
			return illustration("seal-guild", extent, extent)
	return null

static func spacer() -> Control:
	var c := Control.new()
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return c

static func scroll(child: Control) -> ScrollContainer:
	var s := ScrollContainer.new()
	s.follow_focus = true
	s.scroll_deadzone = 12
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.size_flags_vertical = Control.SIZE_EXPAND_FILL
	s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	child.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s.add_child(child)
	return s

static func money(n: int) -> String:
	var s := str(absi(n))
	var out := ""
	var i := 0
	for ch in s:
		if i > 0 and (s.length() - i) % 3 == 0:
			out += ","
		out += ch
		i += 1
	return ("-" if n < 0 else "") + out + " cr"

static func pill(text: String, color: Color) -> PanelContainer:
	var p := PanelContainer.new()
	p.mouse_filter = Control.MOUSE_FILTER_PASS
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(color.r, color.g, color.b, 0.14)
	sb.border_color = Color(color.r, color.g, color.b, 0.55)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(9)
	sb.content_margin_left = 9
	sb.content_margin_right = 9
	sb.content_margin_top = 2
	sb.content_margin_bottom = 2
	p.add_theme_stylebox_override("panel", sb)
	var l := data_label(text, 20, color.lerp(SeaTheme.PARCHMENT, 0.25))
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	p.add_child(l)
	return p

static func band_color(band: String) -> Color:
	match band:
		"bargain": return SeaTheme.GOOD
		"cheap": return Color("#a8c98d")
		"fair": return SeaTheme.MUTED
		"dear": return SeaTheme.CORAL_HI
		"ruinous": return SeaTheme.BAD
	return SeaTheme.MUTED

static func rep_color(v: int) -> Color:
	if v >= 20: return SeaTheme.GOOD
	if v >= 5: return Color("#a8c98d")
	if v > -5: return SeaTheme.MUTED
	if v > -20: return SeaTheme.CORAL_HI
	return SeaTheme.BAD
