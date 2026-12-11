import { router } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Felt } from '@/components/felt';
import { Button, Header, Txt } from '@/components/ui';
import { CHIP_COLORS } from '@/lib/chips';
import { Fonts } from '@/lib/skins';
import { MAX_PLAYERS, useStore } from '@/lib/store';

export default function PlayerNames() {
  const { setup, updateSetup, skin } = useStore();
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);

  const setName = (i: number, name: string) =>
    updateSetup((s) => {
      const names = [...s.names];
      names[i] = name;
      return { names };
    });

  const hasNames = setup.names.slice(0, setup.playerCount).some((n) => n.trim());

  return (
    <Felt>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header
          step="Step 2 of 4"
          title="Who's playing?"
          right={
            hasNames ? (
              <Pressable
                hitSlop={10}
                onPress={() => updateSetup({ names: Array(MAX_PLAYERS).fill('') })}>
                <Txt kind="label" style={{ color: skin.accent }}>
                  Clear
                </Txt>
              </Pressable>
            ) : null
          }
        />
        <Txt kind="body" soft style={styles.hint}>
          Go around the table in order. Leave a name blank to use the seat number.
        </Txt>

        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          {Array.from({ length: setup.playerCount }, (_, i) => (
            <View key={i} style={[styles.row, { backgroundColor: skin.panel, borderColor: skin.panelBorder }]}>
              <Chip colorId={CHIP_COLORS[(i % 6) + 1].id} size={34} label={String(i + 1)} />
              <TextInput
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                value={setup.names[i]}
                onChangeText={(t) => setName(i, t)}
                placeholder={`Player ${i + 1}`}
                placeholderTextColor={skin.inkSoft}
                maxLength={16}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType={i < setup.playerCount - 1 ? 'next' : 'done'}
                submitBehavior={i < setup.playerCount - 1 ? 'submit' : 'blurAndSubmit'}
                onSubmitEditing={() => inputs.current[i + 1]?.focus()}
                style={[styles.input, { color: skin.ink }]}
              />
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <Button title="Next" onPress={() => router.push('/poker/chips')} />
        </View>
      </KeyboardAvoidingView>
    </Felt>
  );
}

const styles = StyleSheet.create({
  hint: { paddingHorizontal: 22, marginTop: -4, marginBottom: 8 },
  list: { paddingHorizontal: 22, paddingVertical: 8, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 60,
  },
  input: { flex: 1, fontFamily: Fonts.body, fontSize: 22, height: '100%' },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 },
});
