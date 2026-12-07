# Kids' packing research (chat K1, Amendment 7 / I6)

**Status of sources:** round 1 used no search. Round 2 (this version) ran 10 web searches to check the counts and
triggers. Every source is a **search summary only**: no page was opened. Counts changed by round 2 are marked
**[r2]**, and F lists what changed. Code was checked against `index.html` at `71f921a`.
All names are generic. Medicine rows name only common over-the-counter products, with no brand, dose or schedule.

Count notation: `n` = `c.nights`, `d` = `c.packedDays` (= nights today), `m` = `c.mornings`, `cold`/`hot`/`rain` =
`hasWx(c, ...)`, `leisure`/`business`/`both` = trip type. A kid never gets work or workout rows (I2), so none of the
count formulas below read `workDays` or `workoutsThere`. "Kit" = the toiletry kit. "Day bag" = a parent carries it
in the day bag (`order: TECH`, no kit). Counts are starting suggestions for K2, who decides final formulas.

## A. Age bands: base lists

Rows every band shares (same id, band-specific count/name where noted) are written once per band so K2 can copy
them. Ids are new (`k-` prefix, kebab-case) and distinct from every `RULES` / `HER_RULES` id.

### Baby (under 1)
| id | name | count | place |
|---|---|---|---|
| `k-bb-onesies` | Onesies or bodysuits | `min(d + 2, 10)` (spit-up and blowouts) | clothes |
| `k-bb-outfits` | Outfits (tops and bottoms, or sleepers) | `2 * d` **[r2: was `d`]** (sources: about 2 a day, fewer with laundry) | clothes |
| `k-bb-sleepers` | Sleepers or sleep sacks | `min(n, 3) ` (at least 1) | clothes |
| `k-bb-socks` | Socks or booties | `min(d, 5)` | clothes |
| `k-bb-bibs` | Bibs and burp cloths | `min(d + 1, 6)` | clothes |
| `k-bb-diapers` | Diapers | `d * 8 + 4` (clamp 1–60). **[r2: kept]** sources give 6–10 a day under 1 (8–12 newborn, 6–8 near 12 months) | day bag holds a day's worth; rest in bag |
| `k-bb-feeding` | Bottles or feeding supplies | 1 set | day bag |
| `k-bb-pacifier` | Pacifier or comfort item | 2 | day bag |
| `k-bb-blanket` | Light blanket | 1 | day bag |
| `k-bb-change-kit` | Changing pad and 2 spare outfits **[r2: was 1]** (sources: 1–2 spares in the carry-on) | day bag |
| `k-bb-jacket` | Warm jacket or snowsuit | `cold ? 1 : 0` | clothes |
| `k-bb-hat` | Warm hat and mittens | `cold ? 1 : 0` | clothes |
| `k-bb-sun-hat` | Sun hat | `hot ? 1 : 0` | clothes |
| `k-bb-rain-cover` | Light rain layer | `rain ? 1 : 0` | clothes |
| `k-bb-wash` | Baby wash and lotion | 1 | **kit** |
| `k-bb-diaper-cream` | Diaper rash cream | 1 | **kit** |
| `k-bb-brush` | Baby brush and nail clippers | 1 | **kit** |

### Toddler (1–3)
| id | name | count | place |
|---|---|---|---|
| `k-td-outfits` | Outfits (tops and bottoms) | `min(2 * d, d + 3)` **[r2: was `d + 1`]** (sources: about 2 a day plus extras) | clothes |
| `k-td-underwear` | Diapers or training pants | `d * 5 + 3` **[r2: was `d * 6 + 3`]** (clamp 1–50; sources: 4–6 a day at 18–24 months, 3–5 at 2–3); trainers `d + 2` | day bag holds a day's worth |
| `k-td-socks` | Socks | `d` | clothes |
| `k-td-pajamas` | Pajamas | `min(n, 3)` (at least 1) | clothes |
| `k-td-shoes` | Everyday shoes | 1 | clothes |
| `k-td-jacket` | Warm jacket | `cold ? 1 : 0` | clothes |
| `k-td-hat-gloves` | Warm hat and mittens | `cold ? 1 : 0` | clothes |
| `k-td-sun-hat` | Sun hat | `hot ? 1 : 0` | clothes |
| `k-td-rain` | Rain jacket | `rain ? 1 : 0` | clothes |
| `k-td-comfort` | Comfort toy or blanket | 1 | day bag (never in the checked bag) |
| `k-td-cup` | Sippy cup or water bottle | 1 | day bag |
| `k-td-spare` | Spare outfit for the day bag | 1 | day bag |
| `k-td-toothbrush` | Toothbrush and toothpaste | 1 | **kit** |
| `k-td-wash` | Kids' wash | 1 | **kit** |
| `k-td-diaper-cream` | Diaper or rash cream | 1 | **kit** |
| `k-td-hairbrush` | Hairbrush | 1 | **kit** |

### Child (4–12)
| id | name | count | place |
|---|---|---|---|
| `k-ch-shirts` | Tops | `d` (sources: about 1 a day plus 2 extras for ages 4–7, 1 a day for 8–12; bottoms are rewearable) | clothes |
| `k-ch-bottoms` | Pants or shorts | `max(2, ceil(d / 2))` | clothes |
| `k-ch-spare` | Spare outfit for the day bag **[r2: new]** | 1 (sources: a spare outfit within reach is the item parents most forget) | day bag |
| `k-ch-underwear` | Underwear | `d + 1` | clothes |
| `k-ch-socks` | Socks | `d` | clothes |
| `k-ch-pajamas` | Pajamas | `min(n, 3)` (at least 1) | clothes |
| `k-ch-shoes` | Everyday shoes | 1 | clothes |
| `k-ch-nice-outfit` | One nicer outfit | `leisure/both with a dressy night ? 1 : 0` (reuse `anyNight` dress nights) | clothes |
| `k-ch-jacket` | Warm jacket | `cold ? 1 : 0` | clothes |
| `k-ch-hat-gloves` | Warm hat and gloves | `cold ? 1 : 0` | clothes |
| `k-ch-sun-hat` | Sun hat | `hot ? 1 : 0` | clothes |
| `k-ch-rain` | Rain jacket | `rain ? 1 : 0` | clothes |
| `k-ch-bottle` | Water bottle | 1 | day bag |
| `k-ch-comfort` | Comfort toy | 1 | day bag |
| `k-ch-entertain` | Books, games or coloring | 1 | day bag (ties to `kid-activities`, see E) |
| `k-ch-toothbrush` | Toothbrush and toothpaste | 1 | **kit** |
| `k-ch-hairbrush` | Hairbrush or comb | 1 | **kit** |
| `k-ch-bath` | Kids' shampoo and body wash | 1 | **kit** |

### Teen (13–17)
Teens pack for themselves; keep it close to the adult shape.
| id | name | count | place |
|---|---|---|---|
| `k-tn-shirts` | Tops | `d` | clothes |
| `k-tn-bottoms` | Pants or shorts | `max(2, ceil(d / 2))` | clothes |
| `k-tn-underwear` | Underwear | `d + 1` | clothes |
| `k-tn-socks` | Socks | `d` | clothes |
| `k-tn-pajamas` | Sleepwear | 1 | clothes |
| `k-tn-shoes` | Everyday shoes | 1 | clothes |
| `k-tn-nice-outfit` | One nicer outfit | `dressy night ? 1 : 0` | clothes |
| `k-tn-jacket` | Warm jacket | `cold ? 1 : 0` | clothes |
| `k-tn-hat-gloves` | Warm hat and gloves | `cold ? 1 : 0` | clothes |
| `k-tn-sun-hat` | Sun hat or cap | `hot ? 1 : 0` | clothes |
| `k-tn-rain` | Rain jacket | `rain ? 1 : 0` | clothes |
| `k-tn-phone` | Phone and charger | 1 (chargers are a common forgotten item) | day bag |
| `k-tn-portable-charger` | Portable charger **[r2: new]** | 1 | day bag |
| `k-tn-headphones` | Headphones | 1 | day bag |
| `k-tn-toothbrush` | Toothbrush and toothpaste | 1 | **kit** (toothpaste: see B) |
| `k-tn-deodorant` | Deodorant | 1 | **kit** |
| `k-tn-hairbrush` | Hairbrush or comb | 1 | **kit** |
| `k-tn-wash` | Face wash and body wash | 1 | **kit** |
| `k-tn-period` | Period products | suggestion only, see C | kit |

## B. Shared by the family (packed once, Shared tab) — all "shared"

| id | name | shared | notes |
|---|---|---|---|
| `toothpaste` | Toothpaste | shared | already in `SHARED_IDS`; kids' rows use the shared tube, so `k-*-toothbrush` should be brush only if toothpaste is shared |
| `snacks` | Snacks | shared | already in `SHARED_IDS`; scale up with kids (see D / open decision 3) |
| `k-sh-wipes` | Baby wipes or wet wipes | shared | count 1 pack, 2 if `n >= 4`; baby/toddler only |
| `k-sh-firstaid` | Kids' first-aid pouch (bandages, tweezers, thermometer) | shared | Shared "First aid" group (I3), not the meds kit |
| `k-sh-sanitizer` | Hand sanitizer and tissues | shared | day bag |
| `k-sh-ointment` | All-purpose skin ointment and lip balm **[r2: new]** | shared | Shared "First aid" group; sources: pediatricians suggest it for dry skin, diaper rash and cabin air; generic, no dose |
| `k-sh-sunscreen` | Kids' sunscreen | shared | only when `hot` (or catalog sunscreen trigger); one tube per family |
| `k-sh-laundry` | Spare plastic bags (wet or soiled clothes) | shared | 1 |
| `k-sh-night-light` | Night light | shared | catalog `night-light` already exists; add `shared: true` |
| `k-sh-diaper-bag` | Diaper bag or day bag | shared | baby/toddler present |
| `k-sh-snack-bottle` | Refillable family water bottle | shared | optional |

## C. Suggestion-only items (catalog entries, `cat: 'family'` unless noted)

All suggestion `why` text says "Check your airline" / "check the rules" and never states a rule as fact.

| key | name | category | trigger |
|---|---|---|---|
| `kid-car-seat` | Car seat or booster | family | `transport = drive`, or fly + `around = rental`. **[r2]** "check your airline and rental company"; sources: airlines differ on free checking and an on-board seat usually needs a paid seat for the child |
| `travel-crib` | Travel crib or play yard | family | baby/toddler + `nights >= 1` + `stay` hotel/friends. **[r2]** `why`: "Hotels may have one, but not always: ask ahead, or bring your own"; sources say availability varies and own gear is safest |
| `kid-stroller-fly` | Compact stroller | family | **exists:** `travel-stroller` (baby only); extend to toddler, add flying trigger. **[r2]** "many airlines let you gate-check one; check your airline" |
| `swim-diapers` | Swim diapers | water | baby/toddler + swim (`f_swim`). **[r2]** count `3`, or `5` when `beachdays >= 3`; sources: 2–3 reusables plus a few disposables for occasional use, 4–6 for regular; many pools require them, "check the pool's rules"; a regular diaper is not a swim diaper |
| `kid-swim-gear` | Floaties or swim vest | water | kid + `f_swim`; "check the water rules" |
| `kid-tablet` | Kids' tablet | family | child + flying or long drive (`flight long/redeye` or `drive long`) |
| `kid-headphones` | Kids' headphones (volume-limited) | family | with `kid-tablet`, same trigger |
| `kid-white-noise` | Portable white noise machine | sleep | **exists:** `white-noise` (baby); keep one |
| `bottle-warmer` | Travel bottle warmer or cooler bag | family | baby + `nights >= 2` or flying |
| `high-chair-seat` | Portable booster seat or high chair | family | baby/toddler + `stay` rental/friends |
| `baby-gate` | Baby gate or outlet covers | family | baby/toddler + `stay` rental/friends |
| `kid-ear-protect` | Ear protection | family | child + `show` event or fireworks; or `sea` cruise |
| `kid-snacks-plane` | Plane activity bag | travel | kid + `transport = fly` |
| `kid-gum` | Lollipops or chewing gum (pressure) | travel | baby/toddler/child + flying |
| `kid-motion` | Motion sickness bag or wipes | health | kid + `drive long` or cruise; OTC motion relief by generic name only |
| `kid-sunscreen-baby` | Baby-safe mineral sunscreen | outdoors | baby + sunny |
| `kid-bug-spray` | Kids' bug spray | outdoors | kid + `f_bugs` (extend `bug-spray`) |
| `kid-ski-gear` | Kids' helmet and snow gear | ski | kid + `f_ski` (reuse snow rows with kid counts) |
| `kid-beach-toys` | Beach toys and a bucket | water | child + `sea` beach/both |
| `kid-cruise-club` | Kids' club paperwork / wristband | family | kid + `sea` cruise/both; "check your line" |
| `saline-drops` | Saline drops or nasal aspirator | health | kit `meds`; baby/toddler; generic OTC, no dose |
| `kid-pain-reliever` | Children's pain and fever reliever | health | **exists:** `kid-fever` (children's fever reducer); keep single entry |
| `kid-allergy` | Children's allergy relief | health | **do not** add as suggestion unless the parent asks; generic only |
| `kid-diaper-pail-bags` | Diaper disposal bags | family | baby/toddler |
| `kid-sleep-sack` | Sleep sack or travel blanket | sleep | baby/toddler |
| `kid-extra-clothes` | Extra outfits and a spare for the car | family | toddler/child + `drive` |
| `kid-id` | Kid's ID or passport | travel | kid + `intl` yes; "check requirements" |
| `kid-consent` | Travel consent letter | travel | kid + `intl`; "check the rules" |
| `kid-glasses-spare` | Spare glasses | family | optional; only if a quiz answer ever asks it |
| `kid-pillow` | Travel pillow or small pillow | sleep | child + `drive long` |
| `kid-ski-goggles` | Goggles | ski | kid + `f_ski` |
| `kid-water-shoes` | Water shoes | water | child/teen + `f_swim` |
| `kid-period-kit` | First-period starter kit | health | teen (her) only if K2/P2 adds a teen answer; otherwise skip |

| `blackout-shade` | Portable blackout shade **[r2: new]** | sleep | baby/toddler + `stay` hotel/rental |
| `kid-lip-balm` | Lip balm **[r2: new]** | toiletry | flying (dry cabin), any kid |
| `kid-charger` | Charger for the kid's tablet or devices **[r2: new]** | family | with `kid-tablet` |

(Entries above marked **exists** reuse a current catalog key; do not add a second.)

## D. Questions per kid (once per kid, trip-wide where noted)

Each is about one saved kid; asked inline on "Add someone" or the person form. All have a neutral option so skipping
changes nothing. At most 6; recommended to ask only the first 4.

| key | text | kind | options | neutral |
|---|---|---|---|---|
| `kd_diapers` | In diapers or pull-ups? | one | yes, no | `no` |
| `kd_naps` | Naps during the day? | one | yes, no | `no` |
| `kd_carseat` | Needs a car seat or booster? | one | yes, no, unsure | `unsure` |
| `kd_feeding` | Still on bottles or formula? | one | yes, no | `no` |
| `kd_swim` | Swims on this trip? | one | yes, no | `no` |
| `kd_sleepaid` | Sleeps with a comfort toy or noise? | one | yes, no | `no` |

Notes: baby band implies diapers, bottles, naps. Question `kd_diapers` should only show for baby/toddler.
Answers live with the kid in `state.people` / the trip snapshot (never a birth date).

## E. Overlaps with what exists

Checked: `grep -n "cat: 'family'"`, `grep -n "f_kids"`, `RULES`, `HER_RULES`.

| proposed | exists | decision |
|---|---|---|
| Snacks for the kids | `kid-snacks` (cat family, `f_kids`) and rule `snacks` in `RULES` (also shared) | **mark shared**: `snacks` in `SHARED_IDS` already; keep `kid-snacks` as a suggestion for the You tab |
| Games and coloring | `kid-activities` (`f_who(c, 'kids')`) | **reuse**; `k-ch-entertain` is a base row, so hide the suggestion with `hideIf: ['k-ch-entertain']` |
| Children's fever reducer | `kid-fever` (kit meds, `f_kids`) | **reuse**; shared first aid goes to Shared per I3, not meds kit |
| Thermometer | `thermometer` (kit meds, `f_kids`) | **reuse**; mark shared with `k-sh-firstaid` |
| Night light | `night-light` (cat family) | **mark shared** (`shared: true`) |
| Diapers and wipes | `diapers` (`f_who(c, 'baby')`) | **extend**: becomes a per-baby/toddler base row (`k-bb-diapers`, `k-td-underwear`); with a party, `diapers` hidden by `hideIf` |
| Bottles/formula | `baby-food` | **extend**: baby base row `k-bb-feeding` |
| Baby carrier | `baby-carrier` | **reuse** as suggestion |
| Travel stroller | `travel-stroller` (baby only) | **extend** to toddler, flying trigger |
| White noise | `white-noise` (cat sleep, baby) | **reuse** |
| Swim diapers | none | new |
| Sunscreen / bug spray / first aid | `sunscreen`, `bug-spray`, `first-aid` (kit toiletry/meds) | **mark shared** for kids; adult entries stay |
| Swimsuit, flip-flops, wet bag | `swimsuit`, `flip-flops`, `swimsuit-bag` | **extend** so they give each kid a count (K2) |
| Toothpaste, snacks | already in `SHARED_IDS` | **shared** |
| Toothbrush | `toothbrush` in `RULES` (kit) | new kid ids `k-*-toothbrush` (same item, different id since the name is "kid's"); never reuse the owner's id |
| Pajamas / sleepwear | `sleepwear` (catalog, `f_always`), `sleepwear` in `HER_RULES` | **new** `k-*-pajamas`; hide catalog `sleepwear` on kid tabs |
| Sun hat | `sun-hat` (HER_RULES), `hat` (RULES) | new `k-*-sun-hat` |
| Warm jacket, gloves, umbrella | `warm-jacket`, `gloves` (RULES) | new `k-*-jacket`, `k-*-hat-gloves` (same names would clash if shared by id) |
| Rain jacket | catalog `rain-jacket` (f_rain) | **hide on kid tabs**, base row covers it |
| Headphones | `airpods` (owner only), `earbuds` (her) | new `k-tn-headphones`, `kid-headphones` |
| Hairbrush | `hairbrush` (her) | new `k-*-hairbrush` |

Her-profile ids (`bras`, `tights`, `period-products`, …) are never reused for a teen; a teen who uses her rows should
be saved as a `her` person, not a kid.

## F. Sources and open decisions

**Sources (all "search summary only"; no page was opened).** Round 2 searches, each a query summary:
- diapers per day by age (summaries naming Pampers, Healthline, Science Insights);
- baby outfits per day (Babylist, LoveToKnow, Wild Junket, PatPat);
- toddler packing and forgotten items (The Points Guy, AAA, Reviewed, Safe in the Seat);
- kids 4–12 outfit counts (CBS News, PatPat, Skyscanner, Great Wolf Lodge);
- teen packing (CNN Underscored, Rustic Pathways, CabinZero, Our Globetrotters, Today);
- FAA child restraint guidance, and stroller and car-seat policies (FAA, Southwest, Delta, United, Frontier summaries);
- hotel cribs (Consumer Reports, The Points Guy, Fox News);
- swim diapers (CDC, Swim Outlet, Healthline, Pampers);
- what parents forget (Good Morning America, CHOP, Mumsnet, AAA, Cafemom);
- family road trip essentials (AAA, Roadtrippers, Safe in the Seat, Bright Horizons).
Counts are rules of thumb from blogs and retailers; sources disagree at the edges.

**Changed by round 2:** baby outfits `d` → `2 * d`; baby spare outfits 1 → 2; toddler outfits `d + 1` →
`min(2 * d, d + 3)`; toddler diapers `d * 6 + 3` → `d * 5 + 3`; swim diaper count added (3, or 5). **New rows:**
`k-ch-spare`, `k-tn-portable-charger`, `k-sh-ointment`, `blackout-shade`, `kid-lip-balm`, `kid-charger`. **Kept:**
baby diapers, child tops and bottoms, all trigger rules. **Cuts:** none; all published ids are kept.
**Not adopted:** "pack a spare top for the parent" (owner-side list, out of scope); antihistamine for children
(medicine; stays out, per rule).

**Open decisions for the coordinator.** I decided each of these:
1. **`KID_RULES` ids:** pin the `k-` ids in A (four bands, 17 + 16 + 17 + 17 rows). Kid clothes are
   per-band rows, not shared ids with `RULES`.
2. **`SHARED_IDS`:** add `k-sh-wipes`, `k-sh-firstaid`, `k-sh-sanitizer`, `k-sh-sunscreen`, `k-sh-laundry`,
   `k-sh-night-light` (or `shared: true` on catalog `night-light`), `k-sh-diaper-bag`. Keep `toothpaste` and `snacks`.
3. **Snacks scale:** `snacks` count stays 1 (largest rule count wins); add `kid-snacks` suggestion's count to scale
   with kids if wanted.
4. **Meds:** only generic OTC names appear (children's pain and fever reliever, saline drops, children's allergy
   relief). No dose, schedule or brand. Kid-medicine rows must be suggestions, never base rows.
5. **Rules language:** every suggestion `why` uses "check your airline / rental company / cruise line", never a fact.
6. **Teen** is a kid band, but a teen who wants adult rows should be added as a `him`/`her` person.
7. **Questions** (D): ask 4 at most on first release (`kd_diapers`, `kd_carseat`, `kd_swim`, `kd_naps`).
8. **No catalog entry duplicates** an existing key; extend existing entries instead.
