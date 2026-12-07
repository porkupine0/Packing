# Pack List

A phone-first packing checklist for 3–4 day work trips. `SPEC.md` is the full brief; read it before changing rules or data.
Served by GitHub Pages from `main` at porkupine0.github.io/Packing/. No build step, no external requests.

## Files
- `index.html`: the whole app (inline CSS and JS).
- `sw.js`: offline support (network-first page, cache-first files). Caches are named `pack-list-*`.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` (redraw with `NODE_PATH=$(npm root -g) node tools/make-icons.js`).
- `tests/run.js`: every test, in one Playwright/Chromium file.

## Commands
- Tests: `NODE_PATH=$(npm root -g) node tests/run.js` (one test: add part of its name as an argument).
  Prints `N passed, M failed` and exits non-zero on failure. Never run `playwright install`.
- Local server for the service worker: `npx http-server -p 8080` and open http://localhost:8080/.

## Section map
CSS: `/* ==== A: core styles ==== */`, `/* ==== B: trips styles ==== */`, `/* ==== C: notes styles ==== */`.
JS, in this order: `// ==== A: core ====`, `// ==== B: trips ====`, `// ==== C: notes ====`, `// ==== boot ====`.
Keep the markers exactly, and the 3 padding lines between sections. Each chat edits only its own sections.

Inside A: master list `RULES` → helpers → dates → state and `migrate()` → `cleanState()` → `save()`/`loadState()`
→ `buildList()` → drafts (`makeDraft`, `openNewTrip`, `commitDraft`) → router and events → shared markup
(`topbar`, `stepper`, `seg`, `progressBar`) → new-trip screen → checklist → settings → test helpers.
B holds `SCREENS.home`, `tripActionsB(trip)`, `copyTrip(id)`. C holds `tripActionsC(trip)`, `suggestionsHtml(draft)`,
`settingsExtrasC()`. Boot loads state and does the first `render()` after B and C have registered.

## How it works
- **Router:** `state.view = { name, tripId }`; `SCREENS[name]()` returns HTML. `go(name, tripId)` saves and renders.
- **Events:** one delegated listener each. `data-act` (+ `data-id`, `data-arg`) → `ACTIONS[name](el, event)` on click;
  `data-input` / `data-change` → `INPUTS[name](el, event)` on input / change; `data-enter="action"` runs an action on Enter.
  No inline handlers, no per-render listeners. `ui` holds screen-only memory that is never saved.
- **Clock:** `todayStr()` is the local `YYYY-MM-DD`, or `window.__TODAY` when a test sets it. Use it for everything
  date-relative. Parse dates with `parseDate()` (by parts), never `new Date('YYYY-MM-DD')`.

## Rules (SPEC §4)
- One localStorage key, `pack-list-v1`. Every key and cache name starts with `pack-list-` (other apps share the origin).
- `migrate(raw)` fills every optional field with its default; `cleanState()` drops empty and unknown fields before saving.
  A save that fails to parse is copied to `pack-list-v1-corrupt` and the app starts fresh with a banner.
  Restore keeps the old state in `pack-list-v1-before-restore`. Never change the save format in a way that could lose trips.
- Every data field is already defined in `migrate()`. Don't add fields.
- **Never store the built list.** `buildList(trip)`: rules → `trip.standing` (remove, delta, add) → `trip.overlay`
  (counts, removed, extras) → drop zero counts → groups (pack-last, Suitcase, Backpack) plus `removed`.
- Item ids are stable forever. Never rename one; add a new id.
- Standing changes apply to future trips only: `state.standing` is deep-copied onto `trip.standing` when a trip is
  created, and `buildList` reads only that copy. `standing.delta` is applied but no UI writes it.
- Count overrides are absolute and only apply to items the rules include; an override shows "edited" with reset.
- A tick records how many were packed (`packed[id] = count`). If the count rises, the row shows "pack N more".
- Removed items are never hidden silently: they sit in the collapsed Removed section with "put back".
- The golden test (calibration trip) must never break.

## Tests
Shared helpers at the top of `tests/run.js`; in-page helpers `__reset()`, `__trip(partialAnswers, extra)` and
`__today('YYYY-MM-DD')`. Tests run at 390×844 in the America/Denver time zone and fail on any page or console error.
Sections `// ==== A tests ====`, `// ==== B tests ====`, `// ==== C tests ====`; prefix constants `b_` / `c_`.
Check layout changes with Playwright screenshots at 390×844; don't commit screenshots.
