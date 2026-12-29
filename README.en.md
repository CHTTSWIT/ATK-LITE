# ATK-LITE

<p>
  <a href="README.md">
    简体中文
  </a>
  &nbsp;|&nbsp;
  <a href="README.en.md">
    <b>English</b>
  </a>
</p>

<h2>Note: Language packs other than Simplified Chinese, Traditional Chinese and English have not been tested and are not recommended for installation or use.</h2>

ATK-LITE is a modified build based on ATK HUB 3.2.37. It provides automatic profile switching for games and applications, unlocks local profile linking for single-mode keyboards, trims unused modules and network features, and adds multilingual UI and interface customization.

## Main Changes
Auto Switching and Game/App Linking

- Removed the restriction that auto switching can only be triggered on the home page.
- Unlocked single-mode keyboards on the native game/app linking page. Verified with VGN V98pro V2.
- Added local profile options to the profile dropdown on the linking page and write full profiles through `setCustomConfig`.
- Adjusted main process executable matching to support wired and 2.4G endpoint matching.
- Added custom remarks for linked apps and games. Switching notifications show the remark first.

Settings and Interface

- Added custom UI scaling with six levels: 55, 65, 75, 85, 95, 100.
- Adjusted the minimum window size limit to support manual drag-to-shrink resizing and persist the window size and position.

Fixes and Optimization

- Removed the plugin marketplace, Lua scripts, personalization, and text translation entries, along with related internal plugins and resources.
- Removed personalization components, including the theme store, wallpaper catalog, font library, icon library, and wallpaper engine.
- Removed the firmware tools section and related dialog entries from settings.
- Removed the keycap questionnaire, bug report, error logs, and demo mode.
- Removed home page ads, ATK Lab, help cards, external links, Explore feed, music sync, telemetry, and ATK HUB built-in update checks.
- Changed the minimum profile name length from 3 characters to 1 character.
- Added device visibility management in settings. When enabled, devices are hidden on both the home page and the game/app linking page.
- When taskbar device battery display is enabled and the tray icon is hidden, the taskbar battery icon supports opening the same native context menu as the tray icon via right-click.
- Fixed an issue where keyboard devices could fail to activate after startup, causing receiver mode to show no battery level and preventing auto profile switching.
- Added an automatic keyboard device recovery mechanism to reconnect and refresh online status and battery information when the device is not ready.
- Added keyboard retry support for auto switching and local profile mappings, with automatic re-application after device recovery or mouse activity.
- Added automatic cleanup of legacy app name cache and log cache during installation and updates.

Languages

- Built-in language packs: Simplified Chinese, Traditional Chinese, and English.
- Optional installer language packs: 日本語, 한국어, Deutsch, Français, Português (Brasil), Русский, Türkçe. All are unchecked by default.

EXE Installer

1. Run `ATK-LITE-Setup.exe`.
2. Select the installer display language: `Simplified Chinese`, `Traditional Chinese`, or `English`.
3. Choose the installation directory. The default is `C:\Program Files\ATK-LITE`.
4. Select components:
   - `ATK-LITE Main Program`: required
   - `Simplified Chinese / Traditional Chinese / English`: built-in language packs
   - 7 optional language packs: unchecked by default, select as needed
   - `Launch at startup`: starts minimized to tray after Windows login, selected by default
   - `Create desktop shortcut`: selected by default
5. Finish installation and launch ATK-LITE.

One-Click Scripts

Extract `ATK-LITE-Scripts.zip` and run:

- `一键安装.cmd`: closes the running program, applies all patches, writes recommended settings, enables launch at startup, and cleans cached and residual data.
- `一键复原.cmd`: closes the program and restores the original `app.asar` and removed dependency modules. It does not reset `config.json` settings or delete user macros and profiles.

The scripts automatically detect `C:\Program Files\ATK-LITE` or `C:\Program Files\ATK HUB`. To use another directory, set the `ATK_HUB_DIR` environment variable before running them.

## Compatibility and Notes

- Supported version: ATK HUB 3.2.37. Other versions may report `pattern-not-found` and refuse to write.
- Verified device: VGN V98pro V2.
- Unlock behavior depends on device capabilities. It only applies to devices recognized by ATK HUB whose controllers implement `setCustomConfig`. It does not add protocol support for devices unsupported by ATK HUB itself.
- Back up `%APPDATA%\ATK-HUB` before applying changes.