// The staff back office. All data comes from /api/staff. Each change is saved, then the data loads again.
import {matchCar, weekday, longDate, shortDate, dayNumber, addDays, mondayOf} from './logic.js';
import {$, all, phone, press, make, icon, post} from './dom.js';

const COLORS = {New: '#ff5360', Contacted: '#f2b134', Quoted: '#5aa9ff', Closed: '#4cc38a', Booked: '#ffffff', Cancelled: '#8a8a8a'};
const TITLES = {today: ['Good day, ', 'team.'], inbox: ['Customer ', 'inquiries.'], calendar: ['Assessment ', 'calendar.'], people: ['Your ', 'customers.'], stats: ['Website ', 'activity.']};
const HOURS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
let data;            // the last answer of the server
let tab = 'today';
let branch = '';     // empty: all branches
let find = '';
let chosen = '';     // reference of the booking in the calendar
let day = '';        // the day that shows on a phone, and the week on a computer
let status = 'New';  // the inquiry list that shows on a phone

/* Small parts */
const wide = (name, ...parts) => make(name + '.wide', ...parts);
const narrow = (name, ...parts) => make(name + '.narrow', ...parts);
const button = (name, key, text, onclick, attrs) => make('button' + name, {type: 'button', 'data-key': key, onclick, ...attrs}, ...[text].flat());
const dot = color => make('i.dot', {style: 'background:' + color, 'aria-hidden': 'true'});
const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
function carIcon(vehicle) {
  const car = matchCar(vehicle);
  return make('span.car-icon', car ? make('img', {src: '/assets/photos/icon-' + car.slug + '.webp', alt: ''}) : icon('car', 34));
}
function carPhoto(vehicle) {
  const car = matchCar(vehicle);
  return car ? make('img', {src: '/assets/photos/crop-' + car.slug + '.webp', alt: ''}) : null;
}
const words = (title, ...lines) => make('span.row-text', make('b', title), ...lines.map(line => make('span', line)));
const reach = contact => make('a', {href: contact.includes('@') ? 'mailto:' + contact.trim() : 'tel:' + contact.replace(/[^+0-9]/g, '')}, contact);
const estimate = item => item.plan && make('details', make('summary', 'Planner estimate'), make('p', item.plan));
const when = booking => weekday(booking.day, 'short') + ' ' + shortDate(booking.day) + ' at ' + booking.time;
const sent = row => shortDate(new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Manila'}).format(new Date(row.created.replace(' ', 'T') + 'Z')));

/* Changes */
function notice(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}
async function save(path, change, event) {
  const control = event.currentTarget;
  control.disabled = true;
  notice('');
  try {
    await post(path, change);
  } catch (error) {
    notice(error.status === 409 ? 'A different customer has this time now. The reservation stays cancelled.' : 'We could not save the change. Check the connection, then try again.');
  }
  await refresh();
  control.disabled = false;
}
const setStatus = (row, by) => {
  const next = data.statuses[data.statuses.indexOf(row.status) + by];
  return next && button(by > 0 ? '.small' : '.quiet', 'inquiry-' + row.id + '-' + by, by > 0 ? 'Mark ' + next.toLowerCase() : 'Move back',
    event => save('status', {id: row.id, status: next}, event));
};
const toggleBooking = (booking, short) => button('.small', 'toggle-' + booking.reference,
  (booking.cancelled ? 'Restore' : 'Cancel') + (short ? '' : ' reservation'),
  event => save(booking.cancelled ? 'restore-booking' : 'cancel-booking', {reference: booking.reference}, event),
  short && {'aria-label': (booking.cancelled ? 'Restore' : 'Cancel') + ' ' + booking.vehicle + ', ' + when(booking)});
function open(next, more = {}) {
  tab = next;
  if (more.booking) { chosen = more.booking.reference; day = more.booking.day; }
  if (more.status) status = more.status;
  // The search field shows only with the customers on a phone. Do not keep a filter that nobody sees.
  if (phone.matches && next !== 'people') find = $('find').value = '';
  if (next === 'calendar' && !more.booking) day = data.today;
  render();
  scrollTo({top: 0, behavior: 'instant'});
}

/* Views */
function today({bookings, inquiries}) {
  const active = bookings.filter(booking => !booking.cancelled);
  const hour = data.now.slice(0, 2) + ':00';
  const next = active.find(booking => booking.day > data.today || booking.day === data.today && booking.time >= hour);
  const cars = active.filter(booking => booking.day === data.today);
  const monday = mondayOf(data.today);
  const week = active.filter(booking => mondayOf(booking.day) === monday).length;
  const fresh = inquiries.filter(row => row.status === 'New');
  const quoted = inquiries.filter(row => row.status === 'Quoted').length;
  const number = (n, key, title, short, note, go) => button('', key, [wide('span', title), make('b', String(n)), wide('small', note), narrow('span', short)], go);
  const line = (booking, tag) => button('.row', tag + booking.reference, [make('time', booking.time), carIcon(booking.vehicle),
    words(booking.vehicle, booking.service + ', ' + booking.branch)], () => open('calendar', {booking}));
  const nextCard = next
    ? make('section.next', {'aria-label': 'Next assessment'}, carPhoto(next.vehicle) || icon('car', 64),
      wide('p', 'Next assessment, ' + when(next)), narrow('p', next.day === data.today ? 'Next car' : 'Next car, ' + weekday(next.day, 'short') + ' ' + shortDate(next.day)),
      narrow('strong', next.time), make('h2', next.vehicle),
      make('div', make('p', next.service + ', ' + next.branch), wide('span', button('.small.small--red', 'next', 'Open in calendar', () => open('calendar', {booking: next})))))
    : make('section.next', {'aria-label': 'Next assessment'}, make('p.empty', 'No assessment is booked.'));
  return [
    make('div.today-top', nextCard,
      fresh.length ? button('.to-answer.narrow', 'answer', [make('b', String(fresh.length)), make('span', fresh.length === 1 ? 'new inquiry to answer' : 'new inquiries to answer'), icon('next', 24)],
        () => open('inbox', {status: 'New'})) : null,
      make('div.numbers',
        wide('button', {type: 'button', 'data-key': 'n-new', onclick: () => open('inbox')}, 'New inquiries', make('b', String(fresh.length)), make('small', 'Not answered yet')),
        number(cars.length, 'n-today', 'Assessments today', cars.length === 1 ? 'car today' : 'cars today', weekday(data.today), () => open('calendar')),
        number(quoted, 'n-quoted', 'Quotes sent', quoted === 1 ? 'quote waiting' : 'quotes waiting', 'Waiting for the customer', () => open('inbox', {status: 'Quoted'})),
        number(week, 'n-week', 'Assessments this week', week === 1 ? 'car this week' : 'cars this week', 'Monday to Sunday', () => open('calendar')))),
    wide('div.pair',
      make('section.box-panel', make('div.box-head', make('h2', 'Today'), button('.quiet.quiet--red', 'see-week', 'See the week', () => open('calendar'))),
        ...cars.map(booking => line(booking, 'today-')), cars.length ? null : make('p.empty', 'No assessments today.')),
      make('section.box-panel', make('div.box-head', make('h2', 'New inquiries'), button('.quiet.quiet--red', 'see-inbox', 'See all inquiries', () => open('inbox'))),
        ...fresh.slice(0, 3).map(row => make('div.row', carIcon(row.vehicle), words(row.vehicle, row.service + ', ' + row.branch), setStatus(row, 1))),
        fresh.length ? null : make('p.empty', 'No new inquiries.'))),
    wide('div', chart()),
    narrow('section', make('h2', 'Cars today'), ...cars.map(booking => line(booking, 'phone-')), cars.length ? null : make('p.empty', 'No cars today.'))
  ];
}

function inbox({inquiries}) {
  const card = (row, tag) => make('article.inquiry', make('div.inquiry-top', carIcon(row.vehicle), make('time', sent(row)),
    words(row.vehicle, row.service, row.branch, reach(row.contact))), estimate(row),
  make('div.inquiry-actions', ...[setStatus(row, 1), setStatus(row, -1)].map(control => {
    if (control) control.dataset.key += tag;
    return control || null;
  })));
  const list = name => inquiries.filter(row => row.status === name);
  return [
    wide('p.lead', 'Move an inquiry to the next column after you answer it.'),
    wide('div.columns', ...data.statuses.map(name => make('section.column', make('header', dot(COLORS[name]), make('h2', name), make('b', String(list(name).length))),
      ...list(name).map(row => card(row, ''))))),
    narrow('div', make('div.status', {role: 'group', 'aria-label': 'Status'}, ...data.statuses.map(name => button('', 'status-' + name, [make('b', String(list(name).length)), name],
      () => { status = name; render(); }, {'aria-pressed': String(name === status), style: '--dot:' + COLORS[name]}))),
    ...list(status).map(row => card(row, '-phone')), list(status).length ? null : make('p.empty', 'No ' + status.toLowerCase() + ' inquiries.'))
  ];
}

function calendar({bookings}) {
  const monday = mondayOf(day);
  const days = [0, 1, 2, 3, 4, 5, 6].map(n => addDays(monday, n));
  const on = date => bookings.filter(booking => booking.day === date);
  const live = date => on(date).filter(booking => !booking.cancelled).length;
  const move = by => () => { day = addDays(day, by); render(); };
  const booking = bookings.find(one => one.reference === chosen);
  const cells = HOURS.flatMap(hour => [make('span.hour', hour), ...days.map(date => make('div.cell', ...on(date).filter(one => one.time === hour).map(one =>
    button(one.cancelled ? '.off' : '', 'cell-' + one.reference, [make('b', one.vehicle), one.cancelled ? 'Cancelled' : one.branch],
      () => { chosen = one.reference; render(); }, {'aria-pressed': String(one.reference === chosen), 'aria-label': [one.vehicle, one.branch, when(one), one.cancelled && 'cancelled'].filter(Boolean).join(', ')}))))]);
  return [
    make('div.week-bar', make('b', shortDate(days[0]) + ' to ' + shortDate(days[6])),
      wide('button.small', {type: 'button', 'data-key': 'this-week', onclick: () => { day = data.today; render(); }}, 'This week'),
      make('div', {style: 'display:flex;gap:8px'}, button('.small', 'week-back', icon('prev', 20), move(-7), {'aria-label': 'Previous week'}), button('.small', 'week-next', icon('next', 20), move(7), {'aria-label': 'Next week'}))),
    wide('div.calendar', make('div.week', make('span'), ...days.map(date => make('div.day-head' + (date === data.today ? '.now' : ''), weekday(date, 'short'), make('b', dayNumber(date)))), ...cells),
      make('aside.box-panel.chosen', {'aria-label': 'Chosen assessment', 'aria-live': 'polite'}, ...(booking
        ? [carPhoto(booking.vehicle), make('h2', booking.vehicle), make('p', make('b', when(booking))),
          make('p', booking.service, make('br'), booking.branch, make('br'), reach(booking.contact), make('br'), 'Reference ' + booking.reference),
          booking.cancelled ? make('p', make('b', 'This reservation is cancelled.')) : null, toggleBooking(booking), estimate(booking)]
        : [make('p.empty', 'Choose an assessment to see it here.')]))),
    narrow('div', make('div.days', {role: 'group', 'aria-label': 'Day'}, ...days.map(date => button('', 'day-' + date, [weekday(date, 'short'), make('b', dayNumber(date)), make('small', count(live(date), 'car', 'cars'))],
      () => { day = date; render(); }, {'aria-pressed': String(date === day), 'aria-label': weekday(date) + ' ' + longDate(date) + ', ' + count(live(date), 'car', 'cars')}))),
    ...on(day).map(one => make('div.row.day-row' + (one.cancelled ? '.off' : ''), make('time', one.time), carIcon(one.vehicle),
      words(one.vehicle, one.service, one.cancelled ? 'Cancelled' : one.branch), toggleBooking(one, true), reach(one.contact))),
    on(day).length ? null : make('p.empty', 'No cars on this day.'))
  ];
}

// One row for each contact. The newest inquiry comes first, and an active booking wins the status.
function customers({bookings, inquiries}) {
  const people = new Map();
  for (const item of [...inquiries, ...bookings]) {
    const key = item.contact.toLowerCase();
    const person = people.get(key) || {contact: item.contact, vehicles: [], branch: item.branch, service: item.service, status: ''};
    if (!person.vehicles.includes(item.vehicle)) person.vehicles.push(item.vehicle);
    const state = item.status || (item.cancelled ? 'Cancelled' : 'Booked');
    if (!person.status || state === 'Booked') Object.assign(person, {status: state, branch: item.branch, service: item.service});
    people.set(key, person);
  }
  const list = [...people.values()];
  if (!list.length) return [make('p.empty', find ? 'No customer fits this search.' : 'No customers yet.')];
  const state = person => [dot(COLORS[person.status]), person.status];
  return [
    wide('table.people', make('thead', make('tr', ...['Customer', 'Vehicle', 'Branch', 'Service interest', 'Status'].map(name => make('th', {scope: 'col'}, name)))),
      make('tbody', ...list.map(person => make('tr', make('th', {scope: 'row'}, person.contact), make('td', make('span', carIcon(person.vehicles[0]), person.vehicles.join(', '))),
        make('td', person.branch), make('td', person.service), make('td', make('span', ...state(person))))))),
    narrow('div', ...list.map(person => make('div.row.person', carIcon(person.vehicles[0]), words(person.contact, person.vehicles.join(', '), person.branch), make('span', ...state(person)))))
  ];
}

function chart() {
  const top = Math.max(1, ...data.views.map(([, n]) => n));
  const total = data.views.reduce((sum, [, n]) => sum + n, 0);
  return make('section.box-panel.chart-box', make('div.box-head', make('h2', 'Page views, 7 days, all branches'), make('b', total + ' in total')),
    make('div.chart', ...data.views.map(([date, n]) => make('div', String(n), make('i', {style: 'height:' + Math.max(2, Math.round(n / top * 140)) + 'px'}), make('span', weekday(date, 'short') + ' ' + dayNumber(date))))));
}
function activity() {
  const {view = 0, cta = 0, quiz = 0} = data.counts;
  const inquiries = data.inquiries.length;
  const rows = [['Page views', view], ['Button clicks', cta], ['Estimates finished', quiz], ['Inquiries', inquiries]];
  const top = Math.max(1, ...rows.map(([, n]) => n));
  return [
    narrow('p.headline-number', count(view, 'page view', 'page views') + ' gave ' + count(inquiries, 'inquiry', 'inquiries') + '.'),
    wide('div.totals', ...rows.map(([name, n]) => make('div', name, make('b', String(n))))),
    chart(),
    make('section.box-panel.funnel-box', make('div.box-head', make('h2', 'From visit to inquiry')),
      ...rows.map(([name, n]) => make('div.funnel', make('span', name), make('span', make('i', {style: 'width:' + n / top * 100 + '%'})), make('b', String(n)))),
      make('p.note', 'Inquiry rate: ' + (view ? (100 * inquiries / view).toFixed(1) + '%' : 'no page views yet') + '. This is inquiries divided by page views. All branches, all time, on this computer.'))
  ];
}

/* Page */
function render() {
  if (!data) return;
  const fits = item => (!branch || item.branch === branch) && (item.vehicle + ' ' + item.contact).toLowerCase().includes(find.trim().toLowerCase());
  const shown = {bookings: data.bookings.filter(fits), inquiries: data.inquiries.filter(fits)};
  const waiting = data.inquiries.filter(row => row.status === 'New').length;
  const key = document.activeElement?.dataset?.key;

  all('[data-tab]').forEach(item => {
    if (item.dataset.tab === tab) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  $('badge').hidden = !waiting;
  $('badge').textContent = waiting;
  const [first, last] = TITLES[tab];
  const short = {today: 'Today', inbox: 'Inquiries', calendar: 'Calendar', people: 'Customers', stats: 'Activity'}[tab];
  $('title').replaceChildren(wide('span', first, make('em', last)), narrow('span', short));
  $('longDay').textContent = weekday(data.today) + ', ' + longDate(data.today) + '. Local demo.';
  $('shortDay').textContent = weekday(data.today, 'short') + ', ' + longDate(data.today);
  all('button', $('branches')).forEach(item => press(item, item.value === branch));
  $('branchSelect').value = branch;
  $('branches').hidden = $('branchField').hidden = tab === 'stats';
  $('findField').hidden = tab === 'stats';
  $('findField').classList.toggle('wide', tab !== 'people');
  $('view').replaceChildren(...{today, inbox, calendar, people: customers, stats: activity}[tab](shown).filter(Boolean));
  if (key) all('[data-key]').find(item => item.dataset.key === key && item.offsetParent)?.focus({preventScroll: true});
}

let last = '';
async function refresh() {
  try {
    const response = await fetch('/api/staff');
    if (!response.ok) throw new Error();
    const text = await response.text();
    const first = !data;
    data = JSON.parse(text);
    if (first) {
      day = data.today;
      const names = [['', 'All branches'], ...data.branches.filter(name => name !== 'Not sure yet').map(name => [name, name])];
      $('branches').append(...names.map(([value, name]) => make('button.small', {type: 'button', value, onclick: () => { branch = value; render(); }}, name)));
      $('branchSelect').append(...names.map(([value, name]) => new Option(name, value)));
    }
    if (text === last) return;   // nothing changed: keep the page, and what is open on it
    last = text;
    render();
  } catch {
    notice('We cannot load the data. Check that the server is on. This page tries again each minute.');
  }
}
all('[data-tab]').forEach(item => item.addEventListener('click', () => { if (data) open(item.dataset.tab); }));
$('branchSelect').addEventListener('change', () => { branch = $('branchSelect').value; render(); });
$('find').addEventListener('input', () => { find = $('find').value; render(); });
addEventListener('focus', refresh);
setInterval(refresh, 60000);
refresh();
