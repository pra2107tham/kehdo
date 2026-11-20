// Four places someone returns to. Everything else — a search, a booking, a
// cancellation — is pushed on top and comes back here when it is done.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Radio, Settings, Ticket } from 'lucide-react-native';
import { Colors, Radii, Typography } from '../../src/theme/tokens';

const TABS = [
  { name: 'home', label: 'होम', Icon: Home },
  { name: 'tickets', label: 'टिकट', Icon: Ticket },
  { name: 'live', label: 'लाइव', Icon: Radio },
  { name: 'settings', label: 'सेटिंग्स', Icon: Settings },
] as const;

export default function TabLayout() {
  // The gesture bar sits over the bottom of the screen and was clipping the
  // tab labels, so the bar grows by however much the device reserves.
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [styles.bar, { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom }],
        // The voice orb sits centred above the bar, so the middle of the row
        // stays clear of it.
        tabBarItemStyle: styles.item,
        sceneStyle: { backgroundColor: Colors.bg },
      }}
    >
      {TABS.map(({ name, label, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            tabBarButton: undefined,
            tabBarIcon: ({ focused }) => (
              <Icon size={22} color={focused ? Colors.blue : Colors.inkMuted} />
            ),
            tabBarLabel: ({ focused }) => (
              <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: Colors.surface,
    borderTopColor: Colors.border,
    paddingTop: 6,
  },
  item: { borderRadius: Radii.pill },
  label: { fontFamily: Typography.medium, fontSize: 11, color: Colors.inkMuted },
  labelOn: { fontFamily: Typography.semiBold, color: Colors.blue },
});
