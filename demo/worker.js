// The public demo of the website on Cloudflare. It has the same rules as server.py, with three differences:
// it holds sample data, it does not save the contact details of a visitor, and it starts again each day.
import {DurableObject} from 'cloudflare:workers';
import home from './pages/index.html';
import staff from './pages/staff.html';
import brand from './pages/brand.html';
import FILES from './files/list.js';

const BRANCHES = ['New Manila', 'Ortigas Extension', 'Novaliches', 'Not sure yet'];
const STATUSES = ['New', 'Contacted', 'Quoted', 'Closed'];
const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const PAGES = {'/': home, '/index.html': home, '/staff': staff, '/brand': brand};
const STAFF_ONLY = ['/staff', '/brand', '/api/staff', '/api/status', '/api/cancel-booking', '/api/restore-booking'];
const HIDDEN = 'not-saved@example.com';
const MOST_INQUIRIES = 200;
const MOST_EVENTS = 5000;

class Refused extends Error {
  constructor(status) { super(String(status)); this.status = status; }
}
const need = fact => { if (!fact) throw new Refused(400); };

const manila = () => new Date(Date.now() + 8 * 3600e3).toISOString();  // Manila time, with no summer time
const today = () => manila().slice(0, 10);
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const isDay = day => /^\d{4}-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day)) && addDays(day, 0) === day;
const reachable = contact => /[^\s@]@[^\s@]+\.[^\s@]/.test(contact) || (contact.match(/[0-9]/g) || []).length >= 7;

function schedule(day, branch) {
  const now = manila();
  const first = now.slice(0, 10);
  const last = addDays(first, 30);
  day ||= first;
  need(BRANCHES.slice(0, 3).includes(branch) && typeof day === 'string' && isDay(day) && day >= first && day <= last);
  return {day, first, last, slots: SLOTS.filter(slot => day > first || slot > now.slice(11, 16))};
}

// One object holds all the data. No method waits for anything, so two customers cannot change the data at the same time.
export class Shop extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS bookings(reference TEXT PRIMARY KEY, vehicle TEXT NOT NULL, branch TEXT NOT NULL, service TEXT NOT NULL,
        contact TEXT NOT NULL, day TEXT NOT NULL, time TEXT NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0, plan TEXT NOT NULL DEFAULT '', request TEXT UNIQUE);
      CREATE UNIQUE INDEX IF NOT EXISTS active_branch_slot ON bookings(branch,day,time) WHERE cancelled=0;
      CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP, vehicle TEXT, branch TEXT, service TEXT,
        contact TEXT, status TEXT DEFAULT 'New', plan TEXT NOT NULL DEFAULT '', request TEXT UNIQUE);
      CREATE TABLE IF NOT EXISTS events(kind TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(kind, day));
      CREATE TABLE IF NOT EXISTS sample(day TEXT);`);
  }
  rows(query, ...values) { return this.sql.exec(query, ...values).toArray(); }
  change(query, ...values) { return this.sql.exec(query + ' RETURNING 1', ...values).toArray().length; }

  // The first request of a new day removes the old data and writes the samples.
  fill() {
    const day = today();
    if (this.rows('SELECT day FROM sample')[0]?.day === day) return;
    for (const table of ['bookings', 'inquiries', 'events', 'sample']) this.sql.exec('DELETE FROM ' + table);
    const bookings = [
      [0, '16:00', 'Ford Territory', 0, 'Ceramic Tint'], [1, '10:00', 'Tesla Model 3', 1, 'Auto Detailing'], [1, '13:00', 'Toyota Vios', 2, 'Restoration'],
      [2, '10:00', 'Porsche Cayenne', 0, 'Paint Protection Film'], [2, '10:00', 'Ducati Monster', 2, 'Graphene Coating']];
    bookings.forEach(([n, time, vehicle, branch, service], i) => this.sql.exec(
      'INSERT INTO bookings(reference,vehicle,branch,service,contact,day,time) VALUES(?,?,?,?,?,?,?)',
      this.reference(), vehicle, BRANCHES[branch], service, 'customer.' + (i + 1) + '@example.com', addDays(day, n), time));
    const inquiries = [['ZEEKR', 0, 'Graphene Coating'], ['Green Ford Mustang', 1, 'Paint Protection Film, Ceramic Tint'], ['Tesla Model Y', 2, 'Ceramic Tint'], ['Honda City', 0, 'Not sure yet']];
    inquiries.forEach(([vehicle, branch, service], i) => this.sql.exec(
      'INSERT INTO inquiries(vehicle,branch,service,contact) VALUES(?,?,?,?)', vehicle, BRANCHES[branch], service, 'customer.' + (i + 6) + '@example.com'));
    [14, 22, 17, 31, 26, 38, 9].forEach((n, i) => this.sql.exec('INSERT INTO events VALUES(?,?,?)', 'view', addDays(day, i - 6), n));
    this.sql.exec("INSERT INTO events VALUES('cta',?,41),('quiz',?,12)", day, day);
    this.sql.exec('INSERT INTO sample VALUES(?)', day);
  }
  reference() { return [...crypto.getRandomValues(new Uint8Array(6))].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase(); }

  // Returns [status, answer]. An error gives back all the changes of the request.
  answer(path, data) {
    try {
      return this.ctx.storage.transactionSync(() => { this.fill(); return this.route(path, data); });
    } catch (error) {
      if (error instanceof Refused) return [error.status, {}];
      if (/UNIQUE constraint/.test(error.message)) return [409, {}];
      console.error(error);
      return [503, {}];
    }
  }
  route(path, data) {
    switch (path) {
      case '/api/availability': return [200, this.availability(data.branch, data.day)];
      case '/api/staff': return [200, this.records()];
      case '/api/bookings': return [201, this.reserve(this.read(data), data)];
      case '/api/inquiries': this.inquire(this.read(data)); break;
      case '/api/events':
        need(['view', 'cta', 'quiz'].includes(data.kind));
        this.sql.exec('INSERT INTO events VALUES(?,?,1) ON CONFLICT DO UPDATE SET n=min(n+1,?)', data.kind, today(), MOST_EVENTS);
        break;
      case '/api/status':
        need(STATUSES.includes(data.status) && Number.isInteger(data.id));
        if (!this.change('UPDATE inquiries SET status=? WHERE id=?', data.status, data.id)) throw new Refused(404);
        break;
      case '/api/cancel-booking':
      case '/api/restore-booking':
        need(typeof data.reference === 'string');
        if (!this.change('UPDATE bookings SET cancelled=? WHERE reference=?', path === '/api/cancel-booking' ? 1 : 0, data.reference)) throw new Refused(404);
        break;
      default: throw new Refused(404);
    }
    return [200, {ok: true}];
  }
  read(data) {
    const [vehicle, branch, service, contact] = ['vehicle', 'branch', 'service', 'contact'].map(key => {
      need(typeof data[key] === 'string');
      const text = data[key].trim();
      need(text && text.length <= 200);
      return text;
    });
    const {plan = '', request = null} = data;
    need(BRANCHES.includes(branch) && reachable(contact) && typeof plan === 'string' && plan.length <= 2000);
    need(request === null || typeof request === 'string' && request.length > 0 && request.length <= 64);
    return {vehicle, branch, service, contact, plan, request};
  }
  availability(branch, day) {
    let result = schedule(day, branch);
    for (;;) {
      const taken = this.rows('SELECT time FROM bookings WHERE branch=? AND day=? AND cancelled=0', branch, result.day).map(row => row.time);
      result.slots = result.slots.filter(slot => !taken.includes(slot));
      // With no date from the customer, give the first date that has a free time.
      if (day || result.slots.length || result.day === result.last) return result;
      result = schedule(addDays(result.day, 1), branch);
    }
  }
  // One request key has one active booking. A second try replaces the details.
  reserve({vehicle, branch, service, contact, plan, request}, {day, time}) {
    let old;
    if (request) {
      this.sql.exec('UPDATE bookings SET request=NULL WHERE request=? AND cancelled=1', request);
      old = this.rows('SELECT * FROM bookings WHERE request=?', request)[0];
    }
    if (!(old && old.branch === branch && old.day === day && old.time === time)) need(day && schedule(day, branch).slots.includes(time));
    const reference = old?.reference || this.reference();
    if (old) this.sql.exec('UPDATE bookings SET vehicle=?,branch=?,service=?,day=?,time=?,plan=? WHERE reference=?', vehicle, branch, service, day, time, plan, reference);
    else this.sql.exec('INSERT INTO bookings(vehicle,branch,service,contact,day,time,reference,plan,request) VALUES(?,?,?,?,?,?,?,?,?)', vehicle, branch, service, HIDDEN, day, time, reference, plan, request);
    return {reference, vehicle, branch, service, contact, day, time};  // the visitor sees the contact, but the demo does not save it
  }
  inquire({vehicle, branch, service, plan, request}) {
    this.sql.exec(`INSERT INTO inquiries(vehicle,branch,service,contact,plan,request) VALUES(?,?,?,?,?,?)
      ON CONFLICT(request) DO UPDATE SET vehicle=excluded.vehicle,branch=excluded.branch,service=excluded.service,plan=excluded.plan`, vehicle, branch, service, HIDDEN, plan, request);
    this.sql.exec('DELETE FROM inquiries WHERE id <= (SELECT max(id) FROM inquiries) - ?', MOST_INQUIRIES);
  }
  records() {
    const day = today();
    const views = Object.fromEntries(this.rows("SELECT day,n FROM events WHERE kind='view'").map(row => [row.day, row.n]));
    return {
      bookings: this.rows('SELECT * FROM bookings ORDER BY day,time,branch'),
      counts: Object.fromEntries(this.rows('SELECT kind,sum(n) AS n FROM events GROUP BY kind').map(row => [row.kind, row.n])),
      inquiries: this.rows('SELECT * FROM inquiries ORDER BY id DESC'), statuses: STATUSES, branches: BRANCHES,
      views: [6, 5, 4, 3, 2, 1, 0].map(n => addDays(day, -n)).map(one => [one, views[one] || 0]), today: day, now: manila().slice(11, 16)
    };
  }
}

const HEADERS = {'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin'};
const reply = (status, body, headers) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {status,
  headers: {...HEADERS, 'Cache-Control': 'no-store', 'Content-Type': typeof body === 'string' ? 'text/html; charset=utf-8' : 'application/json', ...headers}});

// Compare hashes, so that the time of the answer tells nothing about the password. With no password, nobody signs in.
async function signedIn(request, password) {
  if (!password) return false;
  const hash = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const [given, right] = await Promise.all([hash(request.headers.get('Authorization') || ''), hash('Basic ' + btoa('staff:' + password))]);
  return crypto.subtle.timingSafeEqual(given, right);
}

// Safari needs parts of the video.
function file(request, [type, version, bytes]) {
  const size = bytes.byteLength;
  const headers = {...HEADERS, 'Content-Type': type, 'Cache-Control': 'public, max-age=300', ETag: `"${version}"`, 'Accept-Ranges': 'bytes'};
  if ((request.headers.get('If-None-Match') || '').includes(version)) return new Response(null, {status: 304, headers});
  const asked = type === 'video/mp4' && /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!asked) return new Response(bytes, {headers});
  const first = Number(asked[1]);
  const last = Math.min(asked[2] ? Number(asked[2]) : size - 1, size - 1);
  if (first > last) return new Response(null, {status: 416, headers: {...headers, 'Content-Range': `bytes */${size}`}});
  return new Response(bytes.slice(first, last + 1), {status: 206, headers: {...headers, 'Content-Range': `bytes ${first}-${last}/${size}`}});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (!read && request.method !== 'POST') return reply(405, {});
    if (!read && (request.headers.get('Origin') !== url.origin || (request.headers.get('Content-Type') || '').split(';')[0].trim() !== 'application/json')) return reply(403, {});
    if (STAFF_ONLY.includes(path) && !await signedIn(request, env.STAFF_PASSWORD)) return reply(401, {}, {'WWW-Authenticate': 'Basic realm="OtoGOAT staff demo"'});
    if (read && Object.hasOwn(PAGES, path)) return reply(200, PAGES[path]);
    if (read && Object.hasOwn(FILES, path)) return file(request, FILES[path]);

    let data;
    if (read) {
      if (path !== '/api/availability' && path !== '/api/staff') return reply(404, {});
      data = {branch: url.searchParams.get('branch'), day: url.searchParams.get('day') || ''};
    } else {
      if (path === '/api/availability' || path === '/api/staff') return reply(404, {});
      const size = Number(request.headers.get('Content-Length'));
      if (!(size > 0 && size <= 8192)) return reply(400, {});
      try { data = await request.json(); } catch { return reply(400, {}); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, {});
    }
    const [status, body] = await env.SHOP.get(env.SHOP.idFromName('demo')).answer(path, data);
    return reply(status, body);
  }
};
