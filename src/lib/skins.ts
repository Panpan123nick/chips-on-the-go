// A skin changes the felt, the rail around the table and the ink colors.
// Chip colors stay the same in every skin so players always know a red chip is a red chip.

export type Skin = {
  id: SkinId;
  name: string;
  blurb: string;
  feltCenter: string;
  feltEdge: string;
  rail: string;
  railHighlight: string;
  ink: string; // main text
  inkSoft: string; // secondary text
  accent: string; // brass, silver or gold trim
  accentInk: string; // text drawn on top of the accent color
  panel: string; // rows and input backgrounds
  panelBorder: string;
};

export type SkinId = 'classic' | 'midnight' | 'oxblood' | 'kitchen';

export const SKINS: Record<SkinId, Skin> = {
  classic: {
    id: 'classic',
    name: 'Card Room',
    blurb: 'Green felt and brass',
    feltCenter: '#2a6b47',
    feltEdge: '#123a26',
    rail: '#3b2416',
    railHighlight: '#5a3a24',
    ink: '#f3ead6',
    inkSoft: '#b9c9b4',
    accent: '#c9a45c',
    accentInk: '#22160c',
    panel: 'rgba(8, 28, 18, 0.45)',
    panelBorder: 'rgba(243, 234, 214, 0.14)',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    blurb: 'Navy felt and silver',
    feltCenter: '#24426b',
    feltEdge: '#0d1a2e',
    rail: '#18181b',
    railHighlight: '#2e2e33',
    ink: '#eef1f6',
    inkSoft: '#a7b4c8',
    accent: '#c7ccd4',
    accentInk: '#111827',
    panel: 'rgba(5, 12, 24, 0.45)',
    panelBorder: 'rgba(238, 241, 246, 0.14)',
  },
  oxblood: {
    id: 'oxblood',
    name: 'Oxblood',
    blurb: 'Deep red and gold',
    feltCenter: '#7a2329',
    feltEdge: '#3a0d11',
    rail: '#24140d',
    railHighlight: '#3d2418',
    ink: '#f6e9dc',
    inkSoft: '#d6b3a8',
    accent: '#ddb565',
    accentInk: '#2a1306',
    panel: 'rgba(30, 6, 8, 0.45)',
    panelBorder: 'rgba(246, 233, 220, 0.14)',
  },
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen Table',
    blurb: 'Oak and paper',
    feltCenter: '#c79a68',
    feltEdge: '#8c6239',
    rail: '#4a3220',
    railHighlight: '#6b4a30',
    ink: '#2b1d12',
    inkSoft: '#5e4630',
    accent: '#2b1d12',
    accentInk: '#f6ecdc',
    panel: 'rgba(255, 246, 230, 0.55)',
    panelBorder: 'rgba(43, 29, 18, 0.18)',
  },
};

export const SKIN_ORDER: SkinId[] = ['classic', 'midnight', 'oxblood', 'kitchen'];

export const Fonts = {
  display: 'DMSerifDisplay_400Regular',
  displayItalic: 'DMSerifDisplay_400Regular_Italic',
  label: 'BarlowCondensed_600SemiBold',
  body: 'BarlowCondensed_500Medium',
  bold: 'BarlowCondensed_700Bold',
};
