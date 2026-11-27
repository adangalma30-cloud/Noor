// Daily Islamic features (0.0.5) — pure logic, unit-tested.
//
// Verse of the Day picks a reference deterministically from the full verified
// Quran (6,236 verses, Hafs counts); the text itself is always loaded from the
// bundled quran.db dataset — never generated. Dua of the Day rotates the
// app's compiled duas (authentic Sunnah references shown in-app).

/** Verse counts per surah (Hafs 'an Asim; total 6,236 — asserted in tests). */
export const AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

export const TOTAL_AYAHS = AYAH_COUNTS.reduce((a, b) => a + b, 0); // 6236

/** Sequential verse index (0-based) -> {surah, ayah} (1-based). */
export function refFromIndex(index: number): { surah: number; ayah: number } {
  let i = ((index % TOTAL_AYAHS) + TOTAL_AYAHS) % TOTAL_AYAHS;
  for (let s = 0; s < AYAH_COUNTS.length; s++) {
    if (i < AYAH_COUNTS[s]) return { surah: s + 1, ayah: i + 1 };
    i -= AYAH_COUNTS[s];
  }
  return { surah: 114, ayah: 6 };
}

/** {surah, ayah} -> sequential index. */
export function indexFromRef(surah: number, ayah: number): number {
  let idx = 0;
  for (let s = 1; s < surah; s++) idx += AYAH_COUNTS[s - 1];
  return idx + ayah - 1;
}

/** Days since epoch in local time — stable seed per calendar day. */
export function dayNumber(date: Date): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(d.getTime() / 86_400_000);
}

/**
 * Verse of the Day reference — deterministic for a given date, spread across
 * the whole Quran. Text comes from the bundled database.
 */
export function verseOfDayRef(date: Date): { surah: number; ayah: number } {
  const seed = dayNumber(date);
  // Simple stable mixing so consecutive days are not sequential verses.
  const idx = (seed * 2_654_435_761) % TOTAL_AYAHS;
  return refFromIndex(idx);
}

/** Dua of the Day index into a list of length `count`. */
export function duaOfDayIndex(date: Date, count: number): number {
  if (count <= 0) return 0;
  return dayNumber(date) % count;
}

export function isJummah(date: Date): boolean {
  return date.getDay() === 5;
}

// ---- Daily Quran goal & streaks (uses Progress.readingLog) ----

export interface QuranStreak {
  todayPages: number;
  goalMet: boolean;
  streakDays: number;
  weekPages: number;
}

export function quranStreak(readingLog: Record<string, number>, goal: number, today: Date, dayKeyFn: (d: Date) => string): QuranStreak {
  const key = dayKeyFn(today);
  const todayPages = readingLog[key] ?? 0;
  let streak = 0;
  const cursor = new Date(today);
  // Today counts once its goal is met; otherwise streak looks back from yesterday.
  if (todayPages >= goal && goal > 0) {
    streak = 1;
    cursor.setDate(cursor.getDate() - 1);
    while ((readingLog[dayKeyFn(cursor)] ?? 0) >= goal) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  } else {
    cursor.setDate(cursor.getDate() - 1);
    while ((readingLog[dayKeyFn(cursor)] ?? 0) >= goal) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }
  let weekPages = 0;
  const w = new Date(today);
  for (let i = 0; i < 7; i++) {
    weekPages += readingLog[dayKeyFn(w)] ?? 0;
    w.setDate(w.getDate() - 1);
  }
  return { todayPages, goalMet: goal > 0 && todayPages >= goal, streakDays: streak, weekPages };
}

// ---- Daily Adhkar progress ----

export type AdhkarSlotId = 'morning' | 'evening' | 'sleep' | 'afterPrayer';

export const ADHKAR_SLOTS: { id: AdhkarSlotId; label: string; hint: string }[] = [
  { id: 'morning', label: 'Morning Adhkar', hint: 'After Fajr until sunrise' },
  { id: 'evening', label: 'Evening Adhkar', hint: 'After Asr until Maghrib' },
  { id: 'sleep', label: 'Before sleeping', hint: 'Rest with remembrance' },
  { id: 'afterPrayer', label: 'After prayer', hint: 'Post-salah adhkar' },
];
