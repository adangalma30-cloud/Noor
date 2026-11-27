// Ramadan countdown & Ramadan mode logic (0.0.5) — pure, offline, unit-tested.
//
// The next Ramadan is derived from the app's own Hijri conversion (Umm
// al-Qura style). Moon-sighting differences are absorbed by an optional
// manual first-day date and the global hijri adjustment. After a season ends
// the calculation rolls to the next Hijri year automatically.
import { HIJRI_MONTHS, hijriToGregorian, toHijri, type HijriDate } from './hijri';

export interface RamadanInfo {
  /** First day of Ramadan (local midnight). */
  start: Date;
  /** 1 Shawwal — first day of Eid al-Fitr. */
  eid: Date;
  hijriYear: number;
  /** True when the expected start came from the user's manual setting. */
  manual: boolean;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function parseDateKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Expected Ramadan information for `now`:
 * - inside Ramadan  -> that season
 * - before Ramadan  -> the coming Ramadan of the current Hijri year
 * - after Ramadan   -> next Hijri year's Ramadan
 * A manual first-day date replaces the computed start (and its Eid).
 */
export function ramadanInfo(now: Date, opts: { hijriAdjust?: number; manualDate?: string | null } = {}): RamadanInfo {
  const adjust = opts.hijriAdjust ?? 0;
  const todayH = toHijri(now, adjust);

  let y = todayH.y;
  if (todayH.m > 9) y = todayH.y + 1; // past Ramadan this Hijri year -> next

  const computedStart = startOfDay(hijriToGregorian({ y, m: 9, d: 1 }));
  const computedEid = startOfDay(hijriToGregorian({ y, m: 10, d: 1 }));

  const manual = opts.manualDate ? parseDateKey(opts.manualDate) : null;
  if (manual) {
    const start = startOfDay(manual);
    // Keep the season rolling: if the manual date is well in the past, use the
    // next occurrence (add whole Islamic years) so the countdown never goes
    // stale after the season passes.
    if (start.getTime() < startOfDay(now).getTime() - 3 * 86_400_000) {
      const years = Math.max(1, Math.ceil((startOfDay(now).getTime() - start.getTime()) / (354.367 * 86_400_000)));
      const rolled = new Date(start);
      rolled.setDate(rolled.getDate() + Math.round(years * 354.367));
      const eid = new Date(rolled);
      eid.setDate(eid.getDate() + Math.max(0, daysBetween(computedStart, computedEid)));
      return { start: rolled, eid, hijriYear: y, manual: true };
    }
    const eid = new Date(start);
    eid.setDate(eid.getDate() + Math.max(0, daysBetween(computedStart, computedEid)));
    return { start, eid, hijriYear: y, manual: true };
  }
  return { start: computedStart, eid: computedEid, hijriYear: y, manual: false };
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export interface RamadanCountdown {
  inRamadan: boolean;
  /** 1-based day of Ramadan when inside; null otherwise. */
  dayOfRamadan: number | null;
  daysToRamadan: number;
  hoursToRamadan: number;
  minutesToRamadan: number;
  daysToEid: number;
  hoursToEid: number;
  minutesToEid: number;
  /** Night number (1..30) inside the last ten nights, else null. */
  lastTenNight: number | null;
}

export function ramadanCountdown(now: Date, info: RamadanInfo): RamadanCountdown {
  const t = now.getTime();
  const startMs = info.start.getTime();
  const eidMs = info.eid.getTime();
  const inRamadan = t >= startMs && t < eidMs;
  const dayOf = inRamadan ? daysBetween(info.start, startOfDay(now)) + 1 : null;
  const toStart = Math.max(0, startMs - t);
  const toEid = Math.max(0, eidMs - t);
  const parts = (ms: number) => ({
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor((ms % 86_400_000) / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
  });
  const a = parts(toStart);
  const b = parts(toEid);
  return {
    inRamadan,
    dayOfRamadan: dayOf,
    daysToRamadan: a.days,
    hoursToRamadan: a.hours,
    minutesToRamadan: a.minutes,
    daysToEid: b.days,
    hoursToEid: b.hours,
    minutesToEid: b.minutes,
    lastTenNight: inRamadan && dayOf !== null && dayOf >= 21 ? dayOf : null,
  };
}

/** Is the app in Ramadan mode right now (auto + manual)? */
export function ramadanModeActive(
  now: Date,
  info: RamadanInfo,
  countdown: RamadanCountdown,
  settings: { ramadanModeAuto: boolean; ramadanModeActive: boolean },
): boolean {
  return settings.ramadanModeActive || (settings.ramadanModeAuto && countdown.inRamadan);
}

/** Ramadan milestone reminders fire when the countdown is exactly N days (spec). */
export const RAMADAN_MILESTONES = [30, 14, 7, 1];

export function milestoneFor(daysToRamadan: number): number | null {
  return RAMADAN_MILESTONES.includes(daysToRamadan) ? daysToRamadan : null;
}

/**
 * Laylat al-Qadr reminder nights inside Ramadan (day-of-month of the Hijri
 * month): odd nights of the last ten by default (21,23,25,27,29), or every
 * night of the last ten when the user prefers that.
 */
export function laylatulQadrNights(oddOnly: boolean): number[] {
  return oddOnly ? [21, 23, 25, 27, 29] : [21, 22, 23, 24, 25, 26, 27, 28, 29];
}

export function isLaylatulQadrNight(hijri: HijriDate, oddOnly: boolean): boolean {
  return hijri.m === 9 && laylatulQadrNights(oddOnly).includes(hijri.d);
}

export const RAMADAN_PREP_MESSAGES: string[] = [
  'Ramadan is a season of mercy — begin preparing your heart with regular dhikr.',
  'Set a gentle Quran goal for Ramadan — a little consistently is beloved.',
  'Plan your suhoor and iftar with ease so worship stays the focus.',
  'Reconnect with the daily adhkar — small deeds, done consistently, shine in Ramadan.',
  'Seek forgiveness often — the gates of mercy are open in Ramadan.',
];

export function prepMessage(daysToRamadan: number, indexSeed = 0): string {
  const list = RAMADAN_PREP_MESSAGES;
  const idx = Math.abs(indexSeed + daysToRamadan) % list.length;
  return list[idx];
}

export const HIJRI_MONTH_NAMES = HIJRI_MONTHS;
