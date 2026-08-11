/**
 * Safe DOM Element Creator with automatic text node escaping to prevent XSS.
 * Correctly attributes DOM properties (type, value, checked, selected, for, aria-*, data-*).
 */
export function createElement(tag, attributes = {}, children = []) {
  const el = document.createElement(tag);

  if (attributes.type) {
    el.type = attributes.type;
  }

  Object.entries(attributes).forEach(([key, val]) => {
    if (val === null || val === undefined) return;
    if (key === 'type') return;

    if (key.startsWith('on') && typeof val === 'function') {
      const eventName = key.slice(2).toLowerCase();
      el.addEventListener(eventName, val);
    } else if (key === 'className') {
      el.className = val;
    } else if (key === 'htmlFor') {
      el.setAttribute('for', val);
    } else if (key === 'checked') {
      el.checked = Boolean(val);
    } else if (key === 'selected') {
      el.selected = Boolean(val);
    } else if (key === 'value') {
      el.value = val;
    } else {
      const attrName = key.replace(/([A-Z])/g, '-$1').toLowerCase();
      el.setAttribute(attrName, val);
    }
  });

  children.forEach(child => {
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child));
    } else if (child instanceof HTMLElement) {
      el.appendChild(child);
    }
  });

  return el;
}
