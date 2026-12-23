import { h } from '../../../framework/src/index.js';

export function renderPlayerCounter(count = 0, max = 4) {
  return h('span', { class: 'hud-value tabular-nums' }, [`${count}/${max}`]);
}
