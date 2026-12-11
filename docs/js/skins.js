import { setChipPalette } from './chips.js';

// A skin changes the felt, the rail, the ink colors and the chip set.
// Chip slots keep their value in every skin (the 3rd slot is always worth 10 by default);
// only how they look changes.

const c = (name, face, edge, ink) => ({ name, face, edge, ink });

const CHIPS = {
  classic: {
    white: c('White', '#ece6d8', '#2f5fa8', '#1c2a44'),
    red: c('Red', '#b3262d', '#f2ece0', '#fff7ec'),
    blue: c('Blue', '#2459a6', '#f2ece0', '#f2f6ff'),
    green: c('Green', '#2f7d47', '#f2ece0', '#f1fff4'),
    black: c('Black', '#1d1d1f', '#e8e2d2', '#f4efe4'),
    purple: c('Purple', '#5d2e8c', '#f2d76a', '#fbf6ff'),
    yellow: c('Yellow', '#e3b62e', '#1d1d1f', '#2a1d00'),
  },
  midnight: {
    white: c('Silver', '#d9dee6', '#24426b', '#16243a'),
    red: c('Sky', '#5d8fd6', '#eef1f6', '#0d1a2e'),
    blue: c('Navy', '#1f3a66', '#c7ccd4', '#eef1f6'),
    green: c('Teal', '#1f7a7a', '#e6f2f2', '#f2fbfb'),
    black: c('Onyx', '#151518', '#8fa3c2', '#eef1f6'),
    purple: c('Violet', '#5b4aa8', '#d9d2ff', '#f6f4ff'),
    yellow: c('Platinum', '#b9c2cf', '#1b2638', '#0d1a2e'),
  },
  oxblood: {
    white: c('Ivory', '#efe4d2', '#7a2329', '#3a0d11'),
    red: c('Crimson', '#c0392b', '#f6e9dc', '#fff4ec'),
    blue: c('Wine', '#6e1f33', '#ddb565', '#f6e9dc'),
    green: c('Forest', '#2f5d3a', '#ddb565', '#f6f1e4'),
    black: c('Ebony', '#1a1210', '#ddb565', '#f6e9dc'),
    purple: c('Plum', '#4a2448', '#f0d9a0', '#fbf2ff'),
    yellow: c('Gold', '#d8a93b', '#3a0d11', '#2a1306'),
  },
  kitchen: {
    white: c('Cream', '#f3ead7', '#c4553a', '#4a3220'),
    red: c('Tomato', '#d0563b', '#f6ecdc', '#fff6ec'),
    blue: c('Denim', '#3f6b8f', '#f6ecdc', '#f4f8fb'),
    green: c('Sage', '#6f8f5e', '#f6ecdc', '#f8fbf3'),
    black: c('Walnut', '#3b2a1f', '#e9c98f', '#f6ecdc'),
    purple: c('Plum', '#7d4b6b', '#f6ecdc', '#fff4fb'),
    yellow: c('Mustard', '#d9a43b', '#3b2a1f', '#2b1d12'),
  },
};

export const SKINS = {
  classic: {
    chips: CHIPS.classic,
    name: 'Card Room', blurb: 'Green felt and brass',
    feltCenter: '#2a6b47', feltEdge: '#123a26', rail: '#3b2416', railHi: '#5a3a24',
    ink: '#f3ead6', inkSoft: '#b9c9b4', accent: '#c9a45c', accentInk: '#22160c',
    panel: 'rgba(8, 28, 18, 0.45)', panelBorder: 'rgba(243, 234, 214, 0.14)',
  },
  midnight: {
    chips: CHIPS.midnight,
    name: 'Midnight', blurb: 'Navy felt and silver',
    feltCenter: '#24426b', feltEdge: '#0d1a2e', rail: '#18181b', railHi: '#2e2e33',
    ink: '#eef1f6', inkSoft: '#a7b4c8', accent: '#c7ccd4', accentInk: '#111827',
    panel: 'rgba(5, 12, 24, 0.45)', panelBorder: 'rgba(238, 241, 246, 0.14)',
  },
  oxblood: {
    chips: CHIPS.oxblood,
    name: 'Oxblood', blurb: 'Deep red and gold',
    feltCenter: '#7a2329', feltEdge: '#3a0d11', rail: '#24140d', railHi: '#3d2418',
    ink: '#f6e9dc', inkSoft: '#d6b3a8', accent: '#ddb565', accentInk: '#2a1306',
    panel: 'rgba(30, 6, 8, 0.45)', panelBorder: 'rgba(246, 233, 220, 0.14)',
  },
  kitchen: {
    chips: CHIPS.kitchen,
    name: 'Kitchen Table', blurb: 'Oak and paper',
    feltCenter: '#c79a68', feltEdge: '#8c6239', rail: '#4a3220', railHi: '#6b4a30',
    ink: '#2b1d12', inkSoft: '#5e4630', accent: '#2b1d12', accentInk: '#f6ecdc',
    panel: 'rgba(255, 246, 230, 0.55)', panelBorder: 'rgba(43, 29, 18, 0.18)',
  },
};

export const SKIN_ORDER = ['classic', 'midnight', 'oxblood', 'kitchen'];

export function applySkin(id) {
  const s = SKINS[id] || SKINS.classic;
  const vars = {
    '--felt-center': s.feltCenter, '--felt-edge': s.feltEdge, '--rail': s.rail, '--rail-hi': s.railHi,
    '--ink': s.ink, '--ink-soft': s.inkSoft, '--accent': s.accent, '--accent-ink': s.accentInk,
    '--panel': s.panel, '--panel-border': s.panelBorder,
  };
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
  setChipPalette(s.chips);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.feltEdge);
}
