import React from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Card, Icon, Screen, SectionTitle, Sub, Title } from '../components/ui';
import { Radius, Spacing, useTheme } from '../theme';

const SUPPORT_EMAIL = 'adangalma30@gmail.com';

export default function SupportScreen() {
  const t = useTheme();

  const onSupport = () => {
    Alert.alert(
      'Support NOOR',
      'NOOR is developed and maintained as an act of service. Support is completely voluntary — there is no payment inside the app and nothing is ever required.\n\nIf you would like to help cover development and server costs, you can reach the developer by email and they will share the available options.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Email the developer',
          onPress: () => {
            Linking.openURL(
              `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Supporting NOOR')}&body=${encodeURIComponent('Assalamu alaikum, I would like to support NOOR.')}`,
            ).catch(() => {
              Alert.alert('No email app', `You can write to ${SUPPORT_EMAIL} directly.`);
            });
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <Title>Support NOOR</Title>
      <Sub style={{ marginTop: 6 }}>Completely voluntary. Always.</Sub>

      <Card style={{ marginTop: Spacing.lg, alignItems: 'center', paddingVertical: Spacing.xl }}>
        <Icon name="heart" size={32} color={t.gold} />
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 15, marginTop: Spacing.md, textAlign: 'center' }}>
          If NOOR has benefited you
        </Text>
        <Text style={{ color: t.sub, fontSize: 13, lineHeight: 21, marginTop: Spacing.sm, textAlign: 'center' }}>
          you are welcome to support its development — but you never need to. NOOR never shows ads,
          never interrupts worship, and never locks essential features behind payment.
        </Text>
      </Card>

      <SectionTitle>Our promises</SectionTitle>
      <Card>
        {[
          'Support is voluntary — never required.',
          'No interruptions during prayer, Quran or remembrance.',
          'No misleading donation claims.',
          'No mandatory payments, ever.',
          'Essential prayer features stay free forever.',
        ].map((line, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9 }}>
            <Icon name="check" size={15} color={t.primary} />
            <Text style={{ color: t.text, fontSize: 13, marginLeft: 10, flex: 1 }}>{line}</Text>
          </View>
        ))}
      </Card>

      <Pressable
        onPress={onSupport}
        style={{
          marginTop: Spacing.lg,
          backgroundColor: t.primary,
          borderRadius: Radius.md,
          paddingVertical: 15,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 14.5 }}>Support NOOR</Text>
      </Pressable>
      <Sub style={{ marginTop: Spacing.md, textAlign: 'center' }}>
        JazakAllahu khairan — may Allah accept from all of us.
      </Sub>

      <View style={{ height: Spacing.xl }} />
    </Screen>
  );
}
