# Project analysis: OtoGOAT website

Date: 2026-12-26, updated 2026-12-27 for the new website. Examined version: commit `7e53bb5`, before the design system. Three parallel checks were made: design, code and brand. "Tested" means that we saw the result. "Read" means that it comes from the code.

## What is there

- One page (`index.html`) shows seven views: home, services, garage, branches, about, contact and the booking confirmation.
- `assets/js/` has one file for each part: home, planner, map, contact, booking confirmation and staff. `logic.js` has the data and the rules without a page.
- `server.py` serves the files and keeps inquiries, bookings and click counts in SQLite.
- `staff.html` is the back office behind one shared password: today, inquiries, calendar, customers and website activity.
- The project is a local demo. The server accepts requests from the same computer only.

## What is good

- The brand is strong: a clear tagline, a memorable logo, real workshop photos and one red.
- The path from planner to quote to booking works on desktop and phone (tested).
- 20 bookings at the same time for one slot gave one booking and 19 refusals (tested).

## Design problems corrected by the design system

| Problem | Correction |
|---|---|
| Five layers of CSS changed the same parts again and again | One token file, one component file, one layout file |
| `index.html` was 237 KB, and 84% was pictures written as text | The page is 16 KB. The pictures are files |
| The logo had a black box and an unreadable tagline on phones | Clear SVG logos, and no tagline below 200px |
| The headline and icons were small bitmaps | SVG files |
| The step line crossed the step numbers | The line stops at each circle |
| Card links were not on one line | Links are at the bottom of each card |
| Hero facts on a phone were 10px | 12px or more |
| Errors looked the same as help text | Red text with an icon |
| Edges of options were too dark to see (#444) | #777, 3.6 to 1 or more |
| The headline changed the name to OTOGOAT | The name stays OtoGOAT |
| The staff page had a different font and different buttons | It uses the same system |
| The hero text was on the white car from 761px to 1200px, and hard to read | A darker shade at these widths |
| After a planner step on a phone, the new heading was above the screen | The page moves to the heading |
| An error stayed after the correction | It goes away when the customer selects an answer |
| The send button looked the same while it worked | It shows a busy sign |
| The Escape key did not close the phone menu, and there was no skip link | Both work |
| Fonts came from Google and could delay the page | Fonts are in the project |

## Problems that stay

### Before the public launch
1. The server refuses all addresses except localhost (tested). Hosting needs a plan.
2. Nothing stops abuse. A script saved 300 inquiries in 0.5 seconds and booked all 240 future slots of one branch (tested).
3. Contact details have no privacy notice, time limit or deletion. The staff share one password (read).
4. The Lamborghini video is 32 MB. It started after 48 seconds on a simulated 20 Mbps connection (tested). It now loads only after the customer presses play.
5. There is no picture or text for social sharing, and no sitemap (tested).

### Faults corrected in the new website
| Fault | Now |
|---|---|
| A change during the send gave a confirmation of the wrong booking | The confirmation shows the record that the server saved |
| After a lost connection, the customer saw "just reserved" for their own slot | Each request has a key. A second try, also with a changed field, keeps one booking |
| After the Back button, the booking fields stayed hidden | The page address has the state, and the fields agree with it |
| After 16:00 the first date had no times | The form starts at the first day with a free time |
| After an inquiry, the form changed to a booking form without a clear step | The customer sees "We have your request", then can press Book an assessment |
| Only the home page had a main heading | Each view has one main heading |
| The server accepted any text as a contact | It accepts only an email address or a telephone number, and the confirmation shows it |
| The planner had no "Other" brand | "Other" accepts all vehicles |

### Content that must not go public
1. The "before" half of each comparison is the same photo, made dull by the computer.
2. "Find my nearest branch" uses a demo position and always gives New Manila. The map says "You (demo)".
3. The peso prices are demo prices.
4. The work on the eight builds is not confirmed.
5. The New Manila storefront is a concept picture.
6. The booking times are sample times, and the street address and the map pin of Ortigas Extension are not confirmed.
7. The local demo notes and the public link to the staff page.

## The owner must supply

1. The original vector logo, the approved red and the trademark status.
2. The service list, product brands, warranties and prices.
3. For each car: the work, the consent of the owner and a real "before" photo.
4. Consent from the people in the video.
5. Permission for the logos of the car makers. The website now shows names only.
6. Branch addresses, hours, telephone numbers and storefront photos.
7. The audience: enthusiasts only, or all car owners.

## Button names

The site had about ten names for three actions. The owner approved three names: **Get an estimate** (planner), **Get a quote** (form) and **Book an assessment** (booking). "Plan my visit", "Protect my ride" and "Start protecting my car" are gone.

## Limits of this analysis

We did not compare the site with competitors. We did not listen to the sound of the video. The legal points need a local lawyer.
