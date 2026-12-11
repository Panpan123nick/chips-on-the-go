// Small HTML builders shared by the screens. Anything typed by a player goes through esc().

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

// A tiny tap buzz on phones that support it (Android). iPhone Safari ignores it.
export function buzz(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

// Line icons, drawn to match the type weight.
const PATHS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  settings: '<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/>',
  home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
};
export const icon = (name, w = 2.2) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

export function header({ step = 0, of = 4, title, right = '' }) {
  const steps = step
    ? `<div class="steps" aria-label="Step ${step} of ${of}">
        <div class="steps-bars">${Array.from({ length: of }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div>
        <span class="label soft">Step ${step} of ${of}</span>
      </div>`
    : '<span></span>';
  return `<header class="hdr">
    <div class="hdr-row">
      <div><button class="back" data-act="back" aria-label="Back">${icon('back', 2.6)}Back</button></div>
      ${steps}
      <div>${right}</div>
    </div>
    <h1 class="title">${title}</h1>
  </header>`;
}

export function round(kind, act, label, { size = 56, disabled = false, data = '' } = {}) {
  return `<button class="round" style="--s:${size}px" data-act="${act}" ${data} aria-label="${esc(label)}" ${disabled ? 'disabled' : ''}>${icon(kind === '+' ? 'plus' : 'minus', 3)}</button>`;
}

export function stepper({ value, minus, plus, label, size = 40, minusDisabled = false, plusDisabled = false, data = '' }) {
  return `<div class="stepper">
    ${round('−', minus, `Less ${label}`, { size, disabled: minusDisabled, data })}
    <span class="num">${value}</span>
    ${round('+', plus, `More ${label}`, { size, disabled: plusDisabled, data })}
  </div>`;
}

export const nextButton = (act, text = 'Next', attrs = '') =>
  `<button class="btn" data-act="${act}" ${attrs}>${text}${icon('next', 2.6)}</button>`;

export function toggle(act, on, label) {
  return `<button class="toggle" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="${act}"></button>`;
}

export function segmented(act, options, value) {
  return `<div class="seg" role="group">${options
    .map((o) => `<button data-act="${act}" data-value="${o.value}" aria-pressed="${o.value === value}">${o.label}</button>`)
    .join('')}</div>`;
}

// Wire up [data-act] buttons inside a screen to handler functions.
export function bindActions(root, handlers) {
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled || !root.contains(el)) return;
    const fn = handlers[el.dataset.act];
    if (fn) {
      buzz();
      fn(el, e);
    }
  });
}
