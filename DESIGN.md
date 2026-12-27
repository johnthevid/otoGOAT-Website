---
name: OtoGOAT
description: Zero to Greatest of All Time. Car protection, detailing and restoration.
colors:
  race-red: "#e50920"
  race-red-press: "#c7081b"
  red-text: "#ff5360"
  masthead: "#000000"
  page: "#080808"
  panel: "#141414"
  control: "#1c1c1c"
  selected: "#34181b"
  line: "#303030"
  line-control: "#777777"
  text: "#ffffff"
  text-muted: "#c4c4c4"
  sheet: "#f5f5f3"
  ink: "#111111"
  ink-muted: "#555555"
  red-ink: "#b80a1c"
typography:
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(48px, 5vw, 72px)"
    fontWeight: 900
    lineHeight: 0.91
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.3
  card-title:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.3
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.5
  small:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  caption:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 500
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "24px"
  6: "32px"
  7: "48px"
  8: "72px"
components:
  button-primary:
    backgroundColor: "{colors.race-red}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "12px 26px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.race-red-press}"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
    padding: "24px"
  input:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "11px 12px"
    height: "48px"
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
---

# Design System: OtoGOAT

Start the server, open `/brand` and sign in with the staff password to see each part in use. The values are in `assets/css/tokens.css`. The parts are in `assets/css/components.css`. If you change a value, change it there and in this file.

## Brand

**Promise:** We take your car from its condition today to its best condition. Then we help you keep it there.

**Audience:** People in the Philippines who care about their car. Assumption: this includes daily cars and sports cars. The headline speaks to enthusiasts, but the planner lists family cars.

**Personality:** confident, precise, energetic, helpful.

**What the brand is not:** a luxury showroom, a discount car wash, or a tuning shop.

**Audit:** `docs/analysis.md` has the evidence for this section and the list of facts that the owner must supply.

## Voice

The headline can be big. The words below it state facts.

1. Say what the service does. Do not say how amazing it is.
2. Speak to the owner: "your car". Use "my" only in a button.
3. Put the limit near the promise: "The final price comes after we inspect your car."
4. Use one name for one thing.

| Write | Do not write |
|---|---|
| A clear film that helps protect your paint from stone chips and light scratches. | The ultimate armor for your ride. |
| Adds gloss and makes washing easier. | A glossy finish and easier routine maintenance. |
| We could not send your request. Check your connection and try again. | Your inquiry could not be confirmed. |

| Thing | Name |
|---|---|
| The customer's vehicle | car |
| Price range from the planner | estimate |
| Price request to the staff | quote |
| Staff examine the car at a branch | assessment |
| The action to choose a date | book |
| Film | Paint protection film (PPF) the first time, then PPF |
| The company | OtoGOAT, also in a headline |

**The three actions.** Each customer button uses one of these names. The owner approved them on 2026-12-26.

| Button | It opens |
|---|---|
| Get an estimate | The planner |
| Get a quote | The form in quote mode, or sends it |
| Book an assessment | The form in booking mode, or sends it |

Links that only move the customer, such as "See all builds" and "Choose this service", keep their own names. The service texts in the first table wait for the owner's approval.

## Logo

| File in `assets/brand/` | Use |
|---|---|
| `logo-tagline.svg` | Desktop masthead, covers. 260px wide or more is best. Never less than 200px. |
| `logo.svg` | All sizes below 200px. Never less than 120px. |
| `logo-on-light.svg` | White and light surfaces |
| `mark.svg`, `app-icon.svg` | Social profiles. New: a crop of the logo. It needs the owner's approval. |
| `favicon.svg` | Browser tab. New: the arrow alone, because the logo is not clear at 16px. It needs the owner's approval. |
| `headline.svg` | The home page headline. This is artwork, not a font. |
| `stripes.svg` | One time on a page, above the main headline |

- Keep clear space on all sides. The space is the height of the small "o".
- Do not slant the logo, change its colors, add a glow or set the name in a font to replace it.
- The arrow always points right. It shows progress from zero to greatest.
- The SVG files are traces of the supplied pictures. The owner must supply: the original vector logo.

## Overview

**Creative North Star: "The Night Bay"**

The page is a dark workshop at night. Light falls on clean paint, and one red line shows the way out. The interface stays black and quiet, so the car is the brightest thing on the screen.

Speed comes from three signs only: the race cut, the italic headline and the arrow. All other parts are square and calm.

OtoGOAT is an actual business. The page is serious and premium. Do not use neon, game screens or game words.

**Key Characteristics:**
- Black surfaces, one red, white text
- One slanted action in each section, square content
- Pictures and movement before text
- Big italic headlines, plain small text
- Real workshop photos with sharp reflections

## Colors

Black, white and one red. The cars supply all other color.

### Primary
- **Race red** (#e50920): action buttons, the last words of a headline, the selected edge. White text on it has a contrast of 4.78 to 1.
- **Pressed red** (#c7081b): hover and press.
- **Red for text** (#ff5360): links in cards and error messages. Its contrast is 5.1 to 1 or more on all surfaces.

### Neutral
- **Masthead** (#000000), **page** (#080808), **panel** (#141414), **control** (#1c1c1c): each step up is a little lighter.
- **Selected** (#34181b): the chosen option.
- **Line** (#303030): decoration only. **Control edge** (#777777): 3.6 to 1 or more on all surfaces.
- **Text** (#ffffff) and **second text** (#c4c4c4): 9.3 to 1 or more.

### Sheet
- **Sheet** (#f5f5f3) with **ink** (#111111): forms, the booking card and the branch card on a phone. **Second ink** (#555555).
- **Red on a sheet** (#b80a1c): error text. The class `.sheet` changes the red and gray tokens, so the parts work on both surfaces.

### Named Rules
**The One Red Rule.** Red means "go here" or "this is the result". If red is only decoration, remove it.
**The 24 Pixel Rule.** Do not use race red for text smaller than 24px. Its contrast on the page is 4.19 to 1. Use #ff5360.
**The Logo Red Rule.** The logo has its own red (#ed3237). Keep it in the logo files.

## Typography

**Display Font:** Barlow Condensed 900 italic. **Body Font:** Manrope. Both files are in `assets/fonts/` with their SIL Open Font License. The pages do not call Google.

- **Headline** (900 italic, 48 to 72px on a computer, 46px on a phone, 0.91): capitals, two parts, and the second part is red. Use one for each section.
- **Title** (800, 24px, 1.3): the heading of a form step or a panel.
- **Card title** (800, 20px, 1.3).
- **Body** (500, 16px, 1.5): a maximum of 65 characters on a line.
- **Small** (14px) and **caption** (13px): help text. Nothing on the site is smaller than 12px.

**The Name Rule.** Headlines use capitals, but the name does not. Put it in `class="brand-name"`.

## Layout

- The side margin is 96px on a computer and 20px on a phone (`--gutter`).
- On a computer, a section has 120px above its title and 56px below it. On a phone, it has 64px and 30px.
- The layout changes one time, at 900px. `.wide` shows only on a computer. `.narrow` shows only on a phone.
- Space uses the steps 4, 8, 12, 16, 24, 32, 48 and 72. Some values from the chosen screens stay as they are.
- A section with a map or a car photo goes to the edges of the window. The text keeps the side margin.

## Elevation & Depth

There are no shadows on panels. A lighter black shows that a part is nearer. Only the round handle of the comparison and the map pins have a shadow, because they are on a picture. The ember line has the only glow.

## Shapes

- **The race cut:** the main action slants 17 degrees on a computer and 12 degrees on a phone. The slant is on the background, so the text stays upright. The service lanes and the four photo tiles of the home page have the same direction. Cards, forms and all other photos stay square.
- Corners are 4px (buttons, inputs, tags), 6px (photos, options, thumbnails) and 8px (panels, dialogs).
- A slanted button goes 8px past its box. `.btn` has a margin for this. In a full-width space, use `.btn--block`.

## Components

**The Different Button Rule.** Do not use the same button for each action.

| Part | Use |
|---|---|
| `.btn` | The one main action of a section. Red and slanted. |
| `.box` with `--white`, `--line`, `--black` or `--ink` | A second action, such as directions, calendar and Back. |
| `.more` | Text with an arrow. It goes to another place. |
| `.square`, `.bare` | An icon only: next, previous, close. It needs an `aria-label`. |
| `.link`, `.under` | A small text action. |

- **Button states:** a control is 48px high or more. Focus: a 2px line. Disabled: gray. Busy: set `aria-busy="true"`.
- **Sheet** (`.sheet`), with **tabs** (`.tabs`), **chips** (`.chip`) and **branch choice** (`.pick`). A chosen part is black.
- **Goal** (`.goal`): the full row is the touch area. The chosen row has a red bar and a check.
- **Steps** (`.steps`): the current step has a red line and `aria-current="step"`.
- **Message** (`.message`, `.message--error`): an error has an icon, not only a color.
- **Picture picker** (`.thumbs`), **label** (`.label`), **panel** (`.panel`), **field** (`.field`), **price lines** (`.price-lines`).
- **Finish comparison** (`.compare`): set `--split` from the range input. Use two real photos of the same car, angle and light.
- **Icons** (`assets/brand/icons.svg`): line icons, 24px grid. Use `<svg class="icon"><use href="/assets/brand/icons.svg#place"/></svg>`.

### Screens

Dex chose the design of the home page, the phone menu, the two booking confirmations and the staff back office on 2026-12-27. Do not change them without a request.

- **Map** (`assets/map/`, `assets/js/map.js`): real streets in the brand colors. Always show the credit "© OpenStreetMap contributors, Overture Maps Foundation". The Ortigas Extension pin is not confirmed.
- **Booking confirmation, computer:** a red line drives on the real street to the branch. The card then shows the saved booking.
- **Booking confirmation, phone:** the film comes off the car and shows "You're booked."
- **Staff back office** (`staff.css`, `staff.js`): easy to read at a glance. Numbers first, then pictures of the cars, then text. The red button is a rectangle here. The colors of the status dots are for staff only.

### Photos
1. Show sharp light lines in clean paint. The reflection is the proof.
2. Use the real, dark workshop. Do not use stock photos.
3. Put the camera low and near the car.
4. Let the paint be the only strong color. Keep the true paint color.
5. Hide the plate number and the personal items of the owner.
6. Show hands at work: film, squeegee, wash.

### Motion
- 180ms for hover and press. 280ms for open, close and confirm. 720ms for the intro arrow only. 1100ms for the map and the planner photo.
- Move only `transform` and `opacity`. Other properties can make a phone slow.
- The intro arrow moves from left to right. The ember line is under the main headline only.
- If the visitor asks for reduced motion, all movement stops and each part shows its last state.

## Do's and Don'ts

### Do:
- **Do** use the names in `tokens.css`. Add a token before you add a new color.
- **Do** make red the last words of a headline.
- **Do** keep each touch area 44px high or more.
- **Do** show real work with the consent of the car owner.

### Don't:
- **Don't** slant cards, forms or the logo.
- **Don't** make a section of plain text cards. Show a picture, a map or a control.
- **Don't** show a computer-made "before" photo on the public site.
- **Don't** use yellow or hexagons as graphics. They belong to the workshop photos.
- **Don't** put a claim, price, warranty or review on the site without proof from the owner.
- **Don't** use the logo of a car maker without permission. Write the name.
