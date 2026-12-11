import { chipById, chipSVG } from '../chips.js';
import { state } from '../state.js';
import { audioReady, chipClick, stackClack, unlock } from '../sound.js';
import { updateSettings } from '../state.js';
import { icon, nextButton } from '../ui.js';

// ---------- The dealer ----------
// A card-room dealer under a hanging lamp doing a chip riffle on loop:
// two touching stacks, thumbs lift the inner edges, chips interleave from the
// bottom up (pushing the chips above them up), the stack gets squared, then cut.
// He deals on Card Room and Midnight; she deals on Oxblood and Kitchen Table.

const CHIP_H = 5.4;
const CHIP_W = 30;
const BASE = 240; // table surface where the stacks sit
const PER_STACK = 6;
const N = PER_STACK * 2;
const SVGNS = 'http://www.w3.org/2000/svg';

const LOOKS = {
  him: {
    skin: '#b07650', shade: '#8a5638', hair: '#17110d', shirt: '#eee7da', shirtShade: '#d5cbb9',
    vest: '#19191b', tie: '#9e1f26',
    shoulderL: [114, 143], shoulderR: [206, 143], elbowL: [104, 194], elbowR: [216, 194],
    upper: [12.5, 10.5], fore: [9.5, 6.8],
  },
  her: {
    skin: '#e3ae87', shade: '#c08a63', hair: '#2a1610', shirt: '#f2ece2', shirtShade: '#dcd2c2',
    vest: '#1d1a1c', tie: '#9e1f26', lips: '#a51f2a', nails: '#a51f2a',
    shoulderL: [119, 144], shoulderR: [201, 144], elbowL: [108, 193], elbowR: [212, 193],
    upper: [10.5, 9], fore: [7.4, 5.4],
  },
};

// A limb as a smooth tapered shape between two points, round at both ends.
function limb([x1, y1], [x2, y2], w1, w2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const f = (v) => v.toFixed(1);
  return `M${f(x1 + nx * w1)} ${f(y1 + ny * w1)} L${f(x2 + nx * w2)} ${f(y2 + ny * w2)} A${w2} ${w2} 0 0 0 ${f(x2 - nx * w2)} ${f(y2 - ny * w2)} L${f(x1 - nx * w1)} ${f(y1 - ny * w1)} A${w1} ${w1} 0 0 0 ${f(x1 + nx * w1)} ${f(y1 + ny * w1)} Z`;
}

// A point part-way along a line.
const along = ([x1, y1], [x2, y2], t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];

// A straight band across a limb, from t1 to t2 of the way along it, w wide each side.
function band(p1, p2, t1, t2, w) {
  const a = along(p1, p2, t1);
  const b = along(p1, p2, t2);
  const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
  const nx = (-(p2[1] - p1[1]) / len) * w;
  const ny = ((p2[0] - p1[0]) / len) * w;
  const f = (v) => v.toFixed(1);
  return `M${f(a[0] + nx)} ${f(a[1] + ny)} L${f(b[0] + nx)} ${f(b[1] + ny)} L${f(b[0] - nx)} ${f(b[1] - ny)} L${f(a[0] - nx)} ${f(a[1] - ny)} Z`;
}

// One hand, drawn for the left side of a stack. (0,0) is the top outer corner of the
// chip it holds: palm against the side, fingers curled over the edge, thumb along the top.
const WRIST = [-8, 22.5];
function handMarkup(L, her) {
  const k = her ? 0.88 : 1;
  const nail = her ? L.nails : '#d9a587';
  const f = (v) => v.toFixed(2);
  // Fingers curl across the front of the stack from the palm toward the middle.
  // [y, length to the tip, thickness]: index, middle, ring, little finger.
  const fingers = [
    [4.2, 12.5, 2.35],
    [8.9, 13.6, 2.45],
    [13.5, 12.2, 2.3],
    [17.7, 9.4, 2.0],
  ];
  const finger = ([y, len, w]) => {
    const x1 = -3;
    const x2 = x1 + len;
    const y2 = y + 0.9; // fingers droop slightly as they wrap
    const body = limb([x1, y], [x2, y2], w * 1.08, w * 0.88);
    const kx = x1 + len * 0.52; // middle knuckle
    const ky = y + 0.45;
    const nx = x2 - w * 0.75;
    return `
      <path d="${body}" fill="${L.skin}"/>
      <path d="M${f(x1 + 1)} ${f(y + w * 0.95)} L${f(x2 - 0.6)} ${f(y2 + w * 0.8)}" stroke="#000" stroke-opacity="0.22" stroke-width="0.9" stroke-linecap="round"/>
      <path d="M${f(kx - 0.4)} ${f(ky - w * 0.7)} Q${f(kx + 0.5)} ${f(ky)} ${f(kx - 0.4)} ${f(ky + w * 0.7)}" stroke="${L.shade}" stroke-width="0.7" fill="none" stroke-linecap="round"/>
      <path d="M${f(nx - 1.6)} ${f(y2 - w * 0.55)} Q${f(nx + 1.3)} ${f(y2 - w * 0.6)} ${f(nx + 1.4)} ${f(y2)} Q${f(nx + 1.3)} ${f(y2 + w * 0.6)} ${f(nx - 1.6)} ${f(y2 + w * 0.55)} Z" fill="${nail}" stroke="${L.shade}" stroke-width="0.4"/>`;
  };
  return `<g transform="scale(${k})">
    <path d="M-13.6 1 C-15.8 -3 -11.4 -6 -5.4 -5.6 L0.4 -4.6 C2.4 -3.8 2.6 -0.6 1.4 2.2 C1.6 8 1.8 14 0.8 18.6 C-0.2 22.6 -4 24 -8 23.6 C-12.6 23.2 -15.6 19.4 -15.4 13.6 C-15.3 9 -14.8 4.6 -13.6 1 Z" fill="${L.skin}"/>
    <path d="M-15.3 12.8 C-14.6 18.8 -11.6 22.8 -7.4 23.4 C-11.2 21.2 -12.9 17.2 -13 10.8 Z" fill="#000" fill-opacity="0.14"/>
    <path d="M-10 2 Q-7 1 -4 2.4" stroke="${L.shade}" stroke-width="0.6" fill="none" opacity="0.7"/>
    ${fingers.slice().reverse().map(finger).join('')}
    <path d="M-6.5 -2.8 C-0.8 -6.7 7 -6.9 11.6 -5 C13.8 -4.1 13.6 -0.9 11.4 -0.9 C6.6 -1.4 0.8 -0.8 -4.4 1.4 Z" fill="${L.skin}" stroke="${L.shade}" stroke-width="0.6"/>
    <path d="M2.6 -5.4 Q3.4 -3.6 2.6 -1.4" stroke="${L.shade}" stroke-width="0.6" fill="none"/>
    <path d="M8.6 -5.3 Q12.6 -5.2 12.7 -3 Q12.6 -1.2 8.6 -1.4 Z" fill="${nail}" stroke="${L.shade}" stroke-width="0.4"/>
  </g>`;
}

// A forearm from elbow to wrist: tapers toward the wrist with a little muscle on the outside.
function forearm([ex, ey], [wx, wy], w1, w2, outer = 1) {
  const len = Math.hypot(wx - ex, wy - ey) || 1;
  const nx = (-(wy - ey) / len) * outer;
  const ny = ((wx - ex) / len) * outer;
  const mx = ex + (wx - ex) * 0.38;
  const my = ey + (wy - ey) * 0.38;
  const f = (v) => v.toFixed(1);
  const sweep = outer > 0 ? 0 : 1;
  return `M${f(ex + nx * w1)} ${f(ey + ny * w1)} Q${f(mx + nx * w1 * 1.32)} ${f(my + ny * w1 * 1.32)} ${f(wx + nx * w2)} ${f(wy + ny * w2)} A${w2} ${w2} 0 0 ${sweep} ${f(wx - nx * w2)} ${f(wy - ny * w2)} Q${f(mx - nx * w1 * 1.06)} ${f(my - ny * w1 * 1.06)} ${f(ex - nx * w1)} ${f(ey - ny * w1)} A${w1} ${w1} 0 0 ${sweep} ${f(ex + nx * w1)} ${f(ey + ny * w1)} Z`;
}

// The neck runs down behind the shirt so it always joins the body.
function neck(L, her) {
  return her
    ? `<path d="M149.5 98 C149.5 110 147.5 119 142 132 L178 132 C172.5 119 170.5 110 170.5 98 Z" fill="${L.shade}"/>
       <path d="M149 106 Q160 120 171 106 L172.5 114 Q160 124 147.5 114 Z" fill="#000" fill-opacity="0.14"/>`
    : `<path d="M146.5 96 C146.5 110 144 119 137 132 L183 132 C176 119 173.5 110 173.5 96 Z" fill="${L.shade}"/>
       <path d="M146 104 Q160 120 174 104 L175.5 114 Q160 125 144.5 114 Z" fill="#000" fill-opacity="0.16"/>`;
}

function headHim(L) {
  return `
  <ellipse cx="136" cy="80" rx="5" ry="7.5" fill="${L.shade}"/>
  <ellipse cx="184" cy="80" rx="5" ry="7.5" fill="${L.shade}"/>
  <path d="M135.4 76 Q133.6 80 135.6 84 M184.6 76 Q186.4 80 184.4 84" stroke="#000" stroke-opacity="0.22" stroke-width="1" fill="none"/>
  <path d="M137 70 C137 95 141 107 150 112 Q160 116 170 112 C179 107 183 95 183 70 C183 54 173 45 160 45 C147 45 137 54 137 70 Z" fill="${L.skin}"/>
  <path d="M138 84 C139 99 143 108 150 112 Q160 117 170 112 C177 108 181 99 182 84 C177 95 170 99 160 99 C150 99 143 95 138 84 Z" fill="${L.hair}" stroke="${L.hair}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M154.6 100.4 Q160 102.6 165.4 100.4 Q160 105 154.6 100.4 Z" fill="#7b4535"/>
  <path d="M156.5 102.6 Q160 103.8 163.5 102.6" stroke="#fff" stroke-opacity="0.12" stroke-width="0.8" fill="none"/>
  <path d="M153.8 100.2 Q160 101.6 166.2 100.2" stroke="#2e1810" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M148.6 96 Q153.6 92.6 160 94.2 Q166.4 92.6 171.4 96 Q167 99.2 160 97.6 Q153 99.2 148.6 96 Z" fill="${L.hair}"/>
  <path d="M160 94.2 L160 97.4" stroke="#000" stroke-opacity="0.35" stroke-width="0.8"/>
  <path d="M141 86 Q145 93 150 94 M179 86 Q175 93 170 94" stroke="#000" stroke-opacity="0.09" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M159.4 78 C159 83 157.4 86.6 156.6 88.4 C157.6 90.6 162.4 90.6 163.4 88.4" stroke="${L.shade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="158" cy="89.3" rx="1.1" ry="0.6" fill="#000" fill-opacity="0.35"/><ellipse cx="162" cy="89.3" rx="1.1" ry="0.6" fill="#000" fill-opacity="0.35"/>
  <path d="M138 83 Q160 74 182 83 L182 77 Q160 68 138 77 Z" fill="#000" fill-opacity="0.15"/>
  <path d="M146.4 82.4 Q151 79.4 155.6 82.4 Q151 84.8 146.4 82.4 Z" fill="#efe7dd"/>
  <path d="M164.4 82.4 Q169 79.4 173.6 82.4 Q169 84.8 164.4 82.4 Z" fill="#efe7dd"/>
  <circle cx="151.2" cy="82.3" r="1.9" fill="#1a110c"/><circle cx="168.8" cy="82.3" r="1.9" fill="#1a110c"/>
  <path d="M146.4 82.4 Q151 79.2 155.6 82.4 M164.4 82.4 Q169 79.2 173.6 82.4" stroke="#1a110c" stroke-width="0.9" fill="none"/>
  <path d="M144.5 76.5 L156 79" stroke="${L.hair}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M175.5 76.5 L164 79" stroke="${L.hair}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M137 68 C135 51 147 41 161 41 C175 41 186 50 183 68 C177 57 170 52 160 52 C150 52 142 57 137 68 Z" fill="${L.hair}"/>
  <path d="M138.4 63.6 C147 57.6 173 57.6 181.6 63.6 L181.8 68.2 C173 62.6 147 62.6 138.2 68.2 Z" fill="#1d5e3c"/>
  <path d="M134 67 C145 61.6 175 61.6 186 67 C183 73.4 172 76 160 76 C148 76 137 73.4 134 67 Z" fill="#3fa36b" fill-opacity="0.82" stroke="#1d5e3c" stroke-width="1.1"/>
  <path d="M141 67.6 C150 64.8 170 64.8 179 67.6" stroke="#fff" stroke-opacity="0.25" stroke-width="1" fill="none"/>`;
}

function headHer(L) {
  return `
  <circle cx="160" cy="40" r="11" fill="${L.hair}"/>
  <path d="M138 72 C138 97 147 112 160 113 C173 112 182 97 182 72 C182 55 172 46 160 46 C148 46 138 55 138 72 Z" fill="${L.skin}"/>
  <circle cx="138" cy="90" r="3.4" fill="none" stroke="var(--accent)" stroke-width="1.6"/>
  <circle cx="182" cy="90" r="3.4" fill="none" stroke="var(--accent)" stroke-width="1.6"/>
  <path d="M145 77 Q151 72.5 157 75.5" stroke="${L.hair}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
  <path d="M175 77 Q169 72.5 163 75.5" stroke="${L.hair}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
  <path d="M145.5 83 Q151 78.4 156.5 82.7 Q151 86.6 145.5 83 Z" fill="#fbf7f2"/>
  <path d="M174.5 83 Q169 78.4 163.5 82.7 Q169 86.6 174.5 83 Z" fill="#fbf7f2"/>
  <circle cx="151.4" cy="82.7" r="2.3" fill="#3a2418"/><circle cx="168.6" cy="82.7" r="2.3" fill="#3a2418"/>
  <circle cx="152" cy="82" r="0.7" fill="#fff"/><circle cx="169.2" cy="82" r="0.7" fill="#fff"/>
  <path d="M144.8 83.2 Q151 77.6 157 82.6 M175.2 83.2 Q169 77.6 163 82.6" stroke="#1a110d" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M145 83 L141.8 80.8 M175 83 L178.2 80.8" stroke="#1a110d" stroke-width="1.4" stroke-linecap="round"/>
  <ellipse cx="146.5" cy="92.5" rx="4" ry="2.4" fill="${L.lips}" fill-opacity="0.1"/><ellipse cx="173.5" cy="92.5" rx="4" ry="2.4" fill="${L.lips}" fill-opacity="0.1"/>
  <path d="M160 84.5 C159.6 88 158.4 90.4 158 91.6 C158.8 93.2 161.2 93.2 162 91.6" stroke="${L.shade}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="158.8" cy="92.4" rx="0.8" ry="0.45" fill="#000" fill-opacity="0.3"/><ellipse cx="161.2" cy="92.4" rx="0.8" ry="0.45" fill="#000" fill-opacity="0.3"/>
  <path d="M153 100 Q156.5 97.5 160 98.6 Q163.5 97.5 167 100 Q160 105 153 100 Z" fill="${L.lips}"/>
  <path d="M136 80 C131 52 147 41 161 41 C177 41 190 52 184 82 C182 66 177 57 167 55 C158 64 146 66 138 74 Z" fill="${L.hair}"/>
  <path d="M167 55 C176 58 182 66 183 76" stroke="#000" stroke-opacity="0.25" stroke-width="1.2" fill="none"/>`;
}

function dealerSVG(look) {
  const L = LOOKS[look];
  const her = look === 'her';
  const torso = her
    ? 'M122 216 C120 196 118 178 117 164 C112 154 110 145 115 139 C126 130 142 125 160 125 C178 125 194 130 205 139 C210 145 208 154 203 164 C202 178 200 196 198 216 Z'
    : 'M118 216 C116 196 113 178 112 162 C106 152 104 142 110 136 C122 127 140 123 160 123 C180 123 198 127 210 136 C216 142 214 152 208 162 C207 178 204 196 202 216 Z';
  const vestL = her
    ? 'M126 216 C124 190 122 166 123 148 C128 138 135 131 144 127 L160 176 L160 216 Z'
    : 'M124 216 C122 188 120 162 121 144 C126 134 134 128 143 125 L160 176 L160 216 Z';
  const vestR = her
    ? 'M194 216 C196 190 198 166 197 148 C192 138 185 131 176 127 L160 176 L160 216 Z'
    : 'M196 216 C198 188 200 162 199 144 C194 134 186 128 177 125 L160 176 L160 216 Z';
  return `
<svg class="dealer" viewBox="0 0 320 272" role="img" aria-label="A dealer shuffling poker chips">
  <defs>
    <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe7b0" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffe7b0" stop-opacity="0.24"/>
      <stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="railg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--rail-hi)"/><stop offset="1" stop-color="var(--rail)"/>
    </linearGradient>
    <linearGradient id="railfade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.18" stop-color="#fff"/>
      <stop offset="0.82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="dim" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#000" stop-opacity="0.62"/>
      <stop offset="0.45" stop-color="#000" stop-opacity="0.48"/>
      <stop offset="0.75" stop-color="#000" stop-opacity="0.2"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lampg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a3a42"/><stop offset="1" stop-color="#121215"/>
    </linearGradient>
    <mask id="railmask"><rect width="320" height="272" fill="url(#railfade)"/></mask>
    <linearGradient id="shirtShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.12"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.12"/>
    </linearGradient>
  </defs>

  <ellipse cx="160" cy="140" rx="250" ry="185" fill="url(#dim)"/>
  <path d="M118 30 L202 30 L318 264 L2 264 Z" fill="url(#cone)"/>
  <ellipse cx="160" cy="238" rx="150" ry="26" fill="url(#pool)"/>
  <line x1="160" y1="-40" x2="160" y2="12" stroke="#000" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="154" y="5" width="12" height="8" rx="2" fill="var(--accent)"/>
  <path d="M124 31 C128 22 132 14 140 12 H180 C188 14 192 22 196 31 Z" fill="url(#lampg)"/>
  <path d="M140 12 H180 C183 13 185 15 186 17 H134 C135 15 137 13 140 12 Z" fill="#4a4a52"/>
  <path d="M131 25 C133 19 136 15 141 13.5" stroke="#fff" stroke-opacity="0.2" stroke-width="2" fill="none" stroke-linecap="round"/>
  <rect x="122" y="30" width="76" height="3" rx="1.5" fill="var(--accent)"/>
  <ellipse cx="160" cy="34" rx="22" ry="3" fill="#fff6d6"/>

  ${neck(L, her)}
  <path d="${torso}" fill="${L.shirt}"/>
  <path d="${torso}" fill="url(#shirtShade)"/>
  <path d="${vestL}" fill="${L.vest}"/>
  <path d="${vestR}" fill="${L.vest}"/>
  <path d="M160 176 L160 216" stroke="#000" stroke-opacity="0.5"/>
  <path d="M143 125 L160 176 M177 125 L160 176" stroke="#fff" stroke-opacity="0.08" stroke-width="1.2"/>
  <path d="${her ? 'M117 164 C119 180 120 198 122 214' : 'M112 162 C114 180 116 198 118 214'}" stroke="#000" stroke-opacity="0.1" stroke-width="3" fill="none"/>
  <path d="${her ? 'M203 164 C201 180 200 198 198 214' : 'M208 162 C206 180 204 198 202 214'}" stroke="#000" stroke-opacity="0.1" stroke-width="3" fill="none"/>
  <circle cx="160" cy="189" r="2.1" fill="var(--accent)"/>
  <circle cx="160" cy="202" r="2.1" fill="var(--accent)"/>
  ${her ? headHer(L) : headHim(L)}
  <path d="M146 120 L160 131 L174 120 L168 116 L160 123 L152 116 Z" fill="${L.shirt}" stroke="${L.shirtShade}"/>
  <path d="M145 121 C150 122 155 124 160 126 C155 128 150 130 145 131 Z M175 121 C170 122 165 124 160 126 C165 128 170 130 175 131 Z" fill="${L.tie}"/>
  <rect x="156.5" y="122.5" width="7" height="7" rx="2" fill="#6e161b"/>

  <path class="upper-l" fill="${L.shirt}"/>
  <path class="upper-r" fill="${L.shirt}"/>
  <path class="crease-l" stroke="${L.shirtShade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path class="crease-r" stroke="${L.shirtShade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path class="garter-l" fill="${L.tie}" fill-opacity="${her ? 0 : 1}"/>
  <path class="garter-r" fill="${L.tie}" fill-opacity="${her ? 0 : 1}"/>

  <rect x="0" y="206" width="320" height="12" rx="6" fill="url(#railg)" mask="url(#railmask)"/>

  <path class="fore-l" fill="${L.skin}"/>
  <path class="fore-r" fill="${L.skin}"/>
  <path class="fore-shade-l" fill="#000" fill-opacity="0.13"/>
  <path class="fore-shade-r" fill="#000" fill-opacity="0.13"/>
  <path class="tattoo" fill="#1d3a5a" fill-opacity="${her ? 0 : 0.72}" d="M0 -4 C-2 -1 -4 0.5 -4 2.3 A1.9 1.9 0 0 0 -0.6 3.3 L-1.2 5.5 H1.2 L0.6 3.3 A1.9 1.9 0 0 0 4 2.3 C4 0.5 2 -1 0 -4 Z"/>
  <path class="tattoo2" fill="#8a1c24" fill-opacity="${her ? 0 : 0.75}" d="M0 3.8 C-4.2 0.8 -4.8 -2.4 -2.4 -3.7 C-1.1 -4.3 0 -3.5 0 -2.5 C0 -3.5 1.1 -4.3 2.4 -3.7 C4.8 -2.4 4.2 0.8 0 3.8 Z"/>
  <circle class="cuff-l" r="${L.upper[1]}" fill="${L.shirt}"/>
  <circle class="cuff-r" r="${L.upper[1]}" fill="${L.shirt}"/>
  <path class="roll-l" fill="${L.shirtShade}" stroke="${L.shirtShade}" stroke-width="4" stroke-linejoin="round"/>
  <path class="roll-r" fill="${L.shirtShade}" stroke="${L.shirtShade}" stroke-width="4" stroke-linejoin="round"/>
  <g class="chips"></g>
  <g class="hand-l">${handMarkup(L, her)}</g>
  <g class="hand-r"><g transform="scale(-1 1)">${handMarkup(L, her)}</g></g>
</svg>`;
}

// One chip seen from the side: colored band, edge stripes, a hint of shine.
function chipEl(colorId) {
  const c = chipById(colorId);
  const g = document.createElementNS(SVGNS, 'g');
  const sx = [-CHIP_W / 2 + 4, -1.7, CHIP_W / 2 - 7.4];
  g.innerHTML = `
    <rect x="${-CHIP_W / 2}" y="0" width="${CHIP_W}" height="${CHIP_H}" rx="2.4" fill="${c.face}" stroke="#000" stroke-opacity="0.35" stroke-width="0.6"/>
    ${sx.map((x) => `<rect x="${x}" y="0.7" width="3.4" height="${CHIP_H - 1.4}" fill="${c.edge}" opacity="0.92"/>`).join('')}
    <rect x="${-CHIP_W / 2 + 2}" y="0.6" width="${CHIP_W - 4}" height="0.9" rx="0.45" fill="#fff" opacity="0.18"/>`;
  return g;
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
// Overshoots a touch past the end, then settles: gives the squaring a snap.
const backOut = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const lerp = (a, b, t) => a + (b - a) * t;

// Phase lengths in seconds.
const PH = { rest: 0.55, lift: 0.3, riffle: 0.85, square: 0.4, cut: 0.65 };
const CYCLE = PH.rest + PH.lift + PH.riffle + PH.square + PH.cut;
const X = { left: 145, right: 175, mid: 160 }; // the two stacks touch at rest
const TILT = 11; // degrees the inner edges get lifted
const ZIP = 6.5; // how far interleaved chips stick out to their own side before squaring
const LEAN = 2.4; // degrees interleaved chips stay tilted until they're squared up

function startDealer(svg, look) {
  const L = LOOKS[look];
  const layer = svg.querySelector('.chips');
  const els = [];
  for (let i = 0; i < N; i++) {
    const el = chipEl(i < PER_STACK ? 'red' : 'black');
    layer.append(el);
    els.push(el);
  }
  let left = [...Array(PER_STACK).keys()];
  let right = left.map((i) => i + PER_STACK);
  let merged = [];
  let mergedPos = new Map();
  let origin = new Map(); // -1 = came from the left stack, 1 = from the right
  // Each chip lands a little off-center toward the side it came from, with some variety.
  const zip = (id) => origin.get(id) * ZIP * (0.75 + 0.5 * Math.abs(Math.sin(id * 1.9 + mergedPos.get(id))));
  // ...and still leaning the way its old stack was tipped, a different amount for each chip.
  const leanOf = (id) => origin.get(id) * LEAN * (0.6 + 0.6 * Math.abs(Math.cos(id * 2.7 + mergedPos.get(id) * 0.6)));

  const q = (sel) => svg.querySelector(sel);
  const parts = {
    foreL: q('.fore-l'), foreR: q('.fore-r'), shadeL: q('.fore-shade-l'), shadeR: q('.fore-shade-r'),
    upperL: q('.upper-l'), upperR: q('.upper-r'), creaseL: q('.crease-l'), creaseR: q('.crease-r'),
    garterL: q('.garter-l'), garterR: q('.garter-r'), rollL: q('.roll-l'), rollR: q('.roll-r'),
    cuffL: q('.cuff-l'), cuffR: q('.cuff-r'),
    handL: q('.hand-l'), handR: q('.hand-r'), tattoo: q('.tattoo'), tattoo2: q('.tattoo2'),
  };
  const handScale = look === 'her' ? 0.88 : 1;
  const restWrist = {};

  const yAt = (idx) => BASE - (idx + 1) * CHIP_H;
  const pos = [];
  const put = (id, x, y, rot = 0) => {
    pos[id] = { x, y, rot };
    els[id].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`);
  };
  const rot2 = ([px, py], deg) => {
    const r = (deg * Math.PI) / 180;
    return [px * Math.cos(r) - py * Math.sin(r), px * Math.sin(r) + py * Math.cos(r)];
  };
  // The top outer corner of a chip (side -1 = left edge, 1 = right edge), after its tilt.
  const corner = (id, side) => {
    const p = pos[id];
    const [dx, dy] = rot2([(side * CHIP_W) / 2, 0], p.rot);
    return { x: p.x + dx, y: p.y + dy, rot: p.rot };
  };
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), rot: lerp(a.rot, b.rot, t) });

  function placeArm(side, c, squeeze = 0) {
    const s = side < 0 ? -1 : 1;
    const ax = c.x - s * 0.5 + s * -squeeze;
    const ay = c.y - 0.4;
    const hand = side < 0 ? parts.handL : parts.handR;
    hand.setAttribute('transform', `translate(${ax.toFixed(2)} ${ay.toFixed(2)}) rotate(${c.rot.toFixed(2)})`);
    const [wx, wy] = rot2([WRIST[0] * handScale * (side < 0 ? 1 : -1), WRIST[1] * handScale], c.rot);
    const wrist = [ax + wx, ay + wy];
    // The elbow follows the hand part of the way, so the whole arm and sleeve move.
    const key = side < 0 ? 'l' : 'r';
    restWrist[key] ??= wrist;
    const base = side < 0 ? L.elbowL : L.elbowR;
    const elbow = [base[0] + (wrist[0] - restWrist[key][0]) * 0.42, base[1] + (wrist[1] - restWrist[key][1]) * 0.3];
    const shoulder = side < 0 ? L.shoulderL : L.shoulderR;
    const P = side < 0
      ? { up: parts.upperL, crease: parts.creaseL, garter: parts.garterL, roll: parts.rollL, cuff: parts.cuffL }
      : { up: parts.upperR, crease: parts.creaseR, garter: parts.garterR, roll: parts.rollR, cuff: parts.cuffR };
    P.up.setAttribute('d', limb(shoulder, elbow, L.upper[0], L.upper[1]));
    P.garter.setAttribute('d', band(shoulder, elbow, 0.34, 0.43, L.upper[0] - 0.4));
    P.roll.setAttribute('d', band(shoulder, elbow, 0.85, 1.04, L.upper[1] - 0.2));
    // The sleeve's round end is drawn again over the top of the forearm, so the arm
    // always comes out of the sleeve instead of poking past it.
    P.cuff.setAttribute('cx', elbow[0].toFixed(1));
    P.cuff.setAttribute('cy', elbow[1].toFixed(1));
    // A soft fold in the sleeve near the elbow, on the inside of the arm.
    const c1 = along(shoulder, elbow, 0.62);
    const c2 = along(shoulder, elbow, 0.78);
    const s2 = side < 0 ? 1 : -1;
    const len = Math.hypot(elbow[0] - shoulder[0], elbow[1] - shoulder[1]) || 1;
    const nx = (-(elbow[1] - shoulder[1]) / len) * s2 * -L.upper[1] * 0.55;
    const ny = ((elbow[0] - shoulder[0]) / len) * s2 * -L.upper[1] * 0.55;
    P.crease.setAttribute('d', `M${(c1[0] + nx).toFixed(1)} ${(c1[1] + ny).toFixed(1)} Q${(c2[0] + nx * 0.4).toFixed(1)} ${(c2[1] + ny * 0.4).toFixed(1)} ${(c2[0] + nx * 1.1).toFixed(1)} ${(c2[1] + ny * 1.1).toFixed(1)}`);
    const fore = forearm(elbow, wrist, L.fore[0], L.fore[1], side < 0 ? 1 : -1);
    (side < 0 ? parts.foreL : parts.foreR).setAttribute('d', fore);
    // Shading on the underside of the forearm.
    (side < 0 ? parts.shadeL : parts.shadeR).setAttribute('d', limb(along(elbow, wrist, 0.15), along(wrist, elbow, 0.08), L.fore[0] * 0.45, L.fore[1] * 0.4));
    // Tattoos: a spade on his right arm, a heart on his left.
    const m = along(elbow, wrist, 0.46);
    const ang = (Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) * 180) / Math.PI - 90;
    (side < 0 ? parts.tattoo : parts.tattoo2).setAttribute('transform', `translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${ang.toFixed(1)})`);
  }
  // A hand always sits at the outermost edge of the chips beside it, so no chip
  // can stick out through the palm or fingers.
  const keepOutside = (c, side) => {
    let x = c.x;
    for (let id = 0; id < N; id++) {
      const p = pos[id];
      if (!p || p.y < c.y - 3 || p.y > c.y + 26) continue;
      const e = corner(id, side).x;
      x = side < 0 ? Math.min(x, e) : Math.max(x, e);
    }
    return { ...c, x };
  };
  const hold = (lc, rc, squeeze = 0) => {
    placeArm(-1, keepOutside(lc, -1), squeeze);
    placeArm(1, keepOutside(rc, 1), squeeze);
  };
  const top = (stack) => stack[stack.length - 1];

  let lastCycle = -1;
  let raf = 0;
  const t0 = performance.now();

  let played = new Set();
  const once = (key, fn) => {
    if (played.has(key)) return;
    played.add(key);
    fn();
  };

  function newCycle() {
    if (merged.length) {
      // The cut: the top half went left, the bottom half stayed right.
      left = merged.slice(PER_STACK);
      right = merged.slice(0, PER_STACK);
    }
    merged = [];
    for (let i = 0; i < PER_STACK; i++) merged.push(right[i], left[i]);
    mergedPos = new Map(merged.map((id, k) => [id, k]));
    origin = new Map([...left.map((id) => [id, -1]), ...right.map((id) => [id, 1])]);
    played = new Set(); // sounds already played this loop, so each one fires once, in sync
  }

  function frame(now) {
    const total = (now - t0) / 1000;
    const cycle = Math.floor(total / CYCLE);
    let t = total - cycle * CYCLE;
    if (cycle !== lastCycle) {
      newCycle();
      lastCycle = cycle;
    }

    if (t < PH.rest) {
      left.forEach((id, i) => put(id, X.left, yAt(i)));
      right.forEach((id, i) => put(id, X.right, yAt(i)));
      hold(corner(top(left), -1), corner(top(right), 1));
    } else if ((t -= PH.rest) < PH.lift) {
      // Thumbs lift the inner edges; each stack tips on its outer bottom corner.
      const a = ease(t / PH.lift) * TILT;
      left.forEach((id, i) => put(id, X.left - i * 0.5 * (a / TILT), yAt(i) - 1.5 * (a / TILT), -a));
      right.forEach((id, i) => put(id, X.right + i * 0.5 * (a / TILT), yAt(i) - 1.5 * (a / TILT), a));
      hold(corner(top(left), -1), corner(top(right), 1));
    } else if ((t -= PH.lift) < PH.riffle) {
      // Chips let go from the bottom, alternating sides. Each one slides half a chip
      // to the middle, and the chips above it get pushed up by the ones slotting in.
      const dur = 0.2;
      const stag = (PH.riffle - dur) / (N - 1);
      const prog = (id) => clamp01((t - mergedPos.get(id) * stag) / dur);
      const below = (id, other) =>
        other.reduce((s, o) => s + (mergedPos.get(o) < mergedPos.get(id) ? easeOut(prog(o)) : 0), 0);
      const lay = (stack, other, sx, dir) =>
        stack.forEach((id, i) => {
          // Click the moment each chip lands.
          if (prog(id) >= 0.7) once(`land${id}`, () => chipClick({ gain: 0.3, pitch: dir < 0 ? 1.04 : 0.96 }));
          const p = easeOut(prog(id));
          const idx = i + below(id, other);
          const lean = 1 - p;
          const x = lerp(sx + dir * i * 0.5, X.mid + zip(id), p);
          put(id, x, yAt(idx) - 1.5 * lean, lerp(dir * TILT, leanOf(id), p));
        });
      lay(left, right, X.left, -1);
      lay(right, left, X.right, 1);
      // Thumbs ride the top chip of each stack. The right thumb ends on the very top chip
      // as the last chip from the left slots in.
      const last = easeOut(prog(top(left)));
      hold(corner(top(left), -1), mix(corner(top(right), 1), corner(top(left), 1), last));
    } else if ((t -= PH.riffle) < PH.square) {
      // Palms press in and square the stack with a snap, then give it a little tap.
      const u = t / PH.square;
      const press = clamp01(u / 0.62);
      const c = backOut(press); // passes 1 slightly, then settles
      const tap = u > 0.7 ? Math.sin(Math.PI * clamp01((u - 0.7) / 0.3)) * 1.3 : 0;
      if (press >= 0.55) once('clack', () => stackClack({ gain: 0.55 }));
      if (u >= 0.93) once('tap', () => chipClick({ gain: 0.22, pitch: 0.85 }));
      merged.forEach((id, k) => put(id, X.mid + zip(id) * (1 - c), yAt(k) - tap * (k / N), leanOf(id) * (1 - Math.min(1, c))));
      hold(corner(top(merged), -1), corner(top(merged), 1), Math.sin(Math.PI * press) * 2.4);
    } else {
      // The cut: lift the top half off and set it down on the left, slide the bottom half right.
      t -= PH.square;
      const p = ease(clamp01(t / PH.cut));
      const lift = Math.sin(Math.PI * p) * 12;
      // The top half gets set down.
      if (t / PH.cut >= 0.9) once('setdown', () => { chipClick({ gain: 0.34, pitch: 0.9 }); chipClick({ gain: 0.18, pitch: 1.1, when: 0.02 }); });
      merged.forEach((id, k) => {
        if (k >= PER_STACK) put(id, lerp(X.mid, X.left, p), lerp(yAt(k), yAt(k - PER_STACK), p) - lift);
        else put(id, lerp(X.mid, X.right, p), yAt(k));
      });
      // Left hand carries the top half; right thumb drops onto the bottom half's top chip.
      const drop = ease(clamp01(p * 2.2));
      hold(corner(top(merged), -1), mix(corner(top(merged), 1), corner(merged[PER_STACK - 1], 1), drop));
    }
    raf = requestAnimationFrame(frame);
  }

  // Starting pose, drawn right away so there's never an empty frame.
  newCycle();
  lastCycle = 0;
  left.forEach((id, i) => put(id, X.left, yAt(i)));
  right.forEach((id, i) => put(id, X.right, yAt(i)));
  hold(corner(top(left), -1), corner(top(right), 1));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

export default {
  mount(el, { go }) {
    const look = ['oxblood', 'kitchen'].includes(state.settings.skin) ? 'her' : 'him';
    el.classList.add('title-screen');
    el.innerHTML = `
      <button class="icon-btn sound-btn" aria-label="Chip sounds"></button>
      <div class="title-center">
        <div class="st">${dealerSVG(look)}</div>
        <div class="st lockup-wrap">
          <h1 class="lockup" aria-label="Chips on the Go">
            <span class="lk-chips" aria-hidden="true">Ch<span class="i-chip">ı${chipSVG('white', 40)}</span>ps</span>
            <span class="lk-otg" aria-hidden="true">on the Go</span>
          </h1>
          <p class="label soft tagline">Bring the cards <i></i> We brought the chips</p>
        </div>
      </div>
      <div class="title-foot st">
        ${nextButton('start', 'Deal me in')}
        <span class="label soft tap-hint">or tap anywhere</span>
      </div>`;
    // Speaker: tapping it turns chip sounds on (a tap is what lets the browser play sound) or off.
    const soundBtn = el.querySelector('.sound-btn');
    const showSound = () => {
      const live = state.settings.sound !== false && audioReady();
      soundBtn.innerHTML = icon(live ? 'soundOn' : 'soundOff', 2);
      soundBtn.setAttribute('aria-label', live ? 'Turn chip sounds off' : 'Turn chip sounds on');
      soundBtn.classList.toggle('hint', !live);
    };
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const live = state.settings.sound !== false && audioReady();
      if (live) updateSettings({ sound: false });
      else {
        updateSettings({ sound: true });
        unlock();
      }
      setTimeout(showSound, 60);
    });
    showSound();
    setTimeout(showSound, 400);
    el.addEventListener('click', () => go('/games'));
    return startDealer(el.querySelector('.dealer'), look);
  },
};
