import { h } from '../../../framework/src/index.js';

export function renderCountdown(seconds) {
  return h('span', { class: 'countdown tabular-nums' }, [`${seconds}s`]);
}
