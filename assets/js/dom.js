// Small helpers that the page scripts share.
export const $ = id => document.getElementById(id);
export const all = (selector, root = document) => [...root.querySelectorAll(selector)];
export const phone = matchMedia('(max-width:900px)');
export const press = (button, on) => button.setAttribute('aria-pressed', String(on));

// make('p.note', 'text') or make('a', {href: '#'}, child, child)
export function make(name, ...parts) {
  const [tag, ...classes] = name.split('.');
  const element = document.createElement(tag);
  if (classes.length) element.className = classes.join(' ');
  for (const part of parts) {
    if (part && Object.getPrototypeOf(part) === Object.prototype) {
      for (const [key, value] of Object.entries(part)) {
        if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
        else if (value !== false && value != null) element.setAttribute(key, value === true ? '' : value);
      }
    } else if (part != null && part !== false) element.append(part);
  }
  return element;
}
export function icon(name, size) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  if (size) svg.style.cssText = 'width:' + size + 'px;height:' + size + 'px';
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '/assets/brand/icons.svg#' + name);
  svg.append(use);
  return svg;
}

export async function post(path, data) {
  const response = await fetch('/api/' + path, {method: 'POST', keepalive: path === 'events',
    headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)});
  if (!response.ok) throw Object.assign(new Error('Request failed'), {status: response.status});
  return response.json();
}
export const track = kind => post('events', {kind}).catch(() => {});
