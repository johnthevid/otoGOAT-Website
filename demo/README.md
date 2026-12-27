# Public demo on Cloudflare

This folder publishes the website as the Worker `otogoat-demo`. `worker.js` has the same rules as `server.py`. A change to the rules in one file must also be made in the other file.

Differences from the local demo:

- The data is sample data. The first request of each day (Manila time) removes all changes and writes the samples again.
- It does not save the email or phone number of a visitor. The staff pages show `not-saved@example.com`.
- Search engines must not show it (`X-Robots-Tag: noindex`).
- The video is smaller. All files are inside the Worker, which can have 64 MiB.

To publish a change, you need Python, ffmpeg, Node and access to the Cloudflare account:

1. `python demo/build.py`
2. `cd demo`, then `npx wrangler@4 deploy`
3. `python demo/check.py <address> <staff password>`

The staff password is the Worker secret `STAFF_PASSWORD`. To change it: `npx wrangler@4 secret put STAFF_PASSWORD`. If there is no password, the staff pages stay closed.

For a local test, put `STAFF_PASSWORD=test` in `demo/.dev.vars` and run `npx wrangler@4 dev`. Do not use this demo for real customers.
