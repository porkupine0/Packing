# Pack List
A phone-first packing checklist for short work trips, with leisure trips, cruises, a women's profile and family members added later. The whole app is `index.html` (about 4,600 lines, no build step): grep for the section, don't read it whole. Live at https://porkupine0.github.io/Packing/, served from `main`.

**Before changing a part of the app, read its section in `docs/ARCHITECTURE.md`** (home and trips B, notes C, weather D, suggestions F and F2, quiz Q, people "Amendment 7"). `SPEC.md` is the original brief: later amendments override earlier ones. Read it only for a question about why a rule exists.

## Privacy (hard rules)
- The owner's own medicine and supplement list lives only on their phone. Never put its items, doses or schedules in the repo, a test or a commit message, and never word anything as the owner's own medicine.
- The one exception: the `SUGGESTIONS` catalog may name common over-the-counter products as generic suggestions. Never a prescription drug.
- The women's list is generic. Never put a real person's name or belongings in the repo, a commit or a test. Tests use made-up names such as "Allergy spray".
- The period and nursing questions stay optional, and their answers stay on the phone.

## Commands
- All tests: `NODE_PATH=$(npm root -g) node tests/run.js` (about 2 minutes; add part of a test's name to run just that one). Never run `playwright install`.
- The owner's lists must not change by accident: `tests/snap.js` compares them (its header says how). Expect 0 differences on both profiles.
- Check layout changes with Playwright at 390x844. Don't commit screenshots.

## Data rules that must hold
- One localStorage key, `pack-list-v1`. Every key and cache name starts with `pack-list-`, because other apps share the site.
- A new field is optional, gets its default in `migrate()` and is cleaned in `cleanState()`. Never change the save format in a way that could lose trips. `tests/fixtures/save-v1.json` must keep loading and save back byte for byte.
- **Never store the built list.** `buildList(trip, tab)` works it out every time from the rules, the standing changes and the trip's own changes.
- Item ids, quiz keys, option keys and suggestion keys are permanent. Reword the text; never rename a key.
- Standing changes ("every trip") reach future trips only. Each trip keeps its own copy.
- Nothing disappears silently: a removed item sits in Removed with "put back".
- The golden test (the calibration trip) must never break. With no profile chosen, or his, every list stays exactly as it was.

## Code rules
- Keep the section markers (`// ==== A: core ====` and the rest) and their order: A, B, C, D, F, Q, boot.
- Events: `data-act`, `data-input`, `data-change` and `data-enter`, handled by the one delegated listener each. No inline handlers and no listeners added on render.
- Use `todayStr()` for today and `parseDate()` for dates. Never `new Date('YYYY-MM-DD')`, which can land on the day before.
- Go through the one reader for each thing: `whoOf()` for profile and answers, `tabRec()` for a person's tab, `ruleIs()` and `qIs()` for an answer.
- An entry's `quiz` list must name exactly the answers its `when` and `count` read. A test enforces it.
- No suggestion states a cruise line's or a place's rule as fact ("check your line").
- The only network calls are Open-Meteo's city search and forecast. Its credit must show wherever forecast data shows.
