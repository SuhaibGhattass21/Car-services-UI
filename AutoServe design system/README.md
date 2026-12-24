# AutoServe

Premium automotive technology: trustworthy, capable, clear. Confident navy, purposeful teal, a lot of light space. Driven by trust.

This follows the *AutoServe Brand & UI Design System v1.0* document. Its brand values keep their names and hex codes here, as the tokens that begin with `color-`. The other tokens give those values a role in the staff portal, in a light and a dark theme. They come from the portal code, `src/styles/tokens.css`; when the two differ, the code is right. Names in `code` style with a capital, such as `JobTrack`, are the portal's components.

## Colour

Use the role, never the hex.

| Role | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F5F8FA` | `#06192A` | page |
| `surface` · `raised` | `#FFFFFF` | `#0B2740` · `#113250` | cards, tables · dialogs, menus |
| `sunken` | `#EDF2F6` | `#041421` | table heads, filter bars |
| `accent-soft` | `#E8F5F3` | `#0F3D4B` | selected, hovered, behind an icon |
| `line` · `line-strong` | `#E5ECF2` · `#788A9C` | `#1B3D58` · `#6885A0` | dividers, card borders · control borders |
| `ink` · `muted` · `subtle` | `#072B49` · `#526477` · `#5B6D80` | `#EAF2F8` · `#A9BDCE` · `#8FA7BB` | text · secondary · hints |
| `brand` | `#079B91` | `#35C9BB` | teal as a shape: logo, active icon, focus. Never text |
| `action` + `on-action` | `#067F77` + white | `#0A857C` + white | the one thing to do |
| `link` | `#05756E` | `#4FD1C5` | teal text |
| `nav` | `#072B49` | `#072B49` | sidebar, the same navy in both themes |

**Share of a screen.** Light surfaces 80 to 85%, navy 10 to 15%, teal about 5%. Teal means "act here" or "you are here". It is not decoration.

**Buttons are one step deeper than the brand teal.** White on `#079B91` is 3.4:1, and the document asks for WCAG AA, 4.5:1. `#067F77` gives 4.9:1. Every shape uses the brand teal itself. For the same reason no words are set in `#94A3B8`.

**The dark theme is derived** from the navy. The document defines light only, and light is the default.

**Status tones** are pairs of `-bg` and `-fg`, always with an icon and a word: `waiting` amber, needs someone · `progress` blue, being worked on · `scheduled` navy, accepted or planned · `success` green, completed · `danger` red, failed, blocked or cancelled · `neutral` grey, draft or over.

**Charts** use `chart-1` to `chart-6` in that order. A seventh series becomes "Other".

Every text pair meets 4.5:1 and every control border 3:1, in both themes. A test in the portal recomputes them.

## Type

Inter for Latin letters and all digits. Inter has no Arabic, so Arabic is IBM Plex Sans Arabic, chosen to match its weight and plainness.

- H1 48/56 bold · H2 36/44 bold · H3 28/36 semibold, page titles · H4 20/28 semibold · H5 16/24 semibold
- Large text 18/28 · body 16/24 · small 14/20 for tables, labels and buttons · caption 12/18
- Sentence case everywhere. No capitals for emphasis. Digits are Latin in both languages and line up in columns.

## Shape and layout

- Radius 8 for tags, 12 for buttons and fields, 16 for cards, 18 for dialogs. One card level: no cards inside cards.
- Cards are white with a 1px line, 16 to 24 padding and a soft navy shadow. The stronger shadow appears only on a card that opens.
- Controls are 44px high, 36px inside tables only.
- Spacing in steps of 4. Sidebar 248. Content at most 1280. Breakpoints 768, 1024, 1440.

## Icons

Lucide, outline, stroke 1.8 to 2, sizes 14 in badges, then 16, 20, 24, 32. Navy at rest, teal when active. Only icons that mean "forward" or "back" mirror in Arabic: a tick, a clock or a car does not.

## Brand elements

Small, few, and each one means something. The track is the large one: at most one per screen.

| Element | Means | Never |
|---|---|---|
| **Track** `JobTrack` | how far a job has come. A light runs only while someone works on it | for page steps or decoration |
| **Car line** `Loader` | wait a moment. The only loader, also inside a busy button | as decoration |
| **Live dot** `LiveDot` | this position is live. The ring stops when the reading is old | as a notification dot |
| **Openable** class `openable` | this leads somewhere | on things that do nothing |
| **Hazard** `HazardFlag` | danger on the road. The only solid red | for priority or errors |
| **Welcome panel** | you have arrived. Sign-in page only | anywhere inside |

## Motion

- 120ms for hover and press, 220ms for things that open, 700ms for the track and marks on the map. All use `ease-brand`.
- Something moves because it changed, was touched, or is live. Nothing moves to be noticed.
- Start to end follows the reading direction.
- With reduced motion everything still says the same, without moving.

## Pictures

Real photographs only: Egyptian context, clean workshops, professional staff, natural light. No cartoons, no generic stock, no heavy gradients.

## Logo and name

The full logo from 120px wide, the mark below. Keep free space of half the mark's height around it. Never recolour, tilt, outline or mirror it.

AutoServe is a working name. The document leaves the name, the logo and the tagline to be approved, and there is no Arabic name yet, so it stays in Latin letters in both languages.

## Words

- Professional, friendly, calm, direct. Say what happened and what happens next: "The deposit is not verified yet. Finance checks it."
- A button says the verb, the toast repeats it: "Accept request", "Request accepted".
- Keep estimate, approved cost and final charge apart, by name, every time.
- Name the department, not "the system". No exclamation marks, no blame, no jargon.
- Arabic is clear, neutral modern Arabic, understood in Egypt, written as its own text. The car is السيارة, the job is أمر الشغل, the request is الطلب, the quote is عرض السعر.

## Before you finish

1. Can you tell in two seconds what this screen waits for and who acts?
2. Is there exactly one teal button?
3. Cover the colours: is every state still readable?
4. In Arabic: do the track, arrows and tabs run right to left, and do plates and amounts read correctly?
5. Is every moving thing live, changed or touched?
