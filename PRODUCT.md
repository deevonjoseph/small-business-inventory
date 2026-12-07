# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: CIT234 lecturers and graders reviewing a Data Structures & Algorithms
final project — they evaluate against a published rubric, watch demos, and read
the code and report. Secondary: the student (Deevon Joseph) presenting and
defending the work. The themed subject (a small Grenadian shop moving off
pen-and-paper) supplies the scenario, but the grader is who the surface must
serve.

## Product Purpose

A small-business inventory and sales web application that proves the student's
understanding of course data structures and algorithms. Success means a grader
can, within one visit: see the required structures working, understand the
features without instruction, and find the complexity analysis and code
explanations. The app must function as a believable shop tool while making its
data-structure implementation legible.

## Positioning

The mechanism a neighboring student project could not truthfully copy: real,
hand-built course data structures (a doubly linked list for inventory, a LIFO
stack for undo) running live in the interface, paired with an on-page
selection-vs-bubble sort comparison and documented Big-O analysis — not arrays
with data-structure names in comments.

## Operating Context

- Graded against `final_project_rubric_CIT234_DSA_individual.docx`
  (topic: "Small Business Inventory and Sales"; suggested structures:
  linked list, stack, sorting).
- Delivered as a public GitHub repository plus a live GitHub Pages URL;
  the report is submitted separately on Moodle.
- Demoed to a committee of lecturers; the in-class presentation is already
  delivered — the website and repo are what remain.
- Must run as static files (no build step, no server) on GitHub Pages and
  locally via file://.
- Student identity must appear: Deevon Joseph, ID AL2025016589.

## Capabilities and Constraints

- Features (required, all confirmed): add inventory item; record a sale with
  quantity validation; undo the last sale; low-stock report sorted by
  quantity; save/load state (browser localStorage).
- Rubric requirements: at least two distinct course data structures with a
  clear function each; at least one significant algorithm; written complexity
  analysis comparing at least two sorting algorithms; justification of each
  data-structure choice; commented code; public Git repo with all source.
- Implemented structures: doubly linked list (`InventoryList`), stack
  (`UndoStack`); algorithms: selection sort (report), bubble sort
  (comparison), linear search (find by name).
- Static HTML/CSS/vanilla JavaScript only — no framework, no dependencies.
- All required content stays: README, COMPLEXITY_ANALYSIS.md, four functional
  pages (home, inventory, report, settings) or their equivalent.
- Undecided: the exact page organization of the redesign (multi-page vs
  other) — a visual/UX decision, recorded here only as a constraint that no
  rubric-required feature may be lost.

## Brand Commitments

- Project name: "Small Business Inventory & Sales".
- Course framing: CIT234 Final Project; student name and ID in the README.
- No other brand assets, logos, or style references exist; none are binding.

## Evidence on Hand

- Rubric: `final_project_rubric_CIT234_DSA_individual.docx`
  (topic: "Small Business Inventory and Sales").
- Working code: `small-business-inventory/` (4 HTML pages, style.css,
  script.js), committed and pushed to
  https://github.com/deevonjoseph/small-business-inventory.
- README.md and COMPLEXITY_ANALYSIS.md with full Big-O analysis and
  selection-vs-bubble comparison.
- Live site: https://deevonjoseph.github.io/small-business-inventory/
  (GitHub Pages enabled).
- Absences future work must not fabricate: no logos, no photography, no
  customer/testimonial material, no real shop data (sample inventory items
  are synthetic demo data).

## Product Principles

1. Rubric compliance is non-negotiable: every required structure, algorithm,
   analysis, and documentation artifact stays visible and demonstrable.
2. Grader legibility first: a reviewer should understand what the app does
   and where the required evidence lives within seconds, unaided.
3. Real-tool credibility: the surface must read as something a small shop
   could actually use, not a toy — while keeping the course evidence legible.
4. The data structures are the star: the interface exists to make the doubly
   linked list, the undo stack, and the sorting behavior observable.
5. Static and portable: zero build step, works on GitHub Pages and file://.