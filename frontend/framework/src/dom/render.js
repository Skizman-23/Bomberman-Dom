import { isEventProp, eventName } from "../events.js";
import { setAttribute } from "./attributes.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export function isSvgContainer(node) {
    return Boolean(
        node &&
        node.namespaceURI === SVG_NS &&
        node.tagName?.toLowerCase() !== "foreignobject"
    );
}

export function render(vnode, container, isSvg = isSvgContainer(container)) {
    if (vnode === null || vnode === undefined || vnode === false) {
        return;
    }

    if (typeof vnode === "string") {
        const textNode = document.createTextNode(vnode);
        container.appendChild(textNode);
        return textNode;
    }

    const useSvg = vnode.tag === "svg" ? true : isSvg;
    const element = useSvg
        ? document.createElementNS(SVG_NS, vnode.tag)
        : document.createElement(vnode.tag);

    for (const [name, value] of Object.entries(vnode.attrs)) {
        if (name === "key") {
            continue;
        }

        if (isEventProp(name)) {
            element.addEventListener(eventName(name), value);
        } else if (name === "checked") {
            element.checked = Boolean(value);
        } else {
            setAttribute(element, name, value);
        }
    }

    const childIsSvg = useSvg && vnode.tag !== "foreignObject";
    for (const child of vnode.children) {
        render(child, element, childIsSvg);
    }

    container.appendChild(element);
    return element;
}