"""Test the demo: python demo/check.py http://localhost:8787 <staff password>. It changes only sample data."""
import base64
import json
import re
import sys
import threading
import urllib.error
import urllib.request
import uuid

BASE, PASSWORD = sys.argv[1].rstrip("/"), sys.argv[2]


def call(path, data=None, staff=False, raw=False, **headers):
    headers = {"User-Agent": "demo-check", **{k.replace("_", "-"): v for k, v in headers.items()}}
    if data is not None:
        headers = {"Content-Type": "application/json", "Origin": BASE, **headers}
    if staff:
        headers["Authorization"] = "Basic " + base64.b64encode(f"staff:{PASSWORD}".encode()).decode()
    request = urllib.request.Request(BASE + path, None if data is None else json.dumps(data).encode(), headers)
    try:
        answer = urllib.request.urlopen(request, timeout=60)
    except urllib.error.HTTPError as error:
        answer = error
    body = answer.read()
    return (answer.status, body, answer.headers) if raw else (answer.status, json.loads(body or b"{}"))


def together(items):
    results = [None] * len(items)
    def run(n):
        results[n] = call("/api/bookings", items[n])
    threads = [threading.Thread(target=run, args=(n,)) for n in range(len(items))]
    [t.start() for t in threads]
    [t.join() for t in threads]
    return results


free = call("/api/availability?branch=New+Manila")[1]
free = call("/api/availability?branch=New+Manila&day=" + free["last"])[1]
day, times = free["day"], free["slots"]
assert len(times) >= 4, f"not enough free times on {day}"
key = uuid.uuid4().hex
book = dict(vehicle=" Tesla ", branch="New Manila", service="Tint", contact="0917 000 0001", day=day, time=times[0], plan="p")
made = []
try:
    results = together([{**book, "request": f"{n}{key[:20]}"} for n in range(12)])
    made += [r["reference"] for s, r in results if s == 201]
    assert sorted(s for s, _ in results) == [201] + [409] * 11, "12 customers for one time did not give one booking"
    results = together([{**book, "time": times[1], "request": key}] * 12)
    made += {r["reference"] for s, r in results if s == 201}
    assert all(s == 201 for s, _ in results) and len(made) == 2, "12 tries of one customer did not give one booking"
    first = results[0][1]
    assert first["vehicle"] == "Tesla" and first["contact"] == "0917 000 0001"
    status, record = call("/api/bookings", {**book, "time": times[2], "request": key})
    assert (status, record) == (201, {**first, "time": times[2]}), "a second try did not change the one booking"
    assert call("/api/bookings", {**book, "request": key})[0] == 409
    left = call(f"/api/availability?branch=New+Manila&day={day}")[1]["slots"]
    assert times[1] in left and times[0] not in left and times[2] not in left
    for query in ("branch=Cebu", "", "branch=New+Manila&day=2020-01-01", "branch=New+Manila&day=2027-02-30", "branch=New+Manila&day=x", "branch=Not+sure+yet"):
        assert call("/api/availability?" + query)[0] == 400, query

    for item in [{**book, "contact": "a"}, {**book, "contact": "me@example"}, {**book, "vehicle": "x" * 201}, {**book, "branch": "Not sure yet"}, {**book, "time": "09:15"},
                 {**book, "day": ""}, {**book, "request": 5}, {**book, "request": ""}, {**book, "plan": "x" * 2001}, {**book, "service": None}, [], {}, {**book, "contact": "x" * 9000}]:
        assert call("/api/bookings", item)[0] == 400, f"a bad request was accepted: {str(item)[:80]}"
    ask = {k: book[k] for k in ("vehicle", "branch", "service", "contact", "plan")}
    assert [call("/api/inquiries", {**ask, "request": key})[0] for _ in range(2)] == [200, 200]
    assert call("/api/events", {"kind": "view"})[0] == 200 and call("/api/events", {"kind": "other"})[0] == 400

    # Staff only, by each way to write the address.
    change = {"reference": made[0]}
    for path, data in (("/staff", None), ("/brand", None), ("/api/staff", None), ("/api/status", {"id": 1, "status": "Closed"}), ("/api/cancel-booking", change), ("/api/restore-booking", change)):
        assert call(path, data)[0] == 401, f"{path} is open without a password"
    for path in ("/staff.html", "/brand.html", "/%73taff", "/staff/", "//staff", "/pages/staff.html", "/server.py", "/worker.js", "/_headers", "/api/none", "/.git/config"):
        status, body, _ = call(path, raw=True)
        assert status in (401, 404) and b"back office" not in body.lower(), f"{path} is public: {status}"
    assert call("/staff", staff=True, raw=True)[0] == 200
    text = call("/api/staff", staff=True, raw=True)[1].decode()
    records = json.loads(text)
    assert "0917 000 0001" not in text, "the demo saved the contact of a visitor"
    mine = [i for i in records["inquiries"] if i["request"] == key]
    assert len(mine) == 1 and mine[0]["contact"] == "not-saved@example.com"
    number = mine[0]["id"]
    assert [call("/api/status", {"id": i, "status": s}, True)[0] for i, s in ((number, "Quoted"), (10**9, "Quoted"), (number, "Lost"))] == [200, 404, 400]
    assert call("/api/cancel-booking", change, True)[0] == 200 and call("/api/cancel-booking", {"reference": "none"}, True)[0] == 404
    assert call("/api/restore-booking", change, True)[0] == 200 and call("/api/cancel-booking", change, True)[0] == 200
    status, record = call("/api/bookings", {**book, "request": "next" + key[:20]})
    made.append(record["reference"])
    assert status == 201 and call("/api/restore-booking", change, True)[0] == 409

    # Other websites, the video in parts, the search engines and the files of the page.
    assert call("/api/bookings", book, Origin="https://example.com")[0] == 403
    assert call("/api/bookings", book, Content_Type="text/plain")[0] == 403
    size = int(call("/assets/lamborghini.mp4", raw=True, Range="bytes=0-1")[2]["Content-Range"].split("/")[1])
    for asked, status, sent in (("bytes=0-1", 206, 2), (f"bytes={size - 5}-", 206, 5), (f"bytes={size}-", 416, 0), ("junk", 200, size)):
        got = call("/assets/lamborghini.mp4", raw=True, Range=asked)
        assert (got[0], len(got[1])) == (status, sent), f"the video range {asked} is wrong"
    status, page, headers = call("/", raw=True)
    assert status == 200 and b"This is a demo." in page
    links = {link for link in re.findall(r'(?:src|href|poster|srcset)="(/assets/[^"#?]+)', page.decode())}
    for path in sorted(links - {"/assets/lamborghini.mp4"}) + ["/"]:
        status, _, headers = call(path, raw=True)
        assert status == 200, f"{path} does not load"
        assert "noindex" in headers["X-Robots-Tag"], f"{path} is not hidden from search engines"
    print("pass:", len(links), "files, 1 booking for each time, staff pages closed, contacts not saved")
finally:
    for reference in made:
        call("/api/cancel-booking", {"reference": reference}, True)
