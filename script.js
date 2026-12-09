/**
 * Small Business Inventory & Sales - CIT234 Final Project
 * =========================================================
 * Shared logic for every page (index / inventory / report / settings).
 *
 * DATA STRUCTURES USED (justified in README + COMPLEXITY_ANALYSIS.md):
 *   1. Doubly Linked List  -> stores the inventory (add / search / remove / walk)
 *   2. Stack (LIFO)        -> undo history for sales
 *
 * ALGORITHMS USED:
 *   - Linear search        -> find an item by name in the linked list   [O(n)]
 *   - Selection sort       -> low-stock report (primary algorithm)      [O(n^2)]
 *   - Bubble sort          -> second sort for the required comparison   [O(n^2)]
 *
 * UI NOTE (redesign): the old prompt()/alert() dialogs are gone. Input is
 * collected by in-page <dialog> forms and feedback is shown as toasts.
 *
 * Every function below says what it does and its time complexity.
 */

/* =====================================================================
 * 0. SHARED CONSTANTS
 * ===================================================================== */

const STORAGE_KEY = 'inv_sales_demo';           // autosave key (written every action)
const SNAPSHOT_KEY = 'inv_sales_demo_snapshot'; // manual snapshot (Save / Load buttons)
const LOW_STOCK_THRESHOLD = 5;                  // qty <= this prints a sale-red tag
const ACTIVITY_LIMIT = 40;                      // keep the activity log short

/* =====================================================================
 * 1. DOUBLY LINKED LIST - inventory storage
 *    Why this structure? O(1) insert at the tail (a tail pointer is kept),
 *    O(1) unlink once a node is found (prev + next pointers), and it can
 *    be walked forward or backward for display.
 * ===================================================================== */

/** One node of the doubly linked list. Holds the item data + pointers. */
class InventoryNode {
    constructor(name, category, quantity, cost) {
        this.name = name;          // unique key used for search / undo
        this.category = category;  // product category (e.g. "Dairy")
        this.quantity = quantity;  // units currently on hand
        this.cost = cost;          // cost price per unit
        this.prev = null;          // pointer to the previous node
        this.next = null;          // pointer to the next node
    }
}

/** The inventory itself: a doubly linked list of InventoryNode objects. */
class InventoryList {
    constructor() {
        this.head = null;  // first node -> O(1) access
        this.tail = null;  // last node  -> O(1) access
        this.length = 0;   // node count -> O(1) access
    }

    /**
     * Append a new item at the tail of the list.
     * Time: O(1) - only a few pointer updates, no traversal needed.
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
     * Time: O(n) - must walk the list node by node until a match is found.
     * @returns {InventoryNode|null} the node, or null if not found.
     */
    find(name) {
        const target = String(name).trim().toLowerCase();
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
     * Used for rendering and as input to the sorting algorithms.
     * Time: O(n) - one pass over the list.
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
 * 2. STACK (LIFO) - undo history for sales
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
     * Time: O(1) - only a pointer update.
     * @param {{itemName:string, quantitySold:number, timestamp:number}} record
     */
    push(record) {
        const node = { data: record, below: this.top };
        this.top = node;
        this.length++;
    }

    /**
     * Pop the most recent record off the stack.
     * Time: O(1) - only a pointer update.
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
 * 3. SORTING ALGORITHMS - used for the low-stock report
 *
 *    Both functions take an optional `stats` object. When supplied, they
 *    count comparisons and swaps into it so the report page can show the
 *    algorithms working live. Passing no stats changes nothing: the sort
 *    order and the complexity are identical either way.
 * ===================================================================== */

/**
 * SELECTION SORT (primary algorithm for the low-stock report).
 * Repeatedly finds the item with the smallest quantity and swaps it into
 * its final position for that pass.
 * Time:  O(n^2) comparisons in the worst case, O(n) swaps.
 * Space: O(1) extra - sorts the array in place.
 * @param {Array} arr array of objects each having a `.quantity` field
 * @param {{comparisons:number, swaps:number}} [stats] optional live counters
 * @returns {Array} the same array, sorted ascending by quantity.
 */
function selectionSort(arr, stats) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        let minIdx = i;                       // assume the minimum is here
        for (let j = i + 1; j < n; j++) {     // scan the unsorted part
            if (stats) stats.comparisons++;
            if (arr[j].quantity < arr[minIdx].quantity) {
                minIdx = j;                   // a smaller quantity was found
            }
        }
        // Swap the smallest found into position i (one swap per pass).
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        if (stats) stats.swaps++;
    }
    return arr;
}

/**
 * BUBBLE SORT (second algorithm - used for the comparison demo).
 * Repeatedly swaps adjacent items that are out of order.
 * Time:  O(n^2) worst/average, O(n) best (already sorted, early exit).
 * Space: O(1) extra - sorts the array in place.
 * @param {Array} arr array of objects each having a `.quantity` field
 * @param {{comparisons:number, swaps:number}} [stats] optional live counters
 * @returns {Array} the same array, sorted ascending by quantity.
 */
function bubbleSort(arr, stats) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        let swapped = false;                  // early-exit optimisation
        for (let j = 0; j < n - 1 - i; j++) {
            if (stats) stats.comparisons++;
            if (arr[j].quantity > arr[j + 1].quantity) {
                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
                swapped = true;
                if (stats) stats.swaps++;
            }
        }
        if (!swapped) break;                  // list is already sorted
    }
    return arr;
}

/* =====================================================================
 * 4. LIVE STATE (declared after the classes it depends on)
 * ===================================================================== */

let inventory = new InventoryList();  // the doubly linked list
let undoStack = new UndoStack();      // the LIFO undo stack
let activity  = [];                   // [{t, msg}] recent actions
let timestamp = 0;                    // counter stamped onto undo records
let pendingRemove = null;             // item name awaiting remove confirmation

/* =====================================================================
 * 5. PERSISTENCE - browser localStorage
 * ===================================================================== */

/**
 * Build the plain object that is written to storage. The linked list and
 * the stack are flattened to arrays because JSON cannot hold pointers.
 * Time: O(n).
 */
function snapshotObject() {
    return {
        inv: inventory.toArray().map(n => ({
            name: n.name, category: n.category, quantity: n.quantity, cost: n.cost
        })),
        undo: undoStack.toArray(),
        activity: activity.slice(0, ACTIVITY_LIMIT),
        ts: timestamp
    };
}

/** Persist the current list + stack + log to localStorage. Time: O(n). */
function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshotObject()));
    } catch (e) {
        // Storage can be blocked (private mode); the app still works in memory.
    }
}

/** Seed a first-run shelf with a few sample products. Time: O(n). */
function seedSample() {
    inventory = new InventoryList();
    undoStack = new UndoStack();
    activity  = [];
    timestamp = 0;
    inventory.append('Coffee Beans', 'Supply', 12, 8.5);
    inventory.append('Milk',         'Dairy',   4, 1.45);
    inventory.append('Bread',        'Bakery', 30, 2.1);
    inventory.append('Sugar',        'Supply',  2, 0.95);
    inventory.append('Tea Bags',     'Supply',  8, 1.2);
    inventory.append('Rice',         'Grocery', 20, 3.75);
    activity.unshift({ t: Date.now(), msg: 'Started with 6 sample products.' });
    saveData();
}

/**
 * Load the saved state, or seed sample items on the very first run so the
 * demo works straight away. Time: O(n) to rebuild the list and stack.
 */
function loadData() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
        try {
            const p = JSON.parse(raw);
            inventory = InventoryList.fromArray(p.inv || []);
            undoStack = UndoStack.fromArray(p.undo || []);
            activity  = Array.isArray(p.activity) ? p.activity : [];
            timestamp = p.ts || 0;
            return;
        } catch (e) {
            // Corrupt snapshot - fall through and reseed.
        }
    }
    seedSample();
}

/* =====================================================================
 * 6. SMALL HELPERS
 * ===================================================================== */

/** Escape HTML special characters so user-entered names are safe. */
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Shorthand for getElementById. */
function $(id) { return document.getElementById(id); }

/** Set an element's text if it exists. */
function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
}

/** Format an epoch-millisecond value as HH:MM:SS. Time: O(1). */
function fmtTime(ms) {
    const d = new Date(ms);
    const two = n => String(n).padStart(2, '0');
    return two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds());
}

/**
 * Format a duration in milliseconds for display. Sub-tenth-millisecond
 * runs read as "<0.1" rather than a misleading "0.000". Time: O(1).
 */
function fmtMs(ms) {
    if (ms < 0.1) return '<0.1';
    return ms.toFixed(1);
}

/** Is this item at or below the low-stock line? Time: O(1). */
function isLow(node) { return node.quantity <= LOW_STOCK_THRESHOLD; }

/** Show a short-lived message (replaces alert()). */
function toast(message, kind) {
    let host = document.querySelector('.toasts');
    if (!host) {
        host = document.createElement('div');
        host.className = 'toasts';
        document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'toast toast--' + (kind === 'err' ? 'err' : 'ok');
    el.textContent = message;
    host.appendChild(el);
    const ttl = kind === 'err' ? 4200 : 2600;
    setTimeout(() => {
        el.classList.add('toast--out');
        setTimeout(() => el.remove(), 220);
    }, ttl);
}

/* =====================================================================
 * 7. SUMMARY STRIP, ACTIVITY LOG, UNDO STACK
 * ===================================================================== */

/** Record an action in the activity log, then persist + repaint. Time: O(n). */
function addActivity(msg) {
    activity.unshift({ t: Date.now(), msg: msg });
    if (activity.length > ACTIVITY_LIMIT) activity.length = ACTIVITY_LIMIT;
    saveData();
    renderActivity();
    renderSummary();
}

/** Repaint the four-cell summary strip shared by every page. Time: O(n). */
function renderSummary() {
    const el = $('summaryStrip');
    if (!el) return;
    const nodes = inventory.toArray();
    const units = nodes.reduce((sum, n) => sum + n.quantity, 0);
    const low   = nodes.filter(isLow).length;
    el.innerHTML =
        '<div class="stat"><span class="stat__label">Items</span>' +
            '<span class="stat__value">' + inventory.length + '</span></div>' +
        '<div class="stat"><span class="stat__label">Units</span>' +
            '<span class="stat__value">' + units + '</span></div>' +
        '<div class="stat' + (low ? ' stat--warn' : '') + '"><span class="stat__label">Low stock</span>' +
            '<span class="stat__value">' + low + '</span></div>' +
        '<div class="stat"><span class="stat__label">Undo depth</span>' +
            '<span class="stat__value">' + undoStack.length + '</span></div>';
}

/** Repaint the activity log (inventory page). Time: O(n). */
function renderActivity() {
    const el = $('activityLog');
    if (!el) return;
    if (!activity.length) {
        el.innerHTML = '<li><span class="log__msg muted">No activity yet.</span></li>';
        return;
    }
    el.innerHTML = activity.map(a =>
        '<li><span class="log__time">' + fmtTime(a.t) + '</span>' +
        '<span class="log__msg">' + escapeHtml(a.msg) + '</span></li>').join('');
}

/** Repaint the live undo stack (inventory page). Time: O(n). */
function renderUndoStack() {
    const el = $('undoStackList');
    if (!el) return;
    const recs = undoStack.toArray();
    const empty = $('undoEmpty');
    if (empty) empty.hidden = recs.length > 0;
    el.innerHTML = recs.map(r =>
        '<li><span class="log__msg">' + escapeHtml(r.itemName) +
        ' x ' + r.quantitySold + '</span></li>').join('');
}

/* =====================================================================
 * 8. PAGE RENDERERS
 * ===================================================================== */

/** One shelf-edge "plate" tag for the overview planogram. */
function plateHtml(n) {
    const low = isLow(n);
    return '<div class="plate' + (low ? ' plate--low' : '') + '">' +
        '<span class="plate__cat">' + escapeHtml(n.category) + '</span>' +
        '<span class="plate__name">' + escapeHtml(n.name) + '</span>' +
        '<span class="plate__qty">' + n.quantity + '<small>on hand</small></span>' +
    '</div>';
}

/** Draw the read-only planogram (overview page). Time: O(n). */
function renderPlanogram(targetId) {
    const el = $(targetId);
    if (!el) return;
    const nodes = inventory.toArray();
    el.innerHTML = nodes.length
        ? nodes.map(plateHtml).join('')
        : '<p class="muted">The shelf is empty. <a href="inventory.html">Add an item</a>.</p>';
}

/** One row of the inventory planogram table. */
function inventoryRowHtml(n, rank) {
    const low = isLow(n);
    return '<tr class="' + (low ? 'is-low' : '') + '">' +
        '<td class="rank">' + rank + '</td>' +
        '<td><div class="item__name">' + escapeHtml(n.name) + '</div>' +
            '<div class="item__cat">' + escapeHtml(n.category) + '</div></td>' +
        '<td><span class="tag' + (low ? ' tag--low' : '') + '">' + n.quantity +
            '<span class="tag__unit">on hand</span></span></td>' +
        '<td class="price">$' + n.cost.toFixed(2) + '</td>' +
        '<td class="actions"><div class="row-actions">' +
            '<button class="btn btn--ghost" type="button" data-sell="' + escapeHtml(n.name) + '">Sell</button>' +
            '<button class="btn btn--danger" type="button" data-remove="' + escapeHtml(n.name) + '">Remove</button>' +
        '</div></td>' +
    '</tr>';
}

/** Repaint the inventory table and wire its per-row Sell/Remove buttons. Time: O(n). */
function renderInventoryTable() {
    const tbody = $('inventoryTableBody');
    if (!tbody) return;
    const input = $('itemSearch');
    const term = input ? input.value.trim().toLowerCase() : '';
    // Keep each node's shelf position so the # column stays stable while filtering.
    const all = inventory.toArray().map((n, i) => ({ n, pos: i + 1 }));
    // Filter by name or category when a search term is present (O(n)).
    const shown = term
        ? all.filter(r => (r.n.name + ' ' + r.n.category).toLowerCase().indexOf(term) !== -1)
        : all;
    const empty = $('inventoryEmpty');
    if (empty) {
        empty.hidden = shown.length > 0;
        if (!shown.length) {
            empty.innerHTML = all.length
                ? 'No items match &ldquo;' + escapeHtml(term) + '&rdquo;.'
                : 'No items yet. Use <strong>+ Add item</strong> to stock the shelf.';
        }
    }
    tbody.innerHTML = shown.map(r => inventoryRowHtml(r.n, r.pos)).join('');
    tbody.querySelectorAll('button[data-sell]').forEach(b =>
        b.addEventListener('click', () => openSaleDialog(b.getAttribute('data-sell'))));
    tbody.querySelectorAll('button[data-remove]').forEach(b =>
        b.addEventListener('click', () => openRemoveDialog(b.getAttribute('data-remove'))));
}

/** Full repaint of the inventory page. */
function renderInventoryPage() {
    renderInventoryTable();
    renderActivity();
    renderUndoStack();
}

/** One row of the sorted low-stock report. */
function reportRowHtml(n, rank) {
    const low = isLow(n);
    return '<tr data-id="' + escapeHtml(n.name) + '" class="' + (low ? 'is-low' : '') + '">' +
        '<td class="rank">' + rank + '</td>' +
        '<td><div class="item__name">' + escapeHtml(n.name) + '</div>' +
            '<div class="item__cat">' + escapeHtml(n.category) + '</div></td>' +
        '<td><span class="tag' + (low ? ' tag--low' : '') + '">' + n.quantity +
            '<span class="tag__unit">on hand</span></span></td>' +
        '<td class="price">$' + n.cost.toFixed(2) + '</td>' +
    '</tr>';
}

/**
 * Draw the low-stock report: copy the linked list O(n), run selection
 * sort on the copy O(n^2), and render the sorted rows.
 */
function renderReportPage() {
    const tbody = $('reportTableBody');
    if (!tbody) return;
    const sorted = selectionSort(inventory.toArray().map(n => ({ ...n })));
    const empty = $('reportEmpty');
    if (empty) empty.hidden = sorted.length > 0;
    tbody.innerHTML = sorted.map((n, i) => reportRowHtml(n, i + 1)).join('');
}

/** Repaint the storage inspector on the settings page. */
function renderSettingsPage() {
    setText('stItems', inventory.length);
    setText('stUndo', undoStack.length);
    // Report whether a manual snapshot exists, and how many items it holds.
    let snapLabel = '\u2014';   // em dash = no snapshot yet
    try {
        const raw = localStorage.getItem(SNAPSHOT_KEY);
        if (raw) {
            const p = JSON.parse(raw);
            snapLabel = (p.inv ? p.inv.length : 0) + ' items';
        }
    } catch (e) { snapLabel = '\u2014'; }
    setText('stSnap', snapLabel);
    const dump = $('storageDump');
    if (dump) dump.textContent = JSON.stringify(snapshotObject(), null, 2);
}

/* =====================================================================
 * 9. ACTIONS - each uses one of the data structures above
 * ===================================================================== */

/** Open the add-item dialog (replaces the old prompt() chain). */
function openAddDialog() {
    const dlg = $('dlgAdd');
    if (!dlg) return;
    $('formAdd').reset();
    $('addErr').textContent = '';
    dlg.showModal();
    $('addName').focus();
}

/** Add a new item (linked list append - O(1)). */
function submitAddForm() {
    const err  = $('addErr');
    const name = $('addName').value.trim();
    const cat  = $('addCat').value.trim() || 'Uncategorised';
    if (!name) { err.textContent = 'Enter an item name.'; return; }
    if (inventory.find(name)) { err.textContent = 'That item is already on the shelf.'; return; }
    const qty = parseInt($('addQty').value.trim() || '0', 10);
    if (isNaN(qty) || qty < 0) { err.textContent = 'Quantity must be 0 or more.'; return; }
    const cost = parseFloat($('addCost').value.trim() || '0');
    if (isNaN(cost) || cost < 0) { err.textContent = 'Unit cost must be 0 or more.'; return; }

    inventory.append(name, cat, qty, cost);            // O(1)
    addActivity('Added ' + name + ' (' + qty + ' on hand).');
    $('dlgAdd').close();
    renderInventoryPage();
    toast('Added "' + name + '".', 'ok');
}

/** Open the record-sale dialog, optionally pre-selecting an item. */
function openSaleDialog(preselectName) {
    const dlg = $('dlgSale');
    if (!dlg) return;
    if (inventory.length === 0) {
        toast('The shelf is empty - add an item first.', 'err');
        return;
    }
    const sel = $('saleItem');
    sel.innerHTML = inventory.toArray().map(n =>
        '<option value="' + escapeHtml(n.name) + '">' + escapeHtml(n.name) +
        ' - ' + n.quantity + ' on hand</option>').join('');
    if (preselectName) {
        const opt = Array.from(sel.options).find(o => o.value === preselectName);
        if (opt) sel.value = preselectName;
    }
    $('saleQty').value = '1';
    $('saleErr').textContent = '';
    updateSaleHint();
    dlg.showModal();
}

/** Refresh the "N on hand" hint inside the sale dialog. Time: O(n). */
function updateSaleHint() {
    const node = inventory.find($('saleItem').value);   // linear search O(n)
    const hint = $('saleOnHand');
    if (hint) hint.textContent = node ? (node.quantity + ' on hand.') : '';
}

/**
 * Record a sale: find the item (linear search O(n)), validate the
 * quantity, push a record onto the undo stack (O(1)), and reduce the
 * on-hand quantity.
 */
function submitSaleForm() {
    const err  = $('saleErr');
    const name = $('saleItem').value;
    const node = inventory.find(name);                  // O(n)
    if (!node) { err.textContent = 'Pick an item.'; return; }
    const qty = parseInt($('saleQty').value.trim(), 10);
    if (isNaN(qty) || qty < 1) { err.textContent = 'Quantity must be at least 1.'; return; }
    if (qty > node.quantity) { err.textContent = 'Only ' + node.quantity + ' on hand.'; return; }

    undoStack.push({                                    // O(1)
        itemName: node.name,
        quantitySold: qty,
        timestamp: ++timestamp
    });
    node.quantity -= qty;
    addActivity('Sold ' + qty + ' x ' + node.name + ' - ' + node.quantity + ' left.');
    $('dlgSale').close();
    renderInventoryPage();
    toast('Sold ' + qty + ' x ' + node.name + '.', 'ok');
}

/**
 * Undo the last sale: pop the top record from the stack (O(1)) and add
 * the sold quantity back to the matching item (linear search O(n)).
 */
function undoSale() {
    if (undoStack.isEmpty()) { toast('Nothing to undo.', 'err'); return; }
    const last = undoStack.pop();                       // O(1)
    const node = inventory.find(last.itemName);         // O(n)
    if (!node) {
        // The item was removed after the sale, so there is nothing to restore.
        addActivity('Could not undo sale of ' + last.itemName + ': no longer on the shelf.');
        if ($('inventoryTableBody')) renderInventoryPage();
        toast('Cannot undo: "' + last.itemName + '" was removed.', 'err');
        return;
    }
    node.quantity += last.quantitySold;
    addActivity('Undid sale of ' + last.quantitySold + ' x ' + last.itemName + '.');
    if ($('inventoryTableBody')) renderInventoryPage();
    toast('Undid sale of ' + last.quantitySold + ' x ' + last.itemName + '.', 'ok');
}

/** Open the remove-item confirmation dialog for the given name. */
function openRemoveDialog(name) {
    const dlg = $('dlgRemove');
    if (!dlg) return;
    pendingRemove = name;
    setText('removeSub', 'Remove "' + name + '" from the shelf?');
    const err = $('removeErr');
    if (err) err.textContent = '';
    dlg.showModal();
}

/**
 * Remove an item from the doubly linked list.
 * Time: O(n) to find the node + O(1) to unlink it with prev/next pointers.
 */
function submitRemoveForm() {
    if (!pendingRemove) return;
    const name = pendingRemove;
    if (!inventory.remove(name)) {                      // O(n) find + O(1) unlink
        const err = $('removeErr');
        if (err) err.textContent = 'That item is no longer on the shelf.';
        return;
    }
    pendingRemove = null;
    addActivity('Removed ' + name + ' from the shelf.');
    $('dlgRemove').close();
    renderInventoryPage();
    toast('Removed "' + name + '".', 'ok');
}

/**
 * Race selection sort against bubble sort on the same data and show the
 * live counters, then glide the report rows into the new order.
 */
function runSortRace() {
    const tbody = $('reportTableBody');
    if (!tbody) return;
    const base = inventory.toArray().map(n => ({ ...n }));
    const selCopy = base.map(x => ({ ...x }));
    const bubCopy = base.map(x => ({ ...x }));
    const selStats = { comparisons: 0, swaps: 0 };
    const bubStats = { comparisons: 0, swaps: 0 };

    const t0 = performance.now();
    selectionSort(selCopy, selStats);                   // O(n^2)
    const t1 = performance.now();
    bubbleSort(bubCopy, bubStats);                      // O(n^2)
    const t2 = performance.now();
    const selTime = t1 - t0, bubTime = t2 - t1;

    // Fill the counters and the timing readouts.
    animateMetric('selComp', selStats.comparisons);
    animateMetric('selSwap', selStats.swaps);
    animateMetric('bubComp', bubStats.comparisons);
    animateMetric('bubSwap', bubStats.swaps);
    setText('selTime', fmtMs(selTime));
    setText('bubTime', fmtMs(bubTime));

    // Comparison bars, scaled against the busier of the two.
    const maxC = Math.max(selStats.comparisons, bubStats.comparisons, 1);
    const selBar = $('selBar'), bubBar = $('bubBar');
    if (selBar) selBar.style.width = (selStats.comparisons / maxC * 100) + '%';
    if (bubBar) bubBar.style.width = (bubStats.comparisons / maxC * 100) + '%';

    // Glide the visible rows into the sorted order.
    flipReorder(tbody, selCopy);

    const identical = selCopy.every((it, i) => it.name === bubCopy[i].name);
    const verdict = $('raceVerdict');
    if (verdict) {
        verdict.innerHTML =
            'Same order: <strong>' + (identical ? 'yes' : 'no') + '</strong>. ' +
            'Selection sort used <strong>' + selStats.comparisons + '</strong> comparisons and ' +
            '<strong>' + selStats.swaps + '</strong> swaps; bubble sort used <strong>' +
            bubStats.comparisons + '</strong> comparisons and <strong>' + bubStats.swaps +
            '</strong> swaps on ' + inventory.length + ' items.';
    }
    addActivity('Ran low-stock re-sort on ' + inventory.length + ' items.');
}

/**
 * FLIP animation: measure rows first, rebuild them in the new order, then
 * invert + play so they glide instead of jumping. Falls back to an instant
 * reorder when the user prefers reduced motion.
 */
function flipReorder(tbody, sortedNodes) {
    const first = new Map();
    Array.from(tbody.children).forEach(r => first.set(r.dataset.id, r.getBoundingClientRect().top));
    tbody.innerHTML = sortedNodes.map((n, i) => reportRowHtml(n, i + 1)).join('');

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    Array.from(tbody.children).forEach(r => {
        const prev = first.get(r.dataset.id);
        if (prev == null) return;
        const now = r.getBoundingClientRect().top;
        const dy = prev - now;
        if (dy) { r.style.transition = 'none'; r.style.transform = 'translateY(' + dy + 'px)'; }
    });
    requestAnimationFrame(() => {
        Array.from(tbody.children).forEach(r => {
            if (r.style.transform) {
                r.style.transition = 'transform .55s cubic-bezier(.2,.75,.2,1)';
                r.style.transform = '';
            }
        });
    });
}

/** Count a metric element up from 0 to its final value. */
function animateMetric(id, target) {
    const el = $(id);
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target <= 0) { el.textContent = target; return; }
    const dur = 650, start = performance.now();
    const step = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step); else el.textContent = target;
    };
    requestAnimationFrame(step);
}

/**
 * Take a manual snapshot. This writes to a SEPARATE key from the autosave,
 * so a snapshot survives later edits and a Reset - which is what makes
 * "Save then Load" a real, reversible operation instead of a no-op.
 * Time: O(n).
 */
function saveState() {
    try {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshotObject()));
    } catch (e) {
        toast('Could not write the snapshot (storage blocked).', 'err');
        return;
    }
    renderSettingsPage();
    toast('Snapshot saved.', 'ok');
}

/** Restore the manual snapshot taken with saveState(). Time: O(n). */
function loadState() {
    let raw = null;
    try { raw = localStorage.getItem(SNAPSHOT_KEY); } catch (e) { raw = null; }
    if (!raw) { toast('No snapshot yet - press Save state first.', 'err'); return; }
    let p;
    try { p = JSON.parse(raw); }
    catch (e) { toast('The snapshot is unreadable.', 'err'); return; }
    inventory = InventoryList.fromArray(p.inv || []);
    undoStack = UndoStack.fromArray(p.undo || []);
    activity  = Array.isArray(p.activity) ? p.activity : [];
    timestamp = p.ts || 0;
    addActivity('Loaded the saved snapshot.');   // persists + repaints
    renderSummary();
    if ($('inventoryTableBody')) renderInventoryPage();
    if ($('reportTableBody')) renderReportPage();
    renderSettingsPage();
    toast('Snapshot loaded.', 'ok');
}

/** Wipe everything and reseed the sample shelf (settings page). */
function resetToSample() {
    seedSample();
    renderSummary();
    if ($('inventoryTableBody')) renderInventoryPage();
    renderSettingsPage();
    toast('Shelf reset to sample data.', 'ok');
}

/* =====================================================================
 * 10. PAGE INITIALISATION - called by each page's inline script
 * ===================================================================== */
function initPage() {
    loadData();
    renderSummary();
}

window.initPage = initPage;   // expose for the HTML pages
