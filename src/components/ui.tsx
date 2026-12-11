import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { thump, tick } from '@/lib/haptics';
import { Fonts } from '@/lib/skins';
import { useSkin } from '@/lib/store';

type TxtKind = 'display' | 'title' | 'label' | 'body' | 'number';

const TXT: Record<TxtKind, TextStyle> = {
  display: { fontFamily: Fonts.display, fontSize: 52, lineHeight: 56 },
  title: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 36 },
  label: { fontFamily: Fonts.label, fontSize: 13, letterSpacing: 2.2, textTransform: 'uppercase' },
  body: { fontFamily: Fonts.body, fontSize: 18, lineHeight: 24 },
  number: { fontFamily: Fonts.bold, fontSize: 22, fontVariant: ['tabular-nums'] },
};

export function Txt({
  kind = 'body',
  soft,
  style,
  children,
  numberOfLines,
}: {
  kind?: TxtKind;
  soft?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const skin = useSkin();
  return (
    <Text numberOfLines={numberOfLines} style={[TXT[kind], { color: soft ? skin.inkSoft : skin.ink }, style]}>
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'quiet';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const skin = useSkin();
  const primary = variant === 'primary';
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        thump();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: skin.accent, borderColor: skin.accent }
          : { backgroundColor: 'transparent', borderColor: skin.panelBorder },
        { opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ translateY: pressed ? 1 : 0 }] },
        style,
      ]}>
      <Text style={[styles.buttonText, { color: primary ? skin.accentInk : skin.ink }]}>{title}</Text>
    </Pressable>
  );
}

// Round − / + button.
export function RoundButton({
  symbol,
  onPress,
  disabled,
  size = 56,
  label,
}: {
  symbol: '−' | '+';
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  label: string;
}) {
  const skin = useSkin();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={10}
      onPress={() => {
        tick();
        onPress();
      }}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: skin.accent,
        backgroundColor: pressed ? skin.accent : skin.panel,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : 1,
      })}>
      {({ pressed }) => (
        <Text
          style={{
            color: pressed ? skin.accentInk : skin.accent,
            fontFamily: Fonts.bold,
            fontSize: size * 0.55,
            lineHeight: size * 0.62,
            marginTop: symbol === '+' ? 0 : -2,
          }}>
          {symbol}
        </Text>
      )}
    </Pressable>
  );
}

// Compact stepper: [−] value [+]
export function Stepper({
  value,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
  label,
  size = 40,
}: {
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
  label: string;
  size?: number;
}) {
  return (
    <View style={styles.stepper}>
      <RoundButton symbol="−" size={size} onPress={onMinus} disabled={minusDisabled} label={`Less ${label}`} />
      <Txt kind="number" style={styles.stepperValue}>
        {value}
      </Txt>
      <RoundButton symbol="+" size={size} onPress={onPlus} disabled={plusDisabled} label={`More ${label}`} />
    </View>
  );
}

export function Header({ step, title, right }: { step?: string; title: string; right?: ReactNode }) {
  const skin = useSkin();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Txt kind="label" style={{ color: skin.accent, fontSize: 15 }}>
            ‹ Back
          </Txt>
        </Pressable>
        {step ? (
          <Txt kind="label" soft>
            {step}
          </Txt>
        ) : null}
        <View style={{ minWidth: 50, alignItems: 'flex-end' }}>{right}</View>
      </View>
      <Txt kind="title">{title}</Txt>
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const skin = useSkin();
  return (
    <View style={[styles.panel, { backgroundColor: skin.panel, borderColor: skin.panelBorder }, style]}>
      {children}
    </View>
  );
}

// Two-option switch, like "Simple / Custom".
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const skin = useSkin();
  return (
    <View style={[styles.segment, { borderColor: skin.panelBorder, backgroundColor: skin.panel }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tick();
              onChange(o.value);
            }}
            style={[styles.segmentItem, on && { backgroundColor: skin.accent }]}>
            <Text style={[TXT.label, { color: on ? skin.accentInk : skin.inkSoft, fontSize: 14 }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const skin = useSkin();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        tick();
        onChange(!value);
      }}
      style={[
        styles.toggle,
        { backgroundColor: value ? skin.accent : 'transparent', borderColor: value ? skin.accent : skin.panelBorder },
      ]}>
      <View
        style={[
          styles.knob,
          { backgroundColor: value ? skin.accentInk : skin.inkSoft, transform: [{ translateX: value ? 20 : 0 }] },
        ]}
      />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  button: {
    height: 58,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  buttonText: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperValue: { minWidth: 72, textAlign: 'center' },
  header: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 12, gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  panel: { borderRadius: 16, borderWidth: 1, padding: 16 },
  segment: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 4 },
  segmentItem: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 50, height: 30, borderRadius: 15, borderWidth: 2, padding: 3, justifyContent: 'center' },
  knob: { width: 20, height: 20, borderRadius: 10 },
});
