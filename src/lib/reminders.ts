// Smart reminders (0.0.5): scheduling layer on top of the pure spec builder.
//
// Specs are generated as plain data (reminderSpecs.ts) so the rules are
// unit-tested without a device. This layer schedules them through
// expo-notifications, which persists alarms via AlarmManager and re-registers
// them after device restarts; the app also refreshes the rolling window on
// every launch (same strategy as the prayer notifications).
import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { getSettings } from './store';
import { buildReminderSpecs } from './reminderSpecs';

export { buildReminderSpecs, REMINDER_LABELS, DEFAULT_REMINDER_PREFS, type ReminderSpec } from './reminderSpecs';

export const REMINDER_CHANNEL = 'noor-reminders';

async function ensureReminderChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
    name: 'NOOR reminders',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 220],
    lightColor: '#0E5A44',
    enableVibrate: true,
    showBadge: false,
    sound: 'default',
  });
}

/**
 * Schedule all reminders for a rolling 10-day window. Prayer notifications
 * are scheduled separately by schedule.rescheduleAll(); call this after it so
 * both layers coexist.
 */
export async function rescheduleReminders(): Promise<number> {
  const s = getSettings();
  await ensureReminderChannel();
  const specs = buildReminderSpecs({ now: new Date(), days: 10, settings: s });
  let count = 0;
  for (const spec of specs) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: spec.title,
          body: spec.body,
          sound: spec.sound === 'default' ? 'default' : spec.sound,
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: spec.fireAt,
          channelId: REMINDER_CHANNEL,
        } as Notifications.DateTriggerInput,
      });
      count++;
    } catch {
      // A single failing occurrence must never block the rest.
    }
  }
  return count;
}
