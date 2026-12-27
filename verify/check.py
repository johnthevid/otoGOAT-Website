"""Checks of the booking rules on the real functions of server.py. It uses temporary databases only.

python verify/check.py          all checks
python verify/check.py cancel   one check
"""
import base64
import http.client
import json
import os
import sqlite3
import sys
import tempfile
import threading
from collections import deque
from datetime import datetime, timedelta
from pathlib import Path

TEMP = tempfile.TemporaryDirectory()
os.environ["OTOGOAT_DATA_DIR"] = TEMP.name
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server  # noqa: E402


class Clock(datetime):
    """The clock of server.py, set by the check."""
    value = datetime(2027, 1, 6, 8, 0, tzinfo=server.MANILA)

    @classmethod
    def now(cls, tz=None):
        return cls.value


server.datetime = Clock
SLOTS = (("New Manila", "2027-01-06", "09:00"), ("New Manila", "2027-01-06", "10:00"), ("Novaliches", "2027-01-06", "09:00"))
KEYS = (None, "a", "b")
MOST = 3  # bookings in one database


def reserve(db, slot, key):
    branch, day, time = slot
    return server.reserve(db, ("New car", branch, "Film", "you"), day, time, "new plan", key)


def rows(db):
    return [dict(r) for r in db.execute("SELECT * FROM bookings ORDER BY rowid")]


def database(state):
    """Make a database that is in this state: a list of (slot, key, cancelled)."""
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    server.create_tables(db)
    for n, (slot, key, cancelled) in enumerate(state):
        db.execute("INSERT INTO bookings(vehicle,branch,service,contact,day,time,reference,plan,request,cancelled) VALUES('Car',?,'Tint','me',?,?,?,'plan',?,?)",
                   (*(SLOTS[slot]), f"R{n}", KEYS[key], cancelled))
    db.commit()
    return db


def states():
    """Each state that reserve, cancel and restore can reach, with MOST bookings or fewer."""
    seen, queue = {()}, deque([()])
    while queue:
        state = queue.popleft()
        yield state
        active = {slot for slot, _, cancelled in state if not cancelled}
        used = {key for _, key, _ in state if key}
        after = []
        if len(state) < MOST:
            after += [(*state, (slot, key, 0)) for slot in range(3) if slot not in active for key in range(3) if key not in used]
        for n, (slot, key, cancelled) in enumerate(state):
            if not cancelled or slot not in active:
                after.append((*state[:n], (slot, key, 1 - cancelled), *state[n + 1:]))
        for item in after:
            if item not in seen:
                seen.add(item)
                queue.append(item)


def one_booking_for_one_slot(db):
    active = [(r["branch"], r["day"], r["time"]) for r in rows(db) if not r["cancelled"]]
    assert len(active) == len(set(active)), "two active bookings have the same slot"


def check_reserve():
    """reserve saves one record for a free slot, refuses a taken slot, and changes the one active booking of the same key."""
    count = 0
    for state in states():
        for slot in range(3):
            for key in range(3):
                db = database(state)
                before = rows(db)
                old = next((n for n, (_, k, _) in enumerate(state) if key and k == key), None)
                taken = any(s == slot and not cancelled and (key == 0 or k != key) for s, k, cancelled in state)
                expected = [dict(r) for r in before]
                if old is not None and before[old]["cancelled"]:
                    expected[old]["request"] = None
                    old = None
                try:
                    record = reserve(db, SLOTS[slot], KEYS[key])
                except server.Taken:
                    record = None
                assert not db.in_transaction, "the transaction stays open"
                now = rows(db)
                one_booking_for_one_slot(db)
                branch, day, time = SLOTS[slot]
                details = dict(vehicle="New car", branch=branch, service="Film", contact="you", day=day, time=time, plan="new plan")
                if taken:
                    assert now == before and record is None, "a taken slot was not refused, or a booking changed"
                elif old is not None:
                    expected[old].update(details)
                    assert now == expected, "the same key did not change its one booking"
                    assert record == {"reference": before[old]["reference"], **{k: v for k, v in details.items() if k != "plan"}}, "the answer is not the saved record"
                else:
                    assert now[:len(before)] == expected, "reserve changed a different booking"
                    assert len(now) == len(before) + 1, "a free slot did not give one new record"
                    new = now[-1]
                    assert record == {k: new[k] for k in ("reference", "vehicle", "branch", "service", "contact", "day", "time")}, "the answer is not the saved record"
                    assert (new["vehicle"], new["service"], new["contact"], new["plan"], new["cancelled"], new["request"]) == ("New car", "Film", "you", "new plan", 0, KEYS[key]), "a field was not saved"
                    assert (new["branch"], new["day"], new["time"]) == SLOTS[slot], "the wrong slot was saved"
                count += 1
    return f"{count} calls of reserve"


def check_cancel():
    """cancel and restore change one booking only, and restore refuses a slot that a different customer has."""
    count = 0
    for state in states():
        for n in range(len(state) + 1):
            for change in (server.cancel, server.restore):
                db = database(state)
                before = rows(db)
                active = {s for m, (s, _, cancelled) in enumerate(state) if m != n and not cancelled}
                refuse = change is server.restore and n < len(state) and state[n][0] in active
                try:
                    changed = change(db, f"R{n}")
                except server.Taken:
                    changed = None
                assert (changed is None) == refuse, "restore did not refuse a taken slot, or refused a free slot"
                if not refuse:
                    assert changed == (n < len(state)), "the number of changed bookings is wrong"
                expected = [dict(r) for r in before]
                if n < len(state) and not refuse:
                    expected[n]["cancelled"] = int(change is server.cancel)
                assert rows(db) == expected, "a different value changed"
                one_booking_for_one_slot(db)
                count += 1
    return f"{count} calls of cancel and restore"


def check_again():
    """After a cancel, a customer can always reserve that slot again (its time is not past)."""
    count = 0
    for state in states():
        for n, (slot, _, cancelled) in enumerate(state):
            if not cancelled:
                db = database(state)
                server.cancel(db, f"R{n}")
                assert reserve(db, SLOTS[slot], "new")["reference"] != f"R{n}"
                one_booking_for_one_slot(db)
                count += 1
    return f"{count} slots reserved again"


def check_schedule():
    """The server gives and accepts only times that are not past, from today to 30 days ahead, at a real branch."""
    count = 0
    for hour in range(24):
        for minute in (0, 1, 59):
            Clock.value = datetime(2027, 1, 6, hour, minute, tzinfo=server.MANILA)
            for ahead in (-1, 0, 1, 30, 31):
                day = (Clock.value + timedelta(days=ahead)).strftime("%Y-%m-%d")
                for branch in (*server.BRANCHES, "Cebu"):
                    good = 0 <= ahead <= 30 and branch in ("New Manila", "Ortigas Extension", "Novaliches")
                    try:
                        found = server.schedule(day, branch)
                    except ValueError:
                        found = None
                    assert (found is not None) == good, f"{day} at {branch} is wrong"
                    if good:
                        expected = [f"{h:02d}:00" for h in range(9, 17) if ahead or h * 60 > hour * 60 + minute]
                        assert found == dict(day=day, first="2027-01-06", last="2027-02-05", slots=expected), "the times are wrong"
                    count += 1
            for time in ("09:00", "16:00", "17:00", "09:30", "", None):
                free = time in ("09:00", "16:00") and int(time[:2]) * 60 > hour * 60 + minute
                db = database(())
                try:
                    reserve(db, ("New Manila", "2027-01-06", time), None)
                    saved = True
                except ValueError:
                    saved = False
                assert saved == free == bool(rows(db)) and not db.in_transaction, f"{time} at {hour}:{minute:02d} is wrong"
                count += 1
    for day in ("20270107", "2027-1-7", "tomorrow", "2027-02-30"):
        try:
            server.schedule(day, "New Manila")
        except ValueError:
            continue
        raise AssertionError(f"{day} was accepted")
    assert server.schedule("", "Novaliches")["day"] == "2027-01-06"
    return f"{count} days and times"


def check_requests():
    """On the real server: 20 requests at the same time give one booking, and only staff can see or change records."""
    Clock.value = datetime(2027, 1, 6, 16, 30, tzinfo=server.MANILA)
    with server.connect() as db:
        server.create_tables(db)
    web = server.Server(("127.0.0.1", 0), server.Handler)
    web.auth = b"Basic " + base64.b64encode(b"staff:test")
    server.PORT = web.server_address[1]
    host = f"localhost:{server.PORT}"
    threading.Thread(target=web.serve_forever, daemon=True).start()

    def call(path, data=None, staff=False, **headers):
        link = http.client.HTTPConnection("127.0.0.1", server.PORT, timeout=20)
        headers = {"Host": host, "Origin": "http://" + host, "Content-Type": "application/json", **{k.replace("_", "-"): v for k, v in headers.items()}}
        if staff:
            headers["Authorization"] = web.auth.decode()
        link.request("GET" if data is None else "POST", path, None if data is None else json.dumps(data), headers)
        answer = link.getresponse()
        body = answer.read()
        link.close()
        return answer.status, json.loads(body) if "json" in answer.headers["Content-Type"] else body

    def together(items):
        results = [None] * len(items)
        gate = threading.Barrier(len(items))

        def run(n):
            gate.wait()
            results[n] = call("/api/bookings", items[n])
        threads = [threading.Thread(target=run, args=(n,)) for n in range(len(items))]
        [t.start() for t in threads]
        [t.join() for t in threads]
        return results

    book = dict(vehicle=" Tesla ", branch="New Manila", service="Tint", contact="0917 000 0001", day="2027-01-07", time="09:00", plan="p")
    results = together([{**book, "contact": f"c{n}@example.com", "request": f"r{n}"} for n in range(20)])
    assert sorted(s for s, _ in results) == [201] + [409] * 19, "20 different customers did not give one booking"
    results = together([{**book, "time": "10:00", "request": "same"}] * 20)
    assert all(s == 201 for s, _ in results) and len({r["reference"] for _, r in results}) == 1, "20 tries of one customer did not give one booking"
    first = results[0][1]
    # Timing decides what a race does, so try many times.
    for n in range(24):
        again = {**book, "day": f"2027-01-{8 + n // 8:02d}", "time": f"{9 + n % 8:02d}:00", "request": f"again{n}"}
        answers = together([again] * 40)
        assert all(s == 201 for s, _ in answers) and len({r["reference"] for _, r in answers}) == 1, "40 tries of one customer did not give one booking"
    assert first["vehicle"] == "Tesla" and "plan" not in first
    # The customer did not get the answer, changes the contact and the time, and tries again.
    for change in ({"contact": "new@example.com"}, {"time": "16:00"}, {}):
        status, record = call("/api/bookings", {**book, "time": "10:00", "request": "same", **change})
        assert status == 201 and record == {**first, **change}, "a second try with a change did not change the one booking"
    assert call("/api/bookings", {**book, "request": "same"})[0] == 409

    # The first day with a free time. Today is past 16:00.
    day = call("/api/availability?branch=New+Manila")[1]
    assert day["day"] == "2027-01-07" and day["slots"] == [f"{h}:00" for h in range(11, 17)], "the free times are wrong"
    assert call("/api/availability?branch=New+Manila&day=2027-01-06")[1]["slots"] == []
    assert call("/api/availability?branch=Cebu")[0] == call("/api/availability")[0] == 400

    # Inquiries: one for each request key.
    ask = {k: book[k] for k in ("vehicle", "service", "contact", "plan")}
    for _ in range(2):
        assert call("/api/inquiries", {**ask, "branch": "Not sure yet", "request": "q"})[0] == 200
    assert call("/api/events", {"kind": "view"})[0] == 200
    bad = [{**book, "contact": " "}, {**book, "contact": "a"}, {**book, "contact": "me@example"}, {**book, "contact": "0917 12"}, {**book, "vehicle": "x" * 201}, {**book, "branch": "Not sure yet"}, {**book, "time": "09:15"}, {**book, "request": 5},
           {**book, "request": ""}, {**book, "plan": "x" * 2001}, {**book, "service": None}, [], {}, {**book, "contact": "x" * 9000}]
    for item in bad:
        assert call("/api/bookings", item)[0] == 400, f"a bad request was accepted: {str(item)[:80]}"
    assert call("/api/events", {"kind": "other"})[0] == 400

    # Staff only.
    change = {"reference": first["reference"]}
    for path, data in (("/staff", None), ("/brand", None), ("/api/staff", None), ("/api/status", {"id": 1, "status": "Closed"}), ("/api/cancel-booking", change), ("/api/restore-booking", change)):
        assert call(path, data)[0] == 401, f"{path} is open without a password"
    records = call("/api/staff", staff=True)[1]
    assert (len(records["bookings"]), len(records["inquiries"]), records["counts"], records["views"][-1]) == (26, 1, {"view": 1}, ["2027-01-06", 1])
    assert records["inquiries"][0]["status"] == "New" and records["inquiries"][0]["plan"] == "p"
    assert call("/api/status", {"id": 1, "status": "Quoted"}, True)[0] == 200
    assert call("/api/status", {"id": 9, "status": "Quoted"}, True)[0] == 404
    assert call("/api/status", {"id": 1, "status": "Lost"}, True)[0] == 400
    assert call("/api/cancel-booking", change, True)[0] == 200
    assert call("/api/cancel-booking", {"reference": "none"}, True)[0] == 404
    assert "10:00" in call("/api/availability?branch=New+Manila")[1]["slots"], "a cancelled slot is not free"
    assert call("/api/restore-booking", change, True)[0] == 200
    assert call("/api/cancel-booking", change, True)[0] == 200
    assert call("/api/bookings", {**book, "time": "10:00", "request": "next"})[0] == 201
    assert call("/api/restore-booking", change, True)[0] == 409
    records = call("/api/staff", staff=True)[1]
    assert records["inquiries"][0]["status"] == "Quoted"
    assert sum(not b["cancelled"] for b in records["bookings"]) == 26 and len(records["bookings"]) == 27

    # A video in parts, so that the time bar works.
    link = http.client.HTTPConnection("127.0.0.1", server.PORT, timeout=20)
    size = (server.ROOT / "assets/lamborghini.mp4").stat().st_size
    for asked, status, sent in (("bytes=0-1", 206, 2), (f"bytes={size - 5}-", 206, 5), (f"bytes={size}-", 416, 2), ("", 200, size)):
        link.request("GET", "/assets/lamborghini.mp4", headers={"Host": host, "Range": asked})
        answer = link.getresponse()
        assert (answer.status, len(answer.read())) == (status, sent), f"the video range {asked} is wrong"

    # Other websites and private files.
    assert call("/api/bookings", book, Origin="http://example.com")[0] == 403
    assert call("/api/bookings", book, Content_Type="text/plain")[0] == 403
    assert call("/", Host="example.com")[0] == 403
    for path in ("/server.py", "/README.md", "/assets/../server.py", "/.git/config", "/verify/check.py", "/assets/hero.mp4"):
        assert call(path)[0] == 404, f"{path} is public"
    for path in ("/", "/assets/js/site.js", "/assets/css/tokens.css", "/assets/porsche.webp"):
        assert call(path)[0] == 200, f"{path} does not load"
    web.shutdown()
    return "20 customers for one slot gave 1 booking, 20 tries of one customer gave 1 booking"


if __name__ == "__main__":
    checks = {name[6:]: item for name, item in globals().items() if name.startswith("check_")}
    failed = 0
    for name in sys.argv[1:] or checks:
        try:
            print("pass", name + ":", checks[name]())
        except AssertionError as error:
            failed = 1
            print("FAIL", name + ":", error or checks[name].__doc__)
    sys.exit(failed)
