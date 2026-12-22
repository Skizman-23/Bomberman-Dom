import { h } from '../../../framework/src/index.js';
import { renderHeartIcon, renderGhostIcon } from './Icons.js';

export function renderLives(lives = 0, { ghost = false, eliminated = false, maxDisplay = 3 } = {}) {
  if (eliminated) {
    return h('span', { class: 'lives lives-out', title: 'Eliminated' }, ['OUT']);
  }

  if (ghost) {
    return h('span', { class: 'lives lives-ghost', title: 'Ghost - touch ally to revive!' }, [
      renderGhostIcon(15),
    ]);
  }

  const count = Math.max(0, lives);
  const total = Math.max(maxDisplay, count);
  const hearts = [];
  for (let i = 0; i < total; i++) {
    hearts.push(renderHeartIcon(i < count ? 'full' : 'empty', 14));
  }
  return h('span', { class: 'lives', 'aria-label': `${count} lives` }, hearts);
}
