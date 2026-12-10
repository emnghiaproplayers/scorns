import { Text, View } from 'react-native';
import { t } from './messages';

export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-cream">
      <Text className="text-2xl text-espresso">{title}</Text>
      <Text className="text-mocha">{t.common.comingSoon}</Text>
    </View>
  );
}
