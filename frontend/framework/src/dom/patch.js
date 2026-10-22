import { render } from './render.js';
import { isEventProp, eventName } from '../events.js';
import { setAttribute } from './attributes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function isNodeSvg(node) {
  return node && node.namespaceURI === SVG_NS;
}

export function patch(oldVNode, newVNode, domNode) {
  if (newVNode === null || newVNode === undefined || newVNode === false) {
    if (domNode) domNode.remove();
    return null;
  }

  const oldText = typeof oldVNode === 'string' || typeof oldVNode === 'number';
  const newText = typeof newVNode === 'string' || typeof newVNode === 'number';

  if (oldText && newText) {
    const oldStr = String(oldVNode);
    const newStr = String(newVNode);
    if (oldStr !== newStr) {
      domNode.textContent = newStr;
    }
    return domNode;
  }

  if (oldText || newText || !oldVNode || oldVNode.tag !== newVNode.tag) {
    return replaceNode(newVNode, domNode);
  }

  updateAttributes(oldVNode.attrs || {}, newVNode.attrs || {}, domNode);
  patchChildren(oldVNode.children || [], newVNode.children || [], domNode);

  return domNode;
}

function replaceNode(vnode, domNode) {
  const inSvg = isNodeSvg(domNode.parentNode);
  const temp = inSvg
    ? document.createElementNS(SVG_NS, 'g')
    : document.createElement('div');
  render(vnode, temp, inSvg);
  const newNode = temp.firstChild;
  if (newNode) domNode.replaceWith(newNode);
  else domNode.remove();
  return newNode;
}

function patchChildren(oldChildren, newChildren, domNode) {
  const hasKeys =
    newChildren.length > 0 &&
    newChildren.every(
      (child) => child && typeof child === 'object' && child.attrs && child.attrs.key !== undefined,
    );

  const oldHasKeys =
    oldChildren.length === 0 ||
    oldChildren.every(
      (child) => child && typeof child === 'object' && child.attrs && child.attrs.key !== undefined,
    );

  if (hasKeys && oldHasKeys) {
    patchKeyedChildren(oldChildren, newChildren, domNode);
    return;
  }

  const max = Math.max(oldChildren.length, newChildren.length);
  const toRemove = [];
  const inSvg = isNodeSvg(domNode);

  for (let i = 0; i < max; i++) {
    const oldChild = oldChildren[i];
    const newChild = newChildren[i];
    const domChild = domNode.childNodes[i];

    if (oldChild === undefined || !domChild) {
      render(newChild, domNode, inSvg);
    } else if (newChild === undefined) {
      toRemove.push(domChild);
    } else {
      patch(oldChild, newChild, domChild);
    }
  }

  for (const node of toRemove) {
    node.remove();
  }
}

function patchKeyedChildren(oldChildren, newChildren, domNode) {
  const oldByKey = {};
  const inSvg = isNodeSvg(domNode);

  for (let i = 0; i < oldChildren.length; i++) {
    const child = oldChildren[i];
    const node = domNode.childNodes[i];
    if (child?.attrs?.key !== undefined && node) {
      oldByKey[child.attrs.key] = { vnode: child, node };
    }
  }

  const newKeys = new Set(newChildren.map((child) => child.attrs.key));

  for (const key in oldByKey) {
    if (!newKeys.has(key)) {
      oldByKey[key].node.remove();
    }
  }

  let previousNode = null;

  for (const newChild of newChildren) {
    const key = newChild.attrs.key;
    const existing = oldByKey[key];
    let currentNode;

    if (existing) {
      patch(existing.vnode, newChild, existing.node);
      currentNode = existing.node;
    } else {
      const temp = inSvg
        ? document.createElementNS(SVG_NS, 'g')
        : document.createElement('div');
      render(newChild, temp, inSvg);
      currentNode = temp.firstChild;
    }

    if (!currentNode) continue;

    const nextNode = previousNode === null ? domNode.firstChild : previousNode.nextSibling;

    if (currentNode !== nextNode) {
      if (previousNode === null) {
        domNode.insertBefore(currentNode, domNode.firstChild);
      } else {
        previousNode.after(currentNode);
      }
    }

    previousNode = currentNode;
  }
}

function updateAttributes(oldAttrs, newAttrs, element) {
  for (const [name, value] of Object.entries(newAttrs)) {
    if (name === 'key') continue;

    if (isEventProp(name)) {
      if (oldAttrs[name] !== value) {
        if (oldAttrs[name]) {
          element.removeEventListener(eventName(name), oldAttrs[name]);
        }
        if (value) element.addEventListener(eventName(name), value);
      }
    } else if (name === 'checked') {
      if (oldAttrs[name] !== value) {
        element.checked = Boolean(value);
      }
    } else if (name === 'disabled') {
      if (oldAttrs[name] !== value) {
        element.disabled = Boolean(value);
        if (value) element.setAttribute('disabled', '');
        else element.removeAttribute('disabled');
      }
    } else if (oldAttrs[name] !== value) {
      setAttribute(element, name, value);
    }
  }

  for (const name of Object.keys(oldAttrs)) {
    if (name === 'key' || name in newAttrs) continue;

    if (isEventProp(name)) {
      element.removeEventListener(eventName(name), oldAttrs[name]);
    } else if (name === 'checked') {
      element.checked = false;
    } else if (name === 'disabled') {
      element.disabled = false;
      element.removeAttribute('disabled');
    } else {
      element.removeAttribute(name);
    }
  }
}
