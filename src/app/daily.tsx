import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Card, Chip, Icon, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { ADHKAR_SLOTS, duaOfDayIndex, isJummah, quranStreak, verseOfDayRef } from '../lib/daily';
import { loadSurahVerses, type VerseRow } from '../lib/quranDb';
import { dayKey } from '../lib/prayer';
import { DUAS } from '../data/duas';
import { setAdhkarDone, setReminderPref, toggleBookmark, toggleDuaFav, updateSettings, useProgress, useSettings } from '../lib/store';
import surahs from '../data/surahs.json';
import { Radius, Spacing, arabicStyle, useTheme } from '../theme';

export default function DailyScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useSettings();
  const progress = useProgress();
  const today = new Date();
  const todayKey = dayKey(today);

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

  const dua = DUAS[duaOfDayIndex(today, DUAS.length)];
  const streak = quranStreak(progress.readingLog, settings.readingGoal, today, dayKey);
  const adhkarToday = progress.adhkarLog[todayKey] ?? {};
  const jummah = isJummah(today);
  const bookmarkKey = `${vref.surah}:${vref.ayah}`;
  const isBookmarked = !!progress.bookmarks[bookmarkKey];

  return (
    <Screen>
      <Title>Daily</Title>
      <Sub style={{ marginTop: 6 }}>Verified Quran, authentic duas, adhkar and goals — offline.</Sub>

      {jummah && (
        <View style={{ backgroundColor: t.goldSoft, borderRadius: Radius.lg, borderWidth: 1, borderColor: t.gold, padding: Spacing.lg, marginTop: Spacing.lg }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 15 }}>Jummah Mubarak</Text>
          <Text style={{ color: t.sub, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
            It is Friday — increase your salawat upon the Prophet ﷺ.
            {settings.jummahKahf ? ' Surah Al-Kahf is recited on Fridays.' : ''}
          </Text>
        </View>
      )}

      {/* Verse of the Day */}
      <SectionTitle>Verse of the day</SectionTitle>
      <Card>
        {verse ? (
          <>
            <Text style={{ ...arabicStyle(26, t.text), lineHeight: 50, textAlign: 'right', writingDirection: 'rtl' }}>
              {verse.ar}
            </Text>
            <Text style={{ color: t.sub, fontSize: 13, marginTop: Spacing.md, lineHeight: 20, fontStyle: 'italic' }}>
              {verse.translit}
            </Text>
            <Text style={{ color: t.text, fontSize: 13.5, marginTop: Spacing.sm, lineHeight: 21 }}>
              {verse.en}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md }}>
              <Text style={{ color: t.gold, fontWeight: '800', fontSize: 12, flex: 1 }}>
                {surahs[vref.surah - 1].en} {vref.surah}:{vref.ayah}
              </Text>
              <Pressable onPress={() => toggleBookmark(bookmarkKey)} hitSlop={8} style={{ marginRight: Spacing.lg }}>
                <Icon name="star" size={20} color={isBookmarked ? t.gold : t.sub} filled={isBookmarked} />
              </Pressable>
              <Pressable
                onPress={() =>
                  Share.share({
                    message: `${verse.ar}\n\n${verse.translit}\n\n${verse.en}\n— ${surahs[vref.surah - 1].en} ${vref.surah}:${vref.ayah} (NOOR)`,
                  }).catch(() => {})
                }
                hitSlop={8}
              >
                <Icon name="share" size={19} color={t.sub} />
              </Pressable>
            </View>
          </>
        ) : (
          <Sub>Loading today's verse…</Sub>
        )}
      </Card>

      {/* Dua of the Day */}
      <SectionTitle>Dua of the day</SectionTitle>
      <Card>
        <Text style={{ color: t.gold, fontWeight: '800', fontSize: 13 }}>{dua.title}</Text>
        <Text style={{ ...arabicStyle(22, t.text), lineHeight: 42, marginTop: Spacing.sm, textAlign: 'right', writingDirection: 'rtl' }}>
          {dua.ar}
        </Text>
        <Text style={{ color: t.sub, fontSize: 13, marginTop: Spacing.sm, lineHeight: 20 }}>{dua.en}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md }}>
          <Text style={{ color: t.gold, fontWeight: '700', fontSize: 11.5, flex: 1 }}>{dua.ref}</Text>
          <Pressable onPress={() => toggleDuaFav(dua.id)} hitSlop={8}>
            <Icon name="star" size={20} color={progress.duaFavs[dua.id] ? t.gold : t.sub} filled={!!progress.duaFavs[dua.id]} />
          </Pressable>
        </View>
        <Pressable onPress={() => router.push('/duas')} style={{ marginTop: Spacing.md }}>
          <Text style={{ color: t.gold, fontWeight: '700', fontSize: 12 }}>All duas →</Text>
        </Pressable>
      </Card>

      {/* Daily Adhkar */}
      <SectionTitle>Daily adhkar</SectionTitle>
      <Card>
        {ADHKAR_SLOTS.map((slot, i) => {
          const done = !!adhkarToday[slot.id];
          return (
            <View key={slot.id}>
              {i > 0 && <View style={{ height: 1, backgroundColor: t.border, opacity: 0.6 }} />}
              <Pressable
                onPress={() => setAdhkarDone(todayKey, slot.id, !done)}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}
              >
                <View
                  style={{
                    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5,
                    borderColor: done ? t.gold : t.border,
                    backgroundColor: done ? t.gold : 'transparent',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {done && <Text style={{ color: '#12251C', fontSize: 13, fontWeight: '900' }}>✓</Text>}
                </View>
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                  <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>{slot.label}</Text>
                  <Text style={{ color: t.sub, fontSize: 11 }}>{slot.hint}</Text>
                </View>
              </Pressable>
            </View>
          );
        })}
        <Pressable onPress={() => router.push('/adhkar')} style={{ marginTop: Spacing.sm }}>
          <Text style={{ color: t.gold, fontWeight: '700', fontSize: 12 }}>Open adhkar →</Text>
        </Pressable>
      </Card>

      {/* Daily Quran goal */}
      <SectionTitle>Daily Quran goal</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: t.gold, fontSize: 24, fontWeight: '900' }}>{streak.todayPages}</Text>
            <Sub>Read today</Sub>
          </View>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: t.gold, fontSize: 24, fontWeight: '900' }}>{streak.streakDays}</Text>
            <Sub>Day streak</Sub>
          </View>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: t.gold, fontSize: 24, fontWeight: '900' }}>{streak.weekPages}</Text>
            <Sub>This week</Sub>
          </View>
        </View>
        <View style={{ height: 6, backgroundColor: t.track, borderRadius: 3, marginTop: Spacing.lg }}>
          <View
            style={{
              height: 6,
              width: `${Math.min(100, (streak.todayPages / Math.max(1, settings.readingGoal)) * 100)}%`,
              backgroundColor: streak.goalMet ? t.primary : t.gold,
              borderRadius: 3,
            }}
          />
        </View>
        <Sub style={{ marginTop: 6 }}>
          Goal: {settings.readingGoal} ayahs a day {streak.goalMet ? '— complete, alhamdulillah!' : ''}
        </Sub>
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md, alignItems: 'center' }}>
          <Text style={{ color: t.sub, fontSize: 12 }}>Daily target:</Text>
          {[5, 10, 20, 40].map((n) => (
            <Chip key={n} small label={`${n}`} selected={settings.readingGoal === n} onPress={() => updateSettings({ readingGoal: n })} />
          ))}
          <Pressable onPress={() => router.push('/quran')} style={{ marginLeft: 'auto' }}>
            <Text style={{ color: t.gold, fontWeight: '700', fontSize: 12 }}>Read →</Text>
          </Pressable>
        </View>
      </Card>

      {/* Jummah settings */}
      <SectionTitle>Jummah reminder</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 13.5 }}>Friday reminder</Text>
          <Pressable onPress={() => setReminderPref('jummah', { enabled: !settings.reminders.jummah.enabled })}>
            <Text style={{ color: settings.reminders.jummah.enabled ? t.gold : t.sub, fontWeight: '800', fontSize: 12 }}>
              {settings.reminders.jummah.enabled ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>
        <View style={{ height: 1, backgroundColor: t.border, marginVertical: Spacing.sm }} />
        <Pressable
          onPress={() => updateSettings({ jummahKahf: !settings.jummahKahf })}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flex: 1, paddingRight: Spacing.md }}>
            <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }}>Surah Al-Kahf note</Text>
            <Sub style={{ marginTop: 2 }}>Include the Surah Al-Kahf reminder on Fridays.</Sub>
          </View>
          <Text style={{ color: settings.jummahKahf ? t.gold : t.sub, fontWeight: '800', fontSize: 12 }}>
            {settings.jummahKahf ? 'ON' : 'OFF'}
          </Text>
        </Pressable>
        <Sub style={{ marginTop: Spacing.sm }}>Reminder time: {settings.reminders.jummah.time} (edit in Reminders).</Sub>
      </Card>

      <View style={{ height: Spacing.xl }} />
    </Screen>
  );
}
