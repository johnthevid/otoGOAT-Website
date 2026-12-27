// The branch map. Positions are in map units: one unit is one pixel at zoom 0, times 2 for each zoom step.
import {BRANCHES, directions} from './logic.js';
import {$, all, phone, press, make} from './dom.js';

const LAYERS = [
  {src: 'map-city', z: 14, x: 214.0920888888889, y: 117.46534573441396, w: 2900, h: 2600},
  ...BRANCHES.flatMap(({pin: [x, y]}, i) => [
    {src: 'map-' + i + '-area', z: 15.75, x, y, w: 1900, h: 1500},
    {src: 'map-' + i + '-street', z: 17.25, x, y, w: 1900, h: 1500}])
];
const PLACES = [['Quezon City', 214.0792889, 117.4565253], ['Manila', 214.0316444, 117.5094405], ['Caloocan', 214.0245333, 117.4631407],
  ['Marikina', 214.1176889, 117.4741657], ['San Juan', 214.0700444, 117.5035619], ['Cainta', 214.1354667, 117.5256056],
  ['Antipolo', 214.1582222, 117.4998877], ['Valenzuela', 214.0266667, 117.433737], ['Mandaluyong', 214.0714667, 117.5204624],
  ['Makati', 214.0593778, 117.5351569]];
const ME = [214.0824889, 117.4870272];      // the demo position, in New Manila
const MIDDLE = [214.0922, 117.464];         // the middle of the three branches
const FAR = 12.65, NEAR = 18;
const PANEL = 230;                          // moves a branch to the right of the list on a computer

export function startMap(bookingLink) {
  const map = $('map');
  const pins = all('.pin', map);
  const layers = LAYERS.map(layer => make('img', {alt: '', hidden: true, style: 'width:' + layer.w + 'px;height:' + layer.h + 'px'}));
  const places = PLACES.map(([name]) => make('span', name));
  $('mapLayers').append(...layers, ...places);
  let branch = -1;
  let me = false;
  let view;

  const scale = z => 2 ** z;
  const at = (x, y) => [map.clientWidth / 2 + (x - view.x) * scale(view.z), map.clientHeight / 2 + (y - view.y) * scale(view.z)];

  // Keep the city picture under the whole screen.
  function fit({x, y, z}) {
    if (phone.matches) return {x, y, z};
    const city = LAYERS[0];
    z = Math.min(NEAR, Math.max(FAR, z));
    const k = scale(z), wide = map.clientWidth, high = map.clientHeight;
    const halfWide = city.w * 2 ** (z - city.z) / 2, halfHigh = city.h * 2 ** (z - city.z) / 2;
    const free = Math.max(.222 * wide, wide - 1120);   // the dark side behind the list
    const keep = (value, middle, low, high) => Math.max(middle - low / k, Math.min(middle + high / k, value));
    return {z, x: keep(x, city.x, halfWide - wide / 2 + free, halfWide - wide / 2),
      y: keep(y, city.y, halfHigh - high / 2, halfHigh - high / 2)};
  }
  function everything() {
    const wide = map.clientWidth;
    if (phone.matches) return {x: MIDDLE[0], y: MIDDLE[1], z: Math.max(11.62, 11.62 + Math.log2(wide / 557))};
    const list = document.querySelector('.branch-side');
    const middle = Math.max(wide / 2 + 153, list.offsetLeft + list.offsetWidth + 253);
    return {x: MIDDLE[0] - (middle - wide / 2) / scale(FAR), y: 117.466, z: FAR};
  }
  function closeUp(i) {
    const [x, y] = BRANCHES[i].pin;
    const z = phone.matches ? 16.2 : 17.1;
    return {z, x: x - (phone.matches ? 0 : PANEL) / scale(z), y: y - 20 / scale(z)};
  }

  function draw() {
    const small = phone.matches;
    const place = (element, x, y) => { element.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; };
    LAYERS.forEach((layer, i) => {
      const k = 2 ** (view.z - layer.z);
      const [x, y] = at(layer.x, layer.y);
      const left = x - layer.w * k / 2, top = y - layer.h * k / 2;
      const on = i === 0 || view.z > (layer.z > 17 ? (small ? 15.6 : 16.15) : (small ? 14 : 14.35));
      const seen = left < map.clientWidth && left + layer.w * k > 0 && top < map.clientHeight && top + layer.h * k > 0;
      if (on && seen && near && layers[i].hidden) {
        layers[i].src = '/assets/map/' + layer.src + '.webp';
        layers[i].hidden = false;
      }
      layers[i].style.opacity = on ? 1 : 0;
      layers[i].style.transform = 'translate(' + left.toFixed(2) + 'px,' + top.toFixed(2) + 'px) scale(' + k.toFixed(5) + ')';
    });
    PLACES.forEach(([, x, y], i) => {
      place(places[i], ...at(x, y));
      places[i].style.transform += ' translate(-50%,-50%)';
      places[i].style.opacity = view.z < 14.6 ? 1 : 0;
    });
    pins.forEach((pin, i) => {
      place(pin, ...at(...BRANCHES[i].pin));
      press(pin, i === branch);
    });
    $('mapMe').hidden = !me || small;
    place($('mapMe'), ...at(...ME));
    map.classList.toggle('chosen', branch >= 0);

    all('.spot').forEach((spot, i) => {
      spot.classList.toggle('on', i === branch);
      spot.querySelector('button').setAttribute('aria-expanded', String(i === branch));
      $('spot' + i).hidden = i !== branch;
    });
    const shown = BRANCHES[Math.max(0, branch)];
    $('sheetName').textContent = shown.name;
    $('sheetAddress').textContent = shown.address || 'Street address: to be confirmed.';
    $('sheetRoute').href = directions(shown);
    $('sheetBook').href = bookingLink(shown.name);
    $('branchCount').textContent = Math.max(0, branch) + 1 + ' of ' + BRANCHES.length;
  }
  function look(next, i = branch, showMe = false) {
    branch = i;
    me = showMe;
    if (!showMe) $('nearResult').textContent = '';
    view = fit(next);
    draw();
  }
  const choose = i => i === branch ? look(everything(), -1) : look(closeUp(i), i);
  function zoom(change) {
    const z = Math.min(NEAR, Math.max(FAR, view.z + change));
    const [x, y] = branch < 0 ? [view.x + PANEL / scale(view.z), view.y] : BRANCHES[branch].pin;
    const ratio = scale(view.z) / scale(z);
    look({z, x: x + (view.x - x) * ratio, y: y + (view.y - y) * ratio}, branch, me);
  }

  pins.forEach((pin, i) => pin.addEventListener('click', () => choose(i)));
  all('.spot h3 button').forEach((button, i) => button.addEventListener('click', () => choose(i)));
  all('[data-route]').forEach(link => { link.href = directions(BRANCHES[link.dataset.route]); });
  $('nextBranch').addEventListener('click', () => { const i = (Math.max(0, branch) + 1) % 3; look(closeUp(i), i); });
  $('prevBranch').addEventListener('click', () => { const i = (Math.max(0, branch) + 2) % 3; look(closeUp(i), i); });
  $('zoomIn').addEventListener('click', () => zoom(1));
  $('zoomOut').addEventListener('click', () => zoom(-1));
  $('zoomAll').addEventListener('click', () => look(everything(), -1));
  $('near').addEventListener('click', () => {
    const z = 14.7, [x, y] = BRANCHES[0].pin;
    look({z, x: (ME[0] + x) / 2 - PANEL / scale(z), y: (ME[1] + y) / 2}, 0, true);
    // One map unit is 156.543 km at the equator.
    const km = Math.hypot(ME[0] - x, ME[1] - y) * 156.543 * Math.cos(14.62 * Math.PI / 180);
    $('nearResult').textContent = 'New Manila is the nearest branch: ' + km.toFixed(1) + ' km in a straight line. Demo position.';
  });

  let drag = null;
  map.addEventListener('pointerdown', event => {
    if (phone.matches || event.button || event.target.closest('button')) return;
    map.setPointerCapture(event.pointerId);
    drag = {left: event.clientX, top: event.clientY, ...view};
    map.classList.add('dragging', 'still');
  });
  map.addEventListener('pointermove', event => {
    if (!drag) return;
    view = fit({z: drag.z, x: drag.x - (event.clientX - drag.left) / scale(drag.z), y: drag.y - (event.clientY - drag.top) / scale(drag.z)});
    draw();
  });
  for (const end of ['pointerup', 'pointercancel']) {
    map.addEventListener(end, () => { drag = null; map.classList.remove('dragging', 'still'); });
  }

  // The pictures are large: load them only when the map is near the screen.
  let near = false;
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    near = true;
    observer.disconnect();
    draw();
  }, {rootMargin: '900px'}).observe(map);
  new ResizeObserver(() => {
    map.classList.add('still');
    view = fit(branch < 0 ? everything() : closeUp(branch));
    draw();
    requestAnimationFrame(() => map.classList.remove('still'));
  }).observe(map);
}
