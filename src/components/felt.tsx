import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Pattern, RadialGradient, Rect, Stop, Line } from 'react-native-svg';

import { useSkin } from '@/lib/store';

// The table surface every screen sits on: a lit center fading to a darker edge,
// with a faint weave so it reads as cloth instead of a flat color.
export function Felt({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const skin = useSkin();
  return (
    <View style={[styles.fill, { backgroundColor: skin.feltEdge }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="lamp" cx="50%" cy="38%" rx="80%" ry="65%">
            <Stop offset="0" stopColor={skin.feltCenter} stopOpacity="1" />
            <Stop offset="1" stopColor={skin.feltEdge} stopOpacity="1" />
          </RadialGradient>
          <Pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse">
            <Line x1="0" y1="6" x2="6" y2="0" stroke="#000" strokeOpacity="0.07" strokeWidth="1" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#lamp)" />
        <Rect width="100%" height="100%" fill="url(#weave)" />
      </Svg>
      <SafeAreaView style={[styles.fill, style]}>{children}</SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
