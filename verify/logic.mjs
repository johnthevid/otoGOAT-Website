// Checks of assets/js/logic.js, with each choice that the planner and the calendar can make.
// node verify/logic.mjs          all checks
// node verify/logic.mjs prices   one check
import assert from 'node:assert/strict';
import {reachable, GOALS, CARS, BRANCHES, MODELS, SIZES, USES, BUDGETS, price, buildPlan, matchCar, branchNamed, directions,
  weekday, longDate, shortDate, dayNumber, addDays, mondayOf, clock, calendarLink} from '../assets/js/logic.js';

const checks = {
  prices() {
    // The sample price list, written again in whole numbers: base, then percent for size, budget and use.
    const base = [25000, 6000, 12000, 3500, null];
    const size = {Sedan: 100, Hatchback: 90, Coupe: 100, SUV: 125, Pickup: 130, Motorcycle: null};
    const budget = {'Essential protection': 75, 'Balanced package': 100, 'Maximum protection': 140, 'Flexible': 100};
    const use = {'Daily driver': [110, 100, 100, 110], 'Weekend / performance car': [115, 100, 100, 100],
      'Off-road / utility': [125, 100, 125, 125], 'Occasional use': [100, 100, 100, 100]};
    assert.deepEqual([Object.keys(size), Object.keys(budget), Object.keys(use)], [Object.keys(SIZES), Object.keys(BUDGETS), USES]);
    let count = 0;
    for (const s in size) for (const b in budget) for (const u in use) for (let g = 0; g < 5; g++) {
      const exact = base[g] === null || size[s] === null ? null : base[g] * size[s] * budget[b] * use[u][g] / 1e6;
      const found = price(g, s, u, b);
      if (exact === null) assert.equal(found, null);
      else assert.ok(found % 100 === 0 && Math.abs(found - exact) <= 50, [g, s, u, b, found, exact].join(' '));
      count++;
    }
    assert.equal(price(0, 'Sedan', 'Occasional use', 'Balanced package'), 25000);
    return count + ' prices';
  },
  plans() {
    let count = 0;
    const digits = text => Number(text.replace(/\D/g, ''));
    for (const s in SIZES) for (const b in BUDGETS) for (const u of USES) for (let set = 1; set < 32; set++) {
      const goals = [0, 1, 2, 3, 4].filter(g => set >> g & 1);
      const plan = buildPlan(goals, 'My car', s, u, b);
      const costs = goals.map(g => price(g, s, u, b));
      const total = costs.reduce((sum, cost) => sum + (cost ?? 0), 0);
      assert.equal(plan.total, total);
      assert.deepEqual(plan.lines.map(line => line.name), goals.map(g => GOALS[g].service));
      plan.lines.forEach((line, i) => assert.equal(costs[i] === null ? line.text : digits(line.text), costs[i] === null ? 'Assessment needed' : costs[i]));
      if (total) assert.ok(digits(plan.estimate) === total && plan.estimate.endsWith(' + assessment') === costs.includes(null), plan.estimate);
      else assert.equal(plan.estimate, 'We give the price after the assessment.');
      assert.equal(plan.service, goals.map(g => GOALS[g].service).join(', '));
      for (const part of ['My car', s, u, b, BUDGETS[b].coverage, plan.estimate, 'Sample prices.', ...plan.lines.map(line => line.name + ' · ' + line.text)]) assert.ok(plan.notes.includes(part), part);
      assert.ok(plan.notes.length <= 2000 && plan.service.length <= 200, 'the server refuses this plan');
      count++;
    }
    for (const models of Object.values(MODELS)) for (const [, type] of models) assert.ok(SIZES[type]);
    return count + ' plans';
  },
  dates() {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let day = '2026-12-01';           // a Tuesday
    let monday = '2026-11-30';
    for (let n = 0; n < 800; n++) {   // also 29 February 2028
      const [y, m, d] = day.split('-').map(Number);
      assert.equal(weekday(day), names[(n + 2) % 7]);
      if (weekday(day) === 'Monday') monday = day;
      assert.equal(mondayOf(day), monday);
      assert.equal(dayNumber(day), String(d));
      const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {month: 'long', timeZone: 'UTC'});
      assert.equal(longDate(day), `${month} ${d}, ${y}`);
      assert.equal(shortDate(day), d + ' ' + month.slice(0, 3));
      assert.equal(addDays(addDays(day, 7), -7), day);
      const next = d === new Date(Date.UTC(y, m, 0)).getUTCDate() ? (m === 12 ? [y + 1, 1, 1] : [y, m + 1, 1]) : [y, m, d + 1];
      const after = next.map(x => String(x).padStart(2, '0')).join('-');
      assert.equal(addDays(day, 1), after);
      day = after;
    }
    assert.deepEqual(['00:00', '09:00', '11:05', '12:00', '13:30', '16:00', '23:59'].map(clock), ['12:00 AM', '9:00 AM', '11:05 AM', '12:00 PM', '1:30 PM', '4:00 PM', '11:59 PM']);
    return '800 days';
  },
  bookings() {
    let count = 0;
    for (const branch of BRANCHES) for (let hour = 9; hour < 17; hour++) {
      const time = String(hour).padStart(2, '0') + ':00';
      const link = new URL(calendarLink({reference: 'ABC', vehicle: 'A & B', service: 'Tint', branch: branch.name, day: '2027-01-06', time}));
      const get = name => link.searchParams.get(name);
      assert.equal(get('dates'), `20270106T${time.replace(':', '')}00/20270106T${String(hour + 1).padStart(2, '0')}0000`);
      assert.deepEqual([link.origin + link.pathname, get('action'), get('ctz'), get('location'), get('details'), get('text')],
        ['https://calendar.google.com/calendar/render', 'TEMPLATE', 'Asia/Manila', branch.destination, 'A & B · Tint · Reference ABC', 'OtoGOAT assessment']);
      assert.equal(branchNamed(branch.name), branch);
      assert.equal(new URL(directions(branch)).searchParams.get('destination'), branch.destination);
      count++;
    }
    assert.equal(branchNamed('Not sure yet'), undefined);
    // The photo is of the same model, or there is no photo.
    const cars = {'Tesla Model 3': 'tesla-red', 'tesla model3 2024': 'tesla-red', 'Tesla Model Y': 'blue-crossover', 'My white Porsche Cayenne': 'porsche',
      'Ford Mustang GT': 'mustang', 'Green Ford Mustang': 'green-mustang', 'ZEEKR 7X': 'olive-sedan', 'Ford Territory': 'green-suv', 'Ducati Monster 937': 'motorcycle',
      'Toyota Vios': null, 'Tesla Model S': null, 'Porsche 911': null, 'Ford Ranger': null, 'Ducati Panigale': null, 'Model 30': null, '': null};
    for (const [text, slug] of Object.entries(cars)) assert.equal(matchCar(text)?.slug ?? null, slug, text);
    assert.equal(new Set(CARS.map(car => car.slug)).size, 8);
    const contacts = {'me@example.com': true, '0917 123 4567': true, '+63 (2) 8123-4567': true, '1234567': true, 'a': false, '': false, '123456': false, 'me@example': false, '@example.com': false, 'me@.': false, 'me at example.com': false};
    for (const [text, good] of Object.entries(contacts)) assert.equal(reachable(text), good, text);
    return count + ' calendar links and ' + Object.keys(cars).length + ' vehicles';
  }
};

for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(checks)) {
  try {
    console.log('pass', name + ':', checks[name]());
  } catch (error) {
    process.exitCode = 1;
    console.log('FAIL', name + ':', error.message.split('\n').slice(0, 6).join(' '));
  }
}
