# claimcountry-helper

Auto-click helper for the browser game **Claim Your Country** (`https://claimcountry.world/`): works as a **Tampermonkey userscript** and as a **Chrome MV3 extension**. Current version **v11.20**.
[![GitHub downloads](https://img.shields.io/github/downloads/js0935/claimcountry-helper/total)](https://github.com/js0935/claimcountry-helper/releases) [![Greasy Fork installs](https://img.shields.io/greasyfork/dt/612153)](https://greasyfork.org/zh-TW/scripts/612153) [![Greasy Fork installs/day](https://img.shields.io/greasyfork/dd/612153)](https://greasyfork.org/zh-TW/scripts/612153)

## Features

| Area | What it does |
|---|---|
| Core | Auto-clicks `button.claim` with synthetic `pointerdown`, randomized coordinates and intervals; shows quota (left / cap / refill countdown) |
| Targets | Auto switch target (U6), defend own country first (N8), rotate targets (N9), attack mode (N10), auto next country (U7), target-country navigation (P17) |
| Tasks | Auto-join help requests (U8), auto vote (U9), daily chat task (M1), auto apply to alliance (M2), ally assist (M3), auto alliance vote (N11) |
| Safety | Human rest (U13), "too fast" auto-pause 10s (U3), Turnstile detection (N13), auto reload on disconnect (N2), hourly 150 / daily 500 guards (U4), ban detection (P4) |
| Events | Alien invasion mode (P18): opens the overlay, taps the mothership, optional pause of normal clicks during the event |
| Stats | Hourly / daily bars (M4), hourly history chart (P15), accepted-rate stats, reset counters (P1) |
| Tools | Diagnostics dump (P14), 8-item self test (P13), backup download (P9), settings export/import (N6, Q4), CSV export (M10), custom hotkeys (M11), multi-language (N14 / P12), light/dark theme (P11) |
| Engineering | Tab instance lock (P5), Worker timer to avoid background throttling (P6), single ticker (P7), persistent log (P8), route watch (P16), version check (P10), multi-tab sync via BroadcastChannel (Q5), quota prediction (Q7), failure reason (Q8), event notifications (Q9), webhook push (Q18) |

> It only **observes** socket `c` packets (`S.gameSent`). It never forges `seq`/`VP` and never runs multiple accounts in parallel.

## Desktop app (Windows, no browser needed)

From **v11.3** there is an Electron desktop build (`app/`): download `Claim Country Helper Setup x.y.z.exe` from the [latest release](https://github.com/js0935/claimcountry-helper/releases/latest). It embeds the game page and injects the very same `cc-helper.user.js`, so every helper feature works.

| Feature | Notes |
|---|---|
| No browser needed | The window is the game page; the helper is injected automatically |
| Tray resident | Closing the window only hides it; tray menu: show / start-stop (F4) / defend-only (F8) / profiles / mini widget / emergency stop / quit |
| Live status | Tray tooltip + menu show running state, hourly count, hold %, your country (updated every 5 s) |
| Global hotkeys | `F4` start/stop, `F8` toggle defend-only (works while hidden) |
| Mini widget | 230×72 always-on-top frameless window showing status; double-click opens the main window |
| Auto update | `electron-updater` with the release `latest.yml` |
| Others | Start with Windows (`--hidden`), keep screen awake (`powerSaveBlocker`), no background throttling, offline retry page, zoom, 4-language menus, remembers window bounds |

See [`docs/APP.md`](docs/APP.md) (Traditional Chinese) for details.

## Recent additions (v10.7 – v11.8)

- **v10.7** Y18 `myName` parsing so "defend own country first" (N8) really works
- **v10.8** Y19 auto-join help only clicks the help JOIN button, not the SHARE button
- **v10.9** Y20 auto defend home, Y21 keep screen awake (Screen Wake Lock)
- **v11.0** Z1–Z15: auto call for help, webhook keyword filter, success-rate sparkline, target switch log, 5 presets, alien countdown, Turnstile banner, dynamic cap pacing, 168 h history, long-press defend-only, richer popup
- **v11.1** Z2 panel UI localization (en / ja / ko)
- **v11.2** Y22 version check via `GM_xmlhttpRequest` (fixes CSP console errors)
- **v11.3–v11.5** Y23 Electron desktop app (installer + portable, tray, power, auto-start, auto update)
- **v11.6** AA1–AA16: tray live status, global hotkeys, auto update, localized menus, tray icons, offline page, zoom, history line chart, country allow/deny lists, Discord embed / ntfy notifications, ja/ko UI, Gaussian anti-detection, nation list panel, smart schedule, event replay, mock + Playwright smoke test
- **v11.7** AB1–AB8: tray start/stop + defend toggle, mini widget, multi profiles, daily totals, notification levels, window bounds memory, stats additions, CSV events
- **v11.8** AC1–AC6: tray profile switcher, mini widget position memory + double-click to show window, emergency stop, env info in logs/diagnostics, synced translations

> 📖 **Full manual (Traditional Chinese)**: [`README.md`](README.md) — feature matrix, panel reference, game rules (quota / capture / Frenzy / why codes), strategy, FAQ, project layout, dev & tests, changelog.

## Files

| File | Description |
|---|---|
| `cc-helper.user.js` | Main userscript (Tampermonkey / DevTools console) |
| `extension/` | Chrome MV3 extension (`manifest.json`, `content.js`, `background.js`, `options.html`, `_locales/`, icons) |
| `tests/smoke-test.js` | 8-check smoke test, paste into the game page console |
| `tests/static-check.js` | 55 static checks, runs in CI without a browser |
| `tests/mock.html` | Local mock page (fake claim button, protection countdown, alien overlay) |
| `docs/USAGE.md` | Usage guide (Traditional Chinese) |

## Install

- **Tampermonkey**: create a new script → paste `cc-helper.user.js` → open `https://claimcountry.world/`
- **Chrome extension**: `chrome://extensions` → Developer mode → Load unpacked → select `extension/`
  - Click the toolbar icon to open `https://claimcountry.world/`
  - Right-click the icon for "Open site" / "Open GitHub"
  - Options page: links, webhook URL, settings JSON
- **DevTools**: F12 → Console → paste the script → Enter

## Hotkeys

| Key | Action |
|---|---|
| `F4` | Start / stop |
| `F8` | Pause / resume |
| `F9` | Toggle "auto join help" |

## Storage

All settings live in `localStorage` with prefix `c c h:` (with spaces): `stats`, `hourly`, `daily`, `hist`, `log`, `schema`, `inst`, `cps`, `autoJoin`, `alienMode`, `alienPause`, `webhook`, `src` …

## Tests

```bash
node tests/static-check.js   # static checks (CI)
node tests/dom-test.js       # jsdom end-to-end test against tests/mock.html
```

## Notes

- The helper mimics human clicking to reduce anti-bot signals, but it does **not** guarantee you won't get flagged.
- The 150/hour and 500/day guards mirror the game's own rules; they are not enforced by the game client.
- If the game updates its DOM (`button.claim` / `div.lrow` / `.alien-ov` …), the helper may stop working — check the panel's "診斷" output.

## License

MIT
