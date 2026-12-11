// A deck of cards for "Cards on screen" mode, and how cards are drawn.

const RANKS = '23456789TJQKA';
const SUITS = 'shdc';

// Shuffled with the browser's secure random numbers.
export function newDeck() {
  const deck = [];
  for (const s of SUITS) for (const r of RANKS) deck.push(r + s);
  const rand = new Uint32Array(deck.length);
  crypto.getRandomValues(rand);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Suit shapes drawn in SVG so they look the same on every phone (no emoji).
const SUIT_PATH = {
  s: 'M12 2C9 6 3 9.5 3 14a4.5 4.5 0 0 0 7.6 3.2L9.5 22h5l-1.1-4.8A4.5 4.5 0 0 0 21 14c0-4.5-6-8-9-12z',
  h: 'M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.6 12 21 12 21z',
  d: 'M12 2l7.5 10L12 22 4.5 12z',
  c: 'M12 3a4 4 0 0 0-3.6 5.8A4 4 0 1 0 10.5 16L9.5 22h5l-1-6a4 4 0 1 0 2.1-7.2A4 4 0 0 0 12 3z',
};
const RED = { h: true, d: true };
const suitSVG = (s) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT_PATH[s]}" fill="currentColor"/></svg>`;
const SUIT_NAME = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };
const RANK_NAME = { T: '10', J: 'J', Q: 'Q', K: 'K', A: 'A' };

export function cardHTML(card, size = 'md') {
  if (!card) return `<div class="card back ${size}" aria-label="Face-down card"></div>`;
  const r = RANK_NAME[card[0]] || card[0];
  const s = card[1];
  return `<div class="card ${size} ${RED[s] ? 'red' : ''}" aria-label="${r} of ${SUIT_NAME[s]}">
    <span class="rank">${r}</span>${suitSVG(s)}</div>`;
}
