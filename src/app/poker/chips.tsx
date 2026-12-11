import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Chip } from '@/components/chip';
import { Felt } from '@/components/felt';
import { Button, Header, Panel, Segmented, Stepper, Toggle, Txt } from '@/components/ui';
import { autoSplit, chipById, formatChips, niceStep, STACK_LADDER, stepLadder, type ChipSlot } from '@/lib/chips';
import { Fonts } from '@/lib/skins';
import { baseStack, MAX_PLAYERS, playerName, playerStack, useStore, type Setup } from '@/lib/store';

const shortValue = (v: number) => (v >= 1000 ? `${v / 1000}K` : String(v));

export default function ChipSetup() {
  const { setup, updateSetup, skin } = useStore();
  const base = baseStack(setup);
  const slots = setup.chipMode === 'simple' ? autoSplit(setup.stack) : setup.customSlots;

  return (
    <Felt>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header step="Step 3 of 4" title="Starting chips" />

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Segmented
            value={setup.chipMode}
            onChange={(chipMode) => updateSetup({ chipMode })}
            options={[
              { value: 'simple', label: 'Simple' },
              { value: 'custom', label: 'Custom chips' },
            ]}
          />

          {setup.chipMode === 'simple' ? (
            <SimpleStack setup={setup} onChange={(stack) => updateSetup({ stack })} />
          ) : (
            <CustomChips
              slots={setup.customSlots}
              total={base}
              onChange={(customSlots) => updateSetup({ customSlots })}
            />
          )}

          {setup.chipMode === 'simple' ? (
            <Animated.View key={setup.stack} entering={FadeIn.duration(250)}>
              <Txt kind="label" soft style={styles.sectionLabel}>
                Each stack is made of
              </Txt>
              <View style={styles.breakdown}>
                {slots
                  .filter((s) => s.enabled && s.count > 0)
                  .map((s) => (
                    <View key={s.colorId} style={styles.breakdownItem}>
                      <Chip colorId={s.colorId} size={52} label={shortValue(s.value)} />
                      <Txt kind="number" style={{ fontSize: 18 }}>
                        ×{s.count}
                      </Txt>
                    </View>
                  ))}
              </View>
            </Animated.View>
          ) : null}

          <Panel style={styles.sameRow}>
            <View style={{ flex: 1 }}>
              <Txt kind="body">Everyone starts the same</Txt>
              <Txt kind="body" soft style={{ fontSize: 15 }}>
                Turn off if someone buys in for more or less.
              </Txt>
            </View>
            <Toggle
              label="Everyone starts the same"
              value={setup.sameStacks}
              onChange={(sameStacks) =>
                updateSetup({ sameStacks, stackAdjust: Array(MAX_PLAYERS).fill(0) })
              }
            />
          </Panel>

          {!setup.sameStacks ? (
            <Animated.View entering={FadeIn.duration(250)} style={{ gap: 8 }}>
              {Array.from({ length: setup.playerCount }, (_, i) => {
                const stack = playerStack(setup, i);
                const step = niceStep(base);
                const setStack = (v: number) =>
                  updateSetup((s) => {
                    const stackAdjust = [...s.stackAdjust];
                    stackAdjust[i] = Math.max(step, v) - base;
                    return { stackAdjust };
                  });
                return (
                  <View key={i} style={[styles.playerRow, { borderColor: skin.panelBorder }]}>
                    <View style={{ flex: 1 }}>
                      <Txt kind="body" numberOfLines={1}>
                        {playerName(setup, i)}
                      </Txt>
                      {stack !== base ? (
                        <Txt kind="label" style={{ color: skin.accent, fontSize: 11 }}>
                          {stack > base ? '+' : '−'}
                          {formatChips(Math.abs(stack - base))}
                        </Txt>
                      ) : null}
                    </View>
                    <Stepper
                      label={`chips for ${playerName(setup, i)}`}
                      value={formatChips(stack)}
                      size={36}
                      onMinus={() => setStack(stack - step)}
                      onPlus={() => setStack(stack + step)}
                      minusDisabled={stack <= step}
                    />
                  </View>
                );
              })}
            </Animated.View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Button title="Next" disabled={base <= 0} onPress={() => router.push('/poker/blinds')} />
        </View>
      </KeyboardAvoidingView>
    </Felt>
  );
}

function SimpleStack({ setup, onChange }: { setup: Setup; onChange: (n: number) => void }) {
  const min = STACK_LADDER[0];
  const max = STACK_LADDER[STACK_LADDER.length - 1];
  return (
    <Panel style={styles.simple}>
      <Txt kind="label" soft>
        Each player starts with
      </Txt>
      <Stepper
        label="starting chips"
        value={formatChips(setup.stack)}
        size={52}
        onMinus={() => onChange(stepLadder(STACK_LADDER, setup.stack, -1))}
        onPlus={() => onChange(stepLadder(STACK_LADDER, setup.stack, 1))}
        minusDisabled={setup.stack <= min}
        plusDisabled={setup.stack >= max}
      />
    </Panel>
  );
}

function CustomChips({
  slots,
  total,
  onChange,
}: {
  slots: ChipSlot[];
  total: number;
  onChange: (s: ChipSlot[]) => void;
}) {
  const { skin } = useStore();
  const edit = (i: number, patch: Partial<ChipSlot>) =>
    onChange(slots.map((s, k) => (k === i ? { ...s, ...patch } : s)));

  return (
    <View style={{ gap: 8 }}>
      <Panel style={styles.totalRow}>
        <Txt kind="label" soft>
          Each stack
        </Txt>
        <Txt kind="number" style={{ fontSize: 28, color: skin.accent }}>
          {formatChips(total)}
        </Txt>
      </Panel>

      <View style={styles.customHead}>
        <Txt kind="label" soft style={{ width: 52 }}>
          Use
        </Txt>
        <Txt kind="label" soft style={{ flex: 1 }}>
          Worth
        </Txt>
        <Txt kind="label" soft>
          How many each
        </Txt>
      </View>

      {slots.map((s, i) => {
        const color = chipById(s.colorId);
        return (
          <View
            key={s.colorId}
            style={[styles.customRow, { borderColor: skin.panelBorder, opacity: s.enabled ? 1 : 0.55 }]}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Use ${color.name} chips`}
              accessibilityState={{ checked: s.enabled }}
              onPress={() => edit(i, { enabled: !s.enabled })}>
              <Chip colorId={s.colorId} size={44} dim={!s.enabled} />
            </Pressable>
            <TextInput
              editable={s.enabled}
              accessibilityLabel={`${color.name} chip value`}
              value={s.value ? String(s.value) : ''}
              onChangeText={(t) => edit(i, { value: Number(t.replace(/\D/g, '')) || 0 })}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="0"
              placeholderTextColor={skin.inkSoft}
              style={[styles.valueInput, { color: skin.ink, backgroundColor: skin.panel, borderColor: skin.panelBorder }]}
            />
            <Stepper
              label={`${color.name} chips`}
              value={String(s.count)}
              size={34}
              onMinus={() => edit(i, { count: Math.max(0, s.count - 1), enabled: true })}
              onPlus={() => edit(i, { count: s.count + 1, enabled: true })}
              minusDisabled={!s.enabled || s.count <= 0}
            />
          </View>
        );
      })}
      <Txt kind="body" soft style={{ fontSize: 15 }}>
        Tap a chip to turn that color on or off.
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, paddingBottom: 24, gap: 16 },
  simple: { alignItems: 'center', gap: 14, paddingVertical: 22 },
  sectionLabel: { marginBottom: 10 },
  breakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  breakdownItem: { alignItems: 'center', gap: 4 },
  sameRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  customHead: { flexDirection: 'row', alignItems: 'center', paddingTop: 4 },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  valueInput: {
    flex: 1,
    minWidth: 0,
    width: 60,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 },
});
