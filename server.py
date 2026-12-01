"""Loopback-only OtoGOAT staff demo. Run with python server.py."""
import base64
import hmac
import json
import mimetypes
import os
import secrets
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv("OTOGOAT_DATA_DIR") or Path.home() / "AppData/Local/OtoGOAT")
BRANCHES = ("New Manila", "Ortigas Extension", "Novaliches", "Not sure yet")
STATUSES = ("New", "Contacted", "Quoted", "Closed")
CARS = {'porsche', 'green-suv', 'blue-crossover', 'olive-sedan', 'tesla-red', 'motorcycle', 'mustang', 'green-mustang'}
PORT = int(os.getenv("OTOGOAT_PORT", "8000"))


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
        if path in ("/staff", "/api/staff") and not self.staff():
            return
        if path == "/api/staff":
            with closing(connect()) as db, db:
                db.execute("BEGIN")
                counts = dict(db.execute("SELECT kind,count(*) FROM events GROUP BY kind"))
                rows = [dict(r) for r in db.execute("SELECT * FROM inquiries ORDER BY id DESC")]
            return self.reply(200, dict(counts=counts, inquiries=rows, statuses=STATUSES, branches=BRANCHES))
        media = {f"/assets/{slug}.webp" for slug in CARS | {"logo", "hero-poster"}}
        media.update(("/assets/hero.mp4", "/assets/lamborghini.mp4"))
        if path == "/api/media":
            return self.reply(200, sorted(p for p in media if (ROOT / p[1:]).is_file()))
        files = {"/": "index.html", "/index.html": "index.html", "/staff": "staff.html", "/site.js": "site.js"}
        name = files.get(path, path[1:] if path in media else "")
        file = ROOT / name
        if not name or not file.is_file():
            return self.reply(404, {})
        self.reply(200, file.read_bytes(), mimetypes.guess_type(name)[0] or "application/octet-stream")

    def do_POST(self):
        if not self.valid_host():
            return
        if self.headers.get("Origin") != "http://" + self.headers["Host"] or self.headers.get_content_type() != "application/json":
            return self.reply(403, {})
        if self.path == "/api/status" and not self.staff():
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 8192:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            with closing(connect()) as db, db:
                if self.path == "/api/inquiries":
                    fields = [data[k].strip() for k in ("vehicle", "branch", "service", "contact")]
                    if fields[1] not in BRANCHES or any(not s or len(s) > 200 for s in fields):
                        raise ValueError
                    db.execute("INSERT INTO inquiries(vehicle,branch,service,contact) VALUES(?,?,?,?)", fields)
                elif self.path == "/api/events":
                    if data["kind"] not in ("view", "cta", "quiz"):
                        raise ValueError
                    db.execute("INSERT INTO events(kind) VALUES(?)", (data["kind"],))
                elif self.path == "/api/status":
                    if data["status"] not in STATUSES or type(data["id"]) is not int:
                        raise ValueError
                    if not db.execute("UPDATE inquiries SET status=? WHERE id=?", (data["status"], data["id"])).rowcount:
                        return self.reply(404, {})
                else:
                    return self.reply(404, {})
        except (ValueError, KeyError, AttributeError, TypeError, OverflowError):
            return self.reply(400, {})
        except sqlite3.Error:
            return self.reply(503, {})
        self.reply(200, {"ok": True})


if __name__ == "__main__":
    DATA.mkdir(parents=True, exist_ok=True)
    with closing(connect()) as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS events(kind TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,
              vehicle TEXT, branch TEXT, service TEXT, contact TEXT, status TEXT DEFAULT 'New');
        """)
    password = os.getenv("OTOGOAT_STAFF_PASSWORD") or secrets.token_urlsafe(18)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    server.auth = b"Basic " + base64.b64encode(("staff:" + password).encode())
    print(f"Website http://localhost:{PORT}/   Staff http://localhost:{PORT}/staff", flush=True)
    print("Staff username: staff", flush=True)
    if not os.getenv("OTOGOAT_STAFF_PASSWORD"):
        print("Temporary staff password:", password, flush=True)
    server.serve_forever()
