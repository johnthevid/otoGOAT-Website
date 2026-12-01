# OtoGOAT local demo

Run **python server.py** from this folder with Python 3.10 or newer. Open http://localhost:8000 for the website and http://localhost:8000/staff for the inbox. Sign in as staff using the temporary password printed in the terminal. Stop the server with Ctrl+C. A static file server cannot process inquiries.

SQLite records persist across restarts in the current user's AppData/Local/OtoGOAT folder. Set OTOGOAT_DATA_DIR to use a separate test database. OTOGOAT_PORT overrides port 8000. OTOGOAT_STAFF_PASSWORD may be provided privately through the environment. Otherwise the password changes on restart. Close the browser session to clear cached HTTP authentication.

The inbox starts empty. The local server records public page loads, action clicks and quiz results without collecting visitor identifiers. Inquiry contact details are visible to signed-in staff. The inquiry rate is submissions divided by recorded page loads, not a unique visitor or sales conversion rate. Reloads and repeat actions count. Failed analytics requests are omitted. Branch selection filters the inbox only.

The demo binds to loopback and serves only explicitly allowed files. Keep SQLite files and passwords outside the repository. Before public hosting, provide HTTPS, individual staff accounts, production session and access management, abuse controls, and a contact-data retention and backup policy. The demo does not send emails or make bookings.

Only original supplied media should be added. The site picks up available files on reload from assets: porsche.webp, model-y.webp, hilux.webp, mini.webp, tesla-red.webp, mustang.webp, zeekr.webp, hero.mp4 and lamborghini.mp4. The included hero poster is a still from the supplied Li Auto L9 footage. The second video shows the Lamborghini PPF reference. The garage remains empty until original vehicle photos are added. Video playback depends on browser support and motion preferences.
