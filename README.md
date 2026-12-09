# Small Business Inventory & Sales

**CIT234 – Data Structures & Algorithms – Final Project**

> **Live website:** https://deevonjoseph.github.io/small-business-inventory/

The website is the running app. All project documentation — the data-structure
justifications, the algorithm analysis and the design system — lives here in
the repository, not on the site.

A simple web application that helps small shops move from pen and paper to a
digital system for stock and sales, with **undo for the last sale** and a
**sorted low-stock report**.

## Features

| Feature | Description |
|---------|-------------|
| **Add Item** | Adds a new product (name, category, quantity, cost) to the inventory. |
| **Record Sale** | Picks an item, validates the quantity against current stock, reduces the quantity, and records the sale for undo. |
| **Search** | Filters the shelf by item name or category as you type (a linear scan of the list). |
| **Remove Item** | Removes an item from the linked list: an O(n) search followed by an O(1) unlink. |
| **Undo Last Sale** | Pops the most recent sale from the undo stack and restores the quantity. |
| **Low-Stock Report** | Sorts all items by quantity (lowest first) and displays them. |
| **Save / Load State** | Persists the inventory and undo history in the browser's `localStorage`. |

## Data Structures Used (and why)

| Structure | Why it fits this problem |
|-----------|--------------------------|
| **Doubly Linked List** (`InventoryList`) | The inventory changes often (items are added and sold). A linked list gives **O(1) insertion at the tail** (a tail pointer is kept) and **O(1) removal** once a node is found, because each node holds both `prev` and `next` pointers. It can also be traversed forward or backward for display. An array would require shifting elements on insert/delete. |
| **Stack – LIFO** (`UndoStack`) | "Undo the last sale" is a classic **last-in, first-out** problem: the most recent sale must be the first one reversed. Each sale is pushed in **O(1)** and undone by popping in **O(1)**. |
| **Selection Sort** | The low-stock report needs the items ordered by quantity. Selection sort is simple, does at most *n−1* swaps, and is easy to explain in the analysis. It is compared against **bubble sort** in `COMPLEXITY_ANALYSIS.md`. |

A **linear search** (`InventoryList.find`) is used to look up an item by name
in O(n) time.

## Algorithms

- **Selection sort** – primary algorithm for the low-stock report, O(n²).
- **Bubble sort** – second algorithm, included for the required comparison.
- **Linear search** – find an item by name in the linked list, O(n).

See [`COMPLEXITY_ANALYSIS.md`](COMPLEXITY_ANALYSIS.md) for the full Big-O
analysis and the comparison of the two sorting algorithms.

## Project Structure

```
small-business-inventory/
├── index.html              Home page (overview + live shelf)
├── inventory.html          Add items, record sales, undo last sale
├── report.html             Low-stock report + algorithm comparison
├── settings.html           Save / load state
├── style.css               Shared stylesheet
├── script.js               All data structures and logic (commented)
├── fonts/                  Self-hosted WOFF2 fonts (no external CDN)
├── README.md               This file
├── DESIGN.md               Design system: tokens, components, exceptions
└── COMPLEXITY_ANALYSIS.md  Complexity analysis (Big O + sort comparison)
```

See [`DESIGN.md`](DESIGN.md) for the design system behind the interface.

## How to Run

No build tools or server are needed:

1. Download or clone this repository.
2. Open **`index.html`** in any modern browser (Chrome, Edge, Firefox, Safari).
3. Use the navigation bar to move between pages.

Data is stored in the browser's `localStorage`, so it survives page reloads.
Clear the site data (or use a different browser) to start fresh.

## Data Structures at a Glance

```
InventoryList (doubly linked list)
  head ⇄ node ⇄ node ⇄ node ⇄ tail
  • append()   O(1)   – insert at tail
  • find()     O(n)   – linear search by name
  • remove()   O(n)   – search + O(1) unlink
  • toArray()  O(n)   – copy for rendering / sorting

UndoStack (LIFO)
  top → below → below → …
  • push()     O(1)   – record a sale
  • pop()      O(1)   – undo the last sale
  • peek()     O(1)   – look without removing
```

## Author

- **Name:** Deevon Joseph
- **Student ID:** AL2025016589
- **Course:** CIT234 – Data Structures & Algorithms
- **GitHub:** [deevonjoseph](https://github.com/deevonjoseph)