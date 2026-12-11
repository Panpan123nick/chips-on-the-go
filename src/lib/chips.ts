export type ChipColor = {
  id: string;
  name: string;
  face: string; // main chip color
  edge: string; // stripe color on the rim
  ink: string; // number color on the chip
  defaultValue: number;
};

export const CHIP_COLORS: ChipColor[] = [
  { id: 'white', name: 'White', face: '#ece6d8', edge: '#2f5fa8', ink: '#1c2a44', defaultValue: 1 },
  { id: 'red', name: 'Red', face: '#b3262d', edge: '#f2ece0', ink: '#fff7ec', defaultValue: 5 },
  { id: 'blue', name: 'Blue', face: '#2459a6', edge: '#f2ece0', ink: '#f2f6ff', defaultValue: 10 },
  { id: 'green', name: 'Green', face: '#2f7d47', edge: '#f2ece0', ink: '#f1fff4', defaultValue: 25 },
  { id: 'black', name: 'Black', face: '#1d1d1f', edge: '#e8e2d2', ink: '#f4efe4', defaultValue: 100 },
  { id: 'purple', name: 'Purple', face: '#5d2e8c', edge: '#f2d76a', ink: '#fbf6ff', defaultValue: 500 },
  { id: 'yellow', name: 'Yellow', face: '#e3b62e', edge: '#1d1d1f', ink: '#2a1d00', defaultValue: 1000 },
];

export const chipById = (id: string) => CHIP_COLORS.find((c) => c.id === id) ?? CHIP_COLORS[0];

// One row of a chip set: a color, what it is worth, and how many each player starts with.
export type ChipSlot = { colorId: string; value: number; count: number; enabled: boolean };

// Values that feel normal at a poker table. Steppers walk along these.
export const STACK_LADDER = [
  100, 200, 250, 300, 500, 750, 1000, 1500, 2000, 2500, 3000, 5000, 7500, 10000, 15000, 20000, 25000,
  50000, 100000,
];

export const BLIND_LADDER = [
  1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500,
  2000, 2500, 3000, 4000, 5000,
];

export function stepLadder(ladder: number[], current: number, dir: 1 | -1) {
  if (dir === 1) return ladder.find((v) => v > current) ?? current;
  return [...ladder].reverse().find((v) => v < current) ?? current;
}

// Split a starting stack into a nice mix of chips.
// Uses up to four denominations, with more of the value in the bigger chips.
export function autoSplit(stack: number): ChipSlot[] {
  const usable = CHIP_COLORS.filter(
    (c) => c.defaultValue <= stack / 10 && stack % c.defaultValue === 0,
  ).slice(-4);
  const pool = usable.length > 0 ? usable : [CHIP_COLORS[0]];

  const shares = [0.1, 0.2, 0.3, 0.4].slice(4 - pool.length);
  const shareTotal = shares.reduce((a, b) => a + b, 0);

  const counts = new Map<string, number>();
  let left = stack;
  for (let i = pool.length - 1; i >= 0; i--) {
    const chip = pool[i];
    const count =
      i === 0
        ? Math.floor(left / chip.defaultValue)
        : Math.floor((stack * shares[i]) / shareTotal / chip.defaultValue);
    counts.set(chip.id, count);
    left -= count * chip.defaultValue;
  }

  return CHIP_COLORS.map((c) => ({
    colorId: c.id,
    value: c.defaultValue,
    count: counts.get(c.id) ?? 0,
    enabled: counts.has(c.id),
  }));
}

export const slotsTotal = (slots: ChipSlot[]) =>
  slots.reduce((sum, s) => (s.enabled ? sum + s.value * s.count : sum), 0);

export function formatChips(n: number) {
  return n.toLocaleString('en-US');
}

// Round to a "nice" number for per-player stack steps.
export function niceStep(base: number) {
  const target = Math.max(1, base / 10);
  const pow = 10 ** Math.floor(Math.log10(target));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * pow >= target) return m * pow;
  }
  return pow * 10;
}
