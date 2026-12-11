import { createTable } from '../table.js';
import { MAX_PLAYERS, MIN_PLAYERS, state, updateSetup } from '../state.js';
import { bindActions, header, nextButton, round } from '../ui.js';

export default {
  mount(el, { go }) {
    el.innerHTML = `
      ${header({ step: 1, title: 'How many players?' })}
      <div class="stage">
        <div class="table-layer"></div>
        <div class="counter">
          ${round('−', 'minus', 'Fewer players', { size: 52 })}
          <div class="count-box">
            <div class="display count pop"></div>
            <div class="label soft count-label"></div>
          </div>
          ${round('+', 'plus', 'More players', { size: 52 })}
        </div>
      </div>
      <div class="footer">${nextButton('next')}</div>`;

    const table = createTable(el.querySelector('.table-layer'), state.setup.playerCount);
    const countEl = el.querySelector('.count');
    const labelEl = el.querySelector('.count-label');
    const minus = el.querySelector('[data-act="minus"]');
    const plus = el.querySelector('[data-act="plus"]');

    function update() {
      const n = state.setup.playerCount;
      countEl.textContent = n;
      // Restart the little pop each time the number changes.
      countEl.classList.remove('pop');
      void countEl.offsetWidth;
      countEl.classList.add('pop');
      labelEl.textContent = n === MAX_PLAYERS ? 'Full table' : 'Players';
      minus.disabled = n <= MIN_PLAYERS;
      plus.disabled = n >= MAX_PLAYERS;
      table.setCount(n);
    }

    const change = (d) =>
      updateSetup({ playerCount: Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, state.setup.playerCount + d)) });

    bindActions(el, {
      minus: () => { change(-1); update(); },
      plus: () => { change(1); update(); },
      next: () => go('/poker/names'),
    });

    // Keyboard on a computer: arrows or +/- change the count, Enter goes on.
    const onKey = (e) => {
      if (['ArrowRight', 'ArrowUp', '+', '='].includes(e.key)) { change(1); update(); }
      else if (['ArrowLeft', 'ArrowDown', '-', '_'].includes(e.key)) { change(-1); update(); }
      else if (e.key === 'Enter' && !e.target.closest('button')) go('/poker/names');
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);

    update();
    return () => {
      table.destroy();
      document.removeEventListener('keydown', onKey);
    };
  },
};
