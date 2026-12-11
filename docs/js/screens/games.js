import { chipSVG, fmt } from '../chips.js';
import { state } from '../state.js';
import { bindActions, icon, nextButton } from '../ui.js';

function timeAgo(ms) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.round(hrs / 24)} days ago`;
}

export default {
  mount(el, { go }) {
    const g = state.game;
    el.innerHTML = `
      <div class="topbar">
        <button class="back" data-act="home" aria-label="Title screen">${icon('back', 2.6)}Title</button>
        <span class="wordmark">Chips <em>on the Go</em></span>
        <button class="icon-btn" data-act="settings" aria-label="Settings">${icon('settings', 2)}</button>
      </div>
      <div class="scroll stack" style="padding-top:26px; padding-bottom:48px; gap:22px">
        <div>
          <div class="label section">Pick a game</div>
          <h1 class="title" style="margin-top:10px">What are we playing tonight?</h1>
        </div>

        ${
          g
            ? `<div class="panel resume">
                <span class="label gold">Game in progress</span>
                <p class="body">Hold'em · ${g.players.length} players · blinds ${fmt(g.smallBlind)}/${fmt(g.bigBlind)}</p>
                <p class="small soft">Started ${timeAgo(g.startedAt)}</p>
                <div style="margin-top:8px">${nextButton('resume', 'Resume')}</div>
              </div>`
            : ''
        }

        <button class="game-card" data-act="poker" aria-label="Texas Hold'em">
          <div class="game-art">
            <div style="left:0;top:0">${chipSVG('black', 56, '100')}</div>
            <div style="left:28px;top:22px">${chipSVG('green', 56, '25')}</div>
            <div style="left:6px;top:46px">${chipSVG('red', 56, '5')}</div>
          </div>
          <div style="min-width:0">
            <span class="label gold">Poker</span>
            <div class="title" style="margin-top:2px; font-size:28px">Texas Hold'em</div>
            <div class="tags"><span class="tag">2–12 players</span><span class="tag">Offline</span></div>
          </div>
          <span class="go">${icon('next', 2.6)}</span>
        </button>

        <div>
          <div class="label section" style="margin-bottom:12px">Coming later</div>
          <div class="soon">
            ${['Blackjack', 'Five Card Draw', 'Omaha']
              .map((n) => `<div>${icon('lock', 2)}<span class="body">${n}</span></div>`)
              .join('')}
          </div>
        </div>
      </div>`;

    bindActions(el, {
      home: () => go('/'),
      settings: () => go('/settings'),
      resume: () => go('/poker/table'),
      poker: () => go('/poker/players'),
    });
  },
};
