# Research R1: a women's profile, plus beach and cruise lists

Status: DRAFT 1 (sections are pushed as they are finished). Research only: no app code. Written against commit
`bee8cf08` (branch `claude/pack-v4`): `RULES` (36 rules), the 27-question `QUIZ` (Amendment 5, G2) and the 130-entry
`SUGGESTIONS` catalog (its shape, not its final content; another chat is rewriting it).

**Reading order for the build chats:** A (base list) → B (what the existing answers change) → C (new questions and the
items they unlock) → D (suggestions) → E (catalog gates and rewording) → F (beach and cruise) → G (sources, decisions).

## 0. Conventions and decisions made in this document

- Counts use `RULES` terms: `c.nights`, `c.packedDays` (= nights), `c.mornings`, `c.a.workDays`, `c.a.workoutsThere`,
  `c.a.leaveDayWorkout`, `c.work` (Business or Both), `c.a.dressNights`, `c.a.weather`, `c.a.transport`, `c.a.bags`.
  Helpers used below (all derivable from existing data):
  - `dressUp` = `anyNight(a, ['bizcasual','business'])`; `biz` = `anyNight(a, ['business'])` (as `RULES` already does).
  - `ld` ("leisure days") = `c.work ? max(0, c.nights - c.a.workDays) : c.nights`.
  - `cold`, `rain`, `hot` = `c.a.weather.includes(...)`. In the catalog, use `f_cold`, `f_rain`, `f_hot`.
- Bag class: `CLOTHES`, `TECH` (order arrays in `RULES`), `WORK_TECH`, or a kit: `toiletry` kit (CLOTHES order), `meds` kit (TECH order).
  Her profile proposes **no `meds` kit item in the base list** (nothing medical is assumed). Over-the-counter items
  appear only as suggestions or after an optional answer.
- **Profile model assumed** (coordinator may change it, see G): a device-level `profile` ∈ {`him` (today's list), `her`}.
  `her` = a different `RULES` array that re-uses some existing ids ("shared") and adds new ones, plus profile answers
  that apply to every trip. About-her answers use keys that start `me_`; this-trip answers start `t_`. Trip-quiz
  style keys (beach, cruise) are plain words like the existing 27, as in F.
- New ids are kebab-case, never reuse the owner's personal ids (`work-shirts`, `hair-pomade`, `devotional`, ...).
- **Privacy:** only common over-the-counter products are named (period products, pain reliever (ibuprofen or naproxen),
  a heating patch, antacid, motion sickness tablets, sunscreen). No prescription drug, no prescription skincare, no
  doses, no schedules, no wording that makes anything someone's own medicine. The period and nursing questions are
  optional with a neutral option, and answers stay on the phone only (see C and G).
- Decision log (so the coordinator can see what I chose): bag class for her purse is `TECH` (it stays with her);
  hair tools use `CLOTHES`; makeup, skincare and nails ride in the toiletry kit; jewelry rides in a `TECH` pouch.

## A. Her base list

### A1. Disposition of every existing `RULES` item

"Share" = the same real-world item and the same count rule, so keep the id (ticks, notes and standing changes keep
working). "Rename" = same id with a profile name override (needs the coordinator's name-override seam, see G). "No" = not
on her list.

| existing id | for her | why |
|---|---|---|
| gym-shirts | **Share, rename** "Workout tops" | same item, count `workoutsThere` |
| gym-shorts | **Share, rename** "Workout bottoms (leggings or shorts)" | same item, count `workoutsThere` |
| gym-shoes | **Share** | `workoutsThere > 0 ? 1 : 0` |
| socks | **Share** | `packedDays + workoutsThere` |
| underwear | **Share** | `packedDays + workoutsThere` |
| work-shirts ("Merrill shirts") | **No** | the owner's company shirts; replaced by `work-tops` |
| casual-shirts | **No** | replaced by `casual-tops` (her count is lower, see below) |
| dress-pants | **No** | replaced by `work-bottoms` and `dress-up-outfit` |
| dress-jacket | **No** | replaced by `blazer` |
| dress-shoes | **No** | replaced by `dressy-shoes` |
| belt | **No** (stays a catalog suggestion, see E) | not a given for her |
| jeans | **Share** | count 1 |
| hat | **No** | the owner's always-on item; her hat is `sun-hat` on a hot trip |
| toiletries ("Toiletry bag", last) | **Share** | same item, still pack-last |
| ipad, charging-station, airpods | **No** | the owner's pack-after-the-gym devices; she gets `earbuds` instead |
| computer, mouse, charger, headset, business-cards | **Share** | `c.work ? 1 : 0` |
| portable-charger, usb-c-cable, snacks | **Share** | count 1 |
| devotional | **No** | the owner's personal item |
| liquids-bag | **Share** | `fly && !checked ? 1 : 0` |
| warm-jacket, gloves | **Share** | `cold ? 1 : 0` |
| umbrella, sunglasses | **Share** | `rain ? 1 : 0`, `hot ? 1 : 0` |
| deodorant, toothpaste, toothbrush | **Share** | toiletry kit, count 1 |
| hair-pomade | **No** | the owner's styling product |
| contacts | **Share, gated** by `me_vision` (contacts or both) | count `mornings + 1` |
| glasses | **Share, gated** by `me_vision` (glasses or both) | count 1 |

Shared: 24 ids (including the two gated ones). Not hers: 12.

### A2. New base items (every trip on her profile, unless a gate says otherwise)

Format: `id` | name | bag class | count rule | note. "multi" = the row can show a count above 1.

**Clothes (`CLOTHES`)**

| id | name | bag | count | note |
|---|---|---|---|---|
| work-tops | Work tops (blouses or knits) | CLOTHES | `c.work ? ceil(workDays * 0.75) : 0` multi | the short-trip lists agree on 3–4 tops in total; 0.75 allows one repeat with a different layer |
| casual-tops | Casual tops | CLOTHES | `max(1, ceil(ld * 0.75) + (c.work ? 1 : 0))` multi | the `+1` is one top for evenings on a work trip. 3 nights Business, 3 work days: 3 work + 1 casual |
| work-bottoms | Work trousers or skirt | CLOTHES | `c.work ? min(3, ceil(workDays / 2)) : 0` multi | the lists say 2–3 bottoms, mix and match |
| casual-bottoms | Casual bottoms (shorts, skirt, leggings or pants) | CLOTHES | `ld >= 2 ? 1 : 0` | jeans (shared) is the first pair; this is the second on leisure-heavy trips |
| dress-up-outfit | Dress or dressy outfit | CLOTHES | `dressUp ? 1 : 0` | the "one dress or jumpsuit that goes day to night" every list names |
| blazer | Blazer or dressy jacket | CLOTHES | `(c.work \|\| biz) ? 1 : 0` | "the power piece" in the work lists |
| dressy-shoes | Dressy shoes (heels or flats) | CLOTHES | `(c.work \|\| dressUp) ? 1 : 0` | which kind: question `t_heels` (C) |
| comfy-shoes | Comfortable walking shoes | CLOTHES | 1 | every list: one walking pair, one dressy pair, at most 3 pairs. Named so catalog entry `walking-shoes` hides by name |
| tights | Tights or hosiery | CLOTHES | `(biz \|\| (dressUp && cold)) ? 1 : 0` | also see D `spare-tights` |
| light-layer | Cardigan or light wrap | CLOTHES | 1 | planes and cold meeting rooms; the lists' "layer" |
| sleepwear | Sleepwear | CLOTHES | 1 | named like catalog entry `sleepwear`, which then hides by name on her profile |
| bras | Bras | CLOTHES | `min(3, max(1, ceil(nights / 2)))` multi | |
| sports-bra | Sports bras | CLOTHES | `workoutsThere` multi | one per workout, like gym shirts |
| boots | Boots or warm shoes | CLOTHES | `cold ? 1 : 0` | next to warm-jacket and gloves |
| sandals | Sandals | CLOTHES | `hot ? 1 : 0` | |
| sun-hat | Sun hat | CLOTHES | `hot ? 1 : 0` | |

**Accessories (`TECH`)**

| id | name | bag | count | note |
|---|---|---|---|---|
| purse | Purse or crossbody bag | TECH | 1 | personal item; stays with her |
| earbuds | Earbuds or headphones | TECH | 1 | replaces the owner's AirPods; not pack-last (she can move it) |

**Toiletry kit (`toiletry`, CLOTHES order)**

| id | name | count | note |
|---|---|---|---|
| hairbrush | Hairbrush or comb | 1 | |
| hair-ties | Hair ties and clips | 1 | |
| face-wash | Face wash | 1 | the minimum skincare; fuller routine from `me_skin` (C) |
| face-moisturizer | Moisturizer | 1 | named "Moisturizer" so catalog entry `moisturizer` hides by name |

**Counting the two lists together:** 24 shared + 12 base-new clothes/accessories/kit rows listed above = the base she
starts with. Of the 22 new rows (16 clothes, 2 accessories, 4 kit) several are 0 on a given trip, as with the owner's
list (for example `blazer` on a leisure trip with no dress nights, `boots` without cold weather).

### A3. What a typical trip looks like (a check, like the calibration trip)

3 nights, Business, 3 work days, 3 workouts, one Business night, drive, no weather, `bags: carryon + backpack`:

- Work tops 3, Casual tops 1, Work bottoms 2, Dress or dressy outfit 1, Blazer 1, Dressy shoes 1, Comfortable walking
  shoes 1, Tights 1, Light layer 1, Sleepwear 1, Bras 2, Sports bras 3, Workout tops 3, Workout bottoms 3, Gym shoes 1,
  Socks 6, Underwear 6, Jeans 1.
- Toiletry bag (pack last, with the toothbrush, toothpaste, deodorant, hairbrush, hair ties, face wash, moisturizer),
  Purse 1, Earbuds 1, Computer, Mouse, Charger, Headset, Business cards, Portable charger, USB-C cable, Snacks.
- The tops count (4) and bottoms count (2 + jeans) match the lists' formula of 3–4 tops and 2–3 bottoms.
