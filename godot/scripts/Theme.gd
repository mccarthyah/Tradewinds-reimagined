extends RefCounted
class_name SeaTheme

## The Verge's look, ported from the web build's palette: ink-and-lantern
## greens, aged parchment, brass. One theme built at runtime from the same
## hex values as styles/base.css.

const INK := Color("#06161b")
const INK_2 := Color("#0a2028")
const INK_3 := Color("#0d2c34")
const TEAL := Color("#123a40")
const TEAL_2 := Color("#1b4a50")
const PARCHMENT := Color("#f2e6c9")
const PARCHMENT_DIM := Color("#c8b98f")
const BRASS := Color("#d9b572")
const BRASS_HI := Color("#e3c887")
const GOLD := Color("#d8b768")
const CORAL := Color("#c65f3f")
const CORAL_HI := Color("#e88a63")
const SAGE := Color("#6f9a8d")
const MUTED := Color("#adc5ba")
const GOOD := Color("#99cca5")
const BAD := Color("#d0705c")

const FONT_DISPLAY := "res://assets/fonts/Cinzel-SemiBold.ttf"
const FONT_DISPLAY_BLACK := "res://assets/fonts/Cinzel-Black.ttf"
const FONT_BODY := "res://assets/fonts/Cormorant-Regular.ttf"
const FONT_PROSE := "res://assets/fonts/IMFellEnglish-Italic.ttf"


static func build(root: Window) -> Theme:
	var t := Theme.new()

	var display := _font(FONT_DISPLAY)
	var display_black := _font(FONT_DISPLAY_BLACK)
	var body := _font(FONT_BODY)

	t.default_font = body
	t.default_font_size = 21

	# --- Labels
	t.set_font("font", "Label", body)
	t.set_font_size("font_size", "Label", 21)
	t.set_color("font_color", "Label", PARCHMENT)

	# --- Panel
	var panel := _box(TEAL, INK, 1, BRASS.darkened(0.55), 10)
	t.set_stylebox("panel", "PanelContainer", panel)
	t.set_stylebox("panel", "Panel", panel)

	# --- Buttons
	var btn := _btn_box(TEAL_2, PARCHMENT, 1, BRASS.darkened(0.35), 7)
	t.set_stylebox("normal", "Button", btn)
	t.set_stylebox("hover", "Button", _btn_box(TEAL_2.lightened(0.12), PARCHMENT, 1, BRASS_HI, 7))
	t.set_stylebox("pressed", "Button", _btn_box(INK_3, PARCHMENT_DIM, 1, BRASS, 7))
	t.set_stylebox("disabled", "Button", _btn_box(INK_3, MUTED.darkened(0.4), 1, BRASS.darkened(0.7), 7))
	t.set_stylebox("focus", "Button", _box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 1, BRASS_HI, 7))
	t.set_color("font_color", "Button", PARCHMENT)
	t.set_color("font_hover_color", "Button", Color("#fff6dd"))
	t.set_color("font_pressed_color", "Button", BRASS_HI)
	t.set_color("font_disabled_color", "Button", MUTED.darkened(0.3))
	t.set_font_size("font_size", "Button", 20)

	# --- Panels & separators
	t.set_stylebox("panel", "TabContainer", _box(INK_2, PARCHMENT, 1, BRASS.darkened(0.6), 10))
	t.set_font("font", "TabContainer", display)
	t.set_color("font_selected_color", "TabContainer", BRASS_HI)
	t.set_color("font_unselected_color", "TabContainer", MUTED)

	t.set_stylebox("separator", "HSeparator", _line(BRASS.darkened(0.5)))
	t.set_constant("separation", "HSeparator", 12)

	# --- Scroll
	var sb := StyleBoxFlat.new()
	sb.bg_color = BRASS.darkened(0.32)
	sb.content_margin_left = 9
	sb.content_margin_right = 9
	sb.set_corner_radius_all(4)
	t.set_stylebox("grabber", "VScrollBar", sb)
	var hover := sb.duplicate() as StyleBoxFlat
	hover.bg_color = BRASS_HI
	t.set_stylebox("grabber_highlight", "VScrollBar", hover)
	t.set_stylebox("grabber_pressed", "VScrollBar", hover)
	var track := sb.duplicate() as StyleBoxFlat
	track.bg_color = INK
	t.set_stylebox("scroll", "VScrollBar", track)

	# --- Progress bars (hull, stamina)
	var bg := _box(INK, INK, 1, BRASS.darkened(0.7), 4)
	t.set_stylebox("background", "ProgressBar", bg)
	t.set_stylebox("fill", "ProgressBar", _box(GOOD, GOOD, 0, GOOD, 4))
	t.set_color("font_color", "ProgressBar", PARCHMENT)

	t.set_constant("outline_size", "Label", 0)
	return t


static func display_font() -> Font:
	return _font(FONT_DISPLAY)

static func black_font() -> Font:
	return _font(FONT_DISPLAY_BLACK)

static func body_font() -> Font:
	return _font(FONT_BODY)

static func prose_font() -> Font:
	return _font(FONT_PROSE)


static func _font(path: String) -> Font:
	if ResourceLoader.exists(path):
		return load(path)
	return ThemeDB.fallback_font


## A stylebox sized for a button: _box's margins are shared with panels, so
## buttons ask for a bit more room of their own.
static func _btn_box(bg: Color, border_fill: Color, border_w: int, border_color: Color, radius: int) -> StyleBoxFlat:
	var s := _box(bg, border_fill, border_w, border_color, radius)
	s.content_margin_left = 18
	s.content_margin_right = 18
	s.content_margin_top = 11
	s.content_margin_bottom = 11
	return s


static func _box(bg: Color, border_fill: Color, border_w: int, border_color: Color, radius: int) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border_color
	s.set_border_width_all(border_w)
	s.set_corner_radius_all(radius)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	return s


static func _line(c: Color) -> StyleBoxLine:
	var s := StyleBoxLine.new()
	s.color = c
	s.thickness = 1
	return s


## A card panel used all over the UI.
static func card(accent := BRASS) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(INK_2.r, INK_2.g, INK_2.b, 0.97)
	s.border_color = Color(accent.r, accent.g, accent.b, 0.45)
	s.set_border_width_all(1)
	s.set_corner_radius_all(10)
	s.content_margin_left = 16
	s.content_margin_right = 16
	s.content_margin_top = 12
	s.content_margin_bottom = 12
	return s


static func label(text: String, size := 19, color := PARCHMENT, font: Font = null) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if font != null:
		l.add_theme_font_override("font", font)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


static func heading(text: String, size := 26, color := BRASS_HI) -> Label:
	return label(text, size, color, display_font())


# --- Art ------------------------------------------------------------------
#
# The same paintings the web build shows: one title scene, three captain
# portraits, and a hero per faction. Textures are cached by path because the
# port screen rebuilds itself on every refresh, and reloading a 315 KB JPEG
# each time would hitch.

const ART_TITLE := "res://assets/art/title.jpg"
const ART_PORTRAITS := "res://assets/art/portraits/captain-%s.jpg"
const ART_FACTION_HERO := "res://assets/art/office-%s.jpg"

## The paintings behind each office screen, matching the web build's OFFICES
## table: the market borrows the dispatch office, the syndicate the tavern,
## the shipyard the chandler's, the counting house the bank, and the palace or
## guildhall depending on which side of the law runs the port.
const ART_OFFICE := {
	"shipyard": "res://assets/art/office-chandlery.jpg",
	"tavern": "res://assets/art/office-tavern.jpg",
	"palace": "res://assets/art/office-palace.jpg",
	"guildhall": "res://assets/art/office-guild.jpg",
	# In this port the Counting House is a section of the palace screen rather
	# than a screen of its own, so its vault painting hangs there.
	"bank": "res://assets/art/office-bank.jpg",
}


static func office_art(office_id: String) -> String:
	return str(ART_OFFICE.get(office_id, ""))


## A painted banner for an office screen: the same 12:7 interiors the web
## build shows, cropped to a band the way its .office-art does. Content sits
## below the banner, never on it -- at this height nothing would be legible.
static func office_banner(office_id: String, height := 140.0) -> Control:
	var path := office_art(office_id)
	if path == "" or texture(path) == null:
		return null
	var panel := backdrop(path, height, 14)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	return panel

static var _tex_cache := {}


## Keep textures across tab refreshes, but release unused paintings when
## switching between the title and a voyage. Live controls retain their own refs.
static func clear_texture_cache() -> void:
	_tex_cache.clear()


static func texture(path: String) -> Texture2D:
	if _tex_cache.has(path):
		return _tex_cache[path]
	var tex: Texture2D = null
	if ResourceLoader.exists(path):
		tex = load(path) as Texture2D
	_tex_cache[path] = tex
	return tex


## The hero painting for a port, chosen by faction exactly as the web build
## does: free ports get the tavern, guild ports the counting house, and the
## Crown's ports the dispatch office.
static func faction_hero(faction: String) -> String:
	match faction:
		"free": return ART_FACTION_HERO % "tavern"
		"guild": return ART_FACTION_HERO % "guild"
	return ART_FACTION_HERO % "dispatch"


## A portrait cropped to fill a wide box *from the top*, so the face survives.
## A 2:3 portrait centred in a 3:1 box loses the head; biasing the crop upward
## keeps it, which is the whole point of showing a captain's picture.
static func cover_top(path: String, height := 168.0) -> Control:
	var frame := Control.new()
	frame.clip_contents = true
	frame.custom_minimum_size = Vector2(0, height)
	# Shrink to a flexible height rather than demanding one: the captain cards
	# sit in a fixed-height row, and an expanding picture would push the stats
	# row out of the card entirely.
	frame.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	frame.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	var tex := texture(path)
	if tex == null:
		return frame
	var pic := TextureRect.new()
	pic.texture = tex
	pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	pic.stretch_mode = TextureRect.STRETCH_SCALE
	pic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(pic)
	var place := func() -> void:
		var w := frame.size.x
		var h := frame.size.y
		if w <= 0.0 or h <= 0.0:
			return
		var ar := float(tex.get_width()) / maxf(1.0, float(tex.get_height()))
		var sw := h * ar
		var sh := h
		if sw < w:
			sw = w
			sh = w / ar
		pic.size = Vector2(sw, sh)
		pic.position = Vector2((w - sw) * 0.5, 0.0)
	frame.resized.connect(place)
	place.call_deferred()
	return frame


## A portrait filling a fixed-width column the full height of its row, cropped
## from the top. A 2:3 portrait needs height to read as a face; a wide banner
## crop can only ever show a slice of it, so the card layout gives it a column.
static func cover_side(path: String, width := 130.0) -> Control:
	var frame := Control.new()
	frame.clip_contents = true
	frame.custom_minimum_size = Vector2(width, 0)
	frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var tex := texture(path)
	if tex == null:
		return frame
	var pic := TextureRect.new()
	pic.texture = tex
	pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	pic.stretch_mode = TextureRect.STRETCH_SCALE
	pic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(pic)
	var place := func() -> void:
		var w := frame.size.x
		var h := frame.size.y
		if w <= 0.0 or h <= 0.0:
			return
		var ar := float(tex.get_width()) / maxf(1.0, float(tex.get_height()))
		var sw := w
		var sh := w / ar
		if sh < h:
			sh = h
			sw = h * ar
		# Bias the horizontal crop toward the middle, where the face sits.
		pic.size = Vector2(sw, sh)
		pic.position = Vector2((w - sw) * 0.5, 0.0)
	frame.resized.connect(place)
	place.call_deferred()
	return frame


## A full-bleed painterly backdrop with the web build's dark gradient over it,
## so headings stay legible on top of a busy image. Rounded like the CSS card.
static func backdrop(path: String, min_height := 0.0, radius := 16) -> Control:
	var panel := Panel.new()
	panel.add_theme_stylebox_override("panel", _box(Color("0a1c22"), Color(0, 0, 0, 0), 0, Color(0, 0, 0, 0), radius))
	panel.clip_contents = true
	if min_height > 0.0:
		panel.custom_minimum_size = Vector2(0, min_height)

	var tex := texture(path)
	if tex == null:
		# The game must still be legible if a texture is missing from the pack.
		return panel

	var img := TextureRect.new()
	img.texture = tex
	img.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	img.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(img)

	# The web build's two-layer scrim: a horizontal fade so the left side reads,
	# and a vertical fade so the bottom edge blends into the page.
	var scrim := TextureRect.new()
	scrim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	scrim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	scrim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	scrim.texture = _gradient_tex()
	panel.add_child(scrim)
	return panel


static var _grad_tex: GradientTexture2D = null


static func _gradient_tex() -> GradientTexture2D:
	if _grad_tex != null:
		return _grad_tex
	var g := Gradient.new()
	# Dark at the left *and* along the bottom, so a heading plus a paragraph
	# stays readable wherever the painting happens to be busy.
	g.offsets = PackedFloat32Array([0.0, 0.38, 0.68, 1.0])
	g.colors = PackedColorArray([
		Color(0.016, 0.063, 0.078, 0.95),
		Color(0.016, 0.063, 0.078, 0.62),
		Color(0.016, 0.063, 0.078, 0.22),
		Color(0.016, 0.063, 0.078, 0.0),
	])
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill_from = Vector2(0.0, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = 256
	t.height = 8
	_grad_tex = t
	return t
