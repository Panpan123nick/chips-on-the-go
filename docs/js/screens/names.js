import { chipSVG, CHIP_COLORS } from '../chips.js';
import { MAX_PLAYERS, state, updateSetup } from '../state.js';
import { bindActions, esc, header, nextButton } from '../ui.js';

export default {
  mount(el, { go }) {
    const n = state.setup.playerCount;
    const anyNames = () => state.setup.names.slice(0, n).some((s) => s.trim());

    el.innerHTML = `
      ${header({
        step: 2,
        title: "Who's playing?",
        right: `<button class="link" data-act="clear" ${anyNames() ? '' : 'hidden'}>Clear</button>`,
      })}
      <p class="body soft" style="padding:0 var(--pad); margin:-4px auto 8px; width:100%; max-width:calc(var(--col) + var(--pad) * 2)">
        Go around the table in order, up to 12 letters each. Leave a name blank to use the seat number.
      </p>
      <div class="scroll" style="display:grid; gap:10px; align-content:start; padding-top:8px">
        ${Array.from({ length: n }, (_, i) => `
          <label class="name-row">
            ${chipSVG(CHIP_COLORS[(i % 6) + 1].id, 34, String(i + 1))}
            <input class="input" data-i="${i}" value="${esc(state.setup.names[i] || '')}" placeholder="Player ${i + 1}"
              maxlength="12" autocapitalize="words" autocomplete="off" autocorrect="off" spellcheck="false"
              enterkeyhint="${i < n - 1 ? 'next' : 'done'}" aria-label="Name for seat ${i + 1}" />
          </label>`).join('')}
      </div>
      <div class="footer">${nextButton('next')}</div>`;

    const clearBtn = el.querySelector('[data-act="clear"]');
    const inputs = [...el.querySelectorAll('input')];

    el.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.i);
      if (Number.isNaN(i)) return;
      updateSetup((s) => {
        const names = [...s.names];
        names[i] = e.target.value;
        return { names };
      });
      clearBtn.hidden = !anyNames();
    });

    // Return key jumps to the next seat.
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.matches('input')) return;
      e.preventDefault();
      const next = inputs[Number(e.target.dataset.i) + 1];
      if (next) next.focus();
      else e.target.blur();
    });

    bindActions(el, {
      clear: () => {
        updateSetup({ names: Array(MAX_PLAYERS).fill('') });
        inputs.forEach((inp) => (inp.value = ''));
        clearBtn.hidden = true;
      },
      next: () => go('/poker/chips'),
    });
  },
};
