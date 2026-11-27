import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { CountdownDigits, CountdownRing } from '../../components/CountdownRing';
import { Card, Icon, SectionTitle, Sub } from '../../components/ui';
import { DAILY_REMINDERS } from '../../data/duas';
import { playAdhan, stopAudio } from '../../lib/audio';
import { ISLAMIC_EVENTS, formatHijri, formatHijriAr, toHijri, weekdayName } from '../../lib/hijri';
import {
  addDays,
  countdownParts,
  dayKey,
  formatTime,
  nextPrayer,
  timesFor,
} from '../../lib/prayer';
import { adhanForPrayer } from '../../lib/schedule';
import { findTrack } from '../../lib/library';
import { verseOfDayRef, quranStreak } from '../../lib/daily';
import { effectiveDayTimes, effectiveTimes } from '../../lib/prayerOverrides';
import { ramadanCountdown, ramadanInfo } from '../../lib/ramadan';
import { loadSurahVerses, type VerseRow } from '../../lib/quranDb';
import { logPrayer, toggleHomeCard, updateSettings, useProgress, useSettings } from '../../lib/store';
import surahs from '../../data/surahs.json';
import { PRAYER_KEYS, PRAYER_NAMES, type HomeCardId, type PrayerKey } from '../../types';
import { Radius, Spacing, arabicStyle, useTheme } from '../../theme';

function HeaderDecor() {
  return (
    <Svg width={400} height={200} viewBox="0 0 400 200" style={{ position: 'absolute', right: -40, top: 0, opacity: 0.16 }}>
      <Circle cx={320} cy={60} r={34} fill="#F0D078" />
      <Path d="M336 44a30 30 0 1 0 0 32 26 26 0 1 1 0-32z" fill="#0B3D2E" />
      <Path d="M60 200v-70a26 26 0 0 1 52 0v70z" fill="#F0D078" />
      <Path d="M150 200v-95a34 34 0 0 1 68 0v95z" fill="#F0D078" />
      <Path d="M250 200v-70a26 26 0 0 1 52 0v70z" fill="#F0D078" />
      <Path d="M40 130l10-22 10 22zM168 105l12-26 12 26zM268 130l10-22 10 22z" fill="#F0D078" />
    </Svg>
  );
}

const HOME_CARD_DEFS: { id: HomeCardId; label: string }[] = [
  { id: 'nextPrayer', label: 'Next-prayer countdown' },
  { id: 'schedule', label: "Today's schedule" },
  { id: 'ramadan', label: 'Ramadan countdown' },
  { id: 'verse', label: 'Daily verse & reminder' },
  { id: 'dhikr', label: 'Dhikr shortcuts' },
  { id: 'quranProgress', label: 'Quran progress' },
  { id: 'hijri', label: 'Hijri date' },
  { id: 'qibla', label: 'Qibla shortcut' },
];

function VerseCard() {
  const t = useTheme();
  const router = useRouter();
  const today = new Date();
  const vref = verseOfDayRef(today);
  const [verse, setVerse] = useState<VerseRow | null>(null);
  useEffect(() => {
    let alive = true;
    loadSurahVerses(vref.surah)
      .then((rows) => {
        if (alive) setVerse(rows.find((r) => r.n === vref.ayah) ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [vref.surah, vref.ayah]);
  return (
    <Pressable onPress={() => router.push('/daily')}>
      <Card style={{ marginBottom: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Icon name="star" size={15} color={t.gold} />
          <Text style={{ color: t.gold, fontWeight: '800', fontSize: 11, marginLeft: 6, letterSpacing: 0.8, flex: 1 }}>
            VERSE OF THE DAY
          </Text>
          <Text style={{ color: t.sub, fontSize: 11 }}>
            {surahs[vref.surah - 1].en} {vref.surah}:{vref.ayah}
          </Text>
        </View>
        {verse ? (
          <>
            <Text style={{ ...arabicStyle(19, t.text), lineHeight: 36, textAlign: 'right', writingDirection: 'rtl' }}>
              {verse.ar}
            </Text>
            <Text style={{ color: t.sub, fontSize: 12, marginTop: 6, lineHeight: 18 }} numberOfLines={2}>
              {verse.en}
            </Text>
          </>
        ) : (
          <Text style={{ color: t.sub, fontSize: 12 }}>Loading…</Text>
        )}
      </Card>
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const progress = useProgress();
  const [now, setNow] = useState(() => new Date());
  const firedRef = useRef<string>('');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const calcTimes = useMemo(() => timesFor(now, settings), [now.getMinutes(), settings.lat, settings.lng, settings.method, settings.madhab]);
  const times = useMemo(() => effectiveDayTimes(calcTimes, settings.prayerOverrides), [calcTimes, settings.prayerOverrides]);
  const effMeta = useMemo(() => effectiveTimes(calcTimes, settings.prayerOverrides), [calcTimes, settings.prayerOverrides]);
  const tomorrow = useMemo(
    () => effectiveDayTimes(timesFor(addDays(now, 1), settings), settings.prayerOverrides),
    [now.getDate(), settings.lat, settings.lng, settings.method, settings.madhab, settings.prayerOverrides],
  );
  const next = nextPrayer(now, times, tomorrow);
  const cd = countdownParts(now, next.at);
  const hijri = toHijri(now, settings.hijriAdjust);
  const show = (id: HomeCardId) => settings.homeCards[id] !== false;
  const [customising, setCustomising] = useState(false);
  const ramInfo = useMemo(
    () => ramadanInfo(now, { hijriAdjust: settings.hijriAdjust, manualDate: settings.ramadanManualDate }),
    [now.getDate(), settings.hijriAdjust, settings.ramadanManualDate],
  );
  const ramCd = ramadanCountdown(now, ramInfo);
  const streak = quranStreak(progress.readingLog, settings.readingGoal, now, dayKey);
  const nextEvent = useMemo(() => {
    const evts = ISLAMIC_EVENTS.filter((e) => !(e.name.includes('Mawlid') && !settings.mawlidDisplay));
    const cur = hijri.m * 30 + hijri.d;
    for (const e of evts) {
      if (e.m * 30 + e.d >= cur) return { name: e.name, y: hijri.y };
    }
    return { name: evts[0].name, y: hijri.y + 1 };
  }, [hijri.y, hijri.m, hijri.d, settings.mawlidDisplay]);

  // Interval progress for the ring
  const intervalMs = next.at.getTime() - next.currentAt.getTime();
  const elapsed = now.getTime() - next.currentAt.getTime();
  const ringProgress = intervalMs > 0 ? elapsed / intervalMs : 0;

  // Play the assigned adhan at prayer time while the app is open.
  useEffect(() => {
    if (!settings.autoPlayAdhan) return;
    for (const key of PRAYER_KEYS) {
      const at = times[key];
      const diff = now.getTime() - at.getTime();
      const id = `${dayKey(at)}-${key}`;
      if (diff >= 0 && diff < 15000 && firedRef.current !== id && settings.notifyPerPrayer[key]) {
        firedRef.current = id;
        const track = findTrack(adhanForPrayer(key));
        if (track) playAdhan(track, settings.adhanVolume);
      }
    }
  }, [now.getTime()]);

  const todayKey = dayKey(now);
  const todayTracker = progress.tracker[todayKey] ?? {};
  const readToday = progress.readingLog[todayKey] ?? 0;
  const reminder = DAILY_REMINDERS[now.getDate() % DAILY_REMINDERS.length];

  const quickActions: { icon: string; label: string; href: string }[] = [
    { icon: 'book', label: 'Quran', href: '/quran' },
    { icon: 'megaphone', label: 'Adhan', href: '/adhan' },
    { icon: 'hands', label: 'Tasbeeh', href: '/tasbeeh' },
    { icon: 'compass', label: 'Qibla', href: '/qibla' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[t.dark ? '#0B3D2E' : '#0B3D2E', t.dark ? '#123F30' : '#12684F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ paddingTop: insets.top + Spacing.lg, paddingBottom: Spacing.xxl, paddingHorizontal: Spacing.lg, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}
        >
          <HeaderDecor />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <Text style={{ color: '#F0D078', fontSize: 13, fontWeight: '800', letterSpacing: 1.4 }}>NOOR</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700', marginTop: 2 }}>
                {weekdayName(now)}, {now.getDate()}/{now.getMonth() + 1}/{now.getFullYear()}
              </Text>
              <Text style={{ color: '#D8E8E0', fontSize: 13, marginTop: 2 }}>
                {formatHijri(hijri)} · {formatHijriAr(hijri, false)}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/city-picker')}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill }}
            >
              <Icon name="location" size={15} color="#F0D078" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', marginLeft: 6, fontSize: 12.5 }}>{settings.label}</Text>
            </Pressable>
          </View>

          {show('nextPrayer') && (
          <View style={{ alignItems: 'center', marginTop: Spacing.xl }}>
            <CountdownRing progress={ringProgress} size={184}>
              <Text style={{ color: '#D8E8E0', fontSize: 12.5, fontWeight: '700', letterSpacing: 1 }}>
                {(PRAYER_NAMES[next.key as PrayerKey] ?? { en: 'Sunrise' }).en.toUpperCase()} IN
              </Text>
              <CountdownDigits h={cd.h} m={cd.m} s={cd.s} color="#FFFFFF" />
              <Text style={{ color: '#F0D078', fontSize: 12.5, fontWeight: '700' }}>
                at {formatTime(next.at, settings.timeFormat)}
              </Text>
            </CountdownRing>
            <Text style={{ color: '#D8E8E0', marginTop: Spacing.md, fontSize: 13.5 }}>
              Now: {(PRAYER_NAMES[next.current as PrayerKey] ?? { en: 'Night' }).en} · since {formatTime(next.currentAt, settings.timeFormat)}
            </Text>
          </View>
          )}
        </LinearGradient>

        {show('schedule') && (
        <View style={{ paddingHorizontal: Spacing.lg, marginTop: -Spacing.xl }}>
          <Card style={{ paddingVertical: Spacing.sm }}>
            {PRAYER_KEYS.map((key, i) => {
              const at = times[key];
              const isNext = next.key === key;
              const done = todayTracker[key];
              return (
                <View key={key}>
                  {i > 0 && <View style={{ height: 1, backgroundColor: t.border, opacity: 0.6 }} />}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13 }}>
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: isNext ? t.goldSoft : t.overlay,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ ...arabicStyle(16, isNext ? t.gold : t.sub, true), textAlign: 'center' }}>
                        {PRAYER_NAMES[key].ar}
                      </Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: Spacing.md }}>
                      <Text style={{ color: t.text, fontWeight: '700', fontSize: 15.5 }}>{PRAYER_NAMES[key].en}</Text>
                      <Text style={{ color: effMeta[key].source === 'adjusted' ? t.gold : t.sub, fontSize: 12 }}>
                        {done ? 'Prayed ✓' : isNext ? 'Next prayer' : ' '}
                        {effMeta[key].source === 'adjusted' ? ` · ${effMeta[key].detail}` : ''}
                      </Text>
                    </View>
                    <Text style={{ color: isNext ? t.gold : t.text, fontWeight: '800', fontSize: 15.5, fontVariant: ['tabular-nums'] }}>
                      {formatTime(at, settings.timeFormat)}
                    </Text>
                    <Pressable
                      onPress={() => {
                        updateSettings({
                          notifyPerPrayer: { ...settings.notifyPerPrayer, [key]: !settings.notifyPerPrayer[key] },
                        });
                      }}
                      hitSlop={10}
                      style={{ marginLeft: Spacing.md }}
                    >
                      <Icon name="megaphone" size={19} color={settings.notifyPerPrayer[key] ? t.primary : t.track} filled={settings.notifyPerPrayer[key]} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 6 }}>
              <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="clock" size={18} color={t.sub} />
              </View>
              <Text style={{ color: t.sub, fontSize: 13, marginLeft: Spacing.md, flex: 1 }}>Sunrise (no prayer)</Text>
              <Text style={{ color: t.sub, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {formatTime(times.sunrise, settings.timeFormat)}
              </Text>
            </View>
          </Card>
        </View>
        )}

        <View style={{ paddingHorizontal: Spacing.lg }}>
          {show('ramadan') && (
            <Pressable onPress={() => router.push('/ramadan')}>
              <Card style={{ marginTop: Spacing.sm, marginBottom: Spacing.xs, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="moon" size={21} color={t.gold} />
                </View>
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                  <Text style={{ color: t.text, fontWeight: '800', fontSize: 14.5 }}>
                    {ramCd.inRamadan ? `Day ${ramCd.dayOfRamadan} of Ramadan` : `Ramadan in ${ramCd.daysToRamadan} days`}
                  </Text>
                  <Text style={{ color: t.sub, fontSize: 11.5, marginTop: 2 }}>
                    {ramCd.inRamadan
                      ? `${ramCd.daysToEid} days to Eid al-Fitr · tap for Ramadan mode`
                      : `Eid al-Fitr in ${ramCd.daysToEid} days · tap for details`}
                  </Text>
                </View>
                <Text style={{ color: t.gold, fontSize: 18 }}>›</Text>
              </Card>
            </Pressable>
          )}
          <SectionTitle>Quick access</SectionTitle>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            {quickActions.map((a) => (
              <Pressable
                key={a.label}
                onPress={() => router.push(a.href as never)}
                style={({ pressed }) => ({
                  flex: 1,
                  backgroundColor: t.card,
                  borderRadius: Radius.lg,
                  borderWidth: 1,
                  borderColor: t.border,
                  paddingVertical: Spacing.lg,
                  alignItems: 'center',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: t.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={a.icon} size={21} color={t.gold} />
                </View>
                <Text style={{ color: t.text, fontWeight: '700', marginTop: 8, fontSize: 12.5 }}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => setCustomising((c) => !c)}
            style={{ alignSelf: 'flex-end', marginTop: Spacing.sm }}
          >
            <Text style={{ color: t.gold, fontWeight: '700', fontSize: 12 }}>
              {customising ? 'Done' : 'Customise dashboard'}
            </Text>
          </Pressable>
          {customising && (
            <Card style={{ marginTop: Spacing.sm, marginBottom: Spacing.sm }}>
              {HOME_CARD_DEFS.map((cdef, i) => (
                <View key={cdef.id}>
                  {i > 0 && <View style={{ height: 1, backgroundColor: t.border, opacity: 0.6 }} />}
                  <Pressable
                    onPress={() => toggleHomeCard(cdef.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11 }}
                  >
                    <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }}>{cdef.label}</Text>
                    <View
                      style={{
                        width: 40,
                        height: 23,
                        borderRadius: 12,
                        backgroundColor: show(cdef.id) ? '#0E5A44' : '#B9C4BF',
                        justifyContent: 'center',
                        paddingHorizontal: 3,
                        alignItems: show(cdef.id) ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <View style={{ width: 17, height: 17, borderRadius: 9, backgroundColor: '#fff' }} />
                    </View>
                  </Pressable>
                </View>
              ))}
            </Card>
          )}

          {show('verse') && (
            <>
              <VerseCard />
          <SectionTitle>Today</SectionTitle>
          <Card>
            <Text style={{ ...arabicStyle(21, t.text), lineHeight: 40 }}>{reminder.ar}</Text>
            <Text style={{ color: t.sub, fontSize: 13.5, marginTop: Spacing.sm, lineHeight: 20 }}>{reminder.en}</Text>
            <Text style={{ color: t.gold, fontSize: 11.5, marginTop: Spacing.sm, fontWeight: '700' }}>{reminder.ref}</Text>
          </Card>
            </>
          )}

          {show('quranProgress') && (
            <>
          <SectionTitle>Reading progress</SectionTitle>
          <Card onPress={() => (progress.lastRead ? router.push(`/surah/${progress.lastRead.surah}`) : router.push('/quran'))}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: t.overlay, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="book" size={22} color={t.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.md }}>
                <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>
                  {readToday >= settings.readingGoal
                    ? 'Daily goal complete — alhamdulillah!'
                    : progress.lastRead
                      ? `Continue Surah ${progress.lastRead.surah}, verse ${progress.lastRead.ayah}`
                      : 'Start your daily Quran reading'}
                </Text>
                <Sub>
                  {readToday} of {settings.readingGoal} ayahs today · {streak.streakDays}-day streak
                </Sub>
                <View style={{ height: 6, backgroundColor: t.track, borderRadius: 3, marginTop: 8 }}>
                  <View
                    style={{
                      height: 6,
                      width: `${Math.min(100, (readToday / Math.max(1, settings.readingGoal)) * 100)}%`,
                      backgroundColor: t.gold,
                      borderRadius: 3,
                    }}
                  />
                </View>
              </View>
            </View>
          </Card>
            </>
          )}

          {show('dhikr') && (
            <>
              <SectionTitle>Daily dhikr</SectionTitle>
              <View style={{ flexDirection: 'row', gap: Spacing.md }}>
                {[
                  { icon: 'hands', label: 'Tasbeeh', href: '/tasbeeh' },
                  { icon: 'moon', label: 'Adhkar', href: '/adhkar' },
                  { icon: 'star', label: 'Daily', href: '/daily' },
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
            </>
          )}

          {show('hijri') && (
            <Pressable onPress={() => router.push('/calendar')}>
              <Card style={{ marginTop: Spacing.md }}>
                <Text style={{ color: t.text, fontWeight: '800', fontSize: 14.5 }}>{formatHijri(hijri)}</Text>
                <Text style={{ color: t.sub, fontSize: 11.5, marginTop: 3 }}>
                  Next: {nextEvent.name} · {nextEvent.y} AH · tap for calendar
                </Text>
              </Card>
            </Pressable>
          )}

          {show('qibla') && (
            <Pressable onPress={() => router.push('/qibla')}>
              <Card style={{ marginTop: Spacing.md, flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="compass" size={21} color={t.gold} />
                <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5, marginLeft: 12, flex: 1 }}>
                  Find the Qibla
                </Text>
                <Text style={{ color: t.gold, fontSize: 18 }}>›</Text>
              </Card>
            </Pressable>
          )}

          <SectionTitle>More</SectionTitle>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            {[
              { icon: 'moon', label: 'Adhkar', href: '/adhkar' },
              { icon: 'star', label: 'Duas', href: '/duas' },
              { icon: 'calendar', label: 'Calendar', href: '/calendar' },
              { icon: 'check', label: 'Tracker', href: '/tracker' },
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
                <Text style={{ color: t.text, fontWeight: '600', marginTop: 6, fontSize: 11.5 }}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
