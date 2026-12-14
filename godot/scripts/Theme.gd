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
const BRASS := Color("#b99a5b")
const BRASS_HI := Color("#e3c887")
const GOLD := Color("#d8b768")
const CORAL := Color("#c65f3f")
const CORAL_HI := Color("#e88a63")
const SAGE := Color("#6f9a8d")
const MUTED := Color("#8fa39b")
const GOOD := Color("#7fae87")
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
	t.default_font_size = 19

	# --- Labels
	t.set_font("font", "Label", body)
	t.set_font_size("font_size", "Label", 19)
	t.set_color("font_color", "Label", PARCHMENT)

	# --- Panel
	var panel := _box(TEAL, INK, 1, BRASS.darkened(0.55), 10)
	t.set_stylebox("panel", "PanelContainer", panel)
	t.set_stylebox("panel", "Panel", panel)

	# --- Buttons
	var btn := _box(TEAL_2, PARCHMENT, 1, BRASS.darkened(0.35), 7)
	t.set_stylebox("normal", "Button", btn)
	t.set_stylebox("hover", "Button", _box(TEAL_2.lightened(0.12), PARCHMENT, 1, BRASS_HI, 7))
	t.set_stylebox("pressed", "Button", _box(INK_3, PARCHMENT_DIM, 1, BRASS, 7))
	t.set_stylebox("disabled", "Button", _box(INK_3, MUTED.darkened(0.4), 1, BRASS.darkened(0.7), 7))
	t.set_stylebox("focus", "Button", _box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 1, BRASS_HI, 7))
	t.set_color("font_color", "Button", PARCHMENT)
	t.set_color("font_hover_color", "Button", Color("#fff6dd"))
	t.set_color("font_pressed_color", "Button", BRASS_HI)
	t.set_color("font_disabled_color", "Button", MUTED.darkened(0.3))
	t.set_font_size("font_size", "Button", 18)

	# --- Panels & separators
	t.set_stylebox("panel", "TabContainer", _box(INK_2, PARCHMENT, 1, BRASS.darkened(0.6), 10))
	t.set_font("font", "TabContainer", display)
	t.set_color("font_selected_color", "TabContainer", BRASS_HI)
	t.set_color("font_unselected_color", "TabContainer", MUTED)

	t.set_stylebox("separator", "HSeparator", _line(BRASS.darkened(0.5)))
	t.set_constant("separation", "HSeparator", 12)

	# --- Scroll
	var sb := StyleBoxFlat.new()
	sb.bg_color = BRASS.darkened(0.6)
	sb.content_margin_left = 4
	sb.content_margin_right = 4
	sb.set_corner_radius_all(4)
	t.set_stylebox("grabber", "VScrollBar", sb)
	t.set_stylebox("grabber_highlight", "VScrollBar", _box(BRASS, BRASS, 1, BRASS, 4))
	t.set_stylebox("scroll", "VScrollBar", _box(INK, INK, 0, INK, 4))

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
	s.bg_color = Color(INK_2.r, INK_2.g, INK_2.b, 0.92)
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
