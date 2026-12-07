// Pack List tests: one Playwright/Chromium file.
// Run: NODE_PATH=$(npm root -g) node tests/run.js        (one test: ... node tests/run.js "golden")
// Each test gets a fresh browser context at 390×844 with index.html loaded over file:// and an empty state.
// Any page error or console error fails the test. All one scope: B and C prefix their constants b_ and c_.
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

test('golden: calibration trip builds exactly the owner\'s list', async ({ page }) => {
  const r = await page.evaluate(cal => {
    const t = __trip(cal), l = buildList(t);
    return l.groups.map(g => ({ key: g.key, title: g.title,
      items: g.items.map(i => [i.id, i.count, i.label, i.bag]) })).concat([{ removed: l.removed.length }]);
  }, CALIBRATION);
  eq(r, [
    { key: 'last', title: 'Pack after the gym', items: [
      ['toiletries', 1, 'Toiletries', 'carryon'], ['ipad', 1, 'iPad', 'backpack'],
      ['charging-station', 1, 'Charging station', 'backpack'], ['airpods', 1, 'AirPods', 'backpack']] },
    { key: 'carryon', title: 'Carry-on', items: [
      ['gym-shirts', 3, '3 Gym shirts', 'carryon'], ['gym-shorts', 3, '3 Gym shorts', 'carryon'],
      ['gym-shoes', 1, 'Gym shoes', 'carryon'], ['socks', 6, '6 Socks', 'carryon'],
      ['underwear', 6, '6 Underwear', 'carryon'], ['work-shirts', 3, '3 Merrill shirts', 'carryon'],
      ['casual-shirts', 3, '3 Casual shirts', 'carryon'], ['dress-pants', 1, 'Dress pants', 'carryon'],
      ['dress-jacket', 1, 'Dress jacket', 'carryon'], ['dress-shoes', 1, 'Dress shoes', 'carryon'],
      ['belt', 1, 'Belt', 'carryon'], ['jeans', 1, 'Jeans', 'carryon'], ['hat', 1, 'Hat', 'carryon']] },
    { key: 'backpack', title: 'Backpack', items: [
      ['computer', 1, 'Computer', 'backpack'], ['mouse', 1, 'Mouse', 'backpack'], ['charger', 1, 'Charger', 'backpack'],
      ['portable-charger', 1, 'Portable charger', 'backpack'], ['devotional', 1, 'Devotional book', 'backpack'],
      ['business-cards', 1, 'Business cards', 'backpack'], ['snacks', 1, 'Snacks', 'backpack'],
      ['usb-c-cable', 1, 'Charging cable (USB-C)', 'backpack']] },
    { removed: 0 },
  ]);
  const all = r.slice(0, 3).flatMap(g => g.items.map(i => i[0]));
  eq(all.filter(id => !a_SCREENSHOT_IDS.includes(id)), ['dress-shoes', 'belt'], 'only items beyond the screenshot');
  eq(a_SCREENSHOT_IDS.filter(id => !all.includes(id)), [], 'every screenshot item is on the list');
  eq(await page.evaluate(() => RULES.filter(r => r.beyond).map(r => r.id)), ['dress-shoes', 'belt']);
  // and the checklist shows it
  const text = await page.locator('main').textContent();
  for (const s of ['Pack after the gym', '6 Socks', '3 Merrill shirts', 'Charging cable (USB-C)', '0 of 25 packed']) {
    assert(text.includes(s), 'checklist shows "' + s + '"');
  }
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
  eq(r.beforeSnap, { add: [], remove: [], delta: {} });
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
  assert((await textOf(page, '.bar-label')).includes('1 of 25 packed'));
  await page.locator('[data-act="editAnswers"]').click();
  await page.locator('[data-act="draftStep"][data-id="workoutsThere"][data-arg="1"]').click();
  await page.locator('[data-act="makeList"]').click();
  eq(await page.evaluate(() => [state.view.name, state.trips.length, state.trips[0].answers.workoutsThere,
    state.trips[0].packed]), ['trip', 1, 4, { socks: 6 }]);
  assert((await textOf(page, '[data-item="socks"]')).includes('pack 1 more'), 'shows pack 1 more');
  assert((await textOf(page, '.bar-label')).includes('0 of 25 packed'));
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
    __trip({ start: '2027-01-30', end: '2027-02-02', leaveDayWorkout: false }, { name: 'Denver',
      overlay: { counts: { socks: 4 }, removed: ['hat'], bags: { mouse: 'carryon' },
        extras: [{ id: 'x-a', name: 'Tripod', bag: 'backpack', count: 1 }] },
      packed: { socks: 4 }, place: { name: 'Denver', region: 'Colorado', country: 'US', lat: 39.74, lon: -104.99 },
      forecast: { fetchedAt: 9, days: [{ date: '2027-01-30', hi: 41.5, lo: 20, pop: 60 }], suggests: ['cold', 'rain'],
        declined: ['rain'] },
      notes: { forgot: [{ id: 'f1', text: 'Razor', bag: 'suitcase' }], unneeded: [], doneAt: 5 } });
    const full = clone(state), round = migrate(JSON.parse(JSON.stringify(cleanState(full))));
    return { m, clean, same: JSON.stringify(again) === JSON.stringify(m),
      fullSame: JSON.stringify(round) === JSON.stringify(full), empty: migrate(null), notObj: migrate([1, 2]) };
  });
  eq(r.m.trips[0], { id: 't1', created: 0, name: '', start: '2027-01-30', end: '2027-02-02',
    answers: { workDays: 2, workoutsThere: 3, leaveDayWorkout: true, dressNights: ['business'], transport: 'drive',
      weather: ['cold', 'hot'], bags: ['carryon', 'backpack'] },
    overlay: { counts: {}, removed: [], extras: [], bags: {} }, packed: {}, repacked: {},
    notes: { forgot: [], unneeded: [], doneAt: null }, copiedFrom: null,
    standing: { add: [], remove: [], delta: {} }, place: null, forecast: null });
  eq(r.m.view, { name: 'trip', tripId: 't1' });
  eq(r.clean, { v: 1, trips: [{ id: 't1', created: 0, start: '2027-01-30', end: '2027-02-02',
    answers: { workDays: 2, workoutsThere: 3, leaveDayWorkout: true, dressNights: ['business'], transport: 'drive',
      weather: ['cold', 'hot'], bags: ['carryon', 'backpack'] } }], view: { name: 'trip', tripId: 't1' } });
  assert(r.same, 'migrate(cleanState(s)) equals s');
  assert(r.fullSame, 'round trip of a trip with every field');
  eq(r.empty, { v: 1, trips: [], standing: { add: [], remove: [], delta: {} }, draft: null,
    view: { name: 'home', tripId: null } });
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
      transport: 'drive', weather: [], bags: ['carryon', 'backpack'] }]);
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
    dressNights: ['business', 'bizcasual'], transport: 'fly', weather: ['cold', 'rain'], bags: ['checked'] });
  await page.locator('[data-act="draftBags"][data-arg="backpack"]').click();
  await page.fill('[data-change="draftEnd"]', '2027-01-29');
  assert(await page.locator('[data-act="makeList"]').isDisabled(), 'no list while return is before leave');
  await page.fill('[data-change="draftEnd"]', '2027-02-02');
  await page.evaluate(() => { state.standing.remove = ['hat']; });
  await page.locator('[data-act="makeList"]').click();
  const t = await page.evaluate(() => [state.view.name, state.draft, state.trips.length, state.trips[0].name,
    state.trips[0].start, state.trips[0].end, state.trips[0].standing.remove]);
  eq(t, ['trip', null, 1, 'Denver', '2027-01-30', '2027-02-02', ['hat']], 'trip made, standing snapshotted');
  eq(await page.evaluate(() => buildList(state.trips[0]).groups.map(g => g.key)), ['last', 'checked', 'backpack']);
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
test('bags: all three — clothes go to Checked, Carry-on is empty', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { bags: ['checked', 'carryon', 'backpack'] }));
  eq(Object.keys(l.titles), ['last', 'checked', 'carryon', 'backpack']);
  eq([l.titles.checked, l.titles.carryon], ['Checked suitcase', 'Carry-on']);
  eq(ids(l.checked), ['gym-shirts', 'gym-shorts', 'gym-shoes', 'socks', 'underwear', 'work-shirts', 'casual-shirts',
    'dress-pants', 'dress-jacket', 'dress-shoes', 'belt', 'jeans', 'hat']);
  eq(l.carryon, []);
  eq(ids(l.backpack).length, 8);
  eq(await page.evaluate(() => buildList(state.trips[0]).groups[0].items.map(i => i.bag)),
    ['checked', 'backpack', 'backpack', 'backpack']);
  eq(await page.locator('[data-group="carryon"] [data-act="addOpen"]').count(), 1, 'empty group keeps + Add item');
});

test('bags: backpack only — everything goes to the backpack', async ({ page }) => {
  const l = await listOf(page, Object.assign({}, CALIBRATION, { bags: ['backpack'], transport: 'fly' }));
  eq(Object.keys(l.titles), ['last', 'backpack']);
  eq(ids(l.backpack).slice(0, 3), ['gym-shirts', 'gym-shorts', 'gym-shoes']);
  assert(ids(l.backpack).includes('liquids-bag') && ids(l.backpack).includes('computer'));
  eq(ids(l.backpack).length, 22);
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
//
//
//
// ==== B tests ====
//
//
//
// ==== C tests ====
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
