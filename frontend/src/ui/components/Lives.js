import { h } from '../../../framework/src/index.js';
import { heartSvg } from '../../engine/Sprites.js';

const MAX_HEARTS = 3;

export function renderLives(lives = 0) {
  const count = Math.max(0, lives);
  const total = Math.max(MAX_HEARTS, count);
  const hearts = [];

  for (let i = 0; i < total; i++) {
    hearts.push(heartSvg(i < count));
  }

  return h('span', { class: 'lives', 'aria-hidden': 'true' }, hearts);
}
