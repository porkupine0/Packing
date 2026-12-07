# Pack List

A phone-first packing checklist for 3–4 day work trips. `SPEC.md` is the full brief; read it before changing rules or data.
Its Amendment 1 (at the end) overrides anything above it: bags are a question, adding asks "just this trip or every
trip?", and chat D owns destination and weather.
Served by GitHub Pages from `main` at porkupine0.github.io/Packing/. No build step. The only network calls are D's
Open-Meteo city search and forecast (no key; the CC BY 4.0 credit must show wherever forecast data shows).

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
CSS: `/* ==== A: core styles ==== */`, `/* ==== B: trips styles ==== */`, `/* ==== C: notes styles ==== */`,
`/* ==== D: weather styles ==== */`.
JS, in this order: `// ==== A: core ====`, `// ==== B: trips ====`, `// ==== C: notes ====`, `// ==== D: weather ====`,
`// ==== boot ====`.
Keep the markers exactly, and the 3 padding lines between sections. Each chat edits only its own sections.

Inside A: master list `RULES` → helpers → dates → state and `migrate()` → `cleanState()` → `save()`/`loadState()`
→ `buildList()` → drafts (`makeDraft`, `openNewTrip`, `commitDraft`) → router and events → shared markup
(`topbar`, `stepper`, `seg`, `progressBar`) → new-trip screen → checklist → settings → test helpers.
B holds `SCREENS.home`, `tripActionsB(trip)`, `copyTrip(id)`. C holds `tripActionsC(trip)`, `suggestionsHtml(draft)`,
`settingsExtrasC()`. D holds `weatherHtml(draft)` (top of the Weather question) and `weatherCardHtml(trip)` (checklist,
under the header). Boot loads state and does the first `render()` after B, C and D have registered.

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
  (counts, removed, extras) → drop zero counts → groups (pack-last, then one per bag taken) plus `removed`.
- Item ids are stable forever. Never rename one; add a new id.
- Bags: `answers.bags` is a non-empty subset of `checked`, `carryon`, `backpack`. A rule's `order` is a bag preference
  (`CLOTHES` or `TECH`); an item goes to the first bag the trip takes. Extras prefer their own `bag`, then fall back
  through their class order. `overlay.bags[id]` moves an item while that bag is taken. One group per bag taken, even
  if empty. Old saves' `'suitcase'` bag reads as `'carryon'`.
- "+ Add item": Just this trip → `trip.overlay.extras`; Every trip → the same Extra in `state.standing.add` and in
  this trip's `trip.standing.add`.
- `place` and `forecast` (draft and trip) default to `null`; D fills them.
- Standing changes apply to future trips only: `state.standing` is deep-copied onto `trip.standing` when a trip is
  created, and `buildList` reads only that copy. `standing.delta` is applied but no UI writes it.
- Count overrides are absolute and only apply to items the rules include; an override shows "edited" with reset.
- A tick records how many were packed (`packed[id] = count`). If the count rises, the row shows "pack N more".
- Removed items are never hidden silently: they sit in the collapsed Removed section with "put back".
- The golden test (calibration trip) must never break.

## B: trips (home, copy, repack)
- B owns `SCREENS.home`, `SCREENS.repack`, the `b_` helpers (`b_split`, `b_isPast`, `b_repackGroups`), the
  module-level `b_menu` / `b_confirm`, and actions `tripMenu`, `deleteAsk`, `deleteGo`, `deleteCancel`, `openRepack`,
  `repackTick`.
- A trip whose return date is today or later is "coming up and now"; upcoming sorts soonest first, past most recent first.
- Copy goes through `openNewTrip`: it carries name, answers (bags too), overlay (counts, removed, extras, bags), place and
  `copiedFrom`; never dates, ticks, notes or forecast.
- Repack ticks live in `trip.repacked`. Groups follow the trip's bags (empty ones left out), consumables are skipped, and
  the last-things group comes at the end.

## C: notes (after-trip notes, suggestions, standing list)
- C owns `SCREENS.notes`, `SCREENS.standing`, `notesUi` (screen-only), and actions prefixed `note*`, `sug*`, `undo*`.
- The "How did packing go?" card shows on or after the return date. Done sets `notes.doneAt`.
- Suggestions show on new trips only (`draft.editingTripId` null), newest notes first. A "didn't need" note is offered
  only when the item is on the draft's built list; otherwise it stays unhandled for later. Matching notes from several
  trips show once, and any choice marks them all handled.
- Skip / Add write to `state.draft`; Always skip / Always add write to `state.standing` only. Never to an existing trip.
- The Standing changes list (Settings) undoes `state.standing` entries; existing trips keep their snapshot.

## D: weather (Open-Meteo)
- D owns `weatherHtml`, `weatherCardHtml`, the screen-only `dw` object, the once-per-page-load `d_autoTried` Set, and
  actions `dSearch`, `dPick`, `dClearPlace`, `dCheck`, `dRefresh`, `dOfferAdd`, `dOfferNo`.
- City search runs on a button or Enter only. A draft fetches only on "Check forecast"; the checklist card makes at
  most one automatic attempt per trip per page load, then only Refresh fetches.
- Fetch range: `max(start, today)` to `min(end, today + 15)`. A forecast whose days don't match is stale, and its
  suggestions are ignored. A result is dropped if the place or dates changed while it ran.
- Thresholds: cold = any low ≤ 40°F or high ≤ 50°F; hot = any high ≥ 85°F; rain = any precipitation chance ≥ 50%.
- A draft's forecast adds suggested chips (never removes one). An existing trip only gets offers; `declined` persists
  across refreshes, and a draft's "Check forecast" resets it.
- Tests stub both hosts with the real responses in `tests/fixtures/`; expected `Failed to load resource` console lines
  are filtered by `d_failed(errors)` in the tests that expect a failed request.

## Tests
Shared helpers at the top of `tests/run.js`; in-page helpers `__reset()`, `__trip(partialAnswers, extra)` and
`__today('YYYY-MM-DD')`. Tests run at 390×844 in the America/Denver time zone and fail on any page or console error.
Sections `// ==== A tests ====`, `// ==== B tests ====`, `// ==== C tests ====`, `// ==== D tests ====`; prefix
constants `b_` / `c_` / `d_`.
Check layout changes with Playwright screenshots at 390×844; don't commit screenshots.
