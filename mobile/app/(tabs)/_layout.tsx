// Four places someone returns to, with the orb docked in the middle of them.
// The orb is the app's one constant: on a tab screen it sits in the bar, and
// everywhere else it sits in the voice bar at the bottom of the page.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Radio, Settings, Ticket } from 'lucide-react-native';
import { Colors, Radii, Typography } from '../../src/theme/tokens';
import { VoiceOrb } from '../../src/components/VoiceOrb';

const TABS = [
  { name: 'home', label: 'होम', Icon: Home },
  { name: 'tickets', label: 'टिकट', Icon: Ticket },
  { name: 'live', label: 'लाइव', Icon: Radio },
  { name: 'settings', label: 'सेटिंग्स', Icon: Settings },
] as const;

export default function TabLayout() {
  const router = useRouter();
  // The gesture bar sits over the bottom of the screen and would clip the
  // labels, so the bar grows by whatever the device reserves.
  const insets = useSafeAreaInsets();
  const barHeight = 62 + insets.bottom;

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: [styles.bar, { height: barHeight, paddingBottom: 6 + insets.bottom }],
          sceneStyle: { backgroundColor: Colors.bg },
        }}
      >
        {TABS.map(({ name, label, Icon }, i) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              // The two inner tabs lean away from the centre so the orb has
              // room to sit between them.
              tabBarItemStyle: [styles.item, i === 1 && styles.leanLeft, i === 2 && styles.leanRight],
              tabBarIcon: ({ focused }) => (
                <Icon size={22} color={focused ? Colors.primary : Colors.inkMuted} />
              ),
              tabBarLabel: ({ focused }) => (
                <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
              ),
            }}
          />
        ))}
      </Tabs>

      <View style={[styles.dock, { bottom: barHeight - 30 }]} pointerEvents="box-none">
        <VoiceOrb state="idle" size={58} onPress={() => router.push('/voice')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  bar: {
    backgroundColor: Colors.surface,
    borderTopColor: Colors.hairline,
    paddingTop: 6,
  },
  item: { borderRadius: Radii.pill },
  leanLeft: { marginRight: 34 },
  leanRight: { marginLeft: 34 },
  label: { fontFamily: Typography.medium, fontSize: 11, color: Colors.inkMuted },
  labelOn: { fontFamily: Typography.semiBold, color: Colors.primary },
  dock: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
});
