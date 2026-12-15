# Godot release plans

Godot 4.7.2 is the only player-facing game. All targets use the same project,
rules, artwork and save schema. Navigation adapts to the viewport, not the
operating system: wide windows use one row when all labels fit; tighter
landscape windows use two rows; portrait shows Chart, Harbour, Market and
Menu. The expanded portrait menu contains the other destinations and Settings.
The chart and market have their own portrait layouts.

| Target | Package | Release gate |
| --- | --- | --- |
| **PC (Windows x86-64)** | Use the `Windows` preset. Ship `Tradewinds.exe` and `Tradewinds.pck` together in one ZIP. | Launch on Windows before calling it released; test mouse, keyboard, fullscreen, resizing, save/continue and the first voyage. Check at 1280×800 and at typical widescreen resolutions, including Windows display scaling. Decide on code signing and an installer after the portable build passes. |
| **PC (Linux x86-64)** | Use the `Linux` preset. Ship the executable and its PCK together. | Test native rendering, resize, fullscreen and save paths on Linux before sharing a binary. |
| **Web (desktop and mobile)** | Export `Web` with the pinned no-threads template; commit the export. `npm run build` stages the Godot-only site for Pages. | Check a fresh load and rotation in both directions. Test touch hit targets, drag scrolling, save/resume and exact trades on actual iOS Safari and Android Chrome before claiming device support. |
| **Native mobile (future)** | Android: configure an Android preset and signing, test a debug APK before building a release AAB. iOS: configure an iOS preset, export into Xcode on macOS and test through TestFlight. | Requires SDKs, supported devices and signing. Verify safe areas, system back, suspend/resume, and data persistence. The responsive web export is not a native mobile package. |

## Commands

From the repository root with the matching export templates installed:

```sh
godot --headless --path godot --import
mkdir -p godot/build/windows godot/build/linux
godot --headless --path godot --export-release Windows build/windows/Tradewinds.exe
godot --headless --path godot --export-release Linux build/linux/tradewinds.x86_64
npm run godot:build
npm run build
```

Only the web export is tracked. Windows and Linux packages are release artifacts,
not files to commit. A browser save, desktop save and native mobile app save
live in separate storage; they do not sync automatically.
