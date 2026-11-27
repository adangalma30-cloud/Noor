// NOOR home-screen widgets (0.0.5) — JS bridge to the native widget module.
//
// The module writes widget state into SharedPreferences and asks the native
// AppWidgetProviders to re-render. All countdown maths run natively, so the
// widgets stay accurate without the JS runtime.
import { Platform, requireNativeModule } from 'expo-modules-core';

export interface NoorWidgetState {
  /** Epoch ms of the next prayer, label and display time. */
  nextAt: number;
  nextLabel: string;
  nextTimeLabel: string;
  currentLabel: string;
  /** Today's six time rows (fajr..isha + sunrise), already display-formatted. */
  todayRows: { name: string; time: string }[];
  /** Ramadan block. */
  ramadanActive: boolean;
  ramadanTitle: string;
  ramadanSub: string;
  /** Tasbeeh counter. */
  tasbeehCount: number;
  tasbeehLabel: string;
  tasbeehTarget: number;
  /** Hijri header line. */
  hijriLabel: string;
}

let native: any = null;
try {
  if (Platform.OS === 'android') {
    native = requireNativeModule('NoorWidget');
  }
} catch {
  native = null;
}

/** Push state to the widgets; a no-op on platforms without the module. */
export function updateNoorWidgets(state: NoorWidgetState): void {
  try {
    native?.setState?.(JSON.stringify(state));
  } catch {
    // Widgets must never break the app.
  }
}

export function isNoorWidgetAvailable(): boolean {
  return native != null;
}
