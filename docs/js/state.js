import { autoSplit, CHIP_COLORS, slotsTotal } from './chips.js';

// Everything is saved on this phone in localStorage. No account, no internet.

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;

const KEYS = { settings: 'cotg.settings', setup: 'cotg.setup', game: 'cotg.game' };

const DEFAULT_SETTINGS = {
  skin: 'classic',
  cardsOnScreen: false, // the app deals cards; off means you use real cards
  betting: 'turns', // 'turns' (pass the phone) or 'quick' (everyone pays, untick folds)
  sidePots: false, // one pot by default
  sound: true, // chip sounds on the title screen
};

const DEFAULT_SETUP = {
  playerCount: 4,
  names: Array(MAX_PLAYERS).fill(''),
  chipMode: 'simple', // or 'custom'
  stack: 1000,
  customSlots: CHIP_COLORS.map((c, i) => ({
    colorId: c.id,
    value: c.value,
    count: [0, 20, 10, 12, 5, 0, 0][i],
    enabled: i >= 1 && i <= 4,
  })),
  sameStacks: true,
  stackAdjust: Array(MAX_PLAYERS).fill(0), // per-player +/- from the base stack
  smallBlind: 5,
  bigBlind: 10,
};

function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Saving is best effort. The game keeps working in memory.
  }
}

export const state = {
  settings: { ...DEFAULT_SETTINGS, ...load(KEYS.settings) },
  setup: { ...structuredClone(DEFAULT_SETUP), ...load(KEYS.setup) },
  game: load(KEYS.game),
};

export function updateSettings(patch) {
  Object.assign(state.settings, patch);
  save(KEYS.settings, state.settings);
}

// The last setup is remembered, so the same group can start again fast.
export function updateSetup(patch) {
  Object.assign(state.setup, typeof patch === 'function' ? patch(state.setup) : patch);
  save(KEYS.setup, state.setup);
}

export const NAME_MAX = 12;
export const playerName = (i, setup = state.setup) => setup.names[i]?.trim().slice(0, NAME_MAX) || `Player ${i + 1}`;

export const baseStack = (setup = state.setup) =>
  setup.chipMode === 'simple' ? setup.stack : slotsTotal(setup.customSlots);

export const playerStack = (i, setup = state.setup) =>
  setup.sameStacks ? baseStack(setup) : Math.max(1, baseStack(setup) + (setup.stackAdjust[i] ?? 0));

export const setupSlots = (setup = state.setup) =>
  setup.chipMode === 'simple' ? autoSplit(setup.stack) : setup.customSlots;

export function startGame() {
  const s = state.setup;
  state.game = {
    id: String(Date.now()),
    startedAt: Date.now(),
    players: Array.from({ length: s.playerCount }, (_, i) => ({ name: playerName(i), stack: playerStack(i) })),
    smallBlind: s.smallBlind,
    bigBlind: s.bigBlind,
    slots: setupSlots(),
    button: 0, // whoever set up the game deals first
    handNo: 1,
    hand: null, // the table screen starts the first hand
  };
  save(KEYS.game, state.game);
}

export function saveGame() {
  save(KEYS.game, state.game);
}

export function endGame() {
  state.game = null;
  save(KEYS.game, null);
}
