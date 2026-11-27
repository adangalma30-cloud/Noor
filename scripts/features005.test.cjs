// Behavioural tests for NOOR 0.0.5 pure logic modules (real compiled code).
const assert = require('assert');
const O = require('../.smoke-005/lib/prayerOverrides.js');
const R = require('../.smoke-005/lib/ramadan.js');
const D = require('../.smoke-005/lib/daily.js');
const S = require('../.smoke-005/lib/reminderSpecs.js');
const P = require('../.smoke-005/lib/premium.js');
const H = require('../.smoke-005/lib/hijri.js');

let passed = 0;
function ok(name, fn) {
  fn();
  passed += 1;
  console.log('  ok -', name);
}

function makeSettings(over = {}) {
  return {
    lat: -1.283, lng: 36.817, method: 'muslimWorldLeague', madhab: 'shafi',
    hijriAdjust: 0,
    reminders: JSON.parse(JSON.stringify(S.DEFAULT_REMINDER_PREFS)),
    reminderSound: 'default',
    reminderVibrate: true,
    ramadanManualDate: null,
    ramadanModeAuto: true,
    ramadanModeActive: false,
    laylatulQadrOddNights: true,
    ...over,
  };
}

console.log('NOOR 0.0.5 FEATURE TESTS');

// ---------- prayerOverrides ----------
ok('offset override shifts the calculated time; untouched prayers stay calculated', () => {
  const base = new Date(2026, 10, 11, 18, 30, 0, 0);
  const eff = O.applyOverride(base, { mode: 'offset', minutes: 10 });
  assert.strictEqual(eff.at.getHours(), 18);
  assert.strictEqual(eff.at.getMinutes(), 40);
  assert.strictEqual(eff.source, 'adjusted');
  assert.strictEqual(eff.detail, '+10 min');
  const calc = O.applyOverride(base, null);
  assert.strictEqual(calc.at.getTime(), base.getTime());
  assert.strictEqual(calc.source, 'calculated');
});

ok('fixed-time override sets an absolute wall-clock time', () => {
  const base = new Date(2026, 10, 11, 18, 30, 0, 0);
  const eff = O.applyOverride(base, { mode: 'time', hh: 19, mm: 5 });
  assert.strictEqual(eff.at.getHours(), 19);
  assert.strictEqual(eff.at.getMinutes(), 5);
  assert.strictEqual(eff.detail, 'Set to 19:05');
});

ok('nudge +1/+5/-1/-5 builds and accumulates offsets', () => {
  let o = O.nudgeOverride(null, 5);
  assert.deepStrictEqual(o, { mode: 'offset', minutes: 5 });
  o = O.nudgeOverride(o, 1);
  assert.deepStrictEqual(o, { mode: 'offset', minutes: 6 });
  o = O.nudgeOverride(o, -5);
  assert.deepStrictEqual(o, { mode: 'offset', minutes: 1 });
  const fixed = O.nudgeOverride(O.setFixedTime(18, 40), -10);
  assert.deepStrictEqual(fixed, { mode: 'time', hh: 18, mm: 30 });
});

ok('effectiveDayTimes applies only the edited prayer (other prayers untouched)', () => {
  const times = {
    fajr: new Date(2026, 10, 11, 5, 10), sunrise: new Date(2026, 10, 11, 6, 25),
    dhuhr: new Date(2026, 10, 11, 12, 20), asr: new Date(2026, 10, 11, 15, 35),
    maghrib: new Date(2026, 10, 11, 18, 30), isha: new Date(2026, 10, 11, 19, 40),
  };
  const eff = O.effectiveDayTimes(times, { maghrib: { mode: 'offset', minutes: 10 } });
  assert.strictEqual(eff.maghrib.getMinutes(), 40);
  assert.strictEqual(eff.fajr.getTime(), times.fajr.getTime());
  assert.strictEqual(eff.isha.getTime(), times.isha.getTime());
  assert.strictEqual(eff.sunrise.getTime(), times.sunrise.getTime());
});

ok('preserve/clear overrides on location change follows the preference', () => {
  const ovs = { fajr: { mode: 'offset', minutes: 5 } };
  assert.deepStrictEqual(O.resolveOverridesOnMove({ prayerOverrides: ovs, preserveOverridesOnMove: true }), ovs);
  assert.deepStrictEqual(O.resolveOverridesOnMove({ prayerOverrides: ovs, preserveOverridesOnMove: false }), {});
});

// ---------- hijri sanity ----------
ok('hijri anchor: 11 Nov 2026 = 1 Jumada al-Akhirah 1448', () => {
  const h = H.toHijri(new Date(2026, 10, 11));
  assert.deepStrictEqual(h, { y: 1448, m: 6, d: 1 });
});

// ---------- ramadan ----------
ok('Ramadan 1448 is expected in February 2027 with Eid in March 2027', () => {
  const now = new Date(2026, 10, 11, 12, 0);
  const info = R.ramadanInfo(now);
  assert.strictEqual(info.hijriYear, 1448);
  assert.strictEqual(info.start.getFullYear(), 2027);
  assert.strictEqual(info.start.getMonth(), 1); // February
  assert.strictEqual(info.eid.getFullYear(), 2027);
  assert.strictEqual(info.eid.getMonth(), 2); // March
  assert.ok(info.eid > info.start);
});

ok('countdown outside Ramadan counts down to start; inside reports the day', () => {
  const now = new Date(2026, 10, 11, 12, 0);
  const info = R.ramadanInfo(now);
  const cd = R.ramadanCountdown(now, info);
  assert.strictEqual(cd.inRamadan, false);
  assert.strictEqual(cd.dayOfRamadan, null);
  assert.ok(cd.daysToRamadan > 70 && cd.daysToRamadan < 100);
  // Middle of the season
  const mid = new Date(info.start);
  mid.setDate(mid.getDate() + 10);
  mid.setHours(12, 0);
  const cd2 = R.ramadanCountdown(mid, info);
  assert.strictEqual(cd2.inRamadan, true);
  assert.strictEqual(cd2.dayOfRamadan, 11);
  assert.strictEqual(cd2.daysToEid >= 0, true);
  assert.strictEqual(cd2.lastTenNight, null);
});

ok('last-ten-nights detection and Eid countdown', () => {
  const now = new Date(2026, 10, 11);
  const info = R.ramadanInfo(now);
  const night27 = new Date(info.start);
  night27.setDate(night27.getDate() + 26);
  night27.setHours(21, 0);
  const cd = R.ramadanCountdown(night27, info);
  assert.strictEqual(cd.dayOfRamadan, 27);
  assert.strictEqual(cd.lastTenNight, 27);
  assert.strictEqual(cd.daysToEid >= 0, true);
});

ok('auto-transition: after the season the same call points at the next Ramadan', () => {
  const afterEid = new Date(2027, 3, 20); // 20 Apr 2027 — after Eid 1448
  const info = R.ramadanInfo(afterEid);
  assert.ok(info.start > afterEid, 'start must be in the future');
  assert.strictEqual(info.hijriYear, 1449);
});

ok('manual first-day date is honoured (moon-sighting adjustment)', () => {
  const now = new Date(2026, 10, 11);
  const info = R.ramadanInfo(now, { manualDate: '2027-02-10' });
  assert.strictEqual(info.manual, true);
  assert.strictEqual(info.start.getDate(), 10);
  assert.strictEqual(info.start.getMonth(), 1);
  assert.ok(info.eid > info.start);
});

ok('milestones fire exactly at 30/14/7/1 days', () => {
  assert.strictEqual(R.milestoneFor(30), 30);
  assert.strictEqual(R.milestoneFor(14), 14);
  assert.strictEqual(R.milestoneFor(7), 7);
  assert.strictEqual(R.milestoneFor(1), 1);
  assert.strictEqual(R.milestoneFor(2), null);
  assert.strictEqual(R.milestoneFor(0), null);
});

ok('Laylat al-Qadr nights: odd-only vs every night of the last ten', () => {
  assert.deepStrictEqual(R.laylatulQadrNights(true), [21, 23, 25, 27, 29]);
  assert.strictEqual(R.laylatulQadrNights(false).length, 9);
  assert.strictEqual(R.isLaylatulQadrNight({ y: 1448, m: 9, d: 27 }, true), true);
  assert.strictEqual(R.isLaylatulQadrNight({ y: 1448, m: 9, d: 22 }, true), false);
  assert.strictEqual(R.isLaylatulQadrNight({ y: 1448, m: 9, d: 22 }, false), true);
  assert.strictEqual(R.isLaylatulQadrNight({ y: 1448, m: 8, d: 27 }, true), false);
});

// ---------- daily ----------
ok('verse table: 6,236 verses and correct round-trips', () => {
  assert.strictEqual(D.TOTAL_AYAHS, 6236);
  assert.deepStrictEqual(D.refFromIndex(0), { surah: 1, ayah: 1 });
  assert.deepStrictEqual(D.refFromIndex(6), { surah: 1, ayah: 7 });
  assert.deepStrictEqual(D.refFromIndex(7), { surah: 2, ayah: 1 });
  assert.deepStrictEqual(D.refFromIndex(6235), { surah: 114, ayah: 6 });
  assert.strictEqual(D.indexFromRef(2, 286), 292);
  assert.deepStrictEqual(D.refFromIndex(D.indexFromRef(112, 3)), { surah: 112, ayah: 3 });
});

ok('verse of the day is deterministic and spans the Quran', () => {
  const a = D.verseOfDayRef(new Date(2026, 10, 14));
  const b = D.verseOfDayRef(new Date(2026, 10, 14));
  assert.deepStrictEqual(a, b);
  const c = D.verseOfDayRef(new Date(2026, 10, 15));
  assert.notDeepStrictEqual(a, c);
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const r = D.verseOfDayRef(new Date(2026, 10, 1 + i));
    seen.add(`${r.surah}:${r.ayah}`);
  }
  assert.ok(seen.size > 150, 'should spread across many verses');
});

ok('jummah detection and dua rotation', () => {
  assert.strictEqual(D.isJummah(new Date(2026, 10, 13)), true); // Fri 13 Nov 2026
  assert.strictEqual(D.isJummah(new Date(2026, 10, 14)), false);
  assert.strictEqual(D.duaOfDayIndex(new Date(2026, 10, 14), 12), D.duaOfDayIndex(new Date(2026, 10, 14), 12));
});

ok('quran streak: goal-based streak and weekly pages', () => {
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date(2026, 10, 14);
  const log = {};
  log[key(new Date(2026, 10, 13))] = 10;
  log[key(new Date(2026, 10, 12))] = 12;
  log[key(new Date(2026, 10, 11))] = 4; // break
  const s1 = D.quranStreak(log, 10, today, key);
  assert.strictEqual(s1.streakDays, 2); // today not yet met — streak so far (2 previous days)
  assert.strictEqual(s1.goalMet, false);
  log[key(today)] = 10;
  const s2 = D.quranStreak(log, 10, today, key);
  assert.strictEqual(s2.streakDays, 3); // today + 2 days
  assert.strictEqual(s2.goalMet, true);
  assert.strictEqual(s2.todayPages, 10);
});

// ---------- reminders ----------
const fixedTimes = (d) => ({
  fajr: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 5, 30),
  sunrise: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 6, 45),
  dhuhr: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 20),
  asr: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 15, 35),
  maghrib: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 30),
  isha: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 40),
});

ok('daily reminders fire at their configured times and respect disables', () => {
  const now = new Date(2026, 10, 14, 0, 0);
  const s = makeSettings();
  s.reminders.adhkarMorning.enabled = false;
  const specs = S.buildReminderSpecs({ now, days: 1, settings: s, timesOfDay: fixedTimes });
  const ids = specs.map((x) => x.reminderId);
  assert.ok(!ids.includes('adhkarMorning'));
  assert.ok(ids.includes('adhkarEvening'));
  assert.ok(ids.includes('quranDaily'));
  const eve = specs.find((x) => x.reminderId === 'adhkarEvening');
  assert.strictEqual(eve.fireAt.getHours(), 17);
  assert.strictEqual(eve.fireAt.getMinutes(), 30);
});

ok('jummah reminder only fires on Fridays and mentions Al-Kahf', () => {
  const friday = S.buildReminderSpecs({ now: new Date(2026, 10, 13, 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  const f = friday.find((x) => x.reminderId === 'jummah');
  assert.ok(f);
  assert.ok(f.body.includes('Al-Kahf'));
  const saturday = S.buildReminderSpecs({ now: new Date(2026, 10, 14, 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  assert.strictEqual(saturday.find((x) => x.reminderId === 'jummah'), undefined);
});

ok('ramadan milestone fires on the right countdown days at its time', () => {
  // 1 Ramadan 1448 = 8 Feb 2027 -> 30 days before = 9 Jan 2027 (approx; use computed info)
  const info = R.ramadanInfo(new Date(2026, 10, 14));
  const d30 = new Date(info.start);
  d30.setDate(d30.getDate() - 30);
  const specs = S.buildReminderSpecs({ now: new Date(d30.getFullYear(), d30.getMonth(), d30.getDate(), 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  const ms = specs.find((x) => x.reminderId === 'ramadanMilestones');
  assert.ok(ms, 'milestone should fire 30 days out');
  assert.strictEqual(ms.title, 'Ramadan in 30 days');
  assert.strictEqual(ms.fireAt.getHours(), 8);
});

ok('suhoor and iftar fire only inside Ramadan; laylat al-Qadr in the last ten', () => {
  const info = R.ramadanInfo(new Date(2026, 10, 14));
  const day10 = new Date(info.start);
  day10.setDate(day10.getDate() + 9);
  const specs = S.buildReminderSpecs({ now: new Date(day10.getFullYear(), day10.getMonth(), day10.getDate(), 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  const ids = specs.map((x) => x.reminderId);
  assert.ok(ids.includes('suhoor'));
  assert.ok(ids.includes('iftar'));
  const su = specs.find((x) => x.reminderId === 'suhoor');
  // fajr 05:30 minus 45 = 04:45
  assert.strictEqual(su.fireAt.getHours(), 4);
  assert.strictEqual(su.fireAt.getMinutes(), 45);
  const ift = specs.find((x) => x.reminderId === 'iftar');
  assert.strictEqual(ift.fireAt.getHours(), 18); // at maghrib
  assert.ok(!ids.includes('laylatulQadr'), 'day 10 is not in the last ten');

  const day27 = new Date(info.start);
  day27.setDate(day27.getDate() + 26);
  const specs27 = S.buildReminderSpecs({ now: new Date(day27.getFullYear(), day27.getMonth(), day27.getDate(), 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  assert.ok(specs27.some((x) => x.reminderId === 'laylatulQadr'), 'day 27 = odd night in last ten');

  // Outside Ramadan: none of the three
  const nov = S.buildReminderSpecs({ now: new Date(2026, 10, 14, 0, 0), days: 1, settings: makeSettings(), timesOfDay: fixedTimes });
  const novIds = nov.map((x) => x.reminderId);
  assert.ok(!novIds.includes('suhoor') && !novIds.includes('iftar') && !novIds.includes('laylatulQadr'));
});

ok('past occurrences are never scheduled; ids are unique', () => {
  const now = new Date(2026, 10, 14, 23, 30);
  const specs = S.buildReminderSpecs({ now, days: 3, settings: makeSettings(), timesOfDay: fixedTimes });
  for (const sp of specs) assert.ok(sp.fireAt.getTime() > now.getTime(), sp.id);
  const ids = new Set(specs.map((x) => x.id));
  assert.strictEqual(ids.size, specs.length);
});

// ---------- premium ----------
ok('essential features are free; premium features require entitlement', () => {
  for (const id of ['prayerTimes', 'quranArabic', 'quranTranslit', 'quranTranslation', 'names', 'tasbeeh', 'qibla', 'ramadanCountdown', 'reminders', 'offline']) {
    assert.strictEqual(P.isFeatureFree(id), true, id);
    assert.strictEqual(P.isFeatureUnlocked(id, false), true, id);
  }
  for (const id of ['themes', 'recitationLibrary', 'stats', 'widgetDesigns']) {
    assert.strictEqual(P.isFeatureFree(id), false, id);
    assert.strictEqual(P.isFeatureUnlocked(id, false), false, id);
    assert.strictEqual(P.isFeatureUnlocked(id, true), true, id);
  }
  assert.strictEqual(P.isFeatureUnlocked('nonexistent', true), false);
});

ok('local entitlement provider never fakes a purchase', () => {
  let flag = false;
  const prov = new P.LocalEntitlementProvider(() => flag, (v) => { flag = v; });
  prov.setPremium(true);
  assert.strictEqual(flag, true);
  prov.setPremium(false);
  assert.strictEqual(flag, false);
});

(async () => {
  let flag = false;
  const prov = new P.LocalEntitlementProvider(() => flag, (v) => { flag = v; });
  assert.strictEqual(await prov.isPremium(), false);
  assert.strictEqual(await prov.purchase(), 'unavailable');
  prov.setPremium(true);
  assert.strictEqual(await prov.isPremium(), true);
  passed += 1;
  console.log('  ok - async entitlement provider (no fake purchases)');
  console.log(`0.0.5 FEATURE TESTS: ${passed}/25 PASSED`);
  process.exit(passed === 25 ? 0 : 1);
})();
