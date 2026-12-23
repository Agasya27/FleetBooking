import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme.js';

/** Shared bottom-tab styling that respects the device's bottom safe area. */
export function useTabScreenOptions() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.ink,
    tabBarInactiveTintColor: colors.mutedSoft,
    tabBarLabelStyle: { fontFamily: fonts.bodySemi, fontSize: 12, marginTop: 2 },
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      height: 56 + bottom,
      paddingTop: 8,
      paddingBottom: bottom,
    },
  };
}
