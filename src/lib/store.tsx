import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { autoSplit, CHIP_COLORS, slotsTotal, type ChipSlot } from './chips';
import { setHapticsEnabled } from './haptics';
import { SKINS, type Skin, type SkinId } from './skins';
import { loadJSON, removeKey, saveJSON } from './storage';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;

export type Settings = { skin: SkinId; haptics: boolean };

export type Setup = {
  playerCount: number;
  names: string[];
  chipMode: 'simple' | 'custom';
  stack: number;
  customSlots: ChipSlot[];
  sameStacks: boolean;
  stackAdjust: number[]; // per-player +/- from the base stack (buy in for more or less)
  smallBlind: number;
  bigBlind: number;
};

export type Player = { name: string; stack: number };

export type Game = {
  id: string;
  startedAt: number;
  players: Player[];
  smallBlind: number;
  bigBlind: number;
  slots: ChipSlot[];
};

const KEYS = { settings: 'cotg.settings', setup: 'cotg.setup', game: 'cotg.game' };

const DEFAULT_SETTINGS: Settings = { skin: 'classic', haptics: true };

const DEFAULT_SETUP: Setup = {
  playerCount: 4,
  names: Array(MAX_PLAYERS).fill(''),
  chipMode: 'simple',
  stack: 1000,
  customSlots: CHIP_COLORS.map((c, i) => ({
    colorId: c.id,
    value: c.defaultValue,
    count: [0, 20, 10, 12, 5, 0, 0][i],
    enabled: i >= 1 && i <= 4,
  })),
  sameStacks: true,
  stackAdjust: Array(MAX_PLAYERS).fill(0),
  smallBlind: 5,
  bigBlind: 10,
};

export const playerName = (setup: Setup, i: number) => setup.names[i]?.trim() || `Player ${i + 1}`;

export const baseStack = (setup: Setup) =>
  setup.chipMode === 'simple' ? setup.stack : slotsTotal(setup.customSlots);

export const playerStack = (setup: Setup, i: number) =>
  setup.sameStacks ? baseStack(setup) : Math.max(1, baseStack(setup) + (setup.stackAdjust[i] ?? 0));

export const setupSlots = (setup: Setup) =>
  setup.chipMode === 'simple' ? autoSplit(setup.stack) : setup.customSlots;

type Store = {
  settings: Settings;
  skin: Skin;
  updateSettings: (patch: Partial<Settings>) => void;
  setup: Setup;
  updateSetup: (patch: Partial<Setup> | ((s: Setup) => Partial<Setup>)) => void;
  game: Game | null;
  startGame: () => Game;
  endGame: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJSON<Settings>(KEYS.settings),
  }));
  const [setup, setSetup] = useState<Setup>(() => ({
    ...DEFAULT_SETUP,
    ...loadJSON<Setup>(KEYS.setup),
  }));
  const [game, setGame] = useState<Game | null>(() => loadJSON<Game>(KEYS.game));

  useEffect(() => {
    saveJSON(KEYS.settings, settings);
    setHapticsEnabled(settings.haptics);
  }, [settings]);

  // The last setup is remembered, so the same group can start again fast.
  useEffect(() => saveJSON(KEYS.setup, setup), [setup]);

  useEffect(() => {
    if (game) saveJSON(KEYS.game, game);
    else removeKey(KEYS.game);
  }, [game]);

  const store: Store = {
    settings,
    skin: SKINS[settings.skin] ?? SKINS.classic,
    updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
    setup,
    updateSetup: (patch) =>
      setSetup((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })),
    game,
    startGame: () => {
      const next: Game = {
        id: String(Date.now()),
        startedAt: Date.now(),
        players: Array.from({ length: setup.playerCount }, (_, i) => ({
          name: playerName(setup, i),
          stack: playerStack(setup, i),
        })),
        smallBlind: setup.smallBlind,
        bigBlind: setup.bigBlind,
        slots: setupSlots(setup),
      };
      setGame(next);
      return next;
    },
    endGame: () => setGame(null),
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}

export const useSkin = () => useStore().skin;
