import { colors } from '@scorns/ui-tokens';
import { Tabs } from 'expo-router';
import { t } from '../../src/messages';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.cocoa,
        tabBarInactiveTintColor: colors.mocha,
        tabBarStyle: { backgroundColor: colors.parchment, borderTopColor: colors.latte },
        headerStyle: { backgroundColor: colors.cream },
        headerTintColor: colors.espresso,
      }}
    >
      <Tabs.Screen name="oven" options={{ title: t.tabs.oven }} />
      <Tabs.Screen name="orders" options={{ title: t.tabs.orders }} />
      <Tabs.Screen name="rewards" options={{ title: t.tabs.rewards }} />
      <Tabs.Screen name="chat" options={{ title: t.tabs.chat }} />
      <Tabs.Screen name="profile" options={{ title: t.tabs.profile }} />
    </Tabs>
  );
}
