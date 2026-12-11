import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Felt } from '@/components/felt';
import { Button, Header, Panel, Stepper, Txt } from '@/components/ui';
import { BLIND_LADDER, formatChips, stepLadder } from '@/lib/chips';
import { baseStack, useStore } from '@/lib/store';

function nearest(ladder: number[], target: number) {
  return ladder.reduce((best, v) => (Math.abs(v - target) < Math.abs(best - target) ? v : best), ladder[0]);
}

function depthNote(bbs: number) {
  if (bbs < 20) return 'Short stacks. Fast, all-in heavy game.';
  if (bbs < 60) return 'Medium stacks. Good for a quick night.';
  if (bbs <= 150) return 'Deep stacks. Room to play hands.';
  return 'Very deep. Blinds will barely matter.';
}

export default function Blinds() {
  const { setup, updateSetup, startGame, skin } = useStore();
  const { smallBlind: sb, bigBlind: bb } = setup;
  const base = baseStack(setup);
  const bbs = Math.floor(base / bb);

  const suggestedBB = nearest(BLIND_LADDER, base / 100);
  const suggestedSB = nearest(BLIND_LADDER, suggestedBB / 2);
  const isSuggested = sb === suggestedSB && bb === suggestedBB;

  const setSB = (v: number) => updateSetup({ smallBlind: v, bigBlind: Math.max(bb, v) });
  const setBB = (v: number) => updateSetup({ bigBlind: v, smallBlind: Math.min(sb, v) });

  return (
    <Felt>
      <Header step="Step 4 of 4" title="Blinds" />
      <ScrollView contentContainerStyle={styles.body}>
        <Panel style={styles.blindRow}>
          <View style={{ flex: 1 }}>
            <Txt kind="body">Small blind</Txt>
            <Txt kind="label" soft>
              Forced half bet
            </Txt>
          </View>
          <Stepper
            label="small blind"
            value={formatChips(sb)}
            onMinus={() => setSB(stepLadder(BLIND_LADDER, sb, -1))}
            onPlus={() => setSB(stepLadder(BLIND_LADDER, sb, 1))}
            minusDisabled={sb <= BLIND_LADDER[0]}
            plusDisabled={sb >= BLIND_LADDER[BLIND_LADDER.length - 1]}
          />
        </Panel>

        <Panel style={styles.blindRow}>
          <View style={{ flex: 1 }}>
            <Txt kind="body">Big blind</Txt>
            <Txt kind="label" soft>
              Forced full bet
            </Txt>
          </View>
          <Stepper
            label="big blind"
            value={formatChips(bb)}
            onMinus={() => setBB(stepLadder(BLIND_LADDER, bb, -1))}
            onPlus={() => setBB(stepLadder(BLIND_LADDER, bb, 1))}
            minusDisabled={bb <= BLIND_LADDER[0]}
            plusDisabled={bb >= BLIND_LADDER[BLIND_LADDER.length - 1]}
          />
        </Panel>

        <View style={styles.depth}>
          <Txt kind="number" style={{ fontSize: 40, color: skin.accent }}>
            {bbs}
          </Txt>
          <View style={{ flex: 1 }}>
            <Txt kind="label" soft>
              Big blinds per stack
            </Txt>
            <Txt kind="body">{depthNote(bbs)}</Txt>
          </View>
        </View>

        {!isSuggested ? (
          <Pressable onPress={() => updateSetup({ smallBlind: suggestedSB, bigBlind: suggestedBB })} hitSlop={8}>
            <Txt kind="label" style={{ color: skin.accent, fontSize: 14 }}>
              Use suggested: {formatChips(suggestedSB)} / {formatChips(suggestedBB)}
            </Txt>
          </Pressable>
        ) : null}

        <Panel style={styles.summary}>
          <Txt kind="label" soft>
            Ready to deal
          </Txt>
          <SummaryLine label="Players" value={String(setup.playerCount)} />
          <SummaryLine
            label="Starting stack"
            value={setup.sameStacks ? formatChips(base) : `${formatChips(base)} (some adjusted)`}
          />
          <SummaryLine label="Blinds" value={`${formatChips(sb)} / ${formatChips(bb)}`} />
        </Panel>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Start game"
          onPress={() => {
            startGame();
            router.replace('/poker/table');
          }}
        />
      </View>
    </Felt>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryLine}>
      <Txt kind="body" soft>
        {label}
      </Txt>
      <Txt kind="body">{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, paddingBottom: 24, gap: 14 },
  blindRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  depth: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 6 },
  summary: { gap: 6, marginTop: 6 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between' },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 },
});
