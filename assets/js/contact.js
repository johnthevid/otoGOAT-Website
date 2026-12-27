// One form with two uses: a quote and a booking. On a phone it is a sheet with three steps.
import {reachable, clock, weekday, shortDate} from './logic.js';
import {$, all, phone, press, make, post} from './dom.js';

const STEPS = {
  quote: {title: 'Get a quote', ask: ['Which vehicle do you have?', 'What do you need?', 'Where can we reply?']},
  book: {title: 'Book an assessment', ask: ['Which vehicle do you have?', 'Where and when?', 'How can we contact you?']}
};
const MISSING = {vehicle: 'Type your vehicle.', day: 'Choose a date.', time: 'Choose a time.', contact: 'Type your email or phone number.'};

export function startContact() {
  const section = $('quote');
  const form = $('request');
  const parts = all('[data-quote],[data-book]', form);
  let way = 'quote';
  let step = 1;
  let plan = '';
  let opener = null;

  const branch = () => form.elements.branch.value;
  const single = $('service').options.length;

  function setService(value) {
    const service = $('service');
    while (service.options.length > single) service.remove(single);
    if (![...service.options].some(option => option.value === value)) service.add(new Option(value));
    service.value = value;
    const names = value.split(', ');
    all('.chip', form).forEach(chip => press(chip, names.includes(chip.textContent)));
  }
  function setPlan(notes) {
    plan = notes;
    $('planBox').hidden = !notes;
    $('planText').textContent = notes;
  }
  function fail(message, field) {
    $('requestError').textContent = message;
    $('requestError').hidden = !message;
    field?.focus();
  }

  // One key for each quote or booking, until the server says that it is saved. A second try has the same key,
  // also after a reload or a changed field, so the server keeps one record.
  function requestKey() {
    const name = 'request-' + way;
    if (!sessionStorage.getItem(name)) sessionStorage.setItem(name, crypto.randomUUID());
    return sessionStorage.getItem(name);
  }

  function render() {
    const {title, ask} = STEPS[way];
    $('requestTitle').textContent = title;
    $('requestStep').textContent = 'Step ' + step + ' of 3';
    $('requestBar').style.transform = 'scaleX(' + step / 3 + ')';
    $('requestAsk').textContent = ask[step - 1];
    all('.tabs [data-way]', form).forEach(tab => press(tab, tab.dataset.way === way));
    // On a phone, .skip hides the fields of the other steps.
    parts.forEach(part => part.classList.toggle('skip', Number(part.dataset[way]) !== step));
    $('when').hidden = $('day').disabled = $('time').disabled = way !== 'book';
    $('requestSend').textContent = title;
    $('requestSend').classList.toggle('wide', step < 3);
    $('requestNext').hidden = step === 3;
    $('requestFields').hidden = $('requestGo').hidden = false;
    $('requestDone').hidden = true;
    fail('');
  }
  function go(next) {
    step = next;
    render();
    if (phone.matches) {
      $('requestAsk').tabIndex = -1;
      $('requestAsk').focus({preventScroll: true});
    }
  }

  // Returns true when each field that shows has a value.
  function complete() {
    for (const [id, message] of Object.entries(MISSING)) {
      const field = $(id);
      const other = phone.matches && Number(field.closest('[data-book]').dataset[way]) !== step;
      if (field.disabled || other || field.value.trim()) continue;
      fail(message, field);
      return false;
    }
    if ((!phone.matches || step === 3) && !reachable($('contact').value)) {
      fail('Type a full email address or phone number.', $('contact'));
      return false;
    }
    return true;
  }

  let asked = 0;
  async function loadTimes() {
    if (way !== 'book') return;
    const mine = ++asked;
    const note = $('whenNote');
    const kept = $('time').value;
    note.classList.remove('message--error');
    note.textContent = 'We are loading the times…';
    try {
      const response = await fetch('/api/availability?' + new URLSearchParams({branch: branch(), day: $('day').value}));
      if (!response.ok) throw Object.assign(new Error(), {status: response.status});
      const {first, last, day, slots} = await response.json();
      if (mine !== asked) return;
      Object.assign($('day'), {min: first, max: last, value: day});
      $('time').replaceChildren(new Option('Select a time', ''), ...slots.map(slot => new Option(clock(slot), slot)));
      if (slots.includes(kept)) $('time').value = kept;
      note.textContent = slots.length
        ? weekday(day) + ', ' + shortDate(day) + '. Sample times. One hour. Manila time.'
        : 'No free times on this date. Choose a different date or branch.';
    } catch (error) {
      if (mine !== asked) return;
      $('time').replaceChildren(new Option('Select a time', ''));
      note.classList.add('message--error');
      if (error.status === 400) note.textContent = 'Use a date in the next 30 days.';
      else note.replaceChildren('We cannot load the times. ', make('button.under', {type: 'button', onclick: loadTimes}, 'Try again'));
    }
  }

  async function send() {
    const data = {vehicle: $('vehicle').value.trim(), branch: branch(), service: $('service').value, contact: $('contact').value.trim(), plan};
    if (way === 'book') Object.assign(data, {day: $('day').value, time: $('time').value});
    const controls = [$('requestFields'), ...all('.tabs button, .request-go button', form)];
    form.setAttribute('aria-busy', 'true');
    controls.forEach(control => { control.disabled = true; });
    fail('');
    let problem = null;
    let record;
    try {
      record = await post(way === 'book' ? 'bookings' : 'inquiries', {...data, request: requestKey()});
    } catch (error) {
      problem = error;
    }
    controls.forEach(control => { control.disabled = false; });
    form.removeAttribute('aria-busy');
    if (problem) {
      const status = problem.status;
      fail(status === 409 ? 'That time was just reserved. Choose a different time.'
        : status === 400 ? 'We could not read a field. Check your details.'
        : 'We could not confirm your request. Check your connection, then press the button again. It is safe: a new try replaces the first one.');
      if (status === 409) {
        if (phone.matches) { step = 2; history.replaceState({...history.state, step}, ''); const message = $('requestError').textContent; render(); fail(message); }
        $('time').value = '';
        await loadTimes();
        $('time').focus();
      }
      return;
    }
    sessionStorage.removeItem('request-' + way);
    if (way === 'book') {
      sessionStorage.setItem('booking', JSON.stringify(record));
      sessionStorage.removeItem('quoteRecommendation');
      const leave = () => location.assign('/?page=booked');
      if (!history.state?.deep) return leave();
      // Take the steps of the sheet out of the history first, so that Back does not stop at each one.
      addEventListener('popstate', leave, {once: true});
      history.go(-history.state.deep);
      return;
    }
    $('requestFields').hidden = $('requestGo').hidden = true;
    $('requestDone').hidden = false;
    $('doneContact').textContent = data.contact;
    $('requestStep').textContent = 'Done';
    $('requestDone').focus({preventScroll: true});
  }

  // Open the form. Fields that are not named keep their values.
  function open(options = {}) {
    way = options.way || way;
    if (options.branch && [...form.elements.branch].some(input => input.value === options.branch)) form.elements.branch.value = options.branch;
    if (options.service) setService(options.service.slice(0, 200));
    if (options.plan) {
      $('vehicle').value = options.plan.vehicle;
      setService(options.plan.service);
      setPlan(options.plan.notes);
    }
    opener = document.activeElement;
    section.classList.add('open');
    $('ways').inert = phone.matches;
    go(1);
    mark();
    loadTimes();
  }
  // On a phone, the Back button of the browser goes one step back in the sheet, then closes it.
  function mark() {
    if (phone.matches) history.pushState({sheet: way, step, deep: (history.state?.deep || 0) + 1}, '');
  }
  addEventListener('popstate', ({state}) => {
    if (!section.classList.contains('open')) return;
    if (!phone.matches || !state?.sheet) return shut();
    way = state.sheet;
    go(state.step);
    loadTimes();
  });
  function close() {
    if (history.state?.deep) history.go(-history.state.deep);
    else shut();
  }
  function shut() {
    section.classList.remove('open');
    $('ways').inert = false;
    (opener?.isConnected && opener !== document.body ? opener : $('ways').querySelector('button')).focus({preventScroll: true});
  }
  function next() {
    if (!complete()) return;
    if (phone.matches && step < 3) { go(step + 1); mark(); }
    else send();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.hasAttribute('aria-busy') && $('requestDone').hidden) next();
  });
  $('requestNext').addEventListener('click', next);
  $('requestBack').addEventListener('click', () => history.state?.deep ? history.back() : step > 1 ? go(step - 1) : shut());
  $('closeRequest').addEventListener('click', close);
  form.addEventListener('keydown', event => { if (event.key === 'Escape' && phone.matches) close(); });
  all('.way[data-way]').forEach(button => button.addEventListener('click', () => open({way: button.dataset.way})));
  all('.tabs [data-way]', form).forEach(tab => tab.addEventListener('click', () => {
    way = tab.dataset.way;
    render();
    loadTimes();
  }));
  $('chips').addEventListener('click', event => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    press(chip, chip.getAttribute('aria-pressed') !== 'true');
    setService(all('.chip[aria-pressed=true]', form).map(one => one.textContent).join(', ') || 'Not sure yet');
  });
  $('service').addEventListener('change', () => setService($('service').value));
  $('dropPlan').addEventListener('click', () => {
    setPlan('');
    sessionStorage.removeItem('quoteRecommendation');
    $('vehicle').focus();
  });
  all('[name=branch]', form).forEach(input => input.addEventListener('change', loadTimes));
  $('day').addEventListener('change', loadTimes);
  $('bookAfter').addEventListener('click', () => open({way: 'book'}));
  $('againRequest').addEventListener('click', close);
  // The Back button can show the old page again. The free times can be different now.
  addEventListener('pageshow', event => { if (event.persisted) loadTimes(); });

  if (history.state?.sheet) history.replaceState(null, '');  // after a reload, the sheet is closed
  render();
  return open;
}
