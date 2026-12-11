import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Felt } from '@/components/felt';
import { PokerTable } from '@/components/poker-table';
import { Button, Header, RoundButton, Txt } from '@/components/ui';
import { MAX_PLAYERS, MIN_PLAYERS, useStore } from '@/lib/store';

export default function PlayerCount() {
  const { setup, updateSetup } = useStore();
  const count = setup.playerCount;
  const [area, setArea] = useState({ w: 0, h: 0 });

  const change = (d: number) =>
    updateSetup({ playerCount: Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, count + d)) });

  return (
    <Felt>
      <Header step="Step 1 of 4" title="How many players?" />

      <View style={styles.stage} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {area.w > 0 ? (
          <View style={styles.tableLayer} pointerEvents="none">
            <PokerTable count={count} width={area.w} height={area.h} />
          </View>
        ) : null}

        <View style={styles.counter}>
          <RoundButton symbol="−" size={52} label="Fewer players" onPress={() => change(-1)} disabled={count <= MIN_PLAYERS} />
          <View style={styles.numberBox}>
            <Animated.View key={count} entering={ZoomIn.springify().damping(12)}>
              <Txt kind="display" style={styles.number}>
                {count}
              </Txt>
            </Animated.View>
            <Txt kind="label" soft>
              {count === MAX_PLAYERS ? 'Full table' : 'Players'}
            </Txt>
          </View>
          <RoundButton symbol="+" size={52} label="More players" onPress={() => change(1)} disabled={count >= MAX_PLAYERS} />
        </View>
      </View>

      <View style={styles.footer}>
        <Button title="Next" onPress={() => router.push('/poker/names')} />
      </View>
    </Felt>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tableLayer: { ...StyleSheet.absoluteFill, opacity: 0.4 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  numberBox: { width: 100, alignItems: 'center' },
  number: { fontSize: 96, lineHeight: 104 },
  footer: { paddingHorizontal: 22, paddingBottom: 16 },
});
