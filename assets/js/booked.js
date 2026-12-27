// The confirmation page. It shows the record that the server saved.
import {BRANCHES, branchNamed, matchCar, directions, calendarLink, clock, weekday, longDate} from './logic.js';
import {$, all} from './dom.js';

export function startBooked() {
  const booking = JSON.parse(sessionStorage.getItem('booking') || 'null');
  if (!booking) { $('bookedNone').hidden = false; return; }
  const branch = branchNamed(booking.branch);
  const address = branch.address || 'Street address: to be confirmed.';
  const time = clock(booking.time);
  const text = {
    bookedBranch: branch.name + ' branch', bookedAddress: address,
    bookedSee: 'See you on ' + weekday(booking.day) + ' at ' + time + '.',
    bookedWeekday: weekday(booking.day), bookedDay: longDate(booking.day), bookedTime: time,
    bookedVehicle: booking.vehicle, bookedService: booking.service, bookedReference: booking.reference,
    bookedContact: booking.contact, listContact: booking.contact,
    listWhen: longDate(booking.day) + ', ' + time, listDay: weekday(booking.day) + ', Manila time',
    listBranch: branch.name, listAddress: address,
    listVehicle: booking.vehicle, listService: booking.service + ' · ' + booking.reference
  };
  for (const [id, value] of Object.entries(text)) $(id).textContent = value;
  all('[data-directions]').forEach(link => { link.href = directions(branch); });
  all('[data-calendar]').forEach(link => { link.href = calendarLink(booking); });

  $('roadPhoto').src = '/assets/map/map-' + BRANCHES.indexOf(branch) + '-street.webp';
  $('roadLine').setAttribute('d', branch.road);
  const car = matchCar(booking.vehicle);
  const slug = car ? car.slug : 'tesla-red';
  $('filmCar').src = $('filmGlint').src = '/assets/photos/studio-' + slug + '.webp';
  $('filmUnder').src = '/assets/photos/film-' + slug + '.webp';
  $('filmExample').hidden = Boolean(car);

  const screen = $('bookedScreen');
  screen.hidden = false;
  // The map fills the screen: the design is 1440 x 814.
  new ResizeObserver(() => screen.style.setProperty('--stage', Math.max(1, screen.clientWidth / 1440, screen.clientHeight / 814))).observe(screen);
  const play = () => {
    screen.classList.remove('play');
    void screen.offsetWidth;   // the browser must see the class go away before it comes back
    screen.classList.add('play');
  };
  $('replay').addEventListener('click', play);
  // Start when the pictures are ready, or after one second.
  const pictures = all('img', screen).filter(img => img.offsetParent).map(img => img.decode().catch(() => {}));
  Promise.race([Promise.all(pictures), new Promise(done => setTimeout(done, 1000))]).then(play);
}
