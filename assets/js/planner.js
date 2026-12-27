// The planner. Step 1 is a list on a computer and one question at a time on a phone.
import {GOALS, MODELS, SIZES, USES, BUDGETS, buildPlan} from './logic.js';
import {$, all, phone, press, make, track} from './dom.js';

export function startPlanner(usePlan) {
  const section = $('protection');
  const chosen = new Set();
  let step = 1;
  let focus = -1;    // the goal that the photo shows
  let question = 0;  // on a phone: 0 to 4, then 5 for the summary
  let plan;

  Object.keys(MODELS).forEach(make => $('make').add(new Option(make)));
  $('make').add(new Option('Other'));
  Object.keys(SIZES).forEach(size => $('otherType').add(new Option(size)));
  USES.forEach(use => $('usage').add(new Option(use)));
  Object.keys(BUDGETS).forEach(budget => $('budget').add(new Option(budget)));
  $('budget').value = 'Balanced package';

  // Move the photo so that the part for the chosen goal is in the middle.
  function aim() {
    const camera = $('camera');
    const stage = camera.parentElement;
    if (phone.matches || focus < 0) { camera.style.transform = ''; return; }
    const zoom = 1.42;
    const [x, y] = GOALS[focus].at;
    const width = camera.offsetWidth, height = camera.offsetHeight, left = camera.offsetLeft;
    const between = (value, low, high) => Math.max(low, Math.min(high, value));
    const right = between(stage.clientWidth / 2 - left - x / 100 * width * zoom, stage.clientWidth - left - width * zoom, -left);
    const down = between(.52 * height - y / 100 * height * zoom, height - height * zoom, 0);
    camera.style.transform = 'translate(' + right.toFixed(0) + 'px,' + down.toFixed(0) + 'px) scale(' + zoom + ')';
  }

  const list = () => [...chosen].sort((a, b) => a - b);

  function render() {
    section.dataset.step = step;
    [1, 2, 3].forEach(n => { $('step' + n).hidden = n !== step; });
    for (const button of $('steps').children) {
      const target = Number(button.dataset.step);
      button.disabled = target > step + 1;
      if (target === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    $('planBack').hidden = step === 1;
    $('planNext').textContent = ['Next: your car', 'Get an estimate', 'Get a quote'][step - 1];
    $('chosen').hidden = step !== 1;
    $('chosen').textContent = chosen.size ? chosen.size + ' of 5 chosen' : 'Choose one or more';
    all('.goal', section).forEach((button, i) => press(button, chosen.has(i)));
    $('planNote').hidden = focus < 0;
    if (focus >= 0) {
      $('planNote').firstChild.textContent = GOALS[focus].service;
      $('planNote').lastChild.textContent = GOALS[focus].text;
    }
    $('planFor').textContent = 'For: ' + list().map(i => GOALS[i].service).join(', ');

    const asking = question < GOALS.length;
    const at = Math.min(question, GOALS.length - 1);
    $('ask').hidden = !asking;
    $('asked').hidden = asking;
    $('askCount').textContent = 'Question ' + (at + 1) + ' of ' + GOALS.length;
    $('askGoal').textContent = GOALS[at].goal + '?';
    $('askText').textContent = GOALS[at].text;
    all('img', $('deck')).forEach((photo, i) => photo.classList.toggle('on', i === (asking || focus < 0 ? at : focus)));
    all('i', $('bars')).forEach((bar, i) => { bar.className = i < question ? 'done' : i === question ? 'now' : ''; });
    $('askedSum').textContent = chosen.size
      ? chosen.size + (chosen.size === 1 ? ' service fits your answers.' : ' services fit your answers.')
      : 'No service chosen.';
    $('askedList').textContent = chosen.size
      ? list().map(i => GOALS[i].service).join(', ')
      : 'Start again, or ask us at the branch.';
    $('askedNext').hidden = !chosen.size;
    $('planError').hidden = true;
    aim();
  }

  function go(next) {
    step = next;
    render();
    if (section.getBoundingClientRect().top < 0) section.scrollIntoView();
    const heading = next === 1 && phone.matches ? $(question < GOALS.length ? 'askGoal' : 'askedSum') : $('step' + next).querySelector('h3');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  }
  function refuse(message, field) {
    $('planError').textContent = message;
    $('planError').hidden = false;
    field?.focus();
  }
  function answer(yes) {
    if (question === 0) chosen.clear();
    if (yes) { chosen.add(question); focus = question; }
    question++;
    if (question === GOALS.length) go(1);
    else render();
  }

  function next() {
    if (step === 1) return chosen.size ? go(2) : refuse('Choose one or more goals.');
    if (step === 3) return usePlan(plan);
    const brand = $('make').value;
    const other = brand === 'Other';
    if (!brand) return refuse('Choose the brand of your vehicle.', $('make'));
    if (!other && !$('model').value) return refuse('Choose the model of your vehicle.', $('model'));
    if (other && !$('otherCar').value.trim()) return refuse('Type the make and model of your vehicle.', $('otherCar'));
    if (other && !$('otherType').value) return refuse('Choose the type of your vehicle.', $('otherType'));
    const vehicle = other ? $('otherCar').value.trim() : brand + ' ' + $('model').value;
    const type = other ? $('otherType').value : MODELS[brand].find(([name]) => name === $('model').value)[1];
    plan = buildPlan(list(), vehicle, type, $('usage').value, $('budget').value);
    $('planFacts').textContent = plan.facts.join(' · ');
    $('priceLines').replaceChildren(...plan.lines.map(line => make('p', line.name, make('b', line.text))));
    $('priceTotal').textContent = plan.estimate;
    track('quiz');
    go(3);
  }

  all('.goal', section).forEach((button, i) => button.addEventListener('click', () => {
    if (chosen.delete(i)) focus = chosen.size ? [...chosen].at(-1) : -1;
    else { chosen.add(i); focus = i; }
    question = chosen.size ? GOALS.length : 0;
    render();
  }));
  $('askYes').addEventListener('click', () => answer(true));
  $('askNo').addEventListener('click', () => answer(false));
  $('askAgain').addEventListener('click', () => { begin(); go(1); });
  $('make').addEventListener('change', () => {
    const brand = $('make').value;
    const other = brand === 'Other';
    $('modelField').hidden = other;
    $('otherField').hidden = $('typeField').hidden = !other;
    $('model').replaceChildren(new Option('Choose a model', ''),
      ...(MODELS[brand] || []).map(([model, type]) => new Option(model + ' · ' + type, model)));
    $('model').disabled = !MODELS[brand];
  });
  $('planner').addEventListener('input', () => { $('planError').hidden = true; });
  $('planner').addEventListener('submit', event => { event.preventDefault(); next(); });
  $('planBack').addEventListener('click', () => go(step - 1));
  $('steps').addEventListener('click', event => {
    const target = Number(event.target.closest('button')?.dataset.step);
    if (target === step + 1) next();
    else if (target < step) go(target);
  });
  new ResizeObserver(aim).observe($('camera').parentElement);

  // Start with one goal, or with none.
  function begin(goal) {
    chosen.clear();
    if (goal !== undefined) chosen.add(goal);
    focus = goal ?? -1;
    question = goal === undefined ? 0 : GOALS.length;
    step = 1;
    render();
  }
  begin();
  return begin;
}
