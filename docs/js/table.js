import { MAX_PLAYERS } from './state.js';

// The dimmed poker table behind the player count. Seats glide around the oval
// when the count changes, using a small spring simulation.

const SPRING = { stiffness: 120, damping: 18, mass: 0.9 };

// Seat 0 sits at the bottom (90°). Others go clockwise, evenly spaced.
// A hidden seat waits where it would appear if one more player joined,
// so adding a player makes it grow in place while the rest slide over.
function seatAngle(index, count) {
  const n = index < count ? count : index + 1;
  return 90 + (index * 360) / n;
}

// A seated player seen from above, facing "up" toward the table once rotated:
// chair behind, shoulders, arms resting forward, head with hair. Each seat gets its own look.
const SHIRTS = ['#8f3b3b', '#3c5a8a', '#4d7a52', '#7a5c8f', '#a2753c', '#3f6f73', '#8a4a6a', '#5b6b3a', '#6b4b36', '#2f4f6f', '#9a5a2e', '#4a4a5a'];
const HAIR = ['#2a1c14', '#5a3a22', '#c9a25a', '#1b1b1b', '#7a4a2a', '#3b2a20', '#a0522d', '#d8c3a0'];
const SKINS = ['#e8b994', '#c98e65', '#8d5a3b', '#f1c9a5', '#a8714c', '#6b4430'];

export function person(i) {
  const shirt = SHIRTS[i % SHIRTS.length];
  const hair = HAIR[(i * 5 + 2) % HAIR.length];
  const skin = SKINS[(i * 7 + 1) % SKINS.length];
  return `<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
    <rect x="7" y="27" width="34" height="19" rx="9" fill="#2a1d16"/>
    <rect x="10" y="29" width="28" height="14" rx="7" fill="#3a2a20"/>
    <rect x="7.5" y="9" width="8" height="18" rx="4" fill="${shirt}"/>
    <rect x="32.5" y="9" width="8" height="18" rx="4" fill="${shirt}"/>
    <rect x="7.5" y="9" width="8" height="18" rx="4" fill="#000" fill-opacity="0.15"/>
    <rect x="32.5" y="9" width="8" height="18" rx="4" fill="#000" fill-opacity="0.15"/>
    <circle cx="11.5" cy="9" r="3.6" fill="${skin}"/>
    <circle cx="36.5" cy="9" r="3.6" fill="${skin}"/>
    <rect x="8" y="18" width="32" height="15" rx="7.5" fill="${shirt}"/>
    <ellipse cx="24" cy="18.5" rx="6.2" ry="3.4" fill="${skin}"/>
    <circle cx="24" cy="24" r="7.6" fill="${hair}"/>
    <ellipse cx="24" cy="18.8" rx="4.6" ry="2" fill="${skin}"/>
  </svg>`;
}

// Where a ray from the center at this angle meets a stadium shape (straight middle,
// round ends) with the given straight half-length and end radius. Found by halving.
export function pointOnStadium({ flat, radius, wide }, deg) {
  const rad = (deg * Math.PI) / 180;
  let dx = Math.cos(rad);
  let dy = Math.sin(rad);
  if (!wide) [dx, dy] = [dy, dx]; // work as if the table lies flat, then swap back
  let lo = 0;
  let hi = flat + radius + 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2;
    const along = Math.max(Math.abs(t * dx) - flat, 0);
    if (Math.hypot(along, t * dy) < radius) lo = t;
    else hi = t;
  }
  return wide ? [lo * dx, lo * dy] : [lo * dy, lo * dx];
}

// Seat i of n sits at this angle: seat 0 at the bottom, then clockwise.
export const fixedSeatAngle = (i, n) => 90 + (i * 360) / n;

export function createTable(container, initialCount) {
  container.innerHTML = `<div class="rail"><div class="bed"><div class="bet-line"></div></div></div>`;
  const rail = container.querySelector('.rail');
  const bed = container.querySelector('.bed');
  const line = container.querySelector('.bet-line');

  let count = initialCount;
  const seats = Array.from({ length: MAX_PLAYERS }, (_, i) => {
    const el = document.createElement('div');
    el.className = 'seat';
    el.innerHTML = person(i);
    container.append(el);
    const a = seatAngle(i, count);
    const on = i < count ? 1 : 0;
    return { el, angle: a, vel: 0, target: a, shown: on, shownTarget: on };
  });

  let geo = null;
  function layout() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    // Tall screen (phone): table stands upright. Wide screen (computer, tablet sideways): it lies flat.
    const wide = w > h * 1.1;
    const seat = Math.max(36, Math.min(84, Math.min(w, h) * 0.13));
    let tableW;
    let tableH;
    if (wide) {
      tableH = Math.min(h - seat * 2.6, w * 0.4);
      tableW = Math.min(w - seat * 2.8, tableH * 2.1);
    } else {
      tableW = Math.min(w - seat * 2.6, h * 0.42);
      tableH = Math.min(h - seat * 2.4, tableW * 2.1);
    }
    const short = Math.min(tableW, tableH);
    const railW = Math.max(10, short * 0.07);
    Object.assign(rail.style, {
      left: `${(w - tableW) / 2}px`, top: `${(h - tableH) / 2}px`,
      width: `${tableW}px`, height: `${tableH}px`, borderRadius: `${short / 2}px`,
    });
    Object.assign(bed.style, { inset: `${railW}px`, borderRadius: `${(short - railW * 2) / 2}px` });
    Object.assign(line.style, { inset: `${railW * 0.9}px`, borderRadius: `${short}px` });
    // Seats sit on a path that follows the table's rounded shape, a little outside the rail.
    geo = {
      cx: w / 2, cy: h / 2, seat, wide,
      flat: Math.abs(tableW - tableH) / 2,
      radius: short / 2 + seat * 0.62,
    };
    for (const s of seats) {
      s.el.style.width = s.el.style.height = `${seat}px`;
      place(s);
    }
  }

  const pointOnPath = (deg) => pointOnStadium(geo, deg);

  // Seats move by angle, so they travel around the table instead of cutting across it.
  function place(s) {
    if (!geo) return;
    const { cx, cy, seat } = geo;
    const [px, py] = pointOnPath(s.angle);
    const x = cx + px - seat / 2;
    const y = cy + py - seat / 2;
    s.el.style.transform = `translate(${x}px, ${y}px) rotate(${s.angle + 270}deg) scale(${0.5 + 0.5 * s.shown})`;
    s.el.style.opacity = s.shown;
  }

  let raf = 0;
  let last = 0;
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    let moving = false;
    for (const s of seats) {
      const force = -SPRING.stiffness * (s.angle - s.target) - SPRING.damping * s.vel;
      s.vel += (force / SPRING.mass) * dt;
      s.angle += s.vel * dt;
      if (Math.abs(s.angle - s.target) < 0.05 && Math.abs(s.vel) < 0.05) {
        s.angle = s.target;
        s.vel = 0;
      } else moving = true;

      const step = dt / (s.shownTarget ? 0.32 : 0.22);
      if (s.shown !== s.shownTarget) {
        s.shown = s.shownTarget > s.shown ? Math.min(1, s.shown + step) : Math.max(0, s.shown - step);
        moving = true;
      }
      place(s);
    }
    raf = moving ? requestAnimationFrame(tick) : 0;
  }

  const ro = new ResizeObserver(layout);
  ro.observe(container);
  layout();

  return {
    setCount(n) {
      count = n;
      seats.forEach((s, i) => {
        s.target = seatAngle(i, count);
        s.shownTarget = i < count ? 1 : 0;
      });
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
