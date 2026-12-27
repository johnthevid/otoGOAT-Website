# OtoGOAT local demo

Run **python server.py** from this folder with Python 3.10 or newer. Open http://localhost:8000 for the website and http://localhost:8000/staff for the staff back office. Sign in as staff using the temporary password printed in the terminal. Stop the server with Ctrl+C. A static file server cannot process inquiries.

SQLite records persist across restarts in the current user's AppData/Local/OtoGOAT folder. Set OTOGOAT_DATA_DIR to use a separate test database. OTOGOAT_PORT overrides port 8000. OTOGOAT_STAFF_PASSWORD may be provided privately through the environment. Otherwise the password changes on restart. Close the browser session to clear cached HTTP authentication.

The inbox starts empty. The local server records public page loads, action clicks and finished estimates without collecting visitor identifiers. Inquiry contact details are visible to signed-in staff. The inquiry rate is submissions divided by recorded page loads, not a unique visitor or sales conversion rate. Reloads and repeat actions count. Failed analytics requests are omitted. The branch filter and the search change the inquiries, the calendar and the customers. They do not change the website activity.

The demo binds to loopback and serves only explicitly allowed files. Keep SQLite files and passwords outside the repository. Before public hosting, provide HTTPS, individual staff accounts, production session and access management, abuse controls, and a contact-data retention and backup policy. The local calendar reserves one 60-minute assessment per branch per hour from 09:00 through 16:00 Manila time, daily, up to 30 days ahead. These are demo hours. Staff can cancel a reservation to release a slot, and restore it if the slot is still free. If the connection fails, a second try does not make a second booking. Email and external shop calendars are not connected.

The garage contains all eight supplied vehicle photographs, including the motorcycle. The original Porsche photo supplies the hero background and video poster. `assets/hero.mp4` (the Li Auto L9 footage) stays in the project, but the new design does not use it. The Lamborghini PPF video is on the About page.

## Design system

Open http://localhost:8000/brand to see the brand and each component. Sign in with the staff password. `DESIGN.md` has the rules. `assets/css/tokens.css` has the values, `components.css` has the parts and `site.css`, `booked.css` and `staff.css` have the page layouts. `assets/js` has the code. Restart the server after you add a file to `assets`.

## Maps

The map pictures in `assets/map` come from Overture Maps and OpenStreetMap data. Keep the credit on the page. They do not need a map service or a key.

## Checks

Run `python verify/check.py`. It uses a temporary database and no other software. It checks the booking rules on the real server code. `node verify/logic.mjs` checks the sample prices, the dates and the calendar links. `verify/ledger.tsv` lists each rule and how we showed that its check can fail.

The public demo on Cloudflare is in `demo`. Read `demo/README.md` before you publish a change.
