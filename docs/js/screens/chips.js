import {
  autoSplit, chipById, chipSVG, fmt, niceStep, shortValue, STACK_LADDER, stepLadder,
} from '../chips.js';
import { baseStack, MAX_PLAYERS, playerName, playerStack, state, updateSetup } from '../state.js';
import { bindActions, esc, header, nextButton, rollNumbers, segmented, stepper, toggle } from '../ui.js';

export default {
  mount(el, { go }) {
    el.innerHTML = `
      ${header({ step: 3, title: 'Starting chips' })}
      <div class="scroll stack body-area"></div>
      <div class="footer">${nextButton('next')}</div>`;
    const area = el.querySelector('.body-area');
    const nextBtn = el.querySelector('[data-act="next"]');

    function modeSection() {
      const s = state.setup;
      if (s.chipMode === 'simple') {
        const slots = autoSplit(s.stack);
        return `
          <div class="panel" style="display:grid; justify-items:center; gap:14px; padding:22px 16px">
            <span class="label soft">Each player starts with</span>
            ${stepper({
              value: fmt(s.stack), minus: 'stack-minus', plus: 'stack-plus', label: 'starting chips', size: 52, roll: 'stack', raw: s.stack,
              minusDisabled: s.stack <= STACK_LADDER[0], plusDisabled: s.stack >= STACK_LADDER.at(-1),
            })}
          </div>
          <div>
            <div class="label section" style="margin-bottom:14px">Each stack is made of</div>
            <div class="breakdown">
              ${slots.filter((x) => x.enabled && x.count > 0).map((x) => `
                <div data-bump="bd-${x.colorId}" data-val="${x.count}">${chipSVG(x.colorId, 52, shortValue(x.value))}<span class="num" style="font-size:18px" data-roll="bdn-${x.colorId}" data-val="${x.count}" data-prefix="×">×${x.count}</span></div>`).join('')}
            </div>
          </div>`;
      }
      return `
        <div class="panel row" style="justify-content:space-between">
          <span class="label soft">Each stack</span>
          <span class="num gold total" style="font-size:28px" data-roll="total" data-val="${baseStack()}">${fmt(baseStack())}</span>
        </div>
        <div>
          <div class="row label soft" style="gap:10px; padding-bottom:4px">
            <span style="width:44px">Use</span><span class="grow">Worth</span><span>How many each</span>
          </div>
          ${s.customSlots.map((x, i) => {
            const c = chipById(x.colorId);
            return `<div class="custom-row ${x.enabled ? '' : 'off'}">
              <button data-act="slot-toggle" data-i="${i}" role="checkbox" aria-checked="${x.enabled}" aria-label="Use ${c.name} chips">${chipSVG(x.colorId, 44, '', !x.enabled)}</button>
              <input class="input value-input" data-i="${i}" inputmode="numeric" pattern="[0-9]*" maxlength="6"
                value="${x.value || ''}" placeholder="0" aria-label="${c.name} chip value" ${x.enabled ? '' : 'disabled'} />
              ${stepper({
                value: x.count, minus: 'slot-minus', plus: 'slot-plus', label: `${c.name} chips`, size: 34,
                minusDisabled: !x.enabled || x.count <= 0, data: `data-i="${i}"`, roll: `slot-${i}`, raw: x.count,
              })}
            </div>`;
          }).join('')}
          <p class="small soft" style="margin-top:10px">Tap a chip to turn that color on or off.</p>
        </div>`;
    }

    function playersSection() {
      const s = state.setup;
      if (s.sameStacks) return '';
      const base = baseStack();
      const step = niceStep(base);
      return Array.from({ length: s.playerCount }, (_, i) => {
        const stack = playerStack(i);
        const diff = stack - base;
        return `<div class="player-row">
          <div class="grow">
            <div class="body" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis">${esc(playerName(i))}</div>
            ${diff ? `<div class="label gold" style="font-size:11px">${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</div>` : ''}
          </div>
          ${stepper({
            value: fmt(stack), minus: 'p-minus', plus: 'p-plus', label: `chips for ${playerName(i)}`, size: 36, roll: `p-${i}`, raw: stack,
            minusDisabled: stack <= step, data: `data-i="${i}"`,
          })}
        </div>`;
      }).join('');
    }

    function render() {
      const s = state.setup;
      const scroll = area.scrollTop;
      area.innerHTML = `
        ${segmented('mode', [{ value: 'simple', label: 'Simple' }, { value: 'custom', label: 'Custom chips' }], s.chipMode)}
        ${modeSection()}
        <div class="panel row">
          <div class="grow">
            <div class="body">Everyone starts the same</div>
            <div class="small soft">Turn off if someone buys in for more or less.</div>
          </div>
          ${toggle('same', s.sameStacks, 'Everyone starts the same')}
        </div>
        <div class="players-list" style="display:grid; gap:8px">${playersSection()}</div>`;
      area.scrollTop = scroll;
      nextBtn.disabled = baseStack() <= 0;
      rollNumbers(area);
    }

    const editSlot = (i, patch) =>
      updateSetup((s) => ({ customSlots: s.customSlots.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));

    function setPlayerStack(i, v) {
      const base = baseStack();
      const step = niceStep(base);
      updateSetup((s) => {
        const stackAdjust = [...s.stackAdjust];
        stackAdjust[i] = Math.max(step, v) - base;
        return { stackAdjust };
      });
    }

    const idx = (btn) => Number(btn.dataset.i);

    bindActions(el, {
      mode: (b) => { updateSetup({ chipMode: b.dataset.value }); render(); },
      'stack-minus': () => { updateSetup({ stack: stepLadder(STACK_LADDER, state.setup.stack, -1) }); render(); },
      'stack-plus': () => { updateSetup({ stack: stepLadder(STACK_LADDER, state.setup.stack, 1) }); render(); },
      'slot-toggle': (b) => { const i = idx(b); editSlot(i, { enabled: !state.setup.customSlots[i].enabled }); render(); },
      'slot-minus': (b) => { const i = idx(b); editSlot(i, { count: Math.max(0, state.setup.customSlots[i].count - 1), enabled: true }); render(); },
      'slot-plus': (b) => { const i = idx(b); editSlot(i, { count: state.setup.customSlots[i].count + 1, enabled: true }); render(); },
      same: () => { updateSetup({ sameStacks: !state.setup.sameStacks, stackAdjust: Array(MAX_PLAYERS).fill(0) }); render(); },
      'p-minus': (b) => { const i = idx(b); setPlayerStack(i, playerStack(i) - niceStep(baseStack())); render(); },
      'p-plus': (b) => { const i = idx(b); setPlayerStack(i, playerStack(i) + niceStep(baseStack())); render(); },
      next: () => go('/poker/blinds'),
    });

    // Typing a chip value updates the totals without redrawing the input you're typing in.
    area.addEventListener('input', (e) => {
      if (!e.target.matches('.value-input')) return;
      const digits = e.target.value.replace(/\D/g, '');
      if (digits !== e.target.value) e.target.value = digits;
      editSlot(Number(e.target.dataset.i), { value: Number(digits) || 0 });
      const total = area.querySelector('.total');
      total.dataset.val = baseStack();
      area.querySelector('.players-list').innerHTML = playersSection();
      rollNumbers(area);
      nextBtn.disabled = baseStack() <= 0;
    });

    render();
  },
};
