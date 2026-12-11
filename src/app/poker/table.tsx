import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Felt } from '@/components/felt';
import { Button, Panel, Txt } from '@/components/ui';
import { formatChips } from '@/lib/chips';
import { useStore } from '@/lib/store';

// Placeholder until the real game screen is designed.
export default function PokerTableScreen() {
  useKeepAwake();
  const { game, endGame, skin } = useStore();

  if (!game) {
    return (
      <Felt style={styles.empty}>
        <Txt kind="title">No game running</Txt>
        <Button title="Set one up" onPress={() => router.replace('/poker/players')} />
      </Felt>
    );
  }

  return (
    <Felt>
      <View style={styles.top}>
        <Pressable hitSlop={12} onPress={() => router.dismissTo('/games')}>
          <Txt kind="label" style={{ color: skin.accent, fontSize: 15 }}>
            ‹ Menu
          </Txt>
        </Pressable>
        <Txt kind="label" soft>
          Blinds {formatChips(game.smallBlind)} / {formatChips(game.bigBlind)}
        </Txt>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Txt kind="title">Table is set</Txt>
        <Txt kind="body" soft>
          The game screen comes next. Your setup is saved, so you can close the app and come back to it.
        </Txt>

        <Panel style={{ gap: 2 }}>
          {game.players.map((p, i) => (
            <View
              key={i}
              style={[
                styles.player,
                { borderColor: skin.panelBorder, borderBottomWidth: i < game.players.length - 1 ? 1 : 0 },
              ]}>
              <Txt kind="body">{p.name}</Txt>
              <Txt kind="number" style={{ color: skin.accent }}>
                {formatChips(p.stack)}
              </Txt>
            </View>
          ))}
        </Panel>

        <Button
          title="End game"
          variant="quiet"
          onPress={() => {
            endGame();
            router.dismissTo('/games');
          }}
        />
      </ScrollView>
    </Felt>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', gap: 20 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  body: { padding: 22, gap: 16 },
  player: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
});
