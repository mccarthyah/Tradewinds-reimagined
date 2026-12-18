extends SceneTree
func _initialize() -> void:
	var image := Image.new()
	var status := image.load_svg_from_string(FileAccess.get_file_as_string("res://assets/art/menu/emblem.svg"))
	if status == OK:
		status = image.save_png("res://assets/art/menu/emblem.png")
	quit(status)
