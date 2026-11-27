// Widget state sync (0.0.5): pushes the current app state to the home-screen
// widgets. Pure state assembly + one native call; never throws into app code.
import { Platform } from 'react-native';
import { updateNoorWidgets, type NoorWidgetState } from '../../modules/noor-widget';
import { formatTime, nextPrayer, timesFor, addDays } from './prayer';
import { effectiveDayTimes, effectiveTimes } from './prayerOverrides';
import { formatHijri, toHijri } from './hijri';
import { ramadanCountdown, ramadanInfo } from './ramadan';
import { getSettings, getProgress } from './store';
import { PRAYER_KEYS, PRAYER_NAMES } from '../types';

export function buildWidgetState(now = new Date()): NoorWidgetState {
  const settings = getSettings();
  const progress = getProgress();

  const calc = timesFor(now, settings);
  const times = effectiveDayTimes(calc, settings.prayerOverrides);
  const effMeta = effectiveTimes(calc, settings.prayerOverrides);
  const tomorrow = effectiveDayTimes(timesFor(addDays(now, 1), settings), settings.prayerOverrides);
  const next = nextPrayer(now, times, tomorrow);
  const hijri = toHijri(now, settings.hijriAdjust);

  const info = ramadanInfo(now, { hijriAdjust: settings.hijriAdjust, manualDate: settings.ramadanManualDate });
  const cd = ramadanCountdown(now, info);

  const todayRows = [...PRAYER_KEYS.map((key) => {
    const meta = effMeta[key];
    return {
      name: PRAYER_NAMES[key].en,
      time: `${formatTime(times[key], settings.timeFormat)}${meta.source === 'adjusted' ? ' •' : ''}`,
    };
  }), { name: 'Sunrise', time: formatTime(times.sunrise, settings.timeFormat) }];

  return {
    nextAt: next.at.getTime(),
    nextLabel: (PRAYER_NAMES[next.key as keyof typeof PRAYER_NAMES] ?? { en: 'Sunrise' }).en,
    nextTimeLabel: formatTime(next.at, settings.timeFormat),
    currentLabel: (PRAYER_NAMES[next.current as keyof typeof PRAYER_NAMES] ?? { en: 'Night' }).en,
    todayRows,
    ramadanActive: cd.inRamadan,
    ramadanTitle: cd.inRamadan ? `Day ${cd.dayOfRamadan} of Ramadan` : `Ramadan in ${cd.daysToRamadan} days`,
    ramadanSub: cd.inRamadan
      ? `${cd.daysToEid} days to Eid al-Fitr`
      : `Eid al-Fitr in ${cd.daysToEid} days`,
    tasbeehCount: progress.tasbeeh.count,
    tasbeehLabel: progress.tasbeeh.preset || 'Tasbeeh',
    tasbeehTarget: 0,
    hijriLabel: `${formatHijri(hijri)} · ${settings.label}`,
  };
}

/** Push state to every widget. Safe to call from anywhere. */
export function syncWidgets(now = new Date()): void {
  if (Platform.OS !== 'android') return;
  try {
    updateNoorWidgets(buildWidgetState(now));
  } catch {
    // Widgets must never break the app.
  }
}
