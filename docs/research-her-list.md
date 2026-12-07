# Research R1: a women's profile, plus beach and cruise lists

Status: complete first version (sections A to G). Research only: no app code. Written against commit
`bee8cf08` (branch `claude/pack-v4`): `RULES` (37 rules), the 27-question `QUIZ` (Amendment 5, G2) and the 130-entry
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

Shared: 25 ids (including the two gated ones). Not hers: 12.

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

**Counting:** 25 shared ids plus 22 new rows (16 clothes, 2 accessories, 4 kit) = 47 base rows. Several are 0 on a
given trip, as with the owner's list (for example `blazer` on a leisure trip with no dress nights, `boots` without cold
weather).

### A3. What a typical trip looks like (a check, like the calibration trip)

3 nights, Business, 3 work days, 3 workouts, one Business night, drive, no weather, `bags: carryon + backpack`:

- Work tops 3, Casual tops 1, Work bottoms 2, Dress or dressy outfit 1, Blazer 1, Dressy shoes 1, Comfortable walking
  shoes 1, Tights 1, Light layer 1, Sleepwear 1, Bras 2, Sports bras 3, Workout tops 3, Workout bottoms 3, Gym shoes 1,
  Socks 6, Underwear 6, Jeans 1.
- Toiletry bag (pack last, with the toothbrush, toothpaste, deodorant, hairbrush, hair ties, face wash, moisturizer),
  Purse 1, Earbuds 1, Computer, Mouse, Charger, Headset, Business cards, Portable charger, USB-C cable, Snacks.
- The tops count (4) and bottoms count (2 + jeans) match the lists' formula of 3–4 tops and 2–3 bottoms.

## B. Driven by the existing trip answers

Everything here uses answers the app already collects, so it needs no new question. "Share" ids keep their rule.

### B1. Core answers

| answer | what changes on her list |
|---|---|
| **Purpose** Business | work items on (`work-tops`, `work-bottoms`, `blazer`, `dressy-shoes`, `computer`, `mouse`, `charger`, `headset`, `business-cards`) |
| **Purpose** Leisure | those work items are 0; `casual-tops` uses all nights (`ld = nights`); `dressy-shoes` and `blazer` only on a dress night |
| **Purpose** Both | work items on for the work days; `casual-tops` covers the non-work days (`ld`) |
| **Dress nights** casual | nothing extra; casual tops and walking shoes cover it |
| **Dress nights** business casual | `dress-up-outfit` 1, `dressy-shoes` 1; `tights` 1 only when cold |
| **Dress nights** business | all of the above plus `blazer` 1 and `tights` 1; suggestions: `spare-tights`, `clear-polish`, `wrinkle-spray` (D), `lint-roller`, `travel-steamer` (exist) |
| **Work days** | `work-tops` = `ceil(0.75 × workDays)`, `work-bottoms` = `min(3, ceil(workDays / 2))`, `casual-tops` evening share (`ld`) |
| **Workouts there** | `gym-shirts`, `gym-shorts` and `sports-bra` = `workoutsThere`; `gym-shoes` 1; socks and underwear grow as today. Suggestions when > 0 and a work day follows: `dry-shampoo`, `shower-shoes`, `deodorant-wipes` (D) |
| **Leave-day workout** | unchanged: the toiletry bag stays in the pack-last group ("Pack after the gym") |
| **Weather cold** | `warm-jacket`, `gloves` (shared), `boots` 1, `tights` 1 on a dress night; suggestions exist (`scarf`, `warm-hat`, `thermal-layer`, `lip-balm`); add `hand-cream` (D) |
| **Weather rain** | `umbrella` (shared); suggestions: `rain-jacket` (exists), `anti-frizz-serum`, `water-shoes-or-boots`, `shoe-bag` (D) |
| **Weather hot** | `sunglasses` (shared), `sandals` 1, `sun-hat` 1; suggestions: `deodorant-wipes`, `cooling-towel` (exists), `hair-clips` (D); shorts or skirt pair via `casual-bottoms` (needs `ld >= 2`) |
| **Transport fly** | `liquids-bag` (shared, only without a checked bag); `purse` is the personal item; D adds `decant-bottles`, `luggage-tracker` (with a checked bag), `carryon-change`; her makeup and skincare creams count as liquids at security, which is why the quart bag matters more on her list (see G, TSA sources) |
| **Transport drive** | no base change; the exists-already entries `car-charger`, `phone-mount` apply |
| **Bags** | purse is TECH (stays with her); hair tools, shoes and clothes go CLOTHES (checked first). With a checked bag the quart bag is 0 and everything liquid rides in the toiletry bag. Carry-on only: `hair-dryer`, `flat-iron`, `curling-iron` still count, D's `mini-hair-tools` hint suggests travel-size tools |

### B2. The 27 quiz questions

One line each: what an answer changes on her list (a base count, a new item, or a suggestion). "—" = nothing new for her.

| question | answer → effect |
|---|---|
| intl | yes → `passport`, `no-fee-card` (exist), `dual-voltage-check` (D, hair tools), `modest-cover` (D, city) |
| flight | long or redeye → `hydrating-mist`, `hand-cream`, `heating-patch` (D), `compression-socks` (exists); `light-layer` is already base; redeye → `dry-shampoo` (D) and the existing `earplugs-eye-mask` |
| drive | — (`snacks` is shared; the existing driving entries apply) |
| around | transit → `crossbody-zip` (D) and `comfy-shoes` is already base; rental → none new; rideshare → — |
| stay | hotel → `hair-dryer` is skipped (hotels usually have one; only a non-hotel stay or "friends/rental" adds it); friends → `host-gift` (exists), `slippers` (exists); rental → `hair-dryer` counts, `detergent-pods` (exists) |
| pool | yes → `swimsuit` (exists, count from F), `cover-up` (exists), `shower-cap`, `swimsuit-bag` (D) |
| work | conference → `blister-pads` (exists), `lanyard-clip` (D); `comfy-shoes` is already base; present → `blazer` counts 1 even on a casual workwear answer, plus the existing `clicker`, `slides-usb`; clients → `dressy-jewelry` via `me_jewelry` dressy, `wrinkle-spray` (D); site → `work-boots`, `safety-glasses` (exist), `hair-ties` already base; office → — |
| kind | visit → `host-gift`; vacation → opens `vacation`; event → opens `event` |
| who | alone → `door-stop-alarm`, `personal-alarm` (D, solo travel safety); partner → —; kids or baby → `big-tote` (D), existing kid entries; baby also lets `me_nursing` suggestions show |
| event | wedding → `cocktail-dress` or `formal-gown` via `t_occasion`; suggestions `fashion-tape`, `wedding-gift` (exists); funeral → the existing `funeral-outfit`; party → `party-gift`; show → `clear-bag` (exists) and `crossbody-zip` |
| vacation | beach → section F; cruise → section F; city → `comfy-shoes` base, `crossbody-zip`; mountains → `warm-layer`, `blister-pads`; parks → `hiking-shoes`, `day-pack`, `sun-hat`; theme → `crossbody-zip`, `cooling-towel`, `poncho` |
| snow | ski, board or both → `sports-bra` count = `skidays` (one per mountain day, on top of workouts), `lip-spf` and `hand-cream` (D); the existing `thermal-layer`, `scarf`, `ski-socks` cover the rest |
| skidays | scales `sports-bra` (as above) and the exist-already `ski-socks` |
| skigear | own → — ; boots, rent, all → — (no profile difference) |
| outdoors | hike → `hair-clips` (D), `blister-pads` (exists); golf → `golf-skort` (D); run → `running-belt` (exists); water → swimsuit and F's beach counts; game → `crossbody-zip`, `clear-bag`; snow → `thermal-layer`, `hand-cream`; none → — |
| golf | own, rent → `golf-glove` and `golf-shoes` (exist); no profile change |
| bugs | yes → `bug-spray` (exists); her addition: `anti-itch` (OTC, D) |
| altitude | yes → `hydrating-mist`, `lip-balm` (exists), `hand-cream` (D); no → — |
| fitness | gym → `shower-shoes` (D); run → `running-light` (exists), `heating-patch` (D); class → `grip-socks` (exists), `shower-shoes`; swim → `swimsuit`, `goggles` (exist); `sports-bra` is already counted by `workoutsThere` |
| drinks | once or most → `going-out-outfit` (exists), `foldable-shoes` via `t_heels` heels, `hydration-packets`, `pain-reliever` (exist), `makeup-remover` (via `me_makeup`), `evening-bag` suggestion; most → `blister-pads` |
| tz | some or big → `earplugs-eye-mask` (exists), `hydrating-mist` |
| sleep | light → `earplugs-eye-mask` (exists); `satin-sleep-cap` (D) is gated by `me_hair_care` (long or leavein), not by this answer |
| health | stomach → `anti-diarrheal`, `antacid` (exist); allergies → `allergy-pills`, `eye-drops` (exist); motion → `motion-sickness` (exists) and `sea-bands` (F); none → — |
| laundry | yes → `detergent-pods` (exists); no → `sink-wash` (exists), D `delicates-wash-bag` for 4+ nights |
| photos | camera → existing; phone → `phone-tripod` exists; no profile difference |
| home | gifts → `tote-bag` (exists); bottles → `bottle-sleeve` (D) |
| downtime | read → `book`; watch → `downloaded-shows`; games → `playing-cards` (all exist); no profile difference |

Only a few of these are real profile differences. The rest simply confirm that her profile shares the existing catalog.

## C. New questions

15 questions: 10 are **about her** (answer once, apply to every trip; asked in her profile setup and editable in
Settings) and 5 are **about this trip**. Key prefix: `me_` (about her), `t_` (this trip). An unanswered question
unlocks nothing and counts as unknown, same as the existing quiz. Every one-choice question has a neutral option.
Where an answer changes a base count (`t_workwear`, `t_heels`, `t_occasion`) it should be a core trip answer or be
readable by `RULES` counts (see G, decision 3), because today only `c.a` reaches a rule's count.

### C1. The questions

**About her (profile, once)**

| key | text | kind | options (key: label) | shown | unlocks |
|---|---|---|---|---|---|
| `me_vision` | Glasses or contacts? | one | `none`: Neither · `glasses`: Glasses · `contacts`: Contacts · `both`: Both | always (profile) | glasses → `glasses`; contacts → `contacts` (`mornings + 1`), `contact-solution`, `lens-case`, `spare-glasses` (contacts only); both → all of these |
| `me_hair_tools` | Hair tools you bring? | multi, `only: ['none']` | `dryer`: Hair dryer · `straight`: Flat iron · `curl`: Curling iron or wand · `none`: None | always (profile) | dryer → `hair-dryer` (skipped on a hotel stay, which has one); straight → `flat-iron`; curl → `curling-iron`; any heat tool → `heat-protectant`. Abroad: D `dual-voltage-check` |
| `me_hair_care` | Hair care on trips? | multi, `only: ['none']` | `shampoo`: My own shampoo and conditioner · `style`: Styling products · `leavein`: Leave-in or oil · `long`: Long or thick hair · `none`: Hotel products are fine | always (profile) | `shampoo-conditioner`; `hair-styling`; `leave-in`; long → `wide-tooth-comb`, `claw-clips` |
| `me_makeup` | Makeup on trips? | one | `none`: None · `light`: A few basics · `full`: Full routine | always (profile) | light, full → `makeup-bag`, `makeup-remover`, `touch-up-kit`; full → `makeup-brushes` |
| `me_skin` | Skincare routine? | one | `basic`: Basic (wash and moisturize) · `full`: Several steps | always (profile) | basic → base `face-wash` and `face-moisturizer` only; full → `skin-serum`, `eye-cream`, `night-moisturizer` |
| `me_skin_needs` | Anything your skin needs? | multi, `only: ['none']` | `dry`: Dry skin · `breakouts`: Breakouts · `sensitive`: Sensitive skin · `none`: No | always (profile) | dry → `hand-cream`; breakouts → `spot-patches`; sensitive → `gentle-wipes`. Over-the-counter and generic only, never a prescription product |
| `me_sun` | Sun protection habits? | multi, `only: ['none']` | `face`: Sunscreen on my face every day · `burns`: I burn easily · `none`: Neither | always (profile) | face → `face-sunscreen` (every trip); burns → `sun-hat` (every trip), `uv-shirt` and `lip-spf` suggestions (D). Reference: dermatology guidance, SPF 30 or higher, broad spectrum, water resistant, reapply about every two hours outdoors |
| `me_nails` | Nails? | one | `bare`: Natural, no care · `polish`: Polish or gel · `press`: Press-ons or extensions | always (profile) | polish → `nail-kit`; press → `press-on-kit` |
| `me_jewelry` | Jewelry on trips? | one | `none`: None · `everyday`: A few everyday pieces · `dressy`: Everyday and dressy | always (profile) | everyday or dressy → `jewelry-pouch`; dressy → `dressy-jewelry` (on a dress night or occasion) |
| `me_nursing` | Nursing or pumping? | one | `none`: No · `pump`: Pumping · `nurse`: Nursing | **profile settings only** (never in a trip quiz); optional | pump → `breast-pump`, `pump-parts`, `milk-bags`, `pump-power`; nurse → `nursing-pads`, `nursing-cover`. Optional: skipping unlocks nothing. Stays on the phone |

**About this trip**

| key | text | kind | options | shown | unlocks |
|---|---|---|---|---|---|
| `t_workwear` | What do you wear to work there? | one | `casual`: Casual (jeans are fine) · `bizcasual`: Business casual · `suit`: Business formal · `uniform`: Uniform or branded top | `c.work` | `bizcasual` is the neutral and equals the base counts. casual → `blazer` 0 unless a Business night, `work-bottoms` 1; suit → `blazer` 1, `tights` 1, `dressy-shoes` 1; uniform → `work-tops` 0, `work-bottoms` 0, `uniform-tops` = `workDays` |
| `t_heels` | Dressy shoes? | one | `heels`: Heels · `flats`: Flats or low heel · `none`: None, my walking shoes | `dressy-shoes` count > 0 | heels → `foldable-shoes` (change into after), `heel-grips`; flats → name becomes "Dressy flats"; none → `dressy-shoes` 0. Existing `blister-pads` also suggested for heels |
| `t_occasion` | Anything dressy planned? | multi, `only: ['none']` | `cocktail`: Cocktail or semi-formal · `gown`: Formal gown or black tie · `none`: No | always | cocktail → `cocktail-dress`, `evening-bag`; gown → `formal-gown`, `garment-bag`, `evening-bag`; either one makes `dress-up-outfit` 0 so she does not get two dresses |
| `t_underlayers` | Under the dress? | multi, `only: ['none']` | `strapless`: Strapless or backless bra · `slip`: Slip or shapewear · `none`: Nothing special | a dress item is on the list (`dress-up-outfit`, `cocktail-dress`, `formal-gown`) or `event` is wedding or party | strapless → `strapless-bra`; slip → `shapewear-slip`; D adds `fashion-tape` |
| `t_period` | Plan for a period? | one | `likely`: Likely on the trip · `maybe`: Could start, be ready · `no`: Not expected | always, **last question**, optional | likely → `period-products`, `period-underwear`, `period-purse-kit`, `heat-patch`, and the existing `pain-reliever` suggestion; maybe → the same except `heat-patch`, with a "backup" label on `period-products`; no → nothing. Unanswered = skipped = nothing. **Sensitive: see C3** |

### C2. Items the questions unlock (rule rows for her profile)

All count 1 unless stated; `kit` rows show in the Toiletry bag group; "TECH" rows go with her purse and backpack.

| id | name | bag / kit | unlocked by |
|---|---|---|---|
| contact-solution | Contact lens solution (3.4 oz) | toiletry | `me_vision` contacts or both |
| lens-case | Lens case | toiletry | same |
| spare-glasses | Backup glasses | toiletry | `me_vision` contacts |
| hair-dryer | Hair dryer | CLOTHES | `me_hair_tools` dryer and not a hotel stay |
| flat-iron | Flat iron | CLOTHES | `me_hair_tools` straight |
| curling-iron | Curling iron or wand | CLOTHES | `me_hair_tools` curl |
| heat-protectant | Heat protectant spray | toiletry | any heat tool |
| shampoo-conditioner | Shampoo and conditioner (travel size) | toiletry | `me_hair_care` shampoo |
| hair-styling | Styling products | toiletry | `me_hair_care` style |
| leave-in | Leave-in conditioner or hair oil | toiletry | `me_hair_care` leavein |
| wide-tooth-comb | Wide-tooth comb | toiletry | `me_hair_care` long |
| claw-clips | Claw clips and spare hair ties | toiletry | `me_hair_care` long |
| makeup-bag | Makeup bag | toiletry | `me_makeup` light or full |
| makeup-remover | Makeup remover wipes or balm | toiletry | same |
| makeup-brushes | Makeup brushes or sponge | toiletry | `me_makeup` full |
| touch-up-kit | Touch-up kit for your purse (lip color, powder, mirror) | TECH | `me_makeup` light or full |
| skin-serum | Face serum | toiletry | `me_skin` full |
| eye-cream | Eye cream | toiletry | `me_skin` full |
| night-moisturizer | Night moisturizer or mask | toiletry | `me_skin` full |
| hand-cream | Hand cream | toiletry | `me_skin_needs` dry (also D: flight, cold, altitude) |
| spot-patches | Spot patches (over the counter) | toiletry | `me_skin_needs` breakouts |
| gentle-wipes | Gentle fragrance-free wipes | toiletry | `me_skin_needs` sensitive |
| face-sunscreen | Face sunscreen (SPF 30 or higher) | toiletry | `me_sun` face |
| nail-kit | Nail kit (file, polish remover wipes, touch-up color) | toiletry | `me_nails` polish |
| press-on-kit | Spare press-ons and glue | toiletry | `me_nails` press |
| jewelry-pouch | Jewelry pouch | TECH | `me_jewelry` everyday or dressy |
| dressy-jewelry | Dressy earrings and necklace | TECH | `me_jewelry` dressy and (dress night or `t_occasion`) |
| breast-pump | Breast pump | TECH | `me_nursing` pump |
| pump-parts | Spare pump parts and cleaning wipes | TECH | same |
| milk-bags | Milk storage bags and a small cooler bag | TECH | same |
| pump-power | Pump charger or batteries | TECH | same |
| nursing-pads | Nursing pads | toiletry | `me_nursing` nurse |
| nursing-cover | Nursing cover or wrap | TECH | same |
| uniform-tops | Uniform or branded tops | CLOTHES, count `workDays` multi | `t_workwear` uniform |
| foldable-shoes | Foldable flats or comfortable shoes to change into | CLOTHES | `t_heels` heels |
| heel-grips | Heel grips or cushions | CLOTHES | `t_heels` heels |
| cocktail-dress | Cocktail dress or dressy jumpsuit | CLOTHES | `t_occasion` cocktail |
| formal-gown | Formal gown | CLOTHES | `t_occasion` gown |
| evening-bag | Clutch or evening bag | TECH | `t_occasion` cocktail or gown |
| garment-bag | Garment bag or dress cover | CLOTHES | `t_occasion` gown |
| strapless-bra | Strapless or backless bra | CLOTHES | `t_underlayers` strapless |
| shapewear-slip | Slip or shapewear | CLOTHES | `t_underlayers` slip |
| period-products | Period products (trip plus 2 spare days; "backup supply" on maybe) | toiletry | `t_period` likely or maybe |
| period-underwear | Spare or period underwear | CLOTHES | same |
| period-purse-kit | A few period products in your purse | TECH | same |
| heat-patch | Heating patch (over the counter) | meds kit | `t_period` likely |

That is 46 rule rows unlocked by the 15 questions. Each of the 15 unlocks at least one row.

### C3. Notes on the sensitive questions

- `t_period` and `me_nursing` are optional. An unanswered one is simply absent (unknown), `no` and `none` are the neutral
  options, and nothing is added for them. They never appear in the "k of N answered" count as an unanswered nag: the
  count should skip them (decision for the build).
- Answers stay on the phone only: the app already stores quiz answers in `trip.quiz` in `localStorage`, and the repo
  and tests never contain them. Tests use made-up neutral names.
- **Copying a trip** (B) carries `quiz`. The period answer should not be copied to a new trip (decision 6 in G), because a
  copied "likely" would be wrong or intrusive next time.
- Item rows are plain wording: "Period products", never "your medicine". The only meds-kit row is `heat-patch`, an
  over-the-counter adhesive warmer. The existing `pain-reliever` suggestion stays generic ("Pain reliever (ibuprofen or
  naproxen)"). No row names a dose or schedule.
- The wording of both questions is deliberately plain ("Plan for a period?", "Nursing or pumping?").

## D. Suggestion-only items (the "Suggested for this trip" section)

Format as the catalog: `key` | name | cat (a `CATS` key) | bag class | trigger | why (short, tied to the trip). Nothing is added
without a tap. Keys are new and kebab-case (a script check against the 130 current keys is in G). Triggers use today's
helpers (`f_fly`, `f_cold`, `f_rain`, `f_hot`, `f_sunny`, `f_swim`, `f_out`, `qIs`, `dressUp`, `biz`); quiz-gated entries list
their quiz keys, including the new `me_` and `t_` keys, which assumes the build chat exposes profile answers on the
suggestion context (see G, decision 2). "Non-typical" marks ideas a person rarely lists.

| key | name | cat | bag | trigger | why |
|---|---|---|---|---|---|
| wrinkle-spray | Wrinkle-release spray | clothes | CLOTHES | `dressUp`, or work with `work: present` or `clients`; hidden on a cruise (see F) | Hotel rooms often lack an iron: spray, smooth, let dry |
| spare-tights | Spare tights | clothes | CLOTHES | `biz`, or `t_workwear: suit` | A run on day one shouldn't end the outfit |
| clear-polish | Clear nail polish | toiletry | toiletry | same as `spare-tights` | **Non-typical:** a dab stops a run in tights |
| fashion-tape | Fashion tape and safety pins | clothes | CLOTHES | `dressUp`, `t_occasion` not none, or `event` wedding or party | Holds a neckline or a hem in place |
| sewing-kit | Mini sewing kit | forgot | TECH | `dressUp` or `nights >= 3` | A button or a seam comes undone away from home |
| dry-shampoo | Dry shampoo | toiletry | toiletry | `workoutsThere > 0` and (`c.work` or `leaveDayWorkout`), or `flight: redeye` | Fresh hair after the gym or a night flight |
| shower-shoes | Shower shoes | fitness | CLOTHES | `fitness: gym` or `class`, or `pool: yes` | Hotel gym and pool floors |
| deodorant-wipes | Deodorant wipes | toiletry | toiletry | `f_hot`, `around: transit`, `vacation: city` or `theme` | A quick refresh between the gym, a walk and a meeting |
| hand-cream | Hand cream | toiletry | toiletry | `f_cold`, `f_longFlight`, or `f_high` (when `me_skin_needs: dry` it is already a base-unlock row, so hidden by name) | Dry air on planes, in the cold and up high |
| hydrating-mist | Hydrating face mist | toiletry | toiletry | `f_longFlight`, `f_high`, or `tz: big` | Cabin air is very dry |
| heating-patch | Heating patch (over the counter) | health | meds kit | `f_longFlight`, `drive: long`, `fitness: run`/`class`, `outdoors: hike`, `snow` ski/board/both | Sore back or neck after a long day sitting or on your feet. Same name as C's `heat-patch` row, so it hides when that is live |
| delicates-wash-bag | Delicates wash bag | clothes | CLOTHES | `laundry: yes`, or `nights >= 4` | Keeps bras and tights safe in a hotel or machine wash |
| shower-cap | Shower cap | toiletry | toiletry | `pool: yes`, `f_swim`, or `me_hair_care` long and a no-wash morning is plausible (`nights >= 3`) | Keeps a blowout dry or protects hair between washes |
| satin-sleep-cap | Satin sleep cap or scrunchie | sleep | CLOTHES | `me_hair_care` long or leavein | **Non-typical:** cuts morning tangles and frizz |
| dual-voltage-check | Dual-voltage hair tool or converter | abroad | CLOTHES | `c.abroad` and `me_hair_tools` is a heat tool | A foreign outlet can ruin a hair tool: check the label first |
| mini-hair-tools | Travel-size hair tools | travel | CLOTHES | carry-on only (no checked bag) and any heat tool | Fits a carry-on and heats fast |
| decant-bottles | Travel bottles (3.4 oz or less) | travel | toiletry | `f_fly` without a checked bag, and `me_skin: full`, `me_makeup: full` or any `me_hair_care` | Creams, serums and foundation count as liquids at security |
| luggage-tracker | Luggage tracker tag | travel | TECH | `f_fly` with a checked bag | **Non-typical:** find a delayed bag |
| carryon-change | A change of clothes in your carry-on | forgot | CLOTHES | `f_fly` with a checked bag, or a cruise trip | If the bag is late you still have tonight's outfit |
| crossbody-zip | Zip crossbody bag | trip | TECH | `around: transit`, `vacation: city`, `theme`, `event: show`, or a cruise with port days | Hands free, closes, harder to snatch |
| big-tote | Large tote bag | family | TECH | `f_kids` | Carries snacks, wipes and a change of clothes |
| door-stop-alarm | Door stop alarm | stay | TECH | `who: alone` and (`stay: hotel` or `rental`) | An extra lock on a hotel or rental door when you travel alone |
| personal-alarm | Personal safety alarm | stay | TECH | `who: alone` | A small loud keychain alarm |
| anti-frizz-serum | Anti-frizz serum | toiletry | toiletry | `f_rain`, or `f_hot` with `vacation: beach` or `cruise` | Humid or wet weather |
| water-shoes-or-boots | Waterproof shoes or boots | cold | CLOTHES | `f_rain` and (`around: transit`, `vacation: city`) | Wet feet end a walking day |
| shoe-bag | Shoe bags | forgot | CLOTHES | two or more shoe rows live (for example `dressy-shoes` and `comfy-shoes`), or `f_rain`, or `outdoors: hike` | Keeps dirty soles off clothes |
| packing-cubes | Packing cubes | forgot | CLOTHES | `nights >= 4`, or carry-on only on a flight | Almost every list names them: outfits stay together |
| wide-brim-hat | Sun hat | outdoors | CLOTHES | `f_sunny`; named "Sun hat" so it hides when the base `sun-hat` is live | Face, ears and neck in the sun |
| uv-shirt | Light UV shirt or rash guard | outdoors | CLOTHES | `me_sun: burns`, or `fc.uv >= 8`, or beach, cruise or snorkel answers | A sun-protective layer you don't have to reapply |
| lip-spf | Lip balm with SPF | toiletry | toiletry | `f_sunny` (the existing `lip-balm` is cold or altitude only) | Lips burn too |
| anti-itch | Anti-itch cream (over the counter) | health | meds kit | `bugs: yes`, or `f_bugs` | Bites and stings |
| hair-clips | Hair clips and a headband | toiletry | toiletry | `f_hot`, `outdoors: hike` or `golf`, `vacation: theme` | Hair off your neck |
| backup-bottoms | Dark spare bottoms | clothes | CLOTHES | `t_period` likely or maybe, or `f_longFlight`, or `f_kids` | A backup for spills, rain or surprises (the row's wording never names the reason) |
| hair-towel-wrap | Microfiber hair towel | water | CLOTHES | `pool: yes` or `f_swim`, and `me_hair_care` long | Dries long hair faster |
| swimsuit-bag | Wet bag for swimsuits | water | CLOTHES | `f_swim` | Keeps wet suits off clothes |
| sarong | Sarong | water | CLOTHES | `vacation: beach` or `cruise` | Cover-up, towel, blanket and shawl in one |
| earring-backs | Spare earring backs | toiletry | TECH | `me_jewelry` everyday or dressy | **Non-typical:** one lost back loses an earring |
| modest-cover | Light shawl for covering shoulders | abroad | CLOTHES | `c.abroad` and `vacation: city` or `kind: visit` | Some churches and temples ask for covered shoulders (check where you're going) |
| robe | Robe or wrap | sleep | CLOTHES | `stay: friends` or `rental`, or `pool: yes` | A shared hallway or a walk to the pool |
| lanyard-clip | Badge holder or lanyard clip | work | TECH | `work: conference` | A hands-free badge and a name card that stays put |
| golf-skort | Golf skort or shorts | outdoors | CLOTHES | `outdoors: golf` | Most courses have a dress code |
| bottle-sleeve | Bottle wrap or sleeve | forgot | CLOTHES | `home: bottles` | Cushions bottles in a suitcase |

That is 42 suggestion-only entries (4 flagged "non-typical" in the table; more in F).

## E. Existing catalog entries that need a profile gate or different wording

Entries that exist today (keys are stable). "Gate" = hide on her profile; "Reword" = same key, other name or why; "Extend" =
add a trigger.

| key | change | detail |
|---|---|---|
| beard-trimmer | **Gate** | hide on her profile |
| belt | **Gate** | today `f_always`. On her profile show only on a Business night or `t_workwear: suit` (her base list has no belt) |
| casual-shoes | **Gate** | her base has `comfy-shoes` and `sandals` (hot). Hide on her profile |
| sleepwear | none | her base `sleepwear` has the same name, so it is hidden by the existing same-name rule |
| walking-shoes | none | her base `comfy-shoes` is named "Comfortable walking shoes", so it hides by name |
| moisturizer | none | her base `face-moisturizer` is named "Moisturizer", so it hides by name |
| plane-layer | **Gate** | her base has `light-layer` (a cardigan or wrap); hide `plane-layer` when `light-layer` is live |
| nail-clippers | **Gate** | hide when C's `nail-kit` is live (it already includes a file and clippers) |
| cologne | **Reword** | name on her profile: "Perfume or body spray"; why unchanged |
| razor | **Reword** | on her profile why: "Legs and underarms" (name unchanged) |
| going-out-outfit | **Reword** | why: "Dinner or drinks out" (the name is already neutral) |
| formal-night | **Reword** | owner: "Formal night outfit"; her: show C's `cocktail-dress` or `formal-gown` instead (see F), so keep the entry for him only |
| pain-reliever | **Extend** | add `t_period` likely or maybe and `me_nursing` pump as triggers; quiz list gains `t_period` |
| eye-drops | **Extend** | add `me_vision` contacts or both (rewetting drops); quiz list gains `me_vision` |
| prescription-labels | **Extend** | add "a cruise embarkation" (keep meds and papers in the carry-on); still no drug names |
| power-strip | **Gate** | hide on a cruise (see F: most cabins ban surge protectors) |
| travel-steamer | **Gate** | hide on a cruise (see F: irons and steamers are usually restricted) |
| swimsuit | **Extend** | count scales from F's `beachdays` (and cruise nights) |
| sunscreen | **Extend** | count scales from `beachdays`; hide when `reef-safe-sunscreen` is live (F) |
| lip-balm | none | `lip-spf` (D) covers the sunny case |

Gated entries need a profile test in `when(c)` such as `c.profile === 'her'` (a new context field, see G, decision 2).
Seven gates (beard-trimmer, belt, casual-shoes, plane-layer, nail-clippers, power-strip, travel-steamer), four rewordings,
three extensions, two count changes.

## F. Beach and cruise (for anyone)

These lists do not depend on the profile. Items marked **(exists)** are catalog keys today; the rest are new keys (checked
against the catalog in G). Her profile adds nothing special beyond C's rows (for example `face-sunscreen`, `uv-shirt`,
`cocktail-dress`). The existing quiz already asks `vacation: beach` / `cruise`, `outdoors: water`, `pool`, `health: motion`.

### F1. Follow-up questions (shown like the ski ones, only after the parent answer)

| key | text | kind | options | shown | unlocks |
|---|---|---|---|---|---|
| `beachdays` | Days at the beach? | one | `1`, `2`, `3`, `4`, `5` ("5 or more") | `vacation` has beach, or `outdoors` has water | scales the beach counts in F2; unanswered, one per night (at least 1), like `f_skiDays` |
| `beachsetup` | How is the beach set up? | one | `resort`: Resort or hotel beach with towels and chairs · `public`: Public beach · `boat`: Boat or island day | after `beachdays` | resort → no `beach-towel`, `beach-chairs`, `beach-umbrella`; public → all three; boat → `dry-bag`, `water-shoes`, `sea-bands` |
| `beachact` | What will you do in the water? | multi, `only: ['none']` | `swim`: Swim · `snorkel`: Snorkel · `paddle`: Paddleboard or kayak · `surf`: Surf or bodyboard · `games`: Beach games · `none`: Just sit and read | after `beachdays` | snorkel → `snorkel-set`, `water-shoes`, `reef-safe-sunscreen`; paddle or surf → `uv-shirt`, `water-shoes`, `dry-bag`; games → `beach-games`; none → `book` (exists) |
| `embark` | When do you fly in? | one | `before`: The day before · `same`: The same day | `vacation` has cruise and the trip flies | before → `carryon-change`; same → `carryon-change`, `boarding-docs`, and `swimsuit` +1 in the carry-on |
| `formal` | Formal nights? | one | `none`: None, or I'll skip them · `one`: One · `two`: Two or more | `vacation` has cruise | scales `formal-night` (him) or `cocktail-dress` (her); `none` unlocks nothing. Unanswered: `nights >= 6 ? 2 : 1` (Carnival gives two on six nights or longer, one on five or fewer; other lines are looser) |
| `portdays` | Port days? | one | `1`, `2`, `3`, `4`, `5` ("5 or more") | `vacation` has cruise | scales day bags, shoes, sunscreen; unanswered, `max(1, nights - 2)` |
| `excursions` | What will you do in port? | multi, `only: ['none']` | `snorkel`: Snorkel or swim · `beach`: A beach day · `hike`: Hike or zip line · `tour`: City or food tour · `boat`: Boat or whale watching · `none`: Just walk around | `vacation` has cruise | snorkel → `snorkel-set`, `water-shoes`, `dry-bag`; beach → beach items; hike → `hiking-shoes` (exists), `day-pack` (exists); tour → `crossbody-zip`, `walking-shoes` (exists); boat → `sea-bands`, `dry-bag`, `uv-shirt`; every answer except none → `excursion-tickets` |
| `cabin` | Cabin? | one | `inside`: Inside, no window · `window`: Window or balcony | `vacation` has cruise | inside → `cabin-night-light`, `earplugs-eye-mask` (exists); window → nothing (neutral) |

Key notes for the build: `beachdays` and `portdays` use digit option keys (like `skidays`). The new questions should be
in the quiz pinned table (G2) after `vacation`. A trip with `beach` and `cruise` both answered gets both lists.

### F2. Beach list

Count rules: `beachDays` = `beachdays` answer (5 for "5 or more"), unanswered `max(1, nights)`.

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| swimsuit **(exists)** | Swimsuit | water | CLOTHES | `vacation: beach`, `outdoors: water`, `pool` | `min(4, ceil(beachDays / 2) + 1)`: one drying while one is worn |
| cover-up **(exists)** | Cover-up or rash guard | water | CLOTHES | beach, cruise, `f_swim` | `min(2, ceil(beachDays / 3))` |
| flip-flops **(exists)** | Flip-flops | water | CLOTHES | beach, cruise, `f_swim` | 1 |
| water-shoes | Water shoes | water | CLOTHES | `beachact` snorkel, paddle or surf; `beachsetup: boat`; cruise `excursions` snorkel, beach or boat | 1: rocky shores, boats and reefs |
| wide-brim-hat (D) | Sun hat | outdoors | CLOTHES | `f_sunny` | 1 |
| sunglasses-sun | Sunglasses | outdoors | TECH | `f_sunny` (the rule `sunglasses` is hot-weather only; named the same, so it hides when live) | 1: polarized lenses cut glare |
| beach-evening-layer | Light layer for the evening breeze | cold | CLOTHES | `vacation: beach` | 1 |
| sunscreen **(exists)** | Sunscreen | outdoors | toiletry | `f_sunny` | `min(3, ceil(beachDays / 3))` bottles; broad spectrum, SPF 30 or higher, water resistant, reapply about every two hours and after swimming (dermatology guidance) |
| reef-safe-sunscreen | Reef-safe sunscreen (mineral) | water | toiletry | `beachact` snorkel, or cruise `excursions` snorkel | 1; replaces `sunscreen` for the same trip; **claim to verify:** some places require it (not confirmed from an official page) |
| sunscreen-stick | Sunscreen stick for face and ears | outdoors | toiletry | `beachDays >= 2`, or `beachact` paddle or surf | **Non-typical:** the places a bottle misses |
| lip-spf (D) | Lip balm with SPF | toiletry | toiletry | `f_sunny` | 1 |
| after-sun **(exists)** | Aloe after-sun gel | outdoors | toiletry | `f_sunny` | 1 |
| uv-shirt (D) | Light UV shirt or rash guard | outdoors | CLOTHES | `beachact` paddle or surf, `me_sun: burns`, `fc.uv >= 8` | 1 |
| beach-towel **(exists)** | Beach towel | water | CLOTHES | `beachsetup: public` or `boat` (0 at a resort) | 1 |
| beach-chairs | Beach chairs | water | CLOTHES | `beachsetup: public` | 1 (check whether the rental place supplies them) |
| beach-umbrella | Beach umbrella or pop-up shade | water | CLOTHES | `beachsetup: public` and `f_hot` or `fc.uv >= 6` | 1 |
| beach-mat | Sand-proof beach mat | water | CLOTHES | `beachsetup: public` | **Non-typical:** a big sarong also works (`sarong`, D) |
| cooler-bag | Cooler bag with ice packs | water | CLOTHES | `beachsetup: public` or `boat` | 1: drinks and fruit |
| beach-bag | Beach bag (mesh or waterproof) | water | CLOTHES | `vacation: beach` or `f_swim` | 1; the existing `tote-bag` also fits (hide one by name if both are live) |
| dry-bag | Dry bag | water | TECH | `beachact` paddle or surf, `beachsetup: boat`, cruise snorkel or boat | 1: keys, wallet and phone stay dry |
| phone-pouch **(exists)** | Waterproof phone pouch | water | TECH | beach, cruise, `f_swim` | 1 |
| snorkel-set | Snorkel mask and snorkel | water | CLOTHES | `beachact` snorkel, or cruise `excursions` snorkel | 1: rented sets are often mediocre (Lonely Planet), a mask that fits is worth the room |
| goggles **(exists)** | Swim goggles and cap | water | CLOTHES | `fitness: swim` | 1 |
| beach-games | Beach games (paddle ball, cards, flying disc) | downtime | CLOTHES | `beachact` games | 1 |
| water-bottle **(exists)** | Water bottle | fitness | CLOTHES | outdoors, beach | 1 |
| zip-bags | Zip bags (wet suits, sandy items) | forgot | TECH | beach or cruise | 1 |
| swimsuit-bag (D) | Wet bag for swimsuits | water | CLOTHES | `f_swim` | 1 |
| hair-towel-wrap (D) | Microfiber hair towel | water | CLOTHES | `f_swim` and `me_hair_care` long | 1 |
| leave-in (C2) | Leave-in conditioner or oil | toiletry | toiletry | `me_hair_care` leavein, on a beach or cruise trip | 1: salt and sun dry hair out |
| cash-tips **(exists)** | Small bills for tips | forgot | TECH | beach vendors, resort | 1 |
| sea-bands | Acupressure wristbands | health | meds kit | `beachsetup: boat`, `excursions` boat, `health: motion` | 1 pair (OTC, no drug) |
| anti-itch (D) | Anti-itch cream (over the counter) | health | meds kit | `bugs` or `f_bugs` | 1 |
| carryon-change (D) | A change of clothes in your carry-on | forgot | CLOTHES | flying with a checked bag | 1 |

33 beach rows: 11 already in the catalog, 15 new keys (`beach-bag`, `beach-chairs`, `beach-evening-layer`, `beach-games`, `beach-mat`, `beach-umbrella`, `cooler-bag`, `reef-safe-sunscreen`, `sunglasses-sun`, `sunscreen-stick`, `zip-bags`, plus `dry-bag`, `sea-bands`, `snorkel-set`, `water-shoes`, which the cruise list shares), the rest defined in C or D.

### F3. Cruise list

Count rules: `formalNights` = `formal` answer (none 0, one 1, two 2), unanswered `nights >= 6 ? 2 : 1`;
`portDays` = `portdays` answer (5 for "5 or more"), unanswered `max(1, nights - 2)`; `seaDays` = `max(0, nights - portDays)`.

**Embarkation day (carry-on or day bag)**

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| boarding-docs | Boarding documents and passport | forgot | TECH | cruise | 1: you hand them over before the bags are back |
| passport **(exists)** | Passport | abroad | TECH | `c.abroad` or a cruise to another country | 1 (check your line's ID rules) |
| passport-copies **(exists)** | Copies of passport and ID | abroad | TECH | cruise | 1 |
| prescription-labels **(exists)** | Prescription labels | meds | meds kit | cruise embarkation (extension in E) | 1: meds stay in the carry-on in original packaging, not the checked bag |
| carryon-change (D) | A change of clothes in your carry-on | forgot | CLOTHES | cruise and flying, or `embark` | 1: first-night dinner and the bag may arrive late |
| swimsuit **(exists)** | Swimsuit | water | CLOTHES | cruise | in the carry-on on embarkation day (the pool opens before the cabin does) |
| sunscreen **(exists)** | Sunscreen | outdoors | toiletry | cruise | in the carry-on on embarkation day |
| usb-c-cable, charger, portable-charger | chargers | | TECH | shared base | one phone charger within reach |

**Cabin helpers**

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| cruise-lanyard **(exists)** | Lanyard for the cruise card | trip | TECH | cruise | 1: the card is your key, ID and payment |
| magnetic-hooks | Magnetic hooks | trip | TECH | cruise | 1 pack: cabin walls and doors are metal (hats, wet suits, bags) |
| over-door-organizer | Over-the-door organizer | trip | CLOTHES | cruise, `nights >= 4` | 1: cabins are small |
| cabin-power-strip | Power strip without surge protection (USB) | trip | TECH | cruise | 1: most lines ban surge protectors; extension cords are often banned too (**verify per line**) |
| wrinkle-spray (D) | Wrinkle-release spray | clothes | CLOTHES | cruise | 1: irons and steamers are usually restricted (**verify**), so no iron in the cabin |
| cabin-night-light | Night light | sleep | TECH | `cabin: inside` | **Non-typical:** an inside cabin is pitch dark |
| earplugs-eye-mask **(exists)** | Earplugs and eye mask | sleep | TECH | `cabin: inside`, light sleeper | 1 |
| laundry-bag **(exists)** | Laundry bag | clothes | CLOTHES | cruise, `nights >= 4` | 1 |
| detergent-pods **(exists)** | Laundry detergent pods | clothes | CLOTHES | cruise and `nights >= 7` | ship laundry costs extra |

**Formal or dressy nights**

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| formal-night **(exists)** | Formal night outfit | event | CLOTHES | him: cruise and `formal` one or two | `min(2, formalNights)`: a dark suit or jacket and dress shirt |
| cocktail-dress (C2) | Cocktail dress or dressy jumpsuit | | CLOTHES | her: cruise and `formal` one or two | `min(2, formalNights)`: lines say cocktail dress or pantsuit; "cruise formal" is less formal than it sounds |
| dressy-shoes (A2) | Dressy shoes | | CLOTHES | her | 1 |
| evening-bag (C2) | Clutch or evening bag | | TECH | her | 1 |
| smart-casual-dinner | One smart-casual dinner outfit | clothes | CLOTHES | cruise and `formal` none | 1: most mainline dining rooms ask for no swimwear or tank tops (lines vary) |
| deck-layer | Light jacket or wrap for the deck at night | cold | CLOTHES | cruise | 1 |

**Port days and excursions**

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| day-pack **(exists)** | Small day pack | trip | TECH | `portDays >= 1` | 1: a foldable backpack or tote; carries water, sunscreen, swimsuit |
| crossbody-zip (D) | Zip crossbody bag | trip | TECH | `portDays >= 2`, `excursions` tour | 1 |
| walking-shoes **(exists)** | Comfortable walking shoes | clothes | CLOTHES | `portDays >= 1` | 1 |
| water-shoes | Water shoes | water | CLOTHES | `excursions` snorkel, beach, boat | 1 |
| snorkel-set | Snorkel mask and snorkel | water | CLOTHES | `excursions` snorkel | 1 |
| dry-bag | Dry bag | water | TECH | `excursions` snorkel or boat | 1 |
| excursion-tickets | Excursion tickets (printed or saved offline) | trip | TECH | any `excursions` except none | 1: signal is poor in port |
| local-cash **(exists)** | Some local cash | abroad | TECH | `c.abroad` and `portDays >= 1` | 1 |
| ship-time-watch | A watch set to ship time | trip | TECH | cruise and `portDays >= 2` | **Non-typical:** a missed all-aboard time is not a joke; phone clocks follow the port |
| hiking-shoes **(exists)** | Hiking shoes | outdoors | CLOTHES | `excursions` hike | 1 |
| sunscreen **(exists)** | Sunscreen | outdoors | toiletry | cruise | `min(3, ceil(nights / 4))` bottles |
| swimsuit **(exists)** | Swimsuit | water | CLOTHES | cruise | `min(4, ceil(nights / 3) + 1)` |

**Sea days and the rest**

| key | name | cat | bag | trigger | count / why |
|---|---|---|---|---|---|
| book **(exists)** | A book or e-reader | downtime | TECH | cruise and `seaDays >= 1` | 1 |
| water-bottle **(exists)** | Water bottle | fitness | CLOTHES | cruise | 1: cruise cups are small (Lonely Planet) |
| motion-sickness **(exists)** | Motion sickness tablets | health | meds kit | cruise (default), `health: motion` | 1 |
| sea-bands | Acupressure wristbands | health | meds kit | cruise, `health: motion` | 1 pair |
| ginger-chews | Ginger chews | health | TECH | cruise, `health: motion` | 1: start before any queasiness (sources) |
| binoculars | Small binoculars | trip | TECH | `cabin: window`, or a scenic route (cold weather) | **Non-typical:** a balcony and a coast are worth it |
| hand-sanitizer **(exists)** | Hand sanitizer | toiletry | toiletry | cruise | 1: dining rooms and railings |

Cruise: 41 rows (the 42nd, `usb-c-cable`, is a shared base item). 11 new cruise-only keys (`boarding-docs`, `magnetic-hooks`,
`over-door-organizer`, `cabin-power-strip`, `cabin-night-light`, `smart-casual-dinner`, `deck-layer`, `excursion-tickets`,
`ship-time-watch`, `ginger-chews`, `binoculars`), plus the four keys shared with the beach list. Beach and cruise together add
26 new keys; the rest are existing catalog entries or rows defined in A, C or D.

### F4. Calendar and scaling summary

- Beach, `beachDays` 3 on a public beach, snorkeling: swimsuits 3, cover-ups 1, sunscreen 1, `reef-safe-sunscreen` 1,
  `beach-towel`, `beach-chairs`, `beach-umbrella`, `cooler-bag`, `snorkel-set`, `water-shoes`, `dry-bag`.
- Cruise, 7 nights, 4 port days, two formal nights, flying the same day, inside cabin: formal outfits 2, swimsuits 4,
  sunscreen 2, `boarding-docs`, `carryon-change`, `cabin-night-light`, `earplugs-eye-mask`, `magnetic-hooks`,
  `cabin-power-strip`, `crossbody-zip`, `day-pack`, `walking-shoes`.

## G. Sources and open decisions

### G1. How the research was done (read this first)

Every page fetch was blocked from this container: 10 pages were tried (the hosts `www.latterly.org`,
`nextlevelwardrobe.com`, `www.princess.com`, `www.nerdwallet.com`, `www.afar.com` (twice), `www.kayak.com`,
`www.resortpass.com`, `www.aad.org`, `wwwnc.cdc.gov`) and each failed to resolve (`getaddrinfo ENOTFOUND`). I did not try
to route around the block. **0 sources were opened; every source below was seen only as a search result summary**
(title, URL and the summary text of that search). Nothing in this document quotes a page; claims are paraphrased from the
summaries and marked in the text where they are unverified. Where I added an idea that no source covered (for example the
dark inside cabin, the ship-time watch, the door stop alarm, the TSA breast milk exemption) I say so in G3.

### G2. Sources (all summary-only)

**Women's business and short-trip packing**
1. whowhatwear.com, "11 Things to Always Pack on a Business Trip": https://www.whowhatwear.com/what-to-pack-business-trip (summary only; blazer, heels, wrinkle spray, lint roller, stain pen)
2. reviewed.com, "7 items women must pack for business travel": https://reviewed.com/home-outdoors/features/here-are-the-7-items-women-must-pack-for-business-travel (summary only, title and URL)
3. encircled.ca, "week long work trip packing list": https://www.encircled.ca/blogs/live/week-long-work-trip-packing-list (summary only)
4. encircled.co, "how to pack for a short business trip, carry on only": https://www.encircled.co/blogs/live/how-to-pack-for-a-short-business-trip-carry-on-only (summary only; the 10-piece formula)
5. roadwarriorette.boardingarea.com, "Packing List for a Four Day Business Trip": https://roadwarriorette.boardingarea.com/?p=3632 (summary only)
6. mmlafleur.substack.com, work-travel pieces: https://mmlafleur.substack.com/p/the-three-pieces-that-changed-the (summary only; four-day formula: 2 bottoms, 3 tops, 1-2 layers, 1 dress, two pairs of shoes)
7. latterly.org, "Complete Business Trip Packing List for Women": https://www.latterly.org/business-trip-packing-list-for-women/ (**fetch failed**; title only)
8. nextlevelwardrobe.com, "Women's Business Trip Packing List": https://nextlevelwardrobe.com/what-to-pack-business-trip-women/ (**fetch failed**; title only)
9. inc.com, "13 Must-Haves ... Pack Like a Boss": https://www.inc.com/lauren-rothman/13-must-haves-to-help-you-pack-like-a-boss-this-holiday-season.html (summary only; mini steamer)
10. awaytravel.com, "The Business Travel Packing Guide": https://www.awaytravel.com/blogs/the-away-pages/business-travel-packing-guide (summary only)
11. senreve.com, "Business Travel Clothes for Women": https://www.senreve.com/blogs/the-handle/business-travel-clothes-for-women (title only)
12. bcdtravel.com, "How to pack a business travel capsule wardrobe": https://www.bcdtravel.com/how-to-guides/how-to-pack-a-capsule-wardrobe-for-business-trips/ (summary only)
13. smartertravel.com, "weekend packing list": https://www.smartertravel.com/weekend-packing-list/ (summary only; skip shower items and hair tools when the hotel supplies them)
14. rothys.com, "Packing List for a Weekend Trip": https://rothys.com/blogs/lifestyle/weekend-packing-list (summary only; 1-2 bottoms, shoe count)
15. aarp.org, "packing light tips": https://www.aarp.org/entertainment/beauty-style/packing-light-tips/ (summary only; T-shirt dress, two swimsuits)
16. purewow.com, "What to Pack for a Weekend Trip": https://www.purewow.com/travel/what-to-pack-for-a-weekend-trip (summary only)
17. kayak.com, "travel essentials for women": https://www.kayak.com/news/travel-essentials-for-women/ (summary only; period products full supply plus buffer days, wipes)
18. beistravel.com, "15 Stylish Travel Essentials for Women": https://eu.beistravel.com/blogs/news/15-stylish-travel-essentials-for-women (summary only)
19. awellstyledlife.com, "things people forget to pack": https://awellstyledlife.com/things-people-forget-to-pack/ (summary only; blister-prevention socks)
20. cabinzero.com, "travel essentials for women": https://www.cabinzero.com/blogs/packing-tips/travel-essentials-for-women (title only)
21. herpackinglist.com, "traveling on your period": https://herpackinglist.com/traveling-on-your-period/ (summary only)

**Period and women's health items (over-the-counter only)**
22. yahoo.com lifestyle, "The ultimate guide to traveling on your period": https://www.yahoo.com/lifestyle/ultimate-guide-traveling-period-because-040045888.html (summary only; spare underwear, dark or loose clothes, small kit in the day bag)
23. lonelyplanet.com, "manage period trip": https://www.lonelyplanet.com/articles/manage-period-trip-asia-sanitary-products (summary only)
24. purewow.com, "what to pack for your period on vacation": https://www.purewow.com/beauty/what-to-pack-for-your-period-on-vacation (summary only; heating pad)
25. contiki.com, "Travelling on your period": https://www.contiki.com/six-two/article/travelling-on-your-period/ (summary only)

**Travel health, skin and security rules**
26. AAD, sunscreen pages: https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen and https://www.aad.org/public/diseases/skin-cancer/prevent/sunscreen-apply (**fetch failed**; summary only: SPF 30+, broad spectrum, water resistant, reapply about every two hours and after swimming or sweating; FDA water-resistant labels are 40 or 80 minutes)
27. AMA, "What doctors wish patients knew about wearing sunscreen": https://www.ama-assn.org/delivering-care/chronic-diseases/what-doctors-wish-patients-knew-about-wearing-sunscreen (title only)
28. CDC Yellow Book, "Travel Health Kits": https://wwwnc.cdc.gov/travel/yellowbook/2020/health-care-abroad/travel-health-kits and "Pack Smart": https://wwwnc.cdc.gov/travel/page/pack-smart (summary only; over-the-counter pain and fever relievers, antacids, antidiarrheals, antihistamines, motion sickness, hand sanitizer, eye drops; keep medicines in the carry-on with copies of prescriptions)
29. Johns Hopkins Medicine, "Traveler's First-Aid Kit": https://www.hopkinsmedicine.org/health/wellness-and-prevention/travelers-firstaid-kit (title only)
30. TSA, contact lenses: https://tsa.gov/travel/security-screening/whatcanibring/items/contact-lenses (summary only; lenses are not liquids, solution follows 3-1-1, empty cases do not)
31. lens.com, "3-1-1 rule for contact lenses": https://www.lens.com/www.lens.com/eyestyle/tips-advice/whats-the-3-1-1-rule-for-contact-lenses-what-tsa-allows/ (summary only; backup glasses)
32. awaytravel.com / afar.com, "TSA liquid rules" and "3-1-1": https://www.awaytravel.com/blogs/the-away-pages/tsa-liquid-rules , https://afar.com/magazine/the-tsas-3-1-1-rule-for-liquids-in-carry-on-luggage (summary only; creams, gels and pastes count)
33. newbeauty.com, "what skin care products to bring on vacation": https://www.newbeauty.com/what-skin-care-products-to-bring-on-vacation (summary only; dermatologist quotes about sun protection)

**Beach**
34. afar.com, "The Ultimate Beach Packing List for a Weeklong Vacation": https://www.afar.com/magazine/the-ultimate-beach-vacation-packing-list (**fetch failed**; summary only)
35. kayak.com, "beach vacation packing list": https://www.kayak.com/news/beach-vacation-packing-list (**fetch failed**; summary only)
36. resortpass.com, "beach packing list": https://www.resortpass.com/blog/beach-packing-list/ (**fetch failed**; title only)
37. wtop.com, "beach packing list: 33 essentials": https://wtop.com/news/2023/05/beach-packing-list-33-essentials-to-bring (summary only)
38. nbcnews.com Select, "best beach essentials": https://www.nbcnews.com/select/shopping/best-beach-essentials-rcna216297 (title only)
39. neutrogena.com, "best sunscreen for your beach vacation": https://www.neutrogena.com/the-bar/skin-care/the-ultimate-guide-to-best-sunscreen-for-your-beach-vacation.html (summary only; a brand page, weigh it as marketing: mineral formulas, reef-safe claims)
40. refinery29.com, "packing for a beach vacation": https://refinery29.com/en-us/packing-for-a-beach-vacation (summary only)

**Cruise**
41. princess.com, cruise packing list: https://www.princess.com/en-int/blog/cruise-packing-list (**fetch failed**; summary only: documents and medicines in original packaging)
42. nerdwallet.com, "The Ultimate Cruise Packing List": https://www.nerdwallet.com/travel/learn/what-to-pack-for-a-cruise-packing-list (**fetch failed**; summary only)
43. lonelyplanet.com, "What to pack for a cruise": https://www.lonelyplanet.com/articles/packing-guide-cruise (summary only; key-card lanyard, reusable bottle, snorkel gear)
44. afar.com, "The Essential Cruise Packing List": https://www.afar.com/magazine/how-to-pack-for-a-cruise-cruise-packing-list-and-tips (**fetch failed**; summary only)
45. chase.com, "The ultimate cruise packing list": https://chase.com/personal/credit-cards/education/basics/the-ultimate-cruise-packing-list (summary only; ship laundry costs extra)
46. fodors.com, "Packing for your cruise": https://www.fodors.com/cruises/packing-for-your-cruise (summary only; change of clothes in the carry-on)
47. foxnews.com, "How to pack for a cruise": https://foxnews.com/travel/how-to-pack-for-a-cruise.amp (summary only)
48. royalcaribbean.com, "Must-pack items for a cruise": https://www.royalcaribbean.com/guides/must-pack-items-for-a-cruise (summary only; water shoes for excursions)
49. carnival.com, "Ultimate Cruise Packing Tips for First-Timers": https://www.carnival.com/awaywego/cruising-fun/ultimate-cruise-packing-tips-for-first-timers (summary only; resealable bags for phones on water excursions)
50. disneycruise.disney.go.com, "Packing List for Disney Cruises": https://disneycruise.disney.go.com/guest-services/cruise-packing-list/ (summary only; perishable food and coolers limits)
51. cruisecritic.com, "ultimate guide to packing for a cruise": https://www.cruisecritic.com/articles/the-ultimate-guide-to-packing-for-a-cruise (title only)
52. travelmarketreport.com, "Suggested Dress Codes for Each Major Cruise Line": https://www.travelmarketreport.com/cruises/articles/here-are-the-suggested-dress-codes-for-each-major-cruise-line (summary only; Carnival "Cruise Elegant" one night on five nights or fewer, two on six or longer; Royal Caribbean casual, smart casual, formal; Norwegian "Freestyle")
53. thepointsguy.com, "what to wear: cruise dress codes": https://thepointsguy.com/guide/what-to-wear-cruise-dress-codes (title only)
54. islands.com, "Cruise Ship Dress Codes Explained": https://www.islands.com/1968359/cruise-ship-dress-code-explained-what-pack/ (summary only)
55. Cruise cabin helpers (magnetic hooks, non-surge power strips, lanyards): islands.com https://www.islands.com/1638290/what-to-pack-for-a-cruise/ , rd.com magnetic hooks (https://rd.com/?p=614354) and thetravel.com https://www.thetravel.com/cruise-packing-tips/ (summaries only)

Counts: 55 numbered entries (some group two or three pages of one host). **Opened: 0. Summary-only: 55** (a fetch was tried and failed for
entries 7, 8, 26, 34, 35, 36, 41, 42 and 44; entries marked "title only" give no summary text).

### G3. Ideas with no source (unverified, flagged as such)

- Dark inside cabins and the night light; the watch set to ship time; the door stop alarm and personal alarm for solo travel;
  luggage tracker tags; satin sleep cap; sunscreen stick for face and ears; spare earring backs; clear polish for tights.
- Irons and steamers are usually restricted in cruise cabins: believed true across lines, **not confirmed in any summary I saw**.
- "Some destinations require reef-safe sunscreen": one summary said so and itself said it could not be verified.
- Breast milk and formula as a security exemption (for a nursing or pumping traveler): common knowledge, **check tsa.gov**;
  the document only adds the pump rows, it makes no security claim.
- Churches and temples that ask for covered shoulders (`modest-cover`): common practice, no source seen.

### G4. Open decisions for the coordinator

1. **Profile model.** I assumed one device-level `profile` choosing a `RULES` array (shared ids plus new ones) and a profile
   field on the suggestion context (`c.profile`). A name-override seam is needed for three shared ids (`gym-shirts` "Workout
   tops", `gym-shorts` "Workout bottoms (leggings or shorts)", plus the dress-shoes rename on the flats answer). If overrides
   are not wanted, give those three new ids (`workout-tops`, `workout-bottoms`) and lose tick continuity across a profile switch.
2. **About-her answers and `c.me`.** The ten `me_*` answers apply to every trip. They need a home (device settings), a way to
   be read by `RULES` counts and by suggestion `when(c)` (for example `c.me`), and a way to list their keys in an entry's
   `quiz` array (or a separate `me` array). Not copied by "Copy trip" because they are not per-trip.
3. **Base counts that read a question.** `t_workwear`, `t_heels` and `t_occasion` change base rows (`blazer`, `work-tops`,
   `dressy-shoes`, `dress-up-outfit`). Today a rule's `count` reads only `c.a`. Recommend making these three core trip
   answers (like `tripType`), asked on the new-trip screen, rather than quiz questions.
4. **Tops count.** I use `ceil(workDays × 0.75)` for work tops (short-trip lists say 3 to 4 tops) and 0.75 of leisure days.
   The owner's rule is one per day; if she prefers one per day, change the factor and nothing else.
5. **Hotel hair dryer.** I assume a hotel has one (one summary said to skip hair tools when the hotel supplies them), so
   `me_hair_tools: dryer` adds nothing on a hotel stay. Flip this if she wants her own dryer everywhere.
6. **Period and nursing questions.** Optional, no nag in the answered count, never copied with a trip, answers stay on the
   phone. Open: should the checklist rows show a neutral label ("Personal supplies") instead of "Period products", for a
   shared screen? I recommend a setting; the default wording is plain and direct.
7. **Same-name hiding is fragile.** Six rows rely on an exact name match to hide a catalog entry (`sleepwear`, `moisturizer`,
   `walking-shoes`, `heating-patch`, `hand-cream`, `wide-brim-hat`/`sunglasses-sun`). A rename in the catalog chat breaks it
   silently; consider hiding by key instead.
8. **Cruise-line policies.** Power strips with surge protection and irons or steamers are suggested as gated off (E), but I
   could not open any cruise line page. Recommend soft wording ("most lines ban...") and a "check your line" `why`.
9. **Calibration limit.** The existing rule: at most 25 suggestions with no answers. His list shows 17 with no answers; on hers the
   gates in E (`belt`, `casual-shoes`, `beard-trimmer`) and same-name hiding (`sleepwear`) remove about four, so at most 17 and
   probably 13 or 14. None of D is `f_always` (all are gated).
10. **Beach and cruise questions are for anyone.** F1 adds 8 questions to the quiz. They could go in a dedicated "Beach" or
    "Cruise" step only after `vacation` is answered; `formal` and `embark` should be asked after `portdays`.
11. **Scale of her base list.** 47 base rows (25 shared, 22 new) against 37 on his list. Several are 0 on a short trip.
    Review whether `casual-bottoms`, `boots`, `sandals` and `sun-hat` are worth the extra rows.
12. **Safety wording.** `door-stop-alarm` and `personal-alarm` are generic travel-safety ideas, not women-only, and only
    appear when traveling alone; consider showing them to either profile.

### G5. Summary counts (for the coordinator)

| section | count |
|---|---|
| A: base list | 25 shared ids, 12 existing ids dropped, 22 new base rows (47 base rows) |
| B: answer mappings | 27 quiz rows + 15 core-answer rows |
| C: questions | 15 (10 about her, 5 about this trip); 46 rule rows unlocked |
| D: suggestion-only entries | 42 |
| E: catalog changes | 7 gates, 4 rewordings, 3 extensions, 2 count changes |
| F: beach and cruise | 8 new questions; 33 beach rows; 41 cruise rows; 26 new keys |
| G: sources | 55 (0 opened, 55 summary-only) |
