// Editable prayer times (0.0.5) — pure logic so behaviour is unit-testable.
//
// An override is either a relative offset from the calculated time (follows
// seasonal drift) or a fixed wall-clock time (mosque timetable style). The
// effective time is used everywhere: display, notifications and the Adhan alarm.
import type { DayTimes } from './prayer';
import { PRAYER_KEYS, type PrayerKey, type PrayerOverride, type Settings } from '../types';

export interface EffectiveTime {
  at: Date;
  /** 'calculated' or a human description of the adjustment. */
  source: 'calculated' | 'adjusted';
  detail: string;
}

export function applyOverride(calculated: Date, override: PrayerOverride | null | undefined): EffectiveTime {
  if (!override) return { at: calculated, source: 'calculated', detail: 'Calculated' };
  const at = new Date(calculated);
  if (override.mode === 'offset') {
    at.setTime(calculated.getTime() + override.minutes * 60_000);
    const sign = override.minutes > 0 ? '+' : '';
    return {
      at,
      source: 'adjusted',
      detail: override.minutes === 0 ? 'Calculated' : `${sign}${override.minutes} min`,
    };
  }
  at.setHours(override.hh, override.mm, 0, 0);
  const hh = override.hh.toString().padStart(2, '0');
  const mm = override.mm.toString().padStart(2, '0');
  return { at, source: 'adjusted', detail: `Set to ${hh}:${mm}` };
}

export function effectiveTimes(
  times: DayTimes,
  overrides: Partial<Record<PrayerKey, PrayerOverride>>,
): Record<PrayerKey, EffectiveTime> & { sunrise: Date } {
  const out = {} as Record<PrayerKey, EffectiveTime> & { sunrise: Date };
  for (const key of PRAYER_KEYS) {
    out[key] = applyOverride(times[key], overrides[key]);
  }
  out.sunrise = times.sunrise;
  return out;
}

/** Convenience: plain Date map used by scheduling and next-prayer logic. */
export function effectiveDayTimes(
  times: DayTimes,
  overrides: Partial<Record<PrayerKey, PrayerOverride>>,
): DayTimes {
  const eff = effectiveTimes(times, overrides);
  return {
    fajr: eff.fajr.at,
    sunrise: times.sunrise,
    dhuhr: eff.dhuhr.at,
    asr: eff.asr.at,
    maghrib: eff.maghrib.at,
    isha: eff.isha.at,
  };
}

export function nudgeOverride(current: PrayerOverride | null | undefined, delta: number): PrayerOverride {
  if (current && current.mode === 'offset') {
    return { mode: 'offset', minutes: current.minutes + delta };
  }
  if (current && current.mode === 'time') {
    // Convert the fixed time to minutes-of-day then re-apply as offset from
    // the anchor later; for nudging a fixed time we keep it fixed and shift it.
    const total = ((current.hh * 60 + current.mm + delta) % 1440 + 1440) % 1440;
    return { mode: 'time', hh: Math.floor(total / 60), mm: total % 60 };
  }
  return { mode: 'offset', minutes: delta };
}

export function setFixedTime(hh: number, mm: number): PrayerOverride {
  return { mode: 'time', hh: Math.max(0, Math.min(23, hh)), mm: Math.max(0, Math.min(59, mm)) };
}

export function anyOverrides(overrides: Partial<Record<PrayerKey, PrayerOverride>>): boolean {
  return PRAYER_KEYS.some((k) => !!overrides[k]);
}

/**
 * When the location or calculation method changes, the user may keep or clear
 * manual adjustments (spec: "provide an option to preserve manual adjustments").
 */
export function resolveOverridesOnMove(
  settings: Pick<Settings, 'prayerOverrides' | 'preserveOverridesOnMove'>,
): Partial<Record<PrayerKey, PrayerOverride>> {
  return settings.preserveOverridesOnMove ? settings.prayerOverrides : {};
}
