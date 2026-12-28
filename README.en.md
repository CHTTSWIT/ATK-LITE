# ATK-LITE

<p>
  <a href="README.md">
    <img src="assets/flag-cn.svg" width="22" alt="China flag">
    简体中文
  </a>
  &nbsp;|&nbsp;
  <a href="README.en.md">
    <img src="assets/flag-us.svg" width="22" alt="United States flag">
    <b>English</b>
  </a>
</p>

<h2>Note: Language packs other than Simplified Chinese, Traditional Chinese and English have not been tested and are not recommended for installation or use.</h2>

ATK-LITE is a modified build based on ATK HUB 3.2.37. It provides automatic profile switching for games and applications, unlocks local profile linking for single-mode keyboards, trims unused modules and network features, and adds multilingual UI and interface customization.

- Version: ATK-LITE V1.6.0
- Repository: https://github.com/CHTTSWIT/ATK-LITE
- Base version: ATK HUB 3.2.37

## Download

Download the following files from GitHub Releases:

- `ATK-LITE-Setup.exe`: Full installer. Supports a custom installation directory, optional launch at startup, desktop shortcut, optional language packs, and includes an uninstaller.
- `ATK-LITE-Scripts.zip`: One-click install and restore script package. Includes patch scripts, helper scripts, and original `app.asar` backups.

## Main Changes

### V1.6.0

- Added a taskbar battery icon right-click menu mapping. The feature is forced on with no toggle, opening the full tray icon context menu including Show Main Window, device list, and Exit.
- Fixed keyboards failing to activate after boot, showing only the receiver without battery status and preventing auto profile switching.
- Added keyboard recovery checks and event triggers to reconnect and refresh online status and battery information when devices are not ready.
- Added keyboard retry support for auto switching and local profile mappings, with automatic re-application after device recovery or mouse activity.
- Added automatic cleanup of browser cache and log cache during installation and updates.
- Unified version display as ATK-LITE V1.6.0.

### Auto Switching and Game/App Linking

- Removed the restriction that auto switching can only be triggered on the home page.
- Unlocked single-mode keyboards on the native game/app linking page. Verified with VGN V98pro V2.
- Added local profile options to the profile dropdown on the linking page and write full profiles through `setCustomConfig`.
- Adjusted main process executable matching to support wired and 2.4G endpoint matching.
- Changed the default linked app entry from `Default` to `Desktop`.
- Added custom remarks for linked apps and games. Switching notifications show the remark first.
- Added a placeholder icon when a linked app icon is missing.
- Added device visibility management in settings. When enabled, devices are hidden on both the home page and the game/app linking page.

### Settings and Interface

- Added the taskbar device battery display feature with a Beta label; when enabled, the ATK-LITE tray icon can be hidden, enabled by default.
- Changed update checks to the ATK-LITE GitHub Release; the update dialog shows release notes and opens the latest installer download.
- Moved the low battery reminder into the device battery section in system settings and removed the notification page and sidebar notification entry.
- Removed keyboard Lock key status notifications.
- Removed the shortcut settings entry and disabled global hotkey registration.
- Changed the close-window behavior setting into a freely collapsible submenu.
- Added custom UI scaling with six levels: 55, 65, 75, 85, 95, 100.
- Adjusted the minimum window size limit to support manual drag-to-shrink resizing and persist the window size and position.
- Unified the About page and settings About entry as ATK-LITE, updated the version to ATK-LITE V1.6.0, and made the repository link clickable.
- Fixed segmented control icon and selected indicator misalignment after switching among Simplified Chinese, Traditional Chinese, and English at UI scaling levels 55%, 65%, 75%, 85%, 95%, and 100%.
- Synced the ATK-LITE.exe file version, taskbar context menu, and Task Manager version display to ATK-LITE V1.6.0.
- Automatically clears legacy app name cache in Explorer MuiCache during installation and updates so the taskbar context menu shows the current version.

### Languages

- Built-in language packs: Simplified Chinese, Traditional Chinese, and English.
- Optional installer language packs: 日本語, 한국어, Deutsch, Français, Português (Brasil), Русский, Türkçe. All are unchecked by default.
- All new UI text, the repository link, profile remarks, device visibility management, and UI scaling are localized for all language packs.

### Trimming and Optimization

- Removed the plugin marketplace, Lua scripts, personalization, and text translation entries, along with related internal plugins and resources.
- Removed personalization components, including the theme store, wallpaper catalog, font library, icon library, and wallpaper engine.
- Removed the firmware tools section and related dialog entries from settings.
- Removed the keycap questionnaire, bug report, error logs, and demo mode.
- Removed home page ads, ATK Lab, help cards, external links, Explore feed, music sync, telemetry, and ATK HUB built-in update checks.
- Adjusted launch at startup: installation or enabling the setting registers and starts the background service automatically, and hidden startup no longer wakes an existing window.
- Removed unused main process dependencies and cleaned cached and residual data.
- Changed the minimum profile name length from 3 characters to 1 character.

## Usage

### EXE Installer

1. Run `ATK-LITE-Setup.exe`.
2. Select the installer display language: `Simplified Chinese`, `Traditional Chinese`, or `English`.
3. Confirm the untested language pack warning for the selected language.
4. Choose the installation directory. The default is `C:\Program Files\ATK-LITE`.
5. Select components:
   - `ATK-LITE Main Program`: required
   - `Simplified Chinese / Traditional Chinese / English`: built-in language packs, required
   - 7 optional language packs: unchecked by default, select as needed
   - `Launch at startup`: starts minimized to tray after Windows login, selected by default
   - `Create desktop shortcut`: selected by default
6. Finish installation and launch ATK-LITE.

### One-Click Scripts

Extract `ATK-LITE-Scripts.zip` and run:

- `一键安装.cmd`: closes the running program, applies all patches, writes recommended settings, enables launch at startup, and cleans cached and residual data.
- `一键复原.cmd`: closes the program and restores the original `app.asar` and removed dependency modules. It does not reset `config.json` settings or delete user macros and profiles.

The scripts automatically detect `C:\Program Files\ATK-LITE` or `C:\Program Files\ATK HUB`. To use another directory, set the `ATK_HUB_DIR` environment variable before running them.

## Compatibility and Notes

- Supported version: ATK HUB 3.2.37. Other versions may report `pattern-not-found` and refuse to write.
- Verified device: VGN V98pro V2.
- Unlock behavior depends on device capabilities. It only applies to devices recognized by ATK HUB whose controllers implement `setCustomConfig`. It does not add protocol support for devices unsupported by ATK HUB itself.
- The installer does not include user macros, profiles, or local data.
- Back up `%APPDATA%\ATK-HUB` before applying changes.