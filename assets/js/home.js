// The parts of the page that only show pictures: the lanes, the comparison, the video and the builds.
import {CARS} from './logic.js';
import {$, all, phone, press, make} from './dom.js';

function finish() {
  const frame = $('finishFrame');
  const slider = $('finishSlider');
  slider.addEventListener('input', () => {
    frame.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + ' percent simulated before finish');
  });
  const buttons = all('[data-finish]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      buttons.forEach(other => press(other, other === button));
      frame.classList.toggle('after', button.dataset.finish === 'after');
    });
  }
}

function film() {
  const box = $('film');
  const video = box.querySelector('video');
  const button = $('playFilm');
  const show = playing => {
    box.classList.toggle('playing', playing);
    video.controls = playing;
    button.hidden = playing;
  };
  button.addEventListener('click', () => {
    show(true);
    video.focus();
    video.play().catch(() => show(false));
  });
  video.addEventListener('ended', () => { show(false); video.load(); });
}

function builds() {
  let current = 0;
  let comparing = false;
  const slider = $('buildCompare').querySelector('input');
  const dull = $('dull');
  const slides = CARS.map(car => make('img', {alt: '', style: '--wide:' + car.wide + ';--tall:' + car.tall}));
  const thumbs = CARS.map((car, i) => make('button', {type: 'button', 'aria-label': car.name + ', ' + car.service, onclick: () => show(i)},
    make('img', {src: '/assets/photos/thumb-' + car.slug + '.webp', alt: '', loading: 'lazy', width: 400, height: 268})));
  $('slides').append(...slides);
  $('thumbs').append(...thumbs);

  function compare(on) {
    comparing = on;
    slider.value = 50;
    split();
    $('buildCompare').hidden = dull.hidden = !on;
    press($('compareBuild'), on);
    $('compareBuild').textContent = on ? 'Close comparison' : 'Compare finish';
    if (on) Object.assign(dull.firstChild, {src: slides[current].src, style: slides[current].getAttribute('style')});
  }
  function split() {
    for (const part of [dull, $('buildCompare')]) part.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + ' percent simulated dull finish');
  }
  // Load a photo only when it is the photo on the screen or the next one.
  const load = i => { if (!slides[i].src) slides[i].src = '/assets/photos/studio-' + CARS[i].slug + '.webp'; };
  function show(i, first) {
    current = (i + CARS.length) % CARS.length;
    if (comparing) compare(false);
    load(current);
    if (!first) load((current + 1) % CARS.length);
    slides.forEach((slide, n) => slide.classList.toggle('on', n === current));
    thumbs.forEach((thumb, n) => press(thumb, n === current));
    $('carName').textContent = CARS[current].name;
    $('carService').textContent = CARS[current].service;
    $('carCount').textContent = $('carCountPhone').textContent = current + 1 + ' / ' + CARS.length;
    if (!first) {
      const strip = $('thumbs');
      strip.scrollTo({left: thumbs[current].offsetLeft - (strip.clientWidth - thumbs[current].clientWidth) / 2, behavior: 'smooth'});
    }
  }
  slider.addEventListener('input', split);
  $('compareBuild').addEventListener('click', () => compare(!comparing));
  $('prevCar').addEventListener('click', () => show(current - 1));
  $('nextCar').addEventListener('click', () => show(current + 1));
  let start = null;
  $('buildStage').addEventListener('pointerdown', event => { start = phone.matches ? event.clientX : null; });
  $('buildStage').addEventListener('pointerup', event => {
    if (start === null) return;
    const moved = event.clientX - start;
    start = null;
    if (Math.abs(moved) > 30) show(current + (moved < 0 ? 1 : -1));
  });
  show(0, true);

  $('galleryList').append(...CARS.map((car, i) => make('li', make('button', {type: 'button', onclick: () => {
    show(i);
    $('garage').scrollIntoView();
    thumbs[i].focus({preventScroll: true});
  }}, make('img', {src: '/assets/photos/studio-' + car.slug + '.webp', alt: '', loading: 'lazy', width: 1600, height: 1072}),
  make('b', car.name), make('span', car.service)))));
}

export function startHome() {
  finish();
  film();
  builds();
}
