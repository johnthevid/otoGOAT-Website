# Project analysis: OtoGOAT website

Date: 2026-12-26. Examined version: commit `7e53bb5`, before the design system. Three parallel checks were made: design, code and brand. "Tested" means that we saw the result. "Read" means that it comes from the code.

## What is there

- One page (`index.html`) shows six views: home, services, garage, branches, about and contact.
- `site.js` runs the planner, the garage, the branch finder and the forms.
- `server.py` serves the files and keeps inquiries, bookings and click counts in SQLite.
- `staff.html` shows the inbox and the bookings behind one shared password.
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
4. The Lamborghini video is 32 MB. It started after 48 seconds on a simulated 20 Mbps connection (tested).
5. There is no picture or text for social sharing, and no sitemap (tested).

### Faults
1. If a customer changes the form while it sends, the confirmation can show the wrong booking (tested).
2. If the connection fails after a booking, the customer sees "just reserved" for their own slot (tested).
3. After the browser Back button, the booking fields can stay hidden (tested).
4. The booking date starts at today. After 16:00 there are no times, so the customer sees "No times left" (tested).
5. After an inquiry, the form changes to a booking form without a clear step.
6. Only the home page has a main heading (H1) for search engines.
7. The planner has five brands and no "Other". Porsche, Tesla, ZEEKR and Ducati owners cannot finish it (tested).

### Content that must not go public
1. The "before" half of each comparison is the same photo, made dull by the computer.
2. "Find my nearest branch" always gives New Manila.
3. The peso prices are demo prices.
4. All eight builds say that the work is unconfirmed.
5. The New Manila storefront is a concept picture.
6. The local demo notes and the public link to the staff page.

## The owner must supply

1. The original vector logo, the approved red and the trademark status.
2. The service list, product brands, warranties and prices.
3. For each car: the work, the consent of the owner and a real "before" photo.
4. Consent from the people in the video.
5. Permission for the logos of the car makers, or approval to use names only.
6. Branch addresses, hours, telephone numbers and storefront photos.
7. The audience: enthusiasts only, or all car owners.

## Recommended button names

The site has about ten names for three actions. Recommended: **Get an estimate** (planner), **Get a quote** (form) and **Book an assessment** (booking). "Plan my visit", "Protect my ride" and "Start protecting my car" then go away. This change waits for approval.

## Limits of this analysis

We did not compare the site with competitors. We did not listen to the sound of the video. The legal points need a local lawyer.
