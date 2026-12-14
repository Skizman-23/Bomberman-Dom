import { h } from '../../../framework/src/index.js';

// Seconds left in a countdown.
export function renderCountdown(seconds) {
  return h(
    'span',
    { class: 'countdown', 'aria-label': `Match starts in ${seconds} seconds` },
    [
      h('span', { class: 'countdown-label' }, ['Starts in']),
      h('span', { class: 'countdown-value' }, [`${seconds}s`]),
    ],
  );
}
