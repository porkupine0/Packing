# Pack List

A phone-first packing checklist for 3–4 day work trips. `SPEC.md` is the full brief; read it before changing rules or data.
Its Amendment 1 (at the end) overrides anything above it: bags are a question, adding asks "just this trip or every
trip?", and chat D owns destination and weather. Amendment 2 (after it) overrides both: work tech, kits, scheduled
counts, the setup code and chat F's suggestions. Amendment 3 adds moving items into and out of the pack-last
group. Amendment 4 adds the trip type, the optional planning quiz (chat Q) and the big suggestions catalog
(chat F2). Amendment 5 makes the purpose Business / Leisure / Both, rewrites the question table (skiing and
snowboarding, days on the mountain), and adds scaled suggestion counts. Amendment 6 adds the Men's / Women's
profile (`HER_RULES`, About-you answers, her trip questions) and "Beach or cruise?" with its follow-ups.
**Her profile:** the women's list is generic. Never put a real person's name or own items in the repo, a commit or a
test. The period and nursing questions are optional; their answers stay on the phone.
**Privacy (hard rule):** the owner's own medicine and supplement list lives only on their phone (it arrives as a
setup code): never put its items, doses or schedules in the repo or a commit message, and never word anything as the
owner's own medicine. The one exception (owner's choice, Amendment 4): the `SUGGESTIONS` catalog may name common
over-the-counter products as generic suggestions, e.g. "Pain reliever (ibuprofen or naproxen)". Never a
prescription drug. Tests use made-up names such as "Allergy spray", "Weekly dose" or "Daily packs".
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
`/* ==== D: weather styles ==== */`, `/* ==== F: suggestions styles ==== */`, `/* ==== Q: quiz styles ==== */`.
JS, in this order: `// ==== A: core ====`, `// ==== B: trips ====`, `// ==== C: notes ====`, `// ==== D: weather ====`,
`// ==== F: suggestions ====`, `// ==== Q: quiz ====`, `// ==== boot ====`.
Keep the markers exactly, and the 3 padding lines between sections. Each chat edits only its own sections.

Inside A: master list `RULES` → helpers → dates → state and `migrate()` → `cleanState()` → `save()`/`loadState()`
→ `buildList()` → drafts (`makeDraft`, `openNewTrip`, `commitDraft`) → router and events → shared markup
(`topbar`, `stepper`, `seg`, `progressBar`) → new-trip screen → checklist → settings → setup code → test helpers.
B holds `SCREENS.home`, `tripActionsB(trip)`, `copyTrip(id)`. C holds `tripActionsC(trip)`, `suggestionsHtml(draft)`,
`settingsExtrasC()`. D holds `weatherHtml(draft)` (top of the Weather question) and `weatherCardHtml(trip)` (checklist,
under the header). F holds `suggestedHtml(trip, list)` (A renders it on the checklist above Removed). Q holds `QUIZ`, `q_visible(trip)`
and `quizCardHtml(trip)` (A renders it on the checklist under D's weather card). Boot loads state and does the first
`render()` after B, C, D, F and Q have registered.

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
- Every data field is defined in `migrate()`; a new one must be optional, defaulted there and cleaned in
  `cleanState()`. Amendment 2 added: Extra `kit` (null), `schedule` (null), `spare` (0); trip `suggestSkipped` ([]);
  standing `never` ([], in `state.standing` and in each trip's snapshot). Amendment 3 added `overlay.last` and
  `standing.last` (`{}`, values `'in'`/`'out'`, in `state.standing` and each trip's snapshot). Amendment 4 added
  `answers.tripType` (`'work'`, left out of the save when work), `trip.quiz` and `draft.quiz` (`{}`), and the
  forecast's per-day `uv` and `elev` (kept only when they are numbers). Amendment 6 added `state.profile` (`'him'` or
  `'her'`; absent until chosen, read as him) and `state.me` (About-you answers, `me_` keys; `{}`). `tests/fixtures/save-v1.json` is a real save from the v1 build; it must keep loading and
  must save back byte-for-byte equal (`cleanState(migrate(v1)) = v1`).
- **Never store the built list.** `buildList(trip)`: rules → `trip.standing` (remove, delta, add, last) →
  `trip.overlay` (counts, removed, extras, bags, last) → drop zero counts → groups (pack-last, toiletry kit, meds kit,
  then one per bag taken) plus `removed`. Built items carry `kit` and `scheduleLabel` (null unless scheduled), and
  `last` with `lastHome` (without this trip's move) and `lastDefault` (the item's own rule).
- Item ids are stable forever. Never rename one; add a new id.
- **Profile (Amendment 6):** `buildList` uses `HER_RULES` instead of `RULES` when the profile is her. `whoOf()` gives
  `{ her, me }`; `buildList`, `f_ctx` and `q_base` read it, never a rule. A rule's `c` has `her` and `q` (About-you
  answers plus `q_answers(trip)`); read answers only with `ruleIs(c, key, opt)`. A `HER_RULES` id is shared with `RULES`
  only for the same item with the same name. An answer may add a row to her list without a tap (SPEC H3). With no
  profile or him, every list must stay exactly as it was. Her rows count through small helpers just above `HER_RULES`
  (`wearDressed`, `cruiseFormals`, `cocktailDresses`, `dressyShoes`, …; SPEC H10); `dressyPlanned(c)` is the one
  "something dressy" rule that the questions and the rows share.
- Trip purpose (`TRIP_TYPES`: work "Business", leisure, both; Amendment 5), asked first on the new-trip screen.
  `hasWork(a)` is true for Business and Both. On Leisure trips the work-days question is hidden and `c.work` is false,
  which leaves out work-shirts, computer, mouse, charger, headset and business-cards. `workDays` is kept. Saved
  `personal`/`vacation` read as leisure (a vacation also gets `quiz.kind = ['vacation']`).
- Bags: `answers.bags` is a non-empty subset of `checked`, `carryon`, `backpack`. A rule's `order` is a bag preference
  (`CLOTHES`, `TECH`, or a function of `c` such as `WORK_TECH`: computer, mouse, charger and headset go in the carry-on
  when a checked bag is taken, else the backpack); an item goes to the first bag the trip takes. Extras prefer their
  own `bag`, then fall back through their kit's order (`KIT_ORDER`), or else their class order. `overlay.bags[id]`
  moves an item while that bag is taken. One group per bag taken, even if empty. Old saves' `'suitcase'` bag reads
  as `'carryon'`.
- **Kits** (`KITS`: `toiletry` "Toiletry bag", `meds` "Medicine & supplements") are a flag on an item, never a bag
  value: bags, the add form's bag picker, the move tweak, notes and `migrateBag` know only the three bags. Kit items
  leave their bag group for the kit's group, each row tagged with its bag. Toiletry uses CLOTHES order, meds TECH.
  The toiletry group always shows; the meds group only when it has items. `last` beats `kit`. The rule `toiletries`
  is now "Toiletry bag" (still pack-last). "+ Add item" in a kit group makes an Extra with that `kit`. A kit item
  with no bag defaults to its kit's first bag (meds → backpack, toiletry → checked).
- **Schedules** (Extras only): `schedule: [{ at: 'morning'|'evening', days: null | [0..6] }]` (0 = Sunday, null =
  every day), `spare` int. Evenings away = leave day … day before return; mornings away = day after leaving … return
  day. Count = matching times × `count` + `spare`; nothing matching → 0 (spare too), so the item is left out. The row
  shows `scheduleLabel`, e.g. "Wed evening, Sun morning" or "2 each · Sun, Mon, Tue mornings + 1 spare". A scheduled
  trip extra's count step writes `overlay.counts` (its own `count` is per dose).
- **Setup code** (Settings): `'PL1.' + base64url(UTF-8 JSON { "v": 1, "items": [Extra, ...] })`, unpadded.
  `makeSetupCode(items)` / `readSetupCode(text)` (items or null; whitespace ignored). Each item passes
  `migrateExtra`; an id is kept if it matches `/^x-[a-z0-9-]{1,40}$/`, else a new one is made; at most 100 items.
  Add them merges (Restore still replaces): `state.standing.add` (ids already there skipped) and the `standing.add`
  snapshot of every trip with `end >= todayStr()`. A bad code shows "That code didn't work" and changes nothing.
- "+ Add item": Just this trip → `trip.overlay.extras`; Every trip → the same Extra in `state.standing.add` and in
  this trip's `trip.standing.add`.
- Pack last (Amendment 3): the edit panel's **Pack** control ("With the bags" / "After the gym" or "Morning of") asks
  Just this trip → `overlay.last[id]`, or Every trip → `state.standing.last[id]` and the trip's snapshot (overlay entry
  dropped). An entry equal to what the item would do anyway is deleted, not stored. A trip extra moves without asking.
  After a just-this-trip move, "Make it every trip" (`lastEvery`) promotes it in one tap.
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
- Copy goes through `openNewTrip`: it carries name, answers (bags too), overlay (counts, removed, extras, bags, last), place and
  `copiedFrom`; never dates, ticks, notes or forecast.
- Repack ticks live in `trip.repacked`. Groups follow the built list's groups (kits first, then the trip's bags; empty
  ones left out), consumables are skipped, and the last-things group comes at the end. Kit and last rows show their bag.

## C: notes (after-trip notes, suggestions, standing list)
- C owns `SCREENS.notes`, `SCREENS.standing`, `notesUi` (screen-only), and actions prefixed `note*`, `sug*`, `undo*`.
- The "How did packing go?" card shows on or after the return date. Done sets `notes.doneAt`.
- Suggestions show on new trips only (`draft.editingTripId` null), newest notes first. A "didn't need" note is offered
  only when the item is on the draft's built list; otherwise it stays unhandled for later. Matching notes from several
  trips show once, and any choice marks them all handled.
- Skip / Add write to `state.draft`; Always skip / Always add write to `state.standing` only. Never to an existing trip.
- The Standing changes list (Settings) undoes `state.standing` entries (add, remove, last, and F's never); existing
  trips keep their snapshot.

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

## F: suggestions (Amendment 2, B5)
- F owns the `F` CSS and JS sections and `// ==== F tests ====`; prefix `f_`. Data: `trip.suggestSkipped` and
  `state.standing.never` (both string keys). Screen-only memory is `f_ui`; helpers `f_list`, `f_html`, `f_extra`,
  `f_never`, `f_neverHtml`; actions `fToggle`, `fAdd`, `fAddSave`, `fSkip`, `fNever`, `fUndoNever`.
- `SUGGESTIONS` is the catalog: `{ key, name, kit?|order, when(ctx), why }`, keys in kebab-case. Never put a medicine
  name in it. The section is collapsed by default, hidden when empty, and its toggle uses `.f-toggle`.
- Add opens Just this trip / Every trip (Every trip writes both standing copies, with duplicate guards). Skip is this
  trip only. Don't suggest again goes to `state.standing.never` and is undone from C's Standing changes list, where F
  added a marked block (`f_neverHtml()`, and `standingCountC()` counts never entries).
- An added suggestion becomes an Extra with id `'r-' + key`; hidden when that id is on the trip (built list or
  Removed), when the key is in `trip.suggestSkipped`, or in `state.standing.never`. F adds no fields.

## Q: planning quiz (Amendment 4, E3)
- `QUIZ` is pinned by SPEC (Amendment 5, G2): reword text and labels freely, but never change a key or an option key
  (the catalog and the owner's saved answers use them). `show(c)` gets `q_base(trip, q)` = `{ a, type, work, leisure,
  q, nights, place, fc, elev, months }`; `only` options are exclusive. `skidays` option keys are digits; a one-choice question with all-digit keys shows as one row of number buttons (`q_compact`).
- Answers live in `trip.quiz` (`{ key: option | [options] }`, unanswered = absent). Copy carries them (not `nocopy`
  ones: `q_copyable`). Read them through `q_answers(trip)`: only visible questions and known options count.
- Amendment 6: `QUIZ` rows may have `part: 'me'` (About you: `me_` keys, asked once, saved in `state.me`, never in a
  trip's quiz; `q_me()` gives the ones that count), `optional` (left out of k of N) and `nocopy`. `q_base` adds `her` and
  `me`. A `show(c)` reads answers only, never the built list. `sea` (beach, cruise, both, no) is asked on every trip; its
  follow-ups are beachdays, beachsetup, beachact, portdays, excursions, cabin, formal, embark. Her trip questions:
  workwear, occasion, heels, underlayers, period. Hooks: `q_settingsHtml()` (Settings) and `q_homeHtml()` (home).
- About you (chat AY): `SCREENS.aboutYou` with `ay_ui`, the `ay*` actions, `ACTIONS.qProfile`; `q_stepHtml` and
  `q_toggle` are shared with the trip quiz. It resumes at the first unanswered question after a reload.
- Results come from F's `f_quizMatches(trip)` and are added with `f_addMany(trip, keys)` (this trip only).
- Screen-only state is `q_ui` (`{ tripId, step, ticks }`; ticks store the unticked rows). Actions: `qStart`, `qPick`,
  `qSkip`, `qBack`, `qTick`, `qAdd`, `qDone` (the top bar's "List"). Continue starts at the first unanswered visible
  question; Start and Retake at question 1 with saved answers shown. Skip and Next never change an answer; tapping a
  one-choice question's selected option clears it. A reload mid-quiz lands on question 1. Results group by `CATS`
  order, with an unknown `cat` in a final "Other" group. Q's tests install their own small catalog.

## F2: the catalog (Amendment 4, E4)
- Entries `{ key, name, cat, kit? | order, when(c), why, quiz?, count? }`; `CATS` gives the category order. `c` adds
  `q`, `type`, `work`, `leisure`, `abroad`, `place`, `fc` (`dFacts(trip)`: hi, lo, pop, uv, elev or null) and `elev`
  (the forecast's elevation, even when its days miss the trip). Use `qIs(c, key, opt)`. `count(c)` (Amendment 5)
  scales how many to pack; `f_count(s, c)` clamps it to 1–30; "Every trip" saves 1. Snow: `f_ski`, `f_snowTime`,
  `f_skiDays`.
- The original 27 keys stay forever. A suggestion is hidden by its `r-` id, Skip, Never, or a live item with the same
  name (case-insensitive; removed items don't count).
- 166 entries in 22 categories (Amendment 5): forgot, travel, health, night, outdoors, water, cold, ski (skiing and
  snowboarding), high (altitude), work, abroad, stay, family, event, trip (city, parks and cruises), fitness, sleep,
  downtime, photos, clothes, toiletry, meds. Snow gear: `f_ski`, `f_snowTime`, `f_skiDays`, `f_ownGear`, `f_ownBoots`,
  `f_board`, `f_skis`, `f_carThere`. In
  the section an unknown `cat` falls back to `forgot`.
- `f_ctx(trip, list)` builds `c`; `f_hot`, `f_cold`, `f_rain` combine the weather answers with D's thresholds on `c.fc`.
  Bug spray: `bugs` yes, or an outdoors answer with a forecast high of 70°F or more. Altitude: `altitude` yes or
  `elev >= 1500`.
- An entry's `quiz` must list exactly the quiz keys its `when` reads, including through helpers and `c.abroad`
  (`intl`), and what `count` reads; a test enforces it. Every question and non-neutral option unlocks or rescales
  something. Keep it short when nothing is known: the calibration trip with no answers shows 17 suggestions (the test
  allows 25 for Business, Leisure and Both). Entries with `when: f_always`: sleepwear, laundry-bag, hand-sanitizer,
  floss, razor, band-aids, outlet-sweep; casual-shoes and belt (hidden by a live Belt) show on his profile only.
- Amendment 6: `c.her`; About-you answers are in `c.q` (list their `me_` keys in `quiz`). `hideIf: [ids]` hides an
  entry while a named base-list id or `'r-' + key` is live; use it rather than relying on a matching name. Beach and
  cruise read `sea` through `f_beach`, `f_cruise`, `f_sea`; `f_formalNights`. No `why` states a cruise line's or a
  place's rule as fact ("check your line"). An entry that reads a `me_` answer also needs a trip-level gate, and
  weather alone adds no new generic entry (SPEC H10). Beach and cruise counts: `f_beachDays`, `f_portDays`,
  `f_seaCount`. 226 entries after round 6.

## Tests
Shared helpers at the top of `tests/run.js`; in-page helpers `__reset()`, `__trip(partialAnswers, extra)` and
`__today('YYYY-MM-DD')`. Tests run at 390×844 in the America/Denver time zone and fail on any page or console error.
Sections `// ==== A tests ====`, `// ==== B tests ====`, `// ==== C tests ====`, `// ==== D tests ====`, `// ==== Q tests ====` (after F),
`// ==== F tests ====`; prefix constants `a_` / `b_` / `c_` / `d_` / `f_`. Amendment 2's tests sit at the end of A's
section. The golden test now also expects `headset` and the six toiletry-kit rules beyond the screenshot.
Amendment 6 sub-blocks: seams (end of A and of Q), her rules `h_` (end of A), her catalog `hc_` and beach and cruise
`bc_` (marked blocks in F), About you `ay_` (end of Q). Her golden trip is `h_`'s first test.
Check layout changes with Playwright screenshots at 390×844; don't commit screenshots.

## Amendment 7
Family members on a trip: SPEC Amendment 7 (I1–I11; I10 and I11 say what was built). The owner's records and lists stay exactly as they are; each person
on a trip has their own snapshot, overlay and packed counts, and the Shared tab has its own.
- `buildList(trip, tab)`: no tab is the owner, exactly as before. `tabRec(trip, tab)` is the only way to a tab's
  `overlay`, `packed` and `repacked` (the owner's is the trip itself). `whoOf(trip, tab)` is the only reader of profile,
  About-you, About-them and kid answers. People helpers and decisions: SPEC I10.
- Kid questions are `QUIZ` rows with `part: 'kid'` and `bands`, never in a trip's quiz; `kidCounted(saved, age)`.
- Owner-only, never on another tab: `OWNER_ONLY` rows, the meds kit, setup-code items, standing changes, notes,
  `period`, `me_nursing`. Check the owner's lists with `tests/snap.js` (header says how): 0 differ on both profiles.
- Screens: `SCREENS.person` + `ui.person`; About them = `aboutYou` with the person's id as `tripId`; `draftTrip(d)`;
  `ps_` helpers and actions. Kids' rows read `c.age` through `kidN`/`kidIf`. Suggestions read the party through
  `c.party` (`f_band`, `f_kd`, an entry's `kid` list); `shared: true` Adds go to Shared (`f_tab`, `f_rec`).
- Shared's meds kit is titled "First aid" (`SHARED_KITS`, `SHARED_FIRST_AID`). Another adult's own rows never hide
  the owner's suggestions; only a shared entry looks at every tab.

## Amendment 8 (in progress)
Round 8 is built over several nights from SPEC Amendment 8 (J1 roadmap, J2 pins, J3 common rules).
- X1: her first trip's defaults live in `firstAnswers(nights, her)` (only a new draft passes `her`; the `__trip` test
  helper keeps the plain answers). `f_diapers(c)` is the one diaper rule. `sarong` is hers only. `personAnswers` gives
  other tabs no dress nights on a Business trip. `tests/snap.js` sets `leaveDayWorkout: true` on its trips.
- Fixtures `save-r6.json` and `save-r7.json` (made-up names) are round 6 and round 7 saves; the `x_` tests load them.
- Owner-list snapshots compare against the baseline in J1 (after X1: its merge, where `sarong` left his list).
- K3: five `KID_RULES` rows read `kd_gender` (`k3Girl`); unanswered keeps today's list.
- T1: `f_ctx`/`f_list`/`suggestedHtml(trip, list, tab)`; no tab or 'me' is the old path. A person's context comes from
  `tabCtx` (`f_personCtx`); `f_personOk` gates entries (kid tab: `bands` must include `c.age`). Snapshots carry an
  optional `suggestSkipped`. Off the You tab: Add is one tap, this trip only; no Every trip, no "Don't suggest again".
- T2: kid entries carry `bands`. With a party a tagged entry leaves You and shows on each kid's tab in those bands
  (no party: on You from `who`, as before). On a kid's tab `c.kid` is set and `f_band`, `f_kd`, `f_diapers` (so
  `f_little`, `f_child`, `f_anyKid`) read that kid's `c.age`/`c.q`; `f_party(trip)` keeps `c.party` there for shared
  counts. Kids' swimwear: `kid-swimsuit` (girl), `kid-swim-trunks` (boy), `kid-swimwear` (unanswered, babies,
  toddlers). `kid-consent` is shared (one letter per family).
- T3: a Women's adult's snapshot has an optional `quiz` (HER_TRIP_KEYS only; never a kid; `period` never copied).
  `OWNER_QUIZ_KEYS` (A) are stripped from every person's `c.q`; `herTripAnswers(p, c)` is the one reader of her
  answers. View `herTrip` (card "Her trip questions" on her tab). `heat-patch` is the one meds row a person can get.
- `tests/fixtures/t3-before.json` is T3's matrix on the build just before T3 (T2's 56d0765); rebuild it the same way
  if a merge moves suggestions on purpose.
- S1: "Send this trip" (family trips) and Settings' "Open a trip someone sent" live in B's `s1_` block (`s1_file`,
  `s1_read`, `s1_import`, `SCREENS.sendTrip`; A's Settings calls `s1_settingsHtml()`). The file is
  `{ kind: 'pack-list-trip', v: 1, trip, people, shared? }`: answers and overlays, never built rows or ids. The
  trip-wide quiz is every trip question but `who`, `OWNER_QUIZ_KEYS` and `nocopy` ones. The place travels, the forecast
  never does. On import the chosen person's overlay becomes the trip's; a chosen Women's adult's own trip answers
  (never `period`) become the trip's quiz. With no work days of their own, a Business or Both trip opens as Leisure.
- Owner, Dec 13: with a leave-day workout the pack-last group is titled "Backpack/purse" (was "Pack after the gym").
  "Pack the morning you leave" and the Pack control's short label "After the gym" are unchanged.
