# Design — Small Business Inventory & Sales (CIT234 Final Project)

Direction: **Shelf-Edge Tags**. The interface is a planogram of printed
shelf-edge price tags. Quantities live on tags that are yellow while healthy
and flip to sale-red at the low-stock line. Regions are divided by flat colour
fields and hairlines — no boxes, no borders stacked around cards.

This document describes the shipped system: the tokens, the components, the
interaction model, and the places where the surface deliberately breaks a
general guideline because the product brief pins it.

---

## 1. Principles

1. **Rubric-first legibility through live evidence.** A grader must be able to
   see the two data structures and the algorithm working, unaided, within
   seconds — the undo-stack panel, the activity log and the sort race *are* the
   linked list, the LIFO stack and selection sort, drawn on screen rather than
   described.
2. **The app is the site; the write-up is the repository.** The website carries
   only the running tool and its live evidence. Every explanation — structure
   justifications, algorithm analysis, this design system — lives in the repo
   (`README.md`, `COMPLEXITY_ANALYSIS.md`, `DESIGN.md`) and is surfaced on the
   site by a single "Docs on GitHub" footer link.
3. **A believable shop tool.** It should read like something a small shop could
   actually run, not a classroom toy.
4. **Static and portable.** No build step, no framework, no server. Works on
   GitHub Pages and over `file://`.

---

## 2. Tokens

Defined once in `style.css` under `:root`.

### Colour

| Token | Value | Role |
| --- | --- | --- |
| `--cream` | `#FAF7F0` | Page ground — the paper the tags are printed on (pinned brief) |
| `--surface` | `#FFFFFF` | Table / panel surface |
| `--ink` | `#16130E` | Primary text and structure |
| `--ink-2` | `#3E3830` | Secondary text (~11:1 on cream) |
| `--ink-3` | `#5A5347` | Tertiary / caption text (~7:1 on cream) |
| `--yellow` | `#F5C518` | Committed header band; healthy tags |
| `--yellow-deep` | `#E0B010` | Yellow hairline / hover edge |
| `--red` | `#C8102E` | Sale red — low stock, warnings, destructive actions |
| `--red-deep` | `#A20D25` | Red hover / pressed edge |
| `--line` | `#E7E1D4` | Hairline rule |
| `--line-2` | `#D8D0BE` | Stronger hairline / tag edge |

The palette is built on one committed pair — **yellow band + cream ground** —
with sale-red reserved for exactly one meaning: *low stock or an error*. Red is
never decorative.

### Type

| Token | Stack | Use |
| --- | --- | --- |
| `--font-ui` | `'Archivo', system-ui, …` | Body, labels, controls |
| `--font-display` | `'Barlow Condensed', 'Archivo', …` | Headings, quantities, prices |

- Base size 16px, line-height 1.55.
- `font-variant-numeric: tabular-nums` everywhere numbers line up — table
  columns, prices, metric readouts, live race counters.
- Display type is condensed and uppercase; it carries the "printed tag" voice.
- **Minimum rendered size: 11.2px.** Every caption, label, table header, and
  micro-metric was raised to clear that floor (the smallest tokens are `.7rem`
  ≈ 11.2px). Letter-spacing stays ≤ `.14em`; wide tracking on small body text
  is avoided.

### Shape, depth, space

- `--r: 3px` — tags are near-square. `--r-lg: 10px` — dialogs only.
- `--maxw: 1120px` centred, 24px gutters (16px under 720px).
- Shadows: `--shadow-sm/md/lg` are used sparingly on surfaces that float over
  the page (table panel, dialogs, toasts) — never as decoration inside a panel.

---

## 3. Components

| Component | Page(s) | Notes |
| --- | --- | --- |
| **Header band** | all | Sticky yellow strip; brand left, tab nav right. Collapses to two rows ≤720px. |
| **Summary strip** | all | Four flat metrics — Items, Units, Low stock, Undo depth. Low stock renders red. |
| **Planogram / sorted shelf** | inventory, report | The core table. Each row = one linked-list node. |
| **Shelf-edge tag** | inventory, report, home | Yellow while healthy, sale-red at/below the low-stock line (qty ≤ 5). |
| **Race panel** | report | Two flat fields split by a centred hairline; live comparison/swap/time counters and a scaled comparison bar per algorithm. |
| **Undo-stack panel** | inventory | Renders stack top-first, labelled `TOP`. Live evidence of the LIFO structure. |
| **Activity log** | inventory | Human-readable feed of every action. |
| **Dialogs** | inventory | `#dlgAdd` (add item) and `#dlgSale` (record sale); native `<dialog>` with an inset padding, no children flush to the edge. |
| **Toasts** | all | Replace `alert()`. A square status swatch (`::before`) carries ok/err — no coloured left border. |
| **Footer** | all | Student identity: **Deevon Joseph · AL2025016589 · CIT234 Final Project**, plus "Docs on GitHub" and source links. |

---

## 4. Interaction model

The signature moment is the **planogram re-sort** on the Report page:

- One click runs **selection sort** and **bubble sort** over the same data.
- Comparison / swap / time counters fill with a short count-up animation.
- The visible shelf rows **glide** into the new low-stock order using a FLIP
  animation (measure → rebuild → invert → play), with a `prefers-reduced-motion`
  fallback that reorders instantly.
- A verdict line states the shared order and both algorithms' counts.

State lives in `localStorage` under `inv_sales_demo`, saved automatically after
every action. A **manual snapshot** uses a separate key
`inv_sales_demo_snapshot`, so **Save → change → Load** is a real round-trip.

---

## 5. Deliberate exceptions

These are intentional, and each is narrow.

1. **Cream page ground (`#FAF7F0`).** General design guidance flags cream/beige
   grounds as a saturated default. Here the direction is *committed* — the
   whole metaphor is printed shelf-edge tags on paper. Keeping the committed
   brief matters more than the generic warning, so the four `cream-palette`
   notices from the detector are accepted, not fixed. The ground is paired with
   hard ink text and a yellow structural band, so it reads as a deliberate
   paper surface rather than a default beige page.
2. **Uppercase micro-labels.** Table headers, `.stat__label`, category lines and
   metric labels are uppercase. They are paired with generous weight and clear
   ink values so contrast holds; all sit at or above the 11.2px floor.
3. **Tabular figures everywhere.** Numbers are set tabular even in non-tabular
   contexts (metric readouts) so nothing shifts when values animate.
4. **Flat, hairline-divided regions.** Where a card might normally sit, the
   system uses a colour field or a 1px rule instead. This is a constraint of
   the direction, not an omission.

---

## 6. Provenance

- **Fonts.** Self-hosted WOFF2 in `fonts/`, referenced only from `style.css`.
  - *Archivo* (400/500/600/700, Latin subset) — SIL Open Font License 1.1.
  - *Barlow Condensed* (500/600/700, Latin subset) — SIL Open Font License 1.1.
  - No external font CDN, no Google Fonts `<link>`, nothing loaded from a third
    party at runtime. The site is fully same-origin.
- **Raster imagery.** None. The repository ships no `.png`, `.jpg`, `.gif`, or
  `.svg` art assets; every visual is drawn with CSS. There is therefore no
  photographic or generated image provenance to record.
- **Icons.** None — status is carried by the tag colour and the toast swatch.

---

## 7. Verification

- Design detector run over `index.html`, `inventory.html`, `report.html`,
  `settings.html`, `style.css`, `script.js`: only the four accepted
  `cream-palette` notices remain (see §5.1).
- Cross-page check: 13 requests, all same-origin (4 HTML, `style.css`,
  `script.js`, 7 local `.woff2`); zero external requests; no console errors.
- No `prompt()` / `alert()` / `confirm()` anywhere in `script.js`.
- Desktop (1440×900) and mobile (390×844) verified across all four pages.
- Race verified: selection sort 15 comparisons / 5 swaps; bubble sort 14
  comparisons / 7 swaps on the 6-item demo shelf (bubble's early-exit flag
  skips the final pass once the data is already in order).
