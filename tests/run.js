// Pack List tests: one Playwright/Chromium file.
// Run: NODE_PATH=$(npm root -g) node tests/run.js        (one test: ... node tests/run.js "golden")
// Each test gets a fresh browser context at 390×844 with index.html loaded over file:// and an empty state.
// Any page error or console error fails the test. All one scope: B, C, D and F prefix their constants b_, c_, d_, f_.
// Test data uses made-up item names only (see SPEC Amendment 2, privacy rule).
const { chromium } = require('playwright');
const path = require('path');

const PAGE_URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const TESTS = [];
function test(name, fn) { TESTS.push({ name, fn }); }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error((msg ? msg + ': ' : '') + 'expected ' + e + '\n      got ' + a);
}
// In-page helpers (defined in index.html): __reset() empty state, __trip(partialAnswers, extra) creates a trip
// through the same path as Make my list, __today('YYYY-MM-DD') fixes the clock.
const CALIBRATION = {
  start: '2027-01-30', end: '2027-02-02', workDays: 3, workoutsThere: 3, leaveDayWorkout: true,
  dressNights: ['business'], transport: 'drive', weather: [], bags: ['carryon', 'backpack'],
};
// a built list as { groupKey: [[id, count], ...] }, plus group titles and removed items
async function listOf(page, answers, extra) {
  return page.evaluate(([a, x]) => {
    const t = __trip(a, x), l = buildList(t), out = { titles: {}, removed: l.removed.map(i => [i.id, i.removedBy]) };
    l.groups.forEach(g => { out[g.key] = g.items.map(i => [i.id, i.count]); out.titles[g.key] = g.title; });
    return out;
  }, [answers, extra || {}]);
}
const ids = rows => (rows || []).map(r => r[0]);
// textContent, not innerText: CSS uppercases some headings
const textOf = (page, sel) => page.locator(sel).first().textContent();

// ==== A tests ====
const a_SCREENSHOT_IDS = ['gym-shirts', 'gym-shorts', 'gym-shoes', 'socks', 'underwear', 'work-shirts',
  'casual-shirts', 'dress-pants', 'dress-jacket', 'jeans', 'hat', 'toiletries', 'ipad', 'charging-station',
  'airpods', 'computer', 'mouse', 'charger', 'portable-charger', 'devotional', 'business-cards', 'snacks',
  'usb-c-cable'];
const a_BEYOND = ['dress-shoes', 'belt', 'headset', 'deodorant', 'toothpaste', 'toothbrush', 'hair-pomade', 'contacts',
  'glasses'];

test('golden: calibration trip builds exactly the owner\'s list', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal), l = buildList(t);
    return l.groups.map(g => ({ key: g.key, title: g.title,
      items: g.items.map(i => [i.id, i.count, i.label, i.bag]) })).concat([{ removed: l.removed.length }]);
  }, CALIBRATION);
  eq(r, [
    { key: 'last', title: 'Pack after the gym', items: [
      ['toiletries', 1, 'Toiletry bag', 'carryon'], ['ipad', 1, 'iPad', 'backpack'],
      ['charging-station', 1, 'Charging station', 'backpack'], ['airpods', 1, 'AirPods', 'backpack']] },
    { key: 'toiletry', title: 'Toiletry bag', items: [
      ['deodorant', 1, 'Deodorant', 'carryon'], ['toothpaste', 1, 'Toothpaste', 'carryon'],
      ['toothbrush', 1, 'Toothbrush', 'carryon'], ['hair-pomade', 1, 'Hair pomade', 'carryon'],
      ['contacts', 4, '4 Contacts (pairs)', 'carryon'], ['glasses', 1, 'Glasses', 'carryon']] },
    { key: 'carryon', title: 'Carry-on', items: [
      ['gym-shirts', 3, '3 Gym shirts', 'carryon'], ['gym-shorts', 3, '3 Gym shorts', 'carryon'],
      ['gym-shoes', 1, 'Gym shoes', 'carryon'], ['socks', 6, '6 Socks', 'carryon'],
      ['underwear', 6, '6 Underwear', 'carryon'], ['work-shirts', 3, '3 Merrill shirts', 'carryon'],
      ['casual-shirts', 3, '3 Casual shirts', 'carryon'], ['dress-pants', 1, 'Dress pants', 'carryon'],
      ['dress-jacket', 1, 'Dress jacket', 'carryon'], ['dress-shoes', 1, 'Dress shoes', 'carryon'],
      ['belt', 1, 'Belt', 'carryon'], ['jeans', 1, 'Jeans', 'carryon'], ['hat', 1, 'Hat', 'carryon']] },
    { key: 'backpack', title: 'Backpack', items: [
      ['computer', 1, 'Computer', 'backpack'], ['mouse', 1, 'Mouse', 'backpack'], ['charger', 1, 'Charger', 'backpack'],
      ['headset', 1, 'Headset', 'backpack'], ['portable-charger', 1, 'Portable charger', 'backpack'],
      ['devotional', 1, 'Devotional book', 'backpack'],
      ['business-cards', 1, 'Business cards', 'backpack'], ['snacks', 1, 'Snacks', 'backpack'],
      ['usb-c-cable', 1, 'Charging cable (USB-C)', 'backpack']] },
    { removed: 0 },
  ]);
  const all = r.slice(0, 4).flatMap(g => g.items.map(i => i[0]));
  eq(all.filter(id => !a_SCREENSHOT_IDS.includes(id)).sort(), a_BEYOND.slice().sort(),
    'only items beyond the screenshot');
  eq(a_SCREENSHOT_IDS.filter(id => !all.includes(id)), [], 'every screenshot item is on the list');
  eq((await page.evaluate(() => RULES.filter(r => r.beyond).map(r => r.id))).sort(), a_BEYOND.slice().sort());
  // and the checklist shows it, kit rows tagged with their bag, and no meds kit while it has nothing in it
  const text = await page.locator('main').textContent();
  for (const s of ['Pack after the gym', '6 Socks', '3 Merrill shirts', 'Charging cable (USB-C)', '0 of 32 packed']) {
    assert(text.includes(s), 'checklist shows "' + s + '"');
  }
  eq(await page.locator('[data-group="toiletry"] .tag').allTextContents(), Array(6).fill('Carry-on'));
  eq(await page.locator('[data-group="meds"]').count(), 0);
});

test('conditional: fly adds the liquids bag to the suitcase', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { transport: 'fly' }));
  assert(ids(l.carryon).includes('liquids-bag'), 'liquids bag');
});

test('conditional: cold adds a warm jacket and gloves', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { weather: ['cold'] }));
  eq(ids(l.carryon).slice(-2), ['warm-jacket', 'gloves']);
  assert(!ids(l.backpack).includes('umbrella') && !ids(l.backpack).includes('sunglasses'));
});

test('conditional: rain adds an umbrella, hot adds sunglasses (backpack)', async ({ page }) => {
  let l = await listOf(page, Object.assign({}, CALIBRATION, { weather: ['rain'] }));
  eq(ids(l.backpack).slice(-1), ['umbrella']);
  assert(!ids(l.carryon).includes('warm-jacket'));
  l = await listOf(page, Object.assign({}, CALIBRATION, { weather: ['hot'] }));
  eq(ids(l.backpack).slice(-1), ['sunglasses']);
  l = await listOf(page, Object.assign({}, CALIBRATION, { weather: ['cold', 'rain', 'hot'] }));
  eq(ids(l.backpack).slice(-2), ['umbrella', 'sunglasses']);
});

test('conditional: Business casual only adds dress pants', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { dressNights: ['bizcasual', 'casual'] }));
  const s = ids(l.carryon);
  assert(s.includes('dress-pants'), 'dress pants');
  for (const id of ['dress-jacket', 'dress-shoes', 'belt']) assert(!s.includes(id), id + ' left out');
  const c = await listOf(page, Object.assign({}, CALIBRATION, { dressNights: ['casual'] }));
  for (const id of ['dress-pants', 'dress-jacket', 'dress-shoes', 'belt']) assert(!ids(c.carryon).includes(id), id);
  const b = await listOf(page, Object.assign({}, CALIBRATION, { dressNights: ['business', 'business'] }));
  eq(b.carryon.filter(r => r[0].startsWith('dress') || r[0] === 'belt'),
    [['dress-pants', 1], ['dress-jacket', 1], ['dress-shoes', 1], ['belt', 1]], 'one each however many nights');
});

test('conditional: no workouts leaves out gym clothes and their socks', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { workoutsThere: 0 }));
  const s = ids(l.carryon);
  for (const id of ['gym-shirts', 'gym-shorts', 'gym-shoes']) assert(!s.includes(id), id);
  eq(l.carryon.filter(r => r[0] === 'socks' || r[0] === 'underwear'), [['socks', 3], ['underwear', 3]]);
  eq(l.removed, [], 'zero counts are not "removed"');
});

test('conditional: 0 nights (a day trip)', async ({ page }) => {
  const l = await listOf(page, { start: '2027-03-10', end: '2027-03-10', workDays: 1, workoutsThere: 0,
    leaveDayWorkout: false, dressNights: ['business'], transport: 'drive', weather: [] });
  const s = ids(l.carryon);
  for (const id of ['socks', 'underwear', 'casual-shirts', 'gym-shirts', 'dress-pants']) assert(!s.includes(id), id);
  eq(l.carryon.find(r => r[0] === 'work-shirts'), ['work-shirts', 1]);
  eq(await page.evaluate(() => state.trips[0].answers.dressNights), [], 'no dress nights on 0 nights');
});

test('pack-last group title both ways', async ({ page }) => {
  let l = await listOf(page, CALIBRATION);
  eq(l.titles.last, 'Pack after the gym');
  l = await listOf(page, Object.assign({}, CALIBRATION, { leaveDayWorkout: false }));
  eq(l.titles.last, 'Pack the morning you leave');
  eq(ids(l.last), ['toiletries', 'ipad', 'charging-station', 'airpods']);
  assert(!ids(l.carryon).includes('toiletries') && !ids(l.backpack).includes('ipad'), 'last items leave their bag');
});

test('standing changes: applied from the trip\'s snapshot, never to existing trips', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const before = __trip(cal);
    state.standing = { add: [{ id: 'x-sun', name: 'Sunscreen', bag: 'backpack', count: 1, last: false,
      consumable: true }], remove: ['hat'], delta: { socks: -1 } };
    const after = __trip(cal);
    state.standing = { add: [], remove: [], delta: {} };   // later changes don't reach a trip either
    const lb = buildList(findTrip(before.id)), la = buildList(findTrip(after.id));
    const find = (l, id) => l.groups.flatMap(g => g.items).find(i => i.id === id);
    return { beforeHat: !!find(lb, 'hat'), beforeSocks: find(lb, 'socks').count,
      beforeSnap: findTrip(before.id).standing,
      afterHat: !!find(la, 'hat'), afterSocks: find(la, 'socks').count, afterSun: find(la, 'x-sun'),
      removed: la.removed.map(i => [i.id, i.removedBy]) };
  }, CALIBRATION);
  eq([r.beforeHat, r.beforeSocks], [true, 6], 'the older trip is untouched');
  eq(r.beforeSnap, { add: [], remove: [], delta: {}, never: [], last: {} });
  eq([r.afterHat, r.afterSocks], [false, 5], 'remove and delta applied');
  eq([r.afterSun.name, r.afterSun.bag, r.afterSun.consumable, r.afterSun.extra],
    ['Sunscreen', 'backpack', true, 'standing']);
  eq(r.removed, [['hat', 'standing']]);
  await page.locator('.removed-toggle').click();
  assert((await textOf(page, '[data-removed="hat"]')).includes('always skipped'),
    'standing removal says always skipped');
  await page.locator('[data-removed="hat"] [data-act="putBack"]').click();
  eq(await page.evaluate(() => [state.trips[0].standing.remove, state.standing.remove]), [[], []],
    'put back edits this trip\'s snapshot only');
});

test('overlay: absolute counts, removals, extras, zero counts dropped', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal, { overlay: { counts: { socks: 4, gloves: 2, hat: 1 }, removed: ['mouse', 'umbrella'],
      extras: [{ id: 'x-1', name: 'Tripod', bag: 'backpack', count: 2 }] } });
    const l = buildList(t), all = l.groups.flatMap(g => g.items);
    const f = id => all.find(i => i.id === id);
    return { socks: [f('socks').count, f('socks').edited, f('socks').label], gloves: !!f('gloves'),
      hat: f('hat').edited, tripod: [f('x-1').label, f('x-1').bag], removed: l.removed.map(i => [i.id, i.removedBy]) };
  }, CALIBRATION);
  eq(r.socks, [4, true, '4 Socks'], 'override is absolute');
  eq(r.gloves, false, 'an override never brings back an item the rules left out');
  eq(r.hat, false, 'an override equal to the rule count is not "edited"');
  eq(r.tripod, ['2 Tripod', 'backpack']);
  eq(r.removed, [['mouse', 'trip']], 'umbrella has count 0, so it is not listed as removed');
});

test('ticks record a count and survive answer changes', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-act="tick"][data-id="socks"]').click();
  eq(await page.evaluate(() => state.trips[0].packed), { socks: 6 });
  assert((await textOf(page, '.bar-label')).includes('1 of 32 packed'));
  await page.locator('[data-act="editAnswers"]').click();
  await page.locator('[data-act="draftStep"][data-id="workoutsThere"][data-arg="1"]').click();
  await page.locator('[data-act="makeList"]').click();
  eq(await page.evaluate(() => [state.view.name, state.trips.length, state.trips[0].answers.workoutsThere,
    state.trips[0].packed]), ['trip', 1, 4, { socks: 6 }]);
  assert((await textOf(page, '[data-item="socks"]')).includes('pack 1 more'), 'shows pack 1 more');
  assert((await textOf(page, '.bar-label')).includes('0 of 32 packed'));
  await page.locator('[data-act="tick"][data-id="socks"]').click();
  eq(await page.evaluate(() => state.trips[0].packed), { socks: 7 }, 'tapping packs the rest');
  await page.locator('[data-act="tick"][data-id="socks"]').click();
  eq(await page.evaluate(() => state.trips[0].packed), {}, 'tapping again unticks');
});

test('dates: parsed by parts, nights across a month end, display format', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2026-12-07');
    return [daysBetween('2027-01-30', '2027-02-02'), dateStr(parseDate('2027-01-30')), addDays('2027-01-30', 3),
      daysBetween('2027-03-13', '2027-03-15'), fmtRange('2026-12-08', '2026-12-11'),
      fmtRange('2027-01-30', '2027-02-02'),
      fmtRange('2026-12-30', '2027-01-02'), fmtRange('2026-12-09', '2026-12-10'), todayStr(), isDate('2027-02-30')];
  });
  eq(r, [3, '2027-01-30', '2027-02-02', 2, 'Tue Dec 8 – Fri Dec 11 · 3 nights',
    'Sat Jan 30 – Tue Feb 2, 2027 · 3 nights',
    'Wed Dec 30, 2026 – Sat Jan 2, 2027 · 3 nights', 'Wed Dec 9 – Thu Dec 10 · 1 night', '2026-12-07', false]);
});

test('migrate fills defaults; cleanState drops empty and unknown fields; round trip', async ({ page }) => {
  const r = await page.evaluate(() => {
    const m = migrate({ trips: [{ id: 't1', start: '2027-01-30', end: '2027-02-02', junk: 1,
      answers: { workDays: '2', weather: ['hot', 'cold', 'snow'], dressNights: ['business', 'gala'] } }],
    view: { name: 'trip', tripId: 't1' }, extra: true });
    const clean = cleanState(m), again = migrate(JSON.parse(JSON.stringify(clean)));
    __trip({ start: '2027-01-30', end: '2027-02-02', leaveDayWorkout: false, tripType: 'personal' }, { name: 'Denver',
      quiz: { drinks: 'most', outdoors: ['hike', 'water'] },
      overlay: { counts: { socks: 4 }, removed: ['hat'], bags: { mouse: 'carryon' }, last: { ipad: 'out', socks: 'in' },
        extras: [{ id: 'x-a', name: 'Tripod', bag: 'backpack', count: 1 }] },
      packed: { socks: 4 }, place: { name: 'Denver', region: 'Colorado', country: 'US', lat: 39.74, lon: -104.99 },
      forecast: { fetchedAt: 9, days: [{ date: '2027-01-30', hi: 41.5, lo: 20, pop: 60, uv: 3.5 }], elev: 1612,
        suggests: ['cold', 'rain'],
        declined: ['rain'] },
      notes: { forgot: [{ id: 'f1', text: 'Razor', bag: 'suitcase' }], unneeded: [], doneAt: 5 } });
    const full = clone(state), round = migrate(JSON.parse(JSON.stringify(cleanState(full))));
    return { m, clean, same: JSON.stringify(again) === JSON.stringify(m),
      fullSame: JSON.stringify(round) === JSON.stringify(full), empty: migrate(null), notObj: migrate([1, 2]) };
  });
  eq(r.m.trips[0], { id: 't1', created: 0, name: '', start: '2027-01-30', end: '2027-02-02',
    answers: { workDays: 2, workoutsThere: 3, leaveDayWorkout: true, dressNights: ['business'], transport: 'drive',
      weather: ['cold', 'hot'], bags: ['carryon', 'backpack'], tripType: 'work' },
    overlay: { counts: {}, removed: [], extras: [], bags: {}, last: {} }, packed: {}, repacked: {},
    notes: { forgot: [], unneeded: [], doneAt: null }, copiedFrom: null,
    standing: { add: [], remove: [], delta: {}, never: [], last: {} }, place: null, forecast: null, suggestSkipped: [], quiz: {},
    party: [], shared: null });   // Amendment 7: no people on the trip
  eq(r.m.view, { name: 'trip', tripId: 't1' });
  eq(r.clean, { v: 1, trips: [{ id: 't1', created: 0, start: '2027-01-30', end: '2027-02-02',
    answers: { workDays: 2, workoutsThere: 3, leaveDayWorkout: true, dressNights: ['business'], transport: 'drive',
      weather: ['cold', 'hot'], bags: ['carryon', 'backpack'] } }], view: { name: 'trip', tripId: 't1' } });
  assert(r.same, 'migrate(cleanState(s)) equals s');
  assert(r.fullSame, 'round trip of a trip with every field');
  eq(r.empty, { v: 1, trips: [], standing: { add: [], remove: [], delta: {}, never: [], last: {} }, draft: null,
    view: { name: 'home', tripId: null }, profile: null, me: {}, people: [] });
  eq(r.notObj.trips, []);
});

test('corrupt save is kept aside and the app starts fresh with a banner', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('pack-list-v1', '{"v":1,"trips":[{"id":'));
  await page.reload();
  eq(await page.evaluate(() => [localStorage.getItem('pack-list-v1-corrupt'), state.trips.length]),
    ['{"v":1,"trips":[{"id":', 0]);
  assert((await textOf(page, '.banner')).includes('started fresh'), 'banner');
  await page.locator('[data-act="dismissBanner"]').click();
  eq(await page.locator('.banner').count(), 0);
  await page.reload();
  eq(await page.locator('.banner').count(), 0, 'no banner once the fresh state is saved');
});

test('saved state survives a reload, and only pack-list- keys are used', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal, { name: 'Denver' }); }, CALIBRATION);
  await page.locator('[data-act="tick"][data-id="hat"]').click();
  await page.reload();
  eq(await page.evaluate(() => [state.view.name, state.trips[0].name, state.trips[0].packed]),
    ['trip', 'Denver', { hat: 1 }]);
  eq(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('pack-list-'))), []);
});

test('new trip: first-trip defaults, the questions, Make my list', async ({ page }) => {
  await page.evaluate(() => __today('2027-01-28'));
  await page.locator('[data-act="newTrip"]').click();
  eq(await page.evaluate(() => [state.view.name, state.draft.start, state.draft.end, state.draft.answers]),
    ['newTrip', '2027-01-28', '2027-01-31', { workDays: 3, workoutsThere: 3, leaveDayWorkout: true, dressNights: [],
      transport: 'drive', weather: [], bags: ['carryon', 'backpack'], tripType: 'work' }]);
  await page.fill('[data-input="draftName"]', 'Denver');
  await page.fill('[data-change="draftStart"]', '2027-01-30');
  eq(await page.evaluate(() => state.draft.end), '2027-02-02', 'moving the leave date keeps the nights');
  await page.fill('[data-change="draftEnd"]', '2027-02-03');
  eq(await page.evaluate(() => [state.draft.answers.workDays, state.draft.answers.workoutsThere]), [4, 4],
    'work days and workouts follow nights on the first trip');
  assert((await textOf(page, '.range')).includes('4 nights'));
  await page.locator('[data-act="draftStep"][data-id="workDays"][data-arg="-1"]').click();
  await page.locator('[data-act="draftLeave"][data-arg="no"]').click();
  await page.locator('[data-act="draftStep"][data-id="dressNights"][data-arg="1"]').click();
  await page.locator('[data-act="draftStep"][data-id="dressNights"][data-arg="1"]').click();
  await page.locator('[data-act="dressLevel"][data-id="1"][data-arg="bizcasual"]').click();
  await page.locator('[data-act="draftTransport"][data-arg="fly"]').click();
  await page.locator('[data-act="draftWeather"][data-arg="rain"]').click();
  await page.locator('[data-act="draftWeather"][data-arg="cold"]').click();
  await page.fill('[data-change="draftEnd"]', '2027-02-02');
  await page.locator('[data-act="draftBags"][data-arg="checked"]').click();
  await page.locator('[data-act="draftBags"][data-arg="carryon"]').click();
  await page.locator('[data-act="draftBags"][data-arg="backpack"]').click();
  await page.locator('[data-act="draftBags"][data-arg="checked"]').click();   // the last bag can't be turned off
  eq(await page.evaluate(() => state.draft.answers), { workDays: 3, workoutsThere: 3, leaveDayWorkout: false,
    dressNights: ['business', 'bizcasual'], transport: 'fly', weather: ['cold', 'rain'], bags: ['checked'], tripType: 'work' });
  await page.locator('[data-act="draftBags"][data-arg="backpack"]').click();
  await page.fill('[data-change="draftEnd"]', '2027-01-29');
  assert(await page.locator('[data-act="makeList"]').isDisabled(), 'no list while return is before leave');
  await page.fill('[data-change="draftEnd"]', '2027-02-02');
  await page.evaluate(() => { state.standing.remove = ['hat']; });
  await page.locator('[data-act="makeList"]').click();
  const t = await page.evaluate(() => [state.view.name, state.draft, state.trips.length, state.trips[0].name,
    state.trips[0].start, state.trips[0].end, state.trips[0].standing.remove]);
  eq(t, ['trip', null, 1, 'Denver', '2027-01-30', '2027-02-02', ['hat']], 'trip made, standing snapshotted');
  eq(await page.evaluate(() => buildList(state.trips[0]).groups.map(g => g.key)),
    ['last', 'toiletry', 'checked', 'backpack']);
  assert((await textOf(page, '.top h1')).includes('Denver'));
  assert((await textOf(page, '[data-group="last"] h2')).includes('Pack the morning you leave'));
});

test('new trip: defaults to the most recent trip\'s answers without its dates; cancel', async ({ page }) => {
  await page.evaluate(cal => { __today('2027-03-01'); __trip(Object.assign({}, cal, { transport: 'fly' }),
    { name: 'Denver' }); }, CALIBRATION);
  await page.evaluate(() => openNewTrip({}));
  eq(await page.evaluate(() => [state.draft.name, state.draft.start, state.draft.end, state.draft.answers.transport,
    state.draft.answers.dressNights, state.draft.editingTripId, state.draft.place]),
  ['', '2027-03-01', '2027-03-04', 'fly', ['business'], null, null]);
  await page.locator('[data-act="cancelDraft"]').click();
  eq(await page.evaluate(() => [state.view.name, state.draft, state.trips.length]), ['home', null, 1]);
});

test('edit answers keeps ticks, overlay and the standing snapshot', async ({ page }) => {
  await page.evaluate(cal => __trip(cal, { overlay: { removed: ['mouse'] }, packed: { hat: 1 } }), CALIBRATION);
  await page.evaluate(() => { state.standing.remove = ['jeans']; });
  await page.locator('[data-act="editAnswers"]').click();
  assert((await textOf(page, '.top h1')).includes('Edit answers'));
  assert((await textOf(page, '[data-act="makeList"]')).includes('Update my list'));
  await page.locator('[data-act="draftWeather"][data-arg="hot"]').click();
  await page.locator('[data-act="makeList"]').click();
  eq(await page.evaluate(() => { const t = state.trips[0];
    return [state.trips.length, t.answers.weather, t.packed, t.overlay.removed, t.standing.remove]; }),
  [1, ['hot'], { hat: 1 }, ['mouse'], []]);
});

test('checklist tweaks: count stepper, reset, remove, put back, add an item', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="socks"]').click();
  await page.locator('[data-act="countStep"][data-id="socks"][data-arg="1"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.counts), { socks: 7 });
  assert((await textOf(page, '[data-item="socks"]')).includes('edited'), 'edited mark');
  await page.locator('[data-item="socks"] [data-act="resetCount"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.counts), {});
  await page.locator('[data-act="editItem"][data-id="mouse"]').click();
  await page.locator('[data-act="removeItem"][data-id="mouse"]').click();
  eq(await page.locator('[data-item="mouse"]').count(), 0);
  assert((await textOf(page, '.removed-toggle')).includes('Removed (1)'));
  eq(await page.locator('[data-removed="mouse"]').count(), 0, 'collapsed');
  await page.locator('.removed-toggle').click();
  await page.locator('[data-removed="mouse"] [data-act="putBack"]').click();
  eq(await page.locator('[data-item="mouse"]').count(), 1);
  await page.locator('[data-group="backpack"] [data-act="addOpen"]').click();
  await page.keyboard.type('Tripod');
  await page.locator('[data-act="addStep"][data-arg="1"]').click();
  await page.locator('[data-act="addSave"][data-arg="trip"]').click();
  const x = await page.evaluate(() => state.trips[0].overlay.extras[0]);
  eq([x.name, x.bag, x.count, x.last, x.id.startsWith('x-')], ['Tripod', 'backpack', 2, false, true]);
  assert((await page.locator('[data-group="backpack"]').innerText()).includes('2 Tripod'));
  await page.locator('[data-group="last"] [data-act="addOpen"]').click();
  await page.fill('[data-input="addName"]', 'Phone');
  await page.keyboard.press('Enter');
  eq(await page.evaluate(() => state.trips[0].overlay.extras.map(e => [e.name, e.last])),
    [['Tripod', false], ['Phone', true]]);
  assert((await textOf(page, '[data-group="last"]')).includes('Phone'));
});

test('settings: back up downloads a file when sharing is not available', async ({ page }) => {
  await page.evaluate(cal => { __today('2027-02-01'); __trip(cal, { name: 'Denver' }); }, CALIBRATION);
  await page.evaluate(() => { navigator.share = undefined; });
  await page.locator('[data-act="openSettings"]').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  eq(dl.suggestedFilename(), 'pack-list-backup-2027-02-01.json');
  const data = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
  eq([data.v, data.trips.length, data.trips[0].name], [1, 1, 'Denver']);
  assert((await page.locator('main').innerText()).includes('Pack List v'), 'about shows the version');
});

test('settings: restore asks first and keeps the old state', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal, { name: 'Old' }); }, CALIBRATION);
  await page.locator('[data-act="openSettings"]').click();
  const backup = JSON.stringify({ v: 1, trips: [{ id: 'r1', start: '2027-05-01', end: '2027-05-03', name: 'Boise' },
    { id: 'r2', start: '2027-06-01', end: '2027-06-02' }] });
  await page.setInputFiles('[data-change="restoreFile"]',
    { name: 'pack-list-backup-2027-05-09.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
  await page.waitForSelector('.confirm');
  assert((await textOf(page, '.confirm')).includes('Replace your 1 trip with the 2 trips'), 'confirm text');
  eq(await page.evaluate(() => state.trips[0].name), 'Old', 'nothing replaced before confirming');
  await page.locator('[data-act="restoreConfirm"]').click();
  eq(await page.evaluate(() => [state.trips.map(t => t.name), state.trips[1].answers.workoutsThere,
    JSON.parse(localStorage.getItem('pack-list-v1-before-restore')).trips[0].name]), [['Boise', ''], 1, 'Old']);
  assert((await textOf(page, '.msg')).includes('Restored 2 trips'));
  await page.setInputFiles('[data-change="restoreFile"]',
    { name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await page.waitForSelector('.msg.bad');
  assert((await textOf(page, '.msg')).includes('not a Pack List backup'));
});
test('bags: all three — clothes in Checked, work tech in Carry-on, meds kit in Backpack', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { bags: ['checked', 'carryon', 'backpack'] }),
    { overlay: { extras: [{ id: 'x-spray', name: 'Allergy spray', kit: 'meds' }] } });
  eq(Object.keys(l.titles), ['last', 'toiletry', 'meds', 'checked', 'carryon', 'backpack']);
  eq([l.titles.checked, l.titles.carryon, l.titles.toiletry, l.titles.meds],
    ['Checked suitcase', 'Carry-on', 'Toiletry bag', 'Medicine & supplements']);
  eq(ids(l.checked), ['gym-shirts', 'gym-shorts', 'gym-shoes', 'socks', 'underwear', 'work-shirts', 'casual-shirts',
    'dress-pants', 'dress-jacket', 'dress-shoes', 'belt', 'jeans', 'hat']);
  eq(ids(l.carryon), ['computer', 'mouse', 'charger', 'headset']);
  eq(ids(l.backpack), ['portable-charger', 'devotional', 'business-cards', 'snacks', 'usb-c-cable']);
  eq(l.meds, [['x-spray', 1]]);
  const bags = await page.evaluate(() => Object.fromEntries(buildList(state.trips[0]).groups
    .map(g => [g.key, g.items.map(i => i.bag)])));
  eq(bags.last, ['checked', 'backpack', 'backpack', 'backpack']);
  eq(bags.toiletry, Array(6).fill('checked'), 'the toiletry kit travels with the clothes');
  eq(bags.meds, ['backpack'], 'the meds kit stays with the owner');
  eq(await page.locator('[data-group="meds"] .tag').allTextContents(), ['Backpack'], 'kit rows show their bag');
  eq(await page.locator('[data-group="toiletry"] .tag').first().textContent(), 'Checked');
});

test('bags: backpack only — everything goes to the backpack', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { bags: ['backpack'], transport: 'fly' }));
  eq(Object.keys(l.titles), ['last', 'toiletry', 'backpack']);
  eq(ids(l.backpack).slice(0, 3), ['gym-shirts', 'gym-shorts', 'gym-shoes']);
  assert(ids(l.backpack).includes('liquids-bag') && ids(l.backpack).includes('computer'));
  eq(ids(l.backpack).length, 23);
  eq(await page.evaluate(() => buildList(state.trips[0]).groups[1].items.map(i => i.bag)), Array(6).fill('backpack'));
});

test('bags: checked + backpack while flying has no quart bag', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { bags: ['checked', 'backpack'], transport: 'fly' }));
  assert(!ids(l.checked).includes('liquids-bag') && !ids(l.backpack).includes('liquids-bag'), 'no quart bag');
  eq(l.checked.find(r => r[0] === 'socks'), ['socks', 6]);
  const c = await listOf(page, Object.assign({}, CALIBRATION, { transport: 'fly' }));
  assert(ids(c.carryon).includes('liquids-bag'), 'carry-on only flights keep it');
});

test('bags: move tweak, and its fallback when the bag is untaken', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="hat"]').click();
  eq(await page.locator('[data-panel="hat"] [data-act="moveItem"]').evaluateAll(b => b.map(x => x.textContent)),
    ['Carry-on', 'Backpack'], 'only bags the trip takes');
  await page.locator('[data-act="moveItem"][data-id="hat"][data-arg="backpack"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.bags), { hat: 'backpack' });
  assert((await textOf(page, '[data-group="backpack"]')).includes('Hat'), 'hat now in the backpack');
  await page.evaluate(() => { state.trips[0].overlay.bags.mouse = 'carryon'; state.trips[0].answers.bags = ['checked'];
    update(); });
  let bags = await page.evaluate(() => Object.fromEntries(buildList(state.trips[0]).groups.flatMap(g => g.items)
    .map(i => [i.id, i.bag])));
  eq([bags.hat, bags.mouse, bags.computer], ['checked', 'checked', 'checked'], 'falls back when the bag is untaken');
  await page.evaluate(() => { state.trips[0].answers.bags = ['carryon', 'backpack']; update(); });
  bags = await page.evaluate(() => Object.fromEntries(buildList(state.trips[0]).groups.flatMap(g => g.items)
    .map(i => [i.id, i.bag])));
  eq([bags.hat, bags.mouse], ['backpack', 'carryon'], 'the move returns when the bag is taken again');
  await page.locator('[data-act="moveItem"][data-id="hat"][data-arg="carryon"]').click();   // panel is still open
  eq(await page.evaluate(() => state.trips[0].overlay.bags), { mouse: 'carryon' }, 'moving home clears the tweak');
});

test('bags: an extra whose bag is not taken falls back by its class', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(Object.assign({}, cal, { bags: ['carryon'] }), { overlay: { extras: [
      { id: 'x-a', name: 'Suit bag', bag: 'checked', count: 1 },
      { id: 'x-b', name: 'Tripod', bag: 'backpack', count: 1 }] } });
    const t2 = __trip(Object.assign({}, cal, { bags: ['checked', 'backpack'] }), { overlay: { extras: [
      { id: 'x-c', name: 'Shoe bag', bag: 'carryon', count: 1 }, { id: 'x-d', name: 'Old', bag: 'suitcase' }] } });
    const bagOf = (t, id) => buildList(t).groups.flatMap(g => g.items).find(i => i.id === id).bag;
    return [bagOf(t, 'x-a'), bagOf(t, 'x-b'), bagOf(t2, 'x-c'), t2.overlay.extras[1].bag, bagOf(t2, 'x-d')];
  }, CALIBRATION);
  eq(r, ['carryon', 'carryon', 'checked', 'carryon', 'checked']);
});

test('add item: Just this trip vs Every trip', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-group="carryon"] [data-act="addOpen"]').click();
  await page.keyboard.type('Razor');
  await page.locator('[data-act="addSave"][data-arg="every"]').click();
  const r = await page.evaluate(() => [state.standing.add, state.trips[0].standing.add, state.trips[0].overlay.extras]);
  eq(r[0].map(x => [x.name, x.bag, x.count]), [['Razor', 'carryon', 1]]);
  eq(r[1], r[0], 'the same Extra, same id, in this trip\'s snapshot');
  eq(r[2], []);
  assert((await textOf(page, '[data-group="carryon"]')).includes('Razor'), 'shows on this trip now');
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  eq(await page.evaluate(() => buildList(state.trips[0]).groups.flatMap(g => g.items).some(i => i.name === 'Razor')),
    true, 'and on the next trip');
  await page.locator('[data-group="backpack"] [data-act="addOpen"]').click();
  await page.keyboard.type('Tripod');
  await page.locator('[data-act="addSave"][data-arg="trip"]').click();
  eq(await page.evaluate(() => [state.trips[0].overlay.extras.map(x => x.name), state.standing.add.length]),
    [['Tripod'], 1]);
});

// ---- Amendment 2: work tech, kits, scheduled counts, setup code, old saves. Made-up item names only.
// A weekly item taken Wednesday evening and Sunday morning, and one taken every morning
const a_WEEKLY = { id: 'x-weekly', name: 'Weekly dose', kit: 'meds', consumable: true, count: 1,
  schedule: [{ at: 'evening', days: [3] }, { at: 'morning', days: [0] }] };
const a_DAILY = { id: 'x-daily', name: 'Daily packs', kit: 'meds', count: 1,
  schedule: [{ at: 'morning', days: null }] };
// { id: [count, scheduleLabel] } for a trip from start to end with these standing items
function a_sched(page, start, end, items) {
  return page.evaluate(([s, e, xs]) => {
    state.standing.add = xs.map(migrateExtra);
    const t = __trip({ start: s, end: e }), l = buildList(t), out = {};
    l.groups.flatMap(g => g.items).concat(l.removed).filter(i => i.extra)
      .forEach(i => { out[i.id] = [i.count, i.scheduleLabel]; });
    return out;
  }, [start, end, items]);
}

test('work tech: headset, and the carry-on takes work tech only when a bag is checked', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const where = bags => {
      const all = buildList(__trip(Object.assign({}, cal, { bags }))).groups.flatMap(g => g.items);
      return ['computer', 'mouse', 'charger', 'headset', 'portable-charger', 'ipad']
        .map(id => all.find(i => i.id === id).bag);
    };
    return [where(['carryon', 'backpack']), where(['checked', 'carryon', 'backpack']), where(['checked', 'backpack']),
      where(['checked', 'carryon']), where(['checked'])];
  }, CALIBRATION);
  eq(r[0], ['backpack', 'backpack', 'backpack', 'backpack', 'backpack', 'backpack'], 'v1 lists are unchanged');
  eq(r[1], ['carryon', 'carryon', 'carryon', 'carryon', 'backpack', 'backpack']);
  eq(r[2], ['backpack', 'backpack', 'backpack', 'backpack', 'backpack', 'backpack'], 'no carry-on: the backpack');
  eq(r[3], ['carryon', 'carryon', 'carryon', 'carryon', 'carryon', 'carryon']);
  eq(r[4], Array(6).fill('checked'));
  // a move tweak still wins while its bag is taken
  await page.evaluate(() => { const t = state.trips[0]; t.answers.bags = ['checked', 'carryon', 'backpack'];
    t.overlay.bags.headset = 'backpack'; update(); });
  eq(await page.evaluate(() => buildList(state.trips[0]).groups.flatMap(g => g.items)
    .filter(i => i.id === 'headset').map(i => [i.bag, i.home, i.moved])), [['backpack', 'carryon', true]]);
});

test('kits: toiletry kit always shows, meds kit only with items; + Add item makes a kit item', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  eq(await page.locator('section.group').evaluateAll(s => s.map(x => x.dataset.group)),
    ['last', 'toiletry', 'carryon', 'backpack']);
  await page.locator('[data-group="toiletry"] [data-act="addOpen"]').click();
  eq(await page.locator('[data-act="addBag"]').allTextContents(), ['Carry-on', 'Backpack'],
    'the bag picker shows bags');
  await page.keyboard.type('Comb');
  await page.locator('[data-act="addSave"][data-arg="trip"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.extras.map(x => [x.name, x.kit, x.bag])),
    [['Comb', 'toiletry', 'carryon']]);
  assert((await textOf(page, '[data-group="toiletry"]')).includes('Comb'), 'shows in the toiletry kit');
  // the toiletry kit still shows when everything in it is removed
  await page.evaluate(() => { state.trips[0].overlay.removed = ['deodorant', 'toothpaste', 'toothbrush',
    'hair-pomade', 'contacts', 'glasses']; state.trips[0].overlay.extras = []; update(); });
  eq(await page.locator('[data-group="toiletry"] .row').count(), 0);
  eq(await page.locator('[data-group="toiletry"] [data-act="addOpen"]').count(), 1);
  // a meds-kit item every trip: the group appears after the toiletry kit, tagged Backpack; moving keeps it in the kit
  await page.evaluate(() => { state.trips[0].standing.add.push(migrateExtra({ id: 'x-spray', name: 'Allergy spray',
    kit: 'meds' })); update(); });
  eq(await page.locator('section.group').evaluateAll(s => s.map(x => x.dataset.group)),
    ['last', 'toiletry', 'meds', 'carryon', 'backpack']);
  eq(await page.locator('[data-group="meds"] .tag').allTextContents(), ['Backpack']);
  await page.locator('[data-act="editItem"][data-id="x-spray"]').click();
  await page.locator('[data-act="moveItem"][data-id="x-spray"][data-arg="carryon"]').click();
  eq(await page.locator('[data-group="meds"] .tag').allTextContents(), ['Carry-on']);
  await page.locator('[data-group="meds"] [data-act="addOpen"]').click();
  eq(await page.evaluate(() => ui.add.bag), 'backpack', 'a meds item starts in the backpack');
  // pack-last wins over a kit
  await page.evaluate(() => { state.trips[0].overlay.extras.push(migrateExtra({ id: 'x-eye', name: 'Eye drops',
    kit: 'meds', last: true })); update(); });
  eq(await page.evaluate(() => buildList(state.trips[0]).groups.filter(g => g.items.some(i => i.id === 'x-eye'))
    .map(g => g.key)), ['last']);
});

test('schedules: the weekly example on every sample trip', async ({ page }) => {
  // 2027-01-06 is a Wednesday
  const cases = [['2027-01-06', '2027-01-09', 1, 'Wed evening'], ['2027-01-03', '2027-01-06', 0, null],
    ['2027-01-02', '2027-01-04', 1, 'Sun morning'], ['2027-01-05', '2027-01-07', 1, 'Wed evening'],
    ['2027-01-04', '2027-01-11', 2, 'Wed evening, Sun morning']];
  for (const [start, end, n, label] of cases) {
    await page.evaluate(() => __reset());
    const r = await a_sched(page, start, end, [a_WEEKLY]);
    eq(r['x-weekly'] || null, n ? [n, label] : null, start + ' → ' + end);
  }
  // Sun→Wed counts nothing, so the item is left out, not "removed"
  eq(await page.evaluate(() => buildList(state.trips[0]).removed.length), 0);
});

test('schedules: daily packs, count each, spare, a 0-count schedule and the row label', async ({ page }) => {
  let r = await a_sched(page, CALIBRATION.start, CALIBRATION.end, [a_DAILY,
    { id: 'x-two', name: 'Daily packs (two)', count: 2, spare: 1, schedule: [{ at: 'morning' }] },
    { id: 'x-both', name: 'Eye drops', schedule: [{ at: 'morning' }, { at: 'evening', days: null }] },
    { id: 'x-none', name: 'Monthly dose', spare: 2, schedule: [{ at: 'morning', days: [4] }] }]);
  eq(r['x-daily'], [3, 'Sun, Mon, Tue mornings'], 'one per morning away');
  eq(r['x-two'], [7, '2 each · Sun, Mon, Tue mornings + 1 spare']);
  eq(r['x-both'], [6, 'Sat, Sun, Mon evenings · Sun, Mon, Tue mornings']);
  eq(r['x-none'], undefined, 'matches nothing: count 0 and left out, spare and all');
  r = await a_sched(page, '2027-03-10', '2027-03-10', [a_DAILY]);
  eq(r['x-daily'], undefined, 'a day trip has no mornings away');
  // the row shows what was counted
  await page.evaluate(() => { __reset(); state.standing.add = [migrateExtra({ id: 'x-weekly', name: 'Weekly dose',
    kit: 'meds', schedule: [{ at: 'evening', days: [3] }, { at: 'morning', days: [0] }] })]; });
  await page.evaluate(() => __trip({ start: '2027-01-04', end: '2027-01-11' }));
  eq((await textOf(page, '[data-item="x-weekly"] .name')).trim(), '2 Weekly doseWed evening, Sun morning');
  // a trip's own scheduled extra takes a count override (its count is per dose) and resets
  await page.evaluate(() => { const t = state.trips[0]; t.overlay.extras.push(migrateExtra({ id: 'x-own',
    name: 'Daily packs', schedule: [{ at: 'morning' }] })); update(); });
  await page.locator('[data-act="editItem"][data-id="x-own"]').click();
  await page.locator('[data-act="countStep"][data-id="x-own"][data-arg="1"]').click();
  eq(await page.evaluate(() => [state.trips[0].overlay.counts, state.trips[0].overlay.extras[0].count]),
    [{ 'x-own': 8 }, 1]);
  assert((await textOf(page, '[data-item="x-own"]')).includes('edited'), 'edited mark');
  // repack skips a consumable scheduled item
  await page.evaluate(() => { state.trips[0].standing.add[0].consumable = true; });
  eq(await page.evaluate(() => b_repackGroups(state.trips[0]).flatMap(g => g.items).some(i => i.id === 'x-weekly')),
    false);
});

test('new fields: migrate validates them, cleanState drops defaults, round trip', async ({ page }) => {
  const r = await page.evaluate(() => {
    const m = migrate({ standing: { never: ['lint-roller', 3, 'lint-roller'], add: [
      { id: 'x-a', name: 'Weekly dose', kit: 'meds', spare: -2, schedule: [{ at: 'noon' },
        { at: 'evening', days: [3, 3, 1] }, { at: 'morning', days: [9, '1'] }, { at: 'morning', days: 'Mon' }] },
      { id: 'x-b', name: 'Comb', kit: 'bogus', schedule: 'daily', spare: '2' },
      { id: 'x-c', name: 'Allergy spray', kit: 'meds', schedule: [] }] },
    trips: [{ id: 't1', start: '2027-01-30', end: '2027-02-02', suggestSkipped: ['sleepwear', ''] }] });
    const st = m.standing, clean = cleanState(m);
    return { never: st.never, a: st.add[0], b: st.add[1], c: st.add[2], skipped: m.trips[0].suggestSkipped,
      clean: clean.standing, cleanTrip: clean.trips[0].suggestSkipped,
      same: JSON.stringify(migrate(JSON.parse(JSON.stringify(clean)))) === JSON.stringify(m),
      plain: cleanExtra(migrateExtra({ id: 'x-p', name: 'Pen' })),
      kitBags: [migrateExtra({ name: 'Comb', kit: 'toiletry' }).bag, migrateExtra({ name: 'Comb', bag: 'suitcase',
        kit: 'toiletry' }).bag] };
  });
  eq(r.never, ['lint-roller']);
  eq(r.a, { id: 'x-a', name: 'Weekly dose', bag: 'backpack', count: 1, last: false, consumable: false, kit: 'meds',
    schedule: [{ at: 'evening', days: [1, 3] }], spare: 0 });
  eq([r.b.kit, r.b.schedule, r.b.spare, r.b.bag], [null, null, 2, 'carryon']);
  eq([r.c.schedule, r.c.bag], [null, 'backpack']);
  eq(r.skipped, ['sleepwear']);
  eq(r.clean.add[0], { id: 'x-a', name: 'Weekly dose', bag: 'backpack', count: 1, kit: 'meds',
    schedule: [{ at: 'evening', days: [1, 3] }] });
  eq([r.clean.never, r.cleanTrip], [['lint-roller'], ['sleepwear']]);
  eq(r.plain, { id: 'x-p', name: 'Pen', bag: 'carryon', count: 1 }, 'no empty new fields are saved');
  eq(r.kitBags, ['checked', 'carryon'], 'a kit item with no bag follows its kit; an old suitcase is the carry-on');
  assert(r.same, 'migrate(cleanState(s)) equals s');
});

// ---- setup code
const a_CODE_ITEMS = [a_WEEKLY, a_DAILY, { id: 'x-spray', name: 'Allergy spray', kit: 'meds' },
  { id: 'x-comb', name: 'Comb', kit: 'toiletry', bag: 'checked' }];

test('setup code: format and round trip', async ({ page }) => {
  const r = await page.evaluate(items => {
    const code = makeSetupCode(items.concat([{ id: 'Bad id!', name: 'Crème ✓', count: 2 }, { name: 'No id' }]));
    const back = readSetupCode(code), spaced = readSetupCode('  ' + code.slice(0, 20) + '\n ' + code.slice(20) + '\n');
    return { code, back, spaced: JSON.stringify(spaced) === JSON.stringify(back),
      again: makeSetupCode(back) === code, want: items.map(migrateExtra) };
  }, a_CODE_ITEMS);
  assert(/^PL1\.[A-Za-z0-9_-]+$/.test(r.code), 'PL1. + base64url, no padding: ' + r.code);
  const json = JSON.parse(Buffer.from(r.code.slice(4), 'base64url').toString('utf8'));
  eq(Object.keys(json), ['v', 'items']);
  eq(json.v, 1);
  eq(json.items[0], { id: 'x-weekly', name: 'Weekly dose', bag: 'backpack', count: 1, consumable: true, kit: 'meds',
    schedule: [{ at: 'evening', days: [3] }, { at: 'morning', days: [0] }] });
  eq(r.back.slice(0, 4), r.want, 'items come back as full Extras');
  eq([r.back[4].name, r.back[4].count, /^x-[a-z0-9-]{1,40}$/.test(r.back[4].id), r.back[4].id !== 'Bad id!'],
    ['Crème ✓', 2, true, true], 'UTF-8 names; a bad id is replaced');
  assert(/^x-[a-z0-9-]{1,40}$/.test(r.back[5].id), 'a missing id is made');
  assert(r.spaced, 'spaces and line breaks from pasting are ignored');
  assert(r.again, 'codes are stable once the ids are made');
});

test('setup code: bad codes are refused and change nothing', async ({ page }) => {
  const r = await page.evaluate(() => {
    const b64 = s => 'PL1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return ['', 'hello', 'PL1.', 'PL1.!!!', 'PL2.' + makeSetupCode([{ name: 'Comb' }]).slice(4), b64('not json'),
      b64('{"v":2,"items":[{"name":"Comb"}]}'), b64('{"v":1,"items":[]}'), b64('{"v":1,"items":[1,"x",null]}'),
      b64('{"v":1}'), b64('[1]'), 'PL1.' + makeSetupCode([{ name: 'Comb' }]).slice(5), b64('\xff\xfe')]
      .map(readSetupCode);
  });
  eq(r, Array(13).fill(null));
  await page.evaluate(cal => { __today('2027-01-20'); __trip(cal); go('settings'); }, CALIBRATION);
  const before = await page.evaluate(() => JSON.stringify(state));
  await page.fill('[data-input="setupText"]', 'PL1.eyJ2IjoxfQ');
  await page.locator('[data-act="setupCheck"]').click();
  assert((await textOf(page, '.setup .msg.bad')).includes('That code didn\'t work'), 'says so');
  eq(await page.locator('[data-act="setupAdd"]').count(), 0);
  eq(await page.evaluate(() => JSON.stringify(state)), before, 'nothing changed');
});

test('setup code: merges into every-trip items and trips that have not ended', async ({ page }) => {
  await page.evaluate(() => {
    __today('2027-01-31');
    const mk = (name, start, end) => __trip({ start, end }, { name });
    mk('Ended', '2027-01-20', '2027-01-23');
    mk('Now', '2027-01-30', '2027-02-02');
    mk('Next', '2027-02-10', '2027-02-12');
    mk('Ends today', '2027-01-28', '2027-01-31');
    state.standing.add.push(migrateExtra({ id: 'x-spray', name: 'Allergy spray', kit: 'meds' }));
    go('settings');
  });
  const code = await page.evaluate(items => makeSetupCode(items), a_CODE_ITEMS);
  await page.fill('[data-input="setupText"]', code);
  await page.locator('[data-act="setupCheck"]').click();
  const preview = await textOf(page, '.setup-preview');
  for (const s of ['Adds 3 every-trip items:', 'Weekly dose', 'Wed evening, Sun morning', 'Daily packs',
    'Every morning', 'Medicine & supplements (Backpack)', 'Toiletry bag (Checked)', '1 already on your list is skipped',
    'Your next trips get them, and so do Ends today, Next, Now, which haven\'t ended.',
    'Trips that have ended keep their lists.']) assert(preview.includes(s), 'preview shows "' + s + '": ' + preview);
  eq(await page.evaluate(() => state.standing.add.length), 1, 'nothing added before Add them');
  await page.locator('[data-act="setupAdd"]').click();
  assert((await textOf(page, '.setup .msg')).includes('Added 3 every-trip items.'));
  const r = await page.evaluate(() => ({
    standing: state.standing.add.map(x => x.id),
    trips: Object.fromEntries(state.trips.map(t => [t.name, t.standing.add.map(x => x.id)])),
    now: buildList(state.trips.find(t => t.name === 'Now')).groups.map(g => [g.key, g.items.filter(i => i.extra)
      .map(i => [i.id, i.count, i.bag])]).filter(g => g[1].length) }));
  eq(r.standing, ['x-spray', 'x-weekly', 'x-daily', 'x-comb'], 'no duplicates');
  eq(r.trips.Ended, [], 'an ended trip keeps its list');
  eq(r.trips.Now, ['x-weekly', 'x-daily', 'x-spray', 'x-comb'], 'a trip already made picks them up');
  eq(r.trips.Next, r.trips.Now);
  eq(r.trips['Ends today'], r.trips.Now, 'a trip ending today has not ended');
  eq(r.now, [['toiletry', [['x-comb', 1, 'carryon']]], ['meds', [['x-weekly', 1, 'backpack'],
    ['x-daily', 3, 'backpack'], ['x-spray', 1, 'backpack']]]]);
  // the same code again adds nothing
  await page.fill('[data-input="setupText"]', code);
  await page.locator('[data-act="setupCheck"]').click();
  assert((await textOf(page, '.setup-preview')).includes('All 4 items in this code are already on your list.'));
  eq(await page.locator('[data-act="setupAdd"]').count(), 0);
  eq(await page.evaluate(() => applySetupCode(readSetupCode(makeSetupCode([{ id: 'x-comb', name: 'Comb' }])))
    .items.length), 0);
  eq(await page.evaluate(() => [state.standing.add.length, state.trips.map(t => t.standing.add.length)]),
    [4, [4, 4, 4, 0]]);
  // and the every-trip items show in the Standing changes list
  await page.locator('[data-act="setupCancel"]').click();
  await page.locator('[data-act="openStanding"]').click();
  eq(await page.locator('[data-act="undoAdd"]').count(), 4);
});

// ---- old saves: tests/fixtures/save-v1.json is what the live v1 build (commit b774f01) saved after making trips
// with ticks, tweaks, every-trip and one-off items, repack ticks, notes, a standing skip and a forecast.
const a_SAVE_V1 = require('fs').readFileSync(path.resolve(__dirname, 'fixtures', 'save-v1.json'), 'utf8');

test('old saves: a v1 save loads with everything intact and saves back unchanged', async ({ page }) => {
  await page.evaluate(raw => localStorage.setItem('pack-list-v1', raw), a_SAVE_V1);
  await page.reload();
  const v1 = JSON.parse(a_SAVE_V1);
  const r = await page.evaluate(() => ({ trips: state.trips, standing: state.standing, banner: ui.banner,
    view: state.view.name, resaved: cleanState(state) }));
  eq(r.banner, '');
  eq(r.trips.map(t => t.name), ['Denver', 'Boise']);
  const t = r.trips[0], o = v1.trips[0];
  eq([t.id, t.start, t.end, t.answers.bags], [o.id, o.start, o.end, o.answers.bags]);
  eq(t.packed, o.packed, 'ticks');
  eq(t.repacked, o.repacked, 'repack ticks');
  eq(t.overlay.counts, o.overlay.counts, 'count tweak');
  eq(t.overlay.removed, o.overlay.removed);
  eq(t.overlay.bags, o.overlay.bags, 'move tweak');
  eq(t.overlay.extras.map(x => [x.id, x.name, x.count, x.bag, x.kit, x.schedule, x.spare]),
    [[o.overlay.extras[0].id, 'Tripod', 2, 'backpack', null, null, 0]]);
  eq(t.standing.add.map(x => x.name), ['Razor'], 'the trip\'s every-trip snapshot');
  eq(r.standing.add.map(x => x.name), ['Razor']);
  eq(r.standing.remove, ['devotional']);
  eq([r.standing.never, t.suggestSkipped], [[], []]);
  eq(t.notes.forgot.map(f => [f.text, f.bag, f.handled]), [['Tie', 'checked', false]]);
  eq(t.notes.unneeded, [{ itemId: 'gloves', handled: false }]);
  eq(t.notes.doneAt, o.notes.doneAt);
  eq([t.place, t.forecast.days.length, t.forecast.declined], [o.place, 4, ['rain']]);
  eq(r.resaved, v1, 'saving it again loses nothing and adds nothing');
  // and the checklist still works with it
  await page.evaluate(id => go('trip', id), t.id);
  assert((await textOf(page, '.bar-label')).includes('3 of 35 packed'), await textOf(page, '.bar-label'));
  assert((await textOf(page, '[data-item="casual-shirts"]')).includes('edited'));
  eq(await page.evaluate(() => buildList(curTrip()).groups.find(g => g.key === 'carryon').items.map(i => i.id)),
    ['casual-shirts', 'computer', 'mouse', 'charger', 'headset']);
});

// ---- Amendment 3: move items into and out of the pack-last group. Made-up item names only.
const a_groupOf = (page, id) => page.evaluate(id => (buildList(curTrip()).groups.find(g => g.items.some(i => i.id === id))
  || {}).key, id);

test('pack last: move in and out for this trip only, kept on reload', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal); state.trips[0].packed.mouse = 1; update(); }, CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="mouse"]').click();
  eq(await page.locator('[data-panel="mouse"] [data-act="lastPick"]').evaluateAll(b => b.map(x =>
    [x.textContent, x.getAttribute('aria-pressed')])), [['With the bags', 'true'], ['After the gym', 'false']]);
  await page.locator('[data-act="lastPick"][data-id="mouse"][data-arg="in"]').click();
  assert((await textOf(page, '[data-panel="mouse"] .last-ask')).includes('Move to “Pack after the gym” for'));
  eq(await page.evaluate(() => state.trips[0].overlay.last), {}, 'nothing changes before the choice');
  // picking the current side again cancels the question
  await page.locator('[data-act="lastPick"][data-id="mouse"][data-arg="out"]').click();
  eq(await page.locator('.last-ask').count(), 0);
  await page.locator('[data-act="lastPick"][data-id="mouse"][data-arg="in"]').click();
  await page.locator('[data-act="lastSave"][data-id="mouse"][data-arg="trip"]').click();
  eq(await page.evaluate(() => [state.trips[0].overlay.last, state.standing.last, state.trips[0].standing.last]),
    [{ mouse: 'in' }, {}, {}]);
  eq(await a_groupOf(page, 'mouse'), 'last');
  eq(await page.locator('[data-group="last"] [data-panel="mouse"]').count(), 1, 'the panel stays open where it landed');
  eq(await page.evaluate(() => document.activeElement.dataset.arg), 'in');
  assert((await textOf(page, '[data-group="last"] [data-item="mouse"]')).includes('Backpack'), 'tagged with its bag');
  eq(await page.locator('[data-item="mouse"].done').count(), 1, 'the tick stays');
  // a rule that is pack-last moves out, and the move survives a reload
  await page.locator('[data-act="editItem"][data-id="ipad"]').click();
  await page.locator('[data-act="lastPick"][data-id="ipad"][data-arg="out"]').click();
  assert((await textOf(page, '[data-panel="ipad"] .last-ask')).includes('Pack with the bags for'));
  await page.locator('[data-act="lastSave"][data-id="ipad"][data-arg="trip"]').click();
  await page.reload();
  eq(await page.evaluate(() => state.trips[0].overlay.last), { mouse: 'in', ipad: 'out' });
  eq([await a_groupOf(page, 'mouse'), await a_groupOf(page, 'ipad')], ['last', 'backpack']);
  // moving back to where it would go anyway clears the move
  await page.locator('[data-act="editItem"][data-id="mouse"]').click();
  await page.locator('[data-act="lastPick"][data-id="mouse"][data-arg="out"]').click();
  await page.locator('[data-act="lastSave"][data-id="mouse"][data-arg="trip"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.last), { ipad: 'out' });
  eq(await a_groupOf(page, 'mouse'), 'backpack');
});

test('pack last: a just-this-trip move can be made every trip in one tap', async ({ page }) => {
  await page.evaluate(cal => __trip(cal, { overlay: { extras: [{ id: 'x-a', name: 'Tripod', bag: 'backpack' }] } }),
    CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="hat"]').click();
  eq(await page.locator('.last-note').count(), 0, 'no note before a move');
  await page.locator('[data-act="lastPick"][data-id="hat"][data-arg="in"]').click();
  await page.locator('[data-act="lastSave"][data-id="hat"][data-arg="trip"]').click();
  assert((await textOf(page, '[data-panel="hat"] .last-note')).includes('Moved for this trip only'));
  await page.locator('[data-act="lastEvery"][data-id="hat"]').click();
  eq(await page.evaluate(() => [state.trips[0].overlay.last, state.standing.last, state.trips[0].standing.last]),
    [{}, { hat: 'in' }, { hat: 'in' }]);
  eq(await page.locator('[data-panel="hat"] .last-note').count(), 0, 'the note goes once it is every trip');
  eq(await a_groupOf(page, 'hat'), 'last');
  // a trip's own extra never gets the note
  await page.locator('[data-act="editItem"][data-id="x-a"]').click();
  await page.locator('[data-act="lastPick"][data-id="x-a"][data-arg="in"]').click();
  eq(await page.locator('[data-panel="x-a"] .last-note').count(), 0);
});

test('pack last: the control shows with one bag and uses the morning wording', async ({ page }) => {
  await page.evaluate(cal => __trip(Object.assign({}, cal, { leaveDayWorkout: false, bags: ['backpack'] })), CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="hat"]').click();
  eq(await page.locator('[data-panel="hat"] [data-act="moveItem"]').count(), 0, 'no bag picker with one bag');
  eq(await page.locator('[data-panel="hat"] [data-act="lastPick"]').allTextContents(), ['With the bags', 'Morning of']);
  await page.locator('[data-act="lastPick"][data-id="hat"][data-arg="in"]').click();
  assert((await textOf(page, '.last-ask')).includes('“Pack the morning you leave”'));
});

test('pack last: every trip writes both standing copies; older trips keep theirs; undo', async ({ page }) => {
  await page.evaluate(cal => { __trip(Object.assign({}, cal, { start: '2027-01-02', end: '2027-01-05' }));
    __trip(cal); }, CALIBRATION);
  const older = await page.evaluate(() => state.trips[1].id);
  // a toiletry-kit item leaves the kit for the pack-last group, still tagged with its bag
  await page.locator('[data-act="editItem"][data-id="toothbrush"]').click();
  await page.locator('[data-act="lastPick"][data-id="toothbrush"][data-arg="in"]').click();
  await page.locator('[data-act="lastSave"][data-id="toothbrush"][data-arg="every"]').click();
  const a_everyNow = () => page.evaluate(() => [state.standing.last, state.trips[0].standing.last,
    state.trips[0].overlay.last, state.trips[1].standing.last]);
  eq(await a_everyNow(), [{ toothbrush: 'in' }, { toothbrush: 'in' }, {}, {}]);
  await page.reload();
  eq(await a_everyNow(), [{ toothbrush: 'in' }, { toothbrush: 'in' }, {}, {}], 'both standing copies survive a reload');
  eq(await a_groupOf(page, 'toothbrush'), 'last');
  eq(await page.locator('[data-group="toiletry"] [data-item="toothbrush"]').count(), 0);
  eq(await page.evaluate(id => buildList(findTrip(id)).groups.find(g => g.items.some(i => i.id === 'toothbrush')).key,
    older), 'toiletry', 'the older trip keeps its list');
  // a new trip has it; there, just-this-trip can still move it back
  await page.evaluate(cal => __trip(Object.assign({}, cal, { start: '2027-03-01', end: '2027-03-04' })), CALIBRATION);
  eq(await a_groupOf(page, 'toothbrush'), 'last');
  await page.locator('[data-act="editItem"][data-id="toothbrush"]').click();
  await page.locator('[data-act="lastPick"][data-id="toothbrush"][data-arg="out"]').click();
  await page.locator('[data-act="lastSave"][data-id="toothbrush"][data-arg="trip"]').click();
  eq(await page.evaluate(() => [state.trips[0].overlay.last, state.standing.last]), [{ toothbrush: 'out' }, { toothbrush: 'in' }]);
  eq(await a_groupOf(page, 'toothbrush'), 'toiletry');
  // Settings counts it and the Standing changes screen undoes it, for future trips only
  await page.evaluate(() => go('settings'));
  assert((await textOf(page, '[data-act="openStanding"]')).includes('1 standing change'));
  await page.locator('[data-act="openStanding"]').click();
  assert((await textOf(page, '[data-standing="toothbrush"]')).includes('Toothbrush'));
  assert((await textOf(page, '[data-standing="toothbrush"]')).includes('Packed last on every new trip'));
  await page.locator('[data-act="undoLast"][data-id="toothbrush"]').click();
  eq(await page.evaluate(() => [state.standing.last, state.trips[1].standing.last]), [{}, { toothbrush: 'in' }]);
  assert((await textOf(page, 'main')).includes('Nothing here yet'));
  // every trip back to the item's own rule clears the standing entry instead of storing the default
  await page.evaluate(() => go('trip', state.trips[1].id));
  await page.locator('[data-act="editItem"][data-id="toothbrush"]').click();
  await page.locator('[data-act="lastPick"][data-id="toothbrush"][data-arg="out"]').click();
  await page.locator('[data-act="lastSave"][data-id="toothbrush"][data-arg="every"]').click();
  eq(await page.evaluate(() => [state.standing.last, state.trips[1].standing.last]), [{}, {}]);
  // and a rule that is pack-last, kept with the bags on every trip, shows as such
  await page.locator('[data-act="editItem"][data-id="airpods"]').click();
  await page.locator('[data-act="lastPick"][data-id="airpods"][data-arg="out"]').click();
  await page.locator('[data-act="lastSave"][data-id="airpods"][data-arg="every"]').click();
  eq(await page.evaluate(() => state.standing.last), { airpods: 'out' });
  await page.evaluate(() => go('standing'));
  assert((await textOf(page, '[data-standing="airpods"]')).includes('Packed with the bags on every new trip'));
});

test('pack last: a trip\'s own extra moves without asking; a scheduled extra keeps its count and label', async ({ page }) => {
  await page.evaluate(cal => {
    __trip(cal, { overlay: { extras: [{ id: 'x-a', name: 'Tripod', bag: 'backpack', count: 1 }] } });
    // Sat Jan 30 – Tue Feb 2: one Sunday morning
    state.trips[0].standing.add.push(migrateExtra({ id: 'x-weekly', name: 'Weekly dose', kit: 'meds',
      schedule: [{ at: 'morning', days: [0] }], spare: 1 }));
    update();
  }, CALIBRATION);
  await page.locator('[data-act="editItem"][data-id="x-a"]').click();
  await page.locator('[data-act="lastPick"][data-id="x-a"][data-arg="in"]').click();
  eq(await page.locator('.last-ask').count(), 0, 'no question for a one-trip item');
  eq(await page.evaluate(() => state.trips[0].overlay.last), { 'x-a': 'in' });
  eq(await a_groupOf(page, 'x-a'), 'last');
  const before = await page.evaluate(() => listItems(buildList(curTrip())).find(i => i.id === 'x-weekly'));
  await page.locator('[data-act="editItem"][data-id="x-weekly"]').click();
  await page.locator('[data-act="lastPick"][data-id="x-weekly"][data-arg="in"]').click();
  await page.locator('[data-act="lastSave"][data-id="x-weekly"][data-arg="trip"]').click();
  const after = await page.evaluate(() => listItems(buildList(curTrip())).find(i => i.id === 'x-weekly'));
  eq([after.count, after.scheduleLabel, after.kit], [before.count, before.scheduleLabel, 'meds']);
  eq([before.count, before.scheduleLabel], [2, 'Sun morning + 1 spare']);
  eq(await a_groupOf(page, 'x-weekly'), 'last');
  // deleting a trip's own extra drops its move too
  await page.evaluate(() => { state.trips[0].overlay.removed.push('x-a'); update(); });
  await page.evaluate(() => ACTIONS.deleteExtra({ dataset: { id: 'x-a' } }));
  eq(await page.evaluate(() => state.trips[0].overlay.last), { 'x-weekly': 'in' });
});

test('pack last: copy carries a move, editing answers keeps it, repack follows', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal); state.trips[0].overlay.last = { mouse: 'in', ipad: 'out' }; update(); },
    CALIBRATION);
  const r = await page.evaluate(() => {
    const t = state.trips[0];
    openNewTrip({ editingTripId: t.id }); state.draft.answers.workoutsThere = 2; commitDraft();
    const kept = clone(t.overlay.last);
    const repack = b_repackGroups(t).map(g => [g.key, g.items.map(i => i.id)]);
    copyTrip(t.id);
    const draft = clone(state.draft.overlay.last);
    const copy = commitDraft();
    return { kept, repack, draft, copy: copy.overlay.last, saved: cleanState(state).trips[0].overlay.last };
  });
  eq(r.kept, { mouse: 'in', ipad: 'out' }, 'editing answers keeps the moves');
  eq(r.repack[r.repack.length - 1][0], 'last', 'the last-things group comes at the end');
  assert(r.repack[r.repack.length - 1][1].includes('mouse') && !r.repack[r.repack.length - 1][1].includes('ipad'),
    JSON.stringify(r.repack));
  eq([r.draft, r.copy, r.saved], [{ mouse: 'in', ipad: 'out' }, { mouse: 'in', ipad: 'out' }, { mouse: 'in', ipad: 'out' }]);
});

test('pack last: undoing an every-trip item drops its pack-last entry', async ({ page }) => {
  await page.evaluate(() => {
    state.standing.add.push(migrateExtra({ id: 'x-b', name: 'Travel pillow', bag: 'backpack' }));
    state.standing.last = { 'x-b': 'in' }; update(); go('standing');
  });
  eq(await page.evaluate(() => standingCountC()), 2);
  await page.locator('[data-act="undoAdd"][data-id="x-b"]').click();
  eq(await page.evaluate(() => [state.standing.add.length, state.standing.last]), [0, {}]);
});

// ---- Amendment 4 seams: trip type, quiz answers, UV and elevation, quiz results helpers.
const a_WORK_ITEMS = ['work-shirts', 'computer', 'mouse', 'charger', 'headset', 'business-cards'];

test('trip type: leisure trips leave out the work items; Business is the default; Both keeps them', async ({ page }) => {
  const both = await listOf(page, Object.assign({}, CALIBRATION, { tripType: 'both' }));
  const work = await listOf(page, CALIBRATION);
  const vac = await listOf(page, Object.assign({}, CALIBRATION, { tripType: 'leisure' }));
  const all = l => Object.keys(l).filter(k => Array.isArray(l[k]) && k !== 'removed').flatMap(k => ids(l[k]));
  a_WORK_ITEMS.forEach(id => assert(all(work).includes(id), 'work trip has ' + id));
  a_WORK_ITEMS.forEach(id => assert(!all(vac).includes(id), 'vacation leaves out ' + id));
  eq(all(work).filter(id => !a_WORK_ITEMS.includes(id)), all(vac), 'nothing else changes');
  eq(all(both), all(work), 'Both packs what Business packs');
  const r = await page.evaluate(() => {
    const t = state.trips[0];
    return { kept: t.answers.workDays, type: t.answers.tripType, summary: answersSummary(t.answers),
      both: answersSummary(state.trips[2].answers), saved: cleanState(state).trips.map(x => x.answers.tripType) };
  });
  eq([r.kept, r.type], [3, 'leisure'], 'work days are kept for switching back');
  assert(r.summary.startsWith('Leisure · 3 workouts'), r.summary);
  assert(r.both.startsWith('Business and leisure · 3 work days · 3 workouts'), r.both);
  eq(r.saved, ['leisure', undefined, 'both'], 'a Business trip saves no trip type');
  // the new-trip screen asks it first and hides work days off work trips
  await page.evaluate(() => { __reset(); openNewTrip(); });
  eq(await page.locator('[data-act="draftType"]').allTextContents(), ['Business', 'Leisure', 'Both']);
  assert((await textOf(page, 'main')).includes('Work days there'));
  await page.locator('[data-act="draftType"][data-arg="both"]').click();
  assert((await textOf(page, 'main')).includes('Work days there'), 'Both asks for work days');
  await page.locator('[data-act="draftType"][data-arg="leisure"]').click();
  assert(!(await textOf(page, 'main')).includes('Work days there'), 'work days hidden');
  await page.locator('[data-act="makeList"]').click();
  eq(await page.evaluate(() => curTrip().answers.tripType), 'leisure');
  assert((await textOf(page, '.sum')).startsWith('Leisure'), await textOf(page, '.sum'));
});

test('trip type: Amendment 4 personal and vacation trips read as leisure; a vacation keeps its vacation answers', async ({ page }) => {
  const r = await page.evaluate(() => {
    const trip = (id, tripType, quiz) => ({ id, start: '2027-03-02', end: '2027-03-05', answers: { tripType }, quiz });
    const m = migrate({ trips: [trip('t1', 'personal', { event: ['wedding'], stomach: 'yes', allergies: 'no' }),
      trip('t2', 'vacation', { vacation: ['beach', 'snow'], event: ['none'], allergies: 'yes' }),
      trip('t3', 'vacation', { kind: ['visit'] }), trip('t4', 'work', { stomach: 'no', allergies: 'no' }),
      trip('t5', 'both', { stomach: 'yes', health: ['motion'] }), trip('t6', 'gala'), trip('t7', 'personal', { event: ['none'] })],
      draft: { start: '2027-03-02', end: '2027-03-05', answers: { tripType: 'vacation' } } });
    state = m;
    const saved = cleanState(m), again = migrate(JSON.parse(JSON.stringify(saved)));
    return { types: m.trips.map(t => t.answers.tripType), quiz: m.trips.map(t => t.quiz), draft: m.draft.quiz,
      counts: [q_answers(m.trips[0]), q_answers(m.trips[1])],
      stable: JSON.stringify(cleanState(again)) === JSON.stringify(saved) };
  });
  eq(r.types, ['leisure', 'leisure', 'leisure', 'work', 'both', 'work', 'leisure']);
  eq(r.quiz, [{ event: ['wedding'], kind: ['event'], health: ['stomach'] },
    { vacation: ['snow'], event: ['none'], kind: ['vacation'], health: ['allergies'], sea: 'beach' }, { kind: ['visit'] }, {},
    { health: ['motion'] }, {}, { event: ['none'] }]);
  eq(r.draft, { kind: ['vacation'] });
  eq(r.counts[0], { kind: ['event'], event: ['wedding'], health: ['stomach'] }, 'the event and stomach answers count');
  eq(r.counts[1].sea, 'beach', 'its beach answer moved to sea (Amendment 6) and counts');
  eq(r.counts[1].vacation, undefined, 'the old snow option counts for nothing');
  assert(r.stable, 'migrating again changes nothing');
});

test('trip type: a brand-new trip after a leisure trip is a Business trip; copy and edit keep the type', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const v = __trip(Object.assign({}, cal, { tripType: 'leisure' }));
    openNewTrip();
    const fresh = [state.draft.answers.tripType, state.draft.answers.workoutsThere];
    copyTrip(v.id);
    const copied = state.draft.answers.tripType;
    openNewTrip({ editingTripId: v.id });
    const edited = state.draft.answers.tripType;
    state.draft = null;
    return { fresh, copied, edited };
  }, CALIBRATION);
  eq(r, { fresh: ['work', 3], copied: 'leisure', edited: 'leisure' });
});

test('quiz: answers kept on the trip, cleaned, carried by copy; a new trip starts blank', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal, { quiz: { drinks: 'most', outdoors: ['hike', 'hike', 'water'], bad_key: 'x', 'Up': 'y',
      empty: [], num: 3, intl: '' } });
    const kept = clone(t.quiz);
    openNewTrip({ editingTripId: t.id }); commitDraft();
    const afterEdit = clone(findTrip(t.id).quiz);
    copyTrip(t.id);
    const draftQuiz = clone(state.draft.quiz);
    const copy = commitDraft();
    openNewTrip();
    const fresh = clone(state.draft.quiz);
    const saved = cleanState(state).trips.map(x => x.quiz);
    return { kept, afterEdit, draftQuiz, copy: copy.quiz, fresh, saved };
  }, CALIBRATION);
  const want = { drinks: 'most', outdoors: ['hike', 'water'] };
  eq(r.kept, want, 'bad keys and values dropped, repeats removed');
  eq([r.afterEdit, r.draftQuiz, r.copy], [want, want, want]);
  eq(r.fresh, {});
  eq(r.saved, [want, want]);
});

test('forecast: UV and elevation are requested and kept when known; dFacts covers the trip\'s days', async ({ page }) => {
  let url = '';
  await page.route('https://api.open-meteo.com/**', route => {
    url = route.request().url();
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ elevation: 1612, daily: { time: ['2027-01-30', '2027-01-31'],
        temperature_2m_max: [60, 72], temperature_2m_min: [35, 41], precipitation_probability_max: [10, 55],
        uv_index_max: [4.2, 6.6] } }) });
  });
  const r = await page.evaluate(async () => {
    const fc = await dFetchForecast({ lat: 39.7, lon: -105 }, { start: '2027-01-30', end: '2027-01-31' });
    const t = __trip({ start: '2027-01-31', end: '2027-02-02' }, { forecast: fc });
    const old = migrateForecast({ days: [{ date: '2027-01-30', hi: 1, lo: 0, pop: 0 }] });
    return { fc, facts: dFacts(t), none: dFacts(__trip({ start: '2027-03-01', end: '2027-03-02' }, { forecast: fc })),
      noFc: dFacts(__trip({ start: '2027-03-01', end: '2027-03-02' })), old };
  });
  assert(url.includes('uv_index_max'), url);
  eq([r.fc.elev, r.fc.days.map(d => d.uv)], [1612, [4.2, 6.6]]);
  eq(r.facts, { hi: 72, lo: 41, pop: 55, uv: 6.6, elev: 1612 }, 'only the trip\'s own days');
  eq([r.none, r.noFc], [null, null]);
  eq(r.old, { fetchedAt: null, days: [{ date: '2027-01-30', hi: 1, lo: 0, pop: 0 }], suggests: [], declined: [] },
    'no uv or elev keys when unknown');
});

test('quiz results helpers: qIs, abroad, f_quizMatches and f_addMany', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal, { quiz: { drinks: 'most', intl: 'yes', outdoors: ['hike'] } });
    const keys = () => f_quizMatches(t).map(s => s.key);
    const before = keys();
    const added = f_addMany(t, ['hydration-packets', 'passport', 'no-such-key']);
    const again = f_addMany(t, ['passport']);
    const extras = t.overlay.extras.map(x => [x.id, x.name]);
    const after = keys();
    const c = { q: { outdoors: ['hike', 'water'], drinks: 'no' } };
    const qi = [qIs(c, 'outdoors', 'water'), qIs(c, 'outdoors', 'golf'), qIs(c, 'drinks', 'no'), qIs(c, 'tz', 'none'),
      qIs({}, 'drinks', 'no')];
    // abroad from the place's country, with no quiz answer
    const t2 = __trip(cal, { place: { name: 'Toronto', region: 'Ontario', country: 'Canada', lat: 43.7, lon: -79.4 } });
    const t3 = __trip(cal, { place: { name: 'Boise', region: 'Idaho', country: 'United States', lat: 43.6, lon: -116.2 } });
    const names = tr => f_list(tr, buildList(tr)).map(s => s.key);
    return { before, added, again, extras, after, qi, t2: names(t2).includes('passport'), t3: names(t3).includes('passport'),
      quizOnly: f_quizMatches(t2).length };
  }, CALIBRATION);
  // inclusion only: chat F2 grows the catalog, so more entries may match
  assert(r.before.includes('hydration-packets') && r.before.includes('passport'), JSON.stringify(r.before));
  eq([r.added, r.again], [2, 0]);
  eq(r.extras.filter(x => x[0] === 'r-hydration-packets' || x[0] === 'r-passport').length, 2);
  assert(!r.after.includes('hydration-packets') && !r.after.includes('passport'), 'added items are no longer suggested');
  eq(r.qi, [true, false, true, false, false]);
  eq([r.t2, r.t3], [true, false]);
  eq(r.quizOnly, 0, 'with no answers, the results list nothing');
});

test('quiz: answers to questions the trip no longer sees count for nothing', async ({ page }) => {
  const r = await page.evaluate(cal => {
    // a test-only entry, removed again below, so this test doesn't depend on the catalog
    SUGGESTIONS.push({ key: 'a-test-redeye', name: 'Test redeye', cat: 'travel', order: TECH,
      when: c => qIs(c, 'flight', 'redeye'), why: 'test', quiz: ['flight'] });
    const t = __trip(Object.assign({}, cal, { transport: 'fly' }),
      { quiz: { flight: 'redeye', outdoors: ['none'], bugs: 'yes', tz: 'nope', drinks: ['most'], who: ['kids'] } });
    const keys = () => f_quizMatches(t).map(s => s.key);
    const flying = { answers: q_answers(t), matches: keys(), visible: q_visible(t).map(x => x.key) };
    // Edit answers: now driving
    openNewTrip({ editingTripId: t.id }); state.draft.answers.transport = 'drive'; commitDraft();
    const t2 = findTrip(t.id);
    const driving = { answers: q_answers(t2), matches: keys(), list: f_list(t2, buildList(t2)).map(s => s.key),
      saved: clone(t2.quiz) };
    SUGGESTIONS.splice(SUGGESTIONS.findIndex(s => s.key === 'a-test-redeye'), 1);
    return { flying, driving };
  }, CALIBRATION);
  eq(r.flying.answers, { flight: 'redeye', outdoors: ['none'] },
    'bugs is hidden by outdoors none; bad option, wrong kind and a personal-only question dropped');
  assert(r.flying.matches.includes('a-test-redeye') && !r.flying.visible.includes('bugs'));
  eq(r.driving.answers, { outdoors: ['none'] });
  assert(!r.driving.matches.includes('a-test-redeye') && !r.driving.list.includes('a-test-redeye'),
    'a hidden answer unlocks nothing');
  eq(r.driving.saved.flight, 'redeye', 'the saved answer is kept, in case the trip goes back to flying');
});

test('quiz: keys and options are well formed; show(c) is safe for every purpose with nothing known', async ({ page }) => {
  const r = await page.evaluate(() => {
    const shape = QUIZ.every(x => (x.part === 'me' ? /^me_[a-z_]+$/ : x.part === 'kid' ? /^kd_[a-z_]+$/ : /^[a-z]+$/).test(x.key) &&
      [undefined, 'me', 'kid'].includes(x.part) &&
      (x.part !== 'kid' || (Array.isArray(x.bands) && x.bands.length > 0 && x.bands.every(b => has(AGE_BANDS, b)))) && ['one', 'multi'].includes(x.kind) &&
      Object.keys(x.options).length >= 2 && Object.keys(x.options).every(o => /^[a-z0-9]+$/.test(o)) &&
      (x.only || []).every(o => has(x.options, o)) && typeof x.show === 'function');
    const seen = Object.keys(TRIP_TYPES).map(type => q_visible({ start: '2027-01-30', end: '2027-02-02',
      answers: Object.assign(firstAnswers(3), { tripType: type }), quiz: {} }).length);
    const months = [['2027-01-30', '2027-02-02'], ['2027-12-30', '2028-01-02'], ['2027-07-01', '2027-07-01']]
      .map(([start, end]) => tripMonths({ start, end }));
    return { unique: new Set(QUIZ.map(x => x.key)).size === QUIZ.length, shape, seen, months, none: tripMonths({}) };
  });
  assert(r.unique && r.shape, 'quiz keys and options');
  r.seen.forEach(n => assert(n > 0, 'each purpose sees questions: ' + r.seen));
  eq(r.months, [[1, 2], [12, 1], [7]]);
  eq(r.none, []);
});
// ---- Amendment 6 seams (coordinator): profile, About-you answers, sea migration, who the rules read
test('profile: absent or him builds today\'s list; her builds the women\'s list; both save and reload', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal), ids = () => listItems(buildList(t)).map(i => i.id + ':' + i.count).join(' ');
    const none = ids();
    state.profile = 'him'; const him = ids();
    state.profile = 'her'; const her = ids();
    state.me = { me_vision: 'glasses', me_bad: 'x', 'BAD': 'y', me_hair_tools: ['dryer', 'dryer', 3] };
    save();
    return { none, him, her, herRules: HER_RULES.map(x => x.id), saved: JSON.parse(localStorage.getItem('pack-list-v1')) };
  }, CALIBRATION);
  eq(r.none, r.him, 'him is today\'s list');
  assert(r.her !== r.none && r.her.includes('work-tops') && !r.her.includes('work-shirts'), 'her list');
  eq(r.saved.profile, 'her');
  eq(r.saved.me, { me_vision: 'glasses', me_bad: 'x', me_hair_tools: ['dryer'] }, 'shape checked on save and on load');
  await page.reload();
  const r2 = await page.evaluate(() => ({ profile: state.profile, me: state.me, who: whoOf() }));
  eq(r2.profile, 'her');
  eq(r2.me, { me_vision: 'glasses', me_bad: 'x', me_hair_tools: ['dryer'] }, 'migrate keeps me_ keys and strings');
  eq(r2.who, { her: true, me: { me_vision: 'glasses', me_hair_tools: ['dryer'] } }, 'only known questions and options count');
  const r3 = await page.evaluate(() => { state.profile = 'him'; return { who: whoOf(), clean: cleanState(state) }; });
  eq(r3.who, { her: false, me: {} }, 'About-you answers count only on her profile');
  eq([r3.clean.profile, !!r3.clean.me], ['him', true], 'a chosen profile is saved; answers are kept');
  const r4 = await page.evaluate(() => { __reset(); return cleanState(state); });
  assert(!('profile' in r4) && !('me' in r4), 'a fresh phone saves neither');
});

test('her list: ids unique, shared ids are the same item, none of the owner\'s own items', async ({ page }) => {
  const r = await page.evaluate(() => {
    const own = ['work-shirts', 'casual-shirts', 'dress-pants', 'dress-jacket', 'dress-shoes', 'belt', 'hat', 'ipad',
      'charging-station', 'airpods', 'devotional', 'hair-pomade', 'gym-shirts', 'gym-shorts'];
    const ids = HER_RULES.map(x => x.id);
    return { unique: new Set(ids).size === ids.length, own: ids.filter(id => own.includes(id)),
      renamed: HER_RULES.filter(x => { const o = RULES.find(y => y.id === x.id); return o && o.name !== x.name; }).map(x => x.id),
      shape: HER_RULES.filter(x => !/^[a-z0-9-]+$/.test(x.id) || typeof x.count !== 'function' || !x.name ||
        (x.kit ? !has(KITS, x.kit) : !(Array.isArray(x.order) || typeof x.order === 'function'))).map(x => x.id) };
  });
  assert(r.unique, 'unique ids');
  eq(r.own, [], 'the owner\'s own items');
  eq(r.renamed, [], 'a shared id keeps its name: a different item gets a new id');
  eq(r.shape, [], 'row shape');
});

// rows the her-rules chat still has to count (SPEC H3). It empties this list; empty at merge.
const a_HER_TODO = [];
test('her list: every row has its count', async ({ page }) => {
  eq(await page.evaluate(() => HER_RULES.filter(x => x.count === H_TODO).map(x => x.id)), a_HER_TODO);
});

test('sea: vacation beach and cruise move to their own question once; old saves keep the rest', async ({ page }) => {
  const r = await page.evaluate(() => {
    const trip = (id, quiz) => ({ id, start: '2027-03-02', end: '2027-03-05', answers: { tripType: 'leisure' }, quiz });
    const m = migrate({ trips: [trip('t1', { kind: ['vacation'], vacation: ['beach', 'city'] }),
      trip('t2', { vacation: ['cruise'] }), trip('t3', { vacation: ['beach', 'cruise'] }),
      trip('t4', { vacation: ['beach'], sea: 'no' }), trip('t5', { vacation: ['parks'] })],
      draft: { start: '2027-03-02', end: '2027-03-05', quiz: { vacation: ['cruise', 'theme'] } } });
    const saved = cleanState(m), again = migrate(JSON.parse(JSON.stringify(saved)));
    return { quiz: m.trips.map(t => t.quiz), draft: m.draft.quiz,
      stable: JSON.stringify(cleanState(again)) === JSON.stringify(saved) };
  });
  eq(r.quiz, [{ kind: ['vacation'], vacation: ['city'], sea: 'beach' }, { sea: 'cruise' }, { sea: 'both' },
    { sea: 'no' }, { vacation: ['parks'] }]);
  eq(r.draft, { vacation: ['theme'], sea: 'cruise' });
  assert(r.stable, 'migrating again changes nothing');
});

test('quiz: no show(c) reads the built list', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const real = buildList, out = [];
    for (const profile of [null, 'her']) for (const tripType of Object.keys(TRIP_TYPES)) {
      state.profile = profile;
      const t = __trip(Object.assign({}, cal, { tripType }), { quiz: { sea: 'both', occasion: ['cocktail'],
        kind: ['event', 'vacation'], event: ['wedding'], snow: 'ski', outdoors: ['golf'] } });
      window.buildList = () => { throw new Error('show read the list'); };
      try { q_visible(t); q_answers(t); out.push('ok'); } catch (e) { out.push(e.message); }
      window.buildList = real;
    }
    return out;
  }, CALIBRATION);
  eq(r, ['ok', 'ok', 'ok', 'ok', 'ok', 'ok']);
});
// ---- Amendment 6, her rules (chat HR)
// her golden trip (SPEC H2, research A3): the calibration trip on her profile, nothing answered
test('her golden: the calibration trip builds exactly her list', async ({ page }) => {
  const r = await page.evaluate(cal => {
    state.profile = 'her';
    const l = buildList(__trip(cal));
    return l.groups.map(g => ({ key: g.key, title: g.title, items: g.items.map(i => [i.id, i.count, i.label, i.bag]) }))
      .concat([{ removed: l.removed.length }]);
  }, CALIBRATION);
  eq(r, [
    { key: 'last', title: 'Pack after the gym', items: [
      ['toiletries', 1, 'Toiletry bag', 'carryon'], ['phone-charger', 1, 'Phone charger', 'backpack']] },
    { key: 'toiletry', title: 'Toiletry bag', items: [
      ['deodorant', 1, 'Deodorant', 'carryon'], ['toothpaste', 1, 'Toothpaste', 'carryon'],
      ['toothbrush', 1, 'Toothbrush', 'carryon'], ['hairbrush', 1, 'Hairbrush or comb', 'carryon'],
      ['hair-ties', 1, 'Hair ties and clips', 'carryon'], ['face-wash', 1, 'Face wash', 'carryon'],
      ['face-moisturizer', 1, 'Moisturizer', 'carryon']] },
    { key: 'carryon', title: 'Carry-on', items: [
      ['work-tops', 3, '3 Work tops', 'carryon'], ['casual-tops', 1, '1 Casual tops', 'carryon'],
      ['work-bottoms', 2, '2 Work pants or skirts', 'carryon'], ['jeans', 1, 'Jeans', 'carryon'],
      ['dress-up-outfit', 1, 'Dress or dressy outfit', 'carryon'], ['blazer', 1, 'Blazer or dressy jacket', 'carryon'],
      ['light-layer', 1, 'Cardigan or light wrap', 'carryon'], ['workout-tops', 3, '3 Workout tops', 'carryon'],
      ['workout-bottoms', 3, '3 Workout bottoms', 'carryon'], ['sports-bra', 3, '3 Sports bras', 'carryon'],
      ['gym-shoes', 1, 'Gym shoes', 'carryon'], ['socks', 6, '6 Socks', 'carryon'],
      ['underwear', 6, '6 Underwear', 'carryon'], ['bras', 2, '2 Bras', 'carryon'],
      ['sleepwear', 1, 'Sleepwear', 'carryon'], ['tights', 1, 'Tights', 'carryon'],
      ['dressy-shoes', 1, 'Dressy shoes', 'carryon'], ['comfy-shoes', 1, 'Comfortable walking shoes', 'carryon']] },
    { key: 'backpack', title: 'Backpack', items: [
      ['purse', 1, 'Purse or crossbody bag', 'backpack'], ['earbuds', 1, 'Earbuds or headphones', 'backpack'],
      ['computer', 1, 'Computer', 'backpack'], ['mouse', 1, 'Mouse', 'backpack'], ['charger', 1, 'Charger', 'backpack'],
      ['headset', 1, 'Headset', 'backpack'], ['business-cards', 1, 'Business cards', 'backpack'],
      ['portable-charger', 1, 'Portable charger', 'backpack'], ['snacks', 1, 'Snacks', 'backpack']] },
    { removed: 0 },
  ]);
});

// trips the answer table runs on: the calibration trip, a plain work trip (no dressy night) and a 3-night Leisure trip
const h_TRIPS = {
  cal: CALIBRATION,
  work: Object.assign({}, CALIBRATION, { dressNights: [] }),
  leisure: Object.assign({}, CALIBRATION, { tripType: 'leisure', dressNights: [] }),
  leisure7: Object.assign({}, CALIBRATION, { tripType: 'leisure', dressNights: [], end: '2027-02-06' }),
};
// [trip, base answers, with answers, { id: [count without, count with] }]. Answers: me_ keys go to state.me, the rest
// to the trip's quiz. Every row that changes is listed; an empty object means the answer changes nothing.
const h_ANSWERS = [
  ['cal', {}, { me_vision: 'none' }, {}],
  ['cal', {}, { me_vision: 'glasses' }, { glasses: [0, 1] }],
  ['cal', {}, { me_vision: 'contacts' },
    { contacts: [0, 4], 'contact-solution': [0, 1], 'lens-case': [0, 1], 'spare-glasses': [0, 1] }],
  ['cal', {}, { me_vision: 'both' },
    { contacts: [0, 4], glasses: [0, 1], 'contact-solution': [0, 1], 'lens-case': [0, 1] }],
  ['cal', {}, { me_hair_tools: ['dryer'] }, { 'hair-dryer': [0, 1], 'heat-protectant': [0, 1] }],
  ['cal', { stay: 'hotel' }, { stay: 'hotel', me_hair_tools: ['dryer'] }, { 'heat-protectant': [0, 1] }],
  ['cal', { stay: 'friends' }, { stay: 'friends', me_hair_tools: ['dryer'] },
    { 'hair-dryer': [0, 1], 'heat-protectant': [0, 1] }],
  ['cal', {}, { me_hair_tools: ['straight', 'curl'] },
    { 'flat-iron': [0, 1], 'curling-iron': [0, 1], 'heat-protectant': [0, 1] }],
  ['cal', {}, { me_hair_tools: ['none'] }, {}],
  ['cal', {}, { me_hair_care: ['shampoo'] }, { 'shampoo-conditioner': [0, 1] }],
  ['cal', {}, { me_hair_care: ['style'] }, { 'hair-styling': [0, 1] }],
  ['cal', {}, { me_hair_care: ['leavein'] }, { 'leave-in': [0, 1] }],
  ['cal', {}, { me_hair_care: ['long'] }, { 'wide-tooth-comb': [0, 1], 'claw-clips': [0, 1] }],
  ['cal', {}, { me_hair_care: ['none'] }, {}],
  ['cal', {}, { me_makeup: 'none' }, {}],
  ['cal', {}, { me_makeup: 'light' }, { 'makeup-bag': [0, 1], 'makeup-remover': [0, 1], 'touch-up-kit': [0, 1] }],
  ['cal', {}, { me_makeup: 'full' },
    { 'makeup-bag': [0, 1], 'makeup-remover': [0, 1], 'makeup-brushes': [0, 1], 'touch-up-kit': [0, 1] }],
  ['cal', {}, { me_skin: 'basic' }, {}],
  ['cal', {}, { me_skin: 'full' }, { 'skin-serum': [0, 1], 'eye-cream': [0, 1], 'night-moisturizer': [0, 1] }],
  ['cal', {}, { me_skin_needs: ['dry'] }, { 'hand-cream': [0, 1] }],
  ['cal', {}, { me_skin_needs: ['breakouts', 'sensitive'] }, { 'spot-patches': [0, 1], 'gentle-wipes': [0, 1] }],
  ['cal', {}, { me_skin_needs: ['none'] }, {}],
  ['cal', {}, { me_sun: ['face'] }, { 'face-sunscreen': [0, 1] }],
  ['cal', {}, { me_sun: ['burns'] }, { 'sun-hat': [0, 1] }],
  ['cal', {}, { me_sun: ['none'] }, {}],
  ['cal', {}, { me_nails: 'bare' }, {}],
  ['cal', {}, { me_nails: 'polish' }, { 'nail-kit': [0, 1] }],
  ['cal', {}, { me_nails: 'press' }, { 'press-on-kit': [0, 1] }],
  ['cal', {}, { me_jewelry: 'none' }, {}],
  ['cal', {}, { me_jewelry: 'everyday' }, { 'jewelry-pouch': [0, 1] }],
  ['cal', {}, { me_jewelry: 'dressy' }, { 'jewelry-pouch': [0, 1], 'dressy-jewelry': [0, 1] }],
  ['leisure', {}, { me_jewelry: 'dressy' }, { 'jewelry-pouch': [0, 1] }],   // nothing dressy planned
  ['leisure', {}, { me_jewelry: 'dressy', occasion: ['cocktail'] }, { 'jewelry-pouch': [0, 1], 'dressy-jewelry': [0, 1],
    'cocktail-dress': [0, 1], 'evening-bag': [0, 1], 'dressy-shoes': [0, 1] }],
  ['cal', {}, { me_nursing: 'none' }, {}],
  ['cal', {}, { me_nursing: 'pump' },
    { 'breast-pump': [0, 1], 'pump-parts': [0, 1], 'milk-bags': [0, 1], 'pump-power': [0, 1] }],
  ['cal', {}, { me_nursing: 'nurse' }, { 'nursing-pads': [0, 1], 'nursing-cover': [0, 1] }],
  ['work', {}, { workwear: 'casual' }, { 'work-bottoms': [2, 1], blazer: [1, 0], 'dressy-shoes': [1, 0] }],
  ['work', { work: ['present'] }, { work: ['present'], workwear: 'casual' },
    { 'work-bottoms': [2, 1], 'dressy-shoes': [1, 0] }],
  ['cal', {}, { workwear: 'casual' }, { 'work-bottoms': [2, 1] }],   // a Business night keeps the blazer and shoes
  ['work', {}, { workwear: 'bizcasual' }, {}],
  ['work', {}, { workwear: 'suit' }, { tights: [0, 1] }],
  ['work', {}, { workwear: 'uniform' },
    { 'work-tops': [3, 0], 'work-bottoms': [2, 0], 'uniform-tops': [0, 3], blazer: [1, 0], 'dressy-shoes': [1, 0] }],
  ['cal', {}, { heels: 'heels' }, { 'foldable-shoes': [0, 1], 'heel-grips': [0, 1] }],
  ['cal', {}, { heels: 'flats' }, {}],
  ['cal', {}, { heels: 'none' }, { 'dressy-shoes': [1, 0] }],
  ['work', { workwear: 'casual' }, { workwear: 'casual', heels: 'heels' }, {}],   // no dressy shoes, so no grips
  ['cal', {}, { occasion: ['cocktail'] },
    { 'dress-up-outfit': [1, 0], 'cocktail-dress': [0, 1], 'evening-bag': [0, 1] }],
  ['cal', {}, { occasion: ['gown'] },
    { 'dress-up-outfit': [1, 0], 'formal-gown': [0, 1], 'evening-bag': [0, 1], 'garment-bag': [0, 1] }],
  ['cal', {}, { occasion: ['none'] }, {}],
  ['cal', {}, { underlayers: ['strapless'] }, { 'strapless-bra': [0, 1] }],
  ['cal', {}, { underlayers: ['slip'] }, { 'shapewear-slip': [0, 1] }],
  ['cal', {}, { underlayers: ['none'] }, {}],
  ['cal', {}, { period: 'likely' },
    { 'period-products': [0, 1], 'period-underwear': [0, 1], 'period-purse-kit': [0, 1], 'heat-patch': [0, 1] }],
  ['cal', {}, { period: 'maybe' },
    { 'period-products': [0, 1], 'period-underwear': [0, 1], 'period-purse-kit': [0, 1] }],
  ['cal', {}, { period: 'no' }, {}],
  // beach or cruise: a beach adds the leave-in; a cruise's formal nights add cocktail dresses (unanswered: 1 under six
  // nights, else 2), the evening bag and, being dressy, the dressy shoes
  ['leisure', { sea: 'no' }, { sea: 'beach' }, { 'leave-in': [0, 1] }],
  ['leisure', { sea: 'no' }, { sea: 'cruise' },
    { 'leave-in': [0, 1], 'cocktail-dress': [0, 1], 'evening-bag': [0, 1], 'dressy-shoes': [0, 1] }],
  ['leisure7', { sea: 'no' }, { sea: 'both' },
    { 'leave-in': [0, 1], 'cocktail-dress': [0, 2], 'evening-bag': [0, 1], 'dressy-shoes': [0, 1] }],
  ['leisure7', { sea: 'cruise' }, { sea: 'cruise', formal: 'one' }, { 'cocktail-dress': [2, 1] }],
  ['leisure', { sea: 'cruise' }, { sea: 'cruise', formal: 'two' }, { 'cocktail-dress': [1, 2] }],
  ['leisure', { sea: 'cruise' }, { sea: 'cruise', formal: 'none' },
    { 'cocktail-dress': [1, 0], 'evening-bag': [1, 0], 'dressy-shoes': [1, 0] }],
  ['leisure', { sea: 'cruise', occasion: ['gown'] }, { sea: 'cruise', occasion: ['gown'], formal: 'two' },
    { 'cocktail-dress': [1, 2] }],
];
// every live row as { id: count }, on her profile, with me_ answers in state.me and the rest in the trip's quiz
async function h_rows(page, tripAnswers, answers, profile) {
  return page.evaluate(([a, ans, profile]) => {
    __reset();
    state.profile = profile === undefined ? 'her' : profile;
    const me = {}, quiz = {};
    Object.keys(ans).forEach(k => { (k.startsWith('me_') ? me : quiz)[k] = ans[k]; });
    state.me = me;
    const l = buildList(__trip(a, { quiz })), out = {};
    l.groups.forEach(g => g.items.forEach(i => { out[i.id] = i.count; }));
    return out;
  }, [tripAnswers, answers, profile]);
}
function h_diff(before, after) {
  const out = {};
  Object.keys(Object.assign({}, before, after)).forEach(id => {
    if ((before[id] || 0) !== (after[id] || 0)) out[id] = [before[id] || 0, after[id] || 0];
  });
  return out;
}
const h_sorted = o => Object.keys(o).sort().reduce((x, k) => { x[k] = o[k]; return x; }, {});

test('her answers: each About-you and trip answer adds, removes or recounts exactly its rows', async ({ page }) => {
  const bad = [];
  for (const [trip, base, withA, want] of h_ANSWERS) {
    const got = h_diff(await h_rows(page, h_TRIPS[trip], base), await h_rows(page, h_TRIPS[trip], withA));
    if (JSON.stringify(h_sorted(got)) !== JSON.stringify(h_sorted(want))) bad.push([trip, withA, got]);
  }
  eq(bad, [], 'rows each answer changes');
  // every About-you and her trip question changes a row for some answer
  const keys = h_ANSWERS.filter(x => Object.keys(x[3]).length).flatMap(x => Object.keys(x[2]));
  const asked = await page.evaluate(() => QUIZ.filter(x => x.part === 'me' || x.show.toString().includes('c.her') ||
    ['q_her', 'q_herDressy', 'q_herDress'].includes(x.show.name)).map(x => x.key));
  eq(asked.filter(k => !keys.includes(k)), [], 'questions no table row covers');
});

test('her answers: the owner\'s list does not move with her answers, with no profile or him', async ({ page }) => {
  const all = { me_vision: 'contacts', me_hair_tools: ['dryer', 'straight'], me_hair_care: ['shampoo', 'long'],
    me_makeup: 'full', me_skin: 'full', me_skin_needs: ['dry'], me_sun: ['face', 'burns'], me_nails: 'polish',
    me_jewelry: 'dressy', me_nursing: 'pump', workwear: 'uniform', occasion: ['gown'], heels: 'none',
    underlayers: ['slip'], period: 'likely' };
  for (const profile of [null, 'him']) for (const trip of ['cal', 'work', 'leisure']) {
    eq(await h_rows(page, h_TRIPS[trip], all, profile), await h_rows(page, h_TRIPS[trip], {}, profile),
      (profile || 'no profile') + ', ' + trip);
  }
});

test('her answers: a hidden question\'s saved answer changes nothing', async ({ page }) => {
  // workwear saved on a Business trip, then the trip switched to Leisure
  const r = await page.evaluate(cal => {
    __reset();
    state.profile = 'her';
    const rows = t => buildList(t).groups.flatMap(g => g.items.map(i => i.id + ':' + i.count)).join(' ');
    const t = __trip(cal, { quiz: { workwear: 'uniform' } }), asWork = rows(t);
    t.answers.tripType = 'leisure';
    const stale = rows(t);
    const plain = rows(__trip(Object.assign({}, cal, { tripType: 'leisure' })));
    return { asWork, stale, plain };
  }, CALIBRATION);
  assert(r.asWork.includes('uniform-tops:3'), 'uniform counts on the Business trip');
  eq(r.stale, r.plain, 'the Leisure trip ignores the saved workwear');
  // dressy answers saved on a trip with nothing dressy planned
  const plain = await h_rows(page, h_TRIPS.leisure, {});
  eq(await h_rows(page, h_TRIPS.leisure, { heels: 'heels', underlayers: ['strapless', 'slip'] }), plain,
    'heels and underlayers');
});

test('her answers: counts stay sensible across 1, 3, 4 and 7 nights and 0-3 workouts', async ({ page }) => {
  const ends = { 1: '2027-01-31', 3: '2027-02-02', 4: '2027-02-03', 7: '2027-02-06' };
  const answerSets = [{}, { me_vision: 'contacts', me_hair_care: ['long'], me_makeup: 'full', me_jewelry: 'dressy',
    workwear: 'uniform', occasion: ['cocktail', 'gown'], heels: 'heels', sea: 'both', period: 'likely' }];
  const bad = [];
  for (const nights of [1, 3, 4, 7]) for (const workouts of [0, 1, 2, 3])
    for (const tripType of ['work', 'leisure', 'both']) for (const ans of answerSets) {
      const a = Object.assign({}, CALIBRATION, { end: ends[nights], tripType, workoutsThere: workouts,
        workDays: tripType === 'both' ? Math.ceil(nights / 2) : nights, dressNights: [] });
      const rows = await h_rows(page, a, ans), at = id => rows[id] || 0;
      const w = Math.min(workouts, nights + 1);   // the new-trip screen allows one more workout than nights
      const tag = [nights, workouts, tripType, Object.keys(ans).length].join('/');
      Object.keys(rows).forEach(id => {
        if (!(rows[id] >= 1 && rows[id] <= nights + workouts + 1)) bad.push(tag + ' ' + id + ' ' + rows[id]);
      });
      ['underwear', 'socks', 'bras', 'sleepwear', 'toothbrush', 'comfy-shoes', 'casual-tops'].forEach(id => {
        if (!at(id)) bad.push(tag + ' no ' + id);
      });
      const tops = at('work-tops') + at('uniform-tops') + at('casual-tops');
      if (tops > nights + 1) bad.push(tag + ' tops ' + tops);
      if (at('work-bottoms') > 3 || at('bras') > 3 || at('cocktail-dress') > 2) bad.push(tag + ' too many');
      if (at('sports-bra') !== w || at('workout-tops') !== w) bad.push(tag + ' workout rows');
      if (at('underwear') !== nights + w) bad.push(tag + ' underwear ' + at('underwear'));
      const bottoms = { 1: 0, 3: 1, 4: 1, 7: 2 }[nights];   // casual bottoms besides jeans on a Leisure trip
      if (tripType === 'leisure' && at('casual-bottoms') !== bottoms) bad.push(tag + ' casual bottoms');
    }
  eq(bad, []);
});
// ---- Amendment 7, people (chat P1): the people model, per-tab lists, the Shared tab and the save format.
// Made-up names only. pe_setup runs in the page: saved people, a calibration trip, and the party joined.
const pe_SETUP = `(cal, kinds) => {
  const people = kinds.map((k, i) => personAdd(Object.assign({ name: 'Person ' + (i + 1) }, k)));
  const t = __trip(cal);
  people.forEach(p => partyJoin(t, p.id));
  save();
  return { t, ids: people.map(p => p.id) };
}`;
const pe_ADULT = { kind: 'her' }, pe_TODDLER = { kind: 'kid', age: 'toddler' };

test('pe: a trip with no party builds and saves exactly as before', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const out = [];
    for (const profile of [null, 'her']) {
      __reset(); state.profile = profile;
      personAdd({ name: 'Person 1', kind: 'him' });   // saved people alone change no trip
      const t = __trip(cal), show = l => JSON.stringify(l);
      out.push({ same: show(buildList(t)) === show(buildList(t, 'me')) && show(buildList(t)) === show(buildList(t, 'p-x')),
        shared: listItems(buildList(t, 'shared')).length, tabs: tripTabs(t), prog: tripProgress(t),
        trip: Object.keys(cleanState(state).trips[0]), people: cleanState(state).people });
    }
    return out;
  }, CALIBRATION);
  r.forEach(x => {
    assert(x.same, 'no tab, me and a tab not on the trip are today\'s list');
    eq(x.shared, 0, 'Shared is empty without a party');
    eq(x.tabs, ['me']);
    eq(x.trip.filter(k => k === 'party' || k === 'shared'), [], 'no party or shared fields in the save');
    eq(x.people, [{ id: x.people[0].id, name: 'Person 1', kind: 'him' }], 'saved people are saved');
  });
  eq(r[0].prog, { done: 0, total: 32 }, 'the golden trip\'s count');
});

test('pe: a party trip saves, reloads and round-trips; Shared stays saved when the party empties', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    const { t, ids } = eval(setup)(cal, kinds);
    const m = partyMember(t, ids[0]);
    m.answers.dressNights = [];   // none, on purpose: must not read back as the trip's
    m.packed.socks = 2; m.overlay.removed.push('jeans'); t.shared.overlay.counts.snacks = 3;
    state.view.tab = ids[1];
    save();
    const saved = JSON.parse(localStorage.getItem('pack-list-v1'));
    const again = JSON.stringify(cleanState(migrate(JSON.parse(JSON.stringify(saved)))));
    return { saved, stable: again === JSON.stringify(saved), ids };
  }, [CALIBRATION, pe_SETUP, [pe_ADULT, pe_TODDLER]]);
  assert(r.stable, 'cleanState(migrate(save)) is the save');
  const st = r.saved.trips[0];
  eq(st.party.map(p => [p.name, p.kind, p.age || null]), [['Person 1', 'her', null], ['Person 2', 'kid', 'toddler']]);
  eq(st.party[0].answers, { workDays: 0, workoutsThere: 0, dressNights: [] }, 'an empty dress-nights list is kept');
  eq(st.party[1].answers, { workDays: 0, workoutsThere: 0, dressNights: ['business'] },
    'a kid joins with the trip\'s dress nights');
  eq([st.party[0].packed, st.party[0].overlay], [{ socks: 2 }, { removed: ['jeans'] }]);
  eq(st.shared, { overlay: { counts: { snacks: 3 } } });
  eq(r.saved.view, { name: 'trip', tripId: st.id, tab: r.ids[1] });
  await page.reload();
  const r2 = await page.evaluate(() => {
    const t = state.trips[0], out = { tab: curTab(t), dress: t.party[0].answers.dressNights,
      tabs: tripTabs(t).length, text: document.querySelector('main').textContent };
    t.party.slice().forEach(p => partyRemove(t, p.id));
    save();
    const saved = JSON.parse(localStorage.getItem('pack-list-v1'));
    return Object.assign(out, { shared: saved.trips[0].shared, party: saved.trips[0].party, view: saved.view,
      after: curTab(t) });
  });
  eq([r2.tab, r2.dress, r2.tabs], [r.ids[1], [], 4], 'reloaded: the open tab, the person\'s own answers');
  assert(r2.text.includes('Diapers'), 'the trip screen shows the open tab\'s list');
  assert(r2.text.includes('Person 2 · Toddler (1–3)'), 'and says whose it is');
  eq(r2.shared, { overlay: { counts: { snacks: 3 } } }, 'Shared stays saved once the party empties');
  eq(r2.party, undefined);
  eq([r2.view.tab, r2.after], [undefined, 'me'], 'the removed person\'s tab closes');
});

test('pe: each tab packs its own socks; Shared rows show once', async ({ page }) => {
  const ids = await page.evaluate(([cal, setup, kinds]) => {
    const { ids } = eval(setup)(cal, kinds);
    render();
    return ids;
  }, [CALIBRATION, pe_SETUP, [pe_ADULT, pe_TODDLER]]);
  const tick = async (tab, id) => {
    await page.evaluate(tab => setTab(tab), tab);
    await page.locator('[data-act="tick"][data-id="' + id + '"]').click();
  };
  await tick('me', 'socks');
  await tick(ids[0], 'socks');
  await tick('shared', 'toothpaste');
  const r = await page.evaluate(ids => {
    const t = state.trips[0], list = tab => listItems(buildList(t, tab)).map(i => i.id);
    return { packed: [t.packed, t.party[0].packed, t.party[1].packed, t.shared.packed],
      lists: ['me', ids[0], ids[1]].map(tab => ['toothpaste', 'snacks'].filter(id => list(tab).includes(id))),
      shared: buildList(t, 'shared').groups.map(g => [g.key, g.items.map(i => i.id + ':' + i.count)]),
      label: document.querySelector('.bar-label').textContent, prog: tripProgress(t),
      parts: tripTabs(t).map(tab => tripProgress(t, null, tab)) };
  }, ids);
  eq(r.packed, [{ socks: 6 }, { socks: 3 }, {}, { toothpaste: 1 }], 'two tabs\' socks pack separately');
  eq(r.lists, [[], [], []], 'shared rows leave every personal tab');
  eq(r.shared, [['toiletry', ['toothpaste:1']], ['meds', ['k-sh-firstaid:1', 'k-sh-ointment:1']], ['carryon', ['k-sh-laundry:1']],
    ['backpack', ['snacks:1', 'k-sh-wipes:1', 'k-sh-diaper-bag:1']]], 'and show once on Shared (first aid in Shared\'s First aid)');
  eq(r.label, '1 of 7 packed', 'the Shared tab\'s own count');
  eq(r.prog, { done: 3, total: r.parts.reduce((n, p) => n + p.total, 0) }, 'the trip\'s count sums every tab');
  await page.evaluate(() => go('home'));
  assert((await textOf(page, '.trip-card .bar-label')).startsWith('3 of '), 'the trip card sums every tab');
});

test('pe: Shared counts the largest rule count; tab entries for a shared id wait for the party to empty', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    const t0 = __trip(cal);
    t0.packed.toothpaste = 1; t0.packed.snacks = 1;
    t0.overlay.counts.toothpaste = 3; t0.overlay.removed.push('snacks'); t0.standing.remove.push('toothpaste');
    t0.overlay.counts.socks = 9;
    const before = JSON.stringify(buildList(t0));
    const p1 = personAdd({ name: 'Person 1', kind: 'him' }), p2 = personAdd({ name: 'Person 2', kind: 'kid', age: 'baby' });
    partyJoin(t0, p1.id); partyJoin(t0, p2.id);
    const out = { sharedPacked: clone(t0.shared.packed) };
    const sh = () => buildList(t0, 'shared').groups.reduce((a, g) => a.concat(g.items), []).concat(buildList(t0, 'shared').removed)
      .map(i => i.id + ':' + i.count);
    out.shared = sh();
    out.owner = listItems(buildList(t0)).concat(buildList(t0).removed).map(i => i.id).filter(id => id === 'toothpaste' || id === 'snacks');
    // the largest rule count, before any tab's overlay: socks would be 6 (the owner's rule), not his 9
    SHARED_IDS.push('socks');
    out.socks = sh().filter(s => s.startsWith('socks'));
    partyMember(t0, p1.id).answers.workoutsThere = 4;   // 3 + 4 = 7 beats the owner's 6
    out.socks2 = sh().filter(s => s.startsWith('socks'));
    SHARED_IDS.pop();
    t0.shared.overlay.counts.toothpaste = 2;
    out.edited = sh();
    partyRemove(t0, p1.id); partyRemove(t0, p2.id);
    out.back = JSON.stringify(buildList(t0)) === before;
    out.emptyShared = sh();
    partyJoin(t0, p1.id);
    out.rejoined = sh();
    return out;
  }, [CALIBRATION, pe_SETUP, []]);
  eq(r.sharedPacked, { toothpaste: 1, snacks: 1 }, 'a shared row the owner packed starts packed on Shared');
  eq(r.shared, ['toothpaste:1', 'k-sh-firstaid:1', 'k-sh-ointment:1', 'k-sh-laundry:1', 'snacks:1', 'k-sh-wipes:1', 'k-sh-diaper-bag:1'], 'Shared ignores the owner\'s count, removal and standing change');
  eq(r.owner, [], 'and the owner\'s tab shows neither, not even under Removed');
  eq(r.socks, ['socks:6']);
  eq(r.socks2, ['socks:7']);
  eq(r.edited, ['toothpaste:2', 'k-sh-firstaid:1', 'k-sh-ointment:1', 'k-sh-laundry:1', 'snacks:1', 'k-sh-wipes:1', 'k-sh-diaper-bag:1'], 'Shared\'s own overlay applies');
  assert(r.back, 'with the party gone, the owner\'s entries apply again, exactly as before');
  eq(r.emptyShared, [], 'Shared is unused with no party');
  eq(r.rejoined, ['toothpaste:2', 'snacks:1'], 'and applies again when someone rejoins');
});

test('pe: each person gets their own table; defaults on joining; their answers over the trip\'s', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    state.profile = 'her';   // the owner's profile never reaches anyone else
    const { t, ids } = eval(setup)(Object.assign({}, cal, { transport: 'fly', weather: ['cold'] }), kinds);
    const list = tab => listItems(buildList(t, tab)).map(i => i.id);
    const out = { answers: clone(t.party.map(p => p.answers)), who: ids.map(id => whoOf(t, id)) };
    out.him = list(ids[0]); out.her = list(ids[1]); out.baby = list(ids[2]); out.teen = list(ids[3]);
    out.tables = { him: out.him.every(id => MEN_RULES.some(r => r.id === id)),
      her: out.her.every(id => HER_RULES.some(r => r.id === id)),
      kid: out.baby.concat(out.teen).every(id => KID_RULES.some(r => r.id === id)) };
    // an adult can change theirs: work days on a Business trip bring work clothes and tech
    partyMember(t, ids[0]).answers.workDays = 2; partyMember(t, ids[0]).answers.leaveDayWorkout = true;
    const l = buildList(t, ids[0]);
    out.worked = listItems(l).filter(i => ['men-work-shirts', 'computer'].includes(i.id)).map(i => i.id + ':' + i.count);
    out.lastTitle = l.groups[0].title;
    return out;
  }, [CALIBRATION, pe_SETUP, [{ kind: 'him' },
    { kind: 'her', me: { me_vision: 'glasses', me_nursing: 'pump', me_makeup: 'full' } },
    { kind: 'kid', age: 'baby' }, { kind: 'kid', age: 'teen' }]]);
  eq(r.answers, Array(4).fill({ workDays: 0, workoutsThere: 0, leaveDayWorkout: false, dressNights: ['business'] }));
  eq(r.who, [{ her: false, kid: false, age: null, me: {} },
    { her: true, kid: false, age: null, me: { me_vision: 'glasses', me_makeup: 'full' } },
    { her: false, kid: true, age: 'baby', me: {} }, { her: false, kid: true, age: 'teen', me: {} }]);
  eq(r.tables, { him: true, her: true, kid: true });
  // J2: on a Business trip the dress nights are the owner's work dinners, so another tab gets none
  assert(!r.him.includes('gym-shirts') && !r.him.includes('computer') && !r.him.includes('dress-jacket'),
    'him: no workouts, work or dress nights by default on a Business trip');
  assert(r.him.includes('warm-jacket') && r.him.includes('liquids-bag'), 'the trip\'s weather, transport and bags');
  assert(r.her.includes('glasses') && r.her.includes('makeup-brushes') && !r.her.includes('breast-pump') &&
    !r.her.includes('work-tops'), 'her: About-them answers count, nursing never does');
  assert(r.baby.includes('k-bb-diapers') && !r.baby.includes('toothbrush') && !r.baby.includes('underwear'), 'baby band');
  assert(r.teen.includes('k-tn-underwear') && r.teen.includes('k-tn-phone') && !r.teen.includes('k-bb-diapers'), 'teen band');
  eq(r.worked, ['men-work-shirts:2', 'computer:1']);
  eq(r.lastTitle, 'Pack after the gym', 'the pack-last title follows the person\'s own answer');
});

test('pe: no owner-only row, kit or standing change ever reaches another tab', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    const bad = [], tables = { MEN_RULES, KID_RULES };
    Object.keys(tables).forEach(name => {
      const rows = tables[name], ids = rows.map(x => x.id);
      if (new Set(ids).size !== ids.length) bad.push(name + ' ids repeat');
      ids.filter(id => OWNER_ONLY.includes(id)).forEach(id => bad.push(name + ' has ' + id));
      rows.forEach(x => {
        const o = RULES.find(y => y.id === x.id) || HER_RULES.find(y => y.id === x.id);
        if (o && o.name !== x.name) bad.push(name + ' renames ' + x.id);
        if (!/^[a-z0-9-]+$/.test(x.id) || typeof x.count !== 'function' || x.kit === 'meds') bad.push(name + ' shape ' + x.id);
      });
    });
    for (const profile of [null, 'her']) {
      __reset(); state.profile = profile;
      const sched = { id: 'x-weekly-dose', name: 'Weekly dose', bag: 'backpack', count: 1, kit: 'meds' };
      state.standing.add.push({ id: 'x-every', name: 'Made-up every-trip thing', bag: 'carryon', count: 1 }, sched);
      state.standing.remove.push('socks'); state.standing.last.jeans = 'in';
      applySetupCode(readSetupCode(makeSetupCode([{ id: 'x-daily-packs', name: 'Daily packs', count: 1, kit: 'meds' }])));
      const { t, ids } = eval(setup)(Object.assign({}, cal, { quiz: undefined }), kinds);
      t.quiz.period = 'likely';
      t.overlay.extras.push({ id: 'x-owner', name: 'Allergy spray', bag: 'backpack', count: 1, kit: 'meds',
        last: false, consumable: false, schedule: null, spare: 0 });
      ids.concat(['shared']).forEach(id => {
        const l = buildList(t, id), all = listItems(l).concat(l.removed);
        all.forEach(i => {
          // Amendment 7: Shared's "First aid" group (SHARED_FIRST_AID) is Shared's own kit, not the owner's meds kit
          if (OWNER_ONLY.includes(i.id) || i.id.startsWith('x-') ||
            (i.kit === 'meds' && !(id === 'shared' && SHARED_FIRST_AID.includes(i.id)))) bad.push(profile + ' ' + id + ' ' + i.id);
          if (i.id === 'jeans' && i.last) bad.push(profile + ' standing last reached ' + id);
          if (['period-products', 'heat-patch'].includes(i.id)) bad.push(profile + ' her trip answer reached ' + id);
        });
        if (l.groups.some(g => g.key === 'meds' && !(id === 'shared' && g.title === 'First aid' &&
          g.items.every(i => SHARED_FIRST_AID.includes(i.id))))) bad.push(profile + ' meds group on ' + id);
        if (id !== 'shared' && partyMember(t, id).kind !== 'kid' && !all.some(i => i.id === 'socks')) bad.push(profile + ' standing remove reached ' + id);
      });
      const own = listItems(buildList(t)).map(i => i.id);
      if (!own.includes('x-every') || !own.includes('x-owner') || !own.includes('x-daily-packs')) bad.push('owner lost his own');
    }
    return bad;
  }, [CALIBRATION, pe_SETUP, [{ kind: 'him' }, { kind: 'her', me: { me_makeup: 'light' } },
    { kind: 'kid', age: 'toddler' }, { kind: 'kid', age: 'child' }]]);
  eq(r, []);
});

test('pe: the person\'s tab writes only their records: add, count, remove, move, pack last', async ({ page }) => {
  const id = await page.evaluate(([cal, setup, kinds]) => {
    const { ids } = eval(setup)(Object.assign({}, cal, { bags: ['checked', 'backpack'] }), kinds);
    setTab(ids[0]);
    return ids[0];
  }, [CALIBRATION, pe_SETUP, [{ kind: 'him' }]]);
  const before = await page.evaluate(() => JSON.stringify([state.trips[0].overlay, state.trips[0].standing, state.standing]));
  await page.locator('[data-group="checked"] [data-act="addOpen"]').click();
  await page.locator('[data-input="addName"]').fill('Made-up book');
  eq(await page.locator('[data-act="addSave"]').count(), 1, 'one Add button: no every-trip choice on another tab');
  await page.locator('[data-act="addSave"]').click();
  await page.locator('[data-act="editItem"][data-id="socks"]').click();
  await page.locator('[data-panel="socks"] [data-act="countStep"][data-arg="1"]').click();
  await page.locator('[data-panel="socks"] [data-act="moveItem"][data-arg="backpack"]').click();
  await page.locator('[data-panel="socks"] [data-act="lastPick"][data-arg="in"]').click();
  eq(await page.locator('.last-ask').count(), 0, 'pack last moves without asking');
  await page.locator('[data-panel="socks"] [data-act="removeItem"]').click();
  const r = await page.evaluate(id => {
    const m = partyMember(state.trips[0], id);
    return { ov: m.overlay, after: JSON.stringify([state.trips[0].overlay, state.trips[0].standing, state.standing]) };
  }, id);
  eq(r.after, before, 'the owner\'s overlay and standing changes are untouched');
  eq([r.ov.extras.map(x => x.name), r.ov.counts, r.ov.bags, r.ov.last, r.ov.removed],
    [['Made-up book'], { socks: 4 }, { socks: 'backpack' }, { socks: 'in' }, ['socks']]);
  await page.locator('.removed-toggle').click();
  await page.locator('[data-removed="socks"] [data-act="putBack"]').click();
  eq(await page.evaluate(id => partyMember(state.trips[0], id).overlay.removed, id), []);
});

test('pe: an edit to a saved person reaches trips that haven\'t ended; deleting one touches no trip', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2027-03-10');
    const p = personAdd({ name: 'Person 1', kind: 'kid', age: 'toddler' });
    const past = __trip({ start: '2027-03-01', end: '2027-03-04' }), now = __trip({ start: '2027-03-08', end: '2027-03-10' });
    const later = __trip({ start: '2027-04-01', end: '2027-04-03' });
    [past, now, later].forEach(t => partyJoin(t, p.id));
    personEdit(p.id, { name: 'Person One', age: 'child' });
    const snap = t => { const m = t.party[0]; return [m.name, m.kind, m.age]; };
    const out = { past: snap(past), now: snap(now), later: snap(later) };
    personEdit(p.id, { kind: 'her', me: { me_vision: 'glasses', me_nursing: 'pump' } });
    out.her = [later.party[0].kind, later.party[0].age, later.party[0].me, past.party[0].kind];
    out.list = listItems(buildList(later, p.id)).some(i => i.id === 'glasses');
    personDelete(p.id);
    out.afterDelete = [state.people.length, later.party.length, past.party.length, snap(past)];
    return out;
  });
  eq(r.past, ['Person 1', 'kid', 'toddler'], 'a past trip keeps the band it was copied with');
  eq(r.now, ['Person One', 'kid', 'child'], 'a trip ending today is not over');
  eq(r.later, ['Person One', 'kid', 'child']);
  eq(r.her, ['her', null, { me_vision: 'glasses' }, 'kid'], 'About them reaches the snapshot, nursing never');
  assert(r.list, 'and her list follows it');
  eq(r.afterDelete, [0, 1, 1, ['Person 1', 'kid', 'toddler']], 'deleting a saved person leaves every trip');
});

test('pe: Copy trip copies the party, refreshed from saved people, with nothing packed', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    const { t, ids } = eval(setup)(cal, kinds);
    const a = partyMember(t, ids[0]), b = partyMember(t, ids[1]);
    a.answers.workoutsThere = 2; a.overlay.removed.push('jeans'); a.packed.socks = 3; a.repacked.socks = 3;
    t.shared.overlay.counts.snacks = 4; t.shared.packed.snacks = 4;
    personEdit(ids[0], { name: 'Person One' });
    personDelete(ids[1]);
    t.end = '2026-01-02'; t.start = '2026-01-01';   // ended: the edit above reached it, a later one won't matter
    copyTrip(t.id);
    const draftParty = state.draft.party.slice();
    personEdit(ids[0], { name: 'Person Uno' });   // edited after copying: the snapshot is taken on Make my list
    const c = commitDraft();
    return { draftParty, ids, party: c.party.map(p => [p.id, p.name, p.kind, p.answers.workoutsThere, p.overlay.removed,
      p.packed, p.repacked]), shared: c.shared, src: [b.name, t.party.length] };
  }, [CALIBRATION, pe_SETUP, [pe_ADULT, { kind: 'him' }]]);
  eq(r.draftParty, r.ids);
  eq(r.party, [[r.ids[0], 'Person Uno', 'her', 2, ['jeans'], {}, {}], [r.ids[1], 'Person 2', 'him', 0, [], {}, {}]],
    'answers and overlay copied, refreshed from saved people that still exist, packed cleared');
  eq(r.shared, { overlay: { counts: { snacks: 4 }, removed: [], extras: [], bags: {}, last: {} }, packed: {}, repacked: {} },
    'Shared\'s overlay is copied, its ticks are not');
  eq(r.src, ['Person 2', 2]);
});

test('pe: Edit answers adds and drops people; the tab stays open across the trip\'s screens', async ({ page }) => {
  const r = await page.evaluate(([cal, setup, kinds]) => {
    const { t, ids } = eval(setup)(cal, kinds), out = {};
    const third = personAdd({ name: 'Person 3', kind: 'kid', age: 'child' });
    setTab(ids[1]);
    go('repack', t.id);
    out.repack = [curTab(t), document.querySelector('main').textContent.includes('Outfits')];
    document.querySelector('[data-act="repackTick"][data-id="k-td-outfits"]').click();
    out.repacked = [t.repacked, partyMember(t, ids[1]).repacked];
    go('trip', t.id);
    openNewTrip({ editingTripId: t.id });
    out.draft = state.draft.party.slice();
    state.draft.party = [ids[0], third.id];
    state.draft.end = '2027-01-31';   // one night: answers fit the new length
    partyMember(t, ids[0]).answers.workoutsThere = 4;
    commitDraft();
    out.party = t.party.map(p => [p.name, p.answers.workoutsThere]);
    out.tab = [state.view.tab, curTab(t)];
    return out;
  }, [CALIBRATION, pe_SETUP, [pe_ADULT, pe_TODDLER]]);
  eq(r.repack, [r.repack[0], true]);
  assert(r.repack[0] !== 'me', 'repack opens on the same tab');
  eq(r.repacked, [{}, { 'k-td-outfits': 6 }], 'repack ticks are per tab');
  eq(r.party, [['Person 1', 2], ['Person 3', 0]]);
  eq(r.tab, [undefined, 'me'], 'the dropped person\'s tab is gone');
});

// ---- Amendment 7 seams (coordinator): questions about a kid
test('kid questions: saved per kid, count only for their age band, never on another kind or the owner', async ({ page }) => {
  const r = await page.evaluate(() => {
    __reset(); __today('2027-01-20');
    const ans = { kd_diapers: 'yes', kd_feeding: 'no', kd_naps: 'yes', kd_carseat: 'unsure', kd_bogus: 'x', me_vision: 'glasses' };
    const tod = personAdd({ name: 'Kid One', kind: 'kid', age: 'toddler', me: ans });
    const big = personAdd({ name: 'Kid Two', kind: 'kid', age: 'child', me: ans });
    const her = personAdd({ name: 'Adult One', kind: 'her', me: ans });
    state.me = Object.assign({}, ans);
    const t = __trip({ start: '2027-02-06', end: '2027-02-09', tripType: 'leisure' });
    [tod, big, her].forEach(p => partyJoin(t, p.id));
    save(); const back = migrate(JSON.parse(JSON.stringify(cleanState(state))));
    const bt = back.trips.find(x => x.id === t.id);
    return {
      saved: back.people.map(p => p.me),
      snap: bt.party.map(p => p.me),
      who: [tod, big, her].map(p => whoOf(t, p.id).me),
      owner: Object.keys(migrate({ me: ans }).me),
      quiz: q_visible(t).filter(x => x.part === 'kid').length,
    };
  });
  const kd = { kd_diapers: 'yes', kd_feeding: 'no', kd_naps: 'yes', kd_carseat: 'unsure', kd_bogus: 'x' };
  eq(r.saved, [kd, kd, { me_vision: 'glasses' }], 'kids keep kd_ answers (shape only), her keeps me_ answers');
  eq(r.snap, r.saved, 'the trip snapshot keeps them too');
  eq(r.who[0], { kd_diapers: 'yes', kd_feeding: 'no', kd_naps: 'yes', kd_carseat: 'unsure' }, 'a toddler: all four');
  eq(r.who[1], { kd_carseat: 'unsure' }, 'a child: only the car seat question counts');
  eq(r.who[2], { me_vision: 'glasses' }, 'an adult never reads kid answers');
  eq(r.owner, ['me_vision'], 'the owner\'s About-you never keeps kid answers');
  eq(r.quiz, 0, 'never in a trip\'s quiz');
});
// ---- Amendment 7, kids' rows (chat K2): KID_RULES by age band, the kids' shared rows, kd_diapers and kd_feeding.
// Made-up names only. k_KIDTRIP runs in the page: a trip, saved kids joined to it, and each tab's list.
const k_BANDS = ['baby', 'toddler', 'child', 'teen'];
const k_PREFIX = { baby: 'k-bb-', toddler: 'k-td-', child: 'k-ch-', teen: 'k-tn-' };
const k_IDS = {
  baby: ['onesies', 'outfits', 'sleepers', 'socks', 'bibs', 'diapers', 'feeding', 'pacifier', 'blanket', 'change-kit',
    'jacket', 'hat', 'sun-hat', 'rain-cover', 'wash', 'diaper-cream', 'brush'],
  toddler: ['outfits', 'underwear', 'socks', 'pajamas', 'shoes', 'jacket', 'hat-gloves', 'sun-hat', 'rain', 'comfort',
    'cup', 'spare', 'toothbrush', 'wash', 'diaper-cream', 'hairbrush'],
  child: ['shirts', 'bottoms', 'spare', 'underwear', 'socks', 'pajamas', 'shoes', 'nice-outfit', 'jacket', 'hat-gloves',
    'sun-hat', 'rain', 'bottle', 'comfort', 'entertain', 'toothbrush', 'hairbrush', 'bath'],
  teen: ['shirts', 'bottoms', 'underwear', 'socks', 'pajamas', 'shoes', 'nice-outfit', 'jacket', 'hat-gloves', 'sun-hat',
    'rain', 'phone', 'portable-charger', 'headphones', 'toothbrush', 'deodorant', 'hairbrush', 'wash'],
};
const k_SHARED = ['k-sh-wipes', 'k-sh-firstaid', 'k-sh-ointment', 'k-sh-laundry', 'k-sh-diaper-bag'];
const k_KIDTRIP = `(answers, kids, extra) => {
  __reset(); __today('2027-02-20');
  const t = __trip(Object.assign({ start: '2027-03-02', end: '2027-03-06', tripType: 'leisure', weather: [],
    dressNights: [], bags: ['carryon', 'backpack'] }, answers), extra);
  const ids = kids.map((k, i) => { const p = personAdd(Object.assign({ name: 'Kid ' + (i + 1), kind: 'kid' }, k));
    partyJoin(t, p.id); return p.id; });
  const groups = tab => buildList(t, tab).groups.map(g => [g.key, g.items.map(i => [i.id, i.count])]);
  const rows = tab => { const l = buildList(t, tab); return listItems(l).concat(l.removed); };
  return { t, ids, groups, rows };
}`;

test('k: the pinned ids, nothing of the owner\'s, no meds kit; shared rows are in SHARED_IDS', async ({ page }) => {
  const r = await page.evaluate(() => ({ ids: KID_RULES.map(x => x.id), owner: KID_RULES.filter(x => OWNER_ONLY.includes(x.id)).length,
    meds: KID_RULES.filter(x => x.kit === 'meds').length, kits: uniq(KID_RULES.map(x => x.kit || null)),
    shared: SHARED_IDS.slice(), work: KID_RULES.filter(x => /workDays|workoutsThere|c\.work/.test(String(x.count))).map(x => x.id) }));
  const pinned = k_BANDS.reduce((all, b) => all.concat(k_IDS[b].map(id => k_PREFIX[b] + id)), []).concat(k_SHARED, ['k-ch-hair-ties', 'k-tn-hair-ties', 'k-tn-bras', 'k-tn-period-products', 'k-tn-shaving']);
  eq(r.ids, pinned, 'exactly the SPEC I6 ids and J9\'s five, in order');
  eq([r.owner, r.meds, r.kits], [0, 0, [null, 'toiletry']], 'no owner-only id, no meds kit');
  eq(r.shared, ['toothpaste', 'snacks'].concat(k_SHARED));
  eq(r.work, [], 'kids never get work or workouts');
});

test('k: each band\'s golden list, 4-night Leisure trip, mild weather; Shared once', async ({ page }) => {
  const r = await page.evaluate(([setup, bands]) => {
    const { ids, groups } = eval(setup)({}, bands.map(age => ({ age })));
    return { tabs: ids.map(groups), shared: groups('shared') };
  }, [k_KIDTRIP, k_BANDS]);
  eq(r.tabs[0], [
    ['toiletry', [['k-bb-wash', 1], ['k-bb-diaper-cream', 1], ['k-bb-brush', 1]]],
    ['carryon', [['k-bb-onesies', 6], ['k-bb-outfits', 8], ['k-bb-sleepers', 3], ['k-bb-socks', 4], ['k-bb-bibs', 5],
      ['k-bb-diapers', 36]]],
    ['backpack', [['k-bb-feeding', 1], ['k-bb-pacifier', 2], ['k-bb-blanket', 1], ['k-bb-change-kit', 1]]]], 'baby');
  eq(r.tabs[1], [
    ['toiletry', [['k-td-toothbrush', 1], ['k-td-wash', 1], ['k-td-diaper-cream', 1], ['k-td-hairbrush', 1]]],
    ['carryon', [['k-td-outfits', 7], ['k-td-underwear', 23], ['k-td-socks', 4], ['k-td-pajamas', 3], ['k-td-shoes', 1]]],
    ['backpack', [['k-td-comfort', 1], ['k-td-cup', 1], ['k-td-spare', 1]]]], 'toddler: unanswered is in diapers');
  eq(r.tabs[2], [
    ['toiletry', [['k-ch-toothbrush', 1], ['k-ch-hairbrush', 1], ['k-ch-bath', 1]]],
    ['carryon', [['k-ch-shirts', 4], ['k-ch-bottoms', 2], ['k-ch-underwear', 5], ['k-ch-socks', 4], ['k-ch-pajamas', 3],
      ['k-ch-shoes', 1]]],
    ['backpack', [['k-ch-spare', 1], ['k-ch-bottle', 1], ['k-ch-comfort', 1], ['k-ch-entertain', 1]]]], 'child');
  eq(r.tabs[3], [
    ['toiletry', [['k-tn-toothbrush', 1], ['k-tn-deodorant', 1], ['k-tn-hairbrush', 1], ['k-tn-wash', 1]]],
    ['carryon', [['k-tn-shirts', 4], ['k-tn-bottoms', 2], ['k-tn-underwear', 5], ['k-tn-socks', 4], ['k-tn-pajamas', 1],
      ['k-tn-shoes', 1]]],
    ['backpack', [['k-tn-phone', 1], ['k-tn-portable-charger', 1], ['k-tn-headphones', 1]]]], 'teen');
  eq(r.shared, [['toiletry', [['toothpaste', 1]]], ['meds', [['k-sh-firstaid', 1], ['k-sh-ointment', 1]]], ['carryon', [['k-sh-laundry', 1]]],
    ['backpack', [['snacks', 1], ['k-sh-wipes', 2], ['k-sh-diaper-bag', 1]]]],
    'the kids\' shared rows, once (first aid in Shared\'s First aid)');
});

test('k: bands keep to their rows; weather, nights and trip type rescale; counts stay 1 to 60', async ({ page }) => {
  const r = await page.evaluate(([setup, bands, prefix]) => {
    const bad = [], seen = {};
    const ends = { 1: '2027-03-03', 3: '2027-03-05', 4: '2027-03-06', 7: '2027-03-09', 14: '2027-03-16' };
    for (const n of [1, 3, 4, 7, 14]) for (const weather of [[], ['cold', 'rain'], ['hot']])
      for (const tripType of ['work', 'leisure', 'both']) {
        const { t, ids, rows } = eval(setup)({ end: ends[n], weather, tripType, workDays: 3, workoutsThere: 3,
          dressNights: ['business'], transport: 'fly' }, bands.map(age => ({ age })));
        ids.forEach((id, i) => {
          const tag = bands[i] + ' ' + n + ' ' + weather.join('+') + ' ' + tripType;
          rows(id).forEach(it => {
            if (!it.id.startsWith(prefix[bands[i]])) bad.push(tag + ' other row ' + it.id);
            if (it.count < 1 || it.count > 60) bad.push(tag + ' count ' + it.id + ' ' + it.count);
          });
          // no zero-count multi row shows, on screen either
          seen[tag] = Object.fromEntries(rows(id).map(it => [it.id.slice(5), it.count]));
          // another band's row counts 0 on this kid's c
          const c = tabCtx(t, id).c;
          KID_RULES.filter(x => !x.id.startsWith(prefix[bands[i]]) && !x.id.startsWith('k-sh-'))
            .forEach(x => { if (x.count(c) !== 0) bad.push(tag + ' counts ' + x.id); });
        });
      }
    const { ids } = eval(setup)({ end: ends[1] }, [{ age: 'baby' }]);
    setTab(ids[0]); go('trip', state.trips[0].id);
    const shown = [...document.querySelectorAll('[data-act="tick"]')].map(e => e.dataset.id);
    return { bad, seen, zero: shown.filter(id => !listItems(buildList(state.trips[0], ids[0])).some(i => i.id === id && i.count > 0)) };
  }, [k_KIDTRIP, k_BANDS, k_PREFIX]);
  eq(r.bad, []);
  eq(r.zero, [], 'every row on screen has a count');
  const s = (b, n, w, type) => r.seen[b + ' ' + n + ' ' + w + ' ' + (type || 'leisure')];
  // weather
  for (const b of k_BANDS) {
    const mild = s(b, 4, ''), cold = s(b, 4, 'cold+rain'), hot = s(b, 4, 'hot');
    const jacket = 'jacket', rain = b === 'baby' ? 'rain-cover' : 'rain', warm = b === 'baby' ? 'hat' : 'hat-gloves';
    eq([mild[jacket], mild[rain], mild[warm], mild['sun-hat']], [undefined, undefined, undefined, undefined], b + ' mild');
    eq([cold[jacket], cold[rain], cold[warm], cold['sun-hat']], [1, 1, 1, undefined], b + ' cold and rain');
    eq([hot[jacket], hot['sun-hat']], [undefined, 1], b + ' hot');
  }
  // nights: clothes per day; a one-night trip never packs more bottoms than tops
  eq([1, 3, 4, 7, 14].map(n => s('baby', n, '').diapers), [12, 28, 36, 60, 60], 'baby diapers: 8 a day plus 4, at most 60');
  eq([1, 3, 4, 7, 14].map(n => s('baby', n, '').outfits), [2, 6, 8, 11, 18], 'baby outfits: 2 a day, the days + 4 at most');
  eq([1, 3, 4, 7, 14].map(n => s('toddler', n, '').underwear), [8, 18, 23, 38, 60], 'toddler diapers: 5 a day plus 3');
  eq([1, 3, 4, 7, 14].map(n => s('toddler', n, '').outfits), [2, 6, 7, 10, 17]);
  eq([1, 3, 4, 7, 14].map(n => [s('child', n, '').shirts, s('child', n, '').bottoms]), [[1, 1], [3, 2], [4, 2], [7, 4], [14, 7]]);
  eq([1, 3, 4, 7, 14].map(n => s('teen', n, '').underwear), [2, 4, 5, 8, 15]);
  eq([1, 3, 7].map(n => s('child', n, '').pajamas), [1, 3, 3], 'pajamas: a set a night, up to 3');
  // trip type: never work rows; a dressy night is the family's on Leisure and Both, the owner's work dinner on Business
  eq(['work', 'leisure', 'both'].map(t => [s('child', 4, '', t)['nice-outfit'], s('teen', 4, '', t)['nice-outfit']]),
    [[undefined, undefined], [1, 1], [1, 1]]);
});

test('k: kd_diapers and kd_feeding change a toddler\'s rows, and nothing on a baby, child or teen', async ({ page }) => {
  const r = await page.evaluate(([setup, bands]) => {
    const out = {};
    for (const me of [{}, { kd_diapers: 'yes', kd_feeding: 'yes' }, { kd_diapers: 'no', kd_feeding: 'no' },
      { kd_diapers: 'no' }, { kd_feeding: 'yes' }]) {
      const { ids, rows } = eval(setup)({}, bands.map(age => ({ age, me })));
      out[JSON.stringify(me)] = ids.map(id => JSON.stringify(rows(id).map(i => [i.id, i.count])))
        .concat(JSON.stringify(rows('shared').map(i => [i.id, i.count])));
    }
    const { ids, rows } = eval(setup)({}, [{ age: 'toddler', me: { kd_diapers: 'no', kd_feeding: 'yes' } }]);
    const at = id => (rows(ids[0]).find(i => i.id === id) || {}).count;
    out.toddler = [at('k-td-underwear'), at('k-td-diaper-cream'), at('k-td-cup'),
      rows('shared').filter(i => ['k-sh-wipes', 'k-sh-diaper-bag'].includes(i.id)).map(i => i.id)];
    return out;
  }, [k_KIDTRIP, k_BANDS]);
  const none = r['{}'], keys = Object.keys(r).filter(k => k !== 'toddler');
  keys.forEach(k => [0, 2, 3].forEach(i => eq(r[k][i], none[i], k + ' leaves ' + k_BANDS[i] + ' alone')));
  eq(r['{"kd_diapers":"yes","kd_feeding":"yes"}'][1] === none[1], false, 'on bottles: more cups or bottles');
  eq(JSON.parse(r['{"kd_diapers":"yes","kd_feeding":"yes"}'][1]).filter(x => x[0] === 'k-td-underwear'),
    JSON.parse(none[1]).filter(x => x[0] === 'k-td-underwear'), 'in diapers is the unanswered default');
  assert(r['{"kd_diapers":"no"}'][1] !== none[1] && r['{"kd_feeding":"yes"}'][1] !== none[1], 'each answer moves a row');
  eq(r['{"kd_diapers":"no"}'][4] === none[4], true, 'a baby on the trip keeps the diaper bag on Shared');
  eq(r.toddler, [6, undefined, 3, ['k-sh-wipes']], 'out of diapers: training pants a day plus 2, no rash cream or diaper bag');
});

test('k: the five shared rows leave each kid\'s tab and show once on Shared; the largest count wins', async ({ page }) => {
  const r = await page.evaluate(([setup, shared]) => {
    const out = {};
    const one = (answers, kids) => {
      const { ids, rows } = eval(setup)(answers, kids);
      return { tabs: ids.map(id => rows(id).filter(i => shared.includes(i.id)).length),
        shared: rows('shared').filter(i => shared.includes(i.id)).map(i => i.id + ':' + i.count)
          .sort((x, y) => shared.indexOf(x.split(':')[0]) - shared.indexOf(y.split(':')[0])) };
    };
    out.babyChild = one({}, [{ age: 'baby' }, { age: 'child' }]);
    out.childBaby = one({}, [{ age: 'child' }, { age: 'baby' }]);
    out.short = one({ end: '2027-03-05' }, [{ age: 'toddler' }, { age: 'teen' }]);
    out.big = one({}, [{ age: 'child' }, { age: 'teen' }]);
    // a kid's own tick for a shared id waits; Shared packs once
    const { t, ids } = eval(setup)({}, [{ age: 'baby' }, { age: 'teen' }]);
    setTab('shared'); go('trip', t.id);
    document.querySelector('[data-act="tick"][data-id="k-sh-wipes"]').click();
    out.packed = [t.shared.packed, partyMember(t, ids[0]).packed];
    out.owner = listItems(buildList(t)).filter(i => shared.includes(i.id)).length;
    return out;
  }, [k_KIDTRIP, k_SHARED]);
  const all = ['k-sh-wipes:2', 'k-sh-firstaid:1', 'k-sh-ointment:1', 'k-sh-laundry:1', 'k-sh-diaper-bag:1'];
  eq(r.babyChild, { tabs: [0, 0], shared: all }, 'baby (2 packs of wipes) beats child (none)');
  eq(r.childBaby, r.babyChild, 'whatever the order');
  eq(r.short, { tabs: [0, 0], shared: ['k-sh-wipes:1', 'k-sh-firstaid:1', 'k-sh-ointment:1', 'k-sh-laundry:1',
    'k-sh-diaper-bag:1'] }, 'three nights: one pack');
  eq(r.big, { tabs: [0, 0], shared: ['k-sh-firstaid:1', 'k-sh-ointment:1', 'k-sh-laundry:1'] }, 'no wipes or diaper bag for big kids');
  eq(r.packed, [{ 'k-sh-wipes': 2 }, {}]);
  eq(r.owner, 0, 'never on the owner\'s tab');
});
// ---- Amendment 8 seam (coordinator): boy or girl, a child's or teen's question (chat K3 adds the rows)
test('kid gender: asked for a child or teen only, counted for them, never in a trip\'s quiz', async ({ page }) => {
  const r = await page.evaluate(() => ({
    form: Object.keys(AGE_BANDS).map(b => b + ':' + ps_kidQs(b).map(x => x.key).filter(k => k === 'kd_gender').length),
    counted: Object.keys(AGE_BANDS).map(b => b + ':' + (kidCounted({ kd_gender: 'girl' }, b).kd_gender || '-')),
    odd: kidCounted({ kd_gender: 'other' }, 'teen'),
    quiz: (() => { __reset(); const t = __trip({ start: '2027-02-06', end: '2027-02-10' }); return q_visible(t).some(x => x.key === 'kd_gender'); })(),
  }));
  eq(r.form, ['baby:0', 'toddler:0', 'child:1', 'teen:1'], 'the form asks a child or teen');
  eq(r.counted, ['baby:-', 'toddler:-', 'child:girl', 'teen:girl'], 'it counts only for those bands');
  eq(r.odd, {}, 'only its own options count');
  eq(r.quiz, false, 'never in a trip\'s quiz');
});
// ---- Amendment 7 seams (coordinator): Shared's "First aid" group (SPEC I3)
test('shared first aid: its own "First aid" group on Shared, never the owner\'s meds kit; Add says where it goes', async ({ page }) => {
  const r = await page.evaluate(() => {
    __reset(); __today('2027-01-20'); state.askReady = false;
    const kid = personAdd({ name: 'Test Kid', kind: 'kid', age: 'toddler' });
    const oneTap = {};
    const t = __trip({ start: '2027-02-06', end: '2027-02-10', tripType: 'leisure', transport: 'fly', workoutsThere: 0,
      weather: [], bags: ['checked', 'carryon'] }, { name: 'Family' });
    partyJoin(t, kid.id); go('trip', t.id);
    const groups = tab => buildList(t, tab).groups.map(g => g.key + '|' + g.title + '|' + g.items.map(i => i.id).join(','));
    const out = { before: groups('shared') };
    ACTIONS.fAddSave({ dataset: { id: 'kid-fever', arg: 'trip' } });
    out.after = groups('shared');
    out.ownerTitles = buildList(t).groups.map(g => g.title);
    out.where = [f_where(SUGGESTIONS.find(s => s.key === 'kid-fever')), f_where(SUGGESTIONS.find(s => s.key === 'antacid'))];
    ACTIONS.fAdd({ dataset: { id: 'night-light' } }); oneTap.shared = [f_ui.choosing, t.shared.overlay.extras.map(e => e.id).includes('r-night-light')];
    ACTIONS.fAdd({ dataset: { id: 'antacid' } }); oneTap.own = f_ui.choosing; f_ui.choosing = null;
    out.oneTap = oneTap; out.std = state.standing.add.map(o => o.id);
    partyRemove(t, kid.id);
    out.alone = f_where(SUGGESTIONS.find(s => s.key === 'kid-fever'));
    return out;
  });
  const fa = g => g.find(x => x.startsWith('meds|'));
  eq(fa(r.before), 'meds|First aid|k-sh-firstaid,k-sh-ointment', 'the kids\' first-aid rows sit in Shared\'s First aid');
  eq(fa(r.after), 'meds|First aid|k-sh-firstaid,k-sh-ointment,r-kid-fever', 'a shared first-aid Add joins them');
  assert(!r.ownerTitles.includes('First aid'), 'the owner\'s tab has no First aid group: ' + r.ownerTitles);
  eq(r.where, ['Shared · First aid', 'Medicine & supplements'], 'the suggestion says where Add puts it');
  eq(r.alone, 'Medicine & supplements', 'with no party, as before');
  eq(r.oneTap, { shared: [null, true], own: 'antacid' }, 'a shared entry adds in one tap; the owner\'s own still asks this trip or every trip');
  eq(r.std, [], 'no standing copy from a shared Add');
});
test('people follow the trip\'s dress nights, also after Edit answers changes them', async ({ page }) => {
  const r = await page.evaluate(() => {
    __reset(); __today('2027-01-20'); state.askReady = false;
    const her = personAdd({ name: 'Test Adult', kind: 'her' }), kid = personAdd({ name: 'Test Kid', kind: 'kid', age: 'child' });
    const t = __trip({ start: '2027-02-06', end: '2027-02-10', tripType: 'leisure', transport: 'fly', workoutsThere: 0,
      weather: [], bags: ['checked', 'carryon'], dressNights: [] }, { name: 'Family' });
    partyJoin(t, her.id); partyJoin(t, kid.id);
    const ids = tab => listItems(buildList(t, tab)).map(i => i.id).sort().join(',');
    const before = { her: ids(her.id), kid: ids(kid.id) };
    t.answers.dressNights = ['bizcasual'];   // what Edit answers saves
    const after = { her: ids(her.id), kid: ids(kid.id), dn: tabAnswers(t, kid.id).dressNights };
    t.answers.dressNights = [];
    return { before, after, back: { her: ids(her.id), kid: ids(kid.id) } };
  });
  assert(!r.before.kid.includes('k-ch-nice-outfit') && r.after.kid.includes('k-ch-nice-outfit'), 'the child gets a nicer outfit');
  assert(r.before.her !== r.after.her, 'her tab follows the dress night');
  eq(r.after.dn, ['bizcasual']);
  eq(r.back, r.before, 'and both go back when it goes');
});
test('family suggestions: another adult\'s own rows never hide the owner\'s; kids\' and Shared rows do', async ({ page }) => {
  const r = await page.evaluate(() => {
    __reset(); __today('2027-01-20'); state.askReady = false;
    const mk = kinds => {
      const t = __trip({ start: '2027-02-06', end: '2027-02-11', tripType: 'leisure', transport: 'fly', workoutsThere: 0,
        weather: ['hot'], bags: ['checked', 'carryon', 'backpack'] }, { name: 'Family', quiz: { sea: 'beach' } });
      kinds.forEach((k, i) => partyJoin(t, personAdd(Object.assign({ name: 'Test ' + i }, k)).id));
      return t;
    };
    const keys = t => f_list(t, buildList(t)).map(s => s.key);
    const solo = mk([]), withHer = mk([{ kind: 'her' }]), withBaby = mk([{ kind: 'kid', age: 'baby' }]);
    const herRows = listItems(buildList(withHer, withHer.party[0].id)).map(i => i.id);
    // a shared entry still looks at every tab: give her tab a row a shared entry hides behind
    const sh = SUGGESTIONS.find(s => s.shared && s.when(f_ctx(withHer, buildList(withHer))) && keys(withHer).includes(s.key));
    const keep = sh.hideIf; sh.hideIf = [herRows[0]];
    const sharedHidden = !keys(withHer).includes(sh.key); sh.hideIf = keep;
    // what drops for the owner when she joins: only shared entries or ones that read who (now derived from the party)
    const dropped = keys(solo).filter(k => !keys(withHer).includes(k)).filter(k => {
      const s = SUGGESTIONS.find(x => x.key === k); return !(s.shared || (s.quiz || []).includes('who')); });
    return { solo: keys(solo), her: keys(withHer), baby: keys(withBaby), herHas: ['sleepwear'].filter(id => herRows.includes(id)),
      sharedHidden, dropped };
  });
  eq(r.herHas, ['sleepwear'], 'her tab has her own sleepwear');
  assert(r.solo.includes('sleepwear') && r.her.includes('sleepwear'), 'the owner is still offered his sleepwear');
  eq(r.dropped, [], 'nothing personal drops for the owner');
  assert(r.sharedHidden, 'a shared entry hides behind a row on another adult\'s tab');
  assert(r.solo.includes('band-aids') && !r.baby.includes('band-aids'), 'the kids\' first-aid pouch on Shared hides band-aids');
});
// ---- Amendment 8 (chat K3): kd_gender on a child's or teen's list. Made-up names only.
const k3_ROWS = { girl: { child: ['k-ch-hair-ties'], teen: ['k-tn-hair-ties', 'k-tn-bras', 'k-tn-period-products'] },
  boy: { child: [], teen: ['k-tn-shaving'] } };
const k3_ALL = ['k-ch-hair-ties', 'k-tn-hair-ties', 'k-tn-bras', 'k-tn-period-products', 'k-tn-shaving'];
test('k3: each answer\'s rows for a child and a teen; unanswered equals today\'s', async ({ page }) => {
  const r = await page.evaluate(([setup, all]) => {
    const run = (age, me, nights) => {
      const { ids, groups, rows } = eval(setup)(nights ? { start: '2027-03-02', end: '2027-03-0' + (2 + nights) } : {}, [{ age, me }]);
      return { rows: rows(ids[0]).map(i => [i.id, i.count, i.kit || null]), groups: groups(ids[0]) };
    };
    const out = {};
    for (const age of ['child', 'teen']) for (const g of ['none', 'boy', 'girl']) {
      const x = run(age, g === 'none' ? {} : { kd_gender: g });
      out[age + g] = x.rows.filter(i => all.includes(i[0]));
      out[age + g + 'rest'] = JSON.stringify(x.rows.filter(i => !all.includes(i[0])));
    }
    return out;
  }, [k_KIDTRIP, k3_ALL]);
  for (const age of ['child', 'teen']) {
    eq(r[age + 'none'], [], age + ' unanswered: none of the K3 rows');
    eq(r[age + 'boyrest'], r[age + 'nonerest'], age + ' boy: the rest of the list is today\'s');
    eq(r[age + 'girlrest'], r[age + 'nonerest'], age + ' girl: the rest of the list is today\'s');
    eq(r[age + 'boy'].map(i => i[0]), k3_ROWS.boy[age], age + ' boy rows');
    eq(r[age + 'girl'].map(i => i[0]).sort(), k3_ROWS.girl[age].slice().sort(), age + ' girl rows');
  }
  eq(r.teengirl.find(i => i[0] === 'k-tn-period-products')[2], 'toiletry', 'period products are in the toiletry kit');
  eq(r.teenboy[0][2], 'toiletry', 'shaving is in the toiletry kit');
});
test('k3: a boy never gets bras or period products, a girl never gets shaving; nothing on a baby, toddler or adult', async ({ page }) => {
  const r = await page.evaluate(([setup, all]) => {
    const ids = (age, me) => { const { ids: p, rows } = eval(setup)({}, [{ age, me }]); return rows(p[0]).map(i => i.id).filter(i => all.includes(i)); };
    const adult = (() => { const { t, rows } = eval(setup)({}, []); return rows().map(i => i.id).filter(i => all.includes(i)); })();
    return { boy: ids('teen', { kd_gender: 'boy' }), girl: ids('teen', { kd_gender: 'girl' }),
      baby: ids('baby', { kd_gender: 'girl' }), toddler: ids('toddler', { kd_gender: 'boy' }), adult };
  }, [k_KIDTRIP, k3_ALL]);
  assert(!r.boy.includes('k-tn-bras') && !r.boy.includes('k-tn-period-products'), 'boy: no bras or period products');
  assert(!r.girl.includes('k-tn-shaving'), 'girl: no shaving');
  eq([r.baby, r.toddler, r.adult], [[], [], []], 'nothing on a baby, toddler or adult');
});
test('k3: counts across 1, 4 and 14 nights stay 1 to 60; bras at most 3', async ({ page }) => {
  const r = await page.evaluate(([setup, all]) => {
    const out = [];
    for (const n of [1, 4, 14]) for (const [age, g] of [['child', 'girl'], ['teen', 'girl'], ['teen', 'boy']]) {
      const end = new Date(2027, 2, 2 + n); const e = end.getFullYear() + '-' + String(end.getMonth() + 1).padStart(2, '0') + '-' + String(end.getDate()).padStart(2, '0');
      const { ids, rows } = eval(setup)({ end: e }, [{ age, me: { kd_gender: g } }]);
      rows(ids[0]).filter(i => all.includes(i.id)).forEach(i => out.push([n, i.id, i.count]));
    }
    return out;
  }, [k_KIDTRIP, k3_ALL]);
  assert(r.length > 0 && r.every(x => x[2] >= 1 && x[2] <= 60), 'every count is 1 to 60');
  assert(r.filter(x => x[1] === 'k-tn-bras').every(x => x[2] <= 3), 'bras at most 3');
  eq(r.filter(x => x[1] === 'k-tn-bras').map(x => x[2]), [1, 2, 3], 'bras 1, 2, 3 by nights');
});
//
//
//
// ==== B tests ====
const b_PLACE = { name: 'Denver', region: 'Colorado', country: 'US', lat: 39.74, lon: -104.99 };
const b_FORECAST = { fetchedAt: 1, days: [{ date: '2027-02-01', hi: 40, lo: 20, pop: 10 }], suggests: ['cold'], declined: [] };

test('copy keeps answers, overlay and place; drops dates, ticks, notes and forecast', async ({ page }) => {
  const r = await page.evaluate(([cal, place, fc]) => {
    __today('2027-03-01');
    const src = __trip(Object.assign({}, cal, { bags: ['checked', 'backpack'], weather: ['cold'] }), {
      name: 'Denver', place, forecast: fc,
      overlay: { counts: { socks: 9 }, removed: ['hat'], bags: { mouse: 'checked' },
        extras: [{ id: 'x-1', name: 'Razor', bag: 'checked', count: 1 }] },
      packed: { socks: 9 }, notes: { forgot: [{ id: 'f1', text: 'Cable', bag: 'backpack', handled: false }],
        unneeded: [], doneAt: 5 } });
    copyTrip(src.id);
    const d = state.draft, onScreen = state.view.name;
    const out = { onScreen, name: d.name, start: d.start, end: d.end, answers: d.answers, overlay: d.overlay,
      place: d.place, forecast: d.forecast, from: d.copiedFrom === src.id };
    commitDraft();
    const t = state.trips[0];
    out.trip = { packed: t.packed, repacked: t.repacked, notes: t.notes, forecast: t.forecast, copiedFrom: t.copiedFrom === src.id };
    return out;
  }, [CALIBRATION, b_PLACE, b_FORECAST]);
  eq(r.onScreen, 'newTrip');
  eq(r.name, 'Denver');
  assert(r.start !== '2027-01-30' && r.end !== '2027-02-02', 'source dates are not carried: ' + r.start);
  eq(r.start, '2027-03-01', 'A prefills from today');
  eq(r.end, '2027-03-04');
  eq(r.answers.bags, ['checked', 'backpack']);
  eq(r.answers.weather, ['cold']);
  eq(r.answers.workoutsThere, 3);
  eq(r.overlay.counts, { socks: 9 });
  eq(r.overlay.removed, ['hat']);
  eq(r.overlay.bags, { mouse: 'checked' });
  eq(r.overlay.extras.map(x => x.name), ['Razor']);
  eq(r.place, b_PLACE);
  eq(r.forecast, null);
  eq(r.from, true);
  eq(r.trip, { packed: {}, repacked: {}, notes: { forgot: [], unneeded: [], doneAt: null }, forecast: null,
    copiedFrom: true });
});

test('copy from the ⋯ menu opens the new-trip screen', async ({ page }) => {
  await page.evaluate(cal => { __today('2027-03-01'); __trip(cal); go('home'); }, CALIBRATION);
  await page.locator('[data-act="tripMenu"]').click();
  await page.locator('.tc-menu [data-act="copyTrip"]').click();
  eq(await page.evaluate(() => [state.view.name, state.draft.copiedFrom !== null]), ['newTrip', true]);
});

test('delete asks first', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal); go('home'); }, CALIBRATION);
  await page.locator('[data-act="tripMenu"]').click();
  await page.locator('[data-act="deleteAsk"]').click();
  await page.locator('[data-act="deleteCancel"]').click();
  eq(await page.evaluate(() => state.trips.length), 1);
  await page.locator('[data-act="tripMenu"]').click();
  await page.locator('[data-act="deleteAsk"]').click();
  await page.locator('[data-act="deleteGo"]').click();
  eq(await page.evaluate(() => state.trips.length), 0);
});

test('trips list: upcoming and past sort correctly across a month boundary', async ({ page }) => {
  await page.evaluate(() => {
    __today('2027-02-01');
    const mk = (name, start, end) => __trip({ start, end, workDays: 1, workoutsThere: 0 }, { name });
    mk('Past-Jan', '2027-01-25', '2027-01-28');
    mk('Past-Dec', '2026-12-29', '2027-01-02');
    mk('Now', '2027-01-30', '2027-02-02');
    mk('Next-Mar', '2027-03-02', '2027-03-05');
    mk('Next-Feb', '2027-02-27', '2027-03-01');
    go('home');
  });
  const names = sel => page.locator(sel + ' .tc-title').allTextContents();
  const sections = await page.evaluate(() => {
    const out = {}; let cur = null;
    document.querySelectorAll('.sec-h, .trip-card').forEach(el => {
      if (el.classList.contains('sec-h')) { cur = el.textContent; out[cur] = []; }
      else out[cur].push(el.querySelector('.tc-title').textContent);
    });
    return out;
  });
  eq(sections, { 'Coming up and now': ['Nownow', 'Next-Feb', 'Next-Mar'], Past: ['Past-Jan', 'Past-Dec'] });
});

test('trip that ends today is still coming up; ends yesterday is past', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2027-03-01');
    const a = __trip({ start: '2027-02-26', end: '2027-03-01' }), b = __trip({ start: '2027-02-25', end: '2027-02-28' });
    return [b_isPast(a), b_isPast(b)];
  });
  eq(r, [false, true]);
});

test('repack skips consumables and has its own ticks', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal, { packed: { socks: 6 } });
    const all = buildList(t).groups.flatMap(g => g.items), rg = b_repackGroups(t).flatMap(g => g.items);
    const before = b_repackProgress(t);
    go('repack', t.id);
    return { hasSnacks: all.some(i => i.id === 'snacks'), repackSnacks: rg.some(i => i.id === 'snacks'),
      diff: all.length - rg.length, before };
  }, CALIBRATION);
  eq([r.hasSnacks, r.repackSnacks, r.diff], [true, false, 1]);
  eq(r.before.done, 0, 'packing ticks do not count as repacked');
  await page.locator('[data-act="repackTick"][data-id="socks"]').click();
  await page.locator('[data-act="repackTick"][data-id="toiletries"]').click();
  const s = await page.evaluate(() => { const t = state.trips[0]; return [t.packed, t.repacked, b_repackProgress(t)]; });
  eq(s[0], { socks: 6 }, 'packing ticks untouched');
  eq(s[1], { socks: 6, toiletries: 1 });
  eq(s[2].done, 2);
  await page.locator('[data-act="repackTick"][data-id="socks"]').click();
  eq(await page.evaluate(() => [state.trips[0].packed, state.trips[0].repacked]), [{ socks: 6 }, { toiletries: 1 }]);
  assert((await textOf(page, '.bar-label')).includes('repacked'));
});

test('repack: last things go in their own group; groups follow the trip bags', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const g = a => b_repackGroups(__trip(Object.assign({}, cal, a))).map(x => [x.key, x.title]);
    return [g({}), g({ bags: ['checked', 'carryon', 'backpack'] }), g({ bags: ['backpack'] }),
      g({ bags: ['checked', 'backpack'] })];
  }, CALIBRATION);
  const L = 'Last things before you leave the room';
  const T = ['toiletry', 'Toiletry bag'];
  eq(r[0], [T, ['carryon', 'Carry-on'], ['backpack', 'Backpack'], ['last', L]]);
  eq(r[1], [T, ['checked', 'Checked suitcase'], ['carryon', 'Carry-on'], ['backpack', 'Backpack'], ['last', L]]);
  eq(r[2], [T, ['backpack', 'Backpack'], ['last', L]]);
  eq(r[3], [T, ['checked', 'Checked suitcase'], ['backpack', 'Backpack'], ['last', L]]);
  const empty = await page.evaluate(cal => b_repackGroups(__trip(Object.assign({}, cal,
    { bags: ['checked', 'carryon', 'backpack'] }), { overlay: { removed: ['computer', 'mouse', 'charger', 'headset',
    'deodorant', 'toothpaste', 'toothbrush', 'hair-pomade', 'contacts', 'glasses'] } })).map(x => x.key), CALIBRATION);
  eq(empty, ['checked', 'backpack', 'last'], 'empty groups are left out');
  const items = await page.evaluate(cal => b_repackGroups(__trip(Object.assign({}, cal, { bags: ['backpack'] })))
    .map(g => [g.key, g.items.map(i => i.id)]), CALIBRATION);
  assert(items[1][1].includes('socks') && !items[0][1].includes('toiletries'), 'clothes ride in the backpack');
  eq(items[2][1], ['toiletries', 'ipad', 'charging-station', 'airpods']);
});

test('checklist has a Repack button that opens the repack screen', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-act="openRepack"]').click();
  eq(await page.evaluate(() => state.view.name), 'repack');
  await page.locator('.back').click();
  eq(await page.evaluate(() => state.view.name), 'trip');
});
// ---- Amendment 7, people screens (chat P2). Made-up names only; ids every table keeps (socks, toothpaste, snacks).
const ps_ADD = async (page, name, kind, age) => {
  await page.click('[data-act="personOpen"]:not([data-id])');
  await page.fill('#ps-name', name);
  await page.click('[data-act="personKind"][data-arg="' + kind + '"]');
  if (age) await page.click('[data-act="personAge"][data-arg="' + age + '"]');
};
// two saved people (an adult and a toddler) and a Both trip with them on it, made through the screens' helpers
const ps_FAMILY = `cal => {
  const a = personAdd({ name: 'Test Adult', kind: 'him' }), k = personAdd({ name: 'Test Kid', kind: 'kid', age: 'toddler' });
  const t = __trip(Object.assign({}, cal, { tripType: 'both' }));
  applyDraftParty(t, [a.id, k.id], null);
  update();
  return { trip: t.id, adult: a.id, kid: k.id };
}`;

test('ps: Settings adds, edits and removes people (a kid\'s band and questions)', async ({ page }) => {
  await page.click('[data-act="openSettings"]');
  await ps_ADD(page, 'Test Kid', 'kid', 'toddler');
  eq((await page.locator('.ps-form .label').allTextContents()).filter(t => t.includes('Optional')).length, 4,
    'a toddler sees all four kid questions, each optional');
  await page.click('[data-act="personKd"][data-id="kd_naps"][data-arg="yes"]');
  await page.click('[data-act="personKd"][data-id="kd_diapers"][data-arg="no"]');
  await page.click('[data-act="personKd"][data-id="kd_diapers"][data-arg="no"]');   // tapped again: cleared
  await page.click('[data-act="personSave"]');
  let r = await page.evaluate(() => ({ view: state.view.name, people: state.people.map(p => ({ name: p.name, kind: p.kind,
    age: p.age, me: p.me })), text: document.querySelector('.ps-people').textContent }));
  eq(r.view, 'settings');
  eq(r.people, [{ name: 'Test Kid', kind: 'kid', age: 'toddler', me: { kd_naps: 'yes' } }]);
  assert(r.text.includes('Test Kid') && r.text.includes('Toddler (1–3)'), 'listed with the band');
  // edit: a child band keeps only that band's questions (the car seat)
  await page.click('[data-act="personOpen"][data-id]');
  await page.click('[data-act="personAge"][data-arg="child"]');
  eq(await page.locator('[data-act="personKd"][data-id="kd_naps"]').count(), 0, 'no naps question for a child');
  await page.click('[data-act="personKd"][data-id="kd_carseat"][data-arg="unsure"]');
  await page.fill('#ps-name', 'Kid Two');
  await page.click('[data-act="personSave"]');
  eq(await page.evaluate(() => state.people.map(p => [p.name, p.age, p.me])), [['Kid Two', 'child', { kd_carseat: 'unsure' }]]);
  // an empty name doesn't save
  await page.click('[data-act="personOpen"]:not([data-id])');
  await page.click('[data-act="personSave"]');
  eq(await page.evaluate(() => [state.view.name, state.people.length]), ['person', 1]);
  assert((await textOf(page, '.ps-form')).includes('Add a first name.'));
  await page.click('[data-act="personCancel"]');
  eq(await page.evaluate(() => state.view.name), 'settings');
});

test('ps: a Women\'s person answers About them, without nursing, on their own record', async ({ page }) => {
  await page.click('[data-act="openSettings"]');
  await ps_ADD(page, 'Test Adult', 'her');
  await page.click('[data-act="personSave"]');
  const r = await page.evaluate(() => ({ view: state.view.name, n: ay_qs(ay_person()).map(x => x.key),
    title: document.querySelector('.top h1').textContent }));
  eq([r.view, r.title], ['aboutYou', 'About Test Adult']);
  assert(!r.n.includes('me_nursing') && r.n.length === 9, 'nine questions, no nursing');
  await page.click('[data-act="ayPick"][data-arg="glasses"]');
  eq(await page.evaluate(() => [state.people[0].me, state.me, state.profile]), [{ me_vision: 'glasses' }, {}, null],
    'the answer is the person\'s; the owner\'s About you and profile are untouched');
  await page.click('[data-act="ayDone"]');
  eq(await page.evaluate(() => state.view.name), 'settings');
  await page.click('[data-act="personOpen"][data-id]');
  assert((await textOf(page, '.ps-about')).includes('1 of 9 answered'), 'the form counts About them');
  await page.click('[data-act="personAbout"]');
  await page.click('[data-act="ayDone"]');
  eq(await page.evaluate(() => state.view.name), 'person', 'back to the form it was opened from');
});

test('ps: Remove asks first and leaves trips as they were', async ({ page }) => {
  const f = await page.evaluate(([cal, fam]) => { __today('2027-01-01'); return eval(fam)(cal); }, [CALIBRATION, ps_FAMILY]);
  await page.evaluate(() => go('settings'));
  await page.click('[data-act="personOpen"][data-id="' + f.kid + '"]');
  await page.click('[data-act="personAsk"]');
  const ask = await textOf(page, '.ps-confirm');
  assert(ask.includes('Remove Test Kid') && ask.includes('keep their lists'), ask);
  eq(await page.evaluate(() => state.people.length), 2, 'nothing removed yet');
  await page.click('[data-act="personKeep"]');
  await page.click('[data-act="personAsk"]');
  await page.click('[data-act="personDelete"]');
  eq(await page.evaluate(id => [state.view.name, state.people.length, partyOf(state.trips[0]).map(p => p.name),
    state.people.some(p => p.id === id)], f.kid), ['settings', 1, ['Test Adult', 'Test Kid'], false]);
});

test('ps: Who\'s coming picks people into a new trip; Edit answers adds and drops them', async ({ page }) => {
  const ids = await page.evaluate(() => [personAdd({ name: 'Test Adult', kind: 'him' }).id,
    personAdd({ name: 'Test Kid', kind: 'kid', age: 'baby' }).id]);
  await page.evaluate(() => render());
  await page.click('[data-act="newTrip"]');
  eq(await page.locator('[data-act="draftParty"]').allTextContents(), ['Test Adult', 'Test Kid']);
  assert((await textOf(page, '.ps-party')).includes('Just you'));
  await page.click('[data-act="draftParty"][data-id="' + ids[1] + '"]');
  await page.click('[data-act="makeList"]');
  eq(await page.evaluate(() => partyOf(state.trips[0]).map(p => [p.name, p.age])), [['Test Kid', 'baby']]);
  await page.click('[data-act="editAnswers"]');
  eq(await page.locator('[data-act="draftParty"][aria-pressed="true"]').allTextContents(), ['Test Kid']);
  await page.click('[data-act="draftParty"][data-id="' + ids[0] + '"]');
  await page.click('[data-act="draftParty"][data-id="' + ids[1] + '"]');
  await page.click('[data-act="makeList"]');
  eq(await page.evaluate(() => [state.trips.length, partyOf(state.trips[0]).map(p => p.name)]), [1, ['Test Adult']]);
  // Add someone from the draft comes back with them picked
  await page.click('[data-act="editAnswers"]');
  await page.click('[data-act="personNewDraft"]');
  await page.fill('#ps-name', 'Test Teen');
  await page.click('[data-act="personKind"][data-arg="kid"]');
  await page.click('[data-act="personAge"][data-arg="teen"]');
  await page.click('[data-act="personSave"]');
  eq(await page.evaluate(() => state.view.name), 'newTrip');
  eq(await page.locator('[data-act="draftParty"][aria-pressed="true"]').allTextContents(), ['Test Adult', 'Test Teen']);
  // a Women's person added from the draft answers About them, then returns to the draft
  await page.click('[data-act="personNewDraft"]');
  await page.fill('#ps-name', 'Test Her');
  await page.click('[data-act="personKind"][data-arg="her"]');
  await page.click('[data-act="personSave"]');
  eq(await page.evaluate(() => state.view.name), 'aboutYou');
  await page.click('[data-act="ayDone"]');
  eq(await page.evaluate(() => [state.view.name, state.draft.party.length]), ['newTrip', 3]);
});

test('ps: "From your last trips" builds the draft with its party', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal);
    t.notes.unneeded.push({ itemId: 'toothpaste', handled: false });
    const k = personAdd({ name: 'Test Kid', kind: 'kid', age: 'child' });
    state.draft = makeDraft({});
    const alone = suggestionsC(state.draft).skip.map(s => s.id);
    state.draft.party = [k.id];
    return { alone, family: suggestionsC(state.draft).skip.map(s => s.id), people: state.people.length,
      trips: state.trips.map(x => partyOf(x).length) };
  }, CALIBRATION);
  eq(r.alone, ['toothpaste'], 'alone, toothpaste is on your list');
  eq(r.family, [], 'with a party it is on Shared, so not offered');
  eq(r.trips, [0], 'building the draft touches no trip');
});

test('ps: the tab bar shows only with a party, switches tabs, and ticks stay on their tab', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  eq(await page.locator('.ps-tabs').count(), 0, 'no tab bar without a party');
  const f = await page.evaluate(([cal, fam]) => eval(fam)(cal), [CALIBRATION, ps_FAMILY]);
  eq(await page.locator('.ps-tabs [role="tab"]').allTextContents(), ['You', 'Test Adult', 'Test Kid', 'Shared']);
  eq(await page.locator('.ps-tabs [aria-selected="true"]').textContent(), 'You');
  await page.click('[data-act="psTab"][data-arg="' + f.adult + '"]');
  eq(await page.evaluate(() => state.view.tab), f.adult);
  await page.click('[data-act="tick"][data-id="socks"]');
  const r = await page.evaluate(id => { const t = state.trips[0]; return [t.packed.socks, partyMember(t, id).packed.socks > 0]; }, f.adult);
  eq(r, [undefined, true], 'the adult\'s socks, not yours');
  await page.click('[data-act="psTab"][data-arg="shared"]');
  assert((await textOf(page, '.trip-head .sum')).includes('Shared'), 'the Shared tab');
  await page.click('[data-act="tick"][data-id="snacks"]');
  await page.click('[data-act="psTab"][data-arg="me"]');
  eq(await page.locator('[data-act="tick"][data-id="socks"]').getAttribute('aria-pressed'), 'false');
  eq(await page.locator('[data-act="tick"][data-id="snacks"]').count(), 0, 'snacks live on Shared');
  eq(await page.evaluate(() => state.view.tab), undefined, 'You is no tab');
  // the trip card sums every tab
  const p = await page.evaluate(() => { const t = state.trips[0];
    return [tripProgress(t), tripTabs(t).map(x => tripProgress(t, null, x))]; });
  eq(p[0].done, 2);
  eq(p[0].total, p[1].reduce((s, x) => s + x.total, 0));
  await page.click('[data-act="goHome"]');
  assert((await page.locator('.trip-card').first().textContent()).includes('2 of ' + p[0].total + ' packed'));
});

test('ps: the adult card writes that person\'s answers; a kid gets no card', async ({ page }) => {
  const f = await page.evaluate(([cal, fam]) => eval(fam)(cal), [CALIBRATION, ps_FAMILY]);
  eq(await page.locator('.ps-card').count(), 0, 'no card on You');
  await page.click('[data-act="psTab"][data-arg="' + f.kid + '"]');
  eq(await page.locator('.ps-card').count(), 0, 'no card for a kid');
  await page.click('[data-act="psTab"][data-arg="' + f.adult + '"]');
  for (let i = 0; i < 2; i++) await page.click('[data-act="psStep"][data-id="workDays"][data-arg="1"]');
  await page.click('[data-act="psStep"][data-id="workoutsThere"][data-arg="1"]');
  await page.click('[data-act="psLeave"][data-arg="yes"]');
  const r = await page.evaluate(id => { const t = state.trips[0];
    return { m: partyMember(t, id).answers, owner: [t.answers.workDays, t.answers.workoutsThere],
      ids: listItems(buildList(t, id)).map(i => i.id), title: buildList(t, id).groups[0].title }; }, f.adult);
  eq([r.m.workDays, r.m.workoutsThere, r.m.leaveDayWorkout], [2, 1, true]);
  eq(r.owner, [3, 3], 'your answers stay');
  assert(r.ids.includes('men-work-shirts') && r.ids.includes('gym-shirts'), 'their list follows');
  eq(r.title, 'Pack after the gym');
  // Leisure: no work-days row
  await page.evaluate(() => { state.trips[0].answers.tripType = 'leisure'; render(); });
  eq(await page.locator('[data-act="psStep"][data-id="workDays"]').count(), 0);
});

test('ps: removing someone from a trip asks first', async ({ page }) => {
  const f = await page.evaluate(([cal, fam]) => eval(fam)(cal), [CALIBRATION, ps_FAMILY]);
  await page.click('[data-act="psTab"][data-arg="' + f.kid + '"]');
  await page.click('[data-act="psRemoveAsk"]');
  assert((await textOf(page, '.ps-confirm')).includes('Remove Test Kid from this trip?'));
  await page.click('[data-act="psRemoveKeep"]');
  eq(await page.evaluate(() => partyOf(state.trips[0]).length), 2);
  await page.click('[data-act="psRemoveAsk"]');
  await page.click('[data-act="psRemoveGo"]');
  eq(await page.evaluate(() => [partyOf(state.trips[0]).map(p => p.name), curTab(state.trips[0]), state.people.length]),
    [['Test Adult'], 'me', 2], 'gone from this trip only; still saved');
  eq(await page.locator('.ps-tabs [role="tab"]').allTextContents(), ['You', 'Test Adult', 'Shared']);
});
//
//
//
// ==== C tests ====
const c_NOTES = { unneeded: [{ itemId: 'hat' }, { itemId: 'umbrella' }, { itemId: 'snacks' }],
  forgot: [{ text: 'Razor', bag: 'carryon' }, { text: 'Tie', bag: 'checked' }] };
// a past trip with notes, then the new-trip screen
async function c_past(page, notes) {
  await page.evaluate(([cal, n]) => { __today('2027-03-01'); __trip(cal, { notes: n }); openNewTrip({}); },
    [CALIBRATION, notes || c_NOTES]);
}
const c_sug = (page, key) => page.locator('[data-sug="' + key + '"]');
const c_state = (page, fn) => page.evaluate(fn);

test('notes: the card shows from the return date and the screen saves notes', async ({ page }) => {
  await page.evaluate(cal => { __today('2027-02-01'); __trip(cal); }, CALIBRATION);
  eq(await page.locator('.notes-card').count(), 0, 'not before the return date');
  await page.evaluate(() => __today('2027-02-02'));
  assert((await textOf(page, '.notes-card')).includes('How did packing go?'));
  await page.locator('[data-act="openNotes"]').click();
  await page.locator('[data-act="noteUnneeded"][data-id="hat"]').click();
  await page.locator('#note-text').fill('Razor');
  await page.locator('[data-act="noteBag"][data-arg="backpack"]').click();
  await page.locator('[data-act="noteAddForgot"]').click();
  await page.locator('#note-text').fill('Tie');
  await page.locator('#note-text').press('Enter');
  await page.locator('#note-text').fill('Belt bag');   // typed but not added: Done keeps it
  await page.locator('[data-act="noteDone"]').click();
  const n = await page.evaluate(() => state.trips[0].notes);
  eq(n.unneeded, [{ itemId: 'hat', handled: false }]);
  eq(n.forgot.map(f => [f.text, f.bag, f.handled]), [['Razor', 'backpack', false], ['Tie', 'backpack', false], ['Belt bag', 'backpack', false]]);
  assert(n.doneAt > 0, 'doneAt set');
  assert((await textOf(page, '.notes-card')).includes('notes saved'), 'card now says saved');
  await page.locator('[data-act="openNotes"]').click();
  await page.locator('[data-act="noteUnneeded"][data-id="hat"]').click();   // toggles off
  eq(await page.evaluate(() => state.trips[0].notes.unneeded), []);
});

test('notes: didn\'t need leads to a skip suggestion; Skip removes it from this trip only', async ({ page }) => {
  await c_past(page);
  assert((await textOf(page, '[data-sug="skip:hat"]')).includes('Skip Hat this time?'));
  eq(await c_sug(page, 'skip:umbrella').count(), 0, 'not on this draft\'s list, so not asked yet');
  await c_sug(page, 'skip:hat').locator('[data-act="sugSkip"]').click();
  eq(await page.evaluate(() => [state.draft.overlay.removed, state.standing.remove]), [['hat'], []]);
  await page.locator('[data-act="makeList"]').click();
  eq(await page.evaluate(() => state.trips[0].overlay.removed), ['hat']);
  await page.locator('.removed-toggle').click();
  assert((await textOf(page, '[data-removed="hat"]')).includes('removed from this trip'), 'in the Removed section');
  eq(await page.evaluate(() => state.trips[1].overlay.removed), [], 'the past trip is untouched');
});

test('notes: Always skip goes to standing.remove and applies to the trip after', async ({ page }) => {
  await c_past(page);
  await c_sug(page, 'skip:hat').locator('[data-act="sugAlwaysSkip"]').click();
  eq(await page.evaluate(() => [state.standing.remove, state.draft.overlay.removed]), [['hat'], []]);
  await page.locator('[data-act="makeList"]').click();
  const r = await page.evaluate(() => [state.trips[0].standing.remove, state.trips[1].standing.remove,
    buildList(state.trips[0]).removed.map(i => [i.id, i.removedBy])]);
  eq(r, [['hat'], [], [['hat', 'standing']]]);
  await page.locator('.removed-toggle').click();
  assert((await textOf(page, '[data-removed="hat"]')).includes('always skipped'));
});

test('notes: forgot leads to an add suggestion; Add and Always add', async ({ page }) => {
  await c_past(page);
  assert((await textOf(page, '[data-sug^="add:"]')).includes('Add Razor?'));
  await page.locator('[data-sug^="add:"]').first().locator('[data-act="sugAdd"]').click();
  let r = await page.evaluate(() => [state.draft.overlay.extras.map(x => [x.name, x.bag, x.count]),
    state.standing.add.length]);
  eq(r, [[['Razor', 'carryon', 1]], 0]);
  await page.locator('[data-sug^="add:"]').first().locator('[data-act="sugAlwaysAdd"]').click();
  r = await page.evaluate(() => [state.draft.overlay.extras.length, state.standing.add.map(x => [x.name, x.bag])]);
  eq(r, [1, [['Tie', 'checked']]]);
  await page.locator('[data-act="makeList"]').click();
  const t = await page.evaluate(() => {
    const items = buildList(state.trips[0]).groups.flatMap(g => g.items);
    return [state.trips[0].standing.add.map(x => x.name), items.filter(i => i.extra).map(i => [i.name, i.bag, i.extra])];
  });
  eq(t[0], ['Tie']);
  eq(t[1], [['Tie', 'carryon', 'standing'], ['Razor', 'carryon', 'trip']]);
});

test('notes: every choice marks the note handled, so it is not suggested twice', async ({ page }) => {
  const choices = [['skip:hat', 'sugSkip'], ['skip:hat', 'sugAlwaysSkip'], ['skip:hat', 'sugKeep']];
  for (const [key, act] of choices) {
    await page.evaluate(() => __reset());
    await c_past(page, { unneeded: [{ itemId: 'hat' }] });
    await c_sug(page, key).locator('[data-act="' + act + '"]').click();
    eq(await c_sug(page, key).count(), 0, act + ' hides it');
    eq(await page.evaluate(() => state.trips[0].notes.unneeded[0].handled), true, act + ' handled');
    await page.evaluate(() => { state.draft = null; openNewTrip({}); });
    eq(await page.locator('.sug').count(), 0, act + ': not suggested on the next trip');
  }
  for (const act of ['sugAdd', 'sugAlwaysAdd', 'sugNo']) {
    await page.evaluate(() => __reset());
    await c_past(page, { forgot: [{ text: 'Razor', bag: 'carryon' }] });
    await page.locator('[data-sug^="add:"] [data-act="' + act + '"]').click();
    eq(await page.locator('.sug').count(), 0, act + ' hides it');
    eq(await page.evaluate(() => state.trips[0].notes.forgot[0].handled), true, act + ' handled');
    await page.evaluate(() => { state.draft = null; openNewTrip({}); });
    eq(await page.locator('.sug').count(), 0, act + ': not suggested on the next trip');
  }
});

test('notes: suggestions show on new trips only, and nothing changes without a tap', async ({ page }) => {
  await c_past(page);
  const before = await page.evaluate(() => JSON.stringify([state.trips[0].notes, state.standing]));
  await page.locator('[data-act="makeList"]').click();
  const r = await page.evaluate(() => [state.trips[0].overlay.removed, state.trips[0].overlay.extras,
    state.trips[0].standing, JSON.stringify([state.trips[1].notes, state.standing])]);
  eq([r[0], r[1], r[2].remove, r[2].add], [[], [], [], []]);
  eq(r[3], before, 'notes stay unhandled');
  await page.locator('[data-act="editAnswers"]').click();
  eq(await page.locator('.sug').count(), 0, 'not on Edit answers');
  await page.evaluate(() => { state.draft = null; openNewTrip({}); });
  assert(await page.locator('.sug').count() > 0, 'still suggested on the next new trip');
});

test('notes: standing changes list undoes Always skip and Always add', async ({ page }) => {
  await c_past(page);
  await c_sug(page, 'skip:hat').locator('[data-act="sugAlwaysSkip"]').click();
  await page.locator('[data-sug^="add:"]').first().locator('[data-act="sugAlwaysAdd"]').click();
  await page.locator('[data-act="makeList"]').click();
  await page.locator('[data-act="openSettings"]').click();
  assert((await textOf(page, '.set')).includes('2 standing changes'));
  await page.locator('[data-act="openStanding"]').click();
  const text = await page.locator('main').textContent();
  assert(text.includes('Hat') && text.includes('Razor'), 'both listed');
  await page.locator('[data-act="undoRemove"][data-id="hat"]').click();
  await page.locator('[data-standing] [data-act="undoAdd"]').click();
  eq(await page.evaluate(() => [state.standing.remove, state.standing.add]), [[], []]);
  assert((await textOf(page, 'main')).includes('Nothing here yet'));
  // the trip made earlier keeps its snapshot; the next one gets the item back
  const t = await page.evaluate(cal => {
    const next = __trip(cal);
    return [state.trips[1].standing.remove, buildList(next).groups.flatMap(g => g.items).some(i => i.id === 'hat')];
  }, CALIBRATION);
  eq(t, [['hat'], true]);
});

test('notes: every-trip items from the add form are listed and undo affects future trips only', async ({ page }) => {
  await page.evaluate(cal => __trip(cal), CALIBRATION);
  await page.locator('[data-group="carryon"] [data-act="addOpen"]').click();
  await page.keyboard.type('Razor');
  await page.locator('[data-act="addSave"][data-arg="every"]').click();
  await page.locator('[data-act="openSettings"]').click();
  await page.locator('[data-act="openStanding"]').click();
  assert((await textOf(page, '[data-standing]')).includes('Razor'), 'listed');
  await page.locator('[data-act="undoAdd"]').click();
  const r = await page.evaluate(cal => {
    const old = buildList(state.trips[0]).groups.flatMap(g => g.items).some(i => i.name === 'Razor');
    const t = __trip(cal);
    return [state.standing.add.length, old, buildList(t).groups.flatMap(g => g.items).some(i => i.name === 'Razor')];
  }, CALIBRATION);
  eq(r, [0, true, false], 'the earlier trip keeps it, the next trip does not');
});
//
//
//
// ==== D tests ====
const d_fs = require('fs');
const d_fx = n => d_fs.readFileSync(path.resolve(__dirname, 'fixtures', n), 'utf8');
const d_DENVER = { name: 'Denver', region: 'Colorado', country: 'United States', lat: 39.73915, lon: -104.9847 };
const d_TODAY = '2026-12-07', d_LEAVE = '2026-12-15', d_BACK = '2026-12-18';
// Stubs both Open-Meteo hosts. fc: a fixture name, a function (body) => body, or 'abort'. Returns the recorded calls.
async function d_stub(page, o) {
  o = o || {};
  const calls = { geo: [], fc: [] };
  await page.route('https://geocoding-api.open-meteo.com/**', r => {
    calls.geo.push(r.request().url());
    r.fulfill({ status: 200, contentType: 'application/json', body: d_fx(o.geo || 'geo-denver.json') });
  });
  await page.route('https://api.open-meteo.com/**', r => {
    calls.fc.push(r.request().url());
    if (o.fc === 'abort') return r.abort();
    const f = o.fc || 'fc-denver.json';
    const status = f === 'fc-out-of-range.json' ? 400 : 200;
    let body = d_fx(f);
    if (o.edit) body = JSON.stringify(o.edit(JSON.parse(body)));
    r.fulfill({ status, contentType: 'application/json', body });
  });
  return calls;
}
const d_failed = errors => errors.splice(0, errors.length, ...errors.filter(e => !/Failed to load resource/.test(e)));
const d_wait = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 4000 });
async function d_draft(page, partial) {
  await page.evaluate(([t, p]) => { __today(t); openNewTrip(p); }, [d_TODAY, Object.assign({ start: d_LEAVE, end: d_BACK }, partial)]);
}
// a trip in Denver whose forecast was fetched just now (so the card makes no automatic attempt)
function d_tripWith(page, answers, fc, place) {
  return page.evaluate(([a, f, p, t, s, e]) => {
    __today(t);
    return __trip(Object.assign({ start: s, end: e }, a), { name: 'Denver', place: p === undefined ? null : p,
      forecast: f && Object.assign({ fetchedAt: Date.now() }, f) }).id;
  }, [answers || {}, fc || null, place === undefined ? d_DENVER : place, d_TODAY, d_LEAVE, d_BACK]);
}
const d_DAYS = [['2026-12-15', 40.5, 24.5, 9], ['2026-12-16', 39.5, 23.0, 3], ['2026-12-17', 40.2, 29.3, 3], ['2026-12-18', 46.6, 34.4, 3]]
  .map(([date, hi, lo, pop]) => ({ date, hi, lo, pop }));
const d_cardText = page => page.locator('.d-card').first().textContent();

test('weather: city search lists matches and picking one sets the place and name', async ({ page }) => {
  const calls = await d_stub(page);
  await d_draft(page);
  await page.fill('.d-find input', 'Denv');
  eq(calls.geo.length, 0, 'typing searches nothing');
  await page.click('text=Find for forecast');
  await page.waitForSelector('.d-results li');
  eq(await page.locator('.d-results li').allTextContents(), ['Denver, Colorado, United States', 'Denver, Pennsylvania, United States']);
  const u = new URL(calls.geo[0]);
  eq([u.searchParams.get('name'), u.searchParams.get('count'), u.searchParams.get('language'), u.searchParams.get('format')],
    ['Denv', '5', 'en', 'json']);
  await page.click('.d-results li:first-child button');
  eq(await page.evaluate(() => [state.draft.place, state.draft.name, state.draft.forecast]), [d_DENVER, 'Denver', null]);
});

test('weather: a search with no results says so, and the Where-to text is used when the box is empty', async ({ page }) => {
  const calls = await d_stub(page, { geo: 'geo-none.json' });
  await d_draft(page, { name: 'Nowhereville' });
  await page.click('text=Find for forecast');
  await page.waitForSelector('text=No place found');
  eq(new URL(calls.geo[0]).searchParams.get('name'), 'Nowhereville');
  eq(await page.evaluate(() => state.draft.place), null);
});

test('weather: Check forecast sends only coordinates and dates, and Denver suggests cold', async ({ page }) => {
  const calls = await d_stub(page);
  await d_draft(page, { place: d_DENVER });
  eq(calls.fc.length, 0, 'no automatic fetch on the new-trip screen');
  await page.click('text=Check forecast');
  await page.waitForSelector('.d-note');
  eq(calls.fc.length, 1);
  const u = new URL(calls.fc[0]).searchParams;
  eq([u.get('latitude'), u.get('longitude'), u.get('start_date'), u.get('end_date'), u.get('temperature_unit'), u.get('timezone')],
    ['39.73915', '-104.9847', d_LEAVE, d_BACK, 'fahrenheit', 'auto']);
  eq([...u.keys()].sort(), ['daily', 'end_date', 'latitude', 'longitude', 'start_date', 'temperature_unit', 'timezone']);
  const f = await page.evaluate(() => state.draft.forecast);
  eq(f.suggests, ['cold']);
  eq(f.days, d_DAYS);
  eq(f.declined, []);
  eq((await textOf(page, '.d-note')).trim(), 'From the forecast: 23–47°F, dry. Cold suggested.');
  eq(await page.evaluate(() => state.draft.answers.weather), ['cold']);
});

test('weather: hot and rainy forecasts suggest hot and rain', async ({ page }) => {
  await d_stub(page, { edit: j => { j.daily.temperature_2m_max = [90, 88, 86, 91]; j.daily.temperature_2m_min = [60, 61, 62, 63];
    j.daily.precipitation_probability_max = [10, 20, 30, 20]; return j; } });
  await d_draft(page, { place: d_DENVER });
  await page.click('text=Check forecast');
  await page.waitForSelector('.d-note');
  eq(await page.evaluate(() => state.draft.forecast.suggests), ['hot']);
  await page.unroute('https://api.open-meteo.com/**');
  await d_stub(page, { edit: j => { j.daily.temperature_2m_max = [60, 61, 62, 63]; j.daily.temperature_2m_min = [45, 46, 47, 48];
    j.daily.precipitation_probability_max = [10, 55, null, 20]; return j; } });
  await page.click('text=Check forecast');
  await d_wait(page, () => state.draft.forecast.suggests[0] === 'rain');
  eq(await page.evaluate(() => state.draft.forecast.suggests), ['rain']);
  eq(await page.evaluate(() => state.draft.answers.weather), ['rain', 'hot'].sort((a, b) => ['cold', 'rain', 'hot'].indexOf(a) - ['cold', 'rain', 'hot'].indexOf(b)),
    'chips added, the earlier hot is kept');
});

test('weather: thresholds are exact and nulls are skipped', async ({ page }) => {
  const r = await page.evaluate(() => {
    const day = (hi, lo, pop) => [{ date: '2026-12-15', hi, lo, pop }];
    return [dSuggests(day(51, 41, 49)), dSuggests(day(50, 60, 0)), dSuggests(day(60, 40, 0)), dSuggests(day(85, 70, 50)),
      dSuggests(day(null, null, null)), dSuggests(day(84.9, null, 49.9))];
  });
  eq(r, [[], ['cold'], ['cold'], ['rain', 'hot'], [], []]);
});

test('weather: draft pre-select adds to chosen chips and never removes one', async ({ page }) => {
  await d_stub(page);
  await d_draft(page, { place: d_DENVER, answers: { weather: ['hot'] } });
  await page.click('text=Check forecast');
  await page.waitForSelector('.d-note');
  eq(await page.evaluate(() => state.draft.answers.weather), ['cold', 'hot']);
  await page.click('.seg button:text-is("Cold")');   // the user can untick
  eq(await page.evaluate(() => state.draft.answers.weather), ['hot']);
});

test('weather: a 400 out-of-range reply shows the failure and blocks nothing', async ({ page, errors }) => {
  await d_stub(page, { fc: 'fc-out-of-range.json' });
  await d_draft(page, { place: d_DENVER });
  await page.click('text=Check forecast');
  await page.waitForSelector("text=Couldn't get the forecast. Try again");
  eq(await page.evaluate(() => [state.draft.forecast, state.draft.answers.weather]), [null, []]);
  assert(!(await page.locator('.make').isDisabled()), 'Make my list still works');
  d_failed(errors);
});

test('weather: offline, the draft works and says it could not get the forecast', async ({ page, errors }) => {
  await d_stub(page, { fc: 'abort' });
  await d_draft(page, { place: d_DENVER });
  await page.click('text=Check forecast');
  await page.waitForSelector("text=Couldn't get the forecast. Try again");
  await page.click('.make');
  eq(await page.evaluate(() => [state.view.name, state.trips.length]), ['trip', 1]);
  d_failed(errors);
});

test('weather: changing the dates makes the forecast stale and it is ignored', async ({ page }) => {
  await d_stub(page);
  await d_draft(page, { place: d_DENVER });
  await page.click('text=Check forecast');
  await page.waitForSelector('.d-note');
  await page.fill('input[data-change="draftStart"]', '2026-12-20');
  await page.dispatchEvent('input[data-change="draftStart"]', 'change');
  await page.waitForSelector('text=Dates changed: check the forecast again');
  assert(await page.locator('.d-note').count() === 0, 'no forecast note while stale');
  // picking another place clears the forecast
  await page.evaluate(() => { dw.results = [{ name: 'Reno', region: 'Nevada', country: 'United States', lat: 39.5, lon: -119.8 }]; render(); });
  await page.click('text=Change');
  await page.evaluate(() => { dw.results = [{ name: 'Reno', region: 'Nevada', country: 'United States', lat: 39.5, lon: -119.8 }]; render(); });
  await page.click('.d-results button');
  eq(await page.evaluate(() => [state.draft.place.name, state.draft.forecast]), ['Reno', null]);
});

test('weather: too far out shows when the forecast opens, and the chips still work', async ({ page }) => {
  const calls = await d_stub(page);
  await d_draft(page, { place: d_DENVER, start: '2027-01-30', end: '2027-02-02' });
  eq((await textOf(page, '.d-msg')).trim(), 'Forecast opens ' + 'Fri Jan 15');
  assert(await page.locator('text=Check forecast').count() === 0, 'no check button');
  await page.click('.seg button:text-is("Rain")');
  eq(await page.evaluate(() => state.draft.answers.weather), ['rain']);
  await page.click('.make');
  assert((await d_cardText(page)).includes('Forecast opens Fri Jan 15'), 'card message');
  await page.waitForTimeout(100);
  eq(calls.fc.length, 0, 'no fetch');
});

test('weather: the trip card fetches once, shows the summary, credit and an offer', async ({ page }) => {
  const calls = await d_stub(page);
  await d_tripWith(page, {}, null);
  await page.waitForSelector('.d-offer');
  eq(calls.fc.length, 1);
  const t = await d_cardText(page);
  for (const s of ['Denver, Colorado, United States', '23–47°F, dry. Cold suggested.', 'Cold weather is now in the forecast. Add Warm jacket and gloves?']) {
    assert(t.includes(s), 'card shows "' + s + '": ' + t);
  }
  eq(await page.evaluate(() => curTrip().answers.weather), [], 'nothing changed without a tap');
});

test('weather: the credit and licence links show wherever forecast data shows', async ({ page }) => {
  await d_stub(page);
  await d_draft(page, { place: d_DENVER });
  assert(await page.locator('a[href="https://open-meteo.com/"]').count() === 0, 'no data, no credit');
  await page.click('text=Check forecast');
  await page.waitForSelector('.d-note');
  for (const h of ['https://open-meteo.com/', 'https://creativecommons.org/licenses/by/4.0/']) {
    assert(await page.locator('.d-box a[href="' + h + '"]').count() === 1, 'draft link ' + h);
  }
  assert((await textOf(page, '.d-box a')).includes('Weather data by Open-Meteo.com'));
  await page.click('.make');
  await page.waitForSelector('.d-card .d-offer, .d-card .d-credit');
  for (const h of ['https://open-meteo.com/', 'https://creativecommons.org/licenses/by/4.0/']) {
    assert(await page.locator('.d-card a[href="' + h + '"]').count() === 1, 'card link ' + h);
  }
});

test('weather: an offer\'s Add changes the answers, and No thanks is remembered', async ({ page }) => {
  await d_stub(page);
  await d_tripWith(page, {}, { days: d_DAYS, suggests: ['cold', 'rain'], declined: [] });
  eq(await page.locator('.d-offer').count(), 2);
  await page.click('[data-act="dOfferAdd"][data-arg="cold"]');
  eq(await page.evaluate(() => curTrip().answers.weather), ['cold']);
  assert((await page.locator('main').textContent()).includes('Warm jacket'), 'the list gained the jacket');
  await page.click('[data-act="dOfferNo"][data-arg="rain"]');
  eq(await page.evaluate(() => [curTrip().answers.weather, curTrip().forecast.declined]), [['cold'], ['rain']]);
  eq(await page.locator('.d-offer').count(), 0);
  await page.reload();
  eq(await page.locator('.d-offer').count(), 0, 'a declined offer is not shown again');
});

test('weather: Refresh never changes the answers without a tap, and keeps declined offers', async ({ page }) => {
  const calls = await d_stub(page);
  await d_tripWith(page, { weather: ['hot'] }, { days: d_DAYS, suggests: ['rain'], declined: ['cold'] });
  eq(calls.fc.length, 0, 'a fresh forecast needs no automatic fetch');
  await page.click('text=Refresh');
  await d_wait(page, () => curTrip().forecast.suggests[0] === 'cold');
  eq(await page.evaluate(() => [curTrip().answers.weather, curTrip().forecast.declined]), [['hot'], ['cold']]);
  eq(await page.locator('.d-offer').count(), 0, 'cold is declined, hot is already chosen');
});

test('weather: offline, the card makes exactly one automatic attempt', async ({ page, errors }) => {
  const calls = await d_stub(page, { fc: 'abort' });
  await d_tripWith(page, {}, null);
  await page.waitForSelector("text=Couldn't get the forecast. Try again");
  for (let i = 0; i < 3; i++) { await page.evaluate(() => render()); await page.waitForTimeout(50); }
  eq(calls.fc.length, 1, 'one attempt after several renders');
  await page.click('text=Refresh');
  await d_wait(page, () => !dw.busy[curTrip().id]);
  eq(calls.fc.length, 2, 'Refresh fetches by hand');
  assert(await page.locator('.row').count() > 5, 'the list is still there');
  d_failed(errors);
});

test('weather: a forecast that no longer covers the dates is stale: ignored and refetched once', async ({ page, errors }) => {
  const calls = await d_stub(page, { fc: 'abort' });
  await d_tripWith(page, {}, { days: d_DAYS.slice(0, 2), suggests: ['rain'], declined: [] });
  await page.waitForSelector('text=Dates changed: check the forecast again');
  eq(await page.locator('.d-offer').count(), 0, 'stale suggestions are ignored');
  eq(calls.fc.length, 1);
  d_failed(errors);
});

test('weather: trips with no place or that have ended show no card and fetch nothing', async ({ page }) => {
  const calls = await d_stub(page);
  await d_tripWith(page, {}, null, null);
  eq(await page.locator('.d-card').count(), 0);
  await page.evaluate(() => { __today('2026-12-30'); });
  await page.evaluate(() => { curTrip().place = { name: 'Denver', region: '', country: '', lat: 1, lon: 2 }; render(); });
  await page.waitForTimeout(150);
  eq(calls.fc.length, 0);
});
//
//
//
// ==== F tests ====
const f_BASE = { start: '2027-03-02', end: '2027-03-05', dressNights: [], transport: 'drive', weather: [],
  workoutsThere: 0, bags: ['carryon', 'backpack'] };
// keys suggested for a trip with these answers (and optional extras on the trip)
const f_keys = (page, ans, extra) => page.evaluate(([a, x]) => {
  const t = __trip(a, x); return f_list(t, buildList(t)).map(s => s.key);
}, [Object.assign({}, f_BASE, ans), extra || {}]);
const f_open = async (page, ans, extra) => {
  const id = await page.evaluate(([a, x]) => __trip(a, x).id, [Object.assign({}, f_BASE, ans), extra || {}]);
  await page.evaluate(id => go('trip', id), id);
  return id;
};
// a plain work drive trip with nothing else known (catalog order)
const f_ALWAYS = ['sleepwear', 'laundry-bag', 'casual-shoes', 'belt', 'work-badge', 'laptop-adapters', 'pen-notebook',
  'car-charger', 'phone-mount', 'hand-sanitizer', 'floss', 'razor', 'band-aids', 'outlet-sweep'];

test('suggestions: each condition shows and hides', async ({ page }) => {
  const k = await f_keys(page, {});
  eq(k, f_ALWAYS, 'plain drive trip');
  const has = (list, key) => list.includes(key);
  const biz = await f_keys(page, { dressNights: ['business'] });
  assert(has(biz, 'lint-roller') && has(biz, 'travel-steamer') && !has(biz, 'belt'), 'business night');
  const bc = await f_keys(page, { dressNights: ['bizcasual'] });
  assert(has(bc, 'lint-roller') && has(bc, 'belt'), 'biz casual night keeps belt suggestion');
  assert(!has(k, 'lint-roller') && !has(k, 'travel-steamer'), 'no dress nights');
  const fly = await f_keys(page, { transport: 'fly' });
  assert(has(fly, 'wallet-id') && has(fly, 'neck-pillow') && !has(fly, 'car-charger') && !has(fly, 'phone-mount'), 'fly');
  assert(!has(fly, 'prescription-labels'), 'flying with no meds-kit item');
  assert(has(k, 'car-charger') && has(k, 'phone-mount') && !has(k, 'wallet-id') && !has(k, 'neck-pillow'), 'drive');
  const rain = await f_keys(page, { weather: ['rain'] });
  assert(has(rain, 'rain-jacket') && !has(k, 'rain-jacket'), 'rain');
  const cold = await f_keys(page, { weather: ['cold'] });
  assert(has(cold, 'lip-balm') && !has(cold, 'sunscreen') && !has(k, 'lip-balm'), 'cold');
  const hot = await f_keys(page, { weather: ['hot'] });
  assert(has(hot, 'sunscreen') && !has(hot, 'lip-balm') && !has(k, 'sunscreen'), 'hot');
  const long = await f_keys(page, { end: '2027-03-06' }), short = await f_keys(page, { end: '2027-03-05' });
  assert(has(long, 'nail-clippers') && !has(short, 'nail-clippers'), '4+ nights');
  assert(has(long, 'beard-trimmer') && !has(short, 'beard-trimmer'), '4+ nights');
  const gym = await f_keys(page, { workoutsThere: 2 });
  assert(has(gym, 'water-bottle') && !has(k, 'water-bottle'), 'workouts');
});

test('suggestions: meds-kit conditions', async ({ page }) => {
  const dose = { id: 'x-dose', name: 'Weekly dose', bag: 'backpack', count: 1, kit: 'meds', consumable: true,
    schedule: [{ at: 'evening', days: [3] }] }; // Wed evening: 2027-03-03 is a Wednesday
  const plain = { id: 'x-pack', name: 'Daily packs', bag: 'backpack', count: 1, kit: 'meds' };
  const ov = x => ({ overlay: { counts: {}, removed: [], extras: [x] } });
  const noMeds = await f_keys(page, { transport: 'fly' });
  assert(!noMeds.includes('prescription-labels') && !noMeds.includes('sharps-container'));
  const withPlain = await f_keys(page, { transport: 'fly' }, ov(plain));
  assert(withPlain.includes('prescription-labels') && !withPlain.includes('sharps-container'), 'unscheduled item');
  const driving = await f_keys(page, {}, ov(plain));
  assert(!driving.includes('prescription-labels'), 'labels only when flying');
  const sched = await f_keys(page, {}, ov(dose));
  assert(sched.includes('sharps-container'), 'scheduled meds-kit item');
  const offDay = await f_keys(page, { start: '2027-03-05', end: '2027-03-08' }, ov(dose));
  assert(!offDay.includes('sharps-container'), 'a schedule that counts nothing leaves the item out');
});

test('suggestions: collapsed section, count, and nothing changes without a tap', async ({ page }) => {
  await f_open(page, {});
  const before = await page.evaluate(() => JSON.stringify(cleanState(state)));
  const n = f_ALWAYS.length;
  eq((await textOf(page, '.suggested .f-toggle')).trim(), 'Suggested for this trip (' + n + ')');
  eq(await page.locator('.suggested .f-row').count(), 0, 'collapsed by default');
  assert(await page.evaluate(() => document.querySelector('.suggested').nextElementSibling === null ||
    !document.querySelector('.suggested').previousElementSibling.matches('.removed')));
  await page.locator('[data-act="fToggle"]').click();
  eq(await page.locator('.suggested .f-row').count(), n);
  await page.locator('[data-sug="sleepwear"] [data-act="fAdd"]').click();
  eq(await page.locator('[data-sug="sleepwear"] [data-act="fAddSave"]').count(), 2, 'asks just this trip or every trip');
  eq(await page.evaluate(() => JSON.stringify(cleanState(state))), before, 'opening and choosing change nothing');
});

test('suggestions: Add for this trip only', async ({ page }) => {
  await f_open(page, {});
  await page.locator('[data-act="fToggle"]').click();
  await page.locator('[data-sug="floss"] [data-act="fAdd"]').click();
  await page.locator('[data-sug="floss"] [data-arg="trip"]').click();
  const r = await page.evaluate(() => ({ x: curTrip().overlay.extras, st: state.standing.add, ts: curTrip().standing.add,
    g: buildList(curTrip()).groups.find(g => g.key === 'toiletry').items.map(i => i.id) }));
  eq(r.x.map(x => [x.id, x.kit, x.bag, x.count]), [['r-floss', 'toiletry', 'checked', 1]]);
  eq([r.st, r.ts], [[], []]);
  assert(r.g.includes('r-floss'), 'shows in the toiletry group');
  eq(await page.locator('[data-sug="floss"]').count(), 0, 'no longer suggested');
  eq((await textOf(page, '.suggested .f-toggle')).trim(), 'Suggested for this trip (' + (f_ALWAYS.length - 1) + ')');
  assert(await page.locator('.suggested .f-group').count() > 0, 'section stays open');
});

test('suggestions: Add for every trip writes both standing copies', async ({ page }) => {
  await f_open(page, {});
  await page.locator('[data-act="fToggle"]').click();
  await page.locator('[data-sug="band-aids"] [data-act="fAdd"]').click();
  await page.locator('[data-sug="band-aids"] [data-arg="every"]').click();
  const r = await page.evaluate(() => ({ st: state.standing.add, ts: curTrip().standing.add, ov: curTrip().overlay.extras,
    meds: buildList(curTrip()).groups.find(g => g.key === 'meds').items.map(i => [i.id, i.bag]) }));
  eq(r.st.map(x => [x.id, x.kit, x.bag]), [['r-band-aids', 'meds', 'backpack']]);
  eq(r.ts, r.st);
  eq(r.ov, []);
  eq(r.meds, [['r-band-aids', 'backpack']]);
  // a new trip gets it from standing and doesn't suggest it
  const k = await f_keys(page, {});
  assert(!k.includes('band-aids'), 'not suggested again');
  eq(await page.evaluate(() => state.trips[state.trips.length - 1].standing.add.map(x => x.id)), ['r-band-aids']);
});

test('suggestions: Skip only affects this trip', async ({ page }) => {
  await f_open(page, {});
  await page.locator('[data-act="fToggle"]').click();
  await page.locator('[data-sug="razor"] [data-act="fSkip"]').click();
  eq(await page.evaluate(() => curTrip().suggestSkipped), ['razor']);
  eq(await page.locator('[data-sug="razor"]').count(), 0);
  eq(await page.evaluate(() => state.standing.never), []);
  assert((await f_keys(page, {})).includes('razor'), 'a new trip still suggests it');
});

test('suggestions: Don\'t suggest again hides on new trips and undo restores it', async ({ page }) => {
  const id = await f_open(page, {});
  await page.locator('[data-act="fToggle"]').click();
  await page.locator('[data-sug="casual-shoes"] [data-act="fNever"]').click();
  eq(await page.evaluate(() => state.standing.never), ['casual-shoes']);
  eq(await page.locator('[data-sug="casual-shoes"]').count(), 0);
  assert(!(await f_keys(page, {})).includes('casual-shoes'), 'hidden on a new trip');
  await page.evaluate(() => go('settings'));
  assert((await textOf(page, 'main')).includes('1 standing change'));
  await page.locator('[data-act="openStanding"]').click();
  const t = await textOf(page, 'main');
  assert(t.includes('Never suggest') && t.includes('Casual shoes') && !t.includes('Nothing here yet'), t);
  await page.locator('[data-act="fUndoNever"]').click();
  eq(await page.evaluate(() => state.standing.never), []);
  assert((await f_keys(page, {})).includes('casual-shoes'), 'suggested again');
  await page.evaluate(id => go('trip', id), id);
});

test('suggestions: an added suggestion is not suggested again, even after removal', async ({ page }) => {
  await f_open(page, {});
  await page.locator('[data-act="fToggle"]').click();
  await page.locator('[data-sug="sleepwear"] [data-act="fAdd"]').click();
  await page.locator('[data-sug="sleepwear"] [data-arg="trip"]').click();
  await page.evaluate(() => { curTrip().overlay.removed.push('r-sleepwear'); update(); });
  eq(await page.evaluate(() => buildList(curTrip()).removed.map(i => i.id)), ['r-sleepwear']);
  eq(await page.locator('[data-sug="sleepwear"]').count(), 0, 'in Removed, so not suggested');
  eq(await page.evaluate(() => f_list(curTrip(), buildList(curTrip())).length), f_ALWAYS.length - 1);
});
// ---- F2: the catalog (Amendment 4 E4)
const f_ORIGINAL = ['sleepwear', 'laundry-bag', 'swimsuit', 'casual-shoes', 'belt', 'lint-roller', 'travel-steamer',
  'work-badge', 'wallet-id', 'laptop-adapters', 'pen-notebook', 'water-bottle', 'earplugs-eye-mask', 'car-charger',
  'phone-mount', 'neck-pillow', 'rain-jacket', 'lip-balm', 'sunscreen', 'hand-sanitizer', 'floss', 'razor',
  'nail-clippers', 'beard-trimmer', 'band-aids', 'sharps-container', 'prescription-labels',
  'passport', 'hydration-packets', 'bug-spray'];
// a forecast on f_BASE's dates (Mar 2–5)
const f_fc = (day, elev) => ({ forecast: { fetchedAt: 1, days: [Object.assign({ date: '2027-03-03' }, day)],
  elev, suggests: [], declined: [] } });

test('catalog: shape, unique keys and names, categories, kits', async ({ page }) => {
  const r = await page.evaluate(() => ({
    n: SUGGESTIONS.length, keys: SUGGESTIONS.map(s => s.key),
    names: SUGGESTIONS.map(s => (s.bands ? 'kid:' : '') + s.name.trim().toLowerCase()),
    cats: Object.keys(CATS),
    bad: SUGGESTIONS.filter(s => !has(CATS, s.cat) || typeof s.when !== 'function' || typeof s.why !== 'string' ||
      !s.why || (s.kit ? !has(KITS, s.kit) || s.order : !Array.isArray(s.order)) ||
      (s.quiz !== undefined && (!Array.isArray(s.quiz) || !s.quiz.length))).map(s => s.key),
    used: Object.keys(CATS).filter(k => SUGGESTIONS.some(s => s.cat === k)),
  }));
  assert(r.n >= 100, 'at least 100 entries, got ' + r.n);
  eq(r.keys.filter((k, i) => r.keys.indexOf(k) !== i), [], 'keys unique');
  eq(r.keys.filter(k => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k)), [], 'keys kebab-case');
  // a kid's entry (bands) may share a name with an adult's: they never meet on one tab
  eq(r.names.filter((k, i) => r.names.indexOf(k) !== i), [], 'names unique');
  eq(f_ORIGINAL.filter(k => !r.keys.includes(k)), [], 'original and seed keys kept');
  eq(r.bad, [], 'every entry has a cat, a why, a when, and a kit or an order');
  eq(r.used, r.cats, 'every category has entries');
});

test('catalog: quiz lists exactly the questions each when reads, and every option it reads exists', async ({ page }) => {
  const r = await page.evaluate(() => {
    const realQIs = qIs, t = __trip({ start: '2027-03-02', end: '2027-03-05', workoutsThere: 1 }),
      base = f_ctx(t, buildList(t)), out = [];
    const fcs = [null, { hi: 95, lo: 30, pop: 80, uv: 9, elev: 2500 }, { hi: 60, lo: 50, pop: 0, uv: 1, elev: 10 },
      { hi: 95, lo: 75, pop: 0, uv: 1, elev: 10 }];
    SUGGESTIONS.forEach(s => {
      const read = new Set(), opts = [];
      // qIs answers no to everything, yes to everything, or yes to one question only
      const modes = [() => false, () => true].concat(QUIZ.map(x => k => k === x.key));
      // Amendment 8 (T2): a kid-tagged entry is read twice, as on You (the who answers) and on the kid's tab (c.kid)
      for (const kidTab of s.bands ? [false, true] : [false]) for (const mode of modes) for (const type of Object.keys(TRIP_TYPES))
        for (const transport of ['fly', 'drive'])
        for (const fc of fcs) for (const nights of [3, 6]) for (const workoutsThere of [0, 1]) for (const her of [false, true]) {
          window.qIs = (c, k, o) => { read.add(k); opts.push([k, o]); return mode(k); };
          const c = Object.assign({}, base, { type, work: type !== 'leisure', leisure: type !== 'work', fc, q: {}, her,
            kid: kidTab, age: kidTab ? s.bands[0] : null,
            abroad: mode('intl'), nights, elev: fc && fc.elev,
            a: Object.assign({}, base.a, { transport, workoutsThere, weather: [], dressNights: [] }) });
          const px = new Proxy(c, { get(tg, p) { if (p === 'abroad') read.add('intl'); return tg[p]; } });
          s.when(px);
          if (s.count) s.count(px);   // Amendment 5: what count reads counts too
        }
      window.qIs = realQIs;
      const badOpts = opts.filter(([k, o]) => { const x = QUIZ.find(y => y.key === k); return !x || !has(x.options, o); });
      out.push({ key: s.key, read: [...read].sort(), quiz: (s.quiz || []).slice().sort(), badOpts });
    });
    return out;
  });
  eq(r.filter(x => JSON.stringify(x.read) !== JSON.stringify(x.quiz)).map(x => [x.key, x.read, x.quiz]), [],
    'quiz matches what when reads');
  eq(r.filter(x => x.badOpts.length).map(x => [x.key, x.badOpts]), [], 'every option read exists in QUIZ');
});

// questions nothing reads yet. Amendment 6: one line per chat; each chat empties only its own line. Empty at merge.
const f_PENDING_HR = [];
const f_PENDING_BC = [];
// Amendment 7: kid questions, checked by their own tests on a kid's tab (k_) or in the catalog (cq_). Each chat empties
// only its own line; the lines are kept apart so the two merges don't touch.
const f_PENDING_K2 = [];
//
//
//
const f_PENDING_C7 = [];      // chat C7: suggestions read them (kd_naps, kd_carseat: see the cq_ tests)
const f_PENDING = f_PENDING_HR.concat(f_PENDING_BC, f_PENDING_K2, f_PENDING_C7);
// an answer unlocks a suggestion, changes its count, or (Amendment 6) changes a row of the built list on either profile
test('catalog: every quiz question unlocks at least one entry or list row for some answer', async ({ page }) => {
  const r = await page.evaluate(f_PENDING => {
    const t = __trip({ start: '2027-03-02', end: '2027-03-05', workoutsThere: 1 }), base = f_ctx(t, buildList(t));
    // answers a question needs before it shows
    const PRE = { bugs: { outdoors: ['golf'] }, event: { kind: ['event'] }, vacation: { kind: ['vacation'] },
      skidays: { snow: 'ski' }, skigear: { snow: 'ski' }, golf: { outdoors: ['golf'] }, beachdays: { sea: 'beach' },
      beachsetup: { sea: 'beach' }, beachact: { sea: 'beach' }, portdays: { sea: 'cruise' },
      excursions: { sea: 'cruise' }, cabin: { sea: 'cruise' }, formal: { sea: 'cruise' }, embark: { sea: 'cruise' },
      underlayers: { occasion: ['cocktail'] } };
    const rows = (her, tripType, transport, end, quiz, me) => {
      state.profile = her ? 'her' : null;
      state.me = me || {};
      const trip = migrateTrip({ id: 'u', start: '2027-03-02', end, quiz,
        answers: { tripType, transport, workoutsThere: 1, workDays: tripType === 'leisure' ? 0 : 2 } });
      return JSON.stringify(listItems(buildList(trip)).map(i => [i.id, i.count]));
    };
    const locked = [], unlocks = {};
    QUIZ.forEach(x => {
      // Amendment 7: a kid question read only by KID_RULES (kd_diapers, kd_feeding) is checked by the k_ tests;
      // one a suggestion reads (its `kid` list: kd_naps, kd_carseat) is checked in the branch below
      if (x.part === 'kid' && !SUGGESTIONS.some(s => (s.kid || []).includes(x.key))) return;
      const found = new Set();
      for (const her of [false, true]) for (const type of Object.keys(TRIP_TYPES)) for (const transport of ['fly', 'drive'])
        for (const nights of [3, 6]) Object.keys(x.options).forEach(o => {
          const a = Object.assign({}, base.a, { transport, workoutsThere: 1, weather: [], dressNights: [], tripType: type });
          const q0x = PRE[x.key] || {}, val = x.kind === 'one' ? o : [o];
          if (x.part === 'kid') {   // Amendment 7: kid questions never show in a quiz; an entry's `kid` list says it reads them
            const ctx = ans => Object.assign({}, base, { a, type, work: type !== 'leisure', leisure: type !== 'work', fc: null,
              elev: null, nights, q: { who: ['baby', 'kids'], outdoors: ['water'], stay: 'rental' }, her, party: x.bands.map(age => ({ kind: 'kid', age, q: ans })) });
            const with_ = ctx({ [x.key]: o }), without = ctx({});
            // Amendment 8 (T2): and the kid's own tab, one kid of each band the question is asked of
            x.bands.forEach(age => {
              const kc = ans => Object.assign(ctx({}), { kid: true, age, q: Object.assign({ outdoors: ['water'], stay: 'rental' }, ans) });
              SUGGESTIONS.forEach(s => {
                if ((s.kid || []).includes(x.key) && (s.bands || []).includes(age) &&
                  (s.when(kc({ [x.key]: o })) !== s.when(kc({})) || f_count(s, kc({ [x.key]: o })) !== f_count(s, kc({}))))
                  found.add(o + ':' + s.key);
              });
            });
            SUGGESTIONS.forEach(s => {
              if ((s.kid || []).includes(x.key) && (s.when(with_) !== s.when(without) || f_count(s, with_) !== f_count(s, without)))
                found.add(o + ':' + s.key);
            });
            return;
          }
          if (!x.show(Object.assign(q_base(t), { a, type, work: type !== 'leisure', leisure: type !== 'work', q: q0x,
            nights, her }))) return;
          const mk = q => Object.assign({}, base, { a, type, work: type !== 'leisure', leisure: type !== 'work',
            fc: null, elev: null, nights, q, her, abroad: q.intl === 'yes' });
          const with_ = mk(Object.assign({}, q0x, { [x.key]: val })), without = mk(q0x);
          SUGGESTIONS.forEach(s => {
            if (!(s.quiz || []).includes(x.key) || !s.when(with_)) return;
            // it unlocks the entry, or (Amendment 5) changes how many to pack
            if (!s.when(without) || f_count(s, with_) !== f_count(s, without)) found.add(o + ':' + s.key);
          });
          if (found.size) return;
          const end = nights === 3 ? '2027-03-05' : '2027-03-08', me = x.part === 'me';
          const w = me ? rows(her, type, transport, end, q0x, { [x.key]: val }) :
            rows(her, type, transport, end, Object.assign({}, q0x, { [x.key]: val }));
          if (w !== rows(her, type, transport, end, q0x)) found.add(o + ':list');
        });
      if (!found.size && !f_PENDING.includes(x.key)) locked.push(x.key);
      unlocks[x.key] = found.size;
    });
    state.profile = null;
    state.me = {};
    return { locked, unlocks };
  }, f_PENDING);
  eq(r.locked, [], 'questions that unlock nothing');
});

test('catalog: every when is safe with nothing known, for each trip type', async ({ page }) => {
  const r = await page.evaluate(() => {
    const bad = [];
    for (const tripType of Object.keys(TRIP_TYPES)) for (const transport of ['fly', 'drive']) {
      const t = __trip({ start: '2027-03-02', end: '2027-03-05', tripType, transport, workoutsThere: 0 });
      const c = Object.assign(f_ctx(t, buildList(t)), { q: {}, fc: null, place: null });
      SUGGESTIONS.forEach(s => { try { s.when(c); } catch (e) { bad.push(s.key + ': ' + e.message); } });
    }
    return bad;
  });
  eq(r, []);
});

test('catalog: nothing known keeps it short; no quiz-gated entry shows without an answer', async ({ page }) => {
  const r = await page.evaluate(cal => {
    // entries that also show on a trip answer alone (flying, driving, workouts, dress nights, the place's country)
    const tripGated = ['passport', 'pen', 'water-bottle', 'car-charger', 'phone-mount', 'neck-pillow', 'gum', 'stain-pen', 'travel-steamer'];
    const quizGated = SUGGESTIONS.filter(s => s.quiz && !tripGated.includes(s.key)).map(s => s.key);
    const out = {};
    [['work', cal], ['leisure', Object.assign({}, cal, { tripType: 'leisure', transport: 'fly' })],
      ['both', Object.assign({}, cal, { tripType: 'both', transport: 'fly', bags: ['checked', 'backpack'] })]]
      .forEach(([k, a]) => {
        const t = __trip(a), keys = f_list(t, buildList(t)).map(s => s.key);
        out[k] = { n: keys.length, gated: keys.filter(x => quizGated.includes(x)), keys };
      });
    return out;
  }, CALIBRATION);
  assert(r.work.n <= 25, 'calibration trip shows ' + r.work.n + ': ' + r.work.keys.join(', '));
  assert(r.leisure.n <= 25 && r.both.n <= 25, JSON.stringify([r.leisure.n, r.both.n]));
  assert(r.both.n >= r.leisure.n && r.both.n >= r.work.n, 'Both is the widest: ' + [r.work.n, r.leisure.n, r.both.n]);
  eq([r.work.gated, r.leisure.gated, r.both.gated], [[], [], []]);
});

test('catalog: a leisure trip shows no work-only entry, even with a saved work answer', async ({ page }) => {
  const r = await page.evaluate(() => {
    const quiz = { work: ['present', 'clients', 'site', 'conference', 'office'], drinks: 'most', intl: 'yes' };
    const keys = tripType => { const t = __trip({ start: '2027-03-02', end: '2027-03-05', tripType, transport: 'fly',
      dressNights: ['business'] }, { quiz }); return f_list(t, buildList(t)).map(s => s.key); };
    const work = SUGGESTIONS.filter(s => s.cat === 'work').map(s => s.key);
    return { work, vac: keys('leisure'), per: keys('leisure'), job: keys('work'), both: keys('both') };
  });
  eq(r.vac.filter(k => r.work.includes(k)), [], 'vacation');
  eq(r.per.filter(k => r.work.includes(k)), [], 'personal');
  assert(['work-badge', 'laptop-adapters', 'pen-notebook', 'clicker', 'work-boots', 'power-strip']
    .every(k => r.job.includes(k) && r.both.includes(k)), 'a Business or Both trip with those answers shows them');
  assert(r.vac.includes('hydration-packets') && r.vac.includes('passport'), 'other answers still count');
});

test('catalog: a live item with the same name hides the suggestion (Belt on a business night)', async ({ page }) => {
  const biz = await f_keys(page, { dressNights: ['business'] });
  assert(!biz.includes('belt'), 'the rule\'s Belt is on the list');
  assert((await f_keys(page, { dressNights: ['casual'] })).includes('belt'), 'no Belt on the list');
  const x = { id: 'x-strap', name: '  sUNSCREEN ', bag: 'backpack', count: 1 };
  const own = await f_keys(page, { weather: ['hot'] }, { overlay: { counts: {}, removed: [], extras: [x] } });
  assert(!own.includes('sunscreen'), 'own extra, trimmed and any case');
  assert((await f_keys(page, { weather: ['hot'] })).includes('sunscreen'));
  // a removed item with that name doesn't hide it (only live items do)
  const gone = await f_keys(page, { dressNights: ['business'] }, { overlay: { counts: {}, removed: ['belt'], extras: [] } });
  assert(gone.includes('belt'), 'the rule\'s Belt was removed');
});

test('catalog: weather, UV and elevation gates', async ({ page }) => {
  const none = await f_keys(page, {});
  for (const k of ['sunscreen', 'nasal-saline', 'lip-balm', 'rain-jacket', 'bug-spray', 'hydration-packets'])
    assert(!none.includes(k), 'nothing known: ' + k);
  const mild = { hi: 62, lo: 45, pop: 10 };
  const uvHi = await f_keys(page, {}, f_fc(Object.assign({ uv: 7 }, mild)));
  const uvLo = await f_keys(page, {}, f_fc(Object.assign({ uv: 3 }, mild)));
  assert(uvHi.includes('sunscreen') && !uvLo.includes('sunscreen'), 'UV 6+');
  assert((await f_keys(page, {}, f_fc({ hi: 90, lo: 70, pop: 0 }))).includes('sunscreen'), 'hot forecast');
  const high = await f_keys(page, {}, f_fc(mild, 1600)), low = await f_keys(page, {}, f_fc(mild, 1200));
  for (const k of ['nasal-saline', 'lip-balm', 'warm-layer', 'hydration-packets', 'sunscreen', 'eye-drops'])
    assert(high.includes(k) && !low.includes(k), 'elevation: ' + k);
  assert((await f_keys(page, {}, { quiz: { altitude: 'yes' } })).includes('nasal-saline'), 'altitude answer');
  assert((await f_keys(page, {}, f_fc({ hi: 60, lo: 45, pop: 70 }))).includes('rain-jacket'), 'rain forecast');
  assert((await f_keys(page, {}, f_fc({ hi: 45, lo: 30, pop: 0 }))).includes('lip-balm'), 'cold forecast');
  const warmHike = await f_keys(page, {}, Object.assign({ quiz: { outdoors: ['hike'] } }, f_fc({ hi: 75, lo: 55, pop: 0 })));
  const coolHike = await f_keys(page, {}, Object.assign({ quiz: { outdoors: ['hike'] } }, f_fc({ hi: 60, lo: 45, pop: 0 })));
  assert(warmHike.includes('bug-spray') && !coolHike.includes('bug-spray'), 'outside and 70°F+');
  assert((await f_keys(page, {}, { quiz: { outdoors: ['hike'], bugs: 'yes' } })).includes('bug-spray'), 'bugs yes');
  assert(!(await f_keys(page, {}, { quiz: { bugs: 'yes' } })).includes('bug-spray'), 'bugs needs outdoors to count');
});

test('catalog: the owner\'s examples', async ({ page }) => {
  const night = await f_keys(page, {}, { quiz: { drinks: 'once' } });
  assert(night.includes('hydration-packets') && night.includes('pain-reliever'), 'a night of drinking');
  const intl = await f_keys(page, { transport: 'fly' }, { quiz: { intl: 'yes' } });
  for (const k of ['passport', 'plug-adapter', 'passport-copies', 'phone-plan', 'pen']) assert(intl.includes(k), k);
  const red = await f_keys(page, { transport: 'fly' }, { quiz: { flight: 'redeye', tz: 'big' } });
  for (const k of ['earplugs-eye-mask', 'sleep-aid', 'carry-toothbrush', 'compression-socks']) assert(red.includes(k), k);
  const fam = await f_keys(page, { tripType: 'leisure' }, { quiz: { kind: ['event', 'vacation'], who: ['baby'], event: ['funeral'],
    vacation: ['cruise'], outdoors: ['golf'] } });
  for (const k of ['diapers', 'funeral-outfit', 'motion-sickness', 'cruise-lanyard', 'golf-shoes', 'sunscreen'])
    assert(fam.includes(k), k);
});

test('catalog: the open section groups rows under category headings in CATS order', async ({ page }) => {
  await f_open(page, { tripType: 'leisure', transport: 'fly' },
    { quiz: { drinks: 'once', intl: 'yes', outdoors: ['water'], who: ['kids'], downtime: ['read'] } });
  eq(await page.locator('.suggested .f-group').count(), 0, 'collapsed by default');
  const head = (await textOf(page, '.suggested .f-toggle')).trim();
  await page.locator('[data-act="fToggle"]').click();
  const r = await page.evaluate(() => {
    const groups = [...document.querySelectorAll('.suggested .f-group')];
    return { cats: groups.map(g => g.dataset.cat), titles: groups.map(g => g.querySelector('.f-cat').textContent),
      rows: document.querySelectorAll('.suggested .f-row').length, order: Object.keys(CATS),
      mismatched: groups.filter(g => [...g.querySelectorAll('.f-row')].some(li =>
        SUGGESTIONS.find(s => s.key === li.dataset.sug).cat !== g.dataset.cat)).map(g => g.dataset.cat) };
  });
  eq(head, 'Suggested for this trip (' + r.rows + ')', 'count in the heading');
  eq(r.cats, r.order.filter(k => r.cats.includes(k)), 'headings in CATS order');
  assert(r.cats.length >= 5, r.cats.join());
  eq(r.titles, await page.evaluate(cats => cats.map(k => CATS[k]), r.cats));
  eq(r.mismatched, []);
});

// Amendment 5 seam: count(c) scales what a suggestion packs; the row shows it, this trip saves it, every trip saves 1
test('catalog: scaled counts show on the row, are saved for this trip, and every trip saves one', async ({ page }) => {
  const id = await f_open(page, {}, { quiz: { snow: 'ski', skidays: '4' } });
  await page.evaluate(() => { f_ui.open = true; render(); });
  eq((await textOf(page, '[data-sug="ski-socks"] .name .n')).trim(), '4');
  await page.locator('[data-sug="ski-socks"] [data-act="fAdd"]').click();
  await page.locator('[data-sug="ski-socks"] [data-act="fAddSave"][data-arg="trip"]').click();
  const r = await page.evaluate(id => {
    const t = findTrip(id), item = listItems(buildList(t)).find(i => i.id === 'r-ski-socks');
    const u = __trip({ start: '2027-03-02', end: '2027-03-05', transport: 'drive' }, { quiz: { snow: 'board', skidays: '5' } });
    f_addMany(u, ['ski-socks']);
    const v = __trip({ start: '2027-03-02', end: '2027-03-05', transport: 'drive' }, { quiz: { snow: 'both' } });
    const guess = f_count(SUGGESTIONS.find(s => s.key === 'ski-socks'), f_ctx(v, buildList(v)));
    return { extra: t.overlay.extras.map(x => [x.id, x.count]), item: item && item.count,
      many: u.overlay.extras.map(x => [x.id, x.count]), guess, plain: f_count({ key: 'x' }, f_ctx(v, buildList(v))) };
  }, id);
  eq(r.extra, [['r-ski-socks', 4]]);
  eq(r.item, 4, 'the list packs 4');
  eq(r.many, [['r-ski-socks', 5]], 'the quiz results add the count too');
  eq([r.guess, r.plain], [3, 1], 'unanswered days: one a night; no count(c): 1');
  const every = await f_open(page, {}, { quiz: { snow: 'ski', skidays: '3' } });
  await page.evaluate(() => { f_ui.open = true; render(); });
  await page.locator('[data-sug="ski-socks"] [data-act="fAdd"]').click();
  await page.locator('[data-sug="ski-socks"] [data-act="fAddSave"][data-arg="every"]').click();
  eq(await page.evaluate(id => [state.standing.add.map(x => [x.id, x.count]), findTrip(id).standing.add.map(x => x.count),
    listItems(buildList(findTrip(id))).find(i => i.id === 'r-ski-socks').count], every), [[['r-ski-socks', 1]], [1], 3],
    'every trip saves 1; this trip packs 3');
});
// ---- F3 (Amendment 5 G4): snow gear in six groups, per-option unlocks, counts
// keys for a trip with these answers and quiz answers, with the computed counts
const f_snowKeys = (page, ans, quiz) => page.evaluate(([a, q]) => {
  const t = __trip(a, { quiz: q }), list = buildList(t), c = f_ctx(t, list);
  return Object.fromEntries(f_list(t, list).map(s => [s.key, f_count(s, c)]));
}, [Object.assign({}, f_BASE, ans), quiz]);
const f_GROUPS = {
  perDay: ['ski-socks', 'hand-warmers', 'toe-warmers', 'ski-snacks'],
  once: ['thermal-layer', 'mid-layer', 'ski-jacket', 'snow-pants', 'ski-gloves', 'scarf', 'ski-goggles', 'lift-pass',
    'snow-boots', 'lip-balm', 'sunscreen', 'warm-hat'],
  ownBoots: ['boot-bag'], ownGear: ['skis-board', 'ski-wax', 'ski-lock'], skisOwn: ['ski-poles', 'ski-straps'],
  board: ['wrist-guards', 'impact-shorts'], drive: ['ice-scraper', 'traction'], driveOnly: ['winter-car-kit'],
  flyGear: ['padded-ski-bag'], flyBoots: ['boots-carry-on'],
};
const f_has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const f_hasAll = (k, keys, msg) => keys.forEach(x => assert(f_has(k, x), msg + ': missing ' + x));
const f_hasNone = (k, keys, msg) => keys.forEach(x => assert(!f_has(k, x), msg + ': unexpected ' + x));

test('catalog snow: per-day counts follow skidays and the unanswered guess; layers stay few', async ({ page }) => {
  for (const d of ['1', '2', '3', '4', '5']) {
    const k = await f_snowKeys(page, {}, { snow: 'ski', skidays: d });
    for (const x of f_GROUPS.perDay) eq(k[x], +d, x + ' for ' + d + ' days');
    eq(k['thermal-layer'], +d >= 4 ? 2 : 1, 'base layers for ' + d + ' days');
    for (const x of ['mid-layer', 'ski-jacket', 'snow-pants', 'ski-goggles', 'helmet']) eq(k[x], 1, x);
  }
  const guess = await f_snowKeys(page, { end: '2027-03-06' }, { snow: 'board' });   // 4 nights, days unanswered
  for (const x of f_GROUPS.perDay) eq(guess[x], 4, 'guess: ' + x);
  const play = await f_snowKeys(page, {}, { outdoors: ['snow'] });
  eq(play['hand-warmers'], 2, 'snow play: a couple of pairs');
  f_hasNone(play, ['ski-socks', 'toe-warmers', 'lift-pass', 'ski-goggles', 'helmet', 'ski-jacket'], 'snow play is not skiing');
  f_hasAll(play, ['snow-pants', 'ski-gloves', 'snow-boots', 'warm-hat'], 'snow play');
  const none = await f_snowKeys(page, {}, { snow: 'no' });
  f_hasNone(none, [].concat(...Object.values(f_GROUPS)), 'not skiing');
});

test('catalog snow: once per trip, own gear, helmet, snowboard only', async ({ page }) => {
  const rent = await f_snowKeys(page, {}, { snow: 'ski', skigear: 'rent' });
  f_hasAll(rent, f_GROUPS.once.concat(['helmet', 'ski-rental']), 'renting');
  f_hasNone(rent, f_GROUPS.ownBoots.concat(f_GROUPS.ownGear, f_GROUPS.skisOwn, ['ski-boots', 'boot-dryer']), 'renting');
  const all = await f_snowKeys(page, {}, { snow: 'ski', skigear: 'all' });
  assert(!f_has(all, 'helmet') && f_has(all, 'ski-rental'), 'no helmet when renting everything');
  assert(f_has(await f_snowKeys(page, {}, { snow: 'ski' }), 'helmet'), 'helmet with gear unanswered');
  const boots = await f_snowKeys(page, {}, { snow: 'ski', skigear: 'boots', skidays: '3' });
  f_hasAll(boots, f_GROUPS.ownBoots.concat(['ski-boots', 'boot-dryer', 'ski-rental']), 'own boots');
  f_hasNone(boots, f_GROUPS.ownGear.concat(f_GROUPS.skisOwn), 'own boots, rented skis');
  assert(!f_has(await f_snowKeys(page, {}, { snow: 'ski', skigear: 'boots', skidays: '2' }), 'boot-dryer'), 'dryer: 3+ days');
  const own = await f_snowKeys(page, {}, { snow: 'ski', skigear: 'own' });
  f_hasAll(own, f_GROUPS.ownBoots.concat(f_GROUPS.ownGear, f_GROUPS.skisOwn, ['helmet']), 'own skis');
  f_hasNone(own, f_GROUPS.board.concat(['snowboard-tool', 'ski-rental']), 'skiing only');
  const board = await f_snowKeys(page, {}, { snow: 'board', skigear: 'own' });
  f_hasAll(board, f_GROUPS.board.concat(['snowboard-tool', 'skis-board']), 'snowboarding');
  f_hasNone(board, f_GROUPS.skisOwn, 'no poles or ski straps for a board');
  const both = await f_snowKeys(page, {}, { snow: 'both', skigear: 'own' });
  f_hasAll(both, f_GROUPS.board.concat(f_GROUPS.skisOwn), 'both');
  assert(!f_has(await f_snowKeys(page, {}, { snow: 'board', skigear: 'rent' }), 'snowboard-tool'), 'tool: own board');
});

test('catalog snow: driving to the mountain and flying with own gear', async ({ page }) => {
  const drive = await f_snowKeys(page, { transport: 'drive' }, { snow: 'ski', skigear: 'own' });
  f_hasAll(drive, f_GROUPS.drive.concat(f_GROUPS.driveOnly, ['ski-boots']), 'driving');
  f_hasNone(drive, f_GROUPS.flyGear.concat(f_GROUPS.flyBoots, ['ski-rack']), 'driving');
  const flyRide = await f_snowKeys(page, { transport: 'fly' }, { snow: 'ski', skigear: 'own', around: 'rideshare' });
  f_hasAll(flyRide, f_GROUPS.flyGear.concat(f_GROUPS.flyBoots), 'flying with own gear');
  f_hasNone(flyRide, f_GROUPS.drive.concat(f_GROUPS.driveOnly, ['ski-boots', 'ski-rack']), 'flying, no car');
  const flyCar = await f_snowKeys(page, { transport: 'fly' }, { snow: 'board', skigear: 'own', around: 'rental' });
  f_hasAll(flyCar, f_GROUPS.drive.concat(['ski-rack']), 'flying with a rental');
  f_hasNone(flyCar, f_GROUPS.driveOnly, 'no shovel on a plane');
  const flyBoots = await f_snowKeys(page, { transport: 'fly' }, { snow: 'ski', skigear: 'boots' });
  f_hasAll(flyBoots, f_GROUPS.flyBoots, 'boots fly in the cabin');
  f_hasNone(flyBoots, f_GROUPS.flyGear.concat(['ski-rack']), 'no ski bag with rented skis');
  const flyRent = await f_snowKeys(page, { transport: 'fly' }, { snow: 'ski', skigear: 'rent', around: 'rental' });
  f_hasNone(flyRent, f_GROUPS.flyGear.concat(f_GROUPS.flyBoots), 'renting: nothing to fly');
  assert(f_has(flyRent, 'traction'), 'a rental still drives to the mountain');
  const noSki = await f_snowKeys(page, { transport: 'drive' }, { snow: 'no' });
  f_hasNone(noSki, ['traction', 'winter-car-kit', 'ice-scraper'], 'not skiing, not cold');
  assert(await page.evaluate(() => SUGGESTIONS.find(s => s.key === 'boots-carry-on').order[0] === 'carryon'),
    'boots prefer the carry-on');
});

// each option the brief names unlocks an entry (or changes a count) against the same trip without it
test('catalog: every new option unlocks something on its own', async ({ page }) => {
  const r = await page.evaluate(() => {
    const cases = [['health', 'motion'], ['vacation', 'parks', { kind: ['vacation'] }], ['outdoors', 'snow'],
      ['golf', 'own', { outdoors: ['golf'] }], ['golf', 'rent', { outdoors: ['golf'] }], ['home', 'gifts'],
      ['home', 'bottles'], ['kind', 'visit'], ['kind', 'vacation'], ['kind', 'event'], ['pool', 'yes']];
    return cases.filter(([key, o, pre]) => {
      const x = QUIZ.find(y => y.key === key), found = [];
      for (const tripType of Object.keys(TRIP_TYPES)) for (const transport of ['fly', 'drive']) {
        const mk = q => { const t = __trip({ start: '2027-03-02', end: '2027-03-05', tripType, transport }, { quiz: q });
          const l = buildList(t), c = f_ctx(t, l); return Object.fromEntries(f_list(t, l).map(s => [s.key, f_count(s, c)])); };
        const without = mk(Object.assign({}, pre)), with_ = mk(Object.assign({}, pre, { [key]: x.kind === 'one' ? o : [o] }));
        Object.keys(with_).forEach(k => { if (without[k] !== with_[k]) found.push(k); });
      }
      return !found.length;
    }).map(([k, o]) => k + ':' + o);
  });
  eq(r, [], 'options that unlock nothing');
});

// Amendment 6: hideIf names base-list ids or added suggestions; a live one hides the entry
// Amendment 6 (coordinator, at merge): no suggestion repeats a live row under another name
test('catalog: the sun hat waits behind his hat, the wedding outfit behind her dress rows', async ({ page }) => {
  const r = await page.evaluate(() => {
    const keys = t => f_list(t, buildList(t)).map(s => s.key);
    __reset(); __today('2027-01-20');
    const beach = { tripType: 'leisure', start: '2027-06-10', end: '2027-06-14' };
    const him = keys(__trip(beach, { quiz: { sea: 'beach' } }));
    state.profile = 'her';
    const her = keys(__trip(beach, { quiz: { sea: 'beach' } }));
    const wed = q => keys(__trip({ tripType: 'leisure', start: '2027-06-10', end: '2027-06-13' },
      { quiz: Object.assign({ kind: ['event'], event: ['wedding'] }, q) }));
    const out = { him, her, wedNone: wed({}), wedCocktail: wed({ occasion: ['cocktail'] }), wedGown: wed({ occasion: ['gown'] }) };
    state.profile = null;
    return out;
  });
  assert(!r.him.includes('wide-brim-hat'), 'his list already has a hat');
  assert(r.her.includes('wide-brim-hat'), 'her beach trip in mild weather: a sun hat to add');
  assert(r.wedNone.includes('wedding-outfit'), 'a wedding with nothing dressy answered');
  assert(!r.wedCocktail.includes('wedding-outfit') && !r.wedGown.includes('wedding-outfit'), 'her dress row is the outfit');
});

test('catalog: hideIf hides an entry while a named id is live, and every named id exists', async ({ page }) => {
  const r = await page.evaluate(([cal, pinned]) => {
    // Amendment 7: the other tables' ids too, and the kid ids SPEC I6 pins (K2's table may not be merged yet)
    const known = RULES.concat(HER_RULES, MEN_RULES, KID_RULES).map(x => x.id).concat(pinned, SHARED_IDS,
      SUGGESTIONS.map(s => 'r-' + s.key));
    const missing = [];
    SUGGESTIONS.forEach(s => (s.hideIf || []).forEach(id => { if (!known.includes(id)) missing.push(s.key + ':' + id); }));
    const t = __trip(Object.assign({}, cal, { transport: 'fly' })), keys = () => f_list(t, buildList(t)).map(s => s.key);
    const s0 = SUGGESTIONS.find(s => s.key === 'neck-pillow'), keep = s0.hideIf;
    const before = keys().includes('neck-pillow');
    s0.hideIf = ['socks'];
    const hidden = !keys().includes('neck-pillow');
    t.overlay.removed.push('socks');
    const back = keys().includes('neck-pillow');
    s0.hideIf = keep;
    return { missing, before, hidden, back };
  }, [CALIBRATION, cq_KID_IDS]);
  eq(r.missing, [], 'hideIf ids that exist nowhere');
  assert(r.before && r.hidden, 'a live id hides it');
  assert(r.back, 'a removed item is not live');
});

test('catalog: every count(c) is 1 to 30 for every skidays answer', async ({ page }) => {
  const r = await page.evaluate(() => {
    const bad = [];
    for (const days of [undefined, '1', '2', '3', '4', '5']) for (const snow of ['ski', 'board', 'both', 'no'])
      for (const end of ['2027-03-03', '2027-03-05', '2027-03-12']) {
        const q = Object.assign({ snow, outdoors: ['snow'], skigear: 'own' }, days ? { skidays: days } : {});
        const t = __trip({ start: '2027-03-02', end, transport: 'drive' }, { quiz: q }), c = f_ctx(t, buildList(t));
        SUGGESTIONS.filter(s => s.count).forEach(s => {
          const n = s.count(c);
          if (!(Number.isInteger(n) && n >= 1 && n <= 30)) bad.push([s.key, days, snow, end, n].join(' '));
        });
      }
    return bad;
  });
  eq(r, []);
});
// ==== Amendment 6 test block: her catalog (chat HC). Its tests go between these two lines. ====
// prefix hc_. Her profile and About-you answers are set in the page; every trip is fresh from __reset().
const hc_HER_ONLY = ['spare-tights', 'clear-polish', 'fashion-tape', 'dry-shampoo', 'delicates-wash-bag', 'backup-bottoms',
  'golf-skort', 'modest-cover', 'robe', 'hand-cream', 'hydrating-mist', 'shower-cap', 'satin-sleep-cap',
  'dual-voltage-check', 'mini-hair-tools', 'decant-bottles', 'anti-frizz-serum', 'hair-clips', 'hair-towel-wrap',
  'earring-backs'];
const hc_GENERIC = ['sewing-kit', 'water-shoes-or-boots', 'shoe-bag', 'packing-cubes', 'deodorant-wipes',
  'heating-patch', 'shower-shoes', 'luggage-tracker', 'door-stop-alarm', 'personal-alarm', 'lanyard-clip'];
// the nothing-known suggestion keys on his profile at the base commit, for the three calibration variants
const hc_BASE = {
  work: ['sleepwear', 'laundry-bag', 'casual-shoes', 'lint-roller', 'travel-steamer', 'work-badge', 'laptop-adapters',
    'pen-notebook', 'water-bottle', 'car-charger', 'phone-mount', 'hand-sanitizer', 'floss', 'razor', 'band-aids',
    'outlet-sweep', 'stain-pen'],
  leisure: ['sleepwear', 'laundry-bag', 'casual-shoes', 'lint-roller', 'travel-steamer', 'wallet-id', 'water-bottle',
    'neck-pillow', 'hand-sanitizer', 'floss', 'razor', 'band-aids', 'outlet-sweep', 'pen', 'gum', 'stain-pen'],
  both: ['sleepwear', 'laundry-bag', 'casual-shoes', 'lint-roller', 'travel-steamer', 'work-badge', 'wallet-id',
    'laptop-adapters', 'pen-notebook', 'water-bottle', 'neck-pillow', 'hand-sanitizer', 'floss', 'razor', 'band-aids',
    'outlet-sweep', 'luggage-tag', 'gum', 'stain-pen'],
};
// each case: key, her-only?, trip answers (a), quiz answers (q), About-you answers (me), and what turns it off (off*)
const hc_Y = { start: '2027-03-02', end: '2027-03-06', workoutsThere: 0, transport: 'fly', bags: ['carryon'] };   // 4 nights
const hc_CASES = [
  { key: 'spare-tights', her: 1, q: { workwear: 'suit' }, offQ: {} },
  { key: 'spare-tights', her: 1, a: { dressNights: ['business'] }, offA: { end: '2027-03-04' } },
  { key: 'clear-polish', her: 1, q: { workwear: 'suit' }, offQ: {} },
  { key: 'fashion-tape', her: 1, q: { occasion: ['cocktail'] }, offQ: { occasion: ['none'] } },
  { key: 'fashion-tape', her: 1, a: { tripType: 'leisure' }, q: { kind: ['event'], event: ['wedding'] }, offQ: {} },
  { key: 'sewing-kit', q: { sea: 'cruise' }, offQ: { sea: 'no' } },
  { key: 'dry-shampoo', her: 1, q: { flight: 'redeye' }, offQ: { flight: 'short' } },
  { key: 'dry-shampoo', her: 1, a: { workoutsThere: 2 }, offA: { workoutsThere: 0 } },
  { key: 'delicates-wash-bag', her: 1, q: { laundry: 'yes' }, offQ: { laundry: 'no' } },
  { key: 'backup-bottoms', her: 1, q: { period: 'likely' }, offQ: { period: 'no' } },
  { key: 'backup-bottoms', her: 1, q: { period: 'maybe' }, offQ: {} },
  { key: 'backup-bottoms', her: 1, q: { flight: 'long' }, offQ: { flight: 'short' } },
  { key: 'golf-skort', her: 1, q: { outdoors: ['golf'] }, offQ: { outdoors: ['hike'] } },
  { key: 'modest-cover', her: 1, a: { tripType: 'leisure' }, q: { intl: 'yes', kind: ['vacation'], vacation: ['city'] },
    offQ: { intl: 'no', kind: ['vacation'], vacation: ['city'] } },
  { key: 'robe', her: 1, q: { stay: 'friends' }, offQ: { stay: 'hotel' } },
  { key: 'water-shoes-or-boots', a: { weather: ['rain'] }, q: { around: 'transit' }, offQ: { around: 'rental' } },
  { key: 'shoe-bag', q: { outdoors: ['hike'] }, offQ: { outdoors: ['water'] } },
  { key: 'packing-cubes', offA: { end: '2027-03-04' } },
  { key: 'hand-cream', her: 1, a: { weather: ['cold'] }, offA: { weather: [] } },
  { key: 'hydrating-mist', her: 1, q: { tz: 'big' }, offQ: { tz: 'some' } },
  { key: 'deodorant-wipes', q: { around: 'transit' }, offQ: { around: 'rental' } },
  { key: 'shower-cap', her: 1, q: { pool: 'yes' }, offQ: { pool: 'no' } },
  { key: 'satin-sleep-cap', her: 1, me: { me_hair_care: ['long'] }, offMe: { me_hair_care: ['shampoo'] } },
  { key: 'satin-sleep-cap', her: 1, me: { me_hair_care: ['leavein'] }, offA: { end: '2027-03-04' } },
  { key: 'dual-voltage-check', her: 1, me: { me_hair_tools: ['straight'] }, q: { intl: 'yes' }, offQ: { intl: 'no' } },
  { key: 'mini-hair-tools', her: 1, me: { me_hair_tools: ['curl'] }, offA: { bags: ['checked'] } },
  { key: 'decant-bottles', her: 1, me: { me_skin: 'full' }, offMe: { me_skin: 'basic' } },
  { key: 'anti-frizz-serum', her: 1, a: { weather: ['rain'] }, offA: { weather: [] } },
  { key: 'hair-clips', her: 1, a: { weather: ['hot'] }, offA: { weather: [] } },
  { key: 'hair-towel-wrap', her: 1, me: { me_hair_care: ['long'] }, q: { pool: 'yes' }, offMe: { me_hair_care: ['style'] } },
  { key: 'earring-backs', her: 1, me: { me_jewelry: 'everyday' }, offMe: { me_jewelry: 'none' } },
  { key: 'heating-patch', q: { flight: 'long' }, offQ: { flight: 'short' } },
  { key: 'shower-shoes', a: { workoutsThere: 1 }, q: { fitness: ['gym'] }, offQ: { fitness: ['swim'] } },
  { key: 'luggage-tracker', a: { bags: ['checked'] }, q: { flight: 'long' }, offA: { bags: ['carryon'] } },
  { key: 'door-stop-alarm', a: { tripType: 'leisure' }, q: { who: ['alone'], stay: 'hotel' }, offQ: { who: ['alone'], stay: 'friends' } },
  { key: 'personal-alarm', a: { tripType: 'leisure' }, q: { who: ['alone'] }, offQ: { who: ['partner'] } },
  { key: 'lanyard-clip', q: { work: ['conference'] }, offQ: { work: ['office'] } },
];
const hc_uniq = xs => xs.filter((x, i) => xs.indexOf(x) === i).sort();
const hc_CAL = { start: '2027-01-30', end: '2027-02-02', workDays: 3, workoutsThere: 3, leaveDayWorkout: true,
  dressNights: ['business'], transport: 'drive', weather: [], bags: ['carryon', 'backpack'] };
const hc_VARIANTS = { work: {}, leisure: { tripType: 'leisure', transport: 'fly' },
  both: { tripType: 'both', transport: 'fly', bags: ['checked', 'backpack'] } };

test('her catalog: his nothing-known suggestions are exactly what they were; her-only entries never show on his profile', async ({ page }) => {
  const r = await page.evaluate(([cal, variants, her, cases]) => {
    const keys = {}, leaks = [];
    Object.keys(variants).forEach(k => {
      __reset(); state.profile = null;
      const t = __trip(Object.assign({}, cal, variants[k]));
      keys[k] = f_list(t, buildList(t)).map(s => s.key);
    });
    // every her-only entry: with the answers that show it on her list, it stays away on his
    cases.forEach(cs => {
      if (!cs.her) return;
      __reset(); state.profile = null; state.me = cs.me || {};
      const t = __trip(Object.assign({}, cs.base, cs.a || {}), { quiz: cs.q || {} });
      if (f_list(t, buildList(t)).some(s => s.key === cs.key)) leaks.push(cs.key);
    });
    return { keys, leaks };
  }, [hc_CAL, hc_VARIANTS, hc_HER_ONLY, hc_CASES.map(c => Object.assign({ base: hc_Y }, c))]);
  eq(r.keys, hc_BASE);
  eq(r.leaks, []);
});

test('her catalog: each entry shows for its trigger and hides without it', async ({ page }) => {
  const r = await page.evaluate(([cases, herOnly, generic]) => {
    const bad = [], seen = new Set();
    const shows = (her, key, a, q, me) => {
      __reset(); state.profile = her ? 'her' : null; state.me = me || {};
      const t = __trip(a, { quiz: q });
      return f_list(t, buildList(t)).some(s => s.key === key);
    };
    cases.forEach(cs => {
      seen.add(cs.key);
      const a = Object.assign({}, cs.base, cs.a || {}), q = cs.q || {}, me = cs.me || {};
      if (!shows(true, cs.key, a, q, me)) bad.push(cs.key + ': should show for her');
      const offA = Object.assign({}, a, cs.offA || {}), offQ = cs.offA && !cs.offQ ? q : cs.offQ || {};
      if (shows(true, cs.key, offA, offQ, cs.offMe || (cs.offA && !cs.offMe ? me : {})))
        bad.push(cs.key + ': should hide without its trigger');
      if (!cs.her && !shows(false, cs.key, a, q, {})) bad.push(cs.key + ': generic, should show on his');
    });
    herOnly.concat(generic).forEach(k => { if (!seen.has(k)) bad.push(k + ': no case'); });
    return bad;
  }, [hc_CASES.map(c => Object.assign({ base: hc_Y }, c)), hc_HER_ONLY, hc_GENERIC]);
  eq(r, []);
});

test('her catalog: nothing known keeps her list short; About you answered stays short and applies to no trip alone', async ({ page }) => {
  const r = await page.evaluate(([cal, variants]) => {
    const tripGated = ['passport', 'pen', 'water-bottle', 'car-charger', 'phone-mount', 'neck-pillow', 'gum', 'stain-pen',
      'dry-shampoo', 'travel-steamer'];   // dry-shampoo also shows on a Business trip with workouts (a trip answer)
    const quizGated = SUGGESTIONS.filter(s => s.quiz && !tripGated.includes(s.key)).map(s => s.key);
    const out = { nothing: {}, me: {}, worst: 0, gated: [] };
    Object.keys(variants).forEach(k => {
      __reset(); state.profile = 'her'; state.me = {};
      const t = __trip(Object.assign({}, cal, variants[k])), ks = f_list(t, buildList(t)).map(s => s.key);
      out.nothing[k] = ks.length;
      out.gated = out.gated.concat(ks.filter(x => quizGated.includes(x)));
      // About you: every question set, each option on its own, then everything at once
      const meQs = QUIZ.filter(x => x.part === 'me'), sets = [];
      meQs.forEach(x => Object.keys(x.options).forEach(o => {
        const all = {}; meQs.forEach(y => { all[y.key] = y.kind === 'one' ? Object.keys(y.options)[0] : [Object.keys(y.options)[0]]; });
        all[x.key] = x.kind === 'one' ? o : [o]; sets.push(all);
      }));
      const every = {}; meQs.forEach(y => { every[y.key] = y.kind === 'one' ? Object.keys(y.options).slice(-2)[0] :
        Object.keys(y.options).filter(o => y.only ? !y.only.includes(o) : true); });
      sets.push(every);
      sets.forEach(me => {
        __reset(); state.profile = 'her'; state.me = me;
        const t2 = __trip(Object.assign({}, cal, variants[k])), ks2 = f_list(t2, buildList(t2)).map(s => s.key);
        out.worst = Math.max(out.worst, ks2.length);
        // a drive of 3 nights: About-you answers alone add only entries with a trip gate (a Business night)
        if (k === 'work') out.extra = (out.extra || []).concat(ks2.filter(x => !ks.includes(x)));
      });
    });
    state.profile = null; state.me = {};
    return out;
  }, [hc_CAL, hc_VARIANTS]);
  Object.keys(r.nothing).forEach(k => assert(r.nothing[k] <= 25, 'her ' + k + ' nothing known: ' + r.nothing[k]));
  assert(r.worst <= 25, 'About you answered: ' + r.worst);
  eq(r.gated, [], 'no quiz-gated entry with nothing known');
  eq(hc_uniq(r.extra), ['earring-backs'], 'About you alone, on a short drive');
});

test('her catalog: hideIf works with the real her list', async ({ page }) => {
  const r = await page.evaluate(() => {
    const out = {};
    // [entry key, her rule id, trip answers/quiz/me that show both]
    [['hand-cream', 'hand-cream', { weather: ['cold'] }], ['heating-patch', 'heat-patch', { transport: 'fly' }, { flight: 'long' }],
      ['hair-clips', 'claw-clips', { weather: ['hot'] }]].forEach(([key, id, a, q]) => {
      __reset(); state.profile = 'her'; state.me = {};
      const row = HER_RULES.find(x => x.id === id), saved = { name: row.name, count: row.count };
      const list = () => { const t = __trip(Object.assign({ start: '2027-03-02', end: '2027-03-05' }, a), { quiz: q || {} });
        return f_list(t, buildList(t)).some(s => s.key === key); };
      out[key + ' before'] = list();
      // make the row live under a name that does not match, so only hideIf can hide the entry
      row.name = 'Zzz test row'; row.count = () => 1;
      out[key + ' live'] = list();
      row.name = saved.name; row.count = saved.count;
    });
    return out;
  });
  Object.keys(r).forEach(k => assert(k.endsWith('live') ? r[k] === false : r[k] === true, k + ' = ' + r[k]));
});

test('her catalog: pain-reliever and eye-drops extensions', async ({ page }) => {
  const r = await page.evaluate(() => {
    const has = (her, key, a, q, me) => { __reset(); state.profile = her ? 'her' : null; state.me = me || {};
      const t = __trip(Object.assign({ start: '2027-03-02', end: '2027-03-05', transport: 'drive' }, a), { quiz: q || {} });
      return f_list(t, buildList(t)).some(s => s.key === key); };
    return {
      painLikely: has(true, 'pain-reliever', {}, { period: 'likely' }), painMaybe: has(true, 'pain-reliever', {}, { period: 'maybe' }),
      painNo: has(true, 'pain-reliever', {}, { period: 'no' }), painHim: has(false, 'pain-reliever', {}, { period: 'likely' }),
      eyeContacts: has(true, 'eye-drops', { transport: 'fly' }, {}, { me_vision: 'contacts' }),
      eyeBoth: has(true, 'eye-drops', { transport: 'fly' }, {}, { me_vision: 'both' }),
      eyeGlasses: has(true, 'eye-drops', { transport: 'fly' }, {}, { me_vision: 'glasses' }),
      eyeDrive: has(true, 'eye-drops', { transport: 'drive' }, {}, { me_vision: 'contacts' }),
      eyeLong: has(false, 'eye-drops', { transport: 'fly' }, { flight: 'long' }),
    };
  });
  eq(r, { painLikely: true, painMaybe: true, painNo: false, painHim: false, eyeContacts: true, eyeBoth: true,
    eyeGlasses: false, eyeDrive: false, eyeLong: true });
});
// ==== end her catalog tests ====
// ==== Amendment 6 test block: beach and cruise (chat BC). Its tests go between these two lines. ====
// keys and counts for a trip of n nights (leisure, drive unless told otherwise) with these quiz answers
const bc_end = n => '2027-03-' + String(2 + n).padStart(2, '0');
const bc_keys = (page, n, quiz, ans) => f_snowKeys(page, Object.assign({ tripType: 'leisure', end: bc_end(n) }, ans || {}), quiz);
const bc_has = (k, keys, msg) => keys.forEach(x => assert(f_has(k, x), msg + ': missing ' + x));
const bc_not = (k, keys, msg) => keys.forEach(x => assert(!f_has(k, x), msg + ': unexpected ' + x));

test('beach and cruise: counts follow the days, the nights and their unanswered guesses', async ({ page }) => {
  // beach: swimsuits min(3, ceil(days / 2) + 1), sunscreen min(3, ceil(days / 3)), cover-ups min(2, ceil(days / 3))
  const row = k => [k['swimsuit'], k['sunscreen'], k['cover-up']];
  eq(row(await bc_keys(page, 5, { sea: 'beach', beachdays: '4' })), [3, 2, 2], '4 beach days');
  eq(row(await bc_keys(page, 5, { sea: 'beach', beachdays: '1' })), [2, 1, 1], '1 beach day');
  eq(row(await bc_keys(page, 9, { sea: 'beach', beachdays: '5' })), [3, 2, 2], '5+ beach days');
  eq(row(await bc_keys(page, 5, { sea: 'beach' })), [3, 2, 2], 'unanswered: a day a night (5)');
  eq(row(await bc_keys(page, 3, { sea: 'beach' })), [3, 1, 1], 'unanswered, 3 nights');
  eq(row(await bc_keys(page, 1, { sea: 'beach' })), [2, 1, 1], 'unanswered, a one-night trip is one day');
  // cruise: swimsuits min(3, ceil(nights / 3) + 1), sunscreen min(3, ceil(nights / 4)); formal nights his only
  const cr = await bc_keys(page, 7, { sea: 'cruise', portdays: '4', formal: 'two', cabin: 'inside',
    excursions: ['snorkel', 'tour'], embark: 'same' }, { transport: 'fly', bags: ['checked', 'carryon'] });
  eq([cr['swimsuit'], cr['sunscreen'], cr['formal-night']], [3, 2, 2], 'a 7-night cruise: three suits at most');
  const cb = await bc_keys(page, 7, { sea: 'cruise', embark: 'before' }, { transport: 'fly' });
  eq([cb['swimsuit'], cb['formal-night']], [3, 2], 'day before: the same suits; unanswered formal on 7 nights is 2');
  eq((await bc_keys(page, 3, { sea: 'cruise' }))['formal-night'], 1, 'unanswered formal on 3 nights is 1');
  eq((await bc_keys(page, 4, { sea: 'cruise', formal: 'one' }))['formal-night'], 1);
  const none = await bc_keys(page, 4, { sea: 'cruise', formal: 'none' });
  bc_not(none, ['formal-night'], 'formal none');
  bc_has(none, ['smart-casual-dinner'], 'formal none');
  // both: the larger of the two
  const both = await bc_keys(page, 7, { sea: 'both', beachdays: '1' });
  eq([both['swimsuit'], both['sunscreen']], [3, 2], 'both: the cruise nights win');
  // ports: unanswered days = max(1, nights - 2) decide the watch and the crossbody bag
  bc_has(await bc_keys(page, 7, { sea: 'cruise' }), ['ship-time-watch', 'crossbody-zip'], '7 nights, 5 port days');
  bc_not(await bc_keys(page, 3, { sea: 'cruise' }), ['ship-time-watch', 'crossbody-zip'], '3 nights, 1 port day');
  bc_has(await bc_keys(page, 3, { sea: 'cruise', portdays: '2' }), ['ship-time-watch', 'crossbody-zip'], '2 port days');
  bc_not(await bc_keys(page, 7, { sea: 'cruise', portdays: '1' }), ['ship-time-watch'], '1 port day');
  const sea = k => 'book' in k;
  assert(sea(await bc_keys(page, 7, { sea: 'cruise', portdays: '4' })), 'sea days: a book');
  assert(!sea(await bc_keys(page, 3, { sea: 'cruise', portdays: '3' })), 'no sea days at all: no book');
});

test('beach and cruise: resort or public beach, and what you do there', async ({ page }) => {
  const resort = await bc_keys(page, 4, { sea: 'beach', beachsetup: 'resort' });
  bc_not(resort, ['beach-towel', 'beach-chairs', 'beach-umbrella', 'beach-mat', 'cooler-bag'], 'resort');
  const pub = await bc_keys(page, 4, { sea: 'beach', beachsetup: 'public' });
  bc_has(pub, ['beach-towel', 'beach-chairs', 'beach-umbrella', 'beach-mat', 'cooler-bag'], 'public');
  const act = (o, setup) => bc_keys(page, 4, { sea: 'beach', beachsetup: setup || 'resort', beachact: o });
  const sn = await act(['snorkel']);
  bc_has(sn, ['snorkel-set', 'water-shoes', 'reef-safe-sunscreen', 'uv-shirt'], 'snorkel');
  bc_not(sn, ['beach-games', 'dry-bag'], 'snorkel');
  for (const o of ['paddle', 'surf']) {
    const k = await act([o]);
    bc_has(k, ['uv-shirt', 'water-shoes', 'dry-bag', 'sunscreen-stick'], o);
    bc_not(k, ['snorkel-set'], o);
  }
  const boat = await act(['boat']);
  bc_has(boat, ['water-shoes', 'dry-bag', 'cooler-bag', 'acupressure-bands', 'beach-towel'], 'a boat day');
  bc_not(boat, ['beach-chairs'], 'a boat day on a resort beach');
  bc_has(await act(['games']), ['beach-games'], 'games');
  assert(f_has(await act(['none']), 'book'), 'just relax: a book');
  bc_not(await act(['games']), ['book', 'water-shoes'], 'games alone');
  bc_has(await bc_keys(page, 4, { sea: 'beach' }), ['sunglasses-sun', 'zip-bags', 'beach-evening-layer',
    'swimsuit-bag', 'lip-balm', 'water-bottle'], 'every beach trip');
  // unanswered setup: the towel stays (it could be a public beach); reef-safe replaces the plain bottle once added
  bc_has(await bc_keys(page, 4, { sea: 'beach' }), ['beach-towel', 'sunscreen'], 'setup unanswered');
});

test('beach and cruise: ports, excursions, cabin and boarding day', async ({ page }) => {
  const ex = o => bc_keys(page, 5, { sea: 'cruise', excursions: o });
  const sn = await ex(['snorkel']);
  bc_has(sn, ['snorkel-set', 'water-shoes', 'dry-bag', 'reef-safe-sunscreen', 'uv-shirt', 'excursion-tickets', 'beach-towel'], 'snorkel');
  const beach = await ex(['beach']);
  bc_has(beach, ['beach-towel', 'water-shoes', 'excursion-tickets'], 'a beach day');
  bc_not(beach, ['snorkel-set', 'dry-bag'], 'a beach day');
  const hike = await ex(['hike']);
  bc_has(hike, ['hiking-shoes', 'day-pack', 'excursion-tickets'], 'hike');
  const tour = await ex(['tour']);
  bc_has(tour, ['crossbody-zip', 'walking-shoes', 'excursion-tickets'], 'tour');
  const boat = await ex(['boat']);
  bc_has(boat, ['acupressure-bands', 'dry-bag', 'uv-shirt', 'water-shoes', 'excursion-tickets'], 'boat');
  const none = await ex(['none']);
  bc_not(none, ['excursion-tickets', 'hiking-shoes', 'snorkel-set', 'dry-bag'], 'just walk around');
  bc_has(none, ['crossbody-zip'], 'just walk around: hands free');
  bc_has(none, ['day-pack', 'walking-shoes', 'cabin-power-strip', 'boarding-docs', 'magnetic-hooks', 'deck-layer'], 'any cruise');
  // cabin
  const inside = await bc_keys(page, 5, { sea: 'cruise', cabin: 'inside' });
  bc_has(inside, ['night-light', 'earplugs-eye-mask'], 'inside cabin');
  bc_not(inside, ['binoculars'], 'inside cabin');
  const win = await bc_keys(page, 5, { sea: 'cruise', cabin: 'window' });
  bc_has(win, ['binoculars'], 'window');
  bc_not(win, ['night-light', 'earplugs-eye-mask'], 'window');
  // boarding day (flying only)
  const fly = { transport: 'fly' };
  const same = await bc_keys(page, 5, { sea: 'cruise', embark: 'same' }, fly);
  const before = await bc_keys(page, 5, { sea: 'cruise', embark: 'before' }, fly);
  const unk = await bc_keys(page, 5, { sea: 'cruise' }, fly);
  bc_has(same, ['carryon-change', 'boarding-docs'], 'same day');
  bc_has(before, ['carryon-change'], 'the day before');
  bc_not(unk, ['carryon-change'], 'unanswered');
  eq(same['swimsuit'], before['swimsuit'], 'same day: no extra suit (one rides in the carry-on)');
  // a made-up item in the kit makes the prescription labels row show on a cruise, flying or not
  const t = await page.evaluate(() => {
    const t = __trip({ start: '2027-03-02', end: '2027-03-07', transport: 'drive', tripType: 'leisure' },
      { quiz: { sea: 'cruise' }, overlay: { counts: {}, removed: [], extras: [{ id: 'x-kit', name: 'Allergy spray', bag: 'backpack',
        count: 1, kit: 'meds' }] } });
    return f_list(t, buildList(t)).map(s => s.key);
  });
  assert(t.includes('prescription-labels'), 'labels on a cruise');
});

test('beach and cruise: ships hide the power strip and steamer; beach items show on any trip type', async ({ page }) => {
  const conf = { work: ['conference'] }, biz = { dressNights: ['business'] };
  const land = await f_snowKeys(page, Object.assign({}, f_BASE, biz), conf);
  bc_has(land, ['power-strip', 'travel-steamer'], 'no ship');
  bc_not(land, ['cabin-power-strip'], 'no ship');
  const ship = await f_snowKeys(page, Object.assign({}, f_BASE, biz), Object.assign({ sea: 'cruise' }, conf));
  bc_not(ship, ['power-strip', 'travel-steamer'], 'on a ship');
  bc_has(ship, ['cabin-power-strip', 'wrinkle-spray'], 'on a ship');
  // a Business trip that answers only "beach": the beach items still show
  const b = await f_snowKeys(page, Object.assign({}, f_BASE), { sea: 'beach' });
  bc_has(b, ['swimsuit', 'sunscreen', 'cover-up', 'sunglasses-sun', 'flip-flops', 'phone-pouch'],
    'Business beach trip');
  eq([b['swimsuit'], b['sunscreen']], [3, 1], 'three nights');
  // "no" and unanswered change nothing
  const base = await f_snowKeys(page, f_BASE, {});
  eq(await f_snowKeys(page, f_BASE, { sea: 'no' }), base, 'sea: no');
  // her base rows hide the hat, sunglasses, layers and crossbody bag
  const her = await page.evaluate(() => {
    state.profile = 'her';
    const t = __trip({ start: '2027-03-02', end: '2027-03-09', transport: 'drive', tripType: 'leisure' },
      { quiz: { sea: 'cruise', formal: 'none' } });
    const keys = f_list(t, buildList(t)).map(s => s.key);
    state.profile = null;
    return keys;
  });
  bc_not(Object.fromEntries(her.map(k => [k, 1])), ['crossbody-zip', 'deck-layer', 'formal-night'], 'her profile');
});

test('beach and cruise: calibration trip is unchanged and stays short', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const out = {};
    [['work', cal], ['both', Object.assign({}, cal, { tripType: 'both', transport: 'fly', bags: ['checked', 'backpack'] })]]
      .forEach(([k, a]) => { const t = __trip(a); out[k] = f_list(t, buildList(t)).map(s => s.key); });
    return out;
  }, CALIBRATION);
  const sea = ['sarong', 'zip-bags', 'wide-brim-hat', 'sunglasses-sun', 'carryon-change', 'boarding-docs', 'water-shoes',
    'beach-evening-layer', 'deck-layer', 'magnetic-hooks', 'wrinkle-spray', 'cabin-power-strip', 'swimsuit-bag', 'anti-itch'];
  eq(r.work.filter(k => sea.includes(k)), [], 'nothing from the sea answers on the calibration trip');
  eq(r.both.filter(k => sea.includes(k)), [], 'nor on Both');
  assert(r.work.length === 17, 'calibration still shows 17, got ' + r.work.length);
  assert(r.both.length <= 25, 'Both shows at most 25, got ' + r.both.length);
});

test('beach and cruise: every option of every follow-up unlocks something, and every count stays 1 to 30', async ({ page }) => {
  const FOLLOW = { beachdays: 'beach', beachsetup: 'beach', beachact: 'beach', portdays: 'cruise', excursions: 'cruise',
    cabin: 'cruise', formal: 'cruise', embark: 'cruise' };
  // neutral on its own: a window cabin only opens binoculars (checked below); the rest must change keys or counts
  const r = await page.evaluate(FOLLOW => {
    const out = { dead: [], bad: [] };
    const snap = (nights, quiz, fly) => {
      const t = __trip({ start: '2027-03-02', end: '2027-03-' + String(2 + nights).padStart(2, '0'), transport: fly ? 'fly' : 'drive',
        tripType: 'leisure', dressNights: [], weather: [], workoutsThere: 0, bags: ['carryon', 'backpack'] }, { quiz });
      const list = buildList(t), c = f_ctx(t, list);
      return JSON.stringify(f_list(t, list).map(s => [s.key, f_count(s, c)]));
    };
    for (const [key, sea] of Object.entries(FOLLOW)) {
      const x = QUIZ.find(y => y.key === key);
      for (const o of Object.keys(x.options)) for (const fly of [false, true]) {
        const val = x.kind === 'one' ? o : [o];
        // against two trip lengths, so a digit equal to the unanswered guess still shows its other effects
        const differs = [3, 7].some(n => snap(n, { sea, [key]: val }, fly) !== snap(n, { sea }, fly));
        if (!differs && (key !== 'embark' || fly)) out.dead.push(key + ':' + o + (fly ? ' fly' : ''));
      }
    }
    // every count(c) is 1 to 30 for every answer and trip length
    const counted = SUGGESTIONS.filter(s => s.count);
    for (const n of [1, 2, 3, 6, 7, 10, 14]) for (const sea of ['beach', 'cruise', 'both', 'no']) for (const d of [undefined, '1', '5'])
      for (const f of [undefined, 'none', 'one', 'two']) for (const e of [undefined, 'same']) {
        const q = { sea, beachdays: d, portdays: d, formal: f, embark: e };
        Object.keys(q).forEach(k => q[k] === undefined && delete q[k]);
        const t = migrateTrip({ id: 'bc', start: '2027-03-02', end: '2027-03-' + String(2 + n).padStart(2, '0'), quiz: q,
          answers: { transport: 'fly', tripType: 'leisure' } });
        const c = f_ctx(t, buildList(t));
        counted.forEach(s => { if (!s.when(c)) return; const v = s.count(c);   // a hidden entry's count is never used
          if (!(Number.isInteger(v) && v >= 1 && v <= 30)) out.bad.push([s.key, n, JSON.stringify(q), v].join(' ')); });
      }
    return out;
  }, FOLLOW);
  // resort and a window cabin are the neutral options the brief allows; they still change the list
  eq(r.dead, [], 'options that change no suggestion and no count');
  eq(r.bad, [], 'counts outside 1 to 30');
});
// ==== end beach and cruise tests ====
// ==== Amendment 7 test block: family catalog (chat C7). Its tests go between these two lines. ====
// prefix cq_. Made-up people only. A trip is built through __trip, then people join through partyJoin.
const cq_KID_IDS = ['k-bb-diapers', 'k-td-underwear', 'k-ch-entertain', 'k-bb-sleepers', 'k-td-spare', 'k-ch-spare',
  'k-sh-firstaid', 'k-sh-wipes', 'k-sh-ointment', 'k-sh-laundry', 'k-sh-diaper-bag'];
const cq_TRIP = { start: '2027-03-02', end: '2027-03-07', tripType: 'leisure', transport: 'fly', dressNights: [],
  weather: [], workoutsThere: 0, bags: ['carryon', 'backpack'] };
// in-page: a trip with these kids/adults on it; returns { t }. kinds: [{ kind, age?, me? }]
const cq_MAKE = `(function (ans, kinds, quiz) {
  __reset(); __today('2027-01-20');
  const t = __trip(ans, { quiz: quiz || {} });
  kinds.forEach((k, i) => partyJoin(t, personAdd(Object.assign({ name: 'Person ' + (i + 1) }, k)).id));
  return t;
})`;
// Amendment 8 (T2): every key suggested anywhere on the trip: You, plus each person's tab (kid entries sit on the kids' tabs)
const cq_keys = (page, ans, kinds, quiz) => page.evaluate(([mk, a, k, q]) => {
  const t = eval(mk)(a, k, q), out = new Set();
  tripTabs(t).filter(x => x !== 'shared').forEach(tab => f_list(t, buildList(t, tab), tab).forEach(s => out.add(s.key)));
  return [...out];
}, [cq_MAKE, Object.assign({}, cq_TRIP, ans), kinds || [], quiz || {}]);
const cq_ADULT = { kind: 'him' }, cq_BABY = { kind: 'kid', age: 'baby' }, cq_TOD = { kind: 'kid', age: 'toddler' },
  cq_CHILD = { kind: 'kid', age: 'child' }, cq_TEEN = { kind: 'kid', age: 'teen' };

test('cq: who is derived from the party on every trip type and its question is hidden', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const out = {};
    const mixes = { adult: [{ kind: 'him' }], her: [{ kind: 'her' }], baby: [{ kind: 'kid', age: 'baby' }],
      toddler: [{ kind: 'kid', age: 'toddler' }], child: [{ kind: 'kid', age: 'child' }], teen: [{ kind: 'kid', age: 'teen' }],
      all: [{ kind: 'him' }, { kind: 'kid', age: 'toddler' }, { kind: 'kid', age: 'child' }], none: [] };
    for (const tripType of ['leisure', 'work', 'both']) for (const [k, kinds] of Object.entries(mixes)) {
      // a saved who answer must not count while there is a party
      const t = eval(mk)(Object.assign({}, cal, { tripType }), kinds, { who: ['alone'] });
      out[tripType + ':' + k] = [q_answers(t).who || null, q_visible(t).some(x => x.key === 'who')];
    }
    return out;
  }, [cq_MAKE, cq_TRIP]);
  const want = { adult: ['partner'], her: ['partner'], baby: ['baby'], toddler: ['baby'], child: ['kids'], teen: ['kids'],
    all: ['partner', 'kids', 'baby'] };
  for (const type of ['leisure', 'work', 'both']) {
    for (const [k, w] of Object.entries(want)) eq(r[type + ':' + k], [w, false], type + ' ' + k);
    // no party: Business never asked it, Leisure and Both ask as today, and the saved answer counts
    eq(r[type + ':none'], [type === 'work' ? null : ['alone'], type !== 'work'], type + ' with nobody');
  }
});

test('cq: the party summary is kinds, bands and counted kd_ answers, never names', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(cal, [{ kind: 'kid', age: 'toddler', me: { kd_naps: 'yes', kd_carseat: 'no', kd_diapers: 'yes', kd_bogus: 'x' } },
      { kind: 'kid', age: 'child', me: { kd_naps: 'yes', kd_carseat: 'yes' } }, { kind: 'him' }]);
    return JSON.stringify(f_ctx(t, buildList(t)).party);
  }, [cq_MAKE, cq_TRIP]);
  const p = JSON.parse(r);
  eq(p.map(x => [x.kind, x.age]), [['kid', 'toddler'], ['kid', 'child'], ['him', null]]);
  eq(p[0].q, { kd_diapers: 'yes', kd_naps: 'yes', kd_carseat: 'no' }, 'a toddler: counted answers only');
  eq(p[1].q, { kd_carseat: 'yes' }, 'a child: only the car seat question counts');
  assert(!r.includes('Person'), 'no names in the context');
});

test('cq: shared Add lands on Shared with a party and on You without one; first aid never enters the meds kit', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const add = (id, arg) => ACTIONS.fAddSave({ dataset: { id, arg } });
    const rows = (t, tab) => listItems(buildList(t, tab)).map(i => i.id + ':' + (i.kit || ''));
    // with a party
    let t = eval(mk)(cal, [{ kind: 'kid', age: 'baby' }]); go('trip', t.id);
    add('night-light', 'trip'); add('thermometer', 'trip'); add('first-aid', 'every'); add('lip-balm', 'trip');
    const withParty = { me: rows(t, 'me'), shared: rows(t, 'shared'), ownerMeds: t.overlay.extras.map(e => e.id),
      stdAdd: state.standing.add.map(o => o.id), tripStd: t.standing.add.map(o => o.id),
      kitMeds: buildList(t, 'shared').groups.filter(g => g.key === 'meds').map(g => g.items.map(i => i.id)),
      many: f_addMany(t, ['white-noise', 'lip-balm', 'sunscreen']), sharedExtras: t.shared.overlay.extras.map(e => e.id) };
    // no party: exactly as today
    t = eval(mk)(cal, []); go('trip', t.id);
    add('night-light', 'trip'); add('thermometer', 'trip');
    const none = { me: rows(t, 'me'), extras: t.overlay.extras.map(e => e.id), shared: t.shared || null };
    return { withParty, none };
  }, [cq_MAKE, cq_TRIP]);
  const w = r.withParty;
  assert(w.shared.includes('r-night-light:') && w.shared.includes('r-thermometer:meds') && w.shared.includes('r-first-aid:meds'),
    'shared entries on Shared: ' + w.shared);
  assert(!w.me.some(x => /night-light|thermometer|first-aid/.test(x)), 'not on the owner: ' + w.me);
  eq(w.ownerMeds, ['r-lip-balm'], 'only the non-shared entry went to the owner');
  assert(w.kitMeds.length === 1 && w.kitMeds[0].includes('r-thermometer'), 'first aid sits in Shared\'s own kit group');
  eq(w.stdAdd, [], 'with a party a shared Add is this trip only: no standing copy for the owner\'s later trips');
  eq(w.tripStd, [], 'but not this trip\'s snapshot (that would repeat the row on the owner)');
  assert(w.many === 2 && w.sharedExtras.includes('r-white-noise') && w.sharedExtras.includes('r-sunscreen'), 'the quiz results route too');
  assert(r.none.me.some(x => x === 'r-night-light:') && r.none.me.some(x => x === 'r-thermometer:meds'), 'no party: on You');
  eq(r.none.extras, ['r-night-light', 'r-thermometer']);
});

test('cq: hideIf looks at the kids\' tabs and Shared (a shared entry at every tab); the r- id at every tab', async ({ page }) => {
  const r = await page.evaluate(([mk, cal, pinned]) => {
    const keys = t => f_list(t, buildList(t)).map(s => s.key);
    const t = eval(mk)(cal, [{ kind: 'kid', age: 'baby' }], { who: ['alone'] });
    const kid = t.party[0].id, out = { pinned: ['diapers', 'band-aids', 'first-aid', 'thermometer'].map(k =>
      SUGGESTIONS.find(s => s.key === k).hideIf) };
    // the diaper row of a kid's tab hides the catalog's: whatever id K2's table uses, hide through the real hideIf list
    const row = listItems(buildList(t, kid)).find(i => /diaper|underwear|training/i.test(i.name));
    out.kidRow = row ? row.id : null;
    const s = SUGGESTIONS.find(x => x.key === 'diapers'), keep = s.hideIf;
    s.hideIf = [];   // with K2's table the real hideIf already hides it: start from none
    out.before = keys(t).includes('diapers');
    s.hideIf = row ? [row.id] : [];
    out.hiddenByKidTab = !keys(t).includes('diapers');
    s.hideIf = keep;
    // a row on the Shared tab hides too, and an r- row on any tab hides its own entry
    const s2 = SUGGESTIONS.find(x => x.key === 'neck-pillow');
    out.neckBefore = keys(t).includes('neck-pillow');
    t.shared.overlay.extras.push({ id: 'x-shared-thing', name: 'A thing', bag: 'carryon', count: 1, last: false, consumable: false,
      kit: null, schedule: null, spare: 0 });
    const k2 = s2.hideIf; s2.hideIf = ['x-shared-thing'];
    out.hiddenByShared = !keys(t).includes('neck-pillow'); s2.hideIf = k2;
    tabRec(t, kid).overlay.extras.push({ id: 'r-night-light', name: 'Night light', bag: 'backpack', count: 1, last: false,
      consumable: false, kit: null, schedule: null, spare: 0 });
    out.nightLight = keys(t).includes('night-light');
    out.k2merged = KID_RULES.some(x => x.id === 'k-bb-diapers');
    if (out.k2merged) {   // with K2's table: the real list hides it
      const t2 = eval(mk)(cal, [{ kind: 'kid', age: 'baby' }]); out.realHides = !keys(t2).includes('diapers');
    }
    return out;
  }, [cq_MAKE, cq_TRIP, cq_KID_IDS]);
  assert(r.kidRow, 'the kid has a diaper row on their tab');
  assert(r.before && r.hiddenByKidTab, 'a row on a kid\'s tab hides the entry');
  assert(r.neckBefore && r.hiddenByShared, 'a row on the Shared tab hides the entry');
  assert(!r.nightLight, 'an r- row on a kid\'s tab hides its entry');
  eq(r.pinned[0], ['k-bb-diapers', 'k-td-underwear'], 'diapers hides behind the kid rows');
  assert(r.pinned.slice(1).every(h => h.includes('k-sh-firstaid')), 'first aid pieces wait behind the shared pouch');
  if (r.k2merged) assert(r.realHides, 'with the kids\' table, diapers is hidden');
});

test('cq: each new kid entry shows for its trigger and hides without it', async ({ page }) => {
  const k = (ans, kinds, quiz) => cq_keys(page, ans, kinds, quiz);
  const has = (keys, key, msg) => assert(keys.includes(key), msg + ': ' + key + ' should show');
  const not = (keys, key, msg) => assert(!keys.includes(key), msg + ': ' + key + ' should be hidden');
  // trips with no little ones, and trips with no kids at all, show none of them
  const KIDKEYS = ['kid-car-seat', 'kid-seat-bag', 'kid-nap-kit', 'blackout-shade', 'travel-crib', 'high-chair-seat', 'baby-gate',
    'bottle-warmer', 'kid-diaper-bags', 'saline-drops', 'kid-snacks-plane', 'kid-gum', 'kid-tablet', 'kid-headphones', 'kid-charger',
    'kid-pillow', 'kid-extra-clothes', 'kid-motion', 'kid-swim-gear', 'swim-diapers', 'kid-water-shoes', 'kid-beach-toys',
    'kid-sunscreen-baby', 'kid-bug-spray', 'kid-lip-balm', 'kid-ski-gear', 'kid-ski-goggles', 'kid-ear-protect', 'kid-cruise-club',
    'kid-id', 'kid-consent', 'k-tn-period'];
  const rich = { flight: 'long', sea: 'both', cabin: 'inside', snow: 'ski', outdoors: ['water', 'snow', 'hike'], pool: 'yes', stay: 'rental',
    drive: 'long', bugs: 'yes', intl: 'yes', event: ['show'], kind: ['event'], beachdays: '4' };
  for (const kinds of [[], [cq_ADULT]]) {
    const keys = await k({ transport: 'fly' }, kinds, rich);
    for (const key of KIDKEYS) not(keys, key, 'adults only');
  }
  // the party's bands, no quiz answers beyond the trip's stay
  const baby = await k({ transport: 'fly' }, [cq_BABY], { stay: 'hotel', sea: 'beach', outdoors: ['water'], flight: 'long' });
  ['travel-crib', 'blackout-shade', 'bottle-warmer', 'saline-drops', 'kid-snacks-plane', 'swim-diapers',
    'kid-sunscreen-baby', 'kid-lip-balm', 'kid-swim-gear'].forEach(x => has(baby, x, 'a baby, flying to a hotel beach'));
  ['kid-gum', 'kid-tablet', 'kid-beach-toys', 'kid-water-shoes', 'k-tn-period', 'high-chair-seat', 'baby-gate'].forEach(x => not(baby, x, 'a baby'));
  const tod = await k({ transport: 'drive' }, [cq_TOD], { stay: 'rental' });
  ['high-chair-seat', 'baby-gate', 'kid-car-seat', 'kid-diaper-bags'].forEach(x => has(tod, x, 'a toddler, driving to a rental'));
  // the toddler's tab already has a spare outfit for the day bag (k-td-spare), so the car one waits behind it
  not(tod, 'kid-extra-clothes', 'a toddler whose tab has a spare outfit');
  has(await k({ transport: 'drive' }, [], { who: ['baby'] }), 'kid-extra-clothes', 'who baby, driving, no party');
  ['bottle-warmer', 'travel-crib'].forEach(x => not(tod, x, 'a toddler: bottle warmer is for babies; no hotel'));
  const child = await k({ transport: 'fly' }, [cq_CHILD], { drive: 'long', flight: 'redeye', sea: 'cruise', event: ['show'], kind: ['event'] });
  ['kid-gum', 'kid-tablet', 'kid-headphones', 'kid-charger', 'kid-snacks-plane', 'kid-ear-protect', 'kid-cruise-club', 'kid-motion', 'kid-lip-balm']
    .forEach(x => has(child, x, 'a child on a flight and a cruise'));
  ['swim-diapers', 'bottle-warmer', 'travel-crib', 'k-tn-period', 'kid-sunscreen-baby'].forEach(x => not(child, x, 'a child'));
  const driveChild = await k({ transport: 'drive' }, [cq_CHILD], { drive: 'long' });
  has(driveChild, 'kid-pillow', 'a child on a long drive'); not(driveChild, 'kid-snacks-plane', 'no plane');
  not(await k({ transport: 'drive' }, [cq_CHILD], {}), 'kid-pillow', 'not a long drive');
  const snowy = await k({ transport: 'drive' }, [cq_CHILD], { snow: 'ski' });
  has(snowy, 'kid-ski-gear', 'skiing with a child'); has(snowy, 'kid-ski-goggles', 'skiing with a child');
  not(await k({ transport: 'drive' }, [cq_CHILD], {}), 'kid-ski-gear', 'no ski');
  const beach = await k({ transport: 'drive' }, [cq_TOD], { sea: 'beach' });
  has(beach, 'kid-beach-toys', 'a toddler at the beach'); not(await k({ transport: 'drive' }, [cq_TOD], {}), 'kid-beach-toys', 'no beach');
  const abroad = await k({ transport: 'fly' }, [cq_CHILD], { intl: 'yes' });
  has(abroad, 'kid-id', 'abroad'); has(abroad, 'kid-consent', 'one adult with a child, abroad');
  not(await k({ transport: 'fly' }, [cq_CHILD, cq_ADULT], { intl: 'yes' }), 'kid-consent', 'two adults');
  not(await k({ transport: 'fly' }, [cq_CHILD], {}), 'kid-id', 'at home');
  const bugs = await k({ transport: 'drive' }, [cq_CHILD], { bugs: 'yes', outdoors: ['hike'] });
  has(bugs, 'kid-bug-spray', 'bugs with a child');
  // no party: the old `who` answers still gate them
  has(await k({ transport: 'fly' }, [], { who: ['baby'], stay: 'hotel' }), 'travel-crib', 'who baby, no party');
  has(await k({ transport: 'fly' }, [], { who: ['kids'], flight: 'long' }), 'kid-gum', 'who kids, no party');
  not(await k({ transport: 'fly' }, [], { who: ['kids'] }), 'travel-crib', 'who kids, no party');
  not(await k({ transport: 'fly' }, [], { who: ['alone'] }), 'kid-gum', 'who alone');
});

test('cq: the teen entry shows with a teen on the trip and never otherwise; nothing is saved about the teen', async ({ page }) => {
  const mix = [[cq_TEEN], [cq_CHILD, cq_TEEN], [cq_ADULT, cq_TEEN]];
  for (const kinds of mix) assert((await cq_keys(page, {}, kinds)).includes('k-tn-period'), 'with a teen');
  for (const kinds of [[], [cq_ADULT], [cq_CHILD], [cq_BABY, cq_TOD], [{ kind: 'her' }]])
    assert(!(await cq_keys(page, {}, kinds)).includes('k-tn-period'), 'no teen: ' + JSON.stringify(kinds));
  assert(!(await cq_keys(page, {}, [], { who: ['kids'] })).includes('k-tn-period'), 'the who answer "kids" is not a teen');
  const r = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(cal, [{ kind: 'kid', age: 'teen' }]); go('trip', t.id);
    ACTIONS.fAddSave({ dataset: { id: 'k-tn-period', arg: 'trip' } });
    return { owner: t.overlay.extras.map(e => e.id), saved: JSON.stringify(cleanState(state)).includes('period'),
      s: SUGGESTIONS.find(x => x.key === 'k-tn-period') };
  }, [cq_MAKE, cq_TRIP]);
  eq(r.owner, ['r-k-tn-period']); eq(r.s.name, 'Period products, if needed');
  assert(!('quiz' in r.s) || !r.s.quiz, 'no question behind it');
});

test('cq: kd_naps and kd_carseat each change what is suggested', async ({ page }) => {
  const nap = (ans) => cq_keys(page, { transport: 'drive' }, [{ kind: 'kid', age: 'toddler', me: ans }]);
  assert((await nap({ kd_naps: 'yes' })).includes('kid-nap-kit'), 'naps yes');
  assert(!(await nap({ kd_naps: 'no' })).includes('kid-nap-kit') && !(await nap({})).includes('kid-nap-kit'), 'naps no or unanswered');
  const seat = (ans, kinds) => cq_keys(page, { transport: 'drive' }, kinds || [{ kind: 'kid', age: 'toddler', me: ans }]);
  assert((await seat({ kd_carseat: 'yes' })).includes('kid-car-seat'), 'seat yes');
  assert((await seat({ kd_carseat: 'unsure' })).includes('kid-car-seat') && (await seat({})).includes('kid-car-seat'), 'unsure or unanswered still asks');
  assert(!(await seat({ kd_carseat: 'no' })).includes('kid-car-seat'), 'seat no');
  const two = [{ kind: 'kid', age: 'toddler', me: { kd_carseat: 'yes' } }, { kind: 'kid', age: 'child', me: { kd_carseat: 'no' } }];
  assert((await seat(null, two)).includes('kid-car-seat'), 'one of two needs one');
  // a seat on a flight: with a rental car, and a travel bag only when the answer is yes
  const fly = (ans, around) => cq_keys(page, { transport: 'fly' }, [{ kind: 'kid', age: 'toddler', me: ans }], around ? { around } : {});
  assert((await fly({ kd_carseat: 'yes' }, 'rental')).includes('kid-car-seat') && !(await fly({ kd_carseat: 'yes' }, 'rideshare')).includes('kid-car-seat'), 'rental');
  assert((await fly({ kd_carseat: 'yes' })).includes('kid-seat-bag') && !(await fly({ kd_carseat: 'unsure' })).includes('kid-seat-bag'), 'the bag');
  const n = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(Object.assign({}, cal, { transport: 'drive' }), [{ kind: 'kid', age: 'toddler', me: { kd_carseat: 'yes' } },
      { kind: 'kid', age: 'child', me: { kd_carseat: 'unsure' } }, { kind: 'kid', age: 'child', me: { kd_carseat: 'no' } }]);
    const s = SUGGESTIONS.find(x => x.key === 'kid-car-seat');
    return s.count(f_ctx(t, buildList(t)));
  }, [cq_MAKE, cq_TRIP]);
  eq(n, 2, 'one seat for each kid who may need one');
});

test('cq: every kid key an entry reads exists, entries are shaped, and shared ones are the family-wide ones', async ({ page }) => {
  const r = await page.evaluate(() => ({
    bad: SUGGESTIONS.filter(s => (s.kid && !(Array.isArray(s.kid) && s.kid.every(k => QUIZ.some(x => x.key === k && x.part === 'kid')))) ||
      (s.shared !== undefined && s.shared !== true)).map(s => s.key),
    kidOf: SUGGESTIONS.filter(s => s.kid).map(s => s.key + ':' + s.kid.join('+')),
    shared: SUGGESTIONS.filter(s => s.shared).map(s => s.key).sort(),
    // a shared entry that is a medicine kit item never lands in the owner's meds kit with a party (cq tests above)
    wording: SUGGESTIONS.filter(s => /\b(dose|mg|ml|prescri)/i.test(s.name + ' ' + s.why) && !['prescription-labels'].includes(s.key)).map(s => s.key),
  }));
  eq(r.bad, [], 'kid lists name real kid questions; shared is true or absent');
  assert(r.kidOf.join(' ').includes('kd_naps') && r.kidOf.join(' ').includes('kd_carseat'), 'both questions are read: ' + r.kidOf);
  for (const k of ['hand-sanitizer', 'sunscreen', 'night-light', 'band-aids']) assert(r.shared.includes(k), k + ' is shared');
  eq(r.wording, [], 'no dose, no prescription wording');
});

test('cq: calibration is unchanged and a family trip with nothing answered stays short', async ({ page }) => {
  const r = await page.evaluate(([mk, cal, c2]) => {
    const t = __trip(cal), own = f_list(t, buildList(t)).map(s => s.key);
    const out = { own: own.length };
    for (const type of ['work', 'leisure', 'both']) {
      const tr = eval(mk)(Object.assign({}, c2, { tripType: type, bags: ['checked', 'carryon', 'backpack'] }),
        [{ kind: 'him' }, { kind: 'kid', age: 'toddler' }, { kind: 'kid', age: 'child' }]);
      out[type] = f_list(tr, buildList(tr)).map(s => s.key);
    }
    out.hide = {};
    SUGGESTIONS.filter(s => s.hideIf).forEach(s => { out.hide[s.key] = KID_RULES.some(x => x.id === 'k-sh-firstaid') ? [] : s.hideIf; });
    return out;
  }, [cq_MAKE, CALIBRATION, cq_TRIP]);
  eq(r.own, 17, 'the calibration trip is untouched');
  // K2's kid rows hide the first-aid pieces, the diapers and the games for this family (adult, toddler, child); when
  // K2's table is not merged yet, count as if they were live
  const live = ['k-sh-firstaid', 'k-td-underwear', 'k-ch-entertain'];
  for (const type of ['work', 'leisure', 'both']) {
    const n = r[type].filter(key => !(r.hide[key] || []).some(id => live.includes(id))).length;
    assert(n <= 25, type + ' family trip shows ' + n + ': ' + r[type].join(', '));
  }
});
// ==== end family catalog tests ====
// ==== Amendment 8 test block: suggestions on every tab (chat T1). Its tests go between these two lines. ====
// prefix t1_. Made-up people only ("Person 1", ...). A trip is made through __trip; people join through partyJoin.
const t1_TRIP = { start: '2027-03-02', end: '2027-03-07', tripType: 'both', workDays: 2, transport: 'fly',
  dressNights: ['business', 'cocktail'], weather: [], workoutsThere: 1, bags: ['carryon', 'backpack'] };
// in-page: a trip with these people on it (kinds: [{ kind, age?, me? }]); returns the trip
const t1_MAKE = `(function (ans, kinds, quiz) {
  __reset(); __today('2027-01-20');
  const t = __trip(ans, { quiz: quiz || {} });
  kinds.forEach((k, i) => partyJoin(t, personAdd(Object.assign({ name: 'Person ' + (i + 1) }, k)).id));
  save();
  return t;
})`;
// in-page: { tab: [key=count, ...] } for every tab of a trip
const t1_ALL = `(function (t) {
  const out = {};
  tripTabs(t).forEach(tab => {
    const l = buildList(t, tab), c = f_ctx(t, l, tab);
    out[tab] = f_list(t, l, tab).map(s => s.key + '=' + f_count(s, c));
  });
  return out;
})`;
const t1_HIM = { kind: 'him' }, t1_HER = { kind: 'her' }, t1_CHILD = { kind: 'kid', age: 'child' };
// the her trip questions, all answered (SPEC J5 5): they are the owner's and never reach another tab
const t1_HER_Q = { workwear: 'suit', occasion: ['cocktail', 'gown'], heels: 'heels', underlayers: ['strapless', 'slip'],
  period: 'likely' };

test('t1_: the You tab reads the owner exactly as before, with or without a party', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const out = [];
    for (const prof of [null, 'her']) for (const kinds of [[], [{ kind: 'her' }, { kind: 'kid', age: 'toddler' }]]) {
      const t = eval(mk)(cal, kinds, { sea: 'beach', who: ['alone'] });
      if (prof) state.profile = prof; else delete state.profile;
      const l = buildList(t), plain = f_list(t, l).map(s => s.key), c0 = f_ctx(t, l);
      out.push([plain.length > 0, JSON.stringify(f_list(t, l, 'me').map(s => s.key)) === JSON.stringify(plain),
        JSON.stringify(f_ctx(t, l, 'me')) === JSON.stringify(c0), f_list(t, buildList(t, 'shared'), 'shared').length]);
    }
    return out;
  }, [t1_MAKE, t1_TRIP]);
  r.forEach((x, i) => eq(x, [true, true, true, 0], 'case ' + i));
});

test('t1_: a Women\'s adult\'s tab shows her catalog, a Men\'s adult\'s the generic one', async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal, kinds]) => {
    const t = eval(mk)(cal, kinds, { sea: 'beach' }), [him, her] = partyOf(t).map(p => p.id), lists = eval(all)(t);
    const keys = tab => lists[tab].map(k => k.split('=')[0]);
    const ctx = tab => { const c = f_ctx(t, buildList(t, tab), tab); return [c.her, c.kid, c.age, c.party.length, c.meds.length]; };
    return { him: keys(him), her: keys(her), cHim: ctx(him), cHer: ctx(her) };
  }, [t1_MAKE, t1_ALL, t1_TRIP, [t1_HIM, t1_HER]]);
  eq(r.cHim, [false, false, null, 0, 0]);
  eq(r.cHer, [true, false, null, 0, 0]);
  for (const k of ['casual-shoes', 'beard-trimmer']) {
    assert(r.him.includes(k), 'his tab has ' + k);
    assert(!r.her.includes(k), 'her tab has no ' + k);
  }
  for (const k of ['spare-tights', 'clear-polish']) {
    assert(r.her.includes(k), 'her tab has ' + k + ': ' + r.her);
    assert(!r.him.includes(k), 'his tab has no ' + k);
  }
});

test('t1_: another tab gets no meds-kit, owner-only, setup-code or party entry; a kid\'s tab and Shared get none',
  async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal, kinds]) => {
    const quiz = { health: ['motion', 'stomach', 'allergy'], drinks: 'most', sea: 'both', outdoors: ['water', 'hike'],
      sleep: 'light', stay: 'rental', intl: 'yes', snow: 'both', bugs: 'yes' };
    const t = eval(mk)(cal, kinds, quiz);
    // a setup-code item with a schedule in the owner's meds kit (made-up), and an every-trip item of his
    const x = { id: 'x-weekly-dose', name: 'Weekly dose', bag: 'backpack', count: 1, last: false, consumable: false,
      kit: 'meds', schedule: [{ at: 'morning', days: null }], spare: 0 };
    state.standing.add.push(clone(x)); t.standing.add.push(clone(x));
    const lists = eval(all)(t), keys = tab => lists[tab].map(k => k.split('=')[0]);
    const adults = partyOf(t).filter(p => p.kind !== 'kid').map(p => p.id), kid = partyOf(t).find(p => p.kind === 'kid').id;
    const bad = [];
    adults.forEach(id => keys(id).forEach(k => {
      const s = SUGGESTIONS.find(o => o.key === k);
      // family entries (kids' gear, the party's headphone splitter) stay on You; an entry that also reads `who` may
      // show here on its other signals (white noise for a light sleeper), never on the party's
      if ((s.kit === 'meds' && !s.shared) || arr(s.hideIf).some(h => OWNER_ONLY.includes(h)) || s.cat === 'family' ||
        s.kid || /^k(id)?-/.test(k) || k === 'headphone-splitter') bad.push(id + ':' + k);
    }));
    return { bad, you: keys('me'), adults: adults.map(keys), kid: keys(kid), shared: keys('shared'),
      untagged: keys(kid).filter(k => !arr(SUGGESTIONS.find(s => s.key === k).bands).length) };
  }, [t1_MAKE, t1_ALL, t1_TRIP, [t1_HIM, t1_HER, t1_CHILD, { kind: 'kid', age: 'teen' }]]);
  eq(r.bad, []);
  assert(r.you.includes('sharps-container') && !r.you.includes('kid-id'), 'You keeps his own; kid entries moved to the kids\' tabs: ' + r.you);
  r.adults.forEach(a => assert(a.length > 0 && !a.includes('sharps-container'), String(a)));
  assert(r.kid.includes('kid-id'), 'the kid\'s tab shows kid entries'); eq(r.untagged, [], 'and nothing untagged');
  eq(r.shared, []);
  // the checklist: Suggested on a person's tab, none on the kid's or on Shared
  const shown = [];
  for (const i of [1, 2, 3, 5]) {
    await page.evaluate(i => { go('trip', state.trips[0].id); setTab(tripTabs(state.trips[0])[i]); }, i);
    shown.push(await page.locator('.suggested').count());
  }
  eq(shown, [1, 1, 1, 0], 'his, hers, the child\'s and Shared');
});

test('t1_: Add and Skip on a person\'s tab touch only their records and survive a reload', async ({ page }) => {
  const ids = await page.evaluate(([mk, cal, kinds]) => {
    const t = eval(mk)(cal, kinds, {});
    go('trip', t.id);
    return partyOf(t).map(p => p.id);
  }, [t1_MAKE, t1_TRIP, [t1_HER, t1_HIM]]);
  const before = await page.evaluate(() => JSON.stringify([state.trips[0].overlay, state.trips[0].suggestSkipped,
    state.trips[0].shared, state.trips[0].party[1], state.standing]));
  await page.locator('.ps-tabs [data-arg="' + ids[0] + '"]').click();
  await page.locator('.f-toggle').click();
  // no Every trip, no Don't suggest again off the You tab
  eq(await page.locator('.suggested [data-act="fNever"]').count(), 0);
  await page.locator('[data-sug="neck-pillow"] .f-add').click();
  eq(await page.locator('.f-choose').count(), 0, 'one tap');
  await page.locator('[data-sug="gum"] [data-act="fSkip"]').click();
  // a shared entry still Adds to Shared, in one tap
  await page.locator('[data-sug="hand-sanitizer"] .f-add').click();
  await page.reload();
  const r = await page.evaluate(id => {
    const t = state.trips[0], p = partyMember(t, id), l = buildList(t, id);
    return { tab: curTab(t), extras: p.overlay.extras.map(x => [x.id, x.count, x.bag]), skipped: p.suggestSkipped,
      rows: listItems(l).filter(i => i.id === 'r-neck-pillow').length, shared: t.shared.overlay.extras.map(x => x.id),
      mine: f_list(t, l, id).map(s => s.key), you: f_list(t, buildList(t)).map(s => s.key),
      after: JSON.stringify([t.overlay, t.suggestSkipped, t.party[1], state.standing]) };
  }, ids[0]);
  eq(r.tab, ids[0]);
  eq(r.extras, [['r-neck-pillow', 1, 'backpack']]);
  eq(r.skipped, ['gum']);
  eq(r.rows, 1);
  eq(r.shared, ['r-hand-sanitizer']);
  for (const k of ['neck-pillow', 'gum', 'hand-sanitizer']) assert(!r.mine.includes(k), 'hidden on her tab: ' + k);
  // the owner's tab: his own neck pillow and gum are still offered; the shared sanitizer is on Shared, so hidden
  assert(r.you.includes('neck-pillow') && r.you.includes('gum') && !r.you.includes('hand-sanitizer'), String(r.you));
  // the owner's records, Shared's packed, the other adult and the standing list: unchanged (Shared got only its row)
  const b = JSON.parse(before), a = JSON.parse(r.after);
  eq([a[0], a[1], a[2], a[3]], [b[0], b[1], b[3], b[4]]);
  // the snapshot's skipped list saves, and leaves the save when empty
  const saved = await page.evaluate(id => {
    const out = cleanState(state).trips[0].party, t = state.trips[0];
    return [out.find(m => m.id === id).suggestSkipped, has(out.find(m => m.id !== id), 'suggestSkipped'),
      JSON.stringify(cleanState(migrate(cleanState(state)))) === JSON.stringify(cleanState(state)),
      partyMember(migrate(cleanState(state)).trips[0], t.party[1].id).suggestSkipped];
  }, ids[0]);
  eq(saved, [['gum'], false, true, []]);
});

test('t1_: on a person\'s tab, hiding reads that tab and Shared (a shared entry: every tab)', async ({ page }) => {
  const r = await page.evaluate(([mk, cal, kinds]) => {
    const t = eval(mk)(cal, kinds, {}), [her, him] = partyOf(t).map(p => p.id);
    const on = tab => f_list(t, buildList(t, tab), tab).map(s => s.key);
    const ex = (k, n) => f_extra(SUGGESTIONS.find(s => s.key === k), n);
    const start = { her: on(her), him: on(him) };
    // the owner's and his own rows never hide hers (each packs their own); her own hideIf row hides it
    t.overlay.extras.push(ex('neck-pillow')); partyMember(t, him).overlay.extras.push(ex('gum'));
    // a live item with the same name on Shared hides it everywhere it reaches
    t.shared.overlay.extras.push({ id: 'x-made-up', name: 'Packing cubes', bag: 'carryon', count: 1, last: false,
      consumable: false, kit: null, schedule: null, spare: 0 });
    // a shared entry added on his tab's Shared hides it on every tab; a removed r- row still counts as on the tab
    partyMember(t, her).overlay.extras.push(ex('stain-pen')); partyMember(t, her).overlay.removed.push('r-stain-pen');
    return { start, her: on(her), him: on(him), sleep: buildList(t, her).groups.some(g => g.items.some(i => i.id === 'sleepwear')) };
  }, [t1_MAKE, t1_TRIP, [t1_HER, t1_HIM]]);
  for (const k of ['neck-pillow', 'gum', 'packing-cubes', 'stain-pen']) assert(r.start.her.includes(k), 'her ' + k);
  assert(r.her.includes('neck-pillow') && r.her.includes('gum'), 'others\' own rows don\'t hide hers');
  assert(!r.her.includes('packing-cubes') && !r.him.includes('packing-cubes'), 'same name on Shared');
  assert(!r.her.includes('stain-pen') && r.him.includes('stain-pen'), 'her removed r- row hides only hers');
  assert(r.sleep && !r.her.includes('sleepwear'), 'her own sleepwear row hides the entry');
});

test('t1_: a person\'s tab with nothing answered shows at most 25', async ({ page }) => {
  const r = await page.evaluate(([mk, all]) => {
    const out = {};
    for (const tripType of ['work', 'leisure', 'both']) for (const transport of ['fly', 'drive'])
    for (const end of ['2027-03-03', '2027-03-06', '2027-03-12']) {
      const t = eval(mk)({ start: '2027-03-02', end, tripType, transport, workDays: 1, workoutsThere: 0,
        dressNights: [], weather: [], bags: ['checked', 'carryon', 'backpack'] },
        [{ kind: 'him' }, { kind: 'her' }, { kind: 'kid', age: 'child' }], {});
      const lists = eval(all)(t);
      partyOf(t).forEach(p => { out[[tripType, transport, end, p.kind].join(' ')] = lists[p.id].length; });
    }
    return out;
  }, [t1_MAKE, t1_ALL]);
  Object.entries(r).forEach(([k, n]) => assert(n <= 25, k + ': ' + n));
  assert(Object.entries(r).some(([k, n]) => !k.endsWith('kid') && n > 5), JSON.stringify(r));
});

test('t1_: the owner\'s her trip answers change nothing in another adult\'s Suggested', async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal, kinds, herQ]) => {
    const run = quiz => { const t = eval(mk)(cal, kinds, Object.assign({ sea: 'cruise' }, quiz)); state.profile = 'her';
      const l = eval(all)(t);   // by position: each run makes new person ids
      return { lists: ['me'].concat(partyOf(t).map(p => p.id)).map(tab => l[tab]), q: Object.keys(q_answers(t)) }; };
    const none = run({}), answered = run(herQ);
    return { none: none.lists, answered: answered.lists, counted: answered.q };
  }, [t1_MAKE, t1_ALL, t1_TRIP, [t1_HER, t1_HIM], t1_HER_Q]);
  for (const k of Object.keys(t1_HER_Q)) assert(r.counted.includes(k), 'the owner\'s ' + k + ' counts on You');
  assert(JSON.stringify(r.answered[0]) !== JSON.stringify(r.none[0]), 'they do change the owner\'s own');
  eq(r.none.length, 3);
  [1, 2].forEach(i => eq(r.answered[i], r.none[i], 'person ' + i));
});
// ==== T2 tests: kids' suggestions on the kid's tab (Amendment 8, J6). Prefix t2_. ====
const t2_RICH = { sea: 'both', outdoors: ['water', 'hike'], pool: 'yes', snow: 'both', bugs: 'yes', flight: 'long', drive: 'long',
  stay: 'rental', intl: 'yes', event: ['show'], vacation: ['beach'], kind: ['vacation', 'event'], around: 'rental' };
const t2_KIDS = [{ kind: 'him' }, { kind: 'kid', age: 'baby' }, { kind: 'kid', age: 'toddler', me: { kd_diapers: 'yes', kd_naps: 'yes', kd_carseat: 'yes' } },
  { kind: 'kid', age: 'child', me: { kd_gender: 'girl', kd_carseat: 'yes' } }, { kind: 'kid', age: 'child', me: { kd_gender: 'boy' } },
  { kind: 'kid', age: 'teen', me: { kd_gender: 'boy' } }, { kind: 'kid', age: 'teen' }];
// in-page: { tab: [keys] } for You and each kid's tab, labelled by age band (and an index)
const t2_TABS = `(function (t) {
  const out = {};
  tripTabs(t).filter(x => x !== 'shared').forEach(tab => {
    const p = partyMember(t, tab), name = tab === 'me' ? 'me' : p.kind === 'kid' ? p.age + ':' + p.id : 'adult';
    out[name] = f_list(t, buildList(t, tab), tab).map(s => s.key);
  });
  return out;
})`;
test('t2_: each tagged entry is on its bands\' kid tabs and not on You', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal, kinds, quiz]) => {
    const bad = [], seen = new Set(), untagged = [];
    // flying to a hotel, driving to a friend's, and the kids with no other adult (the consent letter)
    [[{ transport: 'fly' }, kinds, { stay: 'hotel' }], [{ transport: 'drive' }, kinds, { stay: 'friends' }],
      [{ transport: 'fly' }, kinds.slice(1), { stay: 'rental' }]].forEach(([ans, ks, q]) => {
      const t = eval(mk)(Object.assign({}, cal, ans), ks, Object.assign({}, quiz, q)), all = eval(tabs)(t);
      SUGGESTIONS.filter(s => s.bands).forEach(s => {
        if (all.me && all.me.includes(s.key)) bad.push('You has ' + s.key);
        Object.keys(all).forEach(name => {
          const age = name.split(':')[0];
          if (all[name].includes(s.key)) { seen.add(s.key); if (!s.bands.includes(age)) bad.push(name + ' has ' + s.key); }
        });
      });
      Object.keys(all).filter(n => /:/.test(n)).forEach(n => untagged.push(all[n].filter(k => !SUGGESTIONS.find(s => s.key === k).bands)));
    });
    // the spare outfit and the thermometer hide behind rows every kid's list has (k-td-spare, k-ch-spare, k-sh-firstaid)
    return { bad, missing: SUGGESTIONS.filter(s => s.bands && !seen.has(s.key) && !['kid-extra-clothes', 'thermometer'].includes(s.key)).map(s => s.key), untagged };
  }, [t1_MAKE, t2_TABS, t1_TRIP, t2_KIDS, t2_RICH]);
  eq(r.bad, []);
  eq(r.missing, [], 'every tagged entry shows for some kid');
  r.untagged.forEach(u => eq(u, [], 'nothing untagged on a kid\'s tab'));
});

test('t2_: a shared tagged entry shows on each kid\'s tab until added once, then on none', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal, quiz]) => {
    const t = eval(mk)(cal, [{ kind: 'him' }, { kind: 'kid', age: 'baby' }, { kind: 'kid', age: 'toddler' }], Object.assign({}, quiz, { stay: 'hotel' }));
    const kids = partyOf(t).filter(p => p.kind === 'kid').map(p => p.id);
    const where = key => Object.entries(eval(tabs)(t)).filter(([, v]) => v.includes(key)).map(([k]) => k.split(':')[0]);
    const before = where('travel-crib');
    setTab(kids[0]); ACTIONS.fAdd({ dataset: { id: 'travel-crib' } });
    return { before, after: where('travel-crib'), shared: listItems(buildList(t, 'shared')).filter(i => i.id === 'r-travel-crib').length,
      kidRows: kids.map(id => listItems(buildList(t, id)).filter(i => i.id === 'r-travel-crib').length) };
  }, [t1_MAKE, t2_TABS, t1_TRIP, t2_RICH]);
  eq(r.before, ['baby', 'toddler']);
  eq(r.after, []);
  eq(r.shared, 1, 'once, on Shared'); eq(r.kidRows, [0, 0]);
});

test('t2_: a kid reads their own answers, the car seat counts the party and the consent letter counts adults', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal, quiz]) => {
    const t = eval(mk)(cal, [{ kind: 'him' }, { kind: 'kid', age: 'toddler', me: { kd_diapers: 'no', kd_carseat: 'no' } },
      { kind: 'kid', age: 'toddler', me: { kd_diapers: 'yes', kd_carseat: 'yes' } }, { kind: 'kid', age: 'child' }], quiz);
    const [a, b, c] = partyOf(t).filter(p => p.kind === 'kid').map(p => p.id);
    const keys = tab => f_list(t, buildList(t, tab), tab).map(s => s.key);
    const ctx = tab => f_ctx(t, buildList(t, tab), tab);
    const seat = SUGGESTIONS.find(s => s.key === 'kid-car-seat'), consent = SUGGESTIONS.find(s => s.key === 'kid-consent');
    return { noDiapers: keys(a).includes('swim-diapers'), diapers: keys(b).includes('swim-diapers'),
      childDiapers: keys(c).includes('swim-diapers'), seatNo: keys(a).includes('kid-car-seat'), seatYes: keys(b).includes('kid-car-seat'),
      seatChild: keys(c).includes('kid-car-seat'), count: f_count(seat, ctx(b)), party: ctx(b).party.length, age: [ctx(a).age, ctx(c).age],
      consentOne: f_count(consent, ctx(c)), consentOnYou: keys('me').includes('kid-consent') };
  }, [t1_MAKE, t2_TABS, t1_TRIP, t2_RICH]);
  eq([r.noDiapers, r.diapers, r.childDiapers], [false, true, false]);
  eq([r.seatNo, r.seatYes, r.seatChild], [false, true, true]);
  eq(r.count, 2, 'the seat counts the kids not saying no'); eq(r.party, 4); eq(r.age, ['toddler', 'child']);
  eq(r.consentOnYou, false);
});

test('t2_: swimwear follows kd_gender; babies and toddlers get it next to swim diapers; capped at 3', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal]) => {
    const make = (kid, quiz) => {
      const t = eval(mk)(cal, [{ kind: 'him' }, kid], quiz), id = partyOf(t).find(p => p.kind === 'kid').id;
      const l = buildList(t, id), c = f_ctx(t, l, id), got = f_list(t, l, id).filter(s => /swim/.test(s.key) && s.key !== 'kid-swim-gear');
      return got.map(s => s.key + '=' + f_count(s, c));
    };
    const wet = { outdoors: ['water'] }, kidOf = (age, me) => ({ kind: 'kid', age, me });
    return { girl: make(kidOf('child', { kd_gender: 'girl' }), wet), boy: make(kidOf('teen', { kd_gender: 'boy' }), wet),
      none: make(kidOf('child', {}), wet), baby: make(kidOf('baby', {}), wet), tod: make(kidOf('toddler', { kd_diapers: 'yes' }), wet),
      dry: make(kidOf('child', { kd_gender: 'girl' }), {}), long: make(kidOf('child', { kd_gender: 'boy' }), { sea: 'beach', beachdays: '5' }) };
  }, [t1_MAKE, t2_TABS, t1_TRIP]);
  eq(r.girl, ['kid-swimsuit=1'], 'Swimsuit for a girl'); eq(r.boy, ['kid-swim-trunks=1'], 'Swim trunks for a boy');
  eq(r.none, ['kid-swimwear=1']);
  eq(r.baby, ['swim-diapers=3', 'kid-swimwear=1']); eq(r.tod, ['swim-diapers=3', 'kid-swimwear=1']);
  eq(r.dry, [], 'no water time, no swimwear'); eq(r.long, ['kid-swim-trunks=3'], 'at most 3');
});

test('t2_: period products are on the teen\'s tab only, never for a boy, and hide behind K3\'s row', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal]) => {
    const on = (kind, quiz) => {
      const t = eval(mk)(cal, [{ kind: 'him' }].concat(kind), quiz || {}), out = eval(tabs)(t);
      return Object.keys(out).filter(n => out[n].includes('k-tn-period')).map(n => n.split(':')[0]);
    };
    const teen = me => ({ kind: 'kid', age: 'teen', me });
    return { unanswered: on([teen({})]), boy: on([teen({ kd_gender: 'boy' })]), girl: on([teen({ kd_gender: 'girl' })]),
      child: on([{ kind: 'kid', age: 'child', me: {} }]), two: on([teen({}), { kind: 'kid', age: 'child' }]),
      noParty: (() => { const t = eval(mk)(cal, [], { who: ['kids'] }); return f_list(t, buildList(t)).some(s => s.key === 'k-tn-period'); })() };
  }, [t1_MAKE, t2_TABS, t1_TRIP]);
  eq(r.unanswered, ['teen']); eq(r.boy, []); eq(r.girl, [], 'the girl\'s list already has the row');
  eq(r.child, []); eq(r.two, ['teen']); eq(r.noParty, false);
});

test('t2_: with no party the tagged entries show on You from the who answers', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(cal, [], { who: ['baby', 'kids'], flight: 'long', drive: 'long', outdoors: ['water'], stay: 'hotel' });
    const got = f_list(t, buildList(t)).map(s => s.key);
    return ['kid-gum', 'kid-tablet', 'swim-diapers', 'travel-crib', 'kid-swim-gear']
      .filter(k => !got.includes(k)).concat(got.filter(k => /^kid-swim(suit|-trunks|wear)$/.test(k)));
  }, [t1_MAKE, t1_TRIP]);
  eq(r, [], 'they show as today, and no kid swimwear on You');
});

test('t2_: a family trip with nothing answered shows at most 25 on You and on each kid\'s tab', async ({ page }) => {
  const r = await page.evaluate(([mk, tabs, cal]) => {
    const out = {};
    for (const tripType of ['leisure', 'work', 'both']) {
      const t = eval(mk)(Object.assign({}, cal, { tripType, bags: ['checked', 'carryon', 'backpack'] }),
        [{ kind: 'him' }, { kind: 'kid', age: 'baby' }, { kind: 'kid', age: 'toddler' }, { kind: 'kid', age: 'child' },
          { kind: 'kid', age: 'teen' }], {}), tabsOut = eval(tabs)(t);
      Object.keys(tabsOut).forEach(n => { out[tripType + ':' + n.split(':')[0]] = Math.max(out[tripType + ':' + n.split(':')[0]] || 0, tabsOut[n].length); });
    }
    return out;
  }, [cq_MAKE, t2_TABS, cq_TRIP]);
  Object.keys(r).forEach(k => assert(r[k] <= 25, k + ' shows ' + r[k]));
});
// ==== end T1 tests ====
//
//
//
// ==== Q tests ====
// A small test catalog, so nothing here depends on F2's catalog: cats 'forgot' and 'health' exist in CATS, 'zzz-none' doesn't.
const q_CAL = { start: '2027-01-30', end: '2027-02-02', transport: 'drive' };
const q_CATALOG = `[
  { key: 'q-one', name: 'Quiz thing one', cat: 'forgot', order: CLOTHES, why: 'w1', quiz: ['drinks'], when: c => qIs(c, 'drinks', 'most') },
  { key: 'q-two', name: 'Quiz thing two', cat: 'health', order: CLOTHES, why: 'w2', quiz: ['outdoors'], when: c => qIs(c, 'outdoors', 'hike') },
  { key: 'q-three', name: 'Quiz thing three', cat: 'zzz-none', order: CLOTHES, why: 'w3', quiz: ['drinks'], when: c => qIs(c, 'drinks', 'most') },
]`;
async function q_catalog(page) {
  await page.evaluate(src => { window.__q_saved = SUGGESTIONS.slice();
    SUGGESTIONS.splice(0, SUGGESTIONS.length, ...eval(src)); render(); }, q_CATALOG);
}
const q_open = async (page, answers, quiz) => {
  await page.evaluate(([a, z]) => { const t = __trip(a, { quiz: z }); go('trip', t.id); }, [Object.assign({}, q_CAL, answers), quiz || {}]);
};
const q_saved = page => page.evaluate(() => curTrip().quiz);
const q_pick = (page, key, opt) => page.locator('[data-act="qPick"][data-id="' + key + '"][data-arg="' + opt + '"]').click();
const q_heading = page => textOf(page, '.q-h');

test('quiz card: counts, Start, Continue and Retake', async ({ page }) => {
  await q_open(page, {});
  const n = await page.evaluate(() => q_visible(curTrip()).length);
  assert(n >= 10 && n <= 20, 'count ' + n);
  const card = await textOf(page, '.q-card');
  assert(card.includes('Planning quiz · optional') && card.includes(n + ' quick questions'), card);
  eq(await textOf(page, '.q-card .btn'), 'Start');
  await page.locator('[data-act="qStart"]').click();
  eq(await page.evaluate(() => state.view.name), 'quiz');
  await q_pick(page, 'intl', 'no');
  await page.locator('[data-act="qBack"]').click();       // to question 1
  await page.locator('[data-act="qBack"]').click();       // off the first step: back to the checklist
  eq(await page.evaluate(() => state.view.name), 'trip');
  assert((await textOf(page, '.q-card')).includes('1 of ' + n + ' answered'));
  eq(await textOf(page, '.q-card .btn'), 'Continue');
  // answering can reveal more questions (bugs after outdoors), so answer until the list stops growing
  const n2 = await page.evaluate(() => { const t = curTrip();
    for (let i = 0; i < 5; i++) q_visible(t).forEach(x => q_set(t, x.key, x.kind === 'one' ? Object.keys(x.options)[0] : [Object.keys(x.options)[0]]));
    update(); return q_visible(t).length; });
  assert((await textOf(page, '.q-card')).includes(n2 + ' of ' + n2 + ' answered'), await textOf(page, '.q-card'));
  eq(await textOf(page, '.q-card .btn'), 'Retake');
  await page.locator('[data-act="qStart"]').click();
  eq(await page.locator('.q-opt[aria-pressed="true"]').count(), 1, 'retake starts at question 1 with its answer shown');
  assert((await textOf(page, '.bar-label')).includes('Question 1 of'));
});

test('quiz steps: one-choice moves on and clears; multi has Next and only options', async ({ page }) => {
  await q_open(page, {});
  await page.locator('[data-act="qStart"]').click();
  assert((await q_heading(page)).startsWith('Leaving'), await q_heading(page));
  eq(await page.locator('[data-act="qSkip"][data-arg="next"]').count(), 0, 'no Next on a one-choice step');
  await q_pick(page, 'intl', 'yes');                       // moves on
  assert((await textOf(page, '.bar-label')).includes('Question 2 of'));
  await page.locator('[data-act="qBack"]').click();
  await q_pick(page, 'intl', 'yes');                       // tapping the selected one clears it, stays
  eq(await q_saved(page), {});
  assert((await textOf(page, '.bar-label')).includes('Question 1 of'));
  await page.locator('[data-act="qSkip"]:not([data-arg])').click();   // Skip leaves it unanswered
  eq(await q_saved(page), {});
  // walk to the multi question "outdoors"
  await page.evaluate(() => { q_ui.step = q_visible(curTrip()).findIndex(x => x.key === 'outdoors'); render(); });
  assert(await page.locator('[data-act="qSkip"][data-arg="next"]').count() === 1, 'Next on a multi step');
  await q_pick(page, 'outdoors', 'hike'); await q_pick(page, 'outdoors', 'golf');
  eq(await q_saved(page), { outdoors: ['hike', 'golf'] });
  assert((await q_heading(page)).startsWith('Other time outdoors'), 'stays on a multi step');
  await q_pick(page, 'outdoors', 'none');
  eq(await q_saved(page), { outdoors: ['none'] }, 'only clears the others');
  await q_pick(page, 'outdoors', 'water');
  eq(await q_saved(page), { outdoors: ['water'] }, 'others clear only');
  await q_pick(page, 'outdoors', 'water');
  eq(await q_saved(page), {}, 'unticking the last one leaves it unanswered');
  await q_pick(page, 'outdoors', 'hike');
  await page.locator('[data-act="qSkip"][data-arg="next"]').click();
  assert((await q_heading(page)).startsWith('Bugs'), 'bugs follows outdoors: ' + await q_heading(page));
});

test('quiz: answers save as picked and survive a reload', async ({ page }) => {
  await q_open(page, {});
  await page.locator('[data-act="qStart"]').click();
  await q_pick(page, 'intl', 'no');
  await q_pick(page, 'stay', 'hotel').catch(() => {});
  await page.evaluate(() => { q_ui.step = 3; });
  await page.reload();
  eq((await q_saved(page)).intl, 'no');
  await page.evaluate(() => go('trip', state.trips[0].id));
  assert((await textOf(page, '.q-card')).includes('1 of'));
  eq(await textOf(page, '.q-card .btn'), 'Continue');
  await page.locator('[data-act="qStart"]').click();
  assert((await textOf(page, '.bar-label')).includes('Question 2 of'), 'continues at the first unanswered question');
});

test('quiz: questions appear and disappear with earlier answers', async ({ page }) => {
  await q_open(page, {});
  const keys = () => page.evaluate(() => q_visible(curTrip()).map(x => x.key));
  assert(!(await keys()).includes('bugs'));
  await page.evaluate(() => { q_set(curTrip(), 'outdoors', ['hike']); update(); });
  assert((await keys()).includes('bugs'), 'bugs after outdoors');
  await page.evaluate(() => { q_set(curTrip(), 'bugs', 'yes'); q_set(curTrip(), 'outdoors', ['none']); update(); });
  assert(!(await keys()).includes('bugs'));
  eq(await page.evaluate(() => q_answers(curTrip()).bugs), undefined, 'a hidden answer counts for nothing');
  // a step index past the shrunken list is clamped to the results page, never past the end
  await page.evaluate(() => { q_ui.tripId = curTrip().id; q_ui.step = 99; go('quiz', curTrip().id); });
  assert((await q_heading(page)).startsWith('Nothing') || (await q_heading(page)).startsWith('Suggested'), await q_heading(page));
});

test('quiz: each trip type sees its own questions', async ({ page }) => {
  const r = {};
  for (const type of ['work', 'leisure', 'both']) {
    r[type] = await page.evaluate(([t, a]) => q_visible(__trip(Object.assign({}, a, { tripType: t }))).map(x => x.key),
      [type, q_CAL]);
  }
  assert(r.work.includes('work') && !r.work.includes('who') && !r.work.includes('kind'), 'work');
  assert(!r.leisure.includes('work') && r.leisure.includes('who') && r.leisure.includes('kind') &&
    !r.leisure.includes('event') && !r.leisure.includes('vacation'), 'leisure: event and vacation wait for kind');
  assert(r.both.includes('work') && r.both.includes('who') && r.both.includes('kind'), 'both');
});

test('quiz results: tick, untick, add to this trip only', async ({ page }) => {
  await q_catalog(page);
  await q_open(page, {}, { drinks: 'most', outdoors: ['hike'] });
  await page.evaluate(() => { q_ui.tripId = curTrip().id; q_ui.step = 99; go('quiz', curTrip().id); });
  eq(await page.locator('.q-wrap .row').count(), 3, 'every match shows, including the unknown category');
  eq(await page.locator('.q-wrap .row.done').count(), 3, 'all ticked');
  assert((await textOf(page, '.q-add')).includes('Add 3 to my list'));
  const rowsText = await page.locator('.q-wrap .row .name').allTextContents();
  assert(rowsText.some(t => t.includes('Quiz thing three')), 'unknown category not dropped');
  assert((await page.locator('.q-cat').allTextContents()).includes('Other'), 'Other group');
  await page.locator('[data-act="qTick"][data-id="q-two"]').click();
  assert((await textOf(page, '.q-add')).includes('Add 2 to my list'));
  eq(await page.evaluate(() => curTrip().overlay.extras.length), 0, 'nothing added without a tap');
  await page.locator('[data-act="qAdd"]').click();
  const r = await page.evaluate(() => ({ view: state.view.name, ex: curTrip().overlay.extras.map(e => e.id).sort(),
    standing: state.standing.add.length, tstanding: curTrip().standing.add.length }));
  eq(r, { view: 'trip', ex: ['r-q-one', 'r-q-three'], standing: 0, tstanding: 0 });
  await page.evaluate(() => { q_ui.step = 99; go('quiz', curTrip().id); });
  eq(await page.locator('.q-wrap .row').count(), 1, 'added ones are no longer matches; the unticked one remains');
});

test('quiz results: nothing matched, and nothing ticked', async ({ page }) => {
  await q_catalog(page);
  await q_open(page, {}, { drinks: 'no' });
  await page.evaluate(() => { q_ui.tripId = curTrip().id; q_ui.step = 99; go('quiz', curTrip().id); });
  assert((await textOf(page, '.q-wrap')).includes('Nothing to add'));
  eq(await page.locator('[data-act="qAdd"]').count(), 0);
  await page.locator('[data-act="qDone"].btn').click();
  eq(await page.evaluate(() => [state.view.name, curTrip().overlay.extras.length]), ['trip', 0]);
  await page.evaluate(() => { q_set(curTrip(), 'drinks', 'most'); q_ui.step = 99; go('quiz', curTrip().id); });
  await page.locator('[data-act="qTick"]').nth(0).click();
  await page.locator('[data-act="qTick"]').nth(0).click().catch(() => {});
  await page.evaluate(() => { f_quizMatches(curTrip()).forEach(m => { q_ui.ticks[m.key] = false; }); render(); });
  assert((await textOf(page, '.q-wrap')).includes('Nothing ticked'));
  eq(await page.locator('[data-act="qAdd"]').count(), 0);
  await page.locator('[data-act="qDone"].btn').click();
  eq(await page.evaluate(() => [state.view.name, curTrip().overlay.extras.length]), ['trip', 0], 'nothing added');
});

// ---- Q2 tests: the 27-question table, scaled counts, the compact days row
const q_keysOf = (page, a, extra) => page.evaluate(([a, e]) => q_visible(__trip(a, e)).map(x => x.key), [a, extra || {}]);
const q_JULY = { start: '2027-07-10', end: '2027-07-13', transport: 'drive' };
const q_PLACE = (lat, country) => ({ name: 'Testville', region: 'Testland', country: country || '', lat, lon: 10 });
const q_FC = (elev, day) => ({ fetchedAt: '2027-01-01T00:00:00Z', elev, days: [{ date: day || '2027-07-10', hi: 70, lo: 50, pop: 10 }] });

test('quiz: follow-up questions appear only after their parents', async ({ page }) => {
  const k = (a, e) => q_keysOf(page, Object.assign({ tripType: 'leisure' }, q_CAL, a), e);
  let r = await k({}, { quiz: { kind: ['event'] } });
  assert(r.includes('event') && !r.includes('vacation'), 'event only');
  r = await k({}, { quiz: { kind: ['vacation'] } });
  assert(r.includes('vacation') && !r.includes('event'), 'vacation only');
  r = await k({}, { quiz: { kind: ['visit'] } });
  assert(!r.includes('vacation') && !r.includes('event'), 'neither');
  // a Business trip has no kind, so no event or vacation even with a stray saved answer
  r = await q_keysOf(page, Object.assign({ tripType: 'work' }, q_CAL), { quiz: { kind: ['event', 'vacation'] } });
  assert(!r.includes('event') && !r.includes('vacation') && !r.includes('kind'), 'work');
  for (const [snow, on] of [['ski', 1], ['board', 1], ['both', 1], ['no', 0]]) {
    r = await k({}, { quiz: { snow } });
    assert(r.includes('skidays') === !!on && r.includes('skigear') === !!on, 'snow ' + snow);
  }
  r = await k({}, {});
  assert(!r.includes('skidays') && !r.includes('skigear'), 'no snow answer');
  r = await k({}, { quiz: { outdoors: ['golf'] } });
  assert(r.includes('golf') && r.includes('bugs'), 'golf and bugs after outdoors');
  r = await k({}, { quiz: { outdoors: ['hike'] } });
  assert(!r.includes('golf') && r.includes('bugs'), 'hike: bugs not golf');
  assert(r.length <= 27, 'at most 27: ' + r.length);
});

test('quiz: snow stops counting when it goes to no', async ({ page }) => {
  await page.evaluate(() => { window.__q_saved = SUGGESTIONS.slice();
    SUGGESTIONS.splice(0, SUGGESTIONS.length, { key: 'q-skis', name: 'Ski thing', cat: 'cold', order: CLOTHES, why: 'w',
      quiz: ['snow', 'skidays'], when: c => qIs(c, 'snow', 'ski') }); });
  await q_open(page, q_JULY, { snow: 'ski', skidays: '3' });
  await page.evaluate(() => { curTrip().answers.weather = ['cold']; update(); });
  eq(await page.evaluate(() => f_quizMatches(curTrip()).length), 1);
  await page.evaluate(() => { q_set(curTrip(), 'snow', 'no'); update(); });
  eq(await page.evaluate(() => [q_answers(curTrip()).skidays, f_quizMatches(curTrip()).length]), [undefined, 0]);
});

test('quiz: intl, altitude, snow and laundry visibility', async ({ page }) => {
  const k = (a, e) => q_keysOf(page, Object.assign({ tripType: 'leisure' }, a), e);
  assert((await k(q_CAL)).includes('intl'), 'intl with no place');
  assert(!(await k(q_CAL, { place: q_PLACE(40, 'France') })).includes('intl'), 'intl hidden with a country');
  assert((await k(q_CAL)).includes('altitude'), 'altitude asked');
  assert(!(await k(q_CAL, { forecast: q_FC(1600) })).includes('altitude'), 'elevation known');
  assert(!(await k(q_CAL, { forecast: q_FC(1600, '2030-01-01') })).includes('altitude'), 'elevation known even if days miss');
  assert(!(await k(q_JULY)).includes('snow'), 'July, no place');
  assert(!(await k(q_JULY, { place: q_PLACE(40) })).includes('snow'), 'July, north');
  assert((await k(q_JULY, { place: q_PLACE(-33) })).includes('snow'), 'July, south');
  assert((await k(Object.assign({ weather: ['cold'] }, q_JULY))).includes('snow'), 'July, cold');
  assert((await k({ start: '2027-12-10', end: '2027-12-13', transport: 'drive' })).includes('snow'), 'December');
  const nodates = await page.evaluate(() => { const t = __trip({ tripType: 'leisure', transport: 'drive' }); t.start = ''; t.end = '';
    return q_visible(t).map(x => x.key); });
  assert(nodates.includes('snow'), 'no dates');
  assert(!(await k(q_CAL)).includes('laundry'), '3 nights: no laundry');
  assert((await k({ start: '2027-01-30', end: '2027-02-03', transport: 'drive' })).includes('laundry'), '4 nights: laundry');
});

test('quiz: compact days row, full ski walk, counted result row', async ({ page }) => {
  await page.evaluate(() => { window.__q_saved = SUGGESTIONS.slice();
    SUGGESTIONS.splice(0, SUGGESTIONS.length, { key: 'q-socks', name: 'Ski socks', cat: 'cold', order: CLOTHES, why: 'warm',
      quiz: ['snow'], when: c => qIs(c, 'snow', 'ski'), count: () => 4 }); });
  await q_open(page, { tripType: 'leisure', start: '2027-01-30', end: '2027-02-02', transport: 'drive' });
  await page.locator('[data-act="qStart"]').click();
  const pick = { intl: 'no', drive: 'short', stay: 'hotel', pool: 'no', kind: null, who: null, snow: 'ski', skidays: '3',
    skigear: 'own', bugs: 'no', altitude: 'no', drinks: 'no', tz: 'none', sleep: 'fine', photos: 'phone' };
  for (let i = 0; i < 40; i++) {
    const key = await page.evaluate(() => { const t = curTrip(), v = q_visible(t); return q_ui.step < v.length ? v[q_ui.step].key : null; });
    if (!key) break;
    if (key === 'skidays') {
      eq(await page.locator('.q-num').count(), 5);
      const b = await page.locator('.q-num').first().boundingBox();
      assert(b.height >= 44 && b.width >= 44, 'target size ' + b.width + 'x' + b.height);
      eq(await page.locator('.q-num[data-arg="5"]').getAttribute('aria-label'), '5 or more');
      await page.screenshot({ path: '/tmp/q-skidays.png' });
    }
    if (key === 'snow') await page.screenshot({ path: '/tmp/q-snow.png' });
    if (key === 'skigear') await page.screenshot({ path: '/tmp/q-skigear.png' });
    if (pick[key]) await q_pick(page, key, pick[key]);
    else await page.locator('[data-act="qSkip"]:not([data-arg])').click();
  }
  assert((await q_heading(page)).startsWith('Suggested'), 'results: ' + await q_heading(page));
  eq((await q_saved(page)).skidays, '3');
  eq(await textOf(page, '.q-wrap .row .q-n'), '4');
  assert((await textOf(page, '.q-wrap .row .name')).includes('4 Ski socks'), await textOf(page, '.q-wrap .row .name'));
  await page.screenshot({ path: '/tmp/q-results.png' });
  await page.locator('[data-act="qAdd"]').click();
  const r = await page.evaluate(() => ({ ex: curTrip().overlay.extras.map(e => [e.id, e.count]), st: state.standing.add.length }));
  eq(r, { ex: [['r-q-socks', 4]], st: 0 });
  await page.evaluate(() => { SUGGESTIONS.splice(0, SUGGESTIONS.length, ...window.__q_saved); });
});
// ---- Amendment 6 seams (coordinator)
test('quiz: optional questions stay out of k of N; Copy trip leaves nocopy answers behind', async ({ page }) => {
  const r = await page.evaluate(cal => {
    state.profile = 'her';
    const t = __trip(cal, { quiz: { drinks: 'most', period: 'likely' } });
    const vis = q_visible(t), opt = vis.filter(x => x.optional).map(x => x.key);
    const card = quizCardHtml(t), n = vis.filter(x => !x.optional).length;
    copyTrip(t.id);
    return { opt, card, n, copied: state.draft.quiz, me: QUIZ.filter(x => x.part === 'me').some(x => vis.includes(x)) };
  }, CALIBRATION);
  eq(r.opt, ['period']);
  assert(r.card.includes('1 of ' + r.n + ' answered'), 'the period answer is not counted: ' + r.card);
  eq(r.copied, { drinks: 'most' }, 'period is not copied');
  assert(!r.me, 'About-you questions are never in a trip\'s quiz');
});
// ---- Amendment 6, About you (chat AY)
const ay_her = page => page.evaluate(() => { state.profile = 'her'; update(); });
const ay_pick = (page, key, opt) => page.locator('[data-act="ayPick"][data-id="' + key + '"][data-arg="' + opt + '"]').click();
const ay_key = page => page.evaluate(() => ay_ui.step < ay_qs().length ? ay_qs()[ay_ui.step].key : null);
const ay_me = page => page.evaluate(() => state.me || {});
const ay_ME_KEYS = ['me_vision', 'me_hair_tools', 'me_hair_care', 'me_makeup', 'me_skin', 'me_skin_needs', 'me_sun',
  'me_nails', 'me_jewelry', 'me_nursing'];

test('about you: the home chooser shows on an empty phone, saves and goes away', async ({ page, ctx }) => {
  eq(await page.locator('.q-choose').count(), 1, 'empty phone, no profile');
  assert((await textOf(page, '.q-choose')).includes('Who is this list for?'), 'the question');
  await page.locator('.q-choose [data-act="qProfile"][data-arg="her"]').click();
  eq(await page.evaluate(() => state.profile), 'her');
  eq(await page.locator('.q-choose').count(), 0, 'gone once chosen');
  await page.reload();
  eq(await page.locator('.q-choose').count(), 0, 'still gone after a reload');
  eq(await page.evaluate(() => state.profile), 'her');
  // Men's saves him, and the chooser also goes away
  await page.evaluate(() => __reset());
  await page.locator('.q-choose [data-act="qProfile"][data-arg="him"]').click();
  eq(await page.evaluate(() => [state.profile, document.querySelectorAll('.q-choose').length]), ['him', 0]);
  // never on a phone with trips, even with no profile
  await page.evaluate(cal => { __reset(); __trip(cal); go('home'); }, CALIBRATION);
  eq(await page.evaluate(() => state.profile), null);
  eq(await page.locator('.q-choose').count(), 0, 'a phone with trips');
});

test('about you: Settings switches the list, keeps About-you answers, survives a reload', async ({ page }) => {
  const tid = await page.evaluate(cal => { const t = __trip(cal); go('settings'); return t.id; }, CALIBRATION);
  eq(await page.locator('.q-prof [data-act="qProfile"][aria-pressed="true"]').textContent(), "Men's", 'no profile reads as him');
  eq(await page.locator('.q-prof .q-me').count(), 0, 'no About-you line on his list');
  const built = () => page.evaluate(id => buildList(findTrip(id)).groups.flatMap(g => g.items.map(i => i.id)).sort(), tid);
  const him = await built();
  await page.locator('.q-prof [data-act="qProfile"][data-arg="her"]').click();
  const her = await built();
  assert(JSON.stringify(him) !== JSON.stringify(her), 'the list changes');
  const herIds = await page.evaluate(() => HER_RULES.map(r => r.id));
  assert(her.every(id => herIds.includes(id)), 'every row comes from HER_RULES: ' + her.filter(id => !herIds.includes(id)));
  assert(him.includes('hair-pomade') && !her.includes('hair-pomade'), 'his own rows leave');
  assert((await textOf(page, '.q-prof .q-me')).includes('0 of 9 answered'), await textOf(page, '.q-prof .q-me'));
  eq(await textOf(page, '.q-prof .q-me .btn'), 'Start');
  await page.evaluate(() => { state.me = { me_vision: 'glasses', me_makeup: 'light' }; update(); });
  const herMe = await built();
  assert(['glasses', 'makeup-bag'].every(id => herMe.includes(id) && !her.includes(id)), 'About-you answers add rows');
  assert((await textOf(page, '.q-prof .q-me')).includes('2 of 9 answered'), 'counts');
  eq(await textOf(page, '.q-prof .q-me .btn'), 'Continue');
  // Men's keeps state.me (counting for nothing); Women's brings it back
  await page.locator('.q-prof [data-act="qProfile"][data-arg="him"]').click();
  eq(await built(), him, 'back to his list');
  eq(await page.evaluate(() => [state.me, q_me()]), [{ me_vision: 'glasses', me_makeup: 'light' }, {}]);
  await page.reload();
  eq(await page.evaluate(() => [state.profile, state.me.me_vision]), ['him', 'glasses']);
  await page.locator('.q-prof [data-act="qProfile"][data-arg="her"]').click();
  await page.reload();
  eq(await page.evaluate(() => [state.profile, q_me()]), ['her', { me_vision: 'glasses', me_makeup: 'light' }]);
  eq(await built(), herMe, 'her list, with the About-you rows, again after a reload');
  assert((await textOf(page, '.q-prof .q-me')).includes('2 of 9 answered'), 'still counted');
});

test('about you: steps, only, Back and Skip, clearing, saving midway and a reload', async ({ page }) => {
  await ay_her(page);
  await page.evaluate(() => go('settings'));
  await page.locator('.q-prof [data-act="ayStart"]').click();
  eq(await page.evaluate(() => state.view.name), 'aboutYou');
  assert((await textOf(page, '.q-wrap')).includes('Answer once. It shapes every trip\'s list.'), 'intro');
  eq(await page.locator('[data-act="ayPick"]').count(), 4, 'me_vision options');
  eq(await ay_key(page), 'me_vision');
  // one-choice records and moves on; Back shows it picked; tapping it again clears and stays
  await ay_pick(page, 'me_vision', 'contacts');
  eq(await ay_key(page), 'me_hair_tools');
  eq((await ay_me(page)).me_vision, 'contacts');
  await page.locator('[data-act="ayBack"]').click();
  eq(await page.locator('[data-act="ayPick"][aria-pressed="true"]').getAttribute('data-arg'), 'contacts');
  await ay_pick(page, 'me_vision', 'contacts');
  eq(await ay_key(page), 'me_vision', 'clearing stays');
  assert(!('me_vision' in await ay_me(page)), 'cleared');
  await ay_pick(page, 'me_vision', 'glasses');
  // multi: picks stay on the step; only is exclusive both ways; Next moves on
  await ay_pick(page, 'me_hair_tools', 'dryer');
  await ay_pick(page, 'me_hair_tools', 'curl');
  eq(await ay_key(page), 'me_hair_tools', 'multi stays');
  eq((await ay_me(page)).me_hair_tools, ['dryer', 'curl']);
  assert((await textOf(page, '.q-wrap')).includes('Pick all that apply.'), 'multi hint');
  await ay_pick(page, 'me_hair_tools', 'none');
  eq((await ay_me(page)).me_hair_tools, ['none']);
  await ay_pick(page, 'me_hair_tools', 'straight');
  eq((await ay_me(page)).me_hair_tools, ['straight']);
  await page.locator('[data-act="aySkip"][data-arg="next"]').click();
  eq(await ay_key(page), 'me_hair_care');
  // Skip never changes an answer
  await page.locator('[data-act="aySkip"]:not([data-arg])').click();
  eq(await ay_key(page), 'me_makeup');
  assert(!('me_hair_care' in await ay_me(page)), 'skipped is unanswered');
  await ay_pick(page, 'me_makeup', 'light');
  // saved midway: a reload continues at the first unanswered question (me_hair_care)
  await page.reload();
  eq(await page.evaluate(() => state.view.name), 'aboutYou');
  eq(await ay_key(page), 'me_hair_care');
  eq(await ay_me(page), { me_vision: 'glasses', me_hair_tools: ['straight'], me_makeup: 'light' });
  // never in a trip's quiz: nothing written to trips
  await page.evaluate(() => go('settings'));
  assert((await textOf(page, '.q-prof .q-me')).includes('3 of 9 answered'), 'k of N');
  eq(await textOf(page, '.q-prof .q-me .btn'), 'Continue');
  await page.locator('.q-prof [data-act="ayStart"]').click();
  eq(await ay_key(page), 'me_hair_care', 'Continue picks up at the first unanswered');
});

test('about you: optional nursing, k of N, the done step and its return; never in a trip\'s quiz', async ({ page }) => {
  await ay_her(page);
  const tid = await page.evaluate(cal => { const t = __trip(cal, { quiz: { drinks: 'most' } }); go('trip', t.id); return t.id; }, CALIBRATION);
  // opened from the trip's quiz card
  assert((await textOf(page, '.q-card .q-me')).includes('About you · 0 of 9 answered'), await textOf(page, '.q-card'));
  await page.locator('.q-card [data-act="ayStart"]').click();
  eq(await page.evaluate(() => state.view), { name: 'aboutYou', tripId: tid });
  const pick = { me_vision: 'none', me_hair_tools: 'none', me_hair_care: 'none', me_makeup: 'none', me_skin: 'basic',
    me_skin_needs: 'none', me_sun: 'none', me_nails: 'bare', me_jewelry: 'none' };
  for (let i = 0; i < 12; i++) {
    const key = await ay_key(page);
    if (!key) break;
    if (key === 'me_nursing') {
      const t = await textOf(page, '.q-wrap');
      assert(t.includes('Optional') && t.includes('Your answer stays on this phone.'), t);
      assert((await page.evaluate(() => ay_count())).k === 9, 'all nine counted before nursing');
      await page.locator('[data-act="aySkip"]').click();
      continue;
    }
    assert(!(await textOf(page, '.q-wrap')).includes('Optional'), key + ' is not optional');
    await ay_pick(page, key, pick[key]);
    const kind = await page.evaluate(k => QUIZ.find(x => x.key === k).kind, key);
    if (kind === 'multi') await page.locator('[data-act="aySkip"][data-arg="next"]').click();
  }
  eq(await textOf(page, '.q-h'), 'All set');
  assert((await textOf(page, '.q-wrap')).includes('9 of 9 answered'), 'nursing left out of k of N');
  eq(await textOf(page, '.q-wrap .btn.primary'), 'Back to my list');
  const r = await page.evaluate(id => ({ quiz: findTrip(id).quiz, me: Object.keys(state.me) }), tid);
  eq(r.quiz, { drinks: 'most' }, 'About-you answers never land in a trip\'s quiz');
  eq(r.me.sort(), Object.keys(pick).sort());
  assert(!ay_ME_KEYS.some(k => k in r.quiz), 'no me_ keys in the trip');
  await page.locator('.q-wrap .btn.primary').click();
  eq(await page.evaluate(() => state.view), { name: 'trip', tripId: tid }, 'returns to the trip');
  eq(await page.locator('.q-card .q-me').count(), 0, 'all answered: no line');
  // answering nursing still keeps it out of k of N, and Edit starts at question 1
  await page.evaluate(() => { state.me.me_nursing = 'pump'; go('settings'); });
  assert((await textOf(page, '.q-prof .q-me')).includes('9 of 9 answered'), 'nursing not counted');
  eq(await textOf(page, '.q-prof .q-me .btn'), 'Edit');
  await page.locator('.q-prof [data-act="ayStart"]').click();
  eq(await ay_key(page), 'me_vision', 'Edit starts at 1');
  await page.locator('[data-act="ayDone"]').first().click();
  eq(await page.evaluate(() => state.view.name), 'settings', 'from Settings returns to Settings');
  // Back on the first step returns too
  await page.locator('.q-prof [data-act="ayStart"]').click();
  await page.locator('[data-act="ayBack"]').click();
  eq(await page.evaluate(() => state.view.name), 'settings');
  // on Men's the screen is not reachable
  await page.evaluate(() => { state.profile = 'him'; go('aboutYou'); });
  eq(await page.evaluate(() => state.view.name), 'settings');
});

test('about you: her trip questions; the quiz card line only on her profile with questions left', async ({ page }) => {
  const keys = (ans, her) => page.evaluate(([a, h]) => { state.profile = h ? 'her' : 'him';
    return q_visible(__trip(a)).map(x => x.key); }, [Object.assign({}, CALIBRATION, ans), her]);
  const HERS = ['workwear', 'occasion', 'heels', 'underlayers', 'period'];
  const biz = await keys({}, true);
  assert(biz.includes('workwear'), 'Business: workwear');
  eq(biz[biz.length - 1], 'period', 'period is last');
  assert(!(await keys({ tripType: 'leisure', dressNights: [] }, true)).includes('workwear'), 'Leisure: no workwear');
  assert((await keys({ tripType: 'both' }, true)).includes('workwear'), 'Both: workwear');
  const his = await keys({}, false);
  assert(!HERS.some(k => his.includes(k)), 'Men\'s: none of hers');
  assert(!ay_ME_KEYS.some(k => biz.includes(k)), 'About you is never in a trip quiz');
  // the period step says it is optional and stays on the phone
  await page.evaluate(cal => { state.profile = 'her'; const t = __trip(cal); go('trip', t.id);
    q_ui.tripId = t.id; q_ui.step = q_visible(t).length - 1; go('quiz', t.id); }, CALIBRATION);
  eq(await page.evaluate(() => q_visible(curTrip())[q_ui.step].key), 'period');
  const t = await textOf(page, '.q-wrap');
  assert(t.includes('Optional') && t.includes('Your answer stays on this phone.'), t);
  // the card line: her profile with unanswered questions only
  const line = () => page.evaluate(() => { go('trip', state.trips[0].id); return document.querySelectorAll('.q-card .q-me').length; });
  eq(await line(), 1, 'her, nothing answered');
  await page.evaluate(() => { state.me = { me_vision: 'none', me_hair_tools: ['none'], me_hair_care: ['none'], me_makeup: 'none',
    me_skin: 'basic', me_skin_needs: ['none'], me_sun: ['none'], me_nails: 'bare' }; });
  eq(await line(), 1, 'one left');
  assert((await textOf(page, '.q-card .q-me')).includes('8 of 9'), 'k of N');
  await page.evaluate(() => { state.me.me_jewelry = 'none'; });
  eq(await line(), 0, 'all answered (nursing is optional)');
  await page.evaluate(() => { state.me = {}; state.profile = 'him'; });
  eq(await line(), 0, 'Men\'s: never');
});
//
//
//
// ==== Amendment 8 test block: her trip questions on her tab (chat T3). Its tests go between these two lines. ====
// prefix t3_. Made-up people only ("Person 1", ...). The trip has work days and a dress night, so every her trip
// question shows; a Women's adult gets the trip's work days so her rows match the owner's on her own profile.
const t3_TRIP = { start: '2027-03-02', end: '2027-03-07', tripType: 'both', workDays: 2, transport: 'fly',
  dressNights: ['business'], weather: [], workoutsThere: 1, bags: ['carryon', 'backpack'] };
const t3_MAKE = `(function (ans, kinds, quiz) {
  __reset(); __today('2027-01-20'); state.askReady = false;
  const t = __trip(ans, { quiz: quiz || {} });
  kinds.forEach((k, i) => {
    const m = partyJoin(t, personAdd(Object.assign({ name: 'Person ' + (i + 1) }, k)).id);
    if (m.kind !== 'kid') Object.assign(m.answers, { workDays: ans.workDays, workoutsThere: ans.workoutsThere });
  });
  save();
  return t;
})`;
// in-page: every tab's list and suggestions, as text
const t3_ALL = `(function (t) {
  const out = {};
  tripTabs(t).forEach(tab => {
    const l = buildList(t, tab), c = f_ctx(t, l, tab);
    out[tab] = { list: listItems(l).concat(l.removed).map(i => i.id + '=' + i.count + (i.kit ? '/' + i.kit : '')),
      sug: tab === 'shared' ? [] : f_list(t, l, tab).map(s => s.key + '=' + f_count(s, c)) };
  });
  return out;
})`;
// one answer at a time: [key, option]
const t3_ANSWERS = [['workwear', 'casual'], ['workwear', 'bizcasual'], ['workwear', 'suit'], ['workwear', 'uniform'],
  ['occasion', ['cocktail']], ['occasion', ['gown']], ['occasion', ['none']], ['heels', 'heels'], ['heels', 'flats'],
  ['heels', 'none'], ['underlayers', ['strapless']], ['underlayers', ['slip']], ['period', 'likely'],
  ['period', 'maybe'], ['period', 'no']];
const t3_HIM = { kind: 'him' }, t3_HER = { kind: 'her' }, t3_TEEN = { kind: 'kid', age: 'teen', me: { kd_gender: 'girl' } };

test('t3_: each of her answers changes her rows as it does on her own profile, and nothing else', async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal, answers, kinds]) => {
    const bad = [], rows = l => { const o = {}; listItems(l).forEach(i => { o[i.id] = i.count; }); return o; };
    const diff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => (a[k] || 0) !== (b[k] || 0)).sort()
      .map(k => k + ':' + (a[k] || 0) + '>' + (b[k] || 0));
    let changed = 0;
    answers.forEach(([key, v]) => {
      // the owner on her own profile, with no party: the change this answer makes
      __reset(); __today('2027-01-20'); state.profile = 'her';
      const o = __trip(cal, { quiz: {} }), ownBefore = rows(buildList(o));
      o.quiz[key] = v;
      const ownDiff = diff(ownBefore, rows(buildList(o)));
      // a Women's adult on the owner's (Men's) trip, with the same answer of her own
      const t = eval(mk)(cal, kinds, {}), her = partyOf(t)[1].id, before = eval(all)(t);
      const herBefore = rows(buildList(t, her));
      partyMember(t, her).quiz[key] = v;
      const after = eval(all)(t), d = diff(herBefore, rows(buildList(t, her)));
      if (JSON.stringify(d) !== JSON.stringify(ownDiff)) bad.push(key + '=' + v + ': hers ' + d + ' own ' + ownDiff);
      if (d.length) changed++;
      Object.keys(before).filter(tab => tab !== her).forEach(tab => {
        if (JSON.stringify(before[tab]) !== JSON.stringify(after[tab])) bad.push(key + '=' + v + ' reached ' + tab);
      });
      // her heating patch is a plain row in her bag, never a meds kit
      listItems(buildList(t, her)).forEach(i => { if (i.kit === 'meds') bad.push('meds kit on her tab: ' + i.id); });
    });
    return { bad, changed };
  }, [t3_MAKE, t3_ALL, t3_TRIP, t3_ANSWERS, [t3_HIM, t3_HER, t3_TEEN]]);
  eq(r.bad, []);
  assert(r.changed >= 9, 'most answers change her rows: ' + r.changed);
});

test('t3_: her answers reach her suggestions through her context; the owner\'s never reach her', async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal]) => {
    const t = eval(mk)(cal, [{ kind: 'her' }], {}), her = partyOf(t)[0].id;
    const base = eval(all)(t);
    partyMember(t, her).quiz = { occasion: ['gown'], heels: 'heels', period: 'likely' };
    const mine = tabCtx(t, her).c.q, after = eval(all)(t);
    // the owner on her profile answering all five for herself: nothing changes on the other tab
    partyMember(t, her).quiz = {};
    state.profile = 'her';
    Object.assign(t.quiz, { workwear: 'suit', occasion: ['cocktail', 'gown'], heels: 'heels',
      underlayers: ['strapless', 'slip'], period: 'likely' });
    const ownerQ = eval(all)(t)[her];
    delete state.profile;
    return { q: mine, sugChanged: JSON.stringify(base[her].sug) !== JSON.stringify(after[her].sug),
      you: JSON.stringify(base.me) === JSON.stringify(after.me), ownerQ: JSON.stringify(ownerQ) === JSON.stringify(base[her]), ownerKeys: Object.keys(tabCtx(t, her).c.q) };
  }, [t3_MAKE, t3_ALL, t3_TRIP]);
  eq(r.q.occasion, ['gown']); eq(r.q.heels, 'heels'); eq(r.q.period, 'likely');
  assert(r.sugChanged, 'her answers change her Suggested');
  assert(r.you, 'the owner\'s tab is unchanged');
  assert(r.ownerQ, 'the owner\'s own her trip answers change nothing on her tab');
  for (const k of ['workwear', 'occasion', 'heels', 'underlayers', 'period']) assert(!r.ownerKeys.includes(k), k);
});

test('t3_: the owner\'s own answers (sleep, health, drinks and the rest) change nothing on another tab', async ({ page }) => {
  const r = await page.evaluate(([mk, all, cal]) => {
    const own = { work: ['conference', 'present'], fitness: ['gym', 'run'], drinks: 'most', sleep: 'light',
      health: ['stomach', 'allergies', 'motion'], golf: 'own', skigear: 'own', photos: 'camera', home: ['gifts', 'bottles'],
      downtime: ['read', 'games'], outdoors: ['golf', 'hike'], snow: 'ski', kind: ['vacation'] };
    const out = [];
    for (const kinds of [[{ kind: 'him' }, { kind: 'her' }, { kind: 'kid', age: 'teen' }]]) {
      const t = eval(mk)(cal, kinds, { outdoors: ['golf', 'hike'], snow: 'ski', kind: ['vacation'] });
      const before = eval(all)(t), youBefore = JSON.stringify(before.me);
      Object.assign(t.quiz, own);
      const after = eval(all)(t);
      partyOf(t).forEach(p => out.push([p.kind, JSON.stringify(before[p.id]) === JSON.stringify(after[p.id])]));
      out.push(['shared', JSON.stringify(before.shared) === JSON.stringify(after.shared)]);
      out.push(['you moved', JSON.stringify(after.me) !== youBefore]);
      const q = tabCtx(t, partyOf(t)[0].id).c.q;
      out.push(['trip answers kept', q.snow === 'ski' && q.kind[0] === 'vacation' && !has(q, 'drinks') && !has(q, 'golf')]);
    }
    return out;
  }, [t3_MAKE, t3_ALL, t3_TRIP]);
  r.forEach(([k, ok]) => assert(ok, k));
});

test('t3_: the card and the step flow on her tab; a reload keeps her answers and her place', async ({ page }) => {
  const ids = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(cal, [{ kind: 'her' }, { kind: 'him' }], {});
    go('trip', t.id);
    return partyOf(t).map(p => p.id);
  }, [t3_MAKE, t3_TRIP]);
  eq(await page.locator('.hq-line').count(), 0, 'not on You');
  await page.locator('.ps-tabs [data-arg="' + ids[1] + '"]').click();
  eq(await page.locator('.hq-line').count(), 0, 'not on a Men\'s adult');
  await page.locator('.ps-tabs [data-arg="' + ids[0] + '"]').click();
  eq(await page.locator('.hq-line .sub').textContent(), '0 of 4 answered');
  eq(await page.locator('[data-act="hqStart"]').textContent(), 'Start');
  await page.locator('[data-act="hqStart"]').click();
  eq(await page.locator('h2.q-h').textContent(), 'What do you wear to work there?');
  await page.locator('[data-act="hqPick"][data-arg="suit"]').click();
  await page.locator('[data-act="hqPick"][data-arg="cocktail"]').click();
  await page.reload();
  eq(await page.locator('h2.q-h').textContent(), 'Dressy shoes?', 'continues at the first unanswered');
  await page.locator('[data-act="hqBack"]').click();
  await page.locator('[data-act="hqBack"]').click();
  await page.locator('[data-act="hqBack"]').click();   // Back from question 1 returns to her tab
  const r = await page.evaluate(() => [state.view.name, curTab(state.trips[0])]);
  eq(r, ['trip', ids[0]]);
  eq((await page.locator('.hq-line .sub').textContent()), '2 of 4 answered');
  eq(await page.locator('[data-act="hqStart"]').textContent(), 'Continue');
  await page.locator('[data-act="hqStart"]').click();
  await page.locator('[data-act="hqPick"][data-arg="flats"]').click();
  await page.locator('[data-act="hqPick"][data-arg="slip"]').click();
  await page.locator('[data-act="hqSkip"][data-arg="next"]').click();
  eq(await page.locator('.q-optional').count(), 1, 'period is optional');
  await page.locator('[data-act="hqPick"][data-arg="maybe"]').click();
  eq(await page.locator('h2.q-h').textContent(), 'All set');
  await page.locator('.q-wrap [data-act="hqDone"]').click();
  await page.reload();
  const s = await page.evaluate(ids => {
    const t = state.trips[0];
    return { view: [state.view.name, curTab(t)], quiz: partyMember(t, ids[0]).quiz, him: partyMember(t, ids[1]).quiz,
      owner: t.quiz, saved: cleanState(state).trips[0].party.map(m => m.quiz || null),
      round: JSON.stringify(cleanState(migrate(cleanState(state)))) === JSON.stringify(cleanState(state)) };
  }, ids);
  eq(s.view, ['trip', ids[0]]);
  eq(s.quiz, { workwear: 'suit', occasion: ['cocktail'], heels: 'flats', underlayers: ['slip'], period: 'maybe' });
  eq([s.him, s.owner], [{}, {}]);
  eq(s.saved[1], null, 'an empty quiz leaves the save');
  assert(s.round, 'round trip');
  eq(await page.locator('.hq-line .sub').textContent(), '4 of 4 answered');
  eq(await page.locator('[data-act="hqStart"]').textContent(), 'Edit');
});

test('t3_: Copy trip carries her answers, not the period one; a kid never has any', async ({ page }) => {
  const r = await page.evaluate(([mk, cal]) => {
    const t = eval(mk)(cal, [{ kind: 'her' }, { kind: 'kid', age: 'teen', me: { kd_gender: 'girl' } }], {});
    const [her, teen] = partyOf(t).map(p => p.id);
    partyMember(t, her).quiz = { workwear: 'bizcasual', occasion: ['gown'], period: 'likely' };
    // a hand-edited save that gives the teen answers: migrate drops them, and she never reads any
    const raw = cleanState(state);
    raw.trips[0].party.find(m => m.id === teen).quiz = { period: 'likely', occasion: ['gown'] };
    raw.trips[0].party.find(m => m.id === her).quiz.bogus = 'x';
    const m = migrate(raw), kidQ = partyMember(m.trips[0], teen).quiz, herQ = partyMember(m.trips[0], her).quiz;
    save();
    copyTrip(t.id);
    const c = commitDraft();
    return { copy: partyMember(c, her).quiz, kidQ, herQ, teenHas: listItems(buildList(t, teen)).some(i => i.id === 'heat-patch'),
      orig: partyMember(t, her).quiz };
  }, [t3_MAKE, t3_TRIP]);
  eq(r.copy, { workwear: 'bizcasual', occasion: ['gown'] });
  eq(r.orig, { workwear: 'bizcasual', occasion: ['gown'], period: 'likely' });
  eq(r.kidQ, {});
  eq(r.herQ, { workwear: 'bizcasual', occasion: ['gown'], period: 'likely' });
  assert(!r.teenHas, 'no heating patch for a teen');
});

// in-page: every tab of a small matrix of family trips (nothing the owner answers about himself, no her answers) and
// of save-r7's trip. tests/fixtures/t3-before.json is this function's result on the build before T3 (T2's 56d0765; rebuilt when T2 and T3 merged).
const t3_MATRIX = `(function (all, r7) {
  const out = {}, me = { me_makeup: 'full', me_hair_tools: ['dryer'] };
  ['work', 'leisure', 'both'].forEach(type => [[], ['cocktail', 'business']].forEach(dress =>
    [{}, { sea: 'cruise', formal: 'two', kind: ['event'], event: ['wedding'] }].forEach((quiz, qi) => {
      __reset(); __today('2027-01-20');
      const t = __trip({ start: '2027-03-02', end: '2027-03-07', tripType: type, workDays: type === 'leisure' ? 0 : 2,
        transport: 'fly', dressNights: dress, weather: ['hot'], workoutsThere: 1, bags: ['checked', 'backpack'] },
        { quiz: clone(quiz) });
      [{ kind: 'him' }, { kind: 'her', me }, { kind: 'kid', age: 'teen', me: { kd_gender: 'girl' } },
        { kind: 'kid', age: 'toddler' }].forEach((k, i) => {
        const m = partyJoin(t, personAdd(Object.assign({ name: 'Person ' + (i + 1) }, k)).id);
        if (m.kind !== 'kid') m.answers.workDays = type === 'leisure' ? 0 : 2;
      });
      const r = eval(all)(t), named = {};
      tripTabs(t).forEach((tab, i) => { named[i] = r[tab]; });
      out[type + '/' + dress.length + '/' + qi] = named;
    })));
  localStorage.setItem('pack-list-v1', r7);
  state = loadState(); __today('2027-01-20');
  const t = state.trips[0], r = eval(all)(t), named = {};
  tripTabs(t).forEach((tab, i) => { named[i] = r[tab]; });
  out.r7 = named;
  return out;
})`;

test('t3_: with none of her questions answered, every tab builds exactly as before T3', async ({ page }) => {
  const fs = require('fs'), fx = n => fs.readFileSync(path.resolve(__dirname, 'fixtures', n), 'utf8');
  const r = await page.evaluate(([m, all, r7]) => eval(m)(all, r7), [t3_MATRIX, t3_ALL, fx('save-r7.json')]);
  const want = JSON.parse(fx('t3-before.json'));
  eq(Object.keys(r).length, 13);
  Object.keys(want).forEach(k => eq(r[k], want[k], k));
});
// ==== end T3 tests ====
// ==== X tests (round 8, chat X1: fixes and fixtures) ====
const x_fs = require('fs');
const x_fix = n => x_fs.readFileSync(path.resolve(__dirname, 'fixtures', 'save-' + n + '.json'), 'utf8');

for (const x_n of ['r6', 'r7']) {
  test('x_ fixtures: save-' + x_n + ' loads, round-trips whole and every tab builds', async ({ page }) => {
    const raw = x_fix(x_n), saved = JSON.parse(raw);
    await page.evaluate(r => localStorage.setItem('pack-list-v1', r), raw);
    await page.reload();
    const r = await page.evaluate(saved => {
      const again = cleanState(migrate(JSON.parse(JSON.stringify(saved))));
      const t = state.trips[0];
      const tabs = tripTabs(t).map(tab => { const l = buildList(t, tab); return [tab, l.groups.reduce((n, g) => n + g.items.length, 0)]; });
      return { banner: ui.banner, again, resaved: cleanState(state), tabs, ids: state.trips.map(t => t.id),
        people: state.people.length };
    }, saved);
    eq(r.banner, '');
    eq(r.again, saved, 'migrate then cleanState loses nothing');
    eq(r.resaved, saved, 'the loaded state saves back unchanged');
    eq(r.ids, saved.trips.map(t => t.id));
    assert(r.tabs.every(t => t[1] > 0), JSON.stringify(r.tabs));
    if (x_n === 'r7') eq(r.tabs.map(t => t[0]), ['me', 'p-ann', 'p-bo', 'p-cy', 'p-di', 'p-ed', 'shared']);
    else eq([r.tabs.length, r.people], [1, 0]);
  });
}

test('x_ Business trip: a person\'s tab gets no dress nights; Leisure and Both follow the trip', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2026-12-01');
    state.people = [migratePerson({ id: 'p-ann', name: 'Ann', kind: 'her' })];
    const out = {};
    for (const tripType of ['work', 'leisure', 'both']) {
      const t = __trip({ start: '2027-01-10', end: '2027-01-13', tripType, dressNights: ['business', 'casual'] });
      partyJoin(t, 'p-ann');
      out[tripType] = [personAnswers(t, partyMember(t, 'p-ann')).dressNights, t.answers.dressNights];
    }
    return out;
  });
  eq(r.work, [[], ['business', 'casual']]);
  eq(r.leisure[0], ['business', 'casual']);
  eq(r.both[0], ['business', 'casual']);
});

test('x_ her first trip starts Leisure with no work or workouts; his and later trips are unchanged', async ({ page }) => {
  const r = await page.evaluate(() => {
    const pick = d => [d.answers.tripType, d.answers.workDays, d.answers.workoutsThere, d.answers.leaveDayWorkout];
    __today('2026-12-01');
    state.profile = 'her';
    openNewTrip(); const her1 = pick(state.draft);
    state.draft = null; state.profile = null;
    openNewTrip(); const him = pick(state.draft);
    state.draft = null; state.profile = 'her';
    __trip({ start: '2027-01-10', end: '2027-01-13', tripType: 'work', workDays: 3, workoutsThere: 2 });
    openNewTrip(); const her2 = state.draft.answers.tripType;
    return { her1, him, her2 };
  });
  eq(r.her1, ['leisure', 0, 0, false]);
  eq(r.him, ['work', 3, 3, true]);
  eq(r.her2, 'work', 'a later trip starts as a work trip as before');
});

test('x_ diaper entries need a little one in diapers', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2026-12-01');
    const make = (kids, quiz) => {
      __reset(); __today('2026-12-01');
      state.people = kids.map((k, i) => migratePerson({ id: 'p-k' + i, name: 'Kid' + i, kind: 'kid', age: k[0], me: k[1] }));
      const t = __trip({ start: '2027-01-10', end: '2027-01-13', tripType: 'leisure', workDays: 0 }, { quiz });
      kids.forEach((k, i) => partyJoin(t, 'p-k' + i));
      const keys = [];
      tripTabs(t).filter(x => x !== 'shared').forEach(tab => f_list(t, buildList(t, tab), tab).forEach(s => keys.push(s.key)));
      return ['swim-diapers', 'kid-diaper-bags'].filter(k => keys.includes(k));
    };
    const q = { outdoors: ['water'], stay: 'rental' };
    return {
      baby: make([['baby', {}]], q), toddlerYes: make([['toddler', { kd_diapers: 'yes' }]], q),
      toddlerNoAnswer: make([['toddler', {}]], q), toddlerNo: make([['toddler', { kd_diapers: 'no' }]], q),
      child: make([['child', {}]], q), none: make([], Object.assign({ who: ['baby'] }, q)),
    };
  });
  eq(r.baby, ['swim-diapers', 'kid-diaper-bags']);
  eq(r.toddlerYes, ['swim-diapers', 'kid-diaper-bags']);
  eq(r.toddlerNoAnswer, ['swim-diapers', 'kid-diaper-bags']);
  eq(r.toddlerNo, []);
  eq(r.child, []);
  eq(r.none, ['swim-diapers', 'kid-diaper-bags'], 'with no party the who answer stands in');
});

test('x_ sarong is hers only; cover-up stays for anyone', async ({ page }) => {
  const r = await page.evaluate(() => {
    const keys = prof => {
      __reset(); __today('2026-12-01'); state.profile = prof;
      const t = __trip({ start: '2027-01-10', end: '2027-01-13', tripType: 'leisure', workDays: 0 }, { quiz: { sea: 'beach' } });
      return f_list(t, buildList(t)).map(s => s.key);
    };
    return { him: keys(null), her: keys('her') };
  });
  assert(!r.him.includes('sarong'), 'his list has no sarong');
  assert(r.her.includes('sarong'), 'her list keeps it');
  assert(r.him.includes('cover-up') || r.her.includes('cover-up'), 'cover-up still shows');
});

test('x_ after a reload the selected tab is scrolled into view in the tab row', async ({ page }) => {
  const raw = JSON.parse(x_fix('r7'));
  raw.view = { name: 'trip', tripId: raw.trips[0].id, tab: 'p-ed' };
  await page.evaluate(r => localStorage.setItem('pack-list-v1', r), JSON.stringify(raw));
  await page.reload();
  const r = await page.evaluate(() => {
    const nav = document.querySelector('.ps-tabs'), sel = nav.querySelector('[aria-selected="true"]');
    const n = nav.getBoundingClientRect(), s = sel.getBoundingClientRect();
    return { text: sel.textContent, scrolled: nav.scrollLeft, inView: s.left >= n.left - 1 && s.right <= n.right + 1 };
  });
  eq(r.text, 'Ed');
  assert(r.scrolled > 0 && r.inView, JSON.stringify(r));
});
// ==== end X tests ====

// ==== S1 tests ====
// Amendment 8 (J8): send a family trip to another phone, open one someone sent. Made-up names only.
const s1_TRIP_KEYS = ['intl', 'flight', 'drive', 'around', 'stay', 'pool', 'kind', 'event', 'vacation', 'sea',
  'beachdays', 'beachsetup', 'beachact', 'portdays', 'excursions', 'cabin', 'formal', 'embark', 'snow', 'skidays',
  'outdoors', 'bugs', 'altitude', 'tz', 'laundry'];
// in-page: a 5-person beach trip (the owner, a Women's adult, a Men's adult, a teen and a toddler), with answers,
// overlays, ticks and skipped suggestions on several tabs. Gives the trip.
const s1_MAKE = `(function () {
  __today('2027-01-20');
  const t = __trip({ start: '2027-03-02', end: '2027-03-07', tripType: 'leisure', workDays: 0, transport: 'fly',
    dressNights: ['bizcasual'], weather: ['hot'], workoutsThere: 2, leaveDayWorkout: true, bags: ['checked', 'backpack'] },
    { name: 'Beach week', quiz: { sea: 'beach', beachdays: '4', beachsetup: 'public', beachact: ['snorkel'],
      stay: 'rental', pool: 'yes', flight: 'long', outdoors: ['water'], bugs: 'yes', laundry: 'yes',
      sleep: 'light', health: ['motion'], drinks: 'most', fitness: ['gym'], downtime: ['read'] },
      place: { name: 'Testport', region: 'Somewhere', country: 'Nowhere', lat: 20.5, lon: -156.2 } });
  const ppl = [{ name: 'Adult One', kind: 'her', me: { me_makeup: 'full', me_hair_tools: ['dryer'] } },
    { name: 'Adult Two', kind: 'him' }, { name: 'Teen One', kind: 'kid', age: 'teen', me: { kd_gender: 'girl' } },
    { name: 'Kid One', kind: 'kid', age: 'toddler', me: { kd_diapers: 'yes', kd_naps: 'yes' } }]
    .map(p => partyJoin(t, personAdd(p).id));
  const [her, him, teen, tod] = ppl;
  her.quiz = { occasion: ['cocktail'], heels: 'flats', period: 'likely' };
  her.overlay.counts.socks = 3;
  her.overlay.extras.push({ id: 'x-sun-hat-big', name: 'Big sun hat', bag: 'checked', count: 1, last: false,
    consumable: false, kit: null, schedule: null, spare: 0 });
  him.answers.workoutsThere = 1;
  teen.overlay.removed.push('k-tn-headphones');
  tod.overlay.counts['k-td-socks'] = 9;
  t.shared.overlay.extras.push({ id: 'x-beach-tent', name: 'Beach tent', bag: 'checked', count: 1, last: false,
    consumable: false, kit: null, schedule: null, spare: 0 });
  t.packed.socks = 6; her.packed.socks = 3; t.shared.packed.toothpaste = 1; teen.repacked['k-tn-shirts'] = 5;
  t.suggestSkipped.push('sunscreen'); her.suggestSkipped = ['beach-bag'];
  update();
  return t;
})`;
const s1_ctx = ctx => ctx.browser().newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Denver',
  acceptDownloads: true });

test('s1_ send on one page, open on another with the other profile: every tab builds', async ({ page, ctx }) => {
  const fs = require('fs');
  await page.evaluate(mk => { eval(mk)(); state.view.tab = undefined; }, s1_MAKE);
  await page.evaluate(() => { navigator.share = undefined; go('trip', state.trips[0].id); });
  await page.locator('[data-act="s1Open"]').first().click();
  await page.locator('#s1-name').fill('Sam Test');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="s1Send"]').click()]);
  eq(dl.suggestedFilename(), 'pack-list-trip-2027-03-02.json');
  const text = fs.readFileSync(await dl.path(), 'utf8'), file = JSON.parse(text);
  assert((await textOf(page, '.msg')).includes('Saved as pack-list-trip-2027-03-02.json'), 'says where it went');
  eq([file.kind, file.v, file.people.length], ['pack-list-trip', 1, 5]);
  eq(file.people.map(p => [p.name, p.kind, p.age || null, !!p.sender]), [['Adult One', 'her', null, false],
    ['Adult Two', 'him', null, false], ['Teen One', 'kid', 'teen', false], ['Kid One', 'kid', 'toddler', false],
    ['Sam Test', 'him', null, true]]);
  eq(file.trip.quiz, { flight: 'long', stay: 'rental', pool: 'yes', sea: 'beach', beachdays: '4',
    beachsetup: 'public', beachact: ['snorkel'], outdoors: ['water'], bugs: 'yes', laundry: 'yes' });
  eq(Object.keys(file.trip.quiz).filter(k => !s1_TRIP_KEYS.includes(k)), [], 'trip-wide keys only');
  eq(file.people[0].quiz, { occasion: ['cocktail'], heels: 'flats' }, 'her answers travel, never period');
  eq(file.people[4].answers, { workDays: 0, workoutsThere: 2, leaveDayWorkout: true }, 'the sender\'s own workouts');
  assert(text.length < 8000, 'a small file: ' + text.length + ' bytes');

  // the other phone: Women's, with a saved person and an every-trip item of its own
  const ctx2 = await s1_ctx(ctx), p2 = await ctx2.newPage(), errs = [];
  p2.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p2.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p2.goto(PAGE_URL);
  await p2.evaluate(() => {
    __reset(); __today('2027-01-21'); state.profile = 'her'; state.me = { me_makeup: 'light' };
    personAdd({ name: 'Saved Friend', kind: 'him' });
    state.standing.add.push(migrateExtra({ id: 'x-travel-pillow', name: 'Travel pillow', bag: 'carryon' }));
    go('settings');
  });
  const before = await p2.evaluate(() => JSON.stringify(state.people));
  await p2.setInputFiles('[data-change="s1File"]',
    { name: 'pack-list-trip-2027-03-02.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await p2.waitForSelector('.s1-who');
  eq((await p2.locator('.s1-who b').allTextContents()), ['Adult One', 'Adult Two', 'Teen One', 'Kid One', 'Sam Test']);
  assert((await p2.locator('.s1-who').nth(4).textContent()).includes('sent it'), 'the sender is marked');
  await p2.locator('.s1-who').nth(0).click();
  await p2.waitForSelector('.ps-tabs');
  const r = await p2.evaluate(() => {
    const t = state.trips[0], tabs = tripTabs(t), built = {};
    tabs.forEach(tab => { built[tab] = listItems(buildList(t, tab)).length; });
    return { n: state.trips.length, view: state.view.name, names: partyOf(t).map(p => p.name), tabs: tabs.length, built,
      kinds: partyOf(t).map(p => p.kind), quiz: t.quiz, a: t.answers, mine: listItems(buildList(t)).map(i => i.id),
      packed: [t.packed, t.repacked].concat(tabs.map(tab => tabRec(t, tab).packed), tabs.map(tab => tabRec(t, tab).repacked)),
      skipped: [t.suggestSkipped].concat(partyOf(t).map(p => p.suggestSkipped)),
      shared: t.shared.overlay.extras.map(x => x.name), him: partyOf(t)[0].answers, teen: partyOf(t)[1].overlay.removed,
      tod: partyOf(t)[2].overlay.counts, people: JSON.stringify(state.people), place: t.place && t.place.name,
      fc: t.forecast, savedIds: state.people.map(p => p.id), partyIds: partyOf(t).map(p => p.id) };
  });
  eq([r.n, r.view, r.names, r.kinds, r.tabs], [1, 'trip', ['Adult Two', 'Teen One', 'Kid One', 'Sam Test'],
    ['him', 'kid', 'kid', 'him'], 6]);
  Object.keys(r.built).forEach(tab => assert(r.built[tab] > 0, 'tab ' + tab + ' builds'));
  eq(r.quiz, Object.assign({}, file.trip.quiz, { occasion: ['cocktail'], heels: 'flats' }), 'her own answers are hers');
  eq([r.a.workDays, r.a.workoutsThere, r.a.leaveDayWorkout, r.a.tripType, r.a.dressNights, r.a.transport],
    [0, 0, false, 'leisure', ['bizcasual'], 'fly'], 'her own work days and workouts');
  assert(r.mine.includes('x-travel-pillow'), 'her every-trip item is on her own list');
  assert(r.mine.includes('x-sun-hat-big'), 'the change made on her tab comes along');
  eq(r.packed.filter(p => Object.keys(p).length), [], 'ticks start empty');
  eq(r.skipped.filter(s => s.length), [], 'no skipped suggestions');
  eq(r.shared, ['Beach tent']);
  eq([r.him.workoutsThere, r.teen, r.tod], [1, ['k-tn-headphones'], { 'k-td-socks': 9 }]);
  eq([r.people, r.place, r.fc], [before, 'Testport', null], 'saved people untouched; place, no forecast');
  eq(r.partyIds.filter(id => r.savedIds.includes(id)), [], 'trip snapshots, not saved people');
  // every tab shows on screen
  for (let i = 0; i < 6; i++) {
    await p2.locator('.ps-tabs [role="tab"], .ps-tabs button').nth(i).click();
    assert((await p2.locator('.trip-head .bar-label').textContent()).includes('of'), 'tab ' + i + ' shows');
  }
  await p2.reload();
  eq(await p2.evaluate(() => [state.trips.length, partyOf(state.trips[0]).length]), [1, 4], 'kept after a reload');
  await ctx2.close();
  eq(errs, []);
});

test('s1_ privacy: the file holds nothing from the never-list', async ({ page }) => {
  const r = await page.evaluate(mk => {
    state.profile = 'her';
    state.me = { me_makeup: 'full', me_nursing: 'yes' };
    applySetupCode(readSetupCode(makeSetupCode([{ id: 'x-weekly-dose', name: 'Weekly dose', kit: 'meds' }])));
    state.standing.add.push(migrateExtra({ id: 'x-allergy-spray', name: 'Allergy spray', kit: 'meds' }));
    state.standing.add.push(migrateExtra({ id: 'x-lucky-socks', name: 'Lucky socks zz' }));
    state.standing.remove.push('hat');
    state.standing.never.push('floss');
    state.standing.last.socks = 'in';
    const t = eval(mk)();
    t.quiz.period = 'likely'; t.quiz.workwear = 'suit'; t.quiz.occasion = ['gown'];
    t.overlay.extras.push(migrateExtra({ id: 'x-daily-packs', name: 'Daily packs', kit: 'meds' }));
    t.overlay.counts.underwear = 9;
    t.notes.forgot.push({ id: 'f-1', text: 'Forgotten thing zz', bag: 'carryon', handled: false });
    t.notes.unneeded.push({ itemId: 'jeans', handled: false });
    t.forecast = { fetchedAt: 1, days: [{ date: '2027-03-02', hi: 90, lo: 70, pop: 10 }], suggests: [], declined: [] };
    const her = partyOf(t)[0];
    her.overlay.counts['period-products'] = 2;
    her.overlay.removed.push('period-underwear');
    her.overlay.bags['period-purse-kit'] = 'checked';
    her.overlay.extras.push(migrateExtra({ id: 'x-her-pills', name: 'Her pills zz', kit: 'meds' }));
    update();
    const herIds = listItems(buildList(t, her.id)).concat(buildList(t, her.id).removed).map(i => i.id);
    const text = JSON.stringify(s1_file(t, 'Sam Test'));
    return { text, file: JSON.parse(text), herIds, ownerOnly: OWNER_ONLY, ownerKeys: OWNER_QUIZ_KEYS };
  }, s1_MAKE);
  assert(['period-products', 'period-underwear', 'period-purse-kit'].every(id => r.herIds.includes(id)),
    'her period answer puts those rows on her tab');
  const never = ['Weekly dose', 'x-weekly-dose', 'Allergy spray', 'Lucky socks zz', 'Daily packs', 'Forgotten thing zz',
    'Her pills zz', 'me_nursing', 'period', '"packed"', '"repacked"', 'suggestSkipped', 'forecast', 'standing',
    '"notes"', '"never"', 'Merrill', '"hat"', '"floss"', 'unneeded', '"underwear"', '"meds"']
    .concat(r.ownerOnly.map(id => '"' + id + '"'), ['"gown"', '"suit"', '"light"', '"motion"', '"most"']);
  eq(never.filter(s => r.text.includes(s)), [], 'none of the never-list');
  // the owner's own quiz keys appear only as her own answers (occasion, heels), never anywhere else
  eq(r.file.people[0].quiz, { occasion: ['cocktail'], heels: 'flats' });
  const rest = JSON.stringify(Object.assign({}, r.file, { people: r.file.people.map(p => Object.assign({}, p, { quiz: undefined })) }));
  eq(r.ownerKeys.filter(k => rest.includes('"' + k + '"')), [], 'no owner quiz key');
  eq(r.file.people[0].overlay.counts, { socks: 3 }, 'her other changes stay');
  eq(r.file.people[4], { name: 'Sam Test', kind: 'her', me: { me_makeup: 'full' }, answers: { workDays: 0, workoutsThere: 2,
    leaveDayWorkout: true }, sender: true }, 'the sender: name, kind, About you without nursing, no overlay');
  eq(Object.keys(r.file).sort(), ['kind', 'people', 'shared', 'trip', 'v']);
  eq(Object.keys(r.file.trip).sort(), ['answers', 'end', 'name', 'place', 'quiz', 'start']);
});

test('s1_ malformed, newer and oversized files are refused with a plain line', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal, { name: 'Mine' }); go('settings'); }, CALIBRATION);
  const ok = { kind: 'pack-list-trip', v: 1, trip: { start: '2027-03-02', end: '2027-03-05' },
    people: [{ name: 'A', kind: 'him' }, { name: 'B', kind: 'her', sender: true }] };
  const cases = [
    ['not json', 'this is not json {', 'isn\'t a trip'],
    ['a backup', JSON.stringify({ v: 1, trips: [] }), 'isn\'t a trip'],
    ['bad dates', JSON.stringify(Object.assign({}, ok, { trip: { start: '2027-03-05', end: '2027-03-02' } })), 'isn\'t a trip'],
    ['no people', JSON.stringify(Object.assign({}, ok, { people: [] })), 'isn\'t a trip'],
    ['a person not an object', JSON.stringify(Object.assign({}, ok, { people: ['A'] })), 'isn\'t a trip'],
    ['newer', JSON.stringify(Object.assign({}, ok, { v: 2 })), 'newer Pack List'],
    ['too big', JSON.stringify(Object.assign({}, ok, { pad: 'x'.repeat(300 * 1024) })), 'too big'],
  ];
  for (const [label, body, line] of cases) {
    await page.setInputFiles('[data-change="s1File"]',
      { name: 'trip.json', mimeType: 'application/json', buffer: Buffer.from(body) });
    await page.waitForSelector('.s1-open .msg.bad');
    assert((await textOf(page, '.s1-open .msg')).includes(line), label + ': ' + await textOf(page, '.s1-open .msg'));
    eq(await page.locator('.s1-who').count(), 0, label + ': nothing to pick');
    await page.evaluate(() => { s1_ui.openMsg = ''; render(); });
  }
  eq(await page.evaluate(() => state.trips.map(t => t.name)), ['Mine'], 'nothing added');
  // a good file asks, and Cancel adds nothing
  await page.setInputFiles('[data-change="s1File"]',
    { name: 'trip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ok)) });
  await page.waitForSelector('.s1-who');
  await page.locator('[data-act="s1Cancel"]').click();
  eq(await page.evaluate(() => state.trips.length), 1);
  eq(await page.evaluate(() => [s1_read('x'.repeat(300 * 1024)).msg.includes('too big'), !!s1_read(JSON.stringify(
    { kind: 'pack-list-trip', v: 1, trip: { start: '2027-03-02', end: '2027-03-05' }, people: Array(31).fill({}) })).file]),
    [true, false], 'too many people');
});

test('s1_ open: everyone goes through migrateParty; the receiver\'s saved people are untouched', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2027-01-20');
    personAdd({ name: 'Saved One', kind: 'her', me: { me_makeup: 'full' } });
    personAdd({ name: 'Saved Kid', kind: 'kid', age: 'child' });
    const savedBefore = JSON.stringify(state.people);
    const f = { kind: 'pack-list-trip', v: 1,
      trip: { name: 'Lake', start: '2027-03-02', end: '2027-03-05', answers: { tripType: 'work', dressNights: ['business'],
        transport: 'drive', weather: [], bags: ['carryon'], workDays: 9 },
        quiz: { stay: 'hotel', sleep: 'light', period: 'likely', who: ['alone'], bogus: 'x', workwear: 'suit' } },
      people: [
        { name: 'Kid Q', kind: 'kid', age: 'teen', me: { kd_gender: 'boy', kd_bogus: 'x', me_makeup: 'full' },
          quiz: { period: 'likely', occasion: ['gown'] }, answers: { workDays: 3, workoutsThere: 2 },
          packed: { socks: 2 }, repacked: { socks: 2 }, suggestSkipped: ['x'], bogus: 1, id: 'p-taken' },
        { name: 'Her Q', kind: 'her', me: { me_makeup: 'light', me_nursing: 'yes' },
          quiz: { period: 'likely', heels: 'flats', bogus: 'x' }, overlay: { counts: { socks: 4 } } },
        { name: 'Sender Q', kind: 'him', answers: { workDays: 2, workoutsThere: 1, leaveDayWorkout: true }, sender: true },
      ] };
    const a = s1_import(f, 2), b = s1_import(f, 1), c = s1_import(f, 0);
    const pick = t => partyOf(t).map(p => ({ name: p.name, kind: p.kind, age: p.age, me: p.me, quiz: p.quiz,
      answers: p.answers, packed: p.packed, repacked: p.repacked, skipped: p.suggestSkipped, keys: Object.keys(p).sort() }));
    return { savedBefore, savedAfter: JSON.stringify(state.people), n: state.trips.length,
      a: { answers: a.answers, quiz: a.quiz, party: pick(a), comp: listItems(buildList(a)).some(i => i.id === 'computer') },
      b: { answers: b.answers, quiz: b.quiz, ov: b.overlay.counts, party: pick(b),
        comp: listItems(buildList(b)).some(i => i.id === 'computer') },
      c: { answers: c.answers, quiz: c.quiz }, keys: Object.keys(partyMember(a, partyOf(a)[0].id)).sort(),
      ids: [a, b, c].map(t => t.id), pids: partyOf(a).map(p => p.id) };
  });
  eq(r.savedAfter, r.savedBefore, 'saved people untouched');
  eq(r.n, 3, 'each open adds a new trip');
  eq(new Set(r.ids).size, 3);
  assert(!r.pids.includes('p-taken'), 'new ids');
  // the sender chosen: their work days, Business kept with its dress nights
  eq([r.a.answers.tripType, r.a.answers.workDays, r.a.answers.workoutsThere, r.a.answers.leaveDayWorkout,
    r.a.answers.dressNights], ['work', 2, 1, true, ['business']]);
  assert(r.a.comp, 'a working receiver gets the computer');
  eq(r.a.quiz, { stay: 'hotel' }, 'trip-wide keys only; the sender\'s own never come in');
  const kid = r.a.party[0], her = r.a.party[1];
  eq([kid.me, kid.quiz, kid.answers.workDays, kid.answers.workoutsThere, kid.packed, kid.repacked, kid.skipped],
    [{ kd_gender: 'boy', kd_bogus: 'x' }, {}, 0, 0, {}, {}, []], 'a kid: no quiz, no work, no ticks');
  eq(r.keys, ['age', 'answers', 'id', 'kind', 'me', 'name', 'overlay', 'packed', 'quiz', 'repacked', 'suggestSkipped']);
  eq([her.me, her.quiz], [{ me_makeup: 'light' }, { heels: 'flats' }], 'her: no nursing, no period, no unknown key');
  // a non-working adult chosen on a Business trip: Leisure, without the sender's work dinners or the computer
  eq([r.b.answers.tripType, r.b.answers.workDays, r.b.answers.dressNights, r.b.comp], ['leisure', 0, [], false]);
  eq(r.b.quiz, { stay: 'hotel', heels: 'flats' }, 'her own answers are hers, never period');
  eq(r.b.ov, { socks: 4 }, 'her tab\'s changes come with her');
  eq(r.b.party.map(p => p.name), ['Kid Q', 'Sender Q']);
  eq([r.c.answers.tripType, r.c.answers.workDays, r.c.quiz], ['leisure', 0, { stay: 'hotel' }], 'a kid chosen');
});

test('s1_ Send this trip shows on family trips only', async ({ page }) => {
  await page.evaluate(cal => { __trip(cal, { name: 'Solo' }); go('trip', state.trips[0].id); }, CALIBRATION);
  eq(await page.locator('[data-act="s1Open"]').count(), 0, 'no party, no Send');
  await page.evaluate(() => { partyJoin(state.trips[0], personAdd({ name: 'Adult Two', kind: 'him' }).id); update(); });
  eq(await page.locator('[data-act="s1Open"]').count(), 1);
  await page.locator('[data-act="s1Open"]').click();
  await page.locator('[data-act="s1Send"]').click();
  assert((await textOf(page, '.msg.bad')).includes('Add your name first'), 'a name is needed');
  eq(await page.evaluate(() => document.activeElement.id), 's1-name');
  await page.locator('[data-act="openTrip"]').first().click();
  eq(await page.evaluate(() => state.view.name), 'trip');
});

test('s1_ a suggestion added only because of her period answer stays behind; her other adds travel', async ({ page }) => {
  const r = await page.evaluate(() => {
    __today('2027-01-20');
    const t = __trip({ start: '2027-03-02', end: '2027-03-05', tripType: 'leisure', workDays: 0, transport: 'drive' },
      { quiz: { stay: 'hotel' } });
    const her = partyJoin(t, personAdd({ name: 'Adult One', kind: 'her' }).id);
    const shows = () => f_list(t, buildList(t, her.id), her.id).map(s => s.key);
    const before = shows().includes('backup-bottoms');
    her.quiz.period = 'likely';
    const withIt = shows().includes('backup-bottoms');
    // her Adds from her Suggested: backup-bottoms (only with period), and an extra of her own
    her.overlay.extras.push(f_extra(SUGGESTIONS.find(s => s.key === 'backup-bottoms')));
    her.overlay.counts['r-backup-bottoms'] = 2;
    her.overlay.bags['r-backup-bottoms'] = 'checked';
    her.overlay.extras.push(migrateExtra({ id: 'x-big-hat', name: 'Big hat' }));
    update();
    const f = s1_file(t, 'Sam Test');
    return { before, withIt, text: JSON.stringify(f), extras: f.people[0].overlay.extras.map(x => x.id),
      added: her.overlay.extras.map(x => x.id) };
  });
  eq([r.before, r.withIt], [false, true], 'backup-bottoms shows on her tab only with her period answer');
  assert(r.added.includes('r-backup-bottoms'), 'Add put it in her overlay: ' + r.added);
  eq(r.extras, ['x-big-hat'], 'her other extras still travel');
  assert(!r.text.includes('backup-bottoms'), 'no trace of it in the file');
});

test('s1_ a phone that never chose its list takes the picked adult\'s; a chosen one stays', async ({ page }) => {
  const r = await page.evaluate(() => {
    const f = { kind: 'pack-list-trip', v: 1, trip: { start: '2027-03-02', end: '2027-03-05',
      answers: { tripType: 'leisure' } },
      people: [{ name: 'Adult One', kind: 'her', me: { me_makeup: 'full' } }, { name: 'Teen One', kind: 'kid', age: 'teen' },
        { name: 'Sam Test', kind: 'him', sender: true }] };
    const run = (profile, pick) => {
      __reset(); __today('2027-01-20'); state.profile = profile;
      const t = s1_import(f, pick), ids = listItems(buildList(t)).map(i => i.id);
      return { profile: state.profile, me: state.me, her: ids.includes('period-products') || ids.includes('makeup-bag') ||
        ids.some(id => HER_RULES.some(x => x.id === id) && !RULES.some(x => x.id === id)),
        his: ['ipad', 'contacts', 'hair-pomade'].filter(id => ids.includes(id)) };
    };
    return { fresh: run(null, 0), him: run('him', 0), kid: run(null, 1), herPhone: run('her', 2) };
  });
  eq([r.fresh.profile, r.fresh.me, r.fresh.her, r.fresh.his], ['her', {}, true, []], 'a fresh phone gets her list');
  eq([r.him.profile, r.him.his.length > 0], ['him', true], 'a chosen profile never changes');
  eq(r.kid.profile, null, 'a kid pick changes nothing');
  eq(r.herPhone.profile, 'her');
  // the same through Settings on a fresh page
  const f = { kind: 'pack-list-trip', v: 1, trip: { start: '2027-03-02', end: '2027-03-05' },
    people: [{ name: 'Adult One', kind: 'her' }, { name: 'Sam Test', kind: 'him', sender: true }] };
  await page.evaluate(() => { __reset(); __today('2027-01-20'); go('settings'); });
  await page.setInputFiles('[data-change="s1File"]',
    { name: 'trip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(f)) });
  await page.locator('.s1-who').first().click();
  await page.waitForSelector('.ps-tabs');
  eq(await page.evaluate(() => [state.profile, buildList(state.trips[0]).groups.length > 0,
    listItems(buildList(state.trips[0])).some(i => i.id === 'ipad')]), ['her', true, false]);
});
// ==== end S1 tests ====

// ==== run ====
(async () => {
  const only = process.argv[2];
  const browser = await chromium.launch();
  let passed = 0, failed = 0;
  for (const t of TESTS) {
    if (only && !t.name.includes(only)) continue;
    // a US time zone, so any date read as UTC shows up as a day off
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Denver',
      acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    try {
      await page.goto(PAGE_URL);
      await page.evaluate(() => __reset());
      await t.fn({ page, ctx, errors });
      if (errors.length) throw new Error(errors.join('\n'));
      passed++;
      console.log('  ok   ' + t.name);
    } catch (e) {
      failed++;
      console.log('  FAIL ' + t.name + '\n      ' + String(e.message || e).split('\n').join('\n      '));
    }
    await ctx.close();
  }
  await browser.close();
  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();
