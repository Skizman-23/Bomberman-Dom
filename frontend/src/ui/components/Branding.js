import { h } from '../../../framework/src/index.js';
import { renderBombIcon } from './Icons.js';

export function renderMascots() {
  return h('div', { class: 'lobby-mascots' }, [
    h('img', {
      class: 'mascot mascot-bird-left',
      src: './assets/sprites/red.png',
      alt: 'Red Bird',
      draggable: 'false',
      referrerpolicy: 'no-referrer',
    }),
    h('span', { class: 'mascot mascot-bomb' }, [renderBombIcon(42)]),
    h('img', {
      class: 'mascot mascot-pig-right',
      src: './assets/sprites/pig.png',
      alt: 'Green Pig',
      draggable: 'false',
      referrerpolicy: 'no-referrer',
    }),
  ]);
}

export function renderTitle() {
  return h('h1', { class: 'lobby-title' }, [
    h('span', { class: 'title-bomb' }, ['BOMB']),
    h('span', { class: 'title-erman' }, ['ERMAN']),
  ]);
}
