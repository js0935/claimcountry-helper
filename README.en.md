# claimcountry-helper

Auto-click helper for the browser game **Claim Your Country** (`https://claimcountry.world/`): works as a **Tampermonkey userscript** and as a **Chrome MV3 extension**. Current version **v8.2**.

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
