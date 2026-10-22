import { isEventProp, eventName } from '../events.js';
import { setAttribute } from './attributes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set([
  'svg', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline',
  'line', 'g', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath',
]);

function createElementForTag(tag, parentIsSvg) {
  if (tag === 'svg' || (parentIsSvg && SVG_TAGS.has(tag)) || SVG_TAGS.has(tag)) {
    if (tag === 'svg' || parentIsSvg) {
      return document.createElementNS(SVG_NS, tag);
    }
  }
  return document.createElement(tag);
}

export function render(vnode, container, parentIsSvg = false) {
  if (vnode === null || vnode === undefined || vnode === false) {
    return null;
  }

  if (typeof vnode === 'string' || typeof vnode === 'number') {
    const textNode = document.createTextNode(String(vnode));
    container.appendChild(textNode);
    return textNode;
  }

  const isSvg = vnode.tag === 'svg' || (parentIsSvg && SVG_TAGS.has(vnode.tag));
  const element = createElementForTag(vnode.tag, parentIsSvg);

  for (const [name, value] of Object.entries(vnode.attrs || {})) {
    if (name === 'key') continue;

    if (isEventProp(name)) {
      element.addEventListener(eventName(name), value);
    } else if (name === 'checked') {
      element.checked = Boolean(value);
    } else if (name === 'disabled') {
      element.disabled = Boolean(value);
      if (value) element.setAttribute('disabled', '');
      else element.removeAttribute('disabled');
    } else {
      setAttribute(element, name, value);
    }
  }

  for (const child of vnode.children || []) {
    render(child, element, isSvg);
  }

  container.appendChild(element);
  return element;
}
