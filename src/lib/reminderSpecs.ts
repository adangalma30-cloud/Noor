// Smart reminder schedule specifications (0.0.5) — pure, unit-tested.
// The scheduling layer lives in reminders.ts.
import type { DayTimes } from './prayer';
import { addDays, dayKey, timesFor } from './prayer';
import { toHijri } from './hijri';
import { isLaylatulQadrNight, milestoneFor, ramadanCountdown, ramadanInfo, ramadanModeActive } from './ramadan';
import type { ReminderId, ReminderPref, Settings } from '../types';

export interface ReminderSpec {
  /** Unique per occurrence (reminderId + dateKey + tag). */
  id: string;
  reminderId: ReminderId;
  fireAt: Date;
  title: string;
  body: string;
  sound: string;
  vibrate: boolean;
}

export const REMINDER_LABELS: Record<ReminderId, { title: string; hint: string }> = {
  adhkarMorning: { title: 'Morning Adhkar', hint: 'Start the day with remembrance' },
  adhkarEvening: { title: 'Evening Adhkar', hint: 'Wind down with remembrance' },
  quranDaily: { title: 'Quran reminder', hint: 'Remember to read Quran today' },
  jummah: { title: 'Jummah reminder', hint: 'Fridays — incl. Surah Al-Kahf note' },
  ramadanMilestones: { title: 'Ramadan approaching', hint: '30 / 14 / 7 / 1 days before' },
  suhoor: { title: 'Suhoor reminder', hint: 'Before Fajr during Ramadan' },
  iftar: { title: 'Iftar time', hint: 'At Maghrib during Ramadan' },
  laylatulQadr: { title: 'Laylat al-Qadr', hint: 'Last ten nights of Ramadan' },
};

export const DEFAULT_REMINDER_PREFS: Record<ReminderId, ReminderPref> = {
  adhkarMorning: { enabled: true, time: '06:30', leadMinutes: 0 },
  adhkarEvening: { enabled: true, time: '17:30', leadMinutes: 0 },
  quranDaily: { enabled: true, time: '20:00', leadMinutes: 0 },
  jummah: { enabled: true, time: '11:00', leadMinutes: 0 },
  ramadanMilestones: { enabled: true, time: '08:00', leadMinutes: 0 },
  suhoor: { enabled: true, time: '05:00', leadMinutes: 45 },
  iftar: { enabled: true, time: '18:30', leadMinutes: 0 },
  laylatulQadr: { enabled: true, time: '20:00', leadMinutes: 0 },
};

function atTime(base: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10));
  const d = new Date(base);
  d.setHours(Number.isFinite(h) ? h : 8, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

export interface BuildOptions {
  now: Date;
  days?: number;
  settings: Settings;
  /** Injectable for tests. */
  timesOfDay?: (d: Date) => DayTimes;
}

/**
 * Build all reminder occurrences in the rolling window.
 * Pure: no side effects, no scheduling.
 */
export function buildReminderSpecs(opts: BuildOptions): ReminderSpec[] {
  const { now, settings } = opts;
  const days = opts.days ?? 7;
  const timesOfDay = opts.timesOfDay ?? ((d: Date) => timesFor(d, settings));
  const specs: ReminderSpec[] = [];
  const sound = settings.reminderSound === 'default' ? 'default' : settings.reminderSound;
  const vibrate = settings.reminderVibrate;

  for (let i = 0; i < days; i++) {
    const day = addDays(now, i);
    const dk = dayKey(day);
    const times = timesOfDay(day);
    const hijri = toHijri(day, settings.hijriAdjust);
    const info = ramadanInfo(day, { hijriAdjust: settings.hijriAdjust, manualDate: settings.ramadanManualDate });
    const cd = ramadanCountdown(day, info);
    const inRamadanMode = ramadanModeActive(day, info, cd, settings);

    const push = (reminderId: ReminderId, fireAt: Date, title: string, body: string, tag = '') => {
      if (fireAt.getTime() <= now.getTime()) return;
      specs.push({
        id: `${reminderId}-${dk}${tag}`,
        reminderId,
        fireAt,
        title,
        body,
        sound,
        vibrate,
      });
    };

    const daily = (id: ReminderId, title: string, body: string) => {
      const pref = settings.reminders[id];
      if (pref?.enabled) push(id, atTime(day, pref.time), title, body);
    };

    daily('adhkarMorning', 'Morning Adhkar', 'Time for morning dhikr — start the day with remembrance.');
    daily('adhkarEvening', 'Evening Adhkar', 'Time for evening dhikr — wind down with remembrance.');
    daily('quranDaily', 'Quran reminder', 'Remember to read Quran today and keep your streak alive.');

    const jummah = settings.reminders.jummah;
    if (jummah?.enabled && day.getDay() === 5) {
      const kahf = settings.jummahKahf === false ? '' : ' Surah Al-Kahf is recited on Fridays.';
      push('jummah', atTime(day, jummah.time), 'Jummah Mubarak', `It is Friday — increase your salawat.${kahf}`);
    }

    // Ramadan-seasoned reminders.
    const milestones = settings.reminders.ramadanMilestones;
    if (milestones?.enabled) {
      const ms = milestoneFor(cd.daysToRamadan);
      if (ms !== null) {
        push('ramadanMilestones', atTime(day, milestones.time), `Ramadan in ${ms} day${ms === 1 ? '' : 's'}`, 'Prepare your heart and plans for the blessed month.');
      }
    }

    if (inRamadanMode && cd.inRamadan) {
      const suhoor = settings.reminders.suhoor;
      if (suhoor?.enabled) {
        const lead = suhoor.leadMinutes > 0 ? suhoor.leadMinutes : 45;
        const at = new Date(times.fajr.getTime() - lead * 60_000);
        push('suhoor', at, 'Suhoor approaching', `Fajr is in ${lead} minutes. Suhoor time is ending soon.`);
      }
      const iftar = settings.reminders.iftar;
      if (iftar?.enabled) {
        push('iftar', times.maghrib, 'Iftar time', 'Maghrib has begun — break your fast.');
      }
      const lq = settings.reminders.laylatulQadr;
      if (lq?.enabled && isLaylatulQadrNight(hijri, settings.laylatulQadrOddNights)) {
        push('laylatulQadr', atTime(day, lq.time), 'The last ten nights', 'Seek Laylat al-Qadr in these blessed nights with prayer and remembrance.');
      }
    }
  }
  return specs;
}
