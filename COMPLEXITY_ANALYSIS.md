# Complexity Analysis

**CIT234 – Data Structures & Algorithms – Final Project**
**Project:** Small Business Inventory & Sales

This document analyses the time and space complexity (Big O) of the key
algorithms and data-structure operations used in the project, and compares
the two sorting algorithms that could be used for the low-stock report.

---

## 1. Data Structures

### 1.1 Doubly Linked List (`InventoryList`)

The inventory is stored as a doubly linked list. Each node holds the item
data plus `prev` and `next` pointers, and the list keeps `head`, `tail` and
`length`.

| Operation | Code | Time complexity | Space | Notes |
|-----------|------|-----------------|-------|-------|
| **Append** (add item) | `append(name, category, qty, cost)` | **O(1)** | O(1) | Only a few pointer updates; the tail pointer means no traversal is needed. |
| **Find** (search by name) | `find(name)` | **O(n)** | O(1) | Linear search: walks the list node by node until a match is found. |
| **Remove** | `remove(name)` | **O(n)** | O(1) | O(n) to find the node, then O(1) to unlink it using `prev`/`next`. |
| **Traverse / copy** | `toArray()` | **O(n)** | O(n) | One pass over the list; the copy is used for rendering and sorting. |
| **Rebuild** | `InventoryList.fromArray()` | **O(n)** | O(n) | Used when loading saved state. |

**Why a doubly linked list?**

- Insertion at the tail is O(1) (a tail pointer is maintained).
- Removal is O(1) once the node is found, because both neighbours are
  reachable through `prev` and `next`.
- The list can be walked forward **and** backward, which is useful for
  displaying the inventory in either order.
- Compared with an array: inserting or deleting in the middle of an array
  requires shifting elements, which costs O(n) each time. For a shop whose
  stock changes often, the linked list avoids that cost.

**Space complexity:** O(n) – one node per item, each holding four data
fields and two pointers.

### 1.2 Stack (`UndoStack`)

The undo history is a stack (last-in, first-out). Each sale record is pushed
onto the top; undo pops the top record.

| Operation | Code | Time complexity | Space | Notes |
|-----------|------|-----------------|-------|-------|
| **Push** (record a sale) | `push(record)` | **O(1)** | O(1) | One pointer update: new node points to the old top. |
| **Pop** (undo last sale) | `pop()` | **O(1)** | O(1) | One pointer update: the top moves one level down. |
| **Peek** | `peek()` | **O(1)** | O(1) | Reads the top record without removing it. |
| ** isEmpty ** | `isEmpty()` | **O(1)** | O(1) | Checks whether the top pointer is null. |

**Why a stack?**

- "Undo the last sale" is a classic **LIFO** problem: the most recent sale
  must be the first one reversed.
- Push and pop are both O(1), so recording and undoing sales is cheap
  regardless of how many sales have already happened.
- A queue would be the wrong choice here: it would undo the *oldest* sale
  first, which is not what the user wants.

**Space complexity:** O(s), where *s* is the number of sales recorded since
the last save/load.

---

## 2. Core Algorithms

### 2.1 Linear Search (`InventoryList.find`)

Used to locate an item by name (e.g. when a sale is recorded or undone).

- **Time:** O(n) – in the worst case every node is visited.
- **Space:** O(1) – only a few pointer variables.
- This is acceptable because a small shop's inventory is typically well
  under a few hundred items, where the constant factor of a hash map or BST
  would not be worth the extra complexity.

### 2.2 Selection Sort (primary – low-stock report)

`selectionSort(arr)` finds the smallest remaining quantity in each pass and
swaps it into position.

```
for i = 0 to n-2
    min = i
    for j = i+1 to n-1
        if arr[j].quantity < arr[min].quantity
            min = j
    swap arr[i] and arr[min]
```

- **Comparisons:** (n−1) + (n−2) + … + 1 = **n(n−1)/2 → O(n²)** (worst and average case).
- **Swaps:** at most **n−1 → O(n)** – far fewer than bubble sort.
- **Space:** O(1) extra – the array is sorted in place.
- **Best case:** still O(n²) – selection sort always scans the unsorted part.

### 2.3 Bubble Sort (comparison algorithm)

`bubbleSort(arr)` repeatedly swaps adjacent items that are out of order.

- **Comparisons / swaps:** **O(n²)** in the worst and average case.
- **Best case:** **O(n)** – with the early-exit flag, one pass with no swaps
  means the list is already sorted.
- **Space:** O(1) extra – sorted in place.

---

## 3. Comparison of the Two Sorting Algorithms

Both algorithms could be used for the low-stock report. They are compared
below, as required by the project rubric.

| Criterion | Selection sort | Bubble sort |
|-----------|----------------|-------------|
| **Worst-case time** | O(n²) | O(n²) |
| **Average-case time** | O(n²) | O(n²) |
| **Best-case time** | O(n²) (always scans) | O(n) (early exit) |
| **Number of swaps** | At most n−1 (very few) | Up to n²/2 (many) |
| **Space complexity** | O(1) | O(1) |
| **Stable?** | No (equal items may be reordered) | Yes (if implemented carefully) |
| **Adaptive?** | No | Yes (with early-exit flag) |
| **Ease of implementation** | Very simple | Very simple |

### Which one does the project use, and why?

The project uses **selection sort** for the low-stock report because:

1. It performs at most **n−1 swaps**, so the (slower) write operations are
   minimised. Bubble sort can swap on every comparison.
2. For a small shop inventory (typically under 30 items) the O(n²) cost is
   negligible, so simplicity and few swaps matter more than the best-case
   O(n) of bubble sort.
3. It is straightforward to explain and to verify in the report and demo.

Bubble sort is still implemented in `script.js` (`bubbleSort`) and is run
side-by-side with selection sort on the **Low-Stock Report** page, so the
comparison can be demonstrated live: both produce the identical sorted order.

> **Note on real-world use:** for very large inventories one would use an
> O(n log n) algorithm such as merge sort or the built-in `Array.prototype.sort`.
> For this project's scale, the O(n²) algorithms are sufficient and illustrate
> the course material clearly.

---

## 4. Summary of Complexities

| Operation | Data structure / algorithm | Time | Space |
|-----------|----------------------------|------|-------|
| Add an item | Doubly linked list append | **O(1)** | O(1) |
| Find an item by name | Linear search on linked list | **O(n)** | O(1) |
| Remove an item | Search + unlink | **O(n)** | O(1) |
| Record a sale | Stack push | **O(1)** | O(1) |
| Undo last sale | Stack pop + linear search | **O(1) + O(n)** | O(1) |
| Low-stock report (sort) | Selection sort | **O(n²)** | O(1) extra |
| Comparison sort | Bubble sort | **O(n²)** worst / O(n) best | O(1) extra |
| Save / load state | JSON serialisation | **O(n)** | O(n) |

**Overall space complexity:** O(n) for the inventory plus O(s) for the undo
stack, where *n* is the number of items and *s* is the number of recorded
sales.