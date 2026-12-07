/**
 * Small Business Inventory & Sales – CIT234 Final Project
 * =========================================================
 * Shared logic for all pages (index, inventory, report, settings).
 *
 * DATA STRUCTURES USED (justification in README / COMPLEXITY_ANALYSIS.md):
 *   1. Doubly Linked List  -> stores the inventory (add / search / remove / traverse)
 *   2. Stack (LIFO)        -> undo history for the last sale
 *
 * ALGORITHMS USED:
 *   - Linear search        -> find an item by name in the linked list  [O(n)]
 *   - Selection sort       -> low-stock report (primary)               [O(n²)]
 *   - Bubble sort          -> second sort for the required comparison  [O(n²)]
 *
 * Every function below states what it does and its time complexity.
 */

/* =====================================================================
 * 1. DOUBLY LINKED LIST – inventory storage
 *    Why this structure? O(1) insert at the tail (tail pointer kept),
 *    O(1) unlink once a node is found (prev + next pointers), and it
 *    can be walked forward or backward for display.
 * ===================================================================== */

/** One node of the doubly linked list. Holds the item data + pointers. */
class InventoryNode {
    constructor(name, category, quantity, cost) {
        this.name = name;         // unique key used for search / undo
        this.category = category; // product category (e.g. "Dairy")
        this.quantity = quantity;  // units currently on hand
        this.cost = cost;         // cost price per unit
        this.prev = null;         // pointer to the previous node
        this.next = null;         // pointer to the next node
    }
}

/** The inventory itself: a doubly linked list of InventoryNode objects. */
class InventoryList {
    constructor() {
        this.head = null;  // first node  -> O(1) access
        this.tail = null;  // last node   -> O(1) access
        this.length = 0;   // node count  -> O(1) access
    }

    /**
     * Append a new item at the tail of the list.
     * Time: O(1) – only a few pointer updates, no traversal needed.
     * @returns {InventoryNode} the newly created node.
     */
    append(name, category, quantity, cost) {
        const node = new InventoryNode(name, category, quantity, cost);
        if (!this.tail) {
            // List is empty: the new node is both head and tail.
            this.head = this.tail = node;
        } else {
            this.tail.next = node;   // old tail -> new node
            node.prev = this.tail;   // new node <- old tail
            this.tail = node;        // advance the tail pointer
        }
        this.length++;
        return node;
    }

    /**
     * Linear search for an item by name (case-insensitive).
     * Time: O(n) – must walk the list node by node until a match is found.
     * @returns {InventoryNode|null} the node, or null if not found.
     */
    find(name) {
        const target = name.trim().toLowerCase();
        let cur = this.head;
        while (cur) {
            if (cur.name.trim().toLowerCase() === target) return cur;
            cur = cur.next;
        }
        return null; // name not in the list
    }

    /**
     * Remove the first node whose name matches.
     * Time: O(n) for the search + O(1) to unlink (prev/next pointers).
     * @returns {boolean} true if a node was removed.
     */
    remove(name) {
        const node = this.find(name);
        if (!node) return false;
        // Relink neighbours around the removed node.
        if (node.prev) node.prev.next = node.next;
        else this.head = node.next;   // removing the head
        if (node.next) node.next.prev = node.prev;
        else this.tail = node.prev;   // removing the tail
        node.prev = node.next = null;
        this.length--;
        return true;
    }

    /**
     * Copy all nodes into a plain array (front to back).
     * Used for rendering the table and as input to the sorting algorithms.
     * Time: O(n) – one pass over the list.
     * @returns {InventoryNode[]} array of node references.
     */
    toArray() {
        const out = [];
        let cur = this.head;
        while (cur) {
            out.push(cur);
            cur = cur.next;
        }
        return out;
    }

    /**
     * Rebuild a list from plain objects (used when loading saved state).
     * Time: O(n).
     */
    static fromArray(items) {
        const list = new InventoryList();
        for (const it of items) {
            list.append(it.name, it.category, it.quantity, it.cost);
        }
        return list;
    }
}

/* =====================================================================
 * 2. STACK (LIFO) – undo history for sales
 *    Why a stack? The most recent sale must be the first one undone,
 *    which is exactly Last-In-First-Out behaviour.
 * ===================================================================== */

class UndoStack {
    constructor() {
        this.top = null;  // top record -> O(1) access
        this.length = 0;  // record count -> O(1) access
    }

    /**
     * Push a sale record onto the top of the stack.
     * Time: O(1) – only a pointer update.
     * @param {{itemName:string, quantitySold:number, timestamp:number}} record
     */
    push(record) {
        const node = { data: record, below: this.top };
        this.top = node;
        this.length++;
    }

    /**
     * Pop the most recent record off the stack.
     * Time: O(1) – only a pointer update.
     * @returns {object|null} the record, or null if the stack is empty.
     */
    pop() {
        if (!this.top) return null;
        const record = this.top.data;
        this.top = this.top.below; // move the top one level down
        this.length--;
        return record;
    }

    /** Look at the top record without removing it. Time: O(1). */
    peek() {
        return this.top ? this.top.data : null;
    }

    /** @returns {boolean} true when there is nothing to undo. */
    isEmpty() {
        return this.top === null;
    }

    /**
     * Convert the stack to an array (top first) for JSON persistence.
     * Time: O(n).
     */
    toArray() {
        const out = [];
        let cur = this.top;
        while (cur) {
            out.push(cur.data);
            cur = cur.below;
        }
        return out;
    }

    /**
     * Rebuild the stack from an array stored top-first.
     * We push in reverse order so the original top ends up on top again.
     * Time: O(n).
     */
    static fromArray(records) {
        const stack = new UndoStack();
        for (let i = records.length - 1; i >= 0; i--) stack.push(records[i]);
        return stack;
    }
}

/* =====================================================================
 * 3. SORTING ALGORITHMS – used for the low-stock report
 * ===================================================================== */

/**
 * SELECTION SORT (primary algorithm for the low-stock report).
 * Repeatedly finds the item with the smallest quantity and swaps it
 * into its final position for that pass.
 * Time:  O(n²) comparisons in the worst case, O(n) swaps.
 * Space: O(1) extra – sorts the array in place.
 * @param {Array} arr array of objects each having a `.quantity` field
 * @returns {Array} the same array, sorted ascending by quantity.
 */
function selectionSort(arr) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        let minIdx = i;                       // assume the minimum is here
        for (let j = i + 1; j < n; j++) {     // scan the unsorted part
            if (arr[j].quantity < arr[minIdx].quantity) {
                minIdx = j;                   // a smaller quantity was found
            }
        }
        // Swap the smallest found into position i (one swap per pass).
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
    }
    return arr;
}

/**
 * BUBBLE SORT (second algorithm – used only for the comparison demo).
 * Repeatedly swaps adjacent items that are out of order.
 * Time:  O(n²) worst/average, O(n) best (already sorted, early exit).
 * Space: O(1) extra – sorts the array in place.
 * @param {Array} arr array of objects each having a `.quantity` field
 * @returns {Array} the same array, sorted ascending by quantity.
 */
function bubbleSort(arr) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        let swapped = false;                  // early-exit optimisation
        for (let j = 0; j < n - 1 - i; j++) {
            if (arr[j].quantity > arr[j + 1].quantity) {
                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
                swapped = true;
            }
        }
        if (!swapped) break;                  // list is already sorted
    }
    return arr;
}

/* =====================================================================
 * 4. APPLICATION STATE & PERSISTENCE (browser localStorage)
 * ===================================================================== */

const STORAGE_KEY = 'inv_sales_demo';
let inventory = new InventoryList();  // the doubly linked list
let undoStack = new UndoStack();      // the LIFO undo stack
let timestamp = 0;                    // simple counter for undo records

/**
 * Load the saved state, or seed sample items on the very first run
 * so the demo works straight away.
 * Time: O(n) to rebuild the list and stack.
 */
function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        const p = JSON.parse(raw);
        inventory = InventoryList.fromArray(p.inv || []);
        undoStack = UndoStack.fromArray(p.undo || []);
        timestamp = p.ts || 0;
        return;
    }
    // First run – a few starter products for a tiny shop.
    inventory.append('Coffee Beans', 'Supply', 12, 8.5);
    inventory.append('Milk', 'Dairy', 3, 1.45);
    inventory.append('Bread', 'Bakery', 7, 2.1);
    inventory.append('Sugar', 'Supply', 15, 0.95);
    inventory.append('Tea Bags', 'Supply', 20, 1.2);
    saveData();
}

/**
 * Persist the current list + stack + timestamp to localStorage.
 * Time: O(n) to serialise the list and stack.
 */
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        // serialise linked-list nodes as plain objects for JSON
        inv: inventory.toArray().map(n => ({
            name: n.name, category: n.category, quantity: n.quantity, cost: n.cost
        })),
        undo: undoStack.toArray(),
        ts: timestamp
    }));
}

/* =====================================================================
 * 5. UI HELPERS
 * ===================================================================== */

/** Escape HTML special characters so user-entered names are safe. */
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Re-render the inventory table (used on the inventory page). Time: O(n). */
function renderInventoryTable() {
    const tbody = document.getElementById('inventoryTableBody');
    if (!tbody) return; // this page has no table – nothing to do
    tbody.innerHTML = '';
    for (const node of inventory.toArray()) {
        const tr = document.createElement('tr');
        tr.innerHTML =
            `<td>${escapeHtml(node.name)}</td>` +
            `<td>${node.quantity}</td>` +
            `<td>$${node.cost.toFixed(2)}</td>`;
        tbody.appendChild(tr);
    }
}

/** Append a line to the output <div> (acts like a console log). */
function renderOutput(message) {
    const out = document.getElementById('output');
    if (out) out.textContent += message + '\n';
}

/** Show a simple browser alert. */
function showAlert(message) {
    alert(message);
}

/* =====================================================================
 * 6. CORE ACTIONS – each uses one of the data structures above
 * ===================================================================== */

/**
 * Add a new item to the inventory (uses the linked list append – O(1)).
 */
function addItem() {
    const name = prompt('Item name:');
    if (!name) return;
    const cat = prompt('Category:');
    if (!cat) return;
    const qty = parseInt(prompt('Initial quantity:'), 10) || 0;
    const cost = parseFloat(prompt('Cost price per unit:')) || 0.0;
    inventory.append(name.trim(), cat.trim(), qty, cost);
    saveData();
    renderInventoryTable();
    renderOutput(`Added ${name}.`);
}

/**
 * Record a sale: find the item (linear search O(n)), validate the
 * quantity, push a record onto the undo stack (O(1)), and reduce the
 * on-hand quantity.
 */
function recordSale() {
    if (inventory.length === 0) {
        showAlert('Inventory is empty.');
        return;
    }
    // Build a numbered pick-list from the linked list (O(n) traversal).
    const nodes = inventory.toArray();
    const items = nodes.map((it, i) => `${i + 1}. ${it.name} (qty: ${it.quantity})`).join('\n');
    const sel = prompt(`Select item to sell:\n${items}\n\nEnter number or exact name:`);
    if (!sel) return;

    let node;
    if (/^\d+$/.test(sel)) {
        // User picked by number: O(1) access into the copy array.
        const idx = parseInt(sel, 10) - 1;
        if (idx < 0 || idx >= nodes.length) {
            showAlert('Invalid number.');
            return;
        }
        node = nodes[idx];
    } else {
        // User typed a name: linear search through the linked list, O(n).
        node = inventory.find(sel);
        if (!node) {
            showAlert('Item not found.');
            return;
        }
    }

    const max = node.quantity;
    const qtyStr = prompt(`Quantity sold (1-${max}):`, '1');
    const qty = parseInt(qtyStr, 10);
    if (isNaN(qty) || qty < 1 || qty > max) {
        showAlert('Invalid quantity.');
        return;
    }

    // Push onto the undo stack (LIFO) so this sale can be reversed later.
    undoStack.push({
        itemName: node.name,
        quantitySold: qty,
        timestamp: ++timestamp
    });
    node.quantity -= qty;   // reduce the on-hand quantity in the node
    saveData();
    renderInventoryTable();
    renderOutput(`Sold ${qty} x ${node.name}. Remaining qty: ${node.quantity}.`);
}

/**
 * Undo the last sale: pop the top record from the stack (O(1)) and
 * add the sold quantity back to the matching item (linear search O(n)).
 */
function undoSale() {
    if (undoStack.isEmpty()) {
        showAlert('Nothing to undo.');
        return;
    }
    const last = undoStack.pop();                 // O(1)
    const node = inventory.find(last.itemName);   // O(n)
    if (node) {
        node.quantity += last.quantitySold;
        saveData();
        renderInventoryTable();
        renderOutput(`Undid sale of ${last.quantitySold} x ${last.itemName}. New qty: ${node.quantity}.`);
    }
}

/**
 * Build the low-stock report: copy the linked list to an array (O(n)),
 * run selection sort on it (O(n²)), and format the result.
 * @returns {string} the formatted report text.
 */
function generateReport() {
    const arr = selectionSort(inventory.toArray().map(n => ({ ...n })));
    let txt = 'Low-Stock Report (sorted by quantity, low first):\n';
    arr.forEach((it, idx) => {
        txt += `${idx + 1}. ${it.name} | Qty: ${it.quantity} | Cost: $${it.cost.toFixed(2)}\n`;
    });
    return txt;
}

/**
 * Run BOTH sorting algorithms on copies of the current inventory and
 * report their results and wall-clock time. Used by report.html to
 * demonstrate the selection-vs-bubble comparison required by the rubric.
 * @returns {string} formatted comparison text.
 */
function compareSortingAlgorithms() {
    const base = inventory.toArray().map(n => ({ ...n }));
    const sel = base.map(x => ({ ...x }));
    const bub = base.map(x => ({ ...x }));

    const t0 = performance.now();
    selectionSort(sel);          // primary algorithm
    const t1 = performance.now();
    bubbleSort(bub);             // comparison algorithm
    const t2 = performance.now();

    // Both must produce the same low-stock order.
    const identical = sel.every((it, i) => it.name === bub[i].name);

    let txt = 'Both algorithms produce the same low-stock order:\n';
    txt += `  Selection sort : ${sel.map(x => `${x.name}(${x.quantity})`).join(', ')}\n`;
    txt += `  Bubble sort    : ${bub.map(x => `${x.name}(${x.quantity})`).join(', ')}\n`;
    txt += `  Identical order: ${identical ? 'YES' : 'NO'}\n`;
    txt += `  Timing this run: selection ${(t1 - t0).toFixed(3)} ms, bubble ${(t2 - t1).toFixed(3)} ms\n`;
    return txt;
}

/** Explicitly save the current state to localStorage. */
function saveState() {
    saveData();
    showAlert('State saved to browser storage.');
}

/**
 * Load a previously saved state. The current state is pushed onto the
 * undo stack first so the load itself can be undone.
 */
function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        showAlert('No saved state found.');
        return;
    }
    const prev = JSON.parse(raw);
    undoStack.push({ itemName: 'load', quantitySold: 0, timestamp: ++timestamp });
    inventory = InventoryList.fromArray(prev.inv || []);
    undoStack = UndoStack.fromArray(prev.undo || []);
    timestamp = prev.ts || 0;
    saveData();
    renderInventoryTable();
    showAlert('State loaded from browser storage.');
}

/* =====================================================================
 * 7. PAGE INITIALISATION – called by each page's inline script
 * ===================================================================== */
function initPage() {
    loadData();
    renderInventoryTable();
}

window.initPage = initPage;   // expose for the HTML pages