// NOOR Premium — entitlement architecture (0.0.5).
//
// Rules (from the product spec):
// - Essential prayer functionality, the original Quran and basic religious
//   content are NEVER gated — everything below marked `free` is always on.
// - No fake payment screens. `EntitlementProvider` is the single integration
//   point where Google Play Billing (or any store) will plug in later; the
//   local provider simply reflects a stored flag.
// - Monetization stays optional and respectful.

export type FeatureTier = 'free' | 'premium';

export interface FeatureSpec {
  id: string;
  label: string;
  tier: FeatureTier;
  description: string;
}

export const FEATURES: FeatureSpec[] = [
  // ---- NOOR Free (always unlocked) ----
  { id: 'prayerTimes', label: 'Prayer times & manual adjustment', tier: 'free', description: 'Accurate calculated times, editable per prayer.' },
  { id: 'prayerNotifications', label: 'Prayer notifications & Adhan alarms', tier: 'free', description: 'Works with the app closed; restored after restart.' },
  { id: 'quranArabic', label: 'Quran — Arabic text', tier: 'free', description: 'Complete Uthmani text, fully offline.' },
  { id: 'quranTranslation', label: 'Quran — translations', tier: 'free', description: 'ClearQuran English and Kiswahili.' },
  { id: 'quranTranslit', label: 'Quran — transliteration', tier: 'free', description: 'Verified romanization dataset.' },
  { id: 'quranAudio', label: 'Quran audio (basic)', tier: 'free', description: 'Bundled recitations + verse playback.' },
  { id: 'adhan', label: 'Adhan library (basic)', tier: 'free', description: 'Bundled recordings, per-prayer assignment.' },
  { id: 'names', label: '99 Names of Allah', tier: 'free', description: 'With pronunciation audio and meanings.' },
  { id: 'tasbeeh', label: 'Tasbeeh (basic)', tier: 'free', description: 'Smart sequences, targets, statistics.' },
  { id: 'qibla', label: 'Qibla compass', tier: 'free', description: 'On-device bearing.' },
  { id: 'ramadanCountdown', label: 'Ramadan countdown', tier: 'free', description: 'Offline countdown & reminders.' },
  { id: 'reminders', label: 'Essential Islamic reminders', tier: 'free', description: 'Adhkar, Quran, Jummah, Ramadan.' },
  { id: 'offline', label: 'Offline access to essentials', tier: 'free', description: 'No account, no internet required.' },
  // ---- NOOR Premium (optional extras; gated behind entitlement) ----
  { id: 'themes', label: 'Additional themes', tier: 'premium', description: 'Extra colour themes beyond emerald & gold.' },
  { id: 'personalization', label: 'Advanced personalization', tier: 'premium', description: 'Extra dashboard layouts and accents.' },
  { id: 'recitationLibrary', label: 'Expanded recitation library', tier: 'premium', description: 'Downloadable full recitations.' },
  { id: 'audioCollections', label: 'Additional audio collections', tier: 'premium', description: 'Extra nasheed/dua audio sets.' },
  { id: 'advancedListening', label: 'Advanced Quran listening controls', tier: 'premium', description: 'Repeat ranges, schedules, playlists.' },
  { id: 'dhikrRoutines', label: 'Multiple custom Dhikr routines', tier: 'premium', description: 'Saved routine profiles.' },
  { id: 'stats', label: 'Detailed progress & statistics', tier: 'premium', description: 'Long-term analytics and exports.' },
  { id: 'widgetDesigns', label: 'Additional widget designs', tier: 'premium', description: 'More home-screen widget styles.' },
];

export const FREE_FEATURES = FEATURES.filter((f) => f.tier === 'free');
export const PREMIUM_FEATURES = FEATURES.filter((f) => f.tier === 'premium');

/**
 * Integration point for stores. Google Play Billing will provide a
 * `PlayBillingEntitlementProvider` implementing this same interface — no
 * other code needs to change.
 */
export interface EntitlementProvider {
  readonly kind: 'local' | 'play-billing';
  isPremium(): Promise<boolean>;
  /** Optional purchase entry point; never called for free features. */
  purchase?(): Promise<'ok' | 'cancelled' | 'unavailable'>;
  restore?(): Promise<boolean>;
}

export class LocalEntitlementProvider implements EntitlementProvider {
  readonly kind = 'local' as const;
  constructor(private readonly read: () => boolean, private readonly write: (v: boolean) => void) {}
  async isPremium(): Promise<boolean> {
    return this.read();
  }
  async purchase(): Promise<'unavailable'> {
    // Deliberately unavailable: no fake payment flow (spec). Billing arrives
    // with the Play Billing provider.
    return 'unavailable';
  }
  async restore(): Promise<boolean> {
    return this.read();
  }
  /** Local-only development switch used by the Premium info screen. */
  setPremium(v: boolean): void {
    this.write(v);
  }
}

export function isFeatureFree(id: string): boolean {
  return FREE_FEATURES.some((f) => f.id === id);
}

export function isFeatureUnlocked(id: string, premium: boolean): boolean {
  const spec = FEATURES.find((f) => f.id === id);
  if (!spec) return false;
  return spec.tier === 'free' || premium;
}
