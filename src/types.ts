export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_NAMES: Record<PrayerKey, { en: string; ar: string }> = {
  fajr: { en: 'Fajr', ar: 'الفجر' },
  dhuhr: { en: 'Dhuhr', ar: 'الظهر' },
  asr: { en: 'Asr', ar: 'العصر' },
  maghrib: { en: 'Maghrib', ar: 'المغرب' },
  isha: { en: 'Isha', ar: 'العشاء' },
};

export type MethodId =
  | 'muslimWorldLeague'
  | 'egyptian'
  | 'karachi'
  | 'ummAlQura'
  | 'northAmerica'
  | 'kuwait'
  | 'qatar'
  | 'singapore'
  | 'turkey'
  | 'dubai'
  | 'tehran'
  | 'moonsighting';

export interface City {
  n: string;
  a: string;
  c: string;
  r?: string;
  lat: number;
  lng: number;
  t: string;
  p?: number;
}

export type QuranDisplayMode =
  | 'arabic'
  | 'translit'
  | 'translation'
  | 'arabic+translit'
  | 'arabic+translation'
  | 'all';

export const QURAN_DISPLAY_MODES: QuranDisplayMode[] = [
  'arabic',
  'translit',
  'translation',
  'arabic+translit',
  'arabic+translation',
  'all',
];

export function layersOf(mode: QuranDisplayMode): { arabic: boolean; translit: boolean; translation: boolean } {
  return {
    arabic: mode === 'arabic' || mode === 'arabic+translit' || mode === 'arabic+translation' || mode === 'all',
    translit: mode === 'translit' || mode === 'arabic+translit' || mode === 'all',
    translation: mode === 'translation' || mode === 'arabic+translation' || mode === 'all',
  };
}

export function modeFromLayers(arabic: boolean, translit: boolean, translation: boolean): QuranDisplayMode {
  if (arabic && translit && translation) return 'all';
  if (arabic && translation) return 'arabic+translation';
  if (arabic && translit) return 'arabic+translit';
  if (translit && translation) return 'all';
  if (arabic) return 'arabic';
  if (translit) return 'translit';
  return 'translation';
}

export type TranslationLang = 'en' | 'sw';

/** Manual override for an individual prayer time (0.0.5). */
export type PrayerOverride =
  | { mode: 'offset'; minutes: number }
  | { mode: 'time'; hh: number; mm: number };

export type ReminderId =
  | 'adhkarMorning'
  | 'adhkarEvening'
  | 'quranDaily'
  | 'jummah'
  | 'ramadanMilestones'
  | 'suhoor'
  | 'iftar'
  | 'laylatulQadr';

export interface ReminderPref {
  enabled: boolean;
  /** HH:MM local time for daily reminders. */
  time: string;
  /** Minutes before the anchor event (suhoor = before Fajr). */
  leadMinutes: number;
}

export type HomeCardId =
  | 'nextPrayer'
  | 'schedule'
  | 'ramadan'
  | 'verse'
  | 'dhikr'
  | 'quranProgress'
  | 'hijri'
  | 'qibla';

export interface Settings {
  locationMode: 'auto' | 'manual';
  city: City | null;
  lat: number;
  lng: number;
  label: string;
  method: MethodId;
  madhab: 'shafi' | 'hanafi';
  timeFormat: 12 | 24;
  theme: 'light' | 'dark' | 'system';
  hijriAdjust: number;
  preMinutes: number;
  notifyAtTime: boolean;
  notifyPerPrayer: Record<PrayerKey, boolean>;
  adhanDefault: string;
  adhanPerPrayer: Record<PrayerKey, string | null>;
  adhanVolume: number;
  autoPlayAdhan: boolean;
  quranDisplay: QuranDisplayMode;
  translationLang: TranslationLang;
  fontSize: 17 | 19 | 21;
  readingGoal: number;
  vibrateEnabled: boolean;
  vibrateOnCount: boolean;
  vibrateOnTarget: boolean;
  /** Per-prayer manual time overrides (0.0.5). */
  prayerOverrides: Partial<Record<PrayerKey, PrayerOverride>>;
  /** Keep manual adjustments when location/method changes (asked in-app). */
  preserveOverridesOnMove: boolean;
  /** Smart reminders (0.0.5). */
  reminders: Record<ReminderId, ReminderPref>;
  reminderSound: string;
  reminderVibrate: boolean;
  /** Home dashboard cards (0.0.5). */
  homeCards: Record<HomeCardId, boolean>;
  /** Show Mawlid in the calendar (optional; many communities differ). */
  mawlidDisplay: boolean;
  /** Expected first day of Ramadan as YYYY-MM-DD (manual moon-sighting adjust). */
  ramadanManualDate: string | null;
  /** Automatically switch to Ramadan mode during Ramadan. */
  ramadanModeAuto: boolean;
  /** Manual Ramadan mode switch. */
  ramadanModeActive: boolean;
  /** Laylat al-Qadr reminders on odd nights only (else every night of the last ten). */
  laylatulQadrOddNights: boolean;
  /** Include the Surah Al-Kahf note in the Jummah reminder. */
  jummahKahf: boolean;
  /** NOOR Premium entitlement (billing integration point). */
  premium: boolean;
}

export type DhikrItem = {
  id: string;
  ar: string;
  translit: string;
  meaning: string;
};

export type TasbeehSequence = {
  items: DhikrItem[];
  target: number;
  /** Position of the current Dhikr in the sequence. */
  index: number;
  /** Count for the current Dhikr (0 … target). */
  count: number;
  /** Completed flags for the current cycle, indexed like items. */
  completed: boolean[];
  /** Fully completed cycles (all-time). */
  cycles: number;
};

export type DhikrDayStats = {
  /** dhikr id -> count accumulated today. */
  counts: Record<string, number>;
  /** full sequences completed today. */
  cycles: number;
};

export type DhikrSlot = 'morning' | 'evening' | 'sleep' | 'afterPrayer';

export interface Progress {
  bookmarks: Record<string, boolean>;
  lastRead: { surah: number; ayah: number } | null;
  tracker: Record<string, Record<PrayerKey, boolean>>;
  readingLog: Record<string, number>;
  tasbeeh: { count: number; total: number; preset: string };
  namesFavs: Record<string, boolean>;
  tasbeehSeq: TasbeehSequence;
  dhikrStats: Record<string, DhikrDayStats>;
  /** Ramadan fasting tracker (0.0.5): dayKey -> fasted. */
  fastingLog: Record<string, boolean>;
  /** Daily Adhkar completion (0.0.5): dayKey -> slot -> done. */
  adhkarLog: Record<string, Partial<Record<DhikrSlot, boolean>>>;
  /** Dua-of-the-day bookmarks (0.0.5): dua id -> true. */
  duaFavs: Record<string, boolean>;
}

export interface AdhanTrack {
  id: string;
  name: string;
  muezzin: string;
  isFajr: boolean;
  durationSec: number;
  /** Notification sound file name inside Android res/raw (bundled tracks only). */
  soundFile: string | null;
  license: string;
  /** require() asset id for in-app playback. */
  src: number;
  imported?: boolean;
  uri?: string;
}

export interface ReciterInfo {
  id: string;
  name: string;
  source: string;
  license: string;
  /** surah number -> require() asset id or file uri */
  files: Record<number, number | string>;
  /** optional per-ayah files: surah -> ayah -> uri (enables verse repeat) */
  ayahFiles?: Record<number, Record<number, string>>;
  imported?: boolean;
}
