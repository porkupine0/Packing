// Snapshot of every list a trip with no party builds, across a 2,304-trip matrix (SPEC I7). Two uses:
//   node tests/snap.js <index.html> <out.json> [her]      writes the snapshot (no profile, or her)
//   node tests/snap.js compare <a.json> <b.json>          lists the trips whose list, removed, sug, qm or vis differ
// Baseline: git show 7bef0ec:index.html > /tmp/base.html, then snapshot it and compare with the branch's.
const { chromium } = require('playwright');
const fs = require('fs');
if (process.argv[2] === 'compare') {
  const a = JSON.parse(fs.readFileSync(process.argv[3])), b = JSON.parse(fs.readFileSync(process.argv[4]));
  const bad = Object.keys(a).filter(k => ['list', 'removed', 'sug', 'qm', 'vis']
    .some(f => JSON.stringify(a[k][f]) !== JSON.stringify((b[k] || {})[f])));
  console.log(Object.keys(a).length + ' trips, ' + bad.length + ' differ');
  bad.slice(0, 5).forEach(k => console.log('  ' + k));
  process.exit(bad.length ? 1 : 0);
}
(async () => {
  const [file, out, prof] = process.argv.slice(2);
  const absFile = require('path').resolve(file);
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Denver' })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + absFile);
  const r = await p.evaluate(prof => {
    __reset(); __today('2026-12-01');
    const quizSets = {
      none: {},
      leis: { kind: ['vacation', 'event'], vacation: ['beach', 'cruise', 'city'], event: ['wedding'], who: ['alone'],
        outdoors: ['water', 'hike'], pool: 'yes', health: ['motion'], drinks: 'most', stay: 'hotel', bugs: 'yes',
        photos: 'camera', home: ['gifts'], downtime: ['read'] },
      ski: { snow: 'board', skidays: '4', skigear: 'own', around: 'rental', drive: 'long', outdoors: ['snow'] },
      work: { work: ['conference', 'present'], flight: 'redeye', tz: 'big', fitness: ['gym', 'swim'], sleep: 'light',
        home: ['bottles'], laundry: 'yes', intl: 'yes', altitude: 'yes' },
    };
    const fcHot = d => ({ fetchedAt: 1, days: [0, 1, 2, 3, 4].map(i => ({ date: addDays(d, i), hi: 92, lo: 72, pop: 60, uv: 9 })),
      suggests: [], declined: [], elev: 2000 });
    const res = {};
    for (const dates of [['2026-12-13', '2026-12-17'], ['2027-07-10', '2027-07-14']])
    for (const tripType of ['work', 'leisure', 'both'])
    for (const transport of ['drive', 'fly'])
    for (const weather of [[], ['cold'], ['hot', 'rain']])
    for (const bags of [['carryon', 'backpack'], ['checked', 'backpack']])
    for (const qk of Object.keys(quizSets))
    for (const fc of [false, true])
    for (const dress of [[], ['business']])
    for (const wo of [0, 3]) {
      __reset(); __today('2026-12-01'); if (prof === 'her') state.profile = 'her';
      const t = __trip({ start: dates[0], end: dates[1], tripType, transport, weather, bags, dressNights: dress,
        workoutsThere: wo, leaveDayWorkout: true, workDays: tripType === 'leisure' ? 0 : 3 },
        { name: 'S', quiz: JSON.parse(JSON.stringify(quizSets[qk])), forecast: fc ? fcHot(dates[0]) : null });
      const list = buildList(t), c = f_ctx(t, list);
      const key = [dates[0], tripType, transport, weather.join('+'), bags.join('+'), qk, fc ? 'fc' : '-', dress.join(''), wo].join('|');
      res[key] = {
        list: listItems(list).map(i => [i.id, i.name, i.count, i.bag, i.kit, i.last].join(':')),
        removed: list.removed.map(i => i.id),
        sug: f_list(t, list).map(s => s.key + '=' + f_count(s, c)),
        qm: f_quizMatches(t).map(s => s.key),
        vis: q_visible(t).map(x => x.key),
      };
    }
    return res;
  }, prof || null);
  fs.writeFileSync(out, JSON.stringify(r));
  console.log('cases', Object.keys(r).length, 'errors', JSON.stringify(errs));
  await b.close();
})();
