import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Card, Chip, Icon, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { DEFAULT_REMINDER_PREFS, REMINDER_LABELS } from '../lib/reminders';
import { rescheduleAll } from '../lib/schedule';
import { PRAYER_KEYS, PRAYER_NAMES, type ReminderId } from '../types';
import { setReminderPref, updateSettings, useSettings } from '../lib/store';
import { Radius, Spacing, useTheme } from '../theme';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      style={{
        width: 44,
        height: 25,
        borderRadius: 13,
        backgroundColor: on ? '#0E5A44' : '#B9C4BF',
        justifyContent: 'center',
        paddingHorizontal: 3,
        alignItems: on ? 'flex-end' : 'flex-start',
      }}
    >
      <View style={{ width: 19, height: 19, borderRadius: 10, backgroundColor: '#fff' }} />
    </Pressable>
  );
}

function TimeStepper({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const t = useTheme();
  const shift = (mins: number) => {
    const [h, m] = value.split(':').map(Number);
    let total = h * 60 + m + mins;
    total = ((total % 1440) + 1440) % 1440;
    onChange(`${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Pressable onPress={() => shift(-15)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
        <Text style={{ color: t.sub, fontWeight: '800', fontSize: 12 }}>−15</Text>
      </Pressable>
      <Text style={{ color: t.gold, fontWeight: '800', fontSize: 14, fontVariant: ['tabular-nums'], minWidth: 46, textAlign: 'center' }}>
        {value}
      </Text>
      <Pressable onPress={() => shift(15)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
        <Text style={{ color: t.sub, fontWeight: '800', fontSize: 12 }}>+15</Text>
      </Pressable>
    </View>
  );
}

export default function RemindersScreen() {
  const t = useTheme();
  const settings = useSettings();
  const [sound, setSound] = useState(settings.reminderSound);
  const [vibrate, setVibrate] = useState(settings.reminderVibrate);

  const reschedule = () => {
    rescheduleAll().catch(() => {});
  };

  return (
    <Screen>
      <Title>Smart notifications</Title>
      <Sub style={{ marginTop: 6 }}>
        Reminders are scheduled on this device and fire even when NOOR is closed. They follow your
        device's notification settings.
      </Sub>

      {/* Prayer notifications */}
      <SectionTitle>Prayer notifications</SectionTitle>
      <Card>
        {PRAYER_KEYS.map((key, i) => {
          const on = settings.notifyPerPrayer[key];
          return (
            <View key={key}>
              {i > 0 && <View style={{ height: 1, backgroundColor: t.border, opacity: 0.6 }} />}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>{PRAYER_NAMES[key].en}</Text>
                  <Sub style={{ marginTop: 2 }}>At prayer time</Sub>
                </View>
                <Toggle
                  on={on}
                  onToggle={() => {
                    updateSettings({ notifyPerPrayer: { ...settings.notifyPerPrayer, [key]: !on } });
                    reschedule();
                  }}
                />
              </View>
            </View>
          );
        })}
        <View style={{ height: 1, backgroundColor: t.border }} />
        <View style={{ paddingVertical: 12 }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>Early warning</Text>
          <Sub style={{ marginTop: 2 }}>Also notify before every enabled prayer.</Sub>
          <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm }}>
            {[0, 5, 10, 15, 30].map((mins) => (
              <Chip
                key={mins}
                small
                label={mins === 0 ? 'Off' : `${mins} min`}
                selected={settings.preMinutes === mins}
                onPress={() => {
                  updateSettings({ preMinutes: mins });
                  reschedule();
                }}
              />
            ))}
          </View>
        </View>
      </Card>

      {/* Daily reminders */}
      <SectionTitle>Daily reminders</SectionTitle>
      <Card>
        {(Object.keys(REMINDER_LABELS) as ReminderId[]).map((id, i) => {
          const pref = settings.reminders[id];
          const meta = REMINDER_LABELS[id];
          if (!pref || !meta) return null;
          return (
            <View key={id}>
              {i > 0 && <View style={{ height: 1, backgroundColor: t.border, opacity: 0.6 }} />}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
                <View style={{ flex: 1, paddingRight: Spacing.sm }}>
                  <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>{meta.title}</Text>
                  <Sub style={{ marginTop: 2 }}>{meta.hint}</Sub>
                  <View style={{ marginTop: 6 }}>
                    <TimeStepper
                      value={pref.time}
                      onChange={(time) => {
                        setReminderPref(id, { time });
                        reschedule();
                      }}
                    />
                  </View>
                  {id === 'suhoor' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 }}>
                      <Text style={{ color: t.sub, fontSize: 11 }}>Before Fajr:</Text>
                      {[30, 45, 60].map((mins) => (
                        <Chip
                          key={mins}
                          small
                          label={`${mins} min`}
                          selected={pref.leadMinutes === mins}
                          onPress={() => {
                            setReminderPref('suhoor', { leadMinutes: mins });
                            reschedule();
                          }}
                        />
                      ))}
                    </View>
                  )}
                  {id === 'laylatulQadr' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 }}>
                      <Chip
                        small
                        label="Odd nights only"
                        selected={settings.laylatulQadrOddNights}
                        onPress={() => {
                          updateSettings({ laylatulQadrOddNights: true });
                          reschedule();
                        }}
                      />
                      <Chip
                        small
                        label="Every night"
                        selected={!settings.laylatulQadrOddNights}
                        onPress={() => {
                          updateSettings({ laylatulQadrOddNights: false });
                          reschedule();
                        }}
                      />
                    </View>
                  )}
                </View>
                <Toggle
                  on={pref.enabled}
                  onToggle={() => {
                    setReminderPref(id, { enabled: !pref.enabled });
                    reschedule();
                  }}
                />
              </View>
            </View>
          );
        })}
      </Card>

      {/* Sound & vibration */}
      <SectionTitle>Sound &amp; vibration</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5, flex: 1 }}>Reminder sound</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            {(['default', 'gentle', 'silent'] as const).map((s) => (
              <Chip
                key={s}
                small
                label={s[0].toUpperCase() + s.slice(1)}
                selected={sound === s}
                onPress={() => {
                  setSound(s);
                  updateSettings({ reminderSound: s });
                }}
              />
            ))}
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: t.border, marginVertical: Spacing.md }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5, flex: 1 }}>Vibration</Text>
          <Toggle
            on={vibrate}
            onToggle={() => {
              setVibrate(!vibrate);
              updateSettings({ reminderVibrate: !vibrate });
            }}
          />
        </View>
        <Sub style={{ marginTop: Spacing.sm }}>
          Sound and vibration follow the app's notification channel — your device settings always win.
        </Sub>
      </Card>

      {/* Maintenance */}
      <SectionTitle>Maintenance</SectionTitle>
      <Card>
        <Pressable
          onPress={() => {
            Alert.alert('Reset reminder times?', 'Times go back to the defaults. Your on/off choices are kept.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                onPress: () => {
                  for (const id of Object.keys(DEFAULT_REMINDER_PREFS) as ReminderId[]) {
                    const cur = settings.reminders[id];
                    setReminderPref(id, {
                      ...DEFAULT_REMINDER_PREFS[id],
                      enabled: cur?.enabled ?? DEFAULT_REMINDER_PREFS[id].enabled,
                    });
                  }
                  reschedule();
                },
              },
            ]);
          }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <Text style={{ color: t.gold, fontWeight: '700', fontSize: 13 }}>Reset reminder times to defaults</Text>
          <Icon name="clock" size={16} color={t.gold} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: t.border, marginVertical: Spacing.sm }} />
        <Pressable
          onPress={() => {
            reschedule();
            Alert.alert('Done', 'All reminders were rescheduled for the coming days.');
          }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 13 }}>Reschedule all reminders now</Text>
          <Icon name="check" size={16} color={t.gold} />
        </Pressable>
      </Card>

      <Sub style={{ marginTop: Spacing.lg }}>
        Reminders are restored automatically after your device restarts. Prayer time editing lives in{' '}
        <Text style={{ color: t.gold }}>Tools → Prayer times</Text>.
      </Sub>

      <View style={{ height: Spacing.xl }} />
    </Screen>
  );
}
