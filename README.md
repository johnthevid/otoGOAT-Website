# OtoGOAT local demo

Run **python server.py** from this folder with Python 3.10 or newer. Open http://localhost:8000 for the website and http://localhost:8000/staff for the inbox. Sign in as staff using the temporary password printed in the terminal. Stop the server with Ctrl+C. A static file server cannot process inquiries.

SQLite records persist across restarts in the current user's AppData/Local/OtoGOAT folder. Set OTOGOAT_DATA_DIR to use a separate test database. OTOGOAT_PORT overrides port 8000. OTOGOAT_STAFF_PASSWORD may be provided privately through the environment. Otherwise the password changes on restart. Close the browser session to clear cached HTTP authentication.

The inbox starts empty. The local server records public page loads, action clicks and quiz results without collecting visitor identifiers. Inquiry contact details are visible to signed-in staff. The inquiry rate is submissions divided by recorded page loads, not a unique visitor or sales conversion rate. Reloads and repeat actions count. Failed analytics requests are omitted. Branch selection filters the inbox only.

The demo binds to loopback and serves only explicitly allowed files. Keep SQLite files and passwords outside the repository. Before public hosting, provide HTTPS, individual staff accounts, production session and access management, abuse controls, and a contact-data retention and backup policy. The local calendar reserves one 60-minute assessment per branch per hour from 09:00 through 16:00 Manila time, daily, up to 30 days ahead. These are demo hours. Staff can cancel reservations to release a slot. Email and external shop calendars are not connected.

The garage contains all eight supplied vehicle photographs, including the motorcycle. The original Porsche photo supplies the hero background and video poster. The hero plays the supplied Li Auto L9 footage when motion is enabled. The process section features the Lamborghini PPF video.

## Design system

Open http://localhost:8000/brand to see the brand and each component. Sign in with the staff password. `DESIGN.md` has the rules. `assets/css/tokens.css` has the values, `components.css` has the parts and `site.css` has the page layout. Restart the server after you add a file to `assets/css`, `assets/fonts` or `assets/brand`.
