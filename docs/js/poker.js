// The poker rules: blinds, turns, calls and raises, rounds, pots and payouts.
// Everything works on state.game and is saved after every change.
import { fmt } from './chips.js';
import { newDeck } from './cards.js';
import { saveGame, state } from './state.js';

export const STREETS = ['Pre-flop', 'Flop', 'Turn', 'River'];
const BOARD_SHOWN = [0, 3, 4, 5];

const g = () => state.game;
const name = (i) => g().players[i].name;
const sum = (a) => a.reduce((x, y) => x + y, 0);

// Next seat after `from`, going clockwise, that passes `pred`.
export function nextSeat(from, pred) {
  const n = g().players.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (pred(i)) return i;
  }
  return -1;
}

export const canAct = (i) => {
  const h = g().hand;
  return !h.folded[i] && !h.allIn[i];
};
export const alive = () => g().players.map((_, i) => i).filter((i) => !g().hand.folded[i]);

export const boardShown = () => {
  const h = g().hand;
  return h.phase === 'betting' ? BOARD_SHOWN[h.street] : 5;
};

function move(i, amount) {
  const game = g();
  const h = game.hand;
  const a = Math.max(0, Math.min(amount, game.players[i].stack));
  game.players[i].stack -= a;
  h.bets[i] += a;
  h.contrib[i] += a;
  if (game.players[i].stack === 0) h.allIn[i] = true;
  return a;
}

// ---------- Undo ----------
function snapshot() {
  const game = g();
  game.history = game.history || [];
  game.history.push(JSON.stringify({ stacks: game.players.map((p) => p.stack), hand: game.hand }));
  if (game.history.length > 60) game.history.shift();
}
export const canUndo = () => (g().history || []).length > 0;
export function undo() {
  const game = g();
  const snap = game.history?.pop();
  if (!snap) return;
  const { stacks, hand } = JSON.parse(snap);
  stacks.forEach((s, i) => (game.players[i].stack = s));
  game.hand = hand;
  saveGame();
}

// ---------- A new hand ----------
export function startHand() {
  const game = g();
  const n = game.players.length;
  game.players.forEach((p) => (p.out = p.stack <= 0));
  const seated = game.players.filter((p) => !p.out).length;
  game.history = [];
  if (seated < 2) {
    game.over = true;
    game.hand = null;
    saveGame();
    return;
  }
  game.over = false;
  const inHand = (i) => !game.players[i].out;
  if (!inHand(game.button)) game.button = nextSeat(game.button, inHand);

  // Heads-up, the button posts the small blind. Otherwise the two seats after it post.
  const sb = seated === 2 ? game.button : nextSeat(game.button, inHand);
  const bb = nextSeat(sb, inHand);

  game.hand = {
    street: 0,
    pot: 0,
    bets: Array(n).fill(0),
    contrib: Array(n).fill(0),
    folded: game.players.map((p) => p.out),
    allIn: Array(n).fill(false),
    acted: Array(n).fill(false),
    currentBet: game.bigBlind,
    lastRaise: game.bigBlind,
    sb,
    bb,
    toAct: -1,
    phase: 'betting', // then 'showdown', then 'done'
    log: [],
    cards: null,
    result: null,
  };
  const h = game.hand;
  move(sb, game.smallBlind);
  move(bb, game.bigBlind);
  h.log.push(`${name(sb)} and ${name(bb)} post the blinds`);

  if (state.settings.cardsOnScreen) {
    const deck = newDeck();
    h.cards = {
      hole: game.players.map((p) => (p.out ? null : [deck.pop(), deck.pop()])),
      board: [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()],
    };
  }

  h.toAct = seated === 2 ? sb : nextSeat(bb, canAct);
  if (h.toAct === -1 || roundDone()) endRound();
  saveGame();
}

export function nextHand() {
  const game = g();
  game.button = nextSeat(game.button, (i) => game.players[i].stack > 0);
  game.handNo = (game.handNo || 1) + 1;
  startHand();
}

// ---------- Betting ----------
export function options() {
  const game = g();
  const h = game.hand;
  const p = h.toAct;
  const stack = game.players[p].stack;
  const toCall = Math.max(0, h.currentBet - h.bets[p]);
  const minTo = h.currentBet + h.lastRaise;
  const maxTo = h.bets[p] + stack;
  return {
    player: p,
    stack,
    toCall,
    callAmount: Math.min(toCall, stack),
    canCheck: toCall === 0,
    canRaise: stack > toCall,
    isBet: h.currentBet === 0,
    minTo: Math.min(minTo, maxTo),
    maxTo,
    potTotal: h.pot + sum(h.bets),
  };
}

// The betting round is over when everyone still able to bet has acted and matched the bet.
function roundDone() {
  const h = g().hand;
  const actors = alive().filter(canAct);
  if (actors.length === 0) return true;
  if (actors.length === 1) {
    const top = Math.max(...alive().map((i) => h.bets[i]));
    const i = actors[0];
    return h.bets[i] >= top; // nobody left to bet against
  }
  return actors.every((i) => h.acted[i] && h.bets[i] === h.currentBet);
}

export function act(kind, to = 0) {
  const game = g();
  const h = game.hand;
  const p = h.toAct;
  if (p < 0 || h.phase !== 'betting') return;
  snapshot();
  const pl = game.players[p];

  if (kind === 'fold') {
    h.folded[p] = true;
    h.log.push(`${name(p)} folds`);
  } else if (kind === 'call') {
    const put = move(p, h.currentBet - h.bets[p]);
    h.log.push(put ? `${name(p)} ${h.allIn[p] ? 'is all-in with' : 'calls'} ${fmt(put)}` : `${name(p)} checks`);
  } else {
    const target = Math.min(to, h.bets[p] + pl.stack);
    const raiseBy = target - h.currentBet;
    move(p, target - h.bets[p]);
    if (raiseBy >= h.lastRaise) h.lastRaise = raiseBy;
    if (target > h.currentBet) {
      const wasBet = h.currentBet === 0;
      h.currentBet = target;
      h.acted = h.acted.map(() => false);
      h.log.push(`${name(p)} ${h.allIn[p] ? 'goes all-in for' : wasBet ? 'bets' : 'raises to'} ${fmt(target)}`);
    } else {
      h.log.push(`${name(p)} is all-in with ${fmt(h.bets[p])}`);
    }
  }
  h.acted[p] = true;

  const left = alive();
  if (left.length === 1) winUncontested(left[0]);
  else if (roundDone()) endRound();
  else h.toAct = nextSeat(p, canAct);
  saveGame();
}

// Quick rounds: everyone still in puts in `amount` for this round; the ticked-off players fold.
export function quickRound(amount, folds) {
  const h = g().hand;
  snapshot();
  folds.forEach((i) => (h.folded[i] = true));
  const left = alive();
  if (left.length === 1) {
    winUncontested(left[0]);
  } else {
    left.filter(canAct).forEach((i) => move(i, amount - h.bets[i]));
    h.currentBet = Math.max(h.currentBet, amount);
    h.log.push(
      `${STREETS[h.street]}: ${amount ? `everyone in for ${fmt(amount)}` : 'everyone checks'}${folds.length ? `, ${folds.map(name).join(', ')} folded` : ''}`,
    );
    endRound();
  }
  saveGame();
}

function collect() {
  const h = g().hand;
  h.pot += sum(h.bets);
  h.bets = h.bets.map(() => 0);
}

function endRound() {
  const game = g();
  const h = game.hand;
  collect();
  const left = alive();
  if (left.length === 1) return winUncontested(left[0]);
  const actors = left.filter(canAct);
  if (h.street === 3 || actors.length <= 1) {
    // River done, or nobody left who can bet: straight to the showdown.
    h.street = 3;
    h.phase = 'showdown';
    h.toAct = -1;
    return;
  }
  h.street += 1;
  h.currentBet = 0;
  h.lastRaise = game.bigBlind;
  h.acted = h.acted.map(() => false);
  h.toAct = nextSeat(game.button, canAct);
}

function winUncontested(w) {
  const game = g();
  const h = game.hand;
  collect();
  game.players[w].stack += h.pot;
  h.result = { awards: [{ i: w, amount: h.pot }], uncontested: true };
  h.log.push(`${name(w)} wins ${fmt(h.pot)}`);
  h.phase = 'done';
  h.toAct = -1;
}

// ---------- Pots and payouts ----------
// One pot by default. With side pots on, players who went all-in for less
// can only win what they could match.
export function pots() {
  const h = g().hand;
  const left = alive();
  const total = sum(h.contrib);
  if (!state.settings.sidePots) return [{ amount: total, eligible: left }];

  const levels = [...new Set(left.map((i) => h.contrib[i]))].sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const lv of levels) {
    const amount = sum(h.contrib.map((c) => Math.max(0, Math.min(c, lv) - Math.min(c, prev))));
    const eligible = left.filter((i) => h.contrib[i] >= lv);
    const last = out[out.length - 1];
    if (last && last.eligible.join() === eligible.join()) last.amount += amount;
    else if (amount > 0) out.push({ amount, eligible });
    prev = lv;
  }
  // Chips from folded players above the top level go to the last pot.
  const rest = sum(h.contrib.map((c) => Math.max(0, c - prev)));
  if (rest && out.length) out[out.length - 1].amount += rest;
  return out;
}

// winners[k] = seats that won pot k (more than one means they split it).
export function award(winners) {
  const game = g();
  const h = game.hand;
  snapshot();
  const won = new Map();
  pots().forEach((pot, k) => {
    const ws = (winners[k] || []).slice();
    if (!ws.length) return;
    // Odd chips go to the first winner left of the button.
    const order = (i) => (i - game.button - 1 + game.players.length) % game.players.length;
    ws.sort((a, b) => order(a) - order(b));
    const share = Math.floor(pot.amount / ws.length);
    let extra = pot.amount - share * ws.length;
    ws.forEach((i) => {
      const amt = share + (extra > 0 ? 1 : 0);
      extra -= 1;
      won.set(i, (won.get(i) || 0) + amt);
    });
  });
  won.forEach((amt, i) => (game.players[i].stack += amt));
  h.result = { awards: [...won].map(([i, amount]) => ({ i, amount })) };
  h.log.push(h.result.awards.map((a) => `${name(a.i)} wins ${fmt(a.amount)}`).join(', '));
  h.phase = 'done';
  saveGame();
}

// After a hand, is there still a game? (At least two players with chips.)
export const playersWithChips = () => g().players.filter((p) => p.stack > 0).length;

// Which chips make up a stack: biggest chips first, using the colors this game uses.
export function breakdown(amount) {
  const slots = (g().slots || []).filter((s) => s.enabled && s.value > 0).sort((a, b) => b.value - a.value);
  const out = [];
  let left = amount;
  for (const s of slots) {
    const n = Math.floor(left / s.value);
    if (n > 0) {
      out.push({ colorId: s.colorId, value: s.value, count: n });
      left -= n * s.value;
    }
  }
  return { chips: out, loose: left };
}
