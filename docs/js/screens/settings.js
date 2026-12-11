import { chipSVG } from '../chips.js';
import { applySkin, SKIN_ORDER, SKINS } from '../skins.js';
import { endGame, state, updateSettings } from '../state.js';
import { bindActions, header, icon, segmented, toggle } from '../ui.js';

export default {
  mount(el) {
    function render() {
      const keep = el.querySelector('.scroll')?.scrollTop || 0;
      el.innerHTML = `
        ${header({ title: 'Settings' })}
        <div class="scroll stack" style="padding-bottom:40px">
          <div><div class="label section">Table skin</div><p class="small soft" style="margin-top:6px">Changes the felt, the trim and the chips.</p></div>
          <div class="skins" role="radiogroup">
            ${SKIN_ORDER.map((id) => {
              const s = SKINS[id];
              return `<button class="skin-tile" role="radio" aria-checked="${state.settings.skin === id}" data-act="skin" data-id="${id}">
                <span class="tick">${icon('check', 3)}</span>
                <div class="skin-preview" style="background:${s.rail}">
                  <div style="background:${s.feltCenter}">${['white', 'red', 'blue', 'green', 'black'].map((c) => chipSVG(c, 22, '', false, s.chips)).join('')}</div>
                </div>
                <div class="skin-name" style="background:${s.feltEdge}">
                  <div class="body" style="color:${s.ink}">${s.name}</div>
                  <div class="label" style="color:${s.inkSoft}; font-size:11px">${s.blurb}</div>
                </div>
              </button>`;
            }).join('')}
          </div>

          <div class="label section" style="margin-top:8px">How the game plays</div>
          <div class="panel stack" style="gap:18px">
            <div class="row">
              <div class="grow">
                <div class="body">Cards on screen</div>
                <div class="small soft">The app deals the cards. On your turn, hold a button to peek at yours. Off: use a real deck.</div>
              </div>
              ${toggle('cards', state.settings.cardsOnScreen, 'Cards on screen')}
            </div>
            <div style="display:grid; gap:10px">
              <div>
                <div class="body">Betting</div>
                <div class="small soft">${
                  state.settings.betting === 'quick'
                    ? 'Each round, set what everyone puts in and untick whoever folds.'
                    : 'Pass the phone. Each player picks fold, check or call, or raise.'
                }</div>
              </div>
              ${segmented('betting', [{ value: 'turns', label: 'Turn by turn' }, { value: 'quick', label: 'Quick rounds' }], state.settings.betting)}
            </div>
            <div class="row">
              <div class="grow">
                <div class="body">Side pots</div>
                <div class="small soft">When someone is all-in for less, split into a main pot and side pots. Off: one pot.</div>
              </div>
              ${toggle('sidepots', state.settings.sidePots, 'Side pots')}
            </div>
            <div class="row">
              <div class="grow">
                <div class="body">Sounds</div>
                <div class="small soft">Chip clicks while the dealer shuffles.</div>
              </div>
              ${toggle('sound', state.settings.sound !== false, 'Sounds')}
            </div>
          </div>

          <div class="panel howto">
            <div class="label section">Put it on your home screen</div>
            <ol class="small soft">
              <li>Open this page in Safari.</li>
              <li>Tap the Share button.</li>
              <li>Tap <b>Add to Home Screen</b>.</li>
            </ol>
            <span class="small soft">After that it opens like an app and works with no internet.</span>
          </div>

          ${state.game ? `<button class="btn quiet danger" data-act="delete">Delete saved game</button>` : ''}

          <p class="small soft" style="margin-top:8px">Everything stays on this phone. No account, no internet needed.</p>
        </div>`;
      el.querySelector('.scroll').scrollTop = keep;
    }

    render();
    bindActions(el, {
      skin: (btn) => {
        updateSettings({ skin: btn.dataset.id });
        applySkin(btn.dataset.id);
        render();
      },
      cards: () => {
        updateSettings({ cardsOnScreen: !state.settings.cardsOnScreen });
        render();
      },
      betting: (btn) => {
        updateSettings({ betting: btn.dataset.value });
        render();
      },
      sound: () => {
        updateSettings({ sound: state.settings.sound === false });
        render();
      },
      sidepots: () => {
        updateSettings({ sidePots: !state.settings.sidePots });
        render();
      },
      delete: () => {
        if (confirm('Delete the saved game? Stacks will be lost.')) {
          endGame();
          render();
        }
      },
    });
  },
};
