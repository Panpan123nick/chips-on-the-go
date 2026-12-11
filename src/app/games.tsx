import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Chip } from '@/components/chip';
import { Felt } from '@/components/felt';
import { Button, Panel, Txt } from '@/components/ui';
import { formatChips } from '@/lib/chips';
import { thump } from '@/lib/haptics';
import { useStore } from '@/lib/store';

function timeAgo(ms: number) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.round(hrs / 24)} days ago`;
}

export default function GameSelect() {
  const { skin, game } = useStore();

  return (
    <Felt>
      <View style={styles.top}>
        <Txt kind="label" soft>
          Chips on the Go
        </Txt>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/settings')}>
          <Txt kind="label" style={{ color: skin.accent, fontSize: 15 }}>
            Settings
          </Txt>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Txt kind="title" style={styles.heading}>
          What are we playing?
        </Txt>

        {game ? (
          <Animated.View entering={FadeInDown.duration(350)}>
            <Panel style={[styles.resume, { borderColor: skin.accent }]}>
              <Txt kind="label" style={{ color: skin.accent }}>
                Game in progress
              </Txt>
              <Txt kind="body">
                Hold&apos;em · {game.players.length} players · blinds {formatChips(game.smallBlind)}/
                {formatChips(game.bigBlind)}
              </Txt>
              <Txt kind="body" soft>
                Started {timeAgo(game.startedAt)}
              </Txt>
              <Button title="Resume" onPress={() => router.push('/poker/table')} style={{ marginTop: 6 }} />
            </Panel>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Texas Hold'em"
            onPress={() => {
              thump();
              router.push('/poker/players');
            }}
            style={({ pressed }) => [
              styles.poker,
              { backgroundColor: skin.panel, borderColor: skin.panelBorder, opacity: pressed ? 0.85 : 1 },
            ]}>
            <View style={styles.pokerArt}>
              <View style={[styles.artChip, { left: 0, top: 0 }]}>
                <Chip colorId="black" size={52} label="100" />
              </View>
              <View style={[styles.artChip, { left: 26, top: 20 }]}>
                <Chip colorId="green" size={52} label="25" />
              </View>
              <View style={[styles.artChip, { left: 8, top: 44 }]}>
                <Chip colorId="red" size={52} label="5" />
              </View>
            </View>
            <View style={styles.pokerText}>
              <Txt kind="label" style={{ color: skin.accent }}>
                Poker
              </Txt>
              <Txt kind="title">Texas Hold&apos;em</Txt>
              <Txt kind="body" soft>
                2 to 12 players. Stacks, blinds and the pot, all tracked.
              </Txt>
            </View>
            <Txt kind="title" style={{ color: skin.accent }}>
              ›
            </Txt>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(350)} style={styles.soonList}>
          <Txt kind="label" soft style={{ marginBottom: 4 }}>
            Coming later
          </Txt>
          {['Blackjack', 'Five Card Draw', 'Omaha'].map((name) => (
            <View key={name} style={[styles.soonRow, { borderColor: skin.panelBorder }]}>
              <Txt kind="body" soft>
                {name}
              </Txt>
              <Txt kind="label" soft style={{ opacity: 0.7 }}>
                Soon
              </Txt>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </Felt>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  body: { padding: 22, gap: 18, paddingBottom: 48 },
  heading: { fontSize: 36, lineHeight: 42, marginBottom: 4 },
  resume: { gap: 6, borderWidth: 1.5 },
  poker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  pokerArt: { width: 80, height: 96 },
  artChip: { position: 'absolute' },
  pokerText: { flex: 1, gap: 2 },
  soonList: { marginTop: 10 },
  soonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
});
