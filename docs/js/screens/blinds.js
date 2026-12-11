import { BLIND_LADDER, fmt, nearest, stepLadder } from '../chips.js';
import { baseStack, startGame, state, updateSetup } from '../state.js';
import { bindActions, header, nextButton, rollNumbers, stepper } from '../ui.js';

function depthNote(bbs) {
  if (bbs < 20) return 'Short stacks. Fast, all-in heavy game.';
  if (bbs < 60) return 'Medium stacks. Good for a quick night.';
  if (bbs <= 150) return 'Deep stacks. Room to play hands.';
  return 'Very deep. Blinds will barely matter.';
}

export default {
  mount(el, { go }) {
    el.innerHTML = `
      ${header({ step: 4, title: 'Blinds' })}
      <div class="scroll body-area" style="display:grid; gap:14px; align-content:start"></div>
      <div class="footer">${nextButton('start', 'Start game')}</div>`;
    const area = el.querySelector('.body-area');

    function render() {
      const s = state.setup;
      const sb = s.smallBlind;
      const bb = s.bigBlind;
      const base = baseStack();
      const bbs = Math.floor(base / bb);
      const sugBB = nearest(BLIND_LADDER, base / 100);
      const sugSB = nearest(BLIND_LADDER, sugBB / 2);
      const top = BLIND_LADDER.at(-1);

      area.innerHTML = `
        <div class="panel row">
          <div class="grow"><div class="body">Small blind</div><div class="small soft">Forced half bet</div></div>
          ${stepper({ value: fmt(sb), minus: 'sb-minus', plus: 'sb-plus', label: 'small blind', minusDisabled: sb <= 1, plusDisabled: sb >= top, roll: 'sb', raw: sb })}
        </div>
        <div class="panel row">
          <div class="grow"><div class="body">Big blind</div><div class="small soft">Forced full bet</div></div>
          ${stepper({ value: fmt(bb), minus: 'bb-minus', plus: 'bb-plus', label: 'big blind', minusDisabled: bb <= 1, plusDisabled: bb >= top, roll: 'bb', raw: bb })}
        </div>
        <div class="row" style="gap:16px; padding:6px 0">
          <span class="num gold" style="font-size:40px" data-roll="depth" data-val="${bbs}">${bbs}</span>
          <div class="grow"><div class="label soft">Big blinds per stack</div><div class="body">${depthNote(bbs)}</div></div>
        </div>
        ${sb === sugSB && bb === sugBB ? '' : `<button class="link" style="justify-self:start; font-size:14px" data-act="suggest" data-sb="${sugSB}" data-bb="${sugBB}">Use suggested: ${fmt(sugSB)} / ${fmt(sugBB)}</button>`}
        <div class="panel" style="display:grid; gap:6px; margin-top:6px">
          <span class="label section">Ready to deal</span>
          <div class="row" style="justify-content:space-between"><span class="body soft">Players</span><span class="body">${s.playerCount}</span></div>
          <div class="row" style="justify-content:space-between"><span class="body soft">Starting stack</span><span class="body">${fmt(base)}${s.sameStacks ? '' : ' (some adjusted)'}</span></div>
          <div class="row" style="justify-content:space-between"><span class="body soft">Blinds</span><span class="body">${fmt(sb)} / ${fmt(bb)}</span></div>
        </div>`;
      rollNumbers(area);
    }

    const setSB = (v) => updateSetup((s) => ({ smallBlind: v, bigBlind: Math.max(s.bigBlind, v) }));
    const setBB = (v) => updateSetup((s) => ({ bigBlind: v, smallBlind: Math.min(s.smallBlind, v) }));

    bindActions(el, {
      'sb-minus': () => { setSB(stepLadder(BLIND_LADDER, state.setup.smallBlind, -1)); render(); },
      'sb-plus': () => { setSB(stepLadder(BLIND_LADDER, state.setup.smallBlind, 1)); render(); },
      'bb-minus': () => { setBB(stepLadder(BLIND_LADDER, state.setup.bigBlind, -1)); render(); },
      'bb-plus': () => { setBB(stepLadder(BLIND_LADDER, state.setup.bigBlind, 1)); render(); },
      suggest: (b) => { updateSetup({ smallBlind: Number(b.dataset.sb), bigBlind: Number(b.dataset.bb) }); render(); },
      start: () => { startGame(); go('/poker/table', { replace: true }); },
    });

    render();
  },
};
