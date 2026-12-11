import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Felt } from '@/components/felt';
import { Button, Header, Panel, Toggle, Txt } from '@/components/ui';
import { tick } from '@/lib/haptics';
import { SKIN_ORDER, SKINS, type Skin } from '@/lib/skins';
import { useStore } from '@/lib/store';

export default function Settings() {
  const { settings, updateSettings, skin, game, endGame } = useStore();

  return (
    <Felt>
      <Header title="Settings" />
      <ScrollView contentContainerStyle={styles.body}>
        <Txt kind="label" soft>
          Table skin
        </Txt>
        <View style={styles.grid}>
          {SKIN_ORDER.map((id) => (
            <SkinTile
              key={id}
              option={SKINS[id]}
              selected={settings.skin === id}
              accent={skin.accent}
              onPress={() => {
                tick();
                updateSettings({ skin: id });
              }}
            />
          ))}
        </View>

        <Panel style={styles.row}>
          <View style={{ flex: 1 }}>
            <Txt kind="body">Vibration</Txt>
            <Txt kind="body" soft style={{ fontSize: 15 }}>
              A small buzz when you tap buttons.
            </Txt>
          </View>
          <Toggle label="Vibration" value={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />
        </Panel>

        {game ? (
          <Button title="Delete saved game" variant="quiet" onPress={endGame} />
        ) : null}

        <Txt kind="body" soft style={styles.footnote}>
          Everything stays on this phone. No account, no internet needed.
        </Txt>
      </ScrollView>
    </Felt>
  );
}

function SkinTile({
  option,
  selected,
  accent,
  onPress,
}: {
  option: Skin;
  selected: boolean;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={option.name}
      onPress={onPress}
      style={[styles.tile, { borderColor: selected ? accent : 'transparent' }]}>
      <View style={[styles.preview, { backgroundColor: option.rail, borderColor: option.railHighlight }]}>
        <View style={[styles.previewFelt, { backgroundColor: option.feltCenter }]}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Chip colorId="red" size={22} />
            <Chip colorId="black" size={22} />
            <Chip colorId="green" size={22} />
          </View>
        </View>
      </View>
      <View style={[styles.tileText, { backgroundColor: option.feltEdge }]}>
        <Txt kind="body" style={{ color: option.ink }}>
          {option.name}
        </Txt>
        <Txt kind="label" style={{ color: option.inkSoft, fontSize: 11 }}>
          {option.blurb}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, paddingBottom: 40, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', borderRadius: 16, borderWidth: 2.5, overflow: 'hidden' },
  preview: { height: 96, padding: 10, borderBottomWidth: 0 },
  previewFelt: { flex: 1, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  tileText: { paddingHorizontal: 12, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  footnote: { fontSize: 15, marginTop: 8 },
});
