import { render, isSvgContainer } from "./render.js";
import { isEventProp, eventName } from "../events.js";
import { setAttribute } from "./attributes.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export function patch(oldVNode, newVNode, domNode) {
    if (oldVNode === newVNode) {
        return domNode;
    }

    if (newVNode === null || newVNode === undefined || newVNode === false) {
        domNode.remove();
        return null;
    }

    // 1- text => text
    if (typeof oldVNode === "string" && typeof newVNode === "string") {
        if (oldVNode !== newVNode) {
            domNode.textContent = newVNode;
        }
        return domNode;
    }

    // 2- text <=> element
    if (
        typeof oldVNode === "string" ||
        typeof newVNode === "string" ||
        oldVNode.tag !== newVNode.tag
    ) {
        return replaceNode(newVNode, domNode);
    }

    // 3- both is elements
    updateAttributes(oldVNode.attrs, newVNode.attrs, domNode);
    patchChildren(oldVNode.children, newVNode.children, domNode);

    return domNode;
}

function createTempContainer(isSvg) {
    return isSvg
        ? document.createElementNS(SVG_NS, "svg")
        : document.createElement("div");
}

function replaceNode(vnode, domNode) {
    const isSvg = isSvgContainer(domNode.parentNode);
    const temp = createTempContainer(isSvg);
    render(vnode, temp, isSvg);
    const newNode = temp.firstChild;
    domNode.replaceWith(newNode);
    return newNode;
}

function patchChildren(oldChildren, newChildren, domNode) {
    const hasKeys =
        newChildren.length > 0 &&
        newChildren.every(
            child => child && child.attrs && child.attrs.key !== undefined
        );

    if (hasKeys) {
        patchKeyedChildren(oldChildren, newChildren, domNode);
        return;
    }

    const max = Math.max(oldChildren.length, newChildren.length);
    const toRemove = [];

    for (let i = 0; i < max; i++) {
        const oldChild = oldChildren[i];
        const newChild = newChildren[i];
        const domChild = domNode.childNodes[i];

        if (oldChild === undefined) {
            render(newChild, domNode);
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
    const isSvg = isSvgContainer(domNode);

    for (let i = 0; i < oldChildren.length; i++) {
        const child = oldChildren[i];
        if (!child?.attrs || child.attrs.key === undefined) continue;

        oldByKey[child.attrs.key] = {
            vnode: child,
            node: domNode.childNodes[i],
        };
    }

    const newKeys = new Set(
        newChildren.map(child => child.attrs.key)
    );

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
            const temp = createTempContainer(isSvg);
            render(newChild, temp, isSvg);
            currentNode = temp.firstChild;
        }

        const nextNode = previousNode === null
            ? domNode.firstChild
            : previousNode.nextSibling;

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
        if (name === "key") continue;

        if (isEventProp(name)) {
            if (oldAttrs[name] !== value) {
                if (oldAttrs[name]) {
                    element.removeEventListener(
                        eventName(name),
                        oldAttrs[name]
                    );
                }
                element.addEventListener(eventName(name), value);
            }
        } else if (name === "checked") {
            if (oldAttrs[name] !== value) {
                element.checked = Boolean(value);
            }
        } else if (oldAttrs[name] !== value) {
            setAttribute(element, name, value);
        }
    }

    for (const name of Object.keys(oldAttrs)) {
        if (name === "key" || name in newAttrs) continue;

        if (isEventProp(name)) {
            element.removeEventListener(
                eventName(name),
                oldAttrs[name]
            );
        } else if (name === "checked") {
            element.checked = false;
        } else {
            element.removeAttribute(name);
        }
    }
}