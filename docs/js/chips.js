// The seven chip slots. Ids and values never change; the colors come from the table skin.
export const CHIP_COLORS = [
  { id: 'white', value: 1 },
  { id: 'red', value: 5 },
  { id: 'blue', value: 10 },
  { id: 'green', value: 25 },
  { id: 'black', value: 100 },
  { id: 'purple', value: 500 },
  { id: 'yellow', value: 1000 },
];

// Colors for each slot, set by the active skin (see skins.js).
let palette = {};
export function setChipPalette(p) {
  palette = p;
}

export const chipById = (id, pal = palette) => {
  const base = CHIP_COLORS.find((c) => c.id === id) || CHIP_COLORS[0];
  return { ...base, ...(pal[base.id] || { name: base.id, face: '#888', edge: '#eee', ink: '#111' }) };
};

// Values that feel normal at a poker table. Steppers walk along these.
export const STACK_LADDER = [
  100, 200, 250, 300, 500, 750, 1000, 1500, 2000, 2500, 3000, 5000, 7500, 10000, 15000, 20000, 25000,
  50000, 100000,
];
export const BLIND_LADDER = [
  1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500,
  2000, 2500, 3000, 4000, 5000,
];

export function stepLadder(ladder, current, dir) {
  if (dir > 0) return ladder.find((v) => v > current) ?? current;
  return [...ladder].reverse().find((v) => v < current) ?? current;
}

export function nearest(ladder, target) {
  return ladder.reduce((best, v) => (Math.abs(v - target) < Math.abs(best - target) ? v : best), ladder[0]);
}

// Split a starting stack into a nice mix of chips.
// Up to four colors, with more of the value in the bigger chips.
export function autoSplit(stack) {
  const usable = CHIP_COLORS.filter((c) => c.value <= stack / 10 && stack % c.value === 0).slice(-4);
  const pool = usable.length ? usable : [CHIP_COLORS[0]];
  const shares = [0.1, 0.2, 0.3, 0.4].slice(4 - pool.length);
  const shareTotal = shares.reduce((a, b) => a + b, 0);

  const counts = new Map();
  let left = stack;
  for (let i = pool.length - 1; i >= 0; i--) {
    const chip = pool[i];
    const count =
      i === 0 ? Math.floor(left / chip.value) : Math.floor((stack * shares[i]) / shareTotal / chip.value);
    counts.set(chip.id, count);
    left -= count * chip.value;
  }
  return CHIP_COLORS.map((c) => ({
    colorId: c.id,
    value: c.value,
    count: counts.get(c.id) ?? 0,
    enabled: counts.has(c.id),
  }));
}

export const slotsTotal = (slots) =>
  slots.reduce((sum, s) => (s.enabled ? sum + s.value * s.count : sum), 0);

export const fmt = (n) => Number(n).toLocaleString('en-US');

export const shortValue = (v) => (v >= 1000 ? `${v / 1000}K` : String(v));

// A round number about a tenth of the base stack, for per-player +/- steps.
export function niceStep(base) {
  const target = Math.max(1, base / 10);
  const pow = 10 ** Math.floor(Math.log10(target));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= target) return m * pow;
  return pow * 10;
}

// Top view of a casino chip as an SVG string: colored face, six rim stripes, inner ring.
export function chipSVG(colorId, size = 44, label = '', dim = false, pal) {
  const c = chipById(colorId, pal);
  const r = size / 2;
  const sw = size * 0.13;
  const sh = size * 0.17;
  const stripes = [0, 60, 120, 180, 240, 300]
    .map(
      (deg) =>
        `<rect x="${r - sw / 2}" y="0.5" width="${sw}" height="${sh}" fill="${c.edge}" transform="rotate(${deg} ${r} ${r})"/>`,
    )
    .join('');
  const fs = size * (label.length > 3 ? 0.24 : 0.3);
  const text = label
    ? `<text x="${r}" y="${r}" dy="0.35em" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="${fs}" fill="${c.ink}">${label}</text>`
    : '';
  return `<svg class="chip" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="opacity:${dim ? 0.35 : 1}" aria-hidden="true">
    <circle cx="${r}" cy="${r}" r="${r - 0.5}" fill="${c.face}"/>${stripes}
    <circle cx="${r}" cy="${r}" r="${r * 0.66}" fill="none" stroke="${c.edge}" stroke-opacity="0.55" stroke-width="${size * 0.035}" stroke-dasharray="${size * 0.06} ${size * 0.05}"/>
    <circle cx="${r}" cy="${r}" r="${r * 0.56}" fill="${c.face}"/>
    <path d="M${r * 0.38} ${r * 0.62} A${r * 0.72} ${r * 0.72} 0 0 1 ${r * 1.62} ${r * 0.62}" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="${size * 0.03}" stroke-linecap="round"/>
    <circle cx="${r}" cy="${r}" r="${r - 0.5}" fill="none" stroke="#000" stroke-opacity="0.3"/>${text}</svg>`;
}
