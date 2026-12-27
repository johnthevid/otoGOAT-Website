// The rules of the website, with no page, clock or network in them. node can import this file.

export const GOALS = [
  {goal: 'Protect my paint', service: 'Paint Protection Film', text: 'Film that protects the paint from road debris and minor abrasions.', at: [34, 56]},
  {goal: 'Keep my car cooler', service: 'Ceramic Tint', text: 'Window film options for heat rejection and UV protection.', at: [26, 37]},
  {goal: 'Make cleaning easier', service: 'Graphene Coating', text: 'A glossy finish and easier routine maintenance.', at: [66, 42]},
  {goal: 'Restore the shine', service: 'Auto Detailing', text: 'Careful interior and exterior cleaning and paint enhancement.', at: [74, 58]},
  {goal: 'Refresh an older car', service: 'Restoration', text: 'Professional assessment for older or neglected vehicles.', at: [47, 66]}
];

// wide and tall: which part of the photo shows on a computer and on a phone.
export const CARS = [
  {slug: 'tesla-red', name: 'Tesla Model 3', service: 'Auto detailing', wide: '50% 62%', tall: '50% 50%'},
  {slug: 'porsche', name: 'Porsche Cayenne', service: 'Paint protection film', wide: '50% 0%', tall: '42% 50%'},
  {slug: 'blue-crossover', name: 'Tesla Model Y', service: 'Ceramic tint', wide: '50% 60%', tall: '70% 50%'},
  {slug: 'green-mustang', name: 'Ford Mustang', service: 'Paint protection film', wide: '50% 78%', tall: '22% 50%'},
  {slug: 'olive-sedan', name: 'ZEEKR', service: 'Graphene coating', wide: '50% 70%', tall: '52% 50%'},
  {slug: 'mustang', name: 'Ford Mustang', service: 'Auto detailing', wide: '50% 45%', tall: '50% 50%'},
  {slug: 'green-suv', name: 'Ford Territory', service: 'Ceramic tint', wide: '50% 62%', tall: '50% 50%'},
  {slug: 'motorcycle', name: 'Ducati Monster', service: 'Paint protection film', wide: '50% 40%', tall: '62% 50%'}
];

// The photo that fits what the customer typed. No match gives null, never the photo of a different model.
export function matchCar(vehicle) {
  const text = String(vehicle).toLowerCase();
  const slug =
    /\bmodel\s*3\b/.test(text) ? 'tesla-red' :
    /\bmodel\s*y\b/.test(text) ? 'blue-crossover' :
    /\bcayenne\b/.test(text) ? 'porsche' :
    /\bmustang\b/.test(text) ? (/\bgreen\b/.test(text) ? 'green-mustang' : 'mustang') :
    /\bzeekr\b/.test(text) ? 'olive-sedan' :
    /\bterritory\b/.test(text) ? 'green-suv' :
    /\bducati\s+monster\b/.test(text) ? 'motorcycle' : null;
  return slug && CARS.find(car => car.slug === slug);
}

// address: null means that the owner did not supply it.
// pin: the position on the map. road: a line along the real streets of the street map of the branch.
export const BRANCHES = [
  {name: 'New Manila', address: '1 Alicia Street, corner Aurora Boulevard', pin: [214.06423466666666, 117.4952065778596],
    destination: 'OtoGOAT New Manila, Alicia Street corner Aurora Boulevard',
    road: 'M-40 1390 L245 1105 Q330 1010 395 962 Q420 945 470 931 L950 777'},
  {name: 'Ortigas Extension', address: null, pin: [214.12692622222224, 117.51353338835587],
    destination: 'OtoGOAT Ortigas Extension, Philippines',
    road: 'M-60 548 L190 606 L480 665 L790 727 Q850 742 950 772'},
  {name: 'Novaliches', address: '424 West Los Angeles Street, California Village', pin: [214.05751466666666, 117.42196672425997],
    destination: 'OtoGOAT, 424 West Los Angeles Street, California Village, Quezon City',
    road: 'M1372 1560 L1312 1385 Q1300 1350 1297 1310 L1262 925 L1238 706 L948 731 L950 772'}
];
export const branchNamed = name => BRANCHES.find(branch => branch.name === name);
export const directions = branch =>
  'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(branch.destination);

/* Planner. All prices are samples. null means that staff must see the vehicle first. */
export const MODELS = {
  Toyota: [['Vios', 'Sedan'], ['Fortuner', 'SUV'], ['Hilux', 'Pickup']],
  Honda: [['City', 'Sedan'], ['CR-V', 'SUV'], ['Brio', 'Hatchback']],
  Mitsubishi: [['Mirage G4', 'Sedan'], ['Montero Sport', 'SUV'], ['Triton', 'Pickup']],
  Nissan: [['Almera', 'Sedan'], ['Terra', 'SUV'], ['Navara', 'Pickup']],
  Ford: [['Mustang', 'Coupe'], ['Everest', 'SUV'], ['Ranger', 'Pickup']]
};
export const SIZES = {Sedan: 1, Hatchback: .9, Coupe: 1, SUV: 1.25, Pickup: 1.3, Motorcycle: null};
export const USES = ['Daily driver', 'Weekend / performance car', 'Off-road / utility', 'Occasional use'];
export const BUDGETS = {
  'Essential protection': {factor: .75, coverage: 'Targeted coverage'},
  'Balanced package': {factor: 1, coverage: 'Standard coverage'},
  'Maximum protection': {factor: 1.4, coverage: 'Extended coverage'},
  'Flexible': {factor: 1, coverage: 'Standard coverage'}
};
const BASE = [25000, 6000, 12000, 3500, null];
const peso = new Intl.NumberFormat('en-PH', {style: 'currency', currency: 'PHP', maximumFractionDigits: 0});

export function price(goal, type, usage, budget) {
  if (BASE[goal] === null || SIZES[type] === null) return null;
  // Heavier use adds coverage to the surfaces that wear.
  const wear =
    usage === 'Off-road / utility' && [0, 2, 3].includes(goal) ? 1.25 :
    usage === 'Daily driver' && [0, 3].includes(goal) ? 1.1 :
    usage === 'Weekend / performance car' && goal === 0 ? 1.15 : 1;
  return Math.round(BASE[goal] * SIZES[type] * BUDGETS[budget].factor * wear / 100) * 100;
}

export function buildPlan(goals, vehicle, type, usage, budget) {
  const lines = goals.map(goal => {
    const cost = price(goal, type, usage, budget);
    return {name: GOALS[goal].service, cost, text: cost === null ? 'Assessment needed' : peso.format(cost)};
  });
  const total = lines.reduce((sum, line) => sum + (line.cost || 0), 0);
  const open = lines.some(line => line.cost === null);
  const estimate = total
    ? 'Estimated total: ' + peso.format(total) + (open ? ' + assessment' : '')
    : 'We give the price after the assessment.';
  const facts = [vehicle + ' · ' + type, usage + ' · ' + budget, BUDGETS[budget].coverage];
  return {vehicle, lines, total, estimate, facts, service: lines.map(line => line.name).join(', '),
    notes: [...facts, ...lines.map(line => line.name + ' · ' + line.text), estimate, 'Sample prices.'].join('\n')};
}

// An email address, or a telephone number with 7 digits or more. server.py has the same rule.
export const reachable = contact => /[^\s@]@[^\s@]+\.[^\s@]/.test(contact) || contact.replace(/[^0-9]/g, '').length >= 7;

/* Dates. A day is "2027-01-06" and a time is "13:00", both in Manila. */
const asDate = day => new Date(day + 'T00:00:00Z');
const part = (day, options) => new Intl.DateTimeFormat('en-US', {timeZone: 'UTC', ...options}).format(asDate(day));
export const weekday = (day, length = 'long') => part(day, {weekday: length});
export const longDate = day => part(day, {month: 'long', day: 'numeric', year: 'numeric'});
export const shortDate = day => part(day, {day: 'numeric'}) + ' ' + part(day, {month: 'short'});
export const dayNumber = day => String(asDate(day).getUTCDate());
export const addDays = (day, count) => new Date(asDate(day).getTime() + count * 864e5).toISOString().slice(0, 10);
export const mondayOf = day => addDays(day, -(asDate(day).getUTCDay() + 6) % 7);
export function clock(time) {
  const [hour, minute] = time.split(':').map(Number);
  return (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}
export function calendarLink(booking) {
  const day = booking.day.replaceAll('-', '');
  const start = booking.time.replace(':', '') + '00';
  const end = String(Number(booking.time.slice(0, 2)) + 1).padStart(2, '0') + booking.time.slice(3) + '00';
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action: 'TEMPLATE',
    text: 'OtoGOAT assessment', dates: day + 'T' + start + '/' + day + 'T' + end, ctz: 'Asia/Manila',
    details: booking.vehicle + ' · ' + booking.service + ' · Reference ' + booking.reference,
    location: branchNamed(booking.branch).destination});
}
