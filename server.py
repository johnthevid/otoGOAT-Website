"""Loopback-only OtoGOAT staff demo. Run with python server.py."""
import base64
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from datetime import date, datetime, timedelta, timezone

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv("OTOGOAT_DATA_DIR") or Path.home() / "AppData/Local/OtoGOAT")
BRANCHES = ("New Manila", "Ortigas Extension", "Novaliches", "Not sure yet")
STATUSES = ("New", "Contacted", "Quoted", "Closed")
CARS = {'porsche', 'green-suv', 'blue-crossover', 'olive-sedan', 'tesla-red', 'motorcycle', 'mustang', 'green-mustang'}
# Design system files: only these folders and file types are public.
STATIC = {".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"}
DESIGN = {f"/assets/{folder}/{file.name}" for folder in ("css", "js", "fonts", "brand", "photos", "map")
          for file in (ROOT / "assets" / folder).glob("*") if file.suffix in STATIC}
PORT = int(os.getenv("OTOGOAT_PORT", "8000"))


MANILA = timezone(timedelta(hours=8))
SLOT_TIMES = tuple(f"{hour:02d}:00" for hour in range(9, 17))


def schedule(day, branch):
    now = datetime.now(MANILA)
    first = now.date()
    last = first + timedelta(days=30)
    if not day:
        day = first.isoformat()
    chosen = date.fromisoformat(day)
    if branch not in BRANCHES[:-1] or day != chosen.isoformat() or not first <= chosen <= last:
        raise ValueError
    slots = [t for t in SLOT_TIMES if chosen > first or t > now.strftime("%H:%M")]
    return dict(day=day, first=first.isoformat(), last=last.isoformat(), slots=slots)


class Taken(Exception):
    """Another active booking has this branch, day and time."""


def reachable(contact):
    """An email address, or a telephone number with 7 digits or more. The page has the same rule in logic.js."""
    return bool(re.search(r"[^\s@]@[^\s@]+\.[^\s@]", contact)) or len(re.findall(r"[0-9]", contact)) >= 7


def booking_record(row):
    return {k: row[k] for k in ("reference", "vehicle", "branch", "service", "contact", "day", "time")}


def reserve(db, fields, day, slot, plan="", request=None):
    """Save one booking and return its record.

    One request key has one active booking. If the customer did not get our answer and sends the key again,
    the new details replace the old ones."""
    if db.in_transaction:
        db.commit()
    db.execute("BEGIN IMMEDIATE")
    if request:
        # Staff cancelled it: a new try is a new booking.
        db.execute("UPDATE bookings SET request=NULL WHERE request=? AND cancelled=1", (request,))
        old = db.execute("SELECT * FROM bookings WHERE request=?", (request,)).fetchone()
    else:
        old = None
    same_slot = old and (old["branch"], old["day"], old["time"]) == (fields[1], day, slot)
    if not same_slot and (not day or slot not in schedule(day, fields[1])["slots"]):
        db.rollback()
        raise ValueError
    reference = old["reference"] if old else secrets.token_hex(6).upper()
    try:
        if old:
            db.execute("UPDATE bookings SET vehicle=?,branch=?,service=?,contact=?,day=?,time=?,plan=? WHERE reference=?",
                       (*fields, day, slot, plan, reference))
        else:
            db.execute("INSERT INTO bookings(vehicle,branch,service,contact,day,time,reference,plan,request) VALUES(?,?,?,?,?,?,?,?,?)",
                       (*fields, day, slot, reference, plan, request))
    except sqlite3.IntegrityError:
        db.rollback()
        raise Taken from None
    db.commit()
    return booking_record(db.execute("SELECT * FROM bookings WHERE reference=?", (reference,)).fetchone())


def cancel(db, reference):
    return db.execute("UPDATE bookings SET cancelled=1 WHERE reference=?", (reference,)).rowcount


def restore(db, reference):
    try:
        return db.execute("UPDATE bookings SET cancelled=0 WHERE reference=?", (reference,)).rowcount
    except sqlite3.IntegrityError:
        raise Taken from None


def create_tables(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS bookings(reference TEXT PRIMARY KEY, vehicle TEXT NOT NULL, branch TEXT NOT NULL,
          service TEXT NOT NULL, contact TEXT NOT NULL, day TEXT NOT NULL, time TEXT NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0);
        CREATE UNIQUE INDEX IF NOT EXISTS active_branch_slot ON bookings(branch,day,time) WHERE cancelled=0;
        CREATE TABLE IF NOT EXISTS events(kind TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,
          vehicle TEXT, branch TEXT, service TEXT, contact TEXT, status TEXT DEFAULT 'New');
    """)
    # Columns that newer versions add to an older database.
    added = {"inquiries": ("plan TEXT NOT NULL DEFAULT ''", "request TEXT"),
             "bookings": ("plan TEXT NOT NULL DEFAULT ''", "request TEXT"),
             "events": ("day TEXT",)}
    for table, columns in added.items():
        present = {row[1] for row in db.execute(f"PRAGMA table_info({table})")}
        for column in columns:
            if column.split()[0] not in present:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {column}")
    for table in ("inquiries", "bookings"):
        db.execute(f"CREATE UNIQUE INDEX IF NOT EXISTS one_{table}_request ON {table}(request)")
    db.commit()


def connect():
    db = sqlite3.connect(DATA / "inquiries.sqlite3")
    db.row_factory = sqlite3.Row
    return db


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data, mime="application/json", headers=()):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        for key, value in headers:
            self.send_header(key, value)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def video(self, file):
        """Send a video in parts. The browser asks for a range when the customer moves the time bar."""
        size = file.stat().st_size
        first, last, status = 0, size - 1, 200
        asked = re.fullmatch(r"bytes=([0-9]+)-([0-9]*)", self.headers.get("Range", ""))
        if asked:
            first, last, status = int(asked[1]), min(int(asked[2] or last), last), 206
            if first > last:
                return self.reply(416, {}, headers=[("Content-Range", f"bytes */{size}")])
        self.send_response(status)
        self.send_header("Content-Type", "video/mp4")
        self.send_header("Content-Length", str(last - first + 1))
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", f"bytes {first}-{last}/{size}")
        self.end_headers()
        with file.open("rb") as stream:
            stream.seek(first)
            left = last - first + 1
            try:
                while left > 0 and (part := stream.read(min(left, 262144))):
                    self.wfile.write(part)
                    left -= len(part)
            except ConnectionError:
                self.close_connection = True  # the customer closed the video

    def staff(self):
        if hmac.compare_digest(self.headers.get("Authorization", "").encode(), self.server.auth):
            return True
        self.reply(401, {}, headers=[("WWW-Authenticate", 'Basic realm="OtoGOAT staff"')])
        return False

    def valid_host(self):
        if self.headers.get("Host") in (f"localhost:{PORT}", f"127.0.0.1:{PORT}"):
            return True
        self.reply(403, {})
        return False

    def do_GET(self):
        if not self.valid_host():
            return
        path = urlsplit(self.path).path
        if path in ("/staff", "/api/staff", "/brand") and not self.staff():
            return
        if path == "/api/availability":
            query = parse_qs(urlsplit(self.path).query)
            try:
                branch, day = query["branch"][0], query.get("day", [""])[0]
                result = schedule(day, branch)
                with closing(connect()) as db:
                    while True:
                        taken = {r[0] for r in db.execute("SELECT time FROM bookings WHERE branch=? AND day=? AND cancelled=0", (branch, result["day"]))}
                        result["slots"] = [t for t in result["slots"] if t not in taken]
                        # With no date from the customer, give the first date that has a free time.
                        if day or result["slots"] or result["day"] == result["last"]:
                            break
                        result = schedule((date.fromisoformat(result["day"]) + timedelta(days=1)).isoformat(), branch)
                return self.reply(200, result)
            except (KeyError, ValueError):
                return self.reply(400, {})
        if path == "/api/staff":
            with closing(connect()) as db, db:
                db.execute("BEGIN")
                counts = dict(db.execute("SELECT kind,count(*) FROM events GROUP BY kind"))
                bookings = [dict(r) for r in db.execute("SELECT * FROM bookings ORDER BY day,time,branch")]
                rows = [dict(r) for r in db.execute("SELECT * FROM inquiries ORDER BY id DESC")]
                per_day = dict(db.execute("SELECT day,count(*) FROM events WHERE kind='view' AND day IS NOT NULL GROUP BY day"))
            now = datetime.now(MANILA)
            week = [(now.date() - timedelta(days=n)).isoformat() for n in range(6, -1, -1)]
            return self.reply(200, dict(bookings=bookings, counts=counts, inquiries=rows, statuses=STATUSES, branches=BRANCHES,
                                        views=[[d, per_day.get(d, 0)] for d in week], today=now.date().isoformat(), now=now.strftime("%H:%M")))
        media = {f"/assets/{slug}.webp" for slug in CARS | {"logo", "hero-poster", "lamborghini-poster", "new-manila"}}
        media.add("/assets/lamborghini.mp4")
        files = {"/": "index.html", "/index.html": "index.html", "/staff": "staff.html", "/brand": "brand.html"}
        name = files.get(path, path[1:] if path in media or path in DESIGN else "")
        file = ROOT / name
        if not name or not file.is_file():
            return self.reply(404, {})
        if file.suffix == ".mp4":
            return self.video(file)
        self.reply(200, file.read_bytes(), STATIC.get(file.suffix) or mimetypes.guess_type(name)[0] or "application/octet-stream")

    def do_POST(self):
        if not self.valid_host():
            return
        if self.headers.get("Origin") != "http://" + self.headers["Host"] or self.headers.get_content_type() != "application/json":
            return self.reply(403, {})
        if self.path in ("/api/status", "/api/cancel-booking", "/api/restore-booking") and not self.staff():
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 8192:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            with closing(connect()) as db, db:
                if self.path in ("/api/inquiries", "/api/bookings"):
                    fields = [data[k].strip() for k in ("vehicle", "branch", "service", "contact")]
                    if fields[1] not in BRANCHES or any(not s or len(s) > 200 for s in fields) or not reachable(fields[3]):
                        raise ValueError
                    plan = data.get("plan", "")
                    if not isinstance(plan, str) or len(plan) > 2000:
                        raise ValueError
                    request = data.get("request")
                    if request is not None and not (isinstance(request, str) and 0 < len(request) <= 64):
                        raise ValueError
                    if self.path == "/api/bookings":
                        return self.reply(201, reserve(db, fields, data["day"], data["time"], plan, request))
                    db.execute("INSERT INTO inquiries(vehicle,branch,service,contact,plan,request) VALUES(?,?,?,?,?,?) "
                               "ON CONFLICT(request) DO UPDATE SET vehicle=excluded.vehicle,branch=excluded.branch,service=excluded.service,contact=excluded.contact,plan=excluded.plan",
                               (*fields, plan, request))
                elif self.path in ("/api/cancel-booking", "/api/restore-booking"):
                    change = cancel if self.path == "/api/cancel-booking" else restore
                    if not change(db, data["reference"]):
                        return self.reply(404, {})
                elif self.path == "/api/events":
                    if data["kind"] not in ("view", "cta", "quiz"):
                        raise ValueError
                    db.execute("INSERT INTO events(kind,day) VALUES(?,?)", (data["kind"], datetime.now(MANILA).date().isoformat()))
                elif self.path == "/api/status":
                    if data["status"] not in STATUSES or type(data["id"]) is not int:
                        raise ValueError
                    if not db.execute("UPDATE inquiries SET status=? WHERE id=?", (data["status"], data["id"])).rowcount:
                        return self.reply(404, {})
                else:
                    return self.reply(404, {})
        except (ValueError, KeyError, AttributeError, TypeError, OverflowError):
            return self.reply(400, {})
        except (Taken, sqlite3.IntegrityError):
            return self.reply(409, {})
        except sqlite3.Error:
            return self.reply(503, {})
        self.reply(200, {"ok": True})


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # The default of 5 refuses customers who press the button at the same time.


if __name__ == "__main__":
    DATA.mkdir(parents=True, exist_ok=True)
    with closing(connect()) as db:
        create_tables(db)
    password = os.getenv("OTOGOAT_STAFF_PASSWORD") or secrets.token_urlsafe(18)
    server = Server(("127.0.0.1", PORT), Handler)
    server.auth = b"Basic " + base64.b64encode(("staff:" + password).encode())
    print(f"Website http://localhost:{PORT}/   Staff http://localhost:{PORT}/staff", flush=True)
    print("Staff username: staff", flush=True)
    if not os.getenv("OTOGOAT_STAFF_PASSWORD"):
        print("Temporary staff password:", password, flush=True)
    server.serve_forever()
