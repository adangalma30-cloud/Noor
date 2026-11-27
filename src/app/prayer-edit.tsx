import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Card, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { applyOverride, effectiveTimes, nudgeOverride, setFixedTime } from '../lib/prayerOverrides';
import { formatTime, timesFor } from '../lib/prayer';
import { rescheduleAll } from '../lib/schedule';
import { setPrayerOverride, updateSettings, useSettings } from '../lib/store';
import { PRAYER_KEYS, PRAYER_NAMES, type PrayerKey } from '../types';
import { Radius, Spacing, arabicStyle, useTheme } from '../theme';

function SmallBtn({ label, onPress, t, danger, active }: { label: string; onPress: () => void; t: ReturnType<typeof useTheme>; danger?: boolean; active?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minWidth: 38,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: danger ? '#C05746' : active ? t.gold : t.border,
        backgroundColor: active ? t.goldSoft : t.card,
        alignItems: 'center',
      }}
    >
      <Text style={{ color: danger ? '#C05746' : t.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

export default function PrayerEditScreen() {
  const t = useTheme();
  const settings = useSettings();
  const [picker, setPicker] = useState<PrayerKey | null>(null);
  const today = new Date();
  const times = timesFor(today, settings);
  const eff = effectiveTimes(times, settings.prayerOverrides);

  const save = (key: PrayerKey, override: Parameters<typeof setPrayerOverride>[1]) => {
    setPrayerOverride(key, override);
    rescheduleAll().catch(() => {});
  };

  return (
    <Screen>
      <Title>Prayer times</Title>
      <Sub style={{ marginTop: 6 }}>
        Adjust any prayer manually — the edited time is used for the notification and the Adhan
        alarm. Other prayers are never changed. Saved on this device.
      </Sub>

      <SectionTitle>Today's schedule</SectionTitle>
      {PRAYER_KEYS.map((key) => {
        const e = eff[key];
        const calc = times[key];
        return (
          <Card key={key} style={{ marginBottom: Spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontWeight: '800', fontSize: 15 }}>{PRAYER_NAMES[key].en}</Text>
                <Text
                  style={{
                    color: e.source === 'adjusted' ? t.gold : t.sub,
                    fontSize: 11.5,
                    fontWeight: '700',
                    marginTop: 2,
                  }}
                >
                  {e.source === 'adjusted' ? `Adjusted · ${e.detail}` : 'Calculated'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: t.gold, fontWeight: '900', fontSize: 20, fontVariant: ['tabular-nums'] }}>
                  {formatTime(e.at, settings.timeFormat)}
                </Text>
                {e.source === 'adjusted' && (
                  <Text style={{ color: t.sub, fontSize: 11, fontVariant: ['tabular-nums'] }}>
                    calc {formatTime(calc, settings.timeFormat)}
                  </Text>
                )}
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.md }}>
              <SmallBtn label="Edit…" t={t} active onPress={() => setPicker(key)} />
              <SmallBtn label="-5" t={t} onPress={() => save(key, nudgeOverride(settings.prayerOverrides[key], -5))} />
              <SmallBtn label="-1" t={t} onPress={() => save(key, nudgeOverride(settings.prayerOverrides[key], -1))} />
              <SmallBtn label="+1" t={t} onPress={() => save(key, nudgeOverride(settings.prayerOverrides[key], 1))} />
              <SmallBtn label="+5" t={t} onPress={() => save(key, nudgeOverride(settings.prayerOverrides[key], 5))} />
              {settings.prayerOverrides[key] && (
                <SmallBtn label="Reset" t={t} danger onPress={() => save(key, null)} />
              )}
            </View>
          </Card>
        );
      })}

      <Card style={{ marginBottom: Spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.sub, fontWeight: '700', fontSize: 14 }}>Sunrise (no prayer)</Text>
            <Text style={{ color: t.sub, fontSize: 11.5, marginTop: 2 }}>Shown for reference — cannot be adjusted.</Text>
          </View>
          <Text style={{ color: t.sub, fontWeight: '800', fontSize: 16, fontVariant: ['tabular-nums'] }}>
            {formatTime(times.sunrise, settings.timeFormat)}
          </Text>
        </View>
      </Card>

      <SectionTitle>Adjustments</SectionTitle>
      <Card>
        <Pressable
          onPress={() =>
            Alert.alert('Reset all prayer times?', 'Every manual adjustment is removed and calculated times are used again.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset all',
                style: 'destructive',
                onPress: () => {
                  for (const key of PRAYER_KEYS) setPrayerOverride(key, null);
                  rescheduleAll().catch(() => {});
                },
              },
            ])
          }
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <Text style={{ color: '#C05746', fontWeight: '700', fontSize: 13.5 }}>Reset all to calculated times</Text>
          <Text style={{ color: '#C05746', fontSize: 16 }}>↺</Text>
        </Pressable>
      </Card>

      <Card style={{ marginTop: Spacing.sm }}>
        <Pressable
          onPress={() => updateSettings({ preserveOverridesOnMove: !settings.preserveOverridesOnMove })}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <View style={{ flex: 1, paddingRight: Spacing.md }}>
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>
              Keep adjustments when location or method changes
            </Text>
            <Sub style={{ marginTop: 2 }}>
              {settings.preserveOverridesOnMove
                ? 'Manual times are preserved when you move or switch calculation methods.'
                : 'Manual times are cleared when you move or switch calculation methods.'}
            </Sub>
          </View>
          <View
            style={{
              width: 44,
              height: 25,
              borderRadius: 13,
              backgroundColor: settings.preserveOverridesOnMove ? t.primary : t.track,
              justifyContent: 'center',
              paddingHorizontal: 3,
              alignItems: settings.preserveOverridesOnMove ? 'flex-end' : 'flex-start',
            }}
          >
            <View style={{ width: 19, height: 19, borderRadius: 10, backgroundColor: '#fff' }} />
          </View>
        </Pressable>
      </Card>

      <View style={{ height: Spacing.xl }} />

      {picker && (
        <DateTimePicker
          value={applyOverride(times[picker], settings.prayerOverrides[picker]).at}
          mode="time"
          is24Hour={settings.timeFormat === 24}
          onChange={(event, date) => {
            const key = picker;
            setPicker(null);
            if (event.type === 'set' && date) {
              save(key, setFixedTime(date.getHours(), date.getMinutes()));
            }
          }}
        />
      )}
    </Screen>
  );
}
