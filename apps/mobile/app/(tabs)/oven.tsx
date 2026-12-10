import { Text, View } from 'react-native';
import { t } from '../../src/messages';
import { useHealth } from '../../src/use-health';

export default function OvenScreen() {
  const health = useHealth();
  const label = health.isPending
    ? t.health.checking
    : health.isError
      ? t.health.unreachable
      : t.health.ok;

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-cream p-6">
      <Text className="text-4xl text-espresso">{t.home.title}</Text>
      <Text className="text-mocha">{t.home.tagline}</Text>
      <View className="rounded-md border border-latte bg-parchment px-4 py-2">
        <Text testID="api-status" className={health.isError ? 'text-brick' : 'text-sage'}>
          {label}
        </Text>
      </View>
    </View>
  );
}
