// Minimal DOM helpers (no framework).

/** h('div', { class: 'x', onClick }, child, 'text') */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'class') {
      el.className = value;
    } else if (value === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, value);
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function clear(el) {
  el.replaceChildren();
  return el;
}

/** Big touch-friendly button. variant: 'primary' | 'secondary' | 'ghost' */
export function button(label, onClick, { variant = 'primary', class: extra = '', ...attrs } = {}) {
  return h('button', { type: 'button', ...attrs, class: `btn btn-${variant} ${extra}`.trim(), onClick }, label);
}

/** Number stepper (− n +), used for the player count. */
export function stepper({ min, max, value, label, onChange }) {
  const set = (v) => onChange(Math.min(max, Math.max(min, v)));
  return h(
    'div',
    { class: 'stepper' },
    h('span', { class: 'stepper-label', id: 'stepper-label' }, label),
    h(
      'div',
      { class: 'stepper-row', role: 'group', 'aria-labelledby': 'stepper-label' },
      h('button', { type: 'button', class: 'stepper-btn', 'aria-label': '−', disabled: value <= min, onClick: () => set(value - 1) }, '−'),
      h('output', { class: 'stepper-value', 'aria-live': 'polite' }, String(value)),
      h('button', { type: 'button', class: 'stepper-btn', 'aria-label': '+', disabled: value >= max, onClick: () => set(value + 1) }, '+'),
    ),
  );
}
