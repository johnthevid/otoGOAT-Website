// The public website. index.html selects the view, then this file starts the parts.
import {$, all, phone, press, track} from './dom.js';
import {startHome} from './home.js';
import {startPlanner} from './planner.js';
import {startMap} from './map.js';
import {startContact} from './contact.js';
import {startBooked} from './booked.js';

const page = document.documentElement.dataset.page;
const home = page === 'home';
const address = new URL(location.href).searchParams;
const bookingLink = branch => '/?' + new URLSearchParams({page: 'quote', book: 1, branch});

function show(id) {
  const section = $(id);
  section.scrollIntoView();
  section.tabIndex = -1;
  section.focus({preventScroll: true});
}

/* Intro and menu */
const intro = $('intro');
if (home && document.documentElement.dataset.intro !== 'seen') {
  sessionStorage.setItem('introSeen', '1');
  intro.querySelector('button').addEventListener('click', () => intro.remove());
  setTimeout(() => intro.remove(), 1900);
} else intro.remove();

const menu = $('menu');
$('openMenu').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', event => { if (event.target.closest('a,[data-close]')) menu.close(); });
phone.addEventListener('change', () => menu.close());

const here = page === 'booked' ? 'quote' : page;
all('.nav a:not(.btn), .menu li a').forEach(link => {
  if (new URL(link.href).searchParams.get('page') === here) link.setAttribute('aria-current', 'page');
});

/* Each page has one h1. */
if (!home && page !== 'booked') {
  const title = $({services: 'services', garage: 'garage', branches: 'branches', about: 'about', quote: 'quote'}[page]).querySelector('h2');
  const heading = document.createElement('h1');
  heading.className = 'as-h2';
  heading.append(...title.childNodes);
  title.replaceWith(heading);
}
if (page === 'garage') all('#allBuilds,#allBuildsPhone').forEach(link => { link.href = '#gallery'; });

/* Parts */
startHome();
const openRequest = startContact();
const startPlan = startPlanner(plan => {
  sessionStorage.setItem('quoteRecommendation', JSON.stringify(plan));
  if (!home) { location.assign('/?page=quote&recommendation=1'); return; }
  show('quote');
  openRequest({way: 'quote', plan});
});
startMap(bookingLink);
if (page === 'booked') startBooked();
else if (page === 'quote') {
  const plan = address.has('recommendation') && JSON.parse(sessionStorage.getItem('quoteRecommendation') || 'null');
  if (plan || address.has('book') || address.has('service') || address.has('branch')) {
    openRequest({way: address.has('book') ? 'book' : 'quote', branch: address.get('branch'), service: address.get('service'), plan});
  }
}

/* A goal opens the planner with that goal chosen. */
const tiles = all('.tile');
for (const tile of tiles) {
  tile.addEventListener('click', () => {
    const on = tile.getAttribute('aria-pressed') !== 'true';
    tiles.forEach(other => press(other, on && other === tile));
  });
}
const plain = event => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (event.target.closest('.btn:not(.skip-link), .box, .way, .lane')) track('cta');
  if (!link || !plain(event)) return;
  if (link.matches('.lane')) startPlan(Number(link.dataset.goal));
  else if (link.id === 'heroEstimate') {
    const tile = tiles.find(one => one.getAttribute('aria-pressed') === 'true');
    startPlan(tile && Number(tile.dataset.goal));
  }
  if (link.getAttribute('href') === '#protection') {
    event.preventDefault();
    history.pushState(null, '', '#protection');
    show('protection');
  }
});

/* On the home page, a link to a page goes to the section with the same name. */
if (home) {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="/?page="]');
    if (!link || !plain(event) || link.matches('#allBuilds,#allBuildsPhone')) return;
    event.preventDefault();
    const url = new URL(link.href);
    const id = url.hash.slice(1) || url.searchParams.get('page');
    history.pushState(null, '', '#' + id);
    show(id);
    if (id === 'quote' && url.searchParams.has('book')) openRequest({way: 'book', branch: url.searchParams.get('branch')});
  });
}
track('view');
