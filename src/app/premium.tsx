import React, { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Card, Chip, Icon, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { FEATURES, LocalEntitlementProvider, isFeatureUnlocked, type EntitlementProvider } from '../lib/premium';
import { updateSettings, useSettings } from '../lib/store';
import { Radius, Spacing, useTheme } from '../theme';

// Entitlement provider: local today; swap for a Play Billing implementation later
// without touching the screens. No fake purchase flows — the store is honest.

export default function PremiumScreen() {
  const t = useTheme();
  const settings = useSettings();
  const [busy, setBusy] = useState(false);
  const entitlements: EntitlementProvider = new LocalEntitlementProvider(
    () => settings.premium,
    (v) => updateSettings({ premium: v }),
  );

  const onRestore = async () => {
    setBusy(true);
    let had = false;
    try {
      had = await entitlements.restore!();
    } catch {
      had = false;
    }
    setBusy(false);
    if (had) {
      updateSettings({ premium: true });
      Alert.alert('Restored', 'Your NOOR Premium entitlement was restored.');
    } else {
      Alert.alert(
        'Purchases not available yet',
        'NOOR Premium is not for sale yet. When it launches through Google Play Billing, Restore purchases will work here. Everything essential stays free.',
      );
    }
  };

  const onLearnMore = () => {
    Alert.alert(
      'NOOR Premium — coming later',
      'Premium will offer themes, expanded recitation libraries and advanced personalization through Google Play Billing. It is NOT for sale yet — there is nothing to buy today. Prayer times, the Quran, translations, transliteration, basic audio, the 99 Names, Tasbeeh and Qibla are always free.',
    );
  };

  return (
    <Screen>
      <Title>NOOR Premium</Title>
      <Sub style={{ marginTop: 6 }}>
        Everything essential is free forever. Premium adds optional extras when it launches — never
        ads, never anything that gets between you and worship.
      </Sub>

      {/* Status */}
      <Card style={{ marginTop: Spacing.lg, alignItems: 'center', paddingVertical: Spacing.xl }}>
        <Icon name="star" size={30} color={t.gold} filled={settings.premium} />
        <Text style={{ color: t.text, fontWeight: '900', fontSize: 17, marginTop: Spacing.md }}>
          {settings.premium ? 'NOOR Premium — active' : 'Free plan'}
        </Text>
        <Sub style={{ textAlign: 'center', marginTop: 6 }}>
          {settings.premium
            ? 'All optional extras are unlocked on this device.'
            : 'All essential features are unlocked — no payment needed.'}
        </Sub>
      </Card>

      {/* Feature comparison */}
      <SectionTitle>What's included</SectionTitle>
      <Card>
        <Text style={{ color: t.primary, fontWeight: '800', fontSize: 13, marginBottom: Spacing.sm }}>FREE — always</Text>
        {FEATURES.filter((f) => f.tier === 'free').map((f, i) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
            <Icon name="check" size={16} color={t.primary} />
            <Text style={{ color: t.text, fontSize: 13, marginLeft: 10, flex: 1 }}>{f.label}</Text>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: t.border, marginVertical: Spacing.md }} />
        <Text style={{ color: t.gold, fontWeight: '800', fontSize: 13, marginBottom: Spacing.sm }}>
          PREMIUM — optional extras, when available
        </Text>
        {FEATURES.filter((f) => f.tier === 'premium').map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
            <Icon name={isFeatureUnlocked(f.id, settings.premium) ? 'check' : 'star'} size={16} color={t.gold} />
            <Text style={{ color: t.text, fontSize: 13, marginLeft: 10, flex: 1 }}>{f.label}</Text>
            {!isFeatureUnlocked(f.id, settings.premium) && (
              <Text style={{ color: t.sub, fontSize: 10.5, fontWeight: '700' }}>SOON</Text>
            )}
          </View>
        ))}
      </Card>

      {/* Honesty note + actions */}
      <SectionTitle>Availability</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Icon name="info" size={17} color={t.gold} />
          <Text style={{ color: t.sub, fontSize: 12.5, lineHeight: 19, marginLeft: 10, flex: 1 }}>
            NOOR Premium is <Text style={{ color: t.text, fontWeight: '700' }}>not for sale yet</Text>. When it
            launches, purchases will be handled by Google Play Billing — NOOR never shows fake payment
            screens or collects money on its own.
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg }}>
          <Pressable
            onPress={onLearnMore}
            style={{
              flex: 1,
              backgroundColor: t.primary,
              borderRadius: Radius.md,
              paddingVertical: 13,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 13.5 }}>Learn more</Text>
          </Pressable>
          <Pressable
            onPress={onRestore}
            disabled={busy}
            style={{
              flex: 1,
              borderRadius: Radius.md,
              borderWidth: 1.5,
              borderColor: t.gold,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: t.gold, fontWeight: '800', fontSize: 13.5 }}>{busy ? 'Checking…' : 'Restore purchases'}</Text>
          </Pressable>
        </View>
      </Card>

      {/* Dev preview of premium entitlement (honest, clearly labelled) */}
      <SectionTitle>Preview</SectionTitle>
      <Card>
        <Pressable
          onPress={() => updateSettings({ premium: !settings.premium })}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}
        >
          <View style={{ flex: 1, paddingRight: Spacing.md }}>
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 13 }}>Preview premium features</Text>
            <Sub style={{ marginTop: 2 }}>
              A local toggle so you can see the extras early. It does not charge anything and unlocks
              nothing that is essential.
            </Sub>
          </View>
          <Chip small label={settings.premium ? 'ON' : 'OFF'} selected={settings.premium} onPress={() => updateSettings({ premium: !settings.premium })} />
        </Pressable>
      </Card>

      <View style={{ height: Spacing.xl }} />
    </Screen>
  );
}
