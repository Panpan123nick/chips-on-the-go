import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Chip } from '@/components/chip';
import { Felt } from '@/components/felt';
import { Txt } from '@/components/ui';
import { thump } from '@/lib/haptics';
import { useSkin } from '@/lib/store';

const FAN = [
  { colorId: 'red', label: '5', x: -96, y: 22, r: -18 },
  { colorId: 'blue', label: '10', x: -50, y: 6, r: -8 },
  { colorId: 'black', label: '100', x: 0, y: 0, r: 0 },
  { colorId: 'green', label: '25', x: 50, y: 6, r: 9 },
  { colorId: 'purple', label: '500', x: 96, y: 22, r: 17 },
];

export default function TitleScreen() {
  const skin = useSkin();
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    pulse.set(
      withDelay(
        900,
        withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0.35, { duration: 900 })), -1),
      ),
    );
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <Pressable
      style={{ flex: 1 }}
      accessibilityRole="button"
      accessibilityLabel="Start"
      onPress={() => {
        thump();
        router.push('/games');
      }}>
      <Felt style={styles.wrap}>
        <View style={styles.center}>
          <View style={styles.fan}>
            {FAN.map((c, i) => (
              <Animated.View
                key={c.colorId}
                entering={FadeInDown.delay(120 + i * 90).springify().damping(14)}
                style={[
                  styles.fanChip,
                  { transform: [{ translateX: c.x }, { translateY: c.y }, { rotate: `${c.r}deg` }] },
                ]}>
                <Chip colorId={c.colorId} size={78} label={c.label} />
              </Animated.View>
            ))}
          </View>

          <Animated.View entering={FadeIn.delay(650).duration(600)} style={styles.titleBlock}>
            <Txt kind="display" style={styles.title}>
              Chips
            </Txt>
            <View style={styles.subRow}>
              <View style={[styles.rule, { backgroundColor: skin.accent }]} />
              <Txt kind="title" style={[styles.sub, { color: skin.accent }]}>
                on the Go
              </Txt>
              <View style={[styles.rule, { backgroundColor: skin.accent }]} />
            </View>
            <Txt kind="body" soft style={styles.tagline}>
              Bring the cards. We brought the chips.
            </Txt>
          </Animated.View>
        </View>

        <Animated.View style={[styles.footer, pulseStyle]}>
          <Txt kind="label" style={{ fontSize: 15 }}>
            Tap anywhere to deal in
          </Txt>
        </Animated.View>
      </Felt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 36 },
  fan: { width: 280, height: 110, alignItems: 'center', justifyContent: 'center' },
  fanChip: { position: 'absolute' },
  titleBlock: { alignItems: 'center' },
  title: { fontSize: 84, lineHeight: 90 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: -6 },
  rule: { width: 28, height: 2, opacity: 0.8 },
  sub: { fontFamily: 'DMSerifDisplay_400Regular_Italic', fontSize: 30 },
  tagline: { marginTop: 18 },
  footer: { paddingBottom: 36 },
});
