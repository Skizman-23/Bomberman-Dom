import { h } from '../../../framework/src/index.js';

export function renderMascots() {
  return h('div', { class: 'lobby-mascots', 'aria-hidden': 'true' }, [
    h('span', { class: 'mascot-spark spark-a' }, ['✦']),
    h('span', { class: 'bomb bomb-1' }, ['💣']),
    h('span', { class: 'bomb bomb-2' }, ['💣']),
    h('span', { class: 'bomb bomb-3' }, ['💣']),
    h('span', { class: 'mascot-spark spark-b' }, ['✦']),
  ]);
}

export function renderTitle() {
  return h('div', { class: 'lobby-brand' }, [
    h('h1', { class: 'lobby-title' }, [
      h('span', {}, ['BOMB']),
      h('span', {}, ['ERMAN']),
    ]),
    h('p', { class: 'lobby-tagline' }, ['Multiplayer bomb arena']),
  ]);
}
