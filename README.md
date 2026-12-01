# HoloPill

**HoloFlow + HvHpill Tweak in one Windows desktop app.**

[Русский](README.ru.md) · [Download the latest release](https://github.com/HvhPill/HoloPill/releases/latest)

![Color correction](docs/screenshots/color.png)

## Features

- Display saturation, hue, contrast and brightness controls.
- Original Synchro Nova Day / Night / Holo preview images and color page components.
- Built-in color templates, editable settings and named personal templates with save, load and delete.
- HoloFlow holosight recoloring: custom color, RGB animation, source color, threshold, center capture region, update rate and RMB-only mode.
- Preview that recolors the actual reticle in the reference photograph.
- Rust configuration tweaks, graphics settings, binds and console command tools.
- Configuration profiles, backups and restore controls.
- Windows registry and service tweaks with saved original values and individual rollback.
- RU / EN / UA interface and a language menu that stays inside the window.

## Download and run

Open [Releases](https://github.com/HvhPill/HoloPill/releases/latest).

- **Installer:** run `HoloPill-Setup-3.0.5.exe`.
- **Portable:** download `HoloPill-3.0.5-Portable.zip`, extract it, and run `HoloPill.exe`. Keep all supporting files and folders together.

Requires Windows x64. The installer includes the Microsoft Edge WebView2 Runtime bootstrapper and installs the runtime when needed.

Close a standalone HoloFlow instance through its tray menu before starting HoloPill. In Settings, select the folder containing `RustClient.exe`. An unavailable saved Rust path no longer prevents other pages from loading.

Color templates choose settings; use **Enable effects** to activate them. **My templates** saves your current color settings. Click a saved template to load it, or its **×** button to delete it after confirmation.

## Holosight

Choose the target color, original in-game color and matching threshold. Recoloring runs continuously by default; enable **Only while holding RMB** to limit it to aiming. Older settings are migrated to this default. Recoloring affects similar pixels within the center capture region, including other objects with matching colors. The app uses screen capture and a transparent Windows window for this mode. Preview behavior does not establish compatibility with a particular game or anti-cheat system.

Defaults: **F8** toggles effects; **F9** cycles saved HoloFlow presets. Previously customized HoloFlow shortcuts are retained. Closing HoloPill restores the captured original display filter.

![Holosight controls](docs/screenshots/holo.png)

## Configuration and data

Close Rust before writing `client.cfg` / `keys.cfg`. Existing configuration files are backed up before writing. Windows tweaks require explicit actions; operations needing administrator privileges request UAC elevation.

- `%LOCALAPPDATA%\HvhPillCpp`: settings, configuration backups, profiles, tweak rollback data and WebView2 data.
- `%LOCALAPPDATA%\RustChroma`: HoloFlow presets and settings.
- Personal color templates are stored locally in the WebView2 profile.

Keep these data folders until you have reverted any changes you want to undo. HoloPill reuses the previous applications' data locations.

## Build from source

Install Visual Studio Build Tools with **Desktop development with C++** and the Windows SDK. The WebView2 header/loader and JSON header used by the build are included with their license notices.

```powershell
git clone https://github.com/HvhPill/HoloPill.git
cd HoloPill
.\build.cmd
.\HoloPill.exe
```

`build.ps1` wraps the same MSVC build. Run the resulting EXE beside `ui.html`, the scripts/styles, `assets/`, `nova/` and `WebView2Loader.dll`.

The native entry point is `main.cpp`; `holo_bridge.cpp` integrates the HoloFlow engine in `holo/`. `fusion.js`, `fusion.css` and `fusion-i18n.js` connect the new interface to native functionality. `nova/` retains the upstream interface source; HoloPill runs with C++ / Win32 / WebView2 rather than Tauri.

## Validation and limits

`HoloPill.exe --test` runs native self-tests using isolated configuration fixtures and a temporary HKCU registry key. It checks display matrix calculations, reticle colors, config merging, binds, backups, profiles, registry rollback and startup with an unavailable Rust folder. It does not apply the catalog of real Windows tweaks.

Development checks also covered the real EXE/WebView2 bridge, page routing with an unavailable Rust path, language changes, template persistence/deletion and resizing. In-game behavior, anti-cheat compatibility and FPS gains have not been established by these checks. The brightness control uses the HoloFlow color matrix, not a gamma ramp. This release does not implement every Synchro Nova backend feature.

## Credits and license

HoloPill is a modified integration and is **not an official Synchro Nova release**.

The Synchro Nova interface and reference images come from [Arean-Max/synchro-nova](https://github.com/Arean-Max/synchro-nova), copyright © 2026 Arean-Max, under GNU AGPL v3. Corresponding HoloPill source is included in this repository and the portable/source release.

See [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) and the `LICENSE-*.txt` files for upstream and dependency notices.

