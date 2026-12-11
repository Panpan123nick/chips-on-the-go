import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse } from 'react-native-svg';

import { MAX_PLAYERS, useSkin } from '@/lib/store';

const SPRING = { damping: 18, stiffness: 120, mass: 0.9 };

// Seat 0 sits at the bottom (90°). Others go clockwise, evenly spaced.
// A hidden seat waits where it would appear if one more player joined,
// so adding a player makes it grow in place while the rest slide over.
function seatAngle(index: number, count: number) {
  const n = index < count ? count : index + 1;
  return 90 + (index * 360) / n;
}

export function PokerTable({ count, width, height }: { count: number; width: number; height: number }) {
  const skin = useSkin();
  const tableW = width * 0.64;
  const tableH = height * 0.7;
  const railW = Math.max(10, tableW * 0.07);
  const seat = Math.min(52, width * 0.14);

  return (
    <View style={{ width, height }}>
      <View
        style={[
          styles.rail,
          {
            left: (width - tableW) / 2,
            top: (height - tableH) / 2,
            width: tableW,
            height: tableH,
            borderRadius: tableW / 2,
            backgroundColor: skin.rail,
            borderColor: skin.railHighlight,
          },
        ]}>
        <View
          style={[
            styles.bed,
            {
              margin: railW,
              borderRadius: (tableW - railW * 2) / 2,
              backgroundColor: skin.feltCenter,
            },
          ]}>
          <View
            style={[
              styles.line,
              {
                margin: railW * 0.9,
                borderRadius: tableW,
                borderColor: skin.ink,
              },
            ]}
          />
        </View>
      </View>

      {Array.from({ length: MAX_PLAYERS }, (_, i) => (
        <Seat
          key={i}
          index={i}
          count={count}
          cx={width / 2}
          cy={height / 2}
          rx={tableW / 2 + seat * 0.58}
          ry={tableH / 2 + seat * 0.5}
          size={seat}
          color={skin.ink}
        />
      ))}
    </View>
  );
}

function Seat({
  index,
  count,
  cx,
  cy,
  rx,
  ry,
  size,
  color,
}: {
  index: number;
  count: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  size: number;
  color: string;
}) {
  const visible = index < count;
  const target = seatAngle(index, count);
  const angle = useSharedValue(target);
  const shown = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    angle.set(withSpring(target, SPRING));
    shown.set(withTiming(visible ? 1 : 0, { duration: visible ? 320 : 220 }));
  }, [target, visible, angle, shown]);

  // Animating the angle (not x/y) makes seats travel along the oval instead of cutting across it.
  const style = useAnimatedStyle(() => {
    const deg = angle.get();
    const rad = (deg * Math.PI) / 180;
    const v = shown.get();
    return {
      opacity: v,
      transform: [
        { translateX: cx + rx * Math.cos(rad) - size / 2 },
        { translateY: cy + ry * Math.sin(rad) - size / 2 },
        { rotate: `${deg + 270}deg` },
        { scale: 0.5 + 0.5 * v },
      ],
    };
  });

  return (
    <Animated.View style={[styles.seat, { width: size, height: size }, style]}>
      <Person size={size} color={color} />
    </Animated.View>
  );
}

// A person seen from above, facing "up" (toward the table once rotated).
function Person({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Ellipse cx={20} cy={26} rx={16} ry={9} fill={color} fillOpacity={0.55} />
      <Circle cx={20} cy={17} r={8} fill={color} fillOpacity={0.8} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  rail: { position: 'absolute', borderWidth: 2 },
  bed: { flex: 1 },
  line: { flex: 1, borderWidth: 1, borderStyle: 'dashed', opacity: 0.25 },
  seat: { position: 'absolute', left: 0, top: 0 },
});
