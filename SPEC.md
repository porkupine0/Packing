# Pack List: build spec

A phone-first packing checklist for 3–4 day work trips. You enter the travel dates and answer a few questions, and the app produces a checklist to tick off. One `index.html` and one `sw.js`, data saved on the phone, served by GitHub Pages from `main`, the same as the owner's other apps (porkupine0/Golf-Score, porkupine0/Workout-).

Three chats build it. **A (Core)** goes first. **B (Trips)** and **C (Notes)** start from A's pushed branch and run in parallel. Each touches only its own marked sections.

---

## 1. The owner's list (source of truth, verbatim from their phone note)

Bag 1 (name cut off in the screenshot; called **Suitcase** here, see Assumptions):
3 gym shirts · 3 gym shirts *(listed twice; treated as 3 gym shorts)* · Gym shoes · 6 socks · 6 underwear · 3 Merrill shirts · 3 casual shirts · 1 dress pants · 1 dress jacket · 1 jeans · 1 hat · Toiletries (after gym tomorrow)

**Backpack:**
iPad (after gym) · Charging station (after gym) · AirPods (after gym) · Computer · Mouse · Charger · Portable charger · Devotional book · Business cards · Snacks · Charging cable usb-c

That list was for a **calibration trip** of 3 nights, 3 work days and 3 workouts there. They worked out at home the morning they left and had 1 dress-up night at Business level. They drove (assumed; driving adds nothing). The real dates are not recorded here because the repo is public. Tests use 2027-01-30 → 2027-02-02, which crosses a month end.

## 2. Accepted defaults (the owner replied "defaults" to all ten questions)

- Merrill shirts are the daytime work shirt, one per work day. The travel-day outfit is worn, not packed.
- Socks and underwear: 1 per packed day plus 1 per workout. No spares. One pair of jeans per trip.
- Dress-up levels: **Casual** adds nothing (jeans + casual shirt are already packed). **Business casual** adds dress pants. **Business** adds dress pants, dress jacket, dress shoes and a belt. Pants, jacket, shoes and belt are 1 per trip however many nights, and the shirt that night is that day's Merrill shirt.
- Other questions asked each trip: getting there (Drive / Fly) and weather (any of Cold, Rain, Hot; none means mild).
- Workouts away: hotel gym only.
- Editing: fixed rules plus per-trip tweaks (change a count, remove an item, add a one-off item). No master-list editor; the standing changes in §6 C are the only lasting edits.
- Phone only, saved on the phone, with backup export and restore.
- Name: **Pack List**. Repo: `porkupine0/Packing` (served at porkupine0.github.io/Packing/).
- All five extras are in scope now: the pack-after-gym group, a repack pass before checkout, copying a past trip, after-trip notes that adjust the next trip, and weather as a question.

### Assumptions to confirm with the owner (no default was given)
1. The first bag is called **Suitcase**.
2. The second "3 gym shirts" was meant to be **3 gym shorts**.
3. The list ends at "Charging cable usb-c".

## 3. Rules (A implements; this table is the master list)

`nights` = return date − leave date, in days. `packedDays` = `nights` (the leave-day outfit is worn). `a` = the trip's answers.

| id | Name shown | Bag | Count | Flags |
|---|---|---|---|---|
| gym-shirts | Gym shirts | suitcase | a.workoutsThere | |
| gym-shorts | Gym shorts | suitcase | a.workoutsThere | |
| gym-shoes | Gym shoes | suitcase | workoutsThere > 0 ? 1 : 0 | |
| socks | Socks | suitcase | packedDays + workoutsThere | |
| underwear | Underwear | suitcase | packedDays + workoutsThere | |
| work-shirts | Merrill shirts | suitcase | a.workDays | |
| casual-shirts | Casual shirts | suitcase | nights | |
| dress-pants | Dress pants | suitcase | any night at Business casual or Business ? 1 : 0 | |
| dress-jacket | Dress jacket | suitcase | any night at Business ? 1 : 0 | |
| dress-shoes | Dress shoes | suitcase | any night at Business ? 1 : 0 | beyond screenshot |
| belt | Belt | suitcase | any night at Business ? 1 : 0 | beyond screenshot |
| jeans | Jeans | suitcase | 1 | |
| hat | Hat | suitcase | 1 | |
| toiletries | Toiletries | suitcase | 1 | last |
| ipad | iPad | backpack | 1 | last |
| charging-station | Charging station | backpack | 1 | last |
| airpods | AirPods | backpack | 1 | last |
| computer | Computer | backpack | 1 | |
| mouse | Mouse | backpack | 1 | |
| charger | Charger | backpack | 1 | |
| portable-charger | Portable charger | backpack | 1 | |
| devotional | Devotional book | backpack | 1 | |
| business-cards | Business cards | backpack | 1 | |
| snacks | Snacks | backpack | 1 | consumable |
| usb-c-cable | Charging cable (USB-C) | backpack | 1 | |
| liquids-bag | Quart bag for liquids | suitcase | transport = fly ? 1 : 0 | |
| warm-jacket | Warm jacket | suitcase | weather has cold ? 1 : 0 | |
| gloves | Gloves | suitcase | weather has cold ? 1 : 0 | |
| umbrella | Umbrella | backpack | weather has rain ? 1 : 0 | |
| sunglasses | Sunglasses | backpack | weather has hot ? 1 : 0 | |

- Items with a count of 0 are left out of the list (they are not "removed").
- Item ids are stable forever. Ticks, overlays, notes and standing changes are keyed by id. Never rename an id. Add new ids instead.
- Rows show the count before the name when the item can be more than 1 (for example "6 Socks"), and the name alone otherwise.
- **Pack-last group:** items flagged `last` leave their bag section and appear in a group at the top of the list, each labelled with its bag. The group is titled **"Pack after the gym"** when `a.leaveDayWorkout` is true, and **"Pack the morning you leave"** otherwise.
- `consumable` items are skipped by the repack pass.

### Golden test (A writes it; nothing may break it)
With the calibration answers (`start:'2027-01-30', end:'2027-02-02', workDays:3, workoutsThere:3, leaveDayWorkout:true, dressNights:['business'], transport:'drive', weather:[]`) the built list must be exactly:
- **Pack after the gym:** Toiletries (Suitcase), iPad, Charging station, AirPods (Backpack)
- **Suitcase:** 3 Gym shirts, 3 Gym shorts, Gym shoes, 6 Socks, 6 Underwear, 3 Merrill shirts, 3 Casual shirts, Dress pants, Dress jacket, Dress shoes, Belt, Jeans, Hat
- **Backpack:** Computer, Mouse, Charger, Portable charger, Devotional book, Business cards, Snacks, Charging cable (USB-C)

The test asserts every id, count and group, and that the only items beyond the screenshot are `dress-shoes` and `belt`. Add tests for each conditional row as well: fly, cold, rain, hot, Business casual only, no workouts, 0 nights, and the leave-day group title both ways.

## 4. Data (A defines every field below, including those only B and C use; B and C add none)

One localStorage key: **`pack-list-v1`**. Every storage key and cache name starts with `pack-list-`, because the owner's other apps share the same GitHub Pages origin.

```js
state = {
  v: 1,
  trips: [Trip],                      // newest first
  standing: { add: [Extra], remove: [itemId], delta: { [itemId]: int } },  // template for NEW trips (C builds the UI)
  draft: Draft|null,                  // the new-trip / edit-answers screen being filled in
  view: { name: 'home', tripId: null } // not essential; may be reset on load
}
Draft = { name, start, end, answers, overlay, copiedFrom, editingTripId /* null = new trip */ }
Trip = {
  id, created /* ms */, name /* optional, e.g. "Denver" */,
  start: 'YYYY-MM-DD', end: 'YYYY-MM-DD',
  answers: { workDays, workoutsThere, leaveDayWorkout, dressNights: ['casual'|'bizcasual'|'business', ...], transport: 'drive'|'fly', weather: ['cold'|'rain'|'hot', ...] },
  overlay: { counts: { [itemId]: int }, removed: [itemId], extras: [Extra] },   // per-trip tweaks
  packed:   { [itemId]: countPacked },   // ticked when packed[id] >= current count
  repacked: { [itemId]: countPacked },   // B: repack pass
  notes: { forgot: [{ id, text, bag, handled }], unneeded: [{ itemId, handled }], doneAt: ms|null },  // C
  copiedFrom: tripId|null,               // B
  standing: { add, remove, delta }       // snapshot of state.standing taken when the trip is created
}
Extra = { id /* 'x-' + random */, name, bag: 'suitcase'|'backpack', count, last: false, consumable: false }
```

- **Never store the built list.** `buildList(trip)` derives it every time: rules → `trip.standing` (remove, delta, add) → trip overlay (counts, removed, extras) → drop zero counts → group. It returns `{ groups: [{ key, title, items }], removed: [{ ...item, removedBy: 'trip'|'standing' }] }`.
- **Standing changes apply to future trips only.** When a trip is created from a draft, `state.standing` is deep-copied onto `trip.standing`, and `buildList` reads only that copy. So "Always skip" never changes a past trip, or one being packed or repacked. The UI says "applies to your next trips".
- **`standing.delta` is reserved.** No UI writes it in this version. `buildList` applies it, and A tests it once. C must not invent a UI for it.
- **Count overrides are absolute** (`overlay.counts[id] = 4`, not +1). An overridden row shows a small "edited" mark with **reset**, which deletes the override.
- **Ticks survive answer changes.** A tick records how many were packed. If a count rises after ticking, the row shows "pack 1 more" instead of a tick.
- **Removed items are never hidden silently.** They sit in a collapsed "Removed" section with "put back". A standing removal says "always skipped".
- **Saving and loading:**
  - `migrate(raw)` fills every optional field with its default, for each trip.
  - `cleanState()` drops empty or unknown fields before saving.
  - A save that fails to parse on load is copied to `pack-list-v1-corrupt`, and the app starts fresh with a banner.
  - Never change the save format in a way that could lose trips.
- **Dates:** parse `YYYY-MM-DD` by its parts (`new Date(y, m-1, d)`). Never use `new Date('2027-01-30')`, which reads it as UTC and can shift by a day. Display dates like "Tue Dec 8 – Fri Dec 11 · 3 nights".

## 5. Screens

### A (Core)
- **New trip / questions**, one screen and phone-sized, in this order:
  1. Where to? (optional)
  2. Leave date and return date (shows "3 nights")
  3. Work days there (stepper, defaults to nights)
  4. "Working out the morning you leave?" (yes/no)
  5. Workouts there (stepper)
  6. Dress-up nights (stepper, 0 to nights), with an attire picker for each night (Casual / Business casual / Business)
  7. Getting there (Drive / Fly)
  8. Weather (Cold / Rain / Hot, any or none)

  The screen edits `state.draft`. `openNewTrip(draft)` is the only way in: A's New trip button, A's Edit answers, B's Copy. It shows `suggestionsHtml(draft)` (C) above the button, only when `draft.editingTripId` is null. Then a **Make my list** button. On a new trip it creates the trip from the draft (snapshotting standing). On an edit it writes the answers back to that trip, keeping its ticks, overlay and standing snapshot. For a new trip, answers default to the most recent trip's answers, without its dates. For the very first trip the defaults are workouts = nights, leave-day workout yes, 0 dress nights, Drive, mild. An **Edit answers** link on the checklist reopens this screen for that trip.
- **Checklist:**
  - Header: trip name, dates and a progress bar ("18 of 27 packed").
  - Groups: pack-last first, then Suitcase, then Backpack. Each group header shows how many items are still unticked.
  - Rows are large tap targets. Tap toggles the tick. A small "edit" control opens the per-trip tweaks: count stepper, remove, and "add an item" (name, bag, count) at the end of each group.
  - A collapsed "Removed" section at the bottom.
- **Settings** (small gear): Back up (`navigator.share` with a file when available, else a download of `pack-list-backup-YYYY-MM-DD.json`) and Restore (file picker → parse → `migrate` → confirm → keep the old state in `pack-list-v1-before-restore`). Plus "about" with the app version.
- A minimal **home** screen (newest trip + "New trip"). B replaces it.

### B (Trips)
- **Home / trips list:** "Coming up and now" and "Past" sections. Each card shows name, dates, nights and "12 of 27 packed". Tap opens the trip. Swipe or a ⋯ menu gives Copy and Delete (with confirm).
- **Copy a trip:** calls `openNewTrip({ answers, overlay (counts, removed, extras), copiedFrom })` with no dates, ticks or notes.
- **Repack pass** (button on the checklist: "Repack before checkout"): the same built list with a separate tick map (`trip.repacked`). It skips `consumable` items, puts `last` items in "Last things before you leave the room", and has its own progress bar.

### C (Notes)
- **After-trip notes:** on or after the return date the checklist shows a "How did packing go?" card. Its screen lists the trip's items, each with a "didn't need" toggle, plus "Forgot something?" (text + bag). Saved in `trip.notes`, with `doneAt` set.
- **Suggestions on the next new-trip screen:** from unhandled notes of past trips, newest first.
  - Didn't need X → "Skip X this time?" with **Skip** (`draft.overlay.removed`), **Always skip** (`state.standing.remove`, so the draft picks it up at creation) and **Keep**.
  - Forgot Y → "Add Y?" with **Add** (`draft.overlay.extras`), **Always add** (`state.standing.add`) and **No**.
  - Shown only on new trips (`draft.editingTripId` null), never on Edit answers.
  - Every choice marks the note `handled`. Nothing is ever dropped without a tap.
- **Standing changes** list in Settings, each with "undo".

## 6. File layout and seams (so B and C merge cleanly)

- `index.html`: inline CSS and JS, normal-length lines (wrap at ~120 chars), no build step, no external requests (system font stack). Dark theme with one accent colour, matching the feel of the owner's other apps.
- Section markers that B and C keep exactly:
  - In CSS: `/* ==== A: core styles ==== */`, `/* ==== B: trips styles ==== */`, `/* ==== C: notes styles ==== */`
  - In JS: `// ==== A: core ====`, `// ==== B: trips ====`, `// ==== C: notes ====`
- **Router:** `state.view = { name, tripId }`, and a `SCREENS` object mapping names to render functions. A registers `home`, `newTrip`, `trip`, `settings`. B registers `repack` and replaces `home`. C registers `notes` and `standing`.
- **Clicks:** one delegated listener on `document` reads `data-act` (and `data-id`, `data-arg`) and calls `ACTIONS[name](el, event)`. Each section registers its own `ACTIONS.*`. There are no inline `onclick` handlers and no per-render listeners.
- **Boot:** loading state and the first `render()` happen in a final `// ==== boot ====` section placed after the C section, so B's and C's registrations exist before the first render.
- **Clock:** `todayStr()` returns the local `YYYY-MM-DD`, unless `window.__TODAY` is set (tests set it). Everything date-relative uses it: upcoming vs past, the notes card, defaults.
- **Padding:** leave 3 blank comment lines (`//`) between sections, so edits at the end of one section don't touch the next.
- **Hooks A creates as stubs in the B and C sections** (B and C fill them in; A calls them):
  - B: `SCREENS.home` (minimal), `tripActionsB(trip)` → `''`, `copyTrip(id)` → no-op.
  - C: `tripActionsC(trip)` → `''`, `suggestionsHtml(draft)` → `''`, `settingsExtrasC()` → `''`.
  - Standing changes are *applied* in A's `buildList` and tested in A. C only creates and undoes them.
- `tests/run.js`: one Playwright/Chromium file. A's tests call `buildList`, `migrate` and the like directly, and assert nothing about B's or C's stubs (B replaces home). A puts shared helpers at the top, available in-page: `__reset()` (empty state), `__trip(partialAnswers, extra)` (creates a trip through the same path as Make my list) and `__today('YYYY-MM-DD')`. It loads `index.html` over `file://` at 390×844, fails on any `pageerror`, and prints `N passed, M failed`, exiting non-zero on failure. It has sections `// ==== A tests ====`, `// ==== B tests ====` and `// ==== C tests ====`. It is all one scope, so prefix your constants (`b_`, `c_`).
- Run tests with `NODE_PATH=$(npm root -g) node tests/run.js`. Playwright and Chromium are pre-installed. Never run `playwright install`.
- `sw.js`: copy the offline pattern of the owner's other apps, with `PREFIX = "pack-list-"`.
- Also `manifest.webmanifest` (name "Pack List", `start_url ./`, standalone), `icon-192.png` and `icon-512.png` (A draws a simple suitcase-check icon on a canvas in Playwright and saves the PNGs), and `CLAUDE.md` (commands, the rules in §4, the section map).
- The service worker registers only on http(s), so tests over `file://` skip it.

## 7. Done means
- All tests pass, with no console errors at 390 px.
- You took screenshots of each screen you built at 390×844 with Playwright, looked at them and fixed what looked wrong. Don't commit the screenshots.
- You pushed only to your branch. Open no pull request and never touch `main`.

## Appendix: sw.js pattern (from porkupine0/Golf-Score; swap the prefix)

```js
// Offline support for this app: keeps the app itself on the phone, so it opens without internet. Your games and
// history are saved on the phone by the app; nothing passes through here.
const PREFIX = "pack-list-", SHELL = PREFIX + "shell-v1", FONTS = PREFIX + "fonts-v1";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(["./", "./index.html"].map(u => new Request(u, { cache:"reload" })))).then(() => self.skipWaiting()));
});
// only this app's old caches: other apps on this site keep theirs
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== SHELL && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// the page: the newest copy when online, the saved copy when offline or when the network is too slow (3.5 s)
function page(req){
  return new Promise(resolve => {
    let done = false;
    const saved = () => caches.match("./index.html", { cacheName:SHELL });
    const finish = r => { if (!done && r){ done = true; resolve(r); } };
    const timer = setTimeout(() => saved().then(finish), 3500);
    fetch(req).then(res => {
      if (res.ok){ const copy = res.clone(); caches.open(SHELL).then(c => c.put("./index.html", copy)); }
      clearTimeout(timer); finish(res);
    }).catch(() => { clearTimeout(timer); saved().then(r => finish(r || Response.error())); });
  });
}
// saved copy first, refreshed in the background
function fresh(req, name){
  return caches.open(name).then(c => c.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
}

self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate"){ e.respondWith(page(req)); return; }
  if (url.origin === location.origin){ if (url.pathname.startsWith(new URL("./", location).pathname)) e.respondWith(fresh(req, SHELL)); return; }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(fresh(req, FONTS));
});
```

---

## Amendment 1 (owner's answers on 2026-12-07; this overrides anything above it)

### A1. Bags are a question
- New answer **`answers.bags`**: a non-empty subset of `'checked' | 'carryon' | 'backpack'`, shown as "Checked suitcase", "Carry-on" and "Backpack".
  - First trip: `['carryon','backpack']` (the owner's usual setup). After that, the last trip's answer.
  - It is question 2 on the new-trip screen ("What are you taking?"), right after "Where to?".
- In the §3 table, **`bag` becomes a preference order.** Each item goes to the first bag in its order that the trip takes:
  - Clothes, shoes, toiletries, liquids bag, warm jacket and gloves: `['checked','carryon','backpack']`.
  - Former backpack items (tech, book, business cards, snacks, umbrella, sunglasses): `['backpack','carryon','checked']`.
- **Extras** (one-off or standing) keep `bag` as their preferred bag. If that bag isn't taken on a trip, they fall back through the same order as their class: checked or carry-on → the clothes order, backpack → the tech order. An item never disappears because its bag isn't taken.
- New per-trip tweak **"move to another bag"**: `trip.overlay.bags = { [itemId]: bag }`. It only offers bags the trip takes. If the bag is later untaken, the item falls back as above.
- Groups in order: pack-last, Checked suitcase, Carry-on, Backpack. Empty bag groups still show, with their "+ Add item" row.
- **Quart bag** rule changes to `transport === 'fly' && !bags.includes('checked') ? 1 : 0`. With a checked bag, toiletries ride in it.
- **Golden test:** `bags:['carryon','backpack']`. The "Suitcase" group is now **"Carry-on"**, and the pack-last labels read "(Carry-on)" / "(Backpack)". Add tests:
  - all three bags (clothes go to Checked, Carry-on is empty);
  - backpack only (everything goes to Backpack);
  - checked + backpack with flying (no quart bag);
  - a move tweak, and its fallback when the bag is untaken;
  - an extra whose bag isn't taken.
- The §4 Draft and Trip shapes gain `answers.bags` and `overlay.bags`. `migrate()` gives old trips `bags:['carryon','backpack']` and `overlay.bags:{}`.

### A2. Adding items is easy and asks "just this trip or every trip?"
- Every bag group ends with an always-visible **"+ Add item"** row (not hidden behind edit). Tapping it opens an inline form (name, count defaulting to 1, bag defaulting to that group) with two buttons: **Just this trip** and **Every trip**.
  - Just this trip → `trip.overlay.extras`.
  - Every trip → the same Extra (same id) goes into **both** `state.standing.add` (future trips) **and** this trip's `trip.standing.add` snapshot, so it shows on this trip now. A tests this.
- Removal stays as §4 says (per trip, with "put back"). C's "Always skip" is the only lasting removal.
- C's Standing changes list in Settings is where "every trip" items are seen and undone. Undo removes it from `state.standing` only, which affects future trips.

### A3. Destination and weather (a new chat **D** builds it; A only lays the seams)
- **Data:** `draft.place` and `trip.place` are `{ name, region, country, lat, lon } | null`, and `draft.forecast` and `trip.forecast` are `{ fetchedAt, days: [{ date, hi, lo, pop }], suggests: ['cold'|'rain'|'hot'], declined: ['cold'|'rain'|'hot'] } | null`. Both default to `null` in `migrate()`. B's copy carries `place` (not `forecast`).
- **Sections:** add `/* ==== D: weather styles ==== */`, `// ==== D: weather ====` (after C, before boot) and `// ==== D tests ====`.
- **Stubs in the D section:**
  - `weatherHtml(draft)` returns `''`. A renders it at the top of the Weather question block.
  - `weatherCardHtml(trip)` returns `''`. A renders it on the checklist, under the header.
- D's rules, for reference (D implements them; A doesn't):
  - The city search runs on a button.
  - Forecasts come from Open-Meteo, which needs no key. Thresholds: low ≤ 40°F or high ≤ 50°F on any day = cold; high ≥ 85°F = hot; precipitation probability ≥ 50% = rain.
  - A draft may pre-select the weather chips, with a visible "from the forecast" note. An existing trip only gets offers ("Rain now in the forecast. Add Umbrella?") and never has a manual choice overwritten.
  - More than 16 days out, the card says when the forecast opens, and the manual chips work as before.
  - A failed fetch blocks nothing.

### A4. B and C impacts
- **Copy (B)** carries `answers.bags`, `overlay.bags` and `place`.
- **Repack (B)** groups follow the trip's bags.

---

## Amendment 2 (owner's answers on 2026-12-07, after v1 went live; this overrides anything above it)

**Privacy rule (hard):** personal items the owner keeps private live **only on their phone**. No medicine, supplement or
drug name may appear anywhere in this repo: code, tests, fixtures, comments, SPEC, CLAUDE.md, commit messages. Tests
use made-up names such as "Allergy spray" or "Weekly dose". The owner gets their personal list as a setup code (B4).

### B1. Work tech goes in the carry-on when a bag is checked
- New item **`headset`** "Headset" (count 1).
- `computer`, `mouse`, `charger` and `headset` use a new order: when the trip takes a checked bag,
  `['carryon','backpack','checked']`; otherwise `['backpack','carryon','checked']` (so v1 lists are unchanged).
  Implement it so a rule's `order` can depend on the answers. Everything else keeps CLOTHES / TECH.

### B2. Kits: "Toiletry bag" and "Medicine & supplements"
- A kit is a **flag on an item** (`kit: 'toiletry' | 'meds'`), modelled like the pack-last group: kit items leave
  their bag section and show in the kit's group, each row tagged with the bag it resolves to. It is **not** a bag
  value: `answers.bags`, the add form's bag picker, the move tweak, repack (which groups by bag), notes and `migrateBag`
  keep exactly three bags.
- Group order: Pack after the gym, Toiletry bag, Medicine & supplements, then one group per bag taken. A kit group
  shows only when it has items, or when it's the toiletry kit (always shown, with "+ Add item").
- Toiletry kit items use CLOTHES order (they travel with the clothes). The meds kit uses TECH order, so by default it
  rides in the backpack, which stays with the owner even when a bag is checked.
- The rule `toiletries` keeps its id, is renamed **"Toiletry bag"**, and stays `last` (pack after the gym).
- New rules in the toiletry kit (all count 1 unless said):
  `deodorant` Deodorant, `toothpaste` Toothpaste, `toothbrush` Toothbrush, `hair-pomade` Hair pomade,
  `contacts` Contacts (pairs, multi: **mornings away + 1 spare**), `glasses` Glasses.
- "+ Add item" at the end of a kit group creates an Extra with that `kit`. Its bag picker still shows the trip's bags.

### B3. Scheduled counts (doses)
- Definitions (dates by parts): **evenings away** = each day from the leave day to the day before return;
  **mornings away** = each day from the day after leaving to the return day. A 3-night trip has 3 of each.
- Extra gains `schedule: null | [{ at: 'morning'|'evening', days: null | [0..6] }]` (0 = Sunday; `null` = every day)
  and `spare: int` (default 0). With a schedule, count = (matching mornings + matching evenings) × `count` + `spare`.
  Without one, count works as before.
- Built rows of a scheduled item show which days were counted, e.g. "2 · Wed evening, Sun morning", so a miscount is
  visible. A schedule that matches nothing gives count 0, so the item is left out like any zero-count item.
- Example (made-up): "Weekly dose" with
  `[{at:'evening',days:[3]},{at:'morning',days:[0]}]`, consumable. Wed→Sat: 1 (Wed evening). Sun→Wed: 0 (Sun morning
  is at home, Wed evening is at home). Sat→Mon: 1 (Sun morning). Tue→Thu: 1. Mon→next Mon: 2.
- Daily packs: `[{at:'morning',days:null}]` → one per morning away.

### B4. Setup code import (Settings)
- Settings gets **"Add items from a setup code"**: a text box to paste a code, then a preview ("Adds 10 every-trip
  items: …") and **Add them** / Cancel. It merges, unlike Restore (which still replaces):
  - items go into `state.standing.add` (skipping ids already there), and also into the `standing.add` snapshot of
    every trip that hasn't ended (`end >= todayStr()`), so a trip already made picks them up. The preview says so;
  - each item passes `migrateExtra`, so a bad field can't break state. A bad code shows "That code didn't work" and
    changes nothing.
- Code format: `PL1.` + base64url(UTF-8 JSON `{ "v": 1, "items": [Extra, ...] }`). Extra may carry `id` (keep it if it
  matches `/^x-[a-z0-9-]{1,40}$/`, else make a new one), `name`, `bag`, `count`, `kit`, `schedule`, `spare`,
  `consumable`, `last`. Write `makeSetupCode(items)` (used by tests and by the coordinator) and `readSetupCode(text)`.
  Tests use made-up items only.

### B5. Suggested items (chat F builds the UI; E lays the seams)
- A catalog `SUGGESTIONS` in F's section: generic items the owner may want, each `{ key, name, kit?|order, when(ctx),
  why }`. Nothing is added without a tap.
- On the checklist, one collapsed section "Suggested for this trip (N)" above Removed. Each row: name + why, **Add**
  (then **Just this trip** / **Every trip**, same as "+ Add item"), **Skip** (this trip only) and **Don't suggest
  again**.
- An added suggestion becomes an Extra with id `'r-' + key`. A suggestion is hidden when that id is already on the
  trip (built list or Removed), when the key is in `trip.suggestSkipped`, or in `state.standing.never`.
- "Don't suggest again" is undoable from the Standing changes list.
- Catalog (F may reword "why", not add medicine names): Sleepwear; Laundry bag; Swimsuit (hotel pool); Casual shoes;
  Belt (when no Business night); Lint roller and Travel steamer (dress-up nights); Work badge; Wallet and ID (flying);
  Laptop adapters; Pen and notebook; Water bottle (workouts); Earplugs and eye mask; Car charger and Phone mount
  (driving); Neck pillow (flying); Rain jacket (rain); Lip balm (cold, toiletry); Sunscreen (hot, toiletry);
  Hand sanitizer, Floss, Razor (toiletry); Nail clippers (4+ nights, toiletry); **Beard trimmer** (toiletry, the
  owner's "optional" item); Band-aids (meds kit); Travel sharps container (meds kit, when the meds kit has a scheduled
  item); Prescription labels (meds kit, flying with any meds-kit item).

### B6. Data (E defines all of it; F adds none)
- Extra: `kit` (null), `schedule` (null), `spare` (0). Trip: `suggestSkipped` ([]). Standing: `never` ([]).
  Draft: carries nothing new. All optional, defaulted in `migrate()`, cleaned in `cleanState()`, round-trip tested.
- Built items also carry `kit` and `scheduleLabel`.
- Sections: `/* ==== F: suggestions styles ==== */`, `// ==== F: suggestions ====` (after D, before boot),
  `// ==== F tests ====`. Stub `suggestedHtml(trip, list)` → `''`, rendered by A above the Removed section.

### B7. Tests E adds
- Golden test: the calibration list is still reproduced exactly; the items beyond the screenshot are now
  `dress-shoes`, `belt`, `headset` and the six toiletry-kit rules. Headset sits in Backpack with the default bags.
- All three bags: computer, mouse, charger, headset in Carry-on; clothes in Checked; meds kit tagged Backpack.
- Every B3 example, plus daily packs and a 0-count schedule.
- Setup code: round-trip, merge without duplicates, upcoming trips pick items up and ended trips don't, bad code
  changes nothing.
- **Old saves:** save the state produced by the live v1 build (main `b774f01`) after making a trip with ticks, a
  tweak, an every-trip item, notes and a forecast, as `tests/fixtures/save-v1.json`; the new build must load it with
  trips, ticks, overlay, standing and notes intact.

## Amendment 3 (owner's ask on 2026-12-07: "a way to move things to the pack tomorrow list"; overrides anything above it)

### C1. Move an item into or out of the pack-last group
- The pack-last group ("Pack after the gym" / "Pack the morning you leave") is the owner's "pack tomorrow" list.
  Any item can move into it or back out to its bag group: rules, every-trip items, trip extras, kit items (pack-last
  still beats a kit) and scheduled items, whose count and label don't change.
- Each row's edit panel has a **Pack** control, shown even when the trip takes one bag: "With the bags" or
  "After the gym" ("Morning of" when there is no leave-day workout).
- Picking the other side asks **Just this trip** / **Every trip**, like adding does. A trip's own extra only lives on
  that trip, so it moves without asking. Picking the current side again cancels the question. After a move the
  panel stays open where the item landed.
- After a just-this-trip move the panel shows "Moved for this trip only · Make it every trip"; the link turns the
  move into an every-trip one in one tap (not for a trip's own extra).
- Repack follows the built list (the last-things group comes at the end). Ticks are kept.

### C2. Data (all optional, defaulted in `migrate()`, cleaned in `cleanState()`)
- `overlay.last` and `standing.last` (in `state.standing` and in each trip's snapshot): `{ itemId: 'in' | 'out' }`.
  Strings, not booleans, so a move out of pack-last is plain to read in a save.
- `buildList`: an item's own `last` (rule or Extra), then the trip's standing snapshot, then the trip's overlay.
  Built items also carry `lastDefault` (own rule) and `lastHome` (with the snapshot, without the overlay).
- Just this trip writes `overlay.last`, and deletes the entry when it matches `lastHome`. Every trip writes
  `state.standing.last` and the trip's snapshot, deletes them when they match `lastDefault`, and drops the trip's
  overlay entry. Future trips only: existing trips keep their snapshot.
- Copy and Edit answers carry `overlay.last` with the rest of the overlay. Deleting a trip extra drops its entry;
  undoing an every-trip item drops its `standing.last` entry.
- The Standing changes screen lists `state.standing.last` under "Pack last" with undo, and counts it.
- `tests/fixtures/save-v1.json` still loads and saves back byte-for-byte equal.

## Amendment 4 (owner's answers on 2026-12-07; overrides anything above it)

The owner asked for (1) an optional planning quiz of 10–20 questions that helps decide what to bring, with different
questions for different kinds of trip, and (2) a comprehensive list of easily forgotten items, travel and plane
nice-to-haves, and situational items (after a night of drinking: hydration packets and a pain reliever; sunscreen or
bug spray when the place warrants it). Their answers: trips include free time on work trips, international trips, and
personal or vacation trips; the quiz ends on a results page with matches pre-ticked and one "Add to my list";
**common over-the-counter product names may appear in the public catalog**; go live on main after tests and sign-off.

### E1. Trip type (core, built by the coordinator before the chats start)
- `answers.tripType`: `'work'` (default) | `'personal'` | `'vacation'`, labels Work / Personal / Vacation
  (`TRIP_TYPES`). The new-trip screen asks it first ("What kind of trip?"). Missing in old saves means `'work'`, and
  `cleanTrip` leaves it out when it is `'work'` (so `save-v1.json` still saves back byte-for-byte).
- Not a work trip: the work-days question is hidden and `buildList` leaves out the work items: `work-shirts`,
  `computer`, `mouse`, `charger`, `headset`, `business-cards` (`c.work` false). `workDays` is kept, so switching back
  restores it. The answers summary starts with the type when it isn't Work and drops the work days.

### E2. Data (coordinator)
- `trip.quiz` and `draft.quiz`: `{ questionKey: optionKey | [optionKey, ...] }`, string values only. Unanswered means
  absent (unknown), never a default. Defaulted to `{}` in `migrate()`, dropped when empty. Copy carries it; a new trip
  starts with `{}`; Edit answers leaves it alone.
- Only answers that count are read: `q_answers(trip)` keeps answers to questions the trip sees now (walked in `QUIZ`
  order, so `bugs` follows `outdoors`) with known options. A hidden question's saved answer (`flight` after
  switching to Drive) stays saved but unlocks nothing. `c.q`, `f_quizMatches` and "k of N answered" all use it.
- Forecast: each day may carry `uv` (daily max UV index) and the forecast may carry `elev` (metres, from Open-Meteo's
  `elevation`). Both are kept only when they are numbers, so old forecasts save back unchanged. `dFacts(trip)` → null,
  or `{ hi, lo, pop, uv, elev }` over the forecast days inside the trip's dates (`uv`/`elev` null when unknown).
- Suggestions context (`f_list`'s `c`) gains: `q` (the trip's quiz), `type`, `work`, `abroad` (quiz `intl` is
  `yes`, or the place's country is not `HOME_COUNTRY`, 'United States'), `place`, `fc` (`dFacts(trip)`). Helper
  `qIs(c, key, opt)`: true when the answer is `opt` or an array holding it.

### E3. The quiz (chat Q)
- `QUIZ` (in the Q section, written by the coordinator; Q may reword labels but must not change keys or options):
  `{ key, text, kind: 'one'|'multi', options: { key: label }, only?: [exclusive option keys], show(c) }` where
  `c = { a: answers, type, q: answers so far, nights }`. With every condition met a trip type sees: work 16, personal 18,
  vacation 19 questions (10–20 always).
- Entry: a card on the checklist under the weather card (`quizCardHtml(trip)`): "Planning quiz · optional" with how
  many questions, and Start / Continue / Retake plus "k of N answered" once begun. The quiz is a screen of its own
  (`SCREENS.quiz`), one question per step with a progress bar, Back and Skip. A one-choice question moves on when
  tapped; a multi-choice one has Next. In a multi question an `only` option clears the others and the others clear
  it. Answers save as they are picked, so leaving halfway keeps them; retaking starts on the first question with the
  saved answers shown.
- Results: after the last question, the items whose suggestion depends on a quiz answer and now applies
  (`f_quizMatches(trip)`), grouped by category, all ticked. Untick any, then "Add N to my list" adds the ticked ones to
  this trip only (`f_addMany(trip, keys)`, the same Extras F's Add makes) and returns to the checklist. Nothing
  ticked or nothing matched: say so and offer "Back to my list". Unticked items stay in "Suggested for this trip".
- As built: Continue starts at the first unanswered visible question; Start and Retake at question 1. Skip and Next
  never change an answer; tapping a one-choice question's selected option clears it and stays on the step.
- Q owns `/* ==== Q: quiz styles ==== */`, `// ==== Q: quiz ====` (after F, before boot), `// ==== Q tests ====`,
  prefix `q_`. Q adds no state fields and no catalog entries.

### E4. The catalog (chat F2)
- Grow `SUGGESTIONS` from 27 to about 100–130 entries: easily forgotten, plane and road, health and recovery, night
  out, sun and outdoors, water, cold and snow, work and presenting, international, staying with others, kids, events,
  fitness, sleep, downtime. Keep all 27 existing keys (their `r-` ids and "never" keys are on the phone); their
  `when` and wording may change.
- Each entry gains `cat` (a key of `CATS`, an ordered `{ key: title }`) and, when its `when` reads a quiz answer,
  `quiz: [questionKeys]`. Items gated on the quiz show only on a matching answer. Weather and place signals count
  too: sunscreen on hot weather, `fc.uv >= 6`, or sun-heavy answers; bug spray on `bugs` yes, or outdoors answers with
  a warm forecast; altitude items on `altitude` yes or `fc.elev >= 1500`.
- Health items may use common over-the-counter product names, e.g. "Pain reliever (ibuprofen or naproxen)".
  Never: a prescription drug, wording that presents anything as the owner's own medicine, doses or schedules.
- "Suggested for this trip (N)" stays collapsed by default; open, it groups by category in `CATS` order.
- A suggestion is hidden while a live item on the trip has the same name (trimmed, case-insensitive), as well as
  by its `r-` id, Skip and "Don't suggest again".
- F2 owns the F sections and `f_` tests; it adds no state fields.
- As built (2026-12-07): 130 entries in 21 categories (F2 added `high` "Altitude", `trip` "City, parks and cruises"
  and `photos`; `cold` is "Cold, rain and snow"). Original entries now gated: swimsuit (water, swim, beach or cruise
  answers), earplugs-eye-mask (light sleeper, overnight flight, 2+ hour time change), beard-trimmer (4+ nights),
  neck-pillow (flying, unless short), sunscreen (hot answer or forecast, UV 6+, altitude, sun-heavy answers), lip-balm
  (cold or altitude), rain-jacket (rain answer or a 50%+ forecast chance), water-bottle (also flying, outdoors,
  altitude), car-charger and phone-mount (also a rental car), and work-badge, laptop-adapters, pen-notebook (work
  trips only). Belt shows unless the trip's own Belt is live. QUIZ options that unlock nothing: `work: office`,
  `around: rideshare`.

### E5. Tests (each chat adds its own; the coordinator adds the seams' tests)
- Seams: trip type (vacation leaves out the six work items; work days hidden; summary), `quiz` round trip, copy
  carries it, `uv`/`elev` kept and `save-v1.json` unchanged, `qIs`, `dFacts`, `f_quizMatches`, `f_addMany`, and
  each trip type's question count with every condition met.
- Q: the card, every step type, `only` options, Back/Skip, saving midway, results ticking and adding, empty results.
- F2: keys unique kebab-case and names unique; every `quiz` key and option it reads exists in `QUIZ`; every
  question unlocks at least one entry for some answer; every `when` is safe with `q = {}` and `fc = null`; same-name
  hiding (e.g. Belt on a business night); the grouped section.

## Amendment 5 (owner's ask on 2026-12-07; overrides anything above it)

The owner asked for questions about skiing and snowboarding and the gear that goes with them, scaled by the days on
the mountain; a business, leisure or both question; a review of every quiz question (add or cut as many as it takes
to narrow down the list); and a review of every suggestion so it is accurate, comprehensive and sometimes recalls
non-typical, helpful things. Their answers: the purpose is Business / Leisure / Both; go live on main after tests and
sign-off, as before. There is no longer a 10–20 question cap and no pinned question count.

### G1. Purpose (coordinator)
- `TRIP_TYPES`: `work` "Business" (default; the stored key is unchanged and still left out of the save), `leisure`
  "Leisure", `both` "Both". `hasWork(a)` is true for Business and Both: they ask for work days and pack the work
  items (`c.work`). Leisure is what Amendment 4's personal and vacation were.
- Migration (`migrateQuizA4`): a saved `'personal'` or `'vacation'` reads as `'leisure'`. With no `kind` answer, its
  `kind` gains `vacation` (a vacation trip or draft) and `event` (an `event` answer other than none), so those answers
  still count. `stomach` and `allergies` yes move into `health` (unless `health` is answered) and the old keys go.
  Each runs once, because the old type and keys are gone after the first save. Old `vacation: snow` counts for nothing.
- Summary: Business "3 work days · …" (unchanged), Both "Business and leisure · 3 work days · …", Leisure "Leisure · …".

### G2. The question table (coordinator; pinned: Q may reword text and labels, never keys or option keys)
Asked in this order; `show(c)` gets `q_base(trip, q)` = `{ a, type, work, leisure, q, nights, place, fc, elev, months }`
(`elev`: the forecast's elevation in metres or null; `months`: the calendar months the dates touch).

| key | question | kind | options | shown when |
|---|---|---|---|---|
| intl | Leaving the country? | one | yes, no | the place has no country |
| flight | Longest flight? | one | short, long, redeye | flying |
| drive | Longest drive? | one | short, long | driving |
| around | Getting around there? | one | rental, transit, rideshare | flying |
| stay | Where are you staying? | one | hotel, friends, rental (rental or cabin) | always |
| pool | Pool or hot tub where you stay? | one | yes, no, unsure | always |
| work | What does the work look like? | multi | office, conference, site, present, clients | Business or Both |
| kind | What is the trip for? | multi | visit, vacation, event | Leisure or Both |
| who | Who is coming? | multi, only alone | alone, partner, kids, baby | Leisure or Both |
| event | What is the event? | multi | wedding, funeral, party, show | Leisure or Both, kind has event |
| vacation | What kind of vacation? | multi | beach, city, mountains, parks, theme, cruise | Leisure or Both, kind has vacation |
| snow | Skiing or snowboarding? | one | ski, board, both, no | no dates, dates in October–May (April–November for a place south of the equator), Cold chosen, or a forecast low ≤ 32°F |
| skidays | Days on the mountain? | one | 1, 2, 3, 4, 5 ("5 or more") | snow is ski, board or both |
| skigear | Your skis or board? | one | own, boots (my boots, renting skis or board), rent (renting skis or board and boots), all (renting everything, helmet too) | snow is ski, board or both |
| outdoors | Other time outdoors? | multi, only none | hike, water, golf, run, game, snow (snow play), none | always |
| golf | Golf clubs? | one | own, rent | outdoors has golf |
| bugs | Bugs likely there? | one | yes, no, unsure | an outdoors answer |
| altitude | Going up high? | one | yes, no | the forecast has no elevation |
| fitness | How are you working out there? | multi | gym, run, class, swim | workouts there |
| drinks | Drinks out? | one | no, once, most | always |
| tz | Time zone change? | one | none, some, big | always |
| sleep | How do you sleep away from home? | one | fine, light | always |
| health | Anything to plan for? | multi, only none | stomach, allergies, motion, none | always |
| laundry | Laundry where you stay? | one | yes, no | 4 nights or more |
| photos | Taking photos? | one | phone, camera | Leisure or Both |
| home | Bringing things home? | multi, only none | gifts, bottles, none | always |
| downtime | Downtime plans? | multi, only none | read, watch, games, none | always |

- Changed from Amendment 4: `stomach` and `allergies` merged into `health` (with motion sickness); `vacation: snow`
  moved to `snow` and `outdoors: snow`; `event: none` dropped (event now waits for `kind`); `personal`/`vacation`
  gates became `kind`. Old answers to removed keys or options stay saved and count for nothing.
- Neutral options unlock nothing and are kept so every trip has an answer: `around: rideshare` (a one-choice question
  needs the common business answer) and `work: office` (a multi question with nothing picked stays unanswered).

### G3. Scaled counts (coordinator seam)
- A catalog entry may have `count(c)`: how many to pack on this trip. `f_count(s, c)` returns it clamped to 1–30, or 1
  without one. The Suggested row shows the number ("4 Ski socks"). "Just this trip" and the quiz results
  (`f_addMany`) save that count; "Every trip" saves 1 in both standing copies and sets this trip's count
  (`overlay.counts`) to the number shown.
- Snow helpers: `f_ski` (snow is ski, board or both), `f_snowTime` (skiing or `outdoors: snow`), `f_skiDays` (the
  `skidays` answer, 5 for "5 or more"; unanswered, one per night and at least 1). Seed entry `ski-socks` (count: days).
- `f_ctx` gains `leisure` and `elev` (the forecast's elevation even when its days miss the trip's dates); `f_high`
  uses `c.elev`. `work` is true for Business and Both.

### G4. The catalog (chat F3)
- Audit every entry for accuracy, wording and gates; add what is missing, including non-typical helpful things.
  Never rename a key; an entry that no longer fits is re-gated, not deleted.
- Snow gear in five groups: per mountain day (`count` from `f_skiDays`), once per trip, own gear only (`skigear` own or
  boots), snowboard only (`snow` board or both), and driving to the mountain (driving and skiing).
- Every new question and option unlocks something (empty the test's `f_PENDING`): `pool`, `kind`, `golf`, `home`,
  `health: motion`, `vacation: parks`, `outdoors: snow`, and the `who`, `event`, `photos` answers on Both trips.
- Re-gate for purpose: work-only entries on `c.work`; leisure-only entries on `c.leisure` where it matters.
- The calibration trip with no answers still shows at most 25. New answer readers go through `qIs`. Privacy rule
  unchanged: common over-the-counter names only, never a prescription drug, a dose or a schedule.

### G5. The quiz (chat Q2)
- Results rows show the count the same way (`f_count(m, f_ctx(trip, buildList(trip)))`).
- Tests for the new table, independent of the catalog: each purpose sees its questions; `event` and `vacation` wait
  for `kind`; the snow follow-ups wait for `snow`; `golf` and `bugs` wait for `outdoors`; `intl` hides with a place
  country, `altitude` with a forecast elevation, `snow` out of season, `laundry` under 4 nights; numeric options.

### G5b. As built (2026-12-07)
- Q2: results rows show the count; a one-choice question whose option keys are all digits (`skidays`) shows as one row
  of number buttons (`q_compact`), labelled "5+" with the aria-label "5 or more".
- F3: 166 entries in 22 categories; the new `ski` "Skiing and snowboarding" sits after `cold`. Six snow groups (the sixth
  is flying with own gear). Boot items gate on `skigear` own or boots; skis, board and poles on own only; the helmet
  shows unless `skigear` is `all` (also when unanswered). Per-day counts: ski socks, hand and toe warmers, energy bars;
  base layers 2 from 4 mountain days. Motion sickness no longer shows for a long drive alone (health motion, a cruise,
  or kids on a long drive). Calibration with nothing known: 17; Both is the widest list and stays at most 25.

### G6. Tests (coordinator seams)
- Purpose: Leisure leaves out the six work items, Both keeps them; summary; the new-trip choices; personal and vacation
  migrate to leisure and a vacation keeps its vacation answers; migrating again changes nothing.
- Counts: the row shows the count, Just this trip saves it, the quiz results save it, Every trip saves 1; the
  unanswered-days guess. The question-shape test allows digit option keys.

## Amendment 6 (owner's ask on 2026-12-07; overrides anything above it)

The owner asked for a beach or cruise option with the right items; a way to pack for family members; and a women's
list they can send to a family member, where choosing it changes the toiletries, makeup, clothes and shoes, with its own
researched questions. Their answers: family members inside a trip is the next round (round 7), and her profile ships
first; her routine questions are answered once ("About you"), and trip-specific ones join the trip quiz on her profile
only; "Beach or cruise?" is its own question on every trip, with follow-ups and scaled counts; go live on main after
tests and sign-off, as before.

Research: `docs/research-her-list.md` on branch `claude/research-her-list`. No source page could be opened from the
build container; every source was a search-result summary. So no `why` states a policy as fact (cruise-line bans,
reef-safe sunscreen rules, how many formal nights a line has): say "check your line" or "lines vary".

### H1. Profile (coordinator)
- `state.profile`: `'him'` (today's list) or `'her'` (the women's list); absent until chosen and read as him. Saved once
  chosen, so the home screen stops asking. `PROFILES = { him: "Men's", her: "Women's" }`.
- `state.me`: the About-you answers (H4). `migrateMe` keeps `me_` keys with string or string-list values (shape only, so
  no answer is lost to a later change of questions); `cleanState` writes it only when filled.
- `whoOf(trip)` returns `{ her, me }`: `me` holds only the About-you answers that count (`q_me()`: her profile, known
  keys and options). `buildList`, `f_ctx` and `q_base` read it once; no rule, entry or `show(c)` reads `state`. Round 7
  makes this per person (the `trip` argument is for that). Read live on purpose: changing the profile or an About-you
  answer rebuilds every trip's list, past ones too, unlike standing changes (new trips only), so an answer given from
  a trip applies to that trip.
- `dressyPlanned(c)` (A section): something dressy is planned, from answers only (a business-casual or Business night,
  an `occasion`, a wedding or party, a cruise unless `formal` is none). `heels` and `underlayers` show on it and her
  dressy rows count on it, so the question and the rows always agree.
- How the profile is chosen: Settings' "Your list" block and a non-blocking chooser on the home screen of a phone with
  no trips and no profile (`q_settingsHtml()`, `q_homeHtml()`, chat AY).

### H2. Her list (`HER_RULES`, coordinator seam; counts by chat HR)
- Its own table, built instead of `RULES` on her profile. An id is shared with `RULES` only for the same item with the
  same name (a test checks); a new item gets a new id, never one of the owner's own (work shirts, hair pomade, iPad, and
  so on). Ids are stable forever and pinned now, because catalog `hideIf` lists name them.
- In `buildList`, `c` gains `her` and `q` (the About-you answers plus `q_answers(trip)`). Rules read answers only through
  `ruleIs(c, key, option)`, never raw `trip.quiz`, so a hidden question's stale answer never moves the list.
- `RULES` is untouched: with no profile or `him`, every list is what it was (checked against a 2,304-trip snapshot).
- Her golden trip (research A3): 3 nights Business, 3 work days, 3 workouts, one Business night, drive, carry-on and
  backpack → work tops 3, casual tops 1, work pants or skirts 2, jeans, dress or dressy outfit, blazer, cardigan,
  workout tops 3, workout bottoms 3, sports bras 3, gym shoes, socks 6, underwear 6, bras 2, sleepwear, tights, dressy
  shoes, walking shoes; toiletry kit (deodorant, toothpaste, toothbrush, hairbrush, hair ties, face wash,
  moisturizer); purse, earbuds, work tech, portable charger, snacks; toiletry bag and phone charger packed last.

### H3. Rows that answers unlock (chat HR)
- An About-you or her trip answer can add a row to her base list with no tap. This is deliberate, unlike the catalog
  (a suggestion always needs a tap), and those rows are not on the quiz results page (`f_quizMatches` lists
  suggestions only). Unanswered is unknown and adds nothing; each question has a neutral option.
- The rows and what unlocks them follow the research's C2 table: `me_vision` (glasses, contacts, solution, lens case,
  backup glasses); `me_hair_tools` (dryer, but not on a hotel stay; flat iron; curling iron; heat protectant);
  `me_hair_care` (shampoo and conditioner, styling, leave-in, also on a beach or cruise trip; wide-tooth comb and claw
  clips for long hair); `me_makeup` (bag, remover, touch-up kit; brushes for full); `me_skin` full (serum, eye cream,
  night moisturizer); `me_skin_needs` (hand cream, spot patches, gentle wipes); `me_sun` (face sunscreen; burns adds
  the sun hat on every trip); `me_nails` (nail kit, press-on kit); `me_jewelry` (pouch; dressy jewelry on a dressy
  night or occasion); `me_nursing` (pump, parts, milk bags, pump power; nursing pads and cover); `workwear` (casual:
  no blazer unless a Business night, 1 work bottom; suit: blazer, tights, dressy shoes; uniform: uniform tops instead
  of work tops and bottoms); `heels` (heels: foldable flats and heel grips; none: no dressy shoes); `occasion`
  (cocktail: cocktail dress and evening bag; gown: gown, garment bag and evening bag; either replaces the dress or
  dressy outfit); `underlayers` (strapless bra, slip or shapewear); `period` (likely or maybe: period products, spare
  underwear, a purse kit; likely also the heating patch); a cruise's formal nights (cocktail dress, count = formal
  nights, with the evening bag).

### H4. About you (coordinator pins the questions; chat AY builds the flow)
- `QUIZ` rows with `part: 'me'` and keys starting `me_`: `me_vision`, `me_hair_tools`, `me_hair_care`, `me_makeup`,
  `me_skin`, `me_skin_needs`, `me_sun`, `me_nails`, `me_jewelry`, `me_nursing` (optional). Asked once in an About-you
  flow on her profile, saved in `state.me`, read on every trip through `c.q`. Never in a trip's quiz, never per trip,
  never copied.

### H5. Her trip questions (coordinator pins them; on her profile only)
- `workwear` (Business or Both), `occasion`, `heels` (a work trip or something dressy), `underlayers` (something
  dressy), and `period` last. "Something dressy" reads answers only: a business-casual or Business night, an
  `occasion`, a wedding or party, a cruise formal night. **No `show(c)` reads the built list** (a test stubs it).
- New flags on `QUIZ` rows: `optional` (left out of "k of N answered": `period`, `me_nursing`), `nocopy` (Copy trip
  leaves the answer behind: `period`). Copy uses `q_copyable(quiz)`.
- The period question: plain wording, optional, its answer stays on this phone; rows say "Period products", and no row
  names a dose or a drug.

### H6. Beach or cruise (for anyone; coordinator seam, chat BC)

| key | question | kind | options | shown when |
|---|---|---|---|---|
| sea | Beach or cruise? | one | beach, cruise, both, no | always (after vacation) |
| beachdays | Days at the beach? | one | 1–5 ("5+") | sea is beach or both |
| beachsetup | What is the beach like? | one | resort (towels and chairs), public | sea is beach or both |
| beachact | What will you do there? | multi, only none | snorkel, paddle, surf, boat, games, none | sea is beach or both |
| portdays | Days in port? | one | 1–5 ("5+") | sea is cruise or both |
| excursions | Plans in port? | multi, only none | snorkel, beach, hike, tour, boat, none | sea is cruise or both |
| cabin | Your cabin? | one | inside, window | sea is cruise or both |
| formal | Formal nights? | one | none, one, two | sea is cruise or both |
| embark | Flying in on boarding day? | one | before, same | sea is cruise or both, and flying |

- `vacation` loses `beach` and `cruise`; `migrateQuizA6` moves them into `sea` once (an answer already in `sea` wins).
- Helpers: `f_beach`, `f_cruise`, `f_sea`, `f_formalNights` (the answer; unanswered, 2 on six nights or more, else 1).
  Counts: beach days = the answer (5 for "5+"), unanswered `max(1, nights)`; port days = the answer, unanswered
  `max(1, nights - 2)`. `formal-night` is his only, with `count: f_formalNights`; her list has the cocktail dress.
- Neutral options: `beachsetup: resort` and `cabin: window` may unlock nothing (resort removes beach towels and chairs).

### H7. Catalog seams (coordinator)
- `hideIf: [ids]` on an entry: hidden while any named base-list id (or `'r-' + key`) is live. Same-name hiding stays,
  but new pairs use `hideIf` (a test checks every named id exists). Already set: sleepwear, moisturizer
  (face-moisturizer), walking-shoes (comfy-shoes), plane-layer (light-layer), nail-clippers (nail-kit). Hidden on her
  profile: beard-trimmer, belt, casual-shoes, formal-night.
- `c.her` in `f_ctx`; the About-you answers sit in `c.q`, read with `qIs` like any answer and listed in `quiz`.
- Two marked blocks at the end of `SUGGESTIONS`: her catalog (HC) and beach and cruise (BC).

### H8. Chats
- **HR, her rules** (A section's `HER_RULES` and A tests; Opus, medium): counts for every pinned row, empty
  `a_HER_TODO`, her golden trip, each answer's rows.
- **HC, her catalog** (its F block; Sonnet, medium): the research's D entries that are not beach or cruise, and the E
  changes to razor, going-out-outfit, pain-reliever and eye-drops.
- **BC, beach and cruise** (its F block; Sonnet, medium): F2 and F3, plus the beach and sun entries shared with D, and
  every change to an existing entry for the sea answers.
- **AY, About-you flow** (Q section, Q styles; Opus, medium): the About-you screen, Settings' "Your list" block, the
  home chooser, the About-you nudge on her trips' quiz card.
- Each chat removes its own keys from `f_PENDING`; no chat asserts a total entry or category count.

### H9. Tests (coordinator seams)
- Profile: absent and him build today's list, her builds hers; profile and About-you answers save, reload and count
  only on her profile. Her table: unique ids, shared ids keep their names, none of the owner's own ids, row shape.
- `sea` migration; no `show(c)` reads the list; optional questions stay out of k of N; Copy drops `nocopy` answers.
- `hideIf` hides while a named id is live, and every named id exists. The unlock test also counts a changed base-list
  row, on either profile. The quiz-reads test runs with `her` false and true.

### H10. As built (round 6 merge notes)
- **HR:** A-section helpers above `HER_RULES`: `ruleAny`, `yes`, `wearDressed`, `wearUniform`, `cruiseFormals`,
  `herOccasion`, `cocktailDresses`, `dressyShoes`, `inHeels`, `contactsOn`, `makeupOn`, `periodOn`, `pumping`. `H_TODO`
  stays defined for the shape test; no row uses it. Decisions: casual or uniform workwear also drops the work blazer and
  dressy shoes unless something dressy is planned or there is a Business night, and presenting keeps the blazer; a
  cruise's cocktail dresses replace the dress or dressy outfit; foldable flats and heel grips only while dressy shoes
  count; heat protectant goes with any heat tool (even when the dryer stays home on a hotel stay); leave-in also on any
  beach or cruise answer; casual bottoms are 2 on five or more leisure days (plus jeans).
- **HC:** an entry that reads a `me_` answer also needs a trip-level gate (a flight, nights, a dressy night, the place),
  so About-you answers never put it on every trip. Entries read answers through `qIs` only (never `dressyPlanned`).
  Her-only entries read `c.her`; generic ones (either profile): sewing-kit, water-shoes-or-boots, shoe-bag,
  packing-cubes, deodorant-wipes, heating-patch, shower-shoes, luggage-tracker, door-stop-alarm, personal-alarm,
  lanyard-clip. `backup-bottoms` never names its reason.
- **BC:** `f_beachDays`, `f_portDays` and `f_seaCount(c, beach, cruise)` (the larger of the beach-day and cruise-night
  counts). Swimsuits: at most 3 (`ceil(days / 2) + 1`, or `ceil(nights / 3) + 1` on a cruise). Reef-safe sunscreen, once
  added, hides plain sunscreen (`hideIf: ['r-reef-safe-sunscreen']`). Power strip and travel steamer are hidden on a
  cruise (cabin power strip instead); wrinkle spray shows on a cruise.
- **AY:** `SCREENS.aboutYou` with `ay_ui`, the `ay*` actions and `ACTIONS.qProfile`; `q_stepHtml` and `q_toggle` are shared
  with the trip quiz. About you resumes at the first unanswered question after a reload.
- **Coordinator at merge:** weather alone adds no new generic entry: sun hat and sunglasses follow a beach, cruise or
  water day; the UV shirt needs a sunny trip with the sunburn answer, a beach or water activity, or a beach or cruise
  with UV 8 or more; shoe bags follow a hike or golf; deodorant wipes follow transit or a city or theme-park trip. With
  nothing answered, his suggestions differ from round 5 only by packing cubes on long trips; his built list is unchanged
  across the 2,304-trip snapshot. The sun hat waits behind his Hat row too (`hideIf: ['sun-hat', 'hat']`), and the
  wedding outfit behind her cocktail dress or gown. Research E's rewords were not needed: cologne is already "Cologne
  or perfume", and the whys of razor ("Not in the toiletry kit yet") and going-out-outfit ("Nights out planned") read
  right on either profile (a `why` is static text).
- Known, left as is: the new-trip form's defaults (workouts there = nights; "Working out the morning you leave?" Yes,
  which titles the pack-last group "Pack after the gym") are the owner's on both profiles; round 7 (people on a trip)
  is the place for per-person defaults.

## Amendment 7 (owner's answers on 2026-12-07; overrides anything above it)
Family members on a trip. The owner chose: adults and kids; a tab per person; things the family shares once, on a
Shared tab; people saved once and picked per trip.

### I1. Data (save format: additive only)
- `state.people`: `[{ id: 'p-…', name, kind: 'him' | 'her' | 'kid', age?: 'baby' | 'toddler' | 'child' | 'teen',
  me?: {} }]`. `name` is a first name (at most 30 characters) and stays on the phone. `age` is an age band, kids only:
  never a birth date. `me` holds About-them answers, for `her` only, and never `me_nursing`.
- `trip.party`: `[{ id, name, kind, age?, me?, answers, overlay, packed, repacked }]`, a snapshot taken when the person
  joins the trip. It is copied, not read live: a child's band on a past trip never changes, and renaming or deleting a
  person in Settings never touches a trip, with one exception: edits to a saved person (name, kind, age band, About them)
  reach that person's snapshot on trips that have not ended (end date today or later). Trips that have ended stay as
  they were. `answers` = `{ workDays, workoutsThere, leaveDayWorkout, dressNights }`.
- `trip.shared`: `{ overlay, packed, repacked }`, created when the first person joins. When the party empties it stays
  saved but unused, so nothing added to Shared is lost; it applies again when someone rejoins.
- `draft.party`: the person ids picked on the new-trip or Edit answers screen; saving the trip takes the snapshots.
- `state.view.tab` (optional): the open tab, `'me'` when absent or no longer on the trip.
- **One accessor for every reader:** `tabRec(trip, tab)` returns `{ overlay, packed, repacked }`. For the owner it is the
  trip itself, so today's readers keep working. Every reader and action that touches `overlay`, `packed` or `repacked`
  goes through it.
- The owner's records stay exactly where they are, unprefixed: `trip.overlay`, `packed`, `repacked`, `notes`,
  `standing`, `suggestSkipped`, `quiz`. Every other tab has its own `overlay`, `packed` and `repacked`, so two people's
  `socks` never collide.
- `migrate()` defaults the new fields; `cleanState()` leaves them out when empty. A save with no people is
  byte-identical to today's, and the round-6 fixture still round-trips.

### I2. Who each tab builds for
- `whoOf(trip, tab)`: no tab (or `'me'`) is the owner, as today. A person gives `{ her, kid, age, me }` from the trip's
  snapshot (`me` filtered like `q_me()`). It stays the only reader of profile and About-you answers.
- Tables: the owner gets `RULES` (no profile or him) or `HER_RULES` (her). A `him` person gets `MEN_RULES` (new and
  generic: none of the owner's own rows); a `her` person gets `HER_RULES`; a kid gets `KID_RULES`, whose rows read
  `c.age`. A table shares an id with `RULES` only for the same item with the same name.
- The owner's own rows, never on anyone else's tab: work-shirts (Merrill shirts), ipad, charging-station, airpods,
  devotional, hair-pomade, and the contacts and glasses formulas. Owner only as well: the meds kit, setup-code items,
  standing changes, after-trip notes, `period` and `me_nursing`.
- `buildList(trip, tab)`: no tab = today's list, unchanged. For a person, `c.a` is the trip's answers (dates, trip
  type, transport, weather, bags) with the person's own `answers` over them. `'shared'` builds the Shared tab.
- Defaults when a person joins: work days 0, workouts 0, no leave-day workout, and the trip's dress nights. Kids never
  get work or workouts. Adults can change theirs on their tab.
- Trip-wide quiz answers (`sea` and its follow-ups, `stay`, the weather and outdoors questions, …) apply to every tab.
  Her trip questions (`workwear`, `occasion`, `heels`, `underlayers`, `period`) apply only to the owner's tab this round.

### I3. Shared tab
- `SHARED_IDS` (pinned, coordinator): base-list rows a family packs once. To start: `toothpaste`, `snacks`; chat K2
  adds kid rows. With a party, those rows leave every personal tab and appear once on Shared. Shared's count is the
  largest *rule* count among the tabs, before any tab's overlay or standing change; Shared's own overlay then applies.
- A tab's own overlay, packed or standing entries for a shared id stay saved but don't apply while there is a party,
  and apply again when the party empties. When Shared is first created, a shared row the owner already packed starts
  packed on Shared.
- A catalog entry with `shared: true` adds to the Shared tab when the trip has a party, otherwise to You as today. A
  shared first-aid item goes in a Shared "First aid" group, never the owner's meds kit.
- The Shared tab uses the trip's bags.

### I4. Suggestions and the quiz
- Suggestions stay per trip and show on the You tab; `f_ctx` reads the owner. `hideIf` also looks at Shared rows.
  As built (I11): a shared entry's `hideIf` looks at every tab; any other entry looks at the owner's tab, Shared and
  the kids' tabs, never another adult's own rows. With a party a shared entry adds to Shared for this trip only.
- With a party, `who` is derived (on every trip type, Business included, since a party is a fact about the trip) and
  the question is hidden: an adult gives `partner`, a baby or toddler `baby`, a
  child or teen `kids`. `q_answers` returns the derived value, so `f_kids` and every existing gate just work. With no
  party, `who` is asked as today.

### I5. Screens
- Settings "People": add, edit and remove (first name; Men's, Women's or Kid; age band; About them for Women's, reusing
  the About-you flow without nursing).
- New trip and Edit answers: "Who's coming?" chips for saved people, plus "Add someone" (the person form inline).
- Trip: tabs You | each name | Shared, shown only with a party. Each tab is today's checklist with its own packed
  count; the trip card's count sums every tab. Adults' tabs get a small card for their work days, workouts and
  leave-day workout. Repack works per tab.
- Copy trip copies the party, refreshes each person's name, kind, age band and About them from saved people that
  still exist, and clears packed.
- Removing someone from a trip asks first, and drops their snapshot from that trip only.

### I6. Kids
- Chat K1 researches kids' packing by age band (baby under 1, toddler 1–3, child 4–12, teen 13–17):
  `docs/research-kids-list.md` with a base list per band, what the family shares, and suggestion-only items. It is
  search summaries only, said plainly. Kids' medicine: generic over-the-counter names at most, never a dose.
- The research is `docs/research-kids-list.md` on `claude/research-kids-list` @ `1ced576` (10 web searches, summaries
  only; no page opened). `KID_RULES` ids are pinned from its section A, and chat K2 writes the counts:
  - baby: k-bb-onesies, k-bb-outfits, k-bb-sleepers, k-bb-socks, k-bb-bibs, k-bb-diapers, k-bb-feeding, k-bb-pacifier,
    k-bb-blanket, k-bb-change-kit, k-bb-jacket, k-bb-hat, k-bb-sun-hat, k-bb-rain-cover, k-bb-wash, k-bb-diaper-cream,
    k-bb-brush;
  - toddler: k-td-outfits, k-td-underwear, k-td-socks, k-td-pajamas, k-td-shoes, k-td-jacket, k-td-hat-gloves,
    k-td-sun-hat, k-td-rain, k-td-comfort, k-td-cup, k-td-spare, k-td-toothbrush, k-td-wash, k-td-diaper-cream,
    k-td-hairbrush;
  - child: k-ch-shirts, k-ch-bottoms, k-ch-spare, k-ch-underwear, k-ch-socks, k-ch-pajamas, k-ch-shoes, k-ch-nice-outfit,
    k-ch-jacket, k-ch-hat-gloves, k-ch-sun-hat, k-ch-rain, k-ch-bottle, k-ch-comfort, k-ch-entertain, k-ch-toothbrush,
    k-ch-hairbrush, k-ch-bath;
  - teen: k-tn-shirts, k-tn-bottoms, k-tn-underwear, k-tn-socks, k-tn-pajamas, k-tn-shoes, k-tn-nice-outfit, k-tn-jacket,
    k-tn-hat-gloves, k-tn-sun-hat, k-tn-rain, k-tn-phone, k-tn-portable-charger, k-tn-headphones, k-tn-toothbrush,
    k-tn-deodorant, k-tn-hairbrush, k-tn-wash.
  - Shared rows (in `KID_RULES`, counted when a kid of the right band is on the trip, and in `SHARED_IDS`): k-sh-wipes,
    k-sh-firstaid, k-sh-ointment, k-sh-laundry, k-sh-diaper-bag. With `toothpaste` and `snacks` that makes seven.
  - Not base rows: `k-tn-period` is a catalog suggestion (C7: "Period products, if needed", shown when a teen is on the
    trip, with no question and nothing saved about the teen). Sanitizer, sunscreen and the night light are the existing
    `hand-sanitizer`, `sunscreen` and `night-light` entries with `shared: true` (C7). The family water bottle is cut
    (`water-bottle` exists).
- Questions about a kid (four, asked once per saved kid in the person form, kept in the person's and the snapshot's
  `me` with `kd_` keys, read with `ruleIs` like any answer; each has a neutral option):
  - `kd_diapers` "In diapers or pull-ups?" (yes, no; toddler only: a baby is always yes),
  - `kd_feeding` "Still on bottles or formula?" (yes, no; toddler only: a baby is always yes),
  - `kd_naps` "Naps during the day?" (yes, no; baby and toddler),
  - `kd_carseat` "Needs a car seat or booster?" (yes, no, unsure; baby, toddler and child).
  They are `QUIZ` rows with `part: 'kid'` and a `bands` list; the coordinator adds them at the Phase B seam.

### I7. Chats and phases
- **Phase A, in parallel:** K1 kids research (Sonnet, medium); P1 people model, per-tab build and save format,
  `MEN_RULES`, a placeholder `KID_RULES`, and `SHARED_IDS` (Opus, high).
- **Phase B, after P1 merges:** P2 people screens (Opus, medium); K2 kids' rule table (Opus, medium); C7 catalog and
  quiz reconciliation (`who`, `shared: true`, the Shared hideIf) (Sonnet, medium).
- Every chat runs the snapshot (`snap6.js` with no profile and with her, against the baselines from `7bef0ec`) and
  reports zero list differences on trips with no party. Script: `tests/snap.js` (its header says how), baseline built
  from `git show 7bef0ec:index.html`; all five fields (`list`, `removed`, `sug`, `qm`, `vis`) must match, on both
  profiles.
- Readers P1 must route through `tabRec` or a tab argument (lines at `0d1777d`): `tripProgress` (~1135), the item
  lookup (~1437), the repack and checklist screens (~1532), `copyTrip` (~1952), after-trip notes (~2040, owner only),
  the draft's live list (~2095), suggestion Add (~3213), and every action that writes `packed`, `repacked` or `overlay`.

### I8. Privacy
- Family names live only in `state.people` and trip snapshots on the phone: never in the repo, briefs, tests,
  commits or memory. Tests use made-up names. Only age bands, never a birth date or an age, and none in memory.

### I9. Tests (P1's seams)
- A trip with no party: the list (both profiles) and the save are unchanged.
- A party trip saves, reloads and round-trips. Two tabs' `socks` pack separately. Shared rows show once.
- No owner-only row, kit or standing change ever reaches another tab.
- Deleting or renaming a saved person leaves past trips as they were; an age band is copied onto the trip.

### I10. As built: P1 (people model), merged at `198df59`
- Tables after `HER_RULES`: `OWNER_ONLY`, `PEOPLE_KINDS`, `AGE_BANDS`, `MEN_RULES` (his table without the owner's rows;
  `men-work-shirts` "Work shirts" replaces Merrill shirts; `earbuds`, `phone-charger`, `sleepwear`, `comfy-shoes` and
  `hairbrush` come from `HER_RULES` by the same names), a placeholder `KID_RULES` (chat K2 replaces its ids wholesale),
  `SHARED_IDS`. `meCounted`, `kidCounted`.
- `buildList(trip, tab)` = `tabCtx` → `ruleItem` → `finishList` (the old body, unchanged for the owner) or
  `buildShared`. People helpers: `tabRec`, `tabAnswers`, `tripTabs`, `curTab`, `setTab`, `partyOf`, `partyMember`,
  `newShared`, `tripEnded`, `partyJoin(trip, id, from)`, `partyRemove`, `personAdd`, `personEdit`, `personDelete`,
  `applyDraftParty`. `tripProgress(trip, list, tab)` sums every tab when given neither.
- A person's `c.work` needs trip work, their own work days and not a kid. A person's `c.q` = the trip-wide answers that
  count plus their About-them (or kid) answers, without her trip questions. Meds-kit rows and extras never reach
  another tab.
- On a person's tab and on Shared: no standing changes ("+ Add item" adds to that tab only; pack-last moves without
  asking). The owner's quiz card, notes card and Suggestions show on You only; weather and Repack on every tab.
- Shared counts each tab's rule count with that tab's own `c`; bag order follows the owner. `newShared` seeds packed and
  repacked from the owner's records for shared ids. A new trip starts with nobody (no default from the last trip).
- Known, for P2: the new-trip screen's "From your last trips" list builds without the party.

### I11. As built: P2, K2, C7 and the coordinator, merged on `claude/pack-v7`
- **People screens (P2).** Settings "People" (`peopleSettingsHtml`) and the person form (`SCREENS.person`, fields in the
  screen-only `ui.person`; a first name is required, at most 30 characters). About them for a Women's person is the
  About-you flow with view `{ name: 'aboutYou', tripId: <person id> }` (`ay_person`, `ay_ui.ret`), nine questions
  (no `me_nursing`), written through `personEdit`. A kid's questions sit on the form, one row per question for their
  band; tapping the picked answer clears it. "Who's coming?" chips on the new-trip screen and Edit answers
  (`partyHtml`, `draftParty`, "+ Add someone" returns to the draft with them picked). `draftTrip(d)` is the draft as a
  trip with its party, used by "From your last trips" (P1's gap closed). Trip screen: pill tabs (`partyTabsHtml`, not
  sticky, scroll sideways), an adult card (work days on Business or Both, workouts, leave-day workout), and "Remove
  X from this trip" (asks first). Known: after a reload a selected tab past the edge isn't scrolled into view.
- **Kids' rows (K2).** `KID_RULES` holds the I6 ids; helpers `kidDays` (packed days, at least 1), `kidN` (in band:
  1 to 60; another band: 0), `kidIf`, `kidBottoms`, `kidSleep`, `kidSun`, `kidDressy`, `kidDiapers`. Changes from the
  research: baby outfits `min(2d, d+4)`; child and teen bottoms never more than tops. `kd_diapers` no = training pants
  (d+2), no rash cream, no diaper bag; `kd_feeding` yes = 3 cups or bottles. A Business trip gives a kid no nicer
  outfit (its dress nights are the owner's). `SHARED_IDS`: toothpaste, snacks and the five `k-sh-*` rows.
- **Family catalog (C7).** With a party, `who` is derived (`q_partyWho`: adult → partner, baby or toddler → baby,
  child or teen → kids) on every trip type, and its question is hidden; a saved `who` answer is kept but ignored.
  `f_ctx` adds `c.party = [{ kind, age, q }]` (no names). Band gates: `f_band`, `f_little`, `f_child`, `f_anyKid`;
  kid answers: `f_kd`, with the entry's `kid: [kd keys]` list. `shared: true` entries Add to Shared with a party
  (`f_tab`, `f_rec`), in one tap and for this trip only: no "Every trip", whose standing copy would land on the owner's
  tab on later trips. 32 kid entries from research
  C; "Period products, if needed" (`k-tn-period`) shows with a teen, no question, nothing saved.
- **Coordinator.** Shared titles its meds kit "First aid" (`SHARED_KITS`); the kids' first-aid pouch and ointment
  (`SHARED_FIRST_AID`) and any shared first-aid Add sit there, never in the owner's meds kit. A suggestion says where
  Add puts it (`f_where`: "Shared · First aid"). `hideIf` on a shared entry looks at every tab; on any other entry it
  looks at the owner's tab, Shared and the kids' tabs, never another adult's own rows. `baby-food` waits behind the
  kid's bottles row. A family trip with nothing answered (adult, toddler, child) shows at most 25 suggestions.
- People's tabs read the trip's dress nights (`personAnswers`), so Edit answers reaches every tab; a snapshot's own
  `dressNights` stays saved, unread. The adult card asks "Does <name> work out the morning you leave?".
- Known: a shared entry added with "Every trip" on a trip with no party is the owner's own standing item, so it shows
  on his tab (a first-aid one in his meds kit) on later family trips too. That is his choice; Remove takes it off.
  After a reload, a selected tab past the edge of the tab row isn't scrolled into view.
- Tests: 184. The owner's lists match `7bef0ec` on 2,304 trips for both profiles (`tests/snap.js`).

## Amendment 8 (owner's answers on 2026-12-08; overrides anything above it)
Round 8 builds the owner's four picks over several nights: fix the round 7 bugs and her first trip's defaults; give
every person's tab its own suggestions; put kids' suggestions on the kid's tab; her trip questions on a Women's adult's
tab; send a whole family trip to another phone. It goes live once, at the end, after the owner says yes. A copy is a
one-time file: there is no server and no sync.

### J1. Roadmap (the coordinator updates Status; a nightly run at 5 AM Central reads it)
| Night | Chat | Model, effort | Section | Status |
|---|---|---|---|---|
| 1 | X1 fixes and fixtures | Sonnet, medium | J4 | merged at 35707e7 (snapshot baseline for later chats) |
| 2 | T1 suggestions on every tab | Opus, high | J5 | merged at a39e72e |
| 2 | K3 boy or girl on a kid's list | Sonnet, medium | J9 | merged at 124069c |
| 3 | T2 kids' suggestions on the kid's tab | Sonnet, medium | J6 | merged at 57a3690 (t3-before.json rebuilt from T2 at the merge) |
| 3 | T3 her trip questions on her tab | Opus, medium | J7 | merged at c2a85cc |
| 4 | S1 send a family trip | Opus, high | J8 | merged at bdf7a12; follow-up merged at d466feb |
| 5 | none: buffer, end-to-end screenshots, advisor sign-off, the go-live question in the morning note | n/a | n/a | checked Dec 12 (advisor signed off); waiting for the owner's OK to go live |

Night 5 open items (written after night 4; the night-5 run reads them):
- S1 follow-up merged: a phone that never chose its list takes the picked adult's kind. Her own trip answers travel
  (never `period`), and a suggestion added only because of her period answer stays home.
- For the owner (plain questions in the morning note, no change without his say): should her About-them answers on
  the sender's phone seed her About-you when she opens a sent trip? (Today they don't, so her list lacks makeup and
  hair-tool rows until she answers About you.) Should kids be left out of "Which one is you?" (picking one gives an
  adult list)?
- Say in the note: a Business or Both trip opens as Leisure for someone with no work days; the place travels;
  items typed into Shared's First aid travel; phone-to-phone sending is untested on real phones (same file type and
  share path as Back up).
- Her tab has no ski, golf or camera questions of her own (the owner's answers no longer reach it, by design).
- Suggestion lists run long on a family beach trip: You 34, her 29, kids 4 to 7.
- Night 5 found: after she opens a sent trip, her next new trip starts as Business with 0 work days (the opened trip
  counts as an earlier trip, so her first-trip Leisure start no longer applies). Not fixed; for the owner.
- Night 5 counts (Both trip, beach, pool, the owner's sleep and fitness answered): You 41, her 31, teen 4, toddler 7.

Each chat starts from the `claude/pack-v8` SHA its session prompt names (after the previous night's merges) and reads
`CLAUDE.md`, SPEC Amendment 7 (I1–I11) and this Amendment. Its section below is its whole brief; J3 applies to all.

### J2. Pins (no chat changes these)
- Business trips: a person's tab gets no dress nights when `tripType` is `work` (they are the owner's work dinners),
  in `personAnswers`. Leisure and Both keep following the trip's dress nights (I11).
- Her first trip: with `state.profile === 'her'` and no earlier trip, the new-trip draft starts Leisure, 0 work days,
  0 workouts, "Working out the morning you leave?" No. His first trip is unchanged.
- `swim-diapers` and `kid-diaper-bags` need a little one in diapers: a baby, or a toddler whose `kd_diapers` is not
  `no` (with no party, the `who` answer as today). `sarong` is hers only (`c.her`); `cover-up` stays for anyone.
- New fields are additive, optional, defaulted in `migrate()` and cleaned in `cleanState()`: a snapshot's own skipped
  suggestions (T1) and her own trip answers (T3). The save format never loses anything.
- Owner-only, never on another tab or in a copy: `OWNER_ONLY` rows, the meds kit, setup-code items, standing changes,
  notes, `period` (his profile's answer), `me_nursing`. On her tab, `period` is her own optional answer, saved only in
  her snapshot, never for a teen and never in a copy.
- Other people's tabs: Add puts the row on that tab for this trip only (no "Every trip"; per-person every-trip items
  are out of scope). "Don't suggest again" stays the owner's (You tab only).
- The owner's lists and suggestions must not move except where a pin says so (X1's `sarong`).

### J3. Common rules (every round 8 chat)
- Start from the commit the session prompt names. Push a WIP commit to your branch early, then after each step
  (`git push -u origin <branch>`, retry network errors up to 4 times). No pull request. Never touch `main`,
  `claude/pack-v8` or another chat's branch.
- Privacy (hard): family names live only on phones; tests and screenshots use made-up names. Age bands only, never an
  age or birth date. Common over-the-counter products may be named generically; never a prescription drug, a dose or
  a schedule, and nothing worded as someone's own medicine.
- Keys are pinned: every `QUIZ` key and option, every `RULES`, `HER_RULES`, `MEN_RULES` and `KID_RULES` id, every
  `SUGGESTIONS` key. Add, never rename. Edit only what your section lists; a line elsewhere stays to one or two and goes
  in your report. Leave the 3 padding lines between sections alone; prefix your test constants.
- Tests: `NODE_PATH=$(npm root -g) node tests/run.js` passes in full. Owner lists: `node tests/snap.js` (no profile and
  `her`) against the baseline your session prompt names, then `node tests/snap.js compare`; report both lines.
- Screenshots: Playwright, 390×844, `timezoneId: 'America/Denver'`, `state.askReady = false`, made-up names. Look at
  them and fix what looks wrong; don't commit them.
- No one is watching. Don't ask questions: decide, and record each decision in your report. When done or blocked,
  `send_message` to `session_01PZsg8mqJ6WXRwtwkGRn73G`: branch, final 40-character SHA, the test summary line, both
  snapshot lines, what changed, lines outside your area, notes for CLAUDE.md/SPEC.md (don't edit them), decisions.

### J4. X1: fixes and fixtures (night 1; Sonnet, medium; branch `claude/pack-fixes`)
1. The four J2 fixes: Business dress nights in `personAnswers`; her first-trip defaults (`firstAnswers` and its
   callers); the diaper entries read `kd_diapers` through their `kid` list and `f_kd`/`f_band`; `sarong` gets `c.her`.
2. After a reload, the selected tab scrolls into view in the tab row (P2's known gap).
3. Fixtures: `tests/fixtures/save-r6.json` (her profile, About-you answers, a trip with `sea` and other quiz answers,
   an every-trip item) and `tests/fixtures/save-r7.json` (saved people of each kind, a trip with a party, Shared, ticks
   on several tabs). Build them from the app at `25e9fd4` with made-up names, not by hand. Tests (prefix `x_`): each
   loads, `migrate()` then `cleanState()` round-trips without losing a field, and every tab builds.
4. Tests for each fix. Snapshots: the only owner difference allowed is `sarong` leaving his list (report the count);
   her profile 0 differ.

### J5. T1: suggestions on every tab (night 2; Opus, high; branch `claude/pack-tab-suggest`)
1. `f_ctx(trip, list, tab)` and `f_list(trip, list, tab)` read that tab (`tabCtx`/`whoOf`; no tab = the owner, exactly
   as today). The Suggested section shows on every person's tab, not on Shared.
2. On a person's tab: a Women's adult sees her catalog (`c.her`), a Men's adult the generic one. No `OWNER_ONLY`
   entry, no meds-kit entry, nothing that reads the owner's setup code, standing items or notes. On a kid's tab only
   entries tagged for kids show: none until T2 adds `bands` tags, so a kid's tab shows no Suggested section yet.
3. Add writes that tab's record (`tabRec`), one tap, this trip only; a `shared: true` entry still Adds to Shared.
   Skip writes the snapshot's own skipped list (new field, J2). No "Every trip", no "Don't suggest again" off the You
   tab. On a person's tab, `hideIf`, the `r-` check and the same-name check read that tab plus Shared (a shared entry:
   every tab). The You tab keeps I11's rule unchanged (his tab, Shared and the kids' tabs; a shared entry every tab):
   T2 moves the kid entries off You, not T1.
4. A person's context (`a`, `q`, `her`, `age`) comes from `tabCtx` only, never from `q_answers(trip)` directly:
   `tabCtx` is the one place that strips the owner's her-trip answers (`period` included) from other tabs.
5. Tests (prefix `t1_`): the owner's suggestions unchanged (snapshots 0 differ against the baseline named); her tab
   shows her catalog; Add and Skip on a person's tab touch only their records and survive a reload; a person's tab
   with nothing answered shows at most 25; an owner on Women's who has answered `workwear`, `occasion`, `heels`,
   `underlayers` and `period` changes nothing in another adult's Suggested.

### J6. T2: kids' suggestions on the kid's tab (night 3; Sonnet, medium; branch `claude/pack-kid-suggest`)
1. Tag every kid entry with `bands: [...]` (the kid bands it suits). With a party, a tagged entry shows on the tab of
   each kid in those bands and leaves the You tab; a tagged `shared: true` entry shows on a kid's tab and Adds to
   Shared, once (after it is added it hides on every tab). With no party, tagged entries show on You from the `who`
   answers, exactly as today.
2. On a kid's tab, entries read that kid (`c.age`, their counted `kd_` answers in `c.q`) instead of the party summary;
   a kid's context keeps `c.party` (shared entries count from the whole party: `kid-car-seat` counts kids not saying
   no, `kid-consent` counts adults), and `f_band`, `f_little`, `f_child`, `f_anyKid`, `f_kd` and `f_diapers` answer
   from `c.age` and `c.q` when `c.kid`. Tag only entries whose `when` needs a kid: `night-light`, `white-noise` and
   `insurance-card` fire on other signals too, so they stay untagged on You. Gate nothing on the owner's own quiz keys
   (J7.3's list), which T3 strips from people's tabs the same night.
   `k-tn-period` shows on the teen's tab only, hides behind K3's `k-tn-period-products` row and never shows for a
   teen whose `kd_gender` is `boy`. Untagged entries never show on a kid's tab.
3. A kid's swimwear for water time (sea, pool or water answers): one entry per kid, named by `kd_gender`: `kid-swimsuit`
   "Swimsuit" (girl), `kid-swim-trunks` "Swim trunks" (boy), `kid-swimwear` "Swimsuit or swim trunks" (unanswered,
   and for babies and toddlers next to the swim diapers). Count as the adult swimsuit entry's, capped at 3.
4. Tests (prefix `t2_`): each tagged entry on the right kid's tab and not on You; the swimwear entry follows `kd_gender`; nothing untagged on a kid's tab; no
   party = today's lists; a family trip with nothing answered stays at most 25 on You and on each kid's tab.
Runs the same night as T3: edit only `SUGGESTIONS`, the F helpers and F tests.

### J7. T3: her trip questions on her tab (night 3; Opus, medium; branch `claude/pack-her-trip-q`)
1. A Women's adult on a trip gets her own answers to the her trip questions (`workwear`, `occasion`, `heels`,
   `underlayers`, `period`), saved in her snapshot (new field, J2; `period` optional and only here, never for a teen).
2. The adult card on her tab gets "Her trip questions k of N" with Start/Continue, opening the existing step flow
   (`q_stepHtml`) on her snapshot; Back returns to her tab.
3. `tabCtx` lets her own answers into her `c.q` (it strips `HER_TRIP_KEYS` today); the owner's answers never reach her.
   Her answers reach her rows and her suggestions through `tabCtx` alone (T3 doesn't edit F).
   Also in `tabCtx` (coordinator, from T1's report): a person's `c.q` no longer carries the owner's own quiz answers,
   the J8 "sender's own" list (`work`, `workwear`, `occasion`, `heels`, `underlayers`, `period`, `fitness`, `drinks`,
   `sleep`, `health`, `golf`, `skigear`, `photos`, `home`, `downtime`); a Women's adult's own T3 answers take the
   her-trip keys' place. Test: the owner answering `sleep`, `health` or `drinks` changes nothing on another tab.
   P1's owner-only test (it flags `period-products` or `heat-patch` on any other tab) narrows to "the owner's answer
   never reaches another tab": her own `period` answer may add them to her tab. `heat-patch` is `kit: 'meds'` and
   `buildList` drops meds-kit rule rows for people: on her tab it shows with no kit (a plain row in her bag); T3
   doesn't loosen that filter for anything else.
4. Tests (prefix `t3_`): each answer changes her rows as it does on her own profile; nothing reaches the owner or
   another tab; reload keeps them; Copy trip carries them as other answers do (nocopy rules apply); with none of her
   questions answered, every tab's list is exactly what it was before T3.
Runs the same night as T2: edit only A's `tabCtx`, the people screens (adult card) and the Q flow, plus your tests.

### J8. S1: send a family trip (night 4; Opus, high; branch `claude/pack-send-trip`)
1. "Send this trip" on a family trip's actions: a JSON file through the share sheet, the same way Back up works
   (`navigator.share`, else a download). Shape `{ kind: 'pack-list-trip', v: 1, … }`. Measure a 5-person beach trip's
   file and report its size.
2. It holds: the trip's dates, name, answers and the trip-wide quiz answers that count, which are only `intl`, `flight`,
   `drive`, `around`, `stay`, `pool`, `kind`, `event`, `vacation`, `sea`, `beachdays`, `beachsetup`, `beachact`,
   `portdays`, `excursions`, `cabin`, `formal`, `embark`, `snow`, `skidays`, `outdoors`, `bugs`, `altitude`, `tz` and
   `laundry` (never the sender's own: `work`, `workwear`, `occasion`, `heels`, `underlayers`, `period`, `fitness`,
   `drinks`, `sleep`, `health`, `golf`, `skigear`, `photos`, `home`, `downtime`; `who` is derived; no `nocopy`); each
   person's snapshot (name, kind, age band, their About-them or kid answers (`kd_gender` included), their answers and overlay, T3's answers
   without `period`); Shared's overlay; and the sender as one more person (a name asked when sending, "Your name on
   their phone", at most 30 characters; kind from their profile; their About-you answers without `me_nursing`; no
   overlay). Never: the owner's `OWNER_ONLY` rows, meds kit, setup-code items, standing changes, notes, `period`,
   `me_nursing`, ticks (`packed`, `repacked`), skipped suggestions or the forecast.
3. "Open a trip someone sent" in Settings (a file picker; a malformed or oversized file is refused with a plain line).
   It asks "Which one is you?" from the people in the file. That person leaves the party: the receiver's own You tab
   is built from their own profile, setup code and every-trip items, with the chosen person's work days, workouts and
   leave-day workout as the trip's. Everyone else, the sender included, joins as a trip snapshot (not a saved person).
   It always adds a new trip, never replaces one. Ticks start empty.
4. Tests (prefix `s1_`): send on one page, open on another with the other profile, every tab builds; a privacy test
   that the file holds none of the never-list (use a made-up setup-code item, every-trip item, note and meds item);
   malformed and oversized files are refused; the receiver's saved people are untouched.
5. Pins added after night 3 (T2 and T3 merged):
   - The sender's own keys are `OWNER_QUIZ_KEYS` (A). Reuse that list; never keep a second copy.
   - A Women's adult's snapshot `quiz` (T3) travels through `q_copyable`, as `partyJoin` copies it, so `period`
     never does. Send answers and overlays, never built rows. In her overlay, drop any `counts` or `removed` entry
     whose id is on her tab only because of her `period` answer: build her tab with and without it to find them.
   - `suggestSkipped` never travels, on any snapshot.
   - On import, every received person goes through `migrateParty`/`migratePartyQuiz`. A kid can never arrive with a
     `quiz`, and unknown keys drop.
   - Add new fixtures if you need them; never change `tests/fixtures/t3-before.json` or the other fixtures.

### J9. K3: boy or girl on a kid's list (night 2; Sonnet, medium; branch `claude/pack-kid-gender`)
The owner asked on Dec 8 for an optional Boy / Girl on a child's or teen's list. The coordinator laid the seam: the
`QUIZ` row `kd_gender` (`part: 'kid'`, `bands: ['child', 'teen']`, options `boy`, `girl`; unanswered = today's list),
already drawn on the person form, saved in the kid's `me`, counted by `kidCounted` and copied to trip snapshots.
1. `KID_RULES` rows only, read with `ruleIs(c, 'kd_gender', …)`, with these new ids (pinned): `k-ch-hair-ties` and
   `k-tn-hair-ties` "Hair ties and clips" (a girl); `k-tn-bras` "Bras" (a teen girl; count like `HER_RULES`'s bra row,
   at most 3; none for a child, since Child spans 4 to 12); `k-tn-period-products` "Period products, if needed" (a teen
   girl; toiletry kit; there is still no period question); `k-tn-shaving` "Razor and shaving cream, if needed" (a teen
   boy; toiletry kit). Nothing else unless K1's research (`git show 1ced576:docs/research-kids-list.md`) supports it;
   if you search, say "search summaries only". Kit rows are `kit: 'toiletry'`, never `'meds'`.
2. Unanswered: the kid's list is exactly today's; K2's golden lists stay untouched.
3. Tests (prefix `k3_`, a sub-block at the end of the A tests): each answer's rows for a child and a teen; unanswered
   equals today's; a boy never gets bras or period products and a girl never gets shaving; nothing on a baby, toddler
   or adult; counts across 1, 4 and 14 nights stay 1 to 60.
Runs the same night as T1: edit only `KID_RULES`, its helpers and the A tests' K3 sub-block.
