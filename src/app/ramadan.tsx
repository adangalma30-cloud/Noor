import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Chip, Icon, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { dayKey, formatTime, timesFor } from '../lib/prayer';
import { formatHijri, toHijri } from '../lib/hijri';
import { prepMessage, ramadanCountdown, ramadanInfo, ramadanModeActive } from '../lib/ramadan';
import { rescheduleAll } from '../lib/schedule';
import { setFasting, updateSettings, useProgress, useSettings } from '../lib/store';
import { Radius, Spacing, arabicStyle, useTheme } from '../theme';

const fmtDate = (d: Date) =>
  `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getFullYear()}`;

export default function RamadanScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useSettings();
  const progress = useProgress();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const info = useMemo(
    () => ramadanInfo(now, { hijriAdjust: settings.hijriAdjust, manualDate: settings.ramadanManualDate }),
    [now.getDate(), settings.hijriAdjust, settings.ramadanManualDate],
  );
  const cd = ramadanCountdown(now, info);
  const modeActive = ramadanModeActive(now, info, cd, settings);
  const hijri = toHijri(now, settings.hijriAdjust);
  const fajr = timesFor(now, settings).fajr;
  const maghrib = timesFor(now, settings).maghrib;

  const shiftManual = (days: number) => {
    const base = settings.ramadanManualDate ? new Date(settings.ramadanManualDate) : new Date(info.start);
    if (Number.isNaN(base.getTime())) return;
    base.setDate(base.getDate() + days);
    const key = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
    updateSettings({ ramadanManualDate: key });
    rescheduleAll().catch(() => {});
  };

  // Fasting tracker: last 10 days strip.
  const strip = Array.from({ length: 10 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (9 - i));
    return d;
  });

  return (
    <Screen>
      <Title>Ramadan</Title>
      <Sub style={{ marginTop: 6 }}>Preparation, countdown and fasting — fully offline.</Sub>

      {/* Countdown */}
      <Card style={{ marginTop: Spacing.lg, alignItems: 'center', paddingVertical: Spacing.xl }}>
        {cd.inRamadan ? (
          <>
            <Text style={{ color: t.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1.2 }}>RAMADAN MUBARAK</Text>
            <Text style={{ color: t.text, fontSize: 26, fontWeight: '900', marginTop: 8 }}>
              Day {cd.dayOfRamadan} of Ramadan
            </Text>
            <Text style={{ color: t.sub, fontSize: 13, marginTop: 6 }}>
              {cd.daysToEid} day{cd.daysToEid === 1 ? '' : 's'} {cd.hoursToEid} h to Eid al-Fitr
            </Text>
            {cd.lastTenNight && (
              <View style={{ backgroundColor: t.goldSoft, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.md }}>
                <Text style={{ color: t.text, fontWeight: '700', fontSize: 12.5, textAlign: 'center' }}>
                  The last ten nights — seek Laylat al-Qadr with prayer and remembrance.
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={{ color: t.sub, fontSize: 12.5, fontWeight: '800', letterSpacing: 1.2 }}>COUNTDOWN TO RAMADAN</Text>
            <Text style={{ color: t.gold, fontSize: 44, fontWeight: '900', marginTop: 6, fontVariant: ['tabular-nums'] }}>
              {cd.daysToRamadan}
            </Text>
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
              days · {cd.hoursToRamadan} h {cd.minutesToRamadan} min
            </Text>
            <Text style={{ color: t.sub, fontSize: 13, marginTop: 8 }}>
              Expected first day: {fmtDate(info.start)} ({formatHijri({ y: info.hijriYear, m: 9, d: 1 })})
            </Text>
            <Text style={{ color: t.sub, fontSize: 12.5, marginTop: 4 }}>
              Eid al-Fitr expected {fmtDate(info.eid)} · {cd.daysToEid} days away
            </Text>
          </>
        )}
        <View style={{ backgroundColor: t.card, borderRadius: Radius.md, borderWidth: 1, borderColor: t.border, padding: Spacing.lg, marginTop: Spacing.lg }}>
          <Text style={{ color: t.text, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>
            {prepMessage(cd.daysToRamadan, now.getDate())}
          </Text>
        </View>
        {info.manual && (
          <Text style={{ color: t.gold, fontSize: 11, fontWeight: '700', marginTop: Spacing.md }}>
            Using your manually adjusted first day (moon sighting)
          </Text>
        )}
      </Card>

      {/* Manual moon-sighting adjust */}
      <SectionTitle>Moon-sighting adjustment</SectionTitle>
      <Card>
        <Sub>Shift the expected first day by ±1 to match your local moon sighting.</Sub>
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
          <Chip small label="-1 day" onPress={() => shiftManual(-1)} />
          <Chip small label="+1 day" onPress={() => shiftManual(1)} />
          <Chip
            small
            label="Set first day…"
            onPress={() => {
              // Simple date stepper dialog: set from today's computed start.
              Alert.alert('Expected first day', `Use ${fmtDate(info.start)} as the first day of Ramadan?`, [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Use this date',
                  onPress: () => {
                    const k = `${info.start.getFullYear()}-${String(info.start.getMonth() + 1).padStart(2, '0')}-${String(info.start.getDate()).padStart(2, '0')}`;
                    updateSettings({ ramadanManualDate: k });
                    rescheduleAll().catch(() => {});
                  },
                },
              ]);
            }}
          />
          <Chip
            small
            label="Automatic"
            selected={!settings.ramadanManualDate}
            onPress={() => {
              updateSettings({ ramadanManualDate: null });
              rescheduleAll().catch(() => {});
            }}
          />
        </View>
      </Card>

      {/* Ramadan mode */}
      <SectionTitle>Ramadan mode</SectionTitle>
      <Card>
        <Pressable
          onPress={() => updateSettings({ ramadanModeActive: !settings.ramadanModeActive })}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <View style={{ flex: 1, paddingRight: Spacing.md }}>
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>Ramadan experience {modeActive ? '— active' : ''}</Text>
            <Sub style={{ marginTop: 2 }}>Suhoor &amp; iftar reminders, fasting tracker, last-ten-nights reminders.</Sub>
          </View>
          <View
            style={{
              width: 44, height: 25, borderRadius: 13,
              backgroundColor: modeActive ? t.primary : t.track,
              justifyContent: 'center', paddingHorizontal: 3,
              alignItems: modeActive ? 'flex-end' : 'flex-start',
            }}
          >
            <View style={{ width: 19, height: 19, borderRadius: 10, backgroundColor: '#fff' }} />
          </View>
        </Pressable>
        <View style={{ height: 1, backgroundColor: t.border, marginVertical: Spacing.sm }} />
        <Pressable
          onPress={() => updateSettings({ ramadanModeAuto: !settings.ramadanModeAuto })}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <Text style={{ color: t.text, fontWeight: '600', fontSize: 13, flex: 1 }}>Activate automatically during Ramadan</Text>
          <Text style={{ color: settings.ramadanModeAuto ? t.gold : t.sub, fontWeight: '700', fontSize: 12 }}>
            {settings.ramadanModeAuto ? 'ON' : 'OFF'}
          </Text>
        </Pressable>
        <Sub style={{ marginTop: Spacing.sm }}>
          Today: Fajr {formatTime(fajr, settings.timeFormat)} (suhoor ends) · Maghrib{' '}
          {formatTime(maghrib, settings.timeFormat)} (iftar)
        </Sub>
        <Pressable
          onPress={() => router.push('/reminders')}
          style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md }}
        >
          <Icon name="gear" size={15} color={t.gold} />
          <Text style={{ color: t.gold, fontWeight: '700', fontSize: 12.5, marginLeft: 6 }}>Configure reminder times</Text>
        </Pressable>
      </Card>

      {/* Fasting tracker */}
      <SectionTitle>Fasting tracker</SectionTitle>
      <Card>
        <Sub>Tap a day to mark it fasted or not.</Sub>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.md }}>
          {strip.map((d) => {
            const k = dayKey(d);
            const done = !!progress.fastingLog[k];
            return (
              <Pressable
                key={k}
                onPress={() => setFasting(k, !done)}
                style={{
                  width: 52,
                  paddingVertical: Spacing.sm,
                  borderRadius: Radius.md,
                  borderWidth: 1,
                  borderColor: done ? t.gold : t.border,
                  backgroundColor: done ? t.goldSoft : t.card,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: done ? t.text : t.sub, fontSize: 10.5, fontWeight: '700' }}>
                  {d.getDate()}/{d.getMonth() + 1}
                </Text>
                <Text style={{ color: done ? t.gold : t.border, fontSize: 15, marginTop: 2 }}>{done ? '✓' : '○'}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={{ color: t.sub, fontSize: 11.5, marginTop: Spacing.md }}>
          {Object.values(progress.fastingLog).filter(Boolean).length} day(s) fasted recorded · today{' '}
          {progress.fastingLog[dayKey(now)] ? 'fasted ✓' : 'not marked'}
        </Text>
      </Card>

      {/* Ramadan extras */}
      <SectionTitle>Ramadan tools</SectionTitle>
      <View style={{ flexDirection: 'row', gap: Spacing.md }}>
        {[
          { icon: 'book', label: 'Quran reading', href: '/quran' },
          { icon: 'hands', label: 'Daily dhikr', href: '/tasbeeh' },
          { icon: 'moon', label: 'Adhkar', href: '/adhkar' },
          { icon: 'clock', label: 'Reminders', href: '/reminders' },
        ].map((a) => (
          <Pressable
            key={a.label}
            onPress={() => router.push(a.href as never)}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: t.card,
              borderRadius: Radius.md,
              borderWidth: 1,
              borderColor: t.border,
              paddingVertical: Spacing.md,
              alignItems: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Icon name={a.icon} size={19} color={t.accent} />
            <Text style={{ color: t.text, fontWeight: '600', marginTop: 6, fontSize: 11 }}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ height: Spacing.xl }} />
    </Screen>
  );
}
