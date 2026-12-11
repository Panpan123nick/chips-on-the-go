import { applySkin } from './skins.js';
import { state } from './state.js';
import { buzz } from './ui.js';
import { unlock as unlockSound } from './sound.js';
import title from './screens/title.js';
import games from './screens/games.js';
import settings from './screens/settings.js';
import players from './screens/players.js';
import names from './screens/names.js';
import chips from './screens/chips.js';
import blinds from './screens/blinds.js';
import table from './screens/table.js';

// Hash routes (#/poker/players etc.) so it works on GitHub Pages with no server setup.
const ROUTES = {
  '/': title,
  '/games': games,
  '/settings': settings,
  '/poker/players': players,
  '/poker/names': names,
  '/poker/chips': chips,
  '/poker/blinds': blinds,
  '/poker/table': table,
};

// Depth decides the slide direction. Parent is where "Back" goes.
const DEPTH = { '/': 0, '/games': 1, '/settings': 2, '/poker/players': 2, '/poker/names': 3, '/poker/chips': 4, '/poker/blinds': 5, '/poker/table': 6 };
const PARENT = {
  '/games': '/', '/settings': '/games', '/poker/players': '/games', '/poker/names': '/poker/players',
  '/poker/chips': '/poker/names', '/poker/blinds': '/poker/chips', '/poker/table': '/games',
};

const app = document.getElementById('app');
let current = null;
let currentEl = null;
let cleanup = null;
const trail = []; // routes visited, so Back can use the browser's own history when it matches

const routeFromHash = () => {
  const r = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  return ROUTES[r] ? r : '/';
};

export function go(route, { replace = false } = {}) {
  if (replace) {
    trail.pop();
    location.replace(`#${route}`);
  } else {
    location.hash = route;
  }
}

export function back() {
  const parent = PARENT[current] || '/';
  if (trail.length > 1) history.back();
  else go(parent, { replace: true });
}

function show(route) {
  if (route === current) return;
  if (trail[trail.length - 2] === route) trail.pop();
  else trail.push(route);

  const from = current;
  const forward = from == null || (DEPTH[route] ?? 0) >= (DEPTH[from] ?? 0);

  cleanup?.();
  const el = document.createElement('section');
  el.className = 'screen enter';
  cleanup = ROUTES[route].mount(el, { go, back }) || null;
  stagger(el);

  const old = currentEl;
  if (old) old.style.pointerEvents = 'none';
  // Going forward, the new screen comes in on top; going back, it waits underneath.
  if (forward || !old) app.append(el);
  else app.prepend(el);

  current = route;
  currentEl = el;

  if (!old) return;
  // Remove the old screen when its animation ends (with a backup timer in case the browser pauses it).
  setTimeout(() => old.remove(), 1500);
  const done = (anim) => anim.finished.then(() => old.remove(), () => old.remove());
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    old.remove();
    return;
  }

  if (from === '/' && route === '/games') {
    // Leaving the title: the menu opens in a circle from where you tapped.
    const { x, y } = lastPointer;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // Gold ripples spread out from the tap while the menu opens behind them.
    for (let k = 0; k < 3; k++) {
      const ring = document.createElement('div');
      ring.className = 'ripple';
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.style.setProperty('--rd', `${r * 2}px`);
      ring.style.animationDelay = `${k * 140}ms`;
      app.append(ring);
      setTimeout(() => ring.remove(), 1600);
    }
    done(
      el.animate(
        [
          { clipPath: `circle(0px at ${x}px ${y}px)` },
          { clipPath: `circle(${r * 0.55}px at ${x}px ${y}px)`, offset: 0.55 },
          { clipPath: `circle(${r * 0.5}px at ${x}px ${y}px)`, offset: 0.65 },
          { clipPath: `circle(${r}px at ${x}px ${y}px)` },
        ],
        { duration: 900, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
      ),
    );
    old.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.94)', opacity: 0.4 }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
  } else if (route === '/') {
    // Back to the title: the old screen closes into a circle.
    const x = innerWidth / 2;
    const y = innerHeight * 0.75;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    done(old.animate([{ clipPath: `circle(${r}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }], { duration: 600, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }));
  } else if (route === '/poker/table' || from === '/poker/table') {
    // Sitting down at (or leaving) the table: a slow zoom, like leaning in.
    el.animate([{ transform: 'scale(1.08)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    done(old.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.92)', opacity: 0 }], { duration: 450, easing: 'ease-in', fill: 'forwards' }));
  } else {
    // Normal steps: the new screen slides over like the next card being dealt.
    const opts = { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' };
    const edge = '-24px 0 48px rgba(0, 0, 0, 0.45)';
    const under = [{ transform: 'translateX(0) scale(1)', opacity: 1 }, { transform: 'translateX(-18%) scale(0.96)', opacity: 0.35 }];
    const over = [{ transform: 'translateX(100%)', boxShadow: edge }, { transform: 'translateX(0)', boxShadow: edge }];
    if (forward) {
      el.animate(over, { ...opts, fill: 'none' });
      done(old.animate(under, opts));
    } else {
      el.animate([...under].reverse(), { ...opts, fill: 'none' });
      done(old.animate([...over].reverse(), opts));
    }
  }
}

// Things on a new screen rise in one after another.
function stagger(el) {
  const items = el.querySelectorAll('.st, .hdr-row, .hdr > .title, .topbar, .scroll > *, .stage, .footer');
  [...items].forEach((item, i) => {
    item.classList.add('st');
    item.style.setProperty('--i', Math.min(i, 12));
  });
}

// Where the last tap landed, so the title can open from there.
let lastPointer = { x: innerWidth / 2, y: innerHeight * 0.8 };
document.addEventListener('pointerdown', (e) => (lastPointer = { x: e.clientX, y: e.clientY }), true);

// "Back" buttons in every header.
app.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="back"]')) {
    buzz();
    back();
  }
});

// Browsers only allow sound after a tap, so get it ready on the first one.
document.addEventListener(
  'pointerdown',
  (e) => {
    // The speaker button handles its own taps.
    if (!e.target.closest('.sound-btn') && state.settings.sound !== false) unlockSound();
  },
  { capture: true },
);

// Keyboard on a computer: Esc goes back.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && current !== '/' && !e.target.matches('input')) back();
});

window.addEventListener('hashchange', () => show(routeFromHash()));

applySkin(state.settings.skin);
show(routeFromHash());

// Cache the app on the phone so it opens with no internet.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
