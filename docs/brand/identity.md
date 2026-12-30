# Identity

AutoServe. Premium automotive technology: trustworthy, capable, clear. Confident navy, purposeful teal, a lot of light space. Source: *AutoServe Brand & UI Design System v1.0*. This page is that document for the portal. See it running at `/identity` (`pnpm dev`).

## Colour

Raw values live in `src/styles/tokens.css` only. Part 1 there repeats the document, part 2 gives roles. Use the role class, never the hex, never a part 1 name.

| Role | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F5F8FA` | `#06192A` | page |
| `surface` · `raised` | `#FFFFFF` | `#0B2740` · `#113250` | cards, tables · dialogs, menus |
| `sunken` | `#EDF2F6` | `#041421` | table heads, filter bars |
| `accent-soft` | `#E8F5F3` | `#0F3D4B` | selected, hovered, behind an icon |
| `line` · `line-strong` | `#E5ECF2` · `#788A9C` | `#1B3D58` · `#6885A0` | dividers, card borders · control borders |
| `ink` · `muted` · `subtle` | `#072B49` · `#526477` · `#5B6D80` | `#EAF2F8` · `#A9BDCE` · `#8FA7BB` | text · secondary · hints |
| `brand` | `#079B91` | `#35C9BB` | teal as a shape: logo, active icon, focus. Never text |
| `action` with `on-action` | `#067F77` + white | `#0A857C` + white | the one thing to do |
| `link` | `#05756E` | `#4FD1C5` | teal text |
| `nav` with `nav-ink`, `nav-muted`, `nav-active` | `#072B49` | `#072B49` | sidebar, the same navy in both themes |

- **Share of a screen**: light surfaces 80 to 85%, navy 10 to 15%, teal about 5%. Teal means "act here" or "you are here". It is not decoration.
- **Why buttons are a step deeper than the brand teal**: white on `#079B91` is 3.4:1 and the document asks for AA, 4.5:1. `#067F77` gives 4.9:1. The brand teal itself is used for every shape.
- The document's muted grey `#94A3B8` is 2.6:1 on white, so no words are set in it.
- **The dark theme is derived** from the navy. The document defines light only, and light is the default.

**Status tones** are pairs, `bg-x-bg text-x-fg`, always through `StatusBadge`, which adds an icon to every tone:

| Tone | Colour | Means |
|---|---|---|
| `waiting` | amber | pending, needs someone |
| `progress` | blue | being worked on |
| `scheduled` | navy | accepted or planned, nothing to do now |
| `success` | green | completed |
| `danger` | red | failed, blocked, returned, cancelled |
| `neutral` | grey | draft, or over |

**Charts** are in `shared/ui/plots.tsx`, drawn in plain SVG and HTML. One series is one colour, `chart-1`, whatever its size. Several series take `chart-1` to `chart-6` in that order and a seventh becomes "Other". Two units never share an axis: they are two charts. Every bar and point says its value on hover and by keyboard, and each chart has its table one key away. `tokens.test.ts` compares part 1 with the document and recomputes the contrast of every pair in both themes.

## Type

Inter for Latin and all digits. Inter has no Arabic letters, so Arabic is IBM Plex Sans Arabic, chosen to match its weight and plainness. The browser picks per letter; there is nothing to do in code.

| Class | Size / line | Weight | Use |
|---|---|---|---|
| `text-4xl` H1 | 48/56 | 700 | headline on sign-in only |
| `text-3xl` H2 | 36/44 | 700 | headline number of a report |
| `text-2xl` H3 | 28/36 | 600 | page title |
| `text-xl` H4 | 20/28 | 600 | section, dialog title |
| `text-lg` | 18/28 | 400 | lead paragraph |
| `text-base` | 16/24 | 400, H5 600 | reading text, compact heading |
| `text-sm` | 14/20 | 400, 500, 600 | tables, labels, buttons |
| `text-xs` | 12/18 | 400, 500 | badges, timestamps |

Sentence case everywhere. No capitals for emphasis. Digits are Latin in both languages. References, phones and money use `Ref` and `Money`.

## Shape and layout

- Radius: `rounded-sm` 8 tags · `rounded-md` 12 buttons, inputs · `rounded-card` 16 cards · `rounded-lg` 18 dialogs.
- Cards: white, 1px `line`, padding 16 to 24, `shadow-card`. `shadow-hover` only on a card that opens. No cards inside cards.
- Controls are 44px high (`Button size="md"`). `sm` is 36px, inside tables and toolbars only.
- Spacing in steps of 4: 4 8 16 24 32 48 64 96. Sidebar 248px. Content at most 1280px (`max-w-7xl`). Breakpoints `md` 768, `lg` 1024, `xl` 1440.
- Icons: Lucide only, outline, stroke 1.8 to 2 (2.25 at 14px), sizes 14 in badges, 16, 20, 24, 32. Navy at rest, teal when active. Icons that mean forward or back mirror in Arabic; a tick, a clock and a car do not.

## Brand elements

Small, few, and each one means something. The track is the large one: at most one per screen.

| Element | Means | Use | Never |
|---|---|---|---|
| **Track** `JobTrack` | how far a job has come | under a job's header. A light runs along the next stretch only while someone works on it | for page steps or decoration |
| **Car line** `Loader` | wait a moment | the only loader: the logo's line draws itself. Also inside a busy button | as decoration |
| **Live dot** `LiveDot` | this position is live | beside a location. The ring stops when the reading is old | as a notification dot |
| **Openable** class `openable` | this leads somewhere | a row or card you can open: pale teal, a teal edge on the reading side | on things that do nothing |
| **Hazard** `HazardFlag` | danger on the road | the hazard flag only. Solid red, unlike any status | for priority or errors |
| **Welcome panel** | you have arrived | sign-in page only | anywhere inside |
| **Night header** class `night` | this is your day | the header of the first screen, navy with one 3D picture | on a second panel, or behind a form |

## Pictures

A picture is there because it is quicker to recognise than a word. Three kinds, each with its own component in `shared/ui/picture.tsx`:

| Kind | Component | Where |
|---|---|---|
| **3D pictures**, `public/art/` | `<Art name="tow" />` | sign-in, the header of the first screen, a department, a step of the guide, an empty page, a locked page. One subject, navy, teal and light metal, no text. At most one large one on a screen |
| **Photographs** of cars, parts and evidence | `<Photo />`, `<Thumb />` | beside a record, so a person knows the car before reading the number |
| **People** | `<Avatar />` | wherever a name is. Initials when there is no picture |

- The 3D pictures are still pictures, rendered once (most under 30KB). Nothing is drawn in 3D in the browser, so an old laptop stays fast. `float` lets one of them move slowly, only on the first screen and the locked page.
- Every picture is decoration for a screen reader (`alt=""`) unless it is evidence: then `alt` says what it shows.
- Everything in `public/demo/` belongs to the sample company; `CREDITS.md` there lists the photographers. The company's own photographs replace them: Egyptian context, clean workshops, natural light.
- The map is a drawing of the coast of Alexandria in the brand's own colours (`shared/map/alexandria.ts`), for orientation only. It loads no tiles from anybody.

## Motion

- 120ms for hover and press, 220ms for things that open, 700ms for the track and marks on the map. All `ease-brand`.
- Something moves because it changed, was touched, or is live. Nothing moves to be noticed.
- Entrances are three classes: `rise` for cards that arrive one after another (`--i` sets the turn), `fade` for a panel that replaces another, `pop` for a dialog or a menu. `lift` answers a hover on a card that opens. A figure counts up once, when the first screen opens.
- Between pages the old one fades out in 140ms and the new one rises 8px in 280ms (`page-out`, `page-in`, a React `ViewTransition` in the shell). The menu and the top bar never move. A page that is slow shows its loading state only after 150ms (`late`).
- What opened closes the same way, faster: `pop`, `fade` and `slide-in` all have a leaving animation (140 to 220ms).
- Start to end follows the reading direction.
- With reduced motion everything still says the same, without moving.

## Logo and name

`<Logo />` from 120px wide, `kind="mark"` below, `onNav` on navy. Files for other uses are in `public/brand/`. Keep free space of half the mark's height around it. Never recolour, tilt, outline or mirror it.

**AutoServe is a working name** (document, page 1; G-16). To change it: the two paths in `shared/brand/logo.tsx`, `common.appName` in both languages, `public/brand/`, `src/app/icon.svg`.

## Words

- Professional, friendly, calm, direct. Say what happened and what happens next: "The deposit is not verified yet. Finance checks it."
- A button says the verb, the toast repeats it: "Accept request", "Request accepted".
- Keep estimate, approved cost and final charge apart, by name, every time.
- Name the department, not "the system". No exclamation marks, no blame, no jargon.
- One name per thing. In Arabic: السيارة the car, أمر الشغل the job, الطلب the request, عرض السعر the quote.
- Arabic is clear, neutral modern Arabic, understood in Egypt. Write it as its own text, not word for word.

## On a phone

- Under 768px the menu is a drawer behind the button in the corner, with language and theme inside it.
- A table with the class `stack` becomes a list of cards. Each cell says its column with `data-label`.
- Actions of a record go under its title, across the full width.

## For someone on their first day

- Every page has one sentence under its title that says what it is for, and a "?" that explains it in three steps (`messages/*/guide.json`).
- The first screen says what needs the person now, in order, and leads there in one press.
- Forms wait behind one button that says the verb (`<Adding />`). A list never starts with a form.
- Never show an id or a code. Names come from `<Named />`, words from `<Word />` or `useWord()`.
- A locked page says who can open it and lets the person ask for it there.

## Before you finish

1. Can you tell in two seconds what this screen waits for and who acts?
2. Is there exactly one teal button?
3. Cover the colours: is every state still readable?
4. In Arabic: do the track, arrows and tabs run right to left, and do plates and amounts read correctly?
5. Is every moving thing live, changed or touched?
