import { Text, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';

import { chipById } from '@/lib/chips';
import { Fonts } from '@/lib/skins';

// Top view of a casino chip: colored face, six rim stripes, inner ring.
export function Chip({
  colorId,
  size = 44,
  label,
  dim = false,
}: {
  colorId: string;
  size?: number;
  label?: string;
  dim?: boolean;
}) {
  const c = chipById(colorId);
  const r = size / 2;
  const stripeW = size * 0.13;
  const stripeH = size * 0.17;
  return (
    <View style={{ width: size, height: size, opacity: dim ? 0.35 : 1 }}>
      <Svg width={size} height={size}>
        <Circle cx={r} cy={r} r={r - 0.5} fill={c.face} />
        <G>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <Rect
              key={deg}
              x={r - stripeW / 2}
              y={0.5}
              width={stripeW}
              height={stripeH}
              fill={c.edge}
              transform={`rotate(${deg} ${r} ${r})`}
            />
          ))}
        </G>
        <Circle cx={r} cy={r} r={r * 0.66} fill="none" stroke={c.edge} strokeOpacity={0.55} strokeWidth={size * 0.035} strokeDasharray={`${size * 0.06} ${size * 0.05}`} />
        <Circle cx={r} cy={r} r={r * 0.56} fill={c.face} />
        <Circle cx={r} cy={r} r={r - 0.5} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={1} />
      </Svg>
      {label ? (
        <View
          style={{
            position: 'absolute',
            inset: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              fontFamily: Fonts.bold,
              color: c.ink,
              fontSize: size * (label.length > 3 ? 0.24 : 0.3),
              maxWidth: size * 0.95,
            }}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
