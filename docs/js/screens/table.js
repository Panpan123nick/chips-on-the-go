// The poker table: everyone seated around the felt, their stacks, the blinds,
// the pot, and the controls for whoever's turn it is.
import { BLIND_LADDER, chipSVG, fmt, stepLadder } from '../chips.js';
import { cardHTML } from '../cards.js';
import * as P from '../poker.js';
import { endGame, saveGame, state } from '../state.js';
import { fixedSeatAngle, person, pointOnStadium } from '../table.js';
import { bindActions, esc, icon, nextButton, stepper } from '../ui.js';

// Keep the screen on during a game (Safari 16.4+ / iOS home-screen apps on 18.4+).
function keepAwake() {
  let lock = null;
  const request = async () => {
    try {
      if (document.visibilityState === 'visible' && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen');
    } catch {}
  };
  const onVis = () => request();
  document.addEventListener('visibilitychange', onVis);
  request();
  return () => {
    document.removeEventListener('visibilitychange', onVis);
    lock?.release().catch(() => {});
  };
}

// ---------- Table layout ----------
// Phone (tall): the table stands up. Laptop or sideways phone (wide): it lies flat.
function geometry(w, h, n) {
  const wide = w > h * 1.05;
  const crowd = n > 8 ? 0.85 : 1;
  const av = Math.round(Math.max(30, Math.min(54, Math.min(w, h) * 0.1)) * crowd);
  const plateW = Math.round(Math.max(66, Math.min(104, av * 1.9)));
  const plateH = 40;
  const off = av * 0.62; // seats sit this far outside the rail
  const sideRoom = off + plateW / 2 + 4;
  const endRoom = off + plateH + av / 2 + 6;
  let tableW;
  let tableH;
  if (wide) {
    tableH = Math.max(120, h - endRoom * 2);
    tableW = Math.min(w - sideRoom * 2, tableH * 2.3);
  } else {
    tableW = Math.max(120, w - sideRoom * 2);
    tableH = Math.min(h - endRoom * 2, tableW * 2.3);
  }
  const short = Math.min(tableW, tableH);
  const rail = Math.max(9, short * 0.06);
  const flat = Math.abs(tableW - tableH) / 2;
  return {
    w, h, wide, av, plateW, tableW, tableH, short, rail, cx: w / 2, cy: h / 2,
    seatPath: { flat, radius: short / 2 + off, wide },
    betPath: { flat, radius: short / 2 - rail - av * 0.55, wide },
  };
}

const ACTIONS_LABEL = (o) => ({
  call: o.canCheck ? 'Check' : o.callAmount >= o.stack ? `All-in ${fmt(o.callAmount)}` : `Call ${fmt(o.callAmount)}`,
  raise: o.isBet ? 'Bet' : 'Raise',
});

export default {
  mount(el, { go }) {
    const game = state.game;
    if (!game) {
      el.style.cssText = 'align-items:center; justify-content:center; gap:20px; padding:var(--pad)';
      el.innerHTML = `<h1 class="title">No game running</h1><div style="width:min(320px,80vw)">${nextButton('setup', 'Set one up')}</div>`;
      bindActions(el, { setup: () => go('/poker/players', { replace: true }) });
      return;
    }
    // Games saved before the table existed get a first hand here.
    game.button ??= 0;
    game.handNo ??= 1;
    if (!game.hand && !game.over) P.startHand();

    el.classList.add('game');
    el.innerHTML = `
      <div class="topbar game-top">
        <button class="back" data-act="menu">${icon('menu', 2.4)}Menu</button>
        <div class="hand-info"><span class="label soft hand-no"></span><span class="street"></span><span class="round-pips" aria-hidden="true"></span></div>
        <button class="icon-btn" data-act="undo" aria-label="Undo last move">${icon('undo', 2.2)}</button>
      </div>
      <div class="stage game-stage">
        <div class="tbl-rail"><div class="tbl-bed"><div class="tbl-line"></div></div></div>
        <div class="tbl-center"></div>
        <div class="bets"></div>
        <div class="seats"></div>
        <div class="seat-pop" hidden></div>
      </div>
      <div class="dock"></div>
      <div class="sheet-wrap" hidden><div class="sheet" role="dialog" aria-modal="true"></div></div>
      <div class="peek" hidden></div>`;

    const stage = el.querySelector('.game-stage');
    const dock = el.querySelector('.dock');
    const sheetWrap = el.querySelector('.sheet-wrap');
    const sheet = el.querySelector('.sheet');
    const pop = el.querySelector('.seat-pop');
    const peek = el.querySelector('.peek');
    let geo = null;
    let lastTurn = null;
    let quickFolds = new Set();
    let quickAmount = null;

    // ---------- Drawing the table ----------
    function layout() {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      geo = geometry(w, h, game.players.length);
      const r = el.querySelector('.tbl-rail');
      Object.assign(r.style, {
        left: `${(w - geo.tableW) / 2}px`, top: `${(h - geo.tableH) / 2}px`,
        width: `${geo.tableW}px`, height: `${geo.tableH}px`, borderRadius: `${geo.short / 2}px`,
      });
      const bed = el.querySelector('.tbl-bed');
      Object.assign(bed.style, { inset: `${geo.rail}px`, borderRadius: `${geo.short / 2 - geo.rail}px` });
      el.querySelector('.tbl-line').style.borderRadius = `${geo.short}px`;
      el.style.setProperty('--av', `${geo.av}px`);
      el.style.setProperty('--plate', `${geo.plateW}px`);
      const center = el.querySelector('.tbl-center');
      Object.assign(center.style, {
        width: `${(geo.wide ? geo.tableW - geo.short * 0.5 : geo.tableW) - geo.rail * 4}px`,
        maxHeight: `${geo.tableH - geo.rail * 4}px`,
      });
      drawTable();
    }

    function drawTable() {
      if (!geo) return;
      const h = game.hand;
      const n = game.players.length;
      const seats = game.players.map((p, i) => {
        const deg = fixedSeatAngle(i, n);
        const [x, y] = pointOnStadium(geo.seatPath, deg);
        const turn = h && h.phase === 'betting' && h.toAct === i && state.settings.betting !== 'quick';
        const folded = h?.folded[i] && !p.out;
        const badge = h ? (i === h.sb ? '<span class="blind sb">SB</span>' : i === h.bb ? '<span class="blind bb">BB</span>' : '') : '';
        const status = p.out ? 'Out' : h?.allIn[i] ? 'All-in' : folded ? 'Folded' : '';
        const won = h?.result?.awards.find((a) => a.i === i);
        return `<div class="pseat ${turn ? 'turn' : ''} ${folded ? 'folded' : ''} ${p.out ? 'out' : ''} ${won ? 'won' : ''}"
            data-seat="${i}" style="left:${geo.cx + x}px; top:${geo.cy + y}px" tabindex="0" aria-label="${esc(p.name)}, ${fmt(p.stack)} chips">
          <div class="plate">
            ${badge}
            <span class="pname">${esc(p.name)}</span>
            <span class="pstack">${status ? `<em>${status}</em>` : fmt(p.stack)}</span>
          </div>
          <div class="avatar" style="transform:rotate(${deg + 270}deg)">${person(i)}</div>
          ${won ? `<span class="won-tag">+${fmt(won.amount)}</span>` : ''}
        </div>`;
      });
      el.querySelector('.seats').innerHTML = seats.join('');

      // Each player's bet this round sits on the felt in front of them.
      const bets = h
        ? h.bets
            .map((b, i) => {
              if (!b) return '';
              const [x, y] = pointOnStadium(geo.betPath, fixedSeatAngle(i, n));
              const top = P.breakdown(b).chips[0]?.colorId || 'red';
              return `<div class="bet" style="left:${geo.cx + x}px; top:${geo.cy + y}px">${chipSVG(top, 20)}<span>${fmt(b)}</span></div>`;
            })
            .join('')
        : '';
      el.querySelector('.bets').innerHTML = bets;

      // Middle of the table: the pot, the cards on the board, the last thing that happened.
      const center = el.querySelector('.tbl-center');
      if (!h) {
        center.innerHTML = '';
      } else {
        const potNow = h.pot + h.bets.reduce((a, b) => a + b, 0);
        const shown = P.boardShown();
        const board = h.cards
          ? `<div class="board">${h.cards.board.map((c, k) => (k < shown ? cardHTML(c, 'sm') : '<div class="card slot sm"></div>')).join('')}</div>`
          : '';
        const last = h.log[h.log.length - 1] || '';
        center.innerHTML = `
          <span class="label soft">${h.phase === 'done' ? 'Hand over' : 'Pot'}</span>
          <span class="pot num">${fmt(h.phase === 'done' ? h.result.awards.reduce((a, x) => a + x.amount, 0) : potNow)}</span>
          ${board}
          <span class="last small">${esc(last)}</span>`;
      }

      el.querySelector('.hand-no').textContent = `Hand ${game.handNo} · Blinds ${fmt(game.smallBlind)}/${fmt(game.bigBlind)}`;
      // The round: its name with its number (Pre-flop 1, Flop 2, Turn 3, River 4).
      const roundName = h ? (h.phase === 'betting' ? P.STREETS[h.street] : h.phase === 'showdown' ? 'Showdown' : 'Hand over') : 'Game over';
      const roundTag = h ? (h.phase === 'betting' ? `${h.street + 1}<small>/4</small>` : h.phase === 'showdown' ? icon('trophy', 2) : icon('check', 2.6)) : '';
      el.querySelector('.street').innerHTML = `${roundTag ? `<span class="round-no">${roundTag}</span>` : ''}<span>${roundName}</span>`;
      el.querySelector('.round-pips').innerHTML = h
        ? P.STREETS.map((n, k) => `<i class="${h.phase !== 'betting' || k < h.street ? 'done' : k === h.street ? 'now' : ''}" title="${n}"></i>`).join('')
        : '';
      el.querySelector('[data-act="undo"]').disabled = !P.canUndo();
    }

    // ---------- The dock: whoever's turn it is ----------
    function drawDock() {
      const h = game.hand;
      dock.classList.remove('flash');
      if (!h) {
        const champ = game.players.find((p) => p.stack > 0);
        dock.innerHTML = `
          <div class="dock-head"><div><span class="label gold">Game over</span><div class="title">${esc(champ?.name || '')} takes it all</div></div></div>
          <div class="dock-actions one">${nextButton('newgame', 'New game')}</div>`;
        return;
      }
      if (h.phase === 'done') {
        const big = h.result.awards.map((a) => `${esc(game.players[a.i].name)} wins ${fmt(a.amount)}`).join(' · ');
        const over = P.playersWithChips() < 2;
        dock.innerHTML = `
          <div class="dock-head"><div><span class="label gold">${h.result.uncontested ? 'Everyone else folded' : 'Pot paid'}</span><div class="title">${big}</div></div></div>
          <div class="dock-actions one">${nextButton('next-hand', over ? 'Finish game' : 'Next hand')}</div>`;
        return;
      }
      if (h.phase === 'showdown') {
        dock.innerHTML = `
          <div class="dock-head"><div><span class="label gold">Showdown</span><div class="title">Show your cards</div></div>
          <div class="dock-meta">Pot <b>${fmt(h.pot)}</b></div></div>
          <div class="dock-actions one">${nextButton('pick-winner', 'Pick the winner')}</div>`;
        return;
      }
      if (state.settings.betting === 'quick') return drawQuick();

      const o = P.options();
      const L = ACTIONS_LABEL(o);
      const p = game.players[o.player];
      dock.innerHTML = `
        <div class="dock-head">
          <div><span class="label gold">Your turn · pass the phone</span><div class="title">${esc(p.name)}</div></div>
          <div class="dock-meta">${o.canCheck ? 'Nothing to call' : `To call <b>${fmt(o.callAmount)}</b>`}<br>Stack <b>${fmt(o.stack)}</b></div>
        </div>
        ${h.cards ? `<button class="peek-btn" data-peek="${o.player}">${icon('eye', 2)}Hold to see your cards</button>` : ''}
        <div class="dock-actions">
          <button class="btn act" data-act="fold">Fold</button>
          <button class="btn act" data-act="call">${L.call}</button>
          <button class="btn act" data-act="raise" ${o.canRaise ? '' : 'disabled'}>${L.raise}</button>
        </div>`;
      if (lastTurn !== o.player) {
        void dock.offsetWidth;
        dock.classList.add('flash');
        lastTurn = o.player;
      }
    }

    // Quick rounds: one amount for everyone, tap players to fold them.
    function drawQuick() {
      const h = game.hand;
      const live = P.alive();
      if (quickAmount == null) quickAmount = h.street === 0 ? game.bigBlind : 0;
      dock.innerHTML = `
        <div class="dock-head">
          <div><span class="label gold">${P.STREETS[h.street]} · quick round</span><div class="title">Everyone puts in</div></div>
          ${stepper({ value: quickAmount ? fmt(quickAmount) : 'Check', minus: 'q-minus', plus: 'q-plus', label: 'amount', size: 38, minusDisabled: quickAmount <= (h.street === 0 ? game.bigBlind : 0) })}
        </div>
        <div class="small soft">Tap anyone who folded.</div>
        <div class="q-players">${live
          .map((i) => `<button class="q-pill ${quickFolds.has(i) ? 'off' : ''}" data-act="q-toggle" data-i="${i}" aria-pressed="${!quickFolds.has(i)}">${esc(game.players[i].name)}${h.allIn[i] ? ' · all-in' : ''}</button>`)
          .join('')}</div>
        <div class="dock-actions one">${nextButton('q-collect', quickAmount ? `Collect ${fmt(quickAmount)} each` : 'Everyone checks')}</div>`;
    }

    function render() {
      drawTable();
      drawDock();
      // At the showdown, ask who won right away.
      if (game.hand?.phase === 'showdown' && sheetWrap.hidden) openWinner();
    }

    // ---------- Sheets (raise, winner, menu, stacks) ----------
    function openSheet(html, bind) {
      sheet.innerHTML = html;
      sheetWrap.hidden = false;
      sheetWrap.classList.remove('closing');
      bind?.();
    }
    function closeSheet() {
      sheetWrap.classList.add('closing');
      setTimeout(() => {
        sheetWrap.hidden = true;
        sheetWrap.classList.remove('closing');
      }, 220);
    }
    sheetWrap.addEventListener('click', (e) => {
      if (e.target === sheetWrap && game.hand?.phase !== 'showdown') closeSheet();
    });

    function openRaise() {
      const o = P.options();
      const p = game.players[o.player];
      let to = o.minTo;
      const chips = (game.slots || []).filter((s) => s.enabled && s.value > 0).sort((a, b) => a.value - b.value);
      const quick = {
        min: o.minTo,
        half: Math.round(game.hand.currentBet + (o.potTotal + o.toCall) / 2),
        pot: game.hand.currentBet + o.potTotal + o.toCall,
        all: o.maxTo,
      };
      const clamp = (v) => Math.max(o.minTo, Math.min(o.maxTo, v));
      const word = o.isBet ? 'Bet' : 'Raise to';
      const draw = () => {
        const put = to - game.hand.bets[o.player];
        const allIn = to >= o.maxTo;
        sheet.querySelector('.r-amt').textContent = fmt(to);
        sheet.querySelector('.r-note').textContent = `Puts in ${fmt(put)} · leaves ${fmt(o.stack - put)}`;
        sheet.querySelector('[data-r="ok"]').innerHTML = `${allIn ? `All-in ${fmt(to)}` : `${word} ${fmt(to)}`}${icon('next', 2.6)}`;
      };
      openSheet(
        `<div class="sheet-head"><div><span class="label soft">${esc(p.name)}</span><div class="title">${o.isBet ? 'Bet' : 'Raise'}</div></div>
          <button class="icon-btn" data-r="close" aria-label="Close">${icon('close', 2.4)}</button></div>
        <div class="r-display"><span class="label soft">${word}</span><span class="display r-amt"></span><span class="small soft r-note"></span></div>
        <div class="label section">Tap chips to add</div>
        <div class="chip-tray">${chips
          .map((s) => `<button data-chip="${s.value}" aria-label="Add ${fmt(s.value)}">${chipSVG(s.colorId, 54, s.value >= 1000 ? `${s.value / 1000}K` : String(s.value))}</button>`)
          .join('')}</div>
        <div class="quick-row">
          <button data-q="min">Min</button><button data-q="half">½ Pot</button><button data-q="pot">Pot</button><button data-q="all">All-in</button>
        </div>
        <div class="sheet-actions"><button class="btn quiet" data-r="clear">Clear</button><button class="btn" data-r="ok"></button></div>`,
        () => {
          draw();
          sheet.onclick = (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.chip) to = clamp(to + Number(b.dataset.chip));
            else if (b.dataset.q) to = clamp(quick[b.dataset.q]);
            else if (b.dataset.r === 'clear') to = o.minTo;
            else if (b.dataset.r === 'close') return closeSheet();
            else if (b.dataset.r === 'ok') {
              closeSheet();
              P.act('raise', to);
              return render();
            }
            draw();
          };
        },
      );
    }

    function openWinner() {
      const h = game.hand;
      const pots = P.pots();
      const picks = pots.map(() => new Set());
      let k = 0;
      const drawPot = () => {
        const pot = pots[k];
        const label = pots.length === 1 ? 'The pot' : k === 0 ? 'Main pot' : `Side pot ${k}`;
        const board = h.cards ? `<div class="board big">${h.cards.board.map((c) => cardHTML(c, 'sm')).join('')}</div>` : '';
        sheet.innerHTML = `
          <div class="sheet-head"><div><span class="label soft">${label} · ${fmt(pot.amount)}</span><div class="title">Who won?</div></div>
            ${P.canUndo() ? `<button class="icon-btn" data-w="undo" aria-label="Undo">${icon('undo', 2.2)}</button>` : ''}</div>
          ${board}
          <div class="win-list">${pot.eligible
            .map(
              (i) => `<button class="win-row" data-w="pick" data-i="${i}" aria-pressed="${picks[k].has(i)}">
                <span class="win-check">${icon('check', 3)}</span>
                <span class="grow body">${esc(game.players[i].name)}</span>
                ${h.cards?.hole[i] ? `<span class="hole">${h.cards.hole[i].map((c) => cardHTML(c, 'sm')).join('')}</span>` : ''}
              </button>`,
            )
            .join('')}</div>
          <p class="small soft">Tie? Pick everyone who tied and they split it.</p>
          <div class="sheet-actions one"><button class="btn" data-w="ok" ${picks[k].size ? '' : 'disabled'}>${
            picks[k].size > 1 ? `Split ${fmt(pot.amount)}` : k < pots.length - 1 ? 'Next pot' : 'Pay out'
          }${icon('next', 2.6)}</button></div>`;
      };
      openSheet('', () => {
        drawPot();
        sheet.onclick = (e) => {
          const b = e.target.closest('[data-w]');
          if (!b) return;
          if (b.dataset.w === 'pick') {
            const i = Number(b.dataset.i);
            picks[k].has(i) ? picks[k].delete(i) : picks[k].add(i);
          } else if (b.dataset.w === 'undo') {
            closeSheet();
            P.undo();
            setTimeout(render, 230);
            return;
          } else if (b.dataset.w === 'ok') {
            if (k < pots.length - 1) k++;
            else {
              closeSheet();
              P.award(picks.map((s) => [...s]));
              return render();
            }
          }
          drawPot();
        };
      });
    }

    function openMenu() {
      openSheet(
        `<div class="sheet-head"><div><span class="label soft">Hand ${game.handNo}</span><div class="title">Table menu</div></div>
          <button class="icon-btn" data-m="close" aria-label="Close">${icon('close', 2.4)}</button></div>
        <div class="menu-list">
          <button data-m="stacks"><span class="body">Adjust stacks</span><span class="small soft">Rebuys, or fix a mistake</span></button>
          <button data-m="settings"><span class="body">Game settings</span><span class="small soft">Cards on screen, quick rounds, side pots, skins</span></button>
          <button data-m="leave"><span class="body">Leave table</span><span class="small soft">The game stays saved</span></button>
          <button data-m="end" class="danger"><span class="body">End game</span><span class="small soft">Clears all stacks</span></button>
        </div>`,
        () => {
          sheet.onclick = (e) => {
            const b = e.target.closest('[data-m]');
            if (!b) return;
            const m = b.dataset.m;
            if (m === 'close') closeSheet();
            else if (m === 'stacks') openStacks();
            else if (m === 'settings') go('/settings');
            else if (m === 'leave') go('/games', { replace: true });
            else if (m === 'end' && confirm('End this game? Stacks will be cleared.')) {
              endGame();
              go('/games', { replace: true });
            }
          };
        },
      );
    }

    function openStacks() {
      const step = Math.max(game.bigBlind * 10, 1);
      const draw = () => {
        sheet.innerHTML = `
          <div class="sheet-head"><div><span class="label soft">Rebuys and fixes</span><div class="title">Adjust stacks</div></div>
            <button class="icon-btn" data-s="close" aria-label="Done">${icon('check', 2.6)}</button></div>
          <div class="stack-list">${game.players
            .map(
              (p, i) => `<div class="player-row"><span class="grow body">${esc(p.name)}</span>
              ${stepper({ value: fmt(p.stack), minus: 's-minus', plus: 's-plus', label: `chips for ${p.name}`, size: 36, minusDisabled: p.stack <= 0, data: `data-i="${i}"` })}</div>`,
            )
            .join('')}</div>
          <p class="small soft">Steps of ${fmt(step)}. Someone who was out comes back in next hand.</p>`;
      };
      openSheet('', () => {
        draw();
        sheet.onclick = (e) => {
          const b = e.target.closest('[data-s], [data-act]');
          if (!b) return;
          if (b.dataset.s === 'close') {
            closeSheet();
            return render();
          }
          const i = Number(b.dataset.i);
          if (b.dataset.act === 's-minus') game.players[i].stack = Math.max(0, game.players[i].stack - step);
          if (b.dataset.act === 's-plus') game.players[i].stack += step;
          saveGame();
          draw();
          drawTable();
        };
      });
    }

    // ---------- Seat info: which chips someone has ----------
    function showPop(i, seatEl) {
      const p = game.players[i];
      const h = game.hand;
      const { chips, loose } = P.breakdown(p.stack);
      pop.innerHTML = `
        <div class="seat-pop-head"><span class="body">${esc(p.name)}</span><span class="num gold">${fmt(p.stack)}</span></div>
        <div class="seat-pop-chips">${
          chips.length
            ? chips.map((c) => `<div>${chipSVG(c.colorId, 30)}<span>×${c.count}</span><small>${fmt(c.value)}</small></div>`).join('')
            : '<span class="small soft">No chips</span>'
        }${loose ? `<span class="small soft">+ ${fmt(loose)} loose</span>` : ''}</div>
        ${h && h.bets[i] ? `<div class="small soft">Bet this round: ${fmt(h.bets[i])}</div>` : ''}
        ${h && h.contrib[i] ? `<div class="small soft">In the pot this hand: ${fmt(h.contrib[i])}</div>` : ''}`;
      pop.hidden = false;
      const r = seatEl.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      const pw = pop.offsetWidth;
      const ph = pop.offsetHeight;
      let x = r.left - s.left + r.width / 2 - pw / 2;
      let y = r.top - s.top - ph - 8;
      if (y < 4) y = r.bottom - s.top + 8;
      x = Math.max(4, Math.min(s.width - pw - 4, x));
      y = Math.max(4, Math.min(s.height - ph - 4, y));
      pop.style.transform = `translate(${x}px, ${y}px)`;
    }
    const hidePop = () => (pop.hidden = true);
    const seatsEl = el.querySelector('.seats');
    seatsEl.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const s = e.target.closest('.pseat');
      if (s) showPop(Number(s.dataset.seat), s);
    });
    seatsEl.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && hidePop());
    seatsEl.addEventListener('click', (e) => {
      const s = e.target.closest('.pseat');
      if (!s) return;
      e.stopPropagation();
      if (!pop.hidden && pop.dataset.seat === s.dataset.seat) return hidePop();
      pop.dataset.seat = s.dataset.seat;
      showPop(Number(s.dataset.seat), s);
    });
    stage.addEventListener('click', (e) => {
      if (!e.target.closest('.pseat')) hidePop();
    });

    // ---------- Peeking at your cards (hold to see) ----------
    const showPeek = (i) => {
      const cards = game.hand?.cards?.hole[i];
      if (!cards) return;
      peek.innerHTML = `<div class="peek-cards">${cards.map((c) => cardHTML(c, 'lg')).join('')}</div><span class="label soft">Let go to hide</span>`;
      peek.hidden = false;
    };
    const hidePeek = () => (peek.hidden = true);
    dock.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-peek]');
      if (!b) return;
      e.preventDefault();
      showPeek(Number(b.dataset.peek));
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => dock.addEventListener(t, hidePeek));
    dock.addEventListener('contextmenu', (e) => e.target.closest('[data-peek]') && e.preventDefault());

    // ---------- Buttons ----------
    bindActions(el, {
      menu: openMenu,
      undo: () => {
        P.undo();
        quickFolds = new Set();
        quickAmount = null;
        lastTurn = null;
        render();
      },
      fold: () => {
        P.act('fold');
        render();
      },
      call: () => {
        P.act('call');
        render();
      },
      raise: openRaise,
      'pick-winner': openWinner,
      'next-hand': () => {
        if (P.playersWithChips() < 2) {
          game.over = true;
          game.hand = null;
          saveGame();
        } else P.nextHand();
        quickFolds = new Set();
        quickAmount = null;
        lastTurn = null;
        render();
      },
      newgame: () => {
        endGame();
        go('/poker/players', { replace: true });
      },
      'q-minus': () => {
        const floor = game.hand.street === 0 ? game.bigBlind : 0;
        quickAmount = Math.max(floor, stepLadder(BLIND_LADDER, quickAmount, -1) === quickAmount ? 0 : stepLadder(BLIND_LADDER, quickAmount, -1));
        drawDock();
      },
      'q-plus': () => {
        quickAmount = quickAmount ? stepLadder(BLIND_LADDER, quickAmount, 1) : game.bigBlind;
        drawDock();
      },
      'q-toggle': (b) => {
        const i = Number(b.dataset.i);
        quickFolds.has(i) ? quickFolds.delete(i) : quickFolds.add(i);
        drawDock();
      },
      'q-collect': () => {
        P.quickRound(quickAmount, [...quickFolds]);
        quickFolds = new Set();
        quickAmount = null;
        render();
      },
    });

    // Keyboard on a computer: F fold, C check/call, R raise.
    const onKey = (e) => {
      if (!sheetWrap.hidden || e.target.matches('input') || game.hand?.phase !== 'betting' || state.settings.betting === 'quick') return;
      const k = e.key.toLowerCase();
      if (k === 'f') el.querySelector('[data-act="fold"]')?.click();
      if (k === 'c') el.querySelector('[data-act="call"]')?.click();
      if (k === 'r') el.querySelector('[data-act="raise"]:not(:disabled)')?.click();
    };
    document.addEventListener('keydown', onKey);

    const ro = new ResizeObserver(layout);
    ro.observe(stage);
    render();
    const sleep = keepAwake();
    return () => {
      ro.disconnect();
      document.removeEventListener('keydown', onKey);
      sleep();
    };
  },
};

