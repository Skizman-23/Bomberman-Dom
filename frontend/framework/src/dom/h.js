import { createVNode } from './vnode.js';

export function h(tag, attrs = {}, children = []) {
  if (Array.isArray(attrs)) {
    children = attrs;
    attrs = {};
  } else if (typeof attrs === 'string' || typeof attrs === 'number') {
    children = [String(attrs)];
    attrs = {};
  } else if (typeof children === 'string' || typeof children === 'number') {
    children = [String(children)];
  }

  return createVNode(tag, attrs || {}, Array.isArray(children) ? children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) : []);
}
