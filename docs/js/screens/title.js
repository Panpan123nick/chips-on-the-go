import { chipById } from '../chips.js';
import { state } from '../state.js';
import { nextButton } from '../ui.js';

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
    shoulderL: [110, 140], shoulderR: [210, 140], elbowL: [97, 194], elbowR: [223, 194],
    upper: [13.5, 11.5], fore: [9.5, 6.8], palm: [9, 11],
  },
  her: {
    skin: '#e3ae87', shade: '#c08a63', hair: '#2a1610', shirt: '#f2ece2', shirtShade: '#dcd2c2',
    vest: '#1d1a1c', tie: '#9e1f26', lips: '#a51f2a', nails: '#a51f2a',
    shoulderL: [118, 142], shoulderR: [202, 142], elbowL: [104, 194], elbowR: [216, 194],
    upper: [11, 9.5], fore: [7.4, 5.4], palm: [7.8, 9.6],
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

function headHim(L) {
  return `
  <path d="M146 98 C146 110 143 117 136 123 L184 123 C177 117 174 110 174 98 Z" fill="${L.shade}"/>
  <ellipse cx="136" cy="80" rx="5" ry="7.5" fill="${L.shade}"/>
  <ellipse cx="184" cy="80" rx="5" ry="7.5" fill="${L.shade}"/>
  <path d="M137 70 C137 95 141 107 150 112 Q160 116 170 112 C179 107 183 95 183 70 C183 54 173 45 160 45 C147 45 137 54 137 70 Z" fill="${L.skin}"/>
  <path d="M138 84 C139 99 143 108 150 112 Q160 117 170 112 C177 108 181 99 182 84 C177 95 170 99 160 99 C150 99 143 95 138 84 Z" fill="${L.hair}" fill-opacity="0.88"/>
  <path d="M150 94 Q160 89.5 170 94 Q160 97 150 94 Z" fill="${L.hair}"/>
  <path d="M155 101 L165 101" stroke="#5a3424" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M160 79 L157.5 89 Q160 90.5 162.5 89" stroke="${L.shade}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M137 80 Q160 70 183 80 L183 74 Q160 63 137 74 Z" fill="#000" fill-opacity="0.18"/>
  <ellipse cx="151" cy="82" rx="2.3" ry="1.9" fill="#120c09"/>
  <ellipse cx="169" cy="82" rx="2.3" ry="1.9" fill="#120c09"/>
  <path d="M144.5 76.5 L156 79" stroke="${L.hair}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M175.5 76.5 L164 79" stroke="${L.hair}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M137 68 C135 51 147 41 161 41 C175 41 186 50 183 68 C177 57 170 52 160 52 C150 52 142 57 137 68 Z" fill="${L.hair}"/>
  <path d="M137 66 C150 58 170 58 183 66 L183 71 C170 63 150 63 137 71 Z" fill="#1d5e3c"/>
  <path d="M125 68 C140 58.5 180 58.5 195 68 C189 79 131 79 125 68 Z" fill="#3fa36b" fill-opacity="0.8" stroke="#1d5e3c" stroke-width="1.2"/>`;
}

function headHer(L) {
  return `
  <circle cx="160" cy="40" r="11" fill="${L.hair}"/>
  <path d="M149 100 C149 111 147 117 142 123 L178 123 C173 117 171 111 171 100 Z" fill="${L.shade}"/>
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
  <path d="M160 85 L158.5 92 Q160 93 161.5 92" stroke="${L.shade}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path d="M153 100 Q156.5 97.5 160 98.6 Q163.5 97.5 167 100 Q160 105 153 100 Z" fill="${L.lips}"/>
  <path d="M136 80 C131 52 147 41 161 41 C177 41 190 52 184 82 C182 66 177 57 167 55 C158 64 146 66 138 74 Z" fill="${L.hair}"/>
  <path d="M167 55 C176 58 182 66 183 76" stroke="#000" stroke-opacity="0.25" stroke-width="1.2" fill="none"/>`;
}

function dealerSVG(look) {
  const L = LOOKS[look];
  const her = look === 'her';
  const torso = her
    ? 'M100 216 C98 174 104 146 124 134 C136 127 148 123 160 123 C172 123 184 127 196 134 C216 146 222 174 220 216 Z'
    : 'M90 216 C88 172 95 142 117 131 C130 125 144 122 160 122 C176 122 190 125 203 131 C225 142 232 172 230 216 Z';
  const vestL = her ? 'M114 216 C112 178 118 150 136 130 L160 178 L160 216 Z' : 'M110 216 C108 176 114 148 133 128 L160 178 L160 216 Z';
  const vestR = her ? 'M206 216 C208 178 202 150 184 130 L160 178 L160 216 Z' : 'M210 216 C212 176 206 148 187 128 L160 178 L160 216 Z';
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
    <mask id="railmask"><rect width="320" height="272" fill="url(#railfade)"/></mask>
    <linearGradient id="shirtShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.12"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.12"/>
    </linearGradient>
  </defs>

  <path d="M118 30 L202 30 L318 264 L2 264 Z" fill="url(#cone)"/>
  <ellipse cx="160" cy="238" rx="150" ry="26" fill="url(#pool)"/>
  <line x1="160" y1="-40" x2="160" y2="12" stroke="#000" stroke-opacity="0.5" stroke-width="1.5"/>
  <path d="M124 31 C128 22 132 14 140 12 H180 C188 14 192 22 196 31 Z" fill="#1d5e3c"/>
  <path d="M140 12 H180 C183 13 185 15 186 17 H134 C135 15 137 13 140 12 Z" fill="#2f7d47"/>
  <rect x="122" y="30" width="76" height="3" rx="1.5" fill="var(--accent)"/>
  <ellipse cx="160" cy="34" rx="22" ry="3" fill="#fff6d6"/>

  <path d="${torso}" fill="${L.shirt}"/>
  <path d="${torso}" fill="url(#shirtShade)"/>
  <path d="${vestL}" fill="${L.vest}"/>
  <path d="${vestR}" fill="${L.vest}"/>
  <path d="M160 178 L160 216" stroke="#000" stroke-opacity="0.5"/>
  <circle cx="160" cy="189" r="2.1" fill="var(--accent)"/>
  <circle cx="160" cy="202" r="2.1" fill="var(--accent)"/>
  ${her ? headHer(L) : headHim(L)}
  <path d="M146 120 L160 131 L174 120 L168 116 L160 123 L152 116 Z" fill="${L.shirt}" stroke="${L.shirtShade}"/>
  <path d="M145 121 C150 122 155 124 160 126 C155 128 150 130 145 131 Z M175 121 C170 122 165 124 160 126 C165 128 170 130 175 131 Z" fill="${L.tie}"/>
  <rect x="156.5" y="122.5" width="7" height="7" rx="2" fill="#6e161b"/>

  <path d="${limb(L.shoulderL, L.elbowL, L.upper[0], L.upper[1])}" fill="${L.shirt}"/>
  <path d="${limb(L.shoulderR, L.elbowR, L.upper[0], L.upper[1])}" fill="${L.shirt}"/>
  <path d="${limb(L.shoulderL, L.elbowL, L.upper[0], L.upper[1])}" fill="url(#shirtShade)"/>
  <path d="${limb(L.shoulderR, L.elbowR, L.upper[0], L.upper[1])}" fill="url(#shirtShade)"/>
  ${her ? '' : `<path d="${band(L.shoulderL, L.elbowL, 0.34, 0.43, L.upper[0] - 0.2)}" fill="${L.tie}"/><path d="${band(L.shoulderR, L.elbowR, 0.34, 0.43, L.upper[0] - 0.2)}" fill="${L.tie}"/>`}

  <rect x="0" y="206" width="320" height="12" rx="6" fill="url(#railg)" mask="url(#railmask)"/>

  <path class="fore-l" fill="${L.skin}"/>
  <path class="fore-r" fill="${L.skin}"/>
  <path class="tattoo" fill="#1d3a5a" fill-opacity="${her ? 0 : 0.7}" d="M0 -4 C-2 -1 -4 0.5 -4 2.3 A1.9 1.9 0 0 0 -0.6 3.3 L-1.2 5.5 H1.2 L0.6 3.3 A1.9 1.9 0 0 0 4 2.3 C4 0.5 2 -1 0 -4 Z"/>
  <path d="${band(L.shoulderL, L.elbowL, 0.84, 1.03, L.upper[1] + 1.4)}" fill="${L.shirtShade}"/>
  <path d="${band(L.shoulderR, L.elbowR, 0.84, 1.03, L.upper[1] + 1.4)}" fill="${L.shirtShade}"/>
  <g class="chips"></g>
  <g class="palm-l"><ellipse rx="${L.palm[0]}" ry="${L.palm[1]}" fill="${L.skin}"/><path d="M${L.palm[0] - 2} -6 Q${L.palm[0] + 2} 0 ${L.palm[0] - 2} 6" stroke="${L.shade}" fill="none"/></g>
  <g class="palm-r"><ellipse rx="${L.palm[0]}" ry="${L.palm[1]}" fill="${L.skin}"/><path d="M${-L.palm[0] + 2} -6 Q${-L.palm[0] - 2} 0 ${-L.palm[0] + 2} 6" stroke="${L.shade}" fill="none"/></g>
  <g class="thumb-l"><ellipse rx="7.5" ry="3.6" fill="${L.skin}"/>${her ? `<ellipse cx="6" rx="2" ry="1.7" fill="${L.nails}"/>` : ''}</g>
  <g class="thumb-r"><ellipse rx="7.5" ry="3.6" fill="${L.skin}"/>${her ? `<ellipse cx="-6" rx="2" ry="1.7" fill="${L.nails}"/>` : ''}</g>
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
const lerp = (a, b, t) => a + (b - a) * t;

// Phase lengths in seconds.
const PH = { rest: 0.55, lift: 0.3, riffle: 0.85, square: 0.4, cut: 0.65 };
const CYCLE = PH.rest + PH.lift + PH.riffle + PH.square + PH.cut;
const X = { left: 145, right: 175, mid: 160 }; // the two stacks touch at rest
const TILT = 11; // degrees the inner edges get lifted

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

  const q = (s) => svg.querySelector(s);
  const parts = {
    foreL: q('.fore-l'), foreR: q('.fore-r'), palmL: q('.palm-l'), palmR: q('.palm-r'),
    thumbL: q('.thumb-l'), thumbR: q('.thumb-r'), tattoo: q('.tattoo'),
  };

  const yAt = (idx) => BASE - (idx + 1) * CHIP_H;
  const put = (id, x, y, rot = 0) =>
    els[id].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`);

  // Hands: palms hug the outside of each stack, thumbs rest on top of the inner edge.
  function hands(lx, rx, lTop, rTop, lMid, rMid) {
    const pl = [lx - CHIP_W / 2 - L.palm[0] + 3, lMid];
    const pr = [rx + CHIP_W / 2 + L.palm[0] - 3, rMid];
    parts.palmL.setAttribute('transform', `translate(${pl[0].toFixed(1)} ${pl[1].toFixed(1)})`);
    parts.palmR.setAttribute('transform', `translate(${pr[0].toFixed(1)} ${pr[1].toFixed(1)})`);
    parts.thumbL.setAttribute('transform', `translate(${(lx - 2).toFixed(1)} ${(lTop - 1.5).toFixed(1)}) rotate(-8)`);
    parts.thumbR.setAttribute('transform', `translate(${(rx + 2).toFixed(1)} ${(rTop - 1.5).toFixed(1)}) rotate(8)`);
    const wl = [pl[0] - 3, pl[1] + 6];
    const wr = [pr[0] + 3, pr[1] + 6];
    parts.foreL.setAttribute('d', limb(L.elbowL, wl, L.fore[0], L.fore[1]));
    parts.foreR.setAttribute('d', limb(L.elbowR, wr, L.fore[0], L.fore[1]));
    // A little spade tattoo on his left forearm.
    const mx = lerp(L.elbowL[0], wl[0], 0.45);
    const my = lerp(L.elbowL[1], wl[1], 0.45);
    const ang = (Math.atan2(wl[1] - L.elbowL[1], wl[0] - L.elbowL[0]) * 180) / Math.PI;
    parts.tattoo.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${(ang - 90).toFixed(1)})`);
  }

  const restHands = (lx, rx, lCount, rCount) =>
    hands(lx, rx, yAt(lCount - 1), yAt(rCount - 1), BASE - (lCount * CHIP_H) / 2, BASE - (rCount * CHIP_H) / 2);

  let lastCycle = -1;
  let raf = 0;
  const t0 = performance.now();

  function newCycle() {
    if (merged.length) {
      // The cut: the top half went left, the bottom half stayed right.
      left = merged.slice(PER_STACK);
      right = merged.slice(0, PER_STACK);
    }
    merged = [];
    for (let i = 0; i < PER_STACK; i++) merged.push(right[i], left[i]);
    mergedPos = new Map(merged.map((id, k) => [id, k]));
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
      restHands(X.left, X.right, PER_STACK, PER_STACK);
    } else if ((t -= PH.rest) < PH.lift) {
      // Thumbs lift the inner edges; each stack tips on its outer bottom corner.
      const a = ease(t / PH.lift) * TILT;
      left.forEach((id, i) => put(id, X.left - i * 0.5 * (a / TILT), yAt(i) - 1.5 * (a / TILT), -a));
      right.forEach((id, i) => put(id, X.right + i * 0.5 * (a / TILT), yAt(i) - 1.5 * (a / TILT), a));
      restHands(X.left, X.right, PER_STACK, PER_STACK);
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
          const p = easeOut(prog(id));
          const idx = i + below(id, other);
          const lean = 1 - p;
          const x = lerp(sx + dir * i * 0.5, X.mid + Math.sin(mergedPos.get(id) * 2.3) * 1.4, p);
          put(id, x, yAt(idx) - 1.5 * lean, lerp(dir * TILT, 0, p));
        });
      lay(left, right, X.left, -1);
      lay(right, left, X.right, 1);
      const push = ease(t / PH.riffle);
      const lx = lerp(X.left, X.mid - 6, push);
      const rx = lerp(X.right, X.mid + 6, push);
      const h = PER_STACK + push * PER_STACK;
      restHands(lx, rx, h, h);
    } else if ((t -= PH.riffle) < PH.square) {
      // Palms press in and square the stack: the little wobble settles out.
      const p = ease(t / PH.square);
      merged.forEach((id, k) => put(id, X.mid + Math.sin(k * 2.3) * 1.4 * (1 - p), yAt(k)));
      restHands(lerp(X.mid - 6, X.mid, p), lerp(X.mid + 6, X.mid, p), N, N);
    } else {
      // The cut: lift the top half off and set it down on the left, slide the bottom half right.
      t -= PH.square;
      const p = ease(clamp01(t / PH.cut));
      const lift = Math.sin(Math.PI * p) * 12;
      merged.forEach((id, k) => {
        if (k >= PER_STACK) put(id, lerp(X.mid, X.left, p), lerp(yAt(k), yAt(k - PER_STACK), p) - lift);
        else put(id, lerp(X.mid, X.right, p), yAt(k));
      });
      const lx = lerp(X.mid, X.left, p);
      const rx = lerp(X.mid, X.right, p);
      const topL = lerp(yAt(N - 1), yAt(PER_STACK - 1), p) - lift;
      hands(lx, rx, topL, yAt(lerp(N - 1, PER_STACK - 1, p)), lerp(BASE - (N * CHIP_H) * 0.75, BASE - (PER_STACK * CHIP_H) / 2, p) - lift, lerp(BASE - (N * CHIP_H) / 2, BASE - (PER_STACK * CHIP_H) / 2, p));
    }
    raf = requestAnimationFrame(frame);
  }

  // Starting pose, drawn right away so there's never an empty frame.
  newCycle();
  lastCycle = 0;
  left.forEach((id, i) => put(id, X.left, yAt(i)));
  right.forEach((id, i) => put(id, X.right, yAt(i)));
  restHands(X.left, X.right, PER_STACK, PER_STACK);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

export default {
  mount(el, { go }) {
    const look = ['oxblood', 'kitchen'].includes(state.settings.skin) ? 'her' : 'him';
    el.classList.add('title-screen');
    el.innerHTML = `
      <div class="title-center">
        <div class="st">${dealerSVG(look)}</div>
        <div class="st lockup-wrap">
          <h1 class="lockup" aria-label="Chips on the Go">
            <span class="lk-chips">Chips</span>
            <span class="lk-otg">on the Go</span>
          </h1>
          <p class="label soft tagline">Bring the cards <i></i> We brought the chips</p>
        </div>
      </div>
      <div class="title-foot st">
        ${nextButton('start', 'Deal me in')}
        <span class="label soft tap-hint">or tap anywhere</span>
      </div>`;
    el.addEventListener('click', () => go('/games'));
    return startDealer(el.querySelector('.dealer'), look);
  },
};
