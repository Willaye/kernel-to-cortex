# Chapter 6: Data Structures

Every app you build stores and finds things. BloodBridge finds compatible donors within 10 km. Pillpoint suggests medicine names as the user types "pan". NOX keeps the last few GPS points of thousands of devices and pushes alerts in order of urgency. The code for these features can be short, but whether it answers in 5 milliseconds or 5 seconds depends almost entirely on **how the data is organised**. That organisation is called a **data structure**.

You already use data structures every day without naming them: arrays in React state, `Map` objects in NestJS caches, the call stack in every stack trace, the widget tree in Flutter, and B-tree indexes in PostgreSQL. Knowing what each one is good and bad at turns performance problems from mysteries into simple choices. It is also the core of almost every technical interview.

This chapter starts with how memory is laid out, then builds each important structure from scratch in TypeScript, shows where it already exists in your languages and tools, and finishes with the spatial structures that make "donors within 10 km" fast.

**What you will learn in this chapter**

- What a data structure is, and the difference between an abstract data type and its implementation
- How memory is laid out: contiguous blocks vs linked nodes, and why the CPU cache matters
- A first look at Big-O notation for measuring cost
- Arrays and dynamic arrays in JavaScript, Dart and Python, and amortised growth
- Strings, and why building them in a loop can be slow
- Linked lists, stacks, queues, deques and circular buffers
- Hash tables: hash functions, collisions, load factor, and JS `Map`/`Object`, Dart `Map` and Python `dict`
- Sets
- Trees: binary trees, binary search trees, balanced trees and the B-trees inside every database
- Tries for autocomplete
- Heaps and priority queues
- Graphs: adjacency lists and matrices, directed and weighted graphs
- Spatial structures for location apps: geohash, grids, quadtrees, R-trees and PostGIS GiST indexes
- How to choose the right structure for a problem

> **Analogy:** Throughout this chapter, picture **a hospital records office**. An **array** is a row of numbered filing cabinets: open cabinet 37 directly. A **linked list** is a chain of folders where each folder says where the next one is. A **stack** is a pile of trays: take from the top. A **queue** is the line at the reception desk. A **hash table** is a wall of lockers where the patient's name tells you exactly which locker to open. A **tree** is the office's directory of departments and sub-departments. A **graph** is the map of roads between hospitals. Each one makes some jobs fast and others slow.

## 6.1 What a data structure is

A **data structure** is a way of organising data in memory so that certain operations are efficient. The usual operations are:

| Operation | Question it answers | Example |
|---|---|---|
| **Access** | Give me item number *i* | The 10th donor in a list |
| **Search** | Is this item here, and where? | Is phone `0300...` registered? |
| **Insert** | Add an item | A new blood request arrives |
| **Delete** | Remove an item | A donor deletes her account |
| **Traverse** | Visit every item | Send a notification to every donor in a city |
| **Order** | Give me the smallest, largest, or items in a range | The most urgent request; donors aged 18 to 25 |

No structure is fast at all of them. Every structure is a **trade-off**: it makes some operations cheap by making others expensive, or by using more memory.

> **The problem it solved:** Early programs stored everything in plain arrays and searched them from start to end. As data grew from hundreds to millions of records, programs became unusably slow. From the 1950s onwards, researchers invented structures for specific jobs: linked lists (Allen Newell, Cliff Shaw and Herbert Simon, mid-1950s), hash tables (credited to Hans Peter Luhn at IBM, 1953), heaps (J. W. J. Williams, 1964) and B-trees (Rudolf Bayer and Edward McCreight, around 1970). In 1976 **Niklaus Wirth**, creator of Pascal, published a book whose title became a motto: *Algorithms + Data Structures = Programs*.

### Abstract data types vs data structures

An **abstract data type** (ADT) describes **what** operations exist and how they behave, without saying how they are built. A **data structure** is a concrete **how**.

| ADT (the "what") | Possible data structures (the "how") |
|---|---|
| List | Dynamic array, linked list |
| Stack | Dynamic array, linked list |
| Queue | Linked list, circular buffer, two stacks |
| Map / dictionary | Hash table, balanced search tree |
| Set | Hash table, balanced search tree, bit array |
| Priority queue | Binary heap, balanced search tree |

> **Difference:** **abstract data type vs data structure.** An ADT is a **contract** (like an interface in Chapter 5): "a queue lets you add at the back and remove from the front". A data structure is an **implementation** of that contract, with real memory layout and real costs. Dart's `Queue` interface has a `ListQueue` implementation (a circular buffer) and a `DoubleLinkedQueue` implementation. Same ADT, different costs.

> **In one line:** A data structure organises data so that the operations you need most are cheap, at the cost of others.

## 6.2 Memory layout: contiguous vs linked

Recall from Chapter 1 (How a Computer Works) that RAM is a long row of numbered bytes, and that reading data close to what you just read is much faster because of the CPU cache. Every data structure is built from just two ways of placing data in that row.

**Contiguous** storage puts items side by side in one block. To find item *i*, the computer calculates `start + i × itemSize` and jumps straight there.

**Linked** storage puts each item in its own separate block (a **node**) somewhere in memory, and each node holds a **pointer** (a reference, which is a memory address) to the next one.

```text
Contiguous (array): one block, items side by side
address:  1000  1008  1016  1024  1032
         ┌─────┬─────┬─────┬─────┬─────┐
         │ 12  │ 7   │ 31  │ 4   │ 19  │
         └─────┴─────┴─────┴─────┴─────┘
 item 3 is at 1000 + 3 × 8 = 1024: one jump

Linked (linked list): nodes scattered, each points to the next
 ┌────┬──────┐     ┌────┬──────┐     ┌────┬──────┐
 │ 12 │ 5520 ├────►│ 7  │ 2048 ├────►│ 31 │ null │
 └────┴──────┘     └────┴──────┘     └────┴──────┘
  at 1000           at 5520           at 2048
 item 2: start at the head and follow 2 pointers
```

| | Contiguous | Linked |
|---|---|---|
| Find item *i* | Instant: one calculation | Slow: follow *i* pointers |
| Insert/delete in the middle | Slow: shift every later item | Fast once you are at the spot: change two pointers |
| Grow | Sometimes must copy everything to a bigger block | Just allocate one more node |
| Memory per item | Only the item | Item plus one or two pointers |
| CPU cache | Excellent: neighbours arrive together | Poor: every node may be a cache miss |

> **Key idea:** On modern hardware, **contiguous memory usually wins** even when theory says a linked structure should be faster, because walking through an array uses the cache and walking through scattered nodes does not. This is why arrays and array-based structures (dynamic arrays, heaps, circular buffers, open-addressing hash tables) are the default choice in practice.

> **In one line:** Data lives either side by side (fast to index, slow to insert in the middle) or in linked nodes (fast to splice, slow to index).

> **Looking ahead:** The gap between CPU speed and main memory speed has grown for decades, and modern CPUs depend on caches and prefetching to hide it. Contiguous data lets the CPU load the next items before you ask for them, while linked nodes scattered across memory defeat this. Expect performance work to keep favouring arrays and array-based designs, as the hash table and B-tree layouts later in this chapter show. Expect linked structures to be used mainly where cheap splicing truly matters. What to learn now: think about where data sits in memory, not only about Big-O, because two O(n) loops can differ many times in speed.

## 6.3 Measuring cost: a first look at Big-O

To compare structures, we describe how the work grows as the amount of data, called **n**, grows. This is written in **Big-O notation**. Chapter 7 (Algorithms and Complexity) covers it properly; here is enough to read the tables in this chapter.

| Notation | Name | Meaning | n = 1,000,000 needs about |
|---|---|---|---|
| O(1) | constant | Same work whatever n is | 1 step |
| O(log n) | logarithmic | Halve the problem each step | 20 steps |
| O(n) | linear | Look at every item once | 1,000,000 steps |
| O(n log n) | linearithmic | Good sorting | 20,000,000 steps |
| O(n²) | quadratic | Compare every item with every other | 1,000,000,000,000 steps |

```text
How the work grows as n grows

O(n²)       │                                    ╱
            │                               ╱
            │                         ╱
O(n)        │                 ...........
            │        .........
O(log n)    │ ____________________________________
O(1)        │ ────────────────────────────────────
            └──────────────────────────────────────► n
```

**Amortised** cost means the average cost per operation over a long sequence, even if a few individual operations are expensive. You will see it with dynamic arrays and hash tables: most inserts are O(1), an occasional insert is O(n), and the average is still O(1).

> **Tip:** O(log n) is almost as good as O(1) in practice. log₂ of one billion is about 30, so a balanced tree with a billion items needs about 30 steps to find any one of them. This is why database indexes (B-trees, section 6.12) can search huge tables in microseconds.

> **In one line:** Big-O describes how cost grows with data size: O(1) and O(log n) scale to millions, O(n²) does not.

## 6.4 Arrays and dynamic arrays

### Static arrays

A **static array** is a fixed number of same-sized slots in one contiguous block. Its size is chosen when it is created and never changes. Static arrays exist in C, in Dart (`List.filled(10, 0, growable: false)`) and as **typed arrays** in JavaScript (`Int32Array`, `Float64Array`, `Uint8Array`), which are used for binary data, images, audio and WebGL.

```typescript
const readings = new Float64Array(5);   // exactly 5 slots of 8 bytes each, all 0
readings[0] = 31.52;
console.log(readings.length);           // 5, forever
console.log(readings.byteLength);       // 40
```

### Dynamic arrays

A **dynamic array** looks like an array that can grow without limit. Inside, it is a static array with **spare capacity**. When the spare slots run out, it allocates a bigger block (usually 1.5 to 2 times bigger), copies everything across, and frees the old block.

```text
capacity 4, length 4: full
┌───┬───┬───┬───┐
│ A │ B │ C │ D │
└───┴───┴───┴───┘
push("E"): no room, so allocate capacity 8 and copy A to D
┌───┬───┬───┬───┬───┬───┬───┬───┐
│ A │ B │ C │ D │ E │   │   │   │      length 5, capacity 8
└───┴───┴───┴───┴───┴───┴───┴───┘
the next 3 pushes are instant: there is room
```

Here is a dynamic array built on top of a fixed-size block, to show exactly what JavaScript, Dart and Python do for you:

```typescript
// dynamic-array.ts — run with: npx tsx dynamic-array.ts
class DynamicArray<T> {
  #data: (T | undefined)[];
  #length = 0;

  constructor(capacity = 4) {
    this.#data = new Array(capacity);          // pretend this block cannot grow
  }
  get length() { return this.#length; }
  get capacity() { return this.#data.length; }

  get(i: number): T {                          // O(1): direct index
    if (i < 0 || i >= this.#length) throw new RangeError(`Index ${i} out of bounds`);
    return this.#data[i] as T;
  }

  push(value: T): void {                       // amortised O(1)
    if (this.#length === this.#data.length) this.#grow();
    this.#data[this.#length++] = value;
  }

  pop(): T | undefined {                       // O(1)
    if (this.#length === 0) return undefined;
    const v = this.#data[--this.#length];
    this.#data[this.#length] = undefined;      // release the reference for the GC
    return v;
  }

  insertAt(i: number, value: T): void {        // O(n): shift later items right
    if (i < 0 || i > this.#length) throw new RangeError(`Index ${i} out of bounds`);
    if (this.#length === this.#data.length) this.#grow();
    for (let j = this.#length; j > i; j--) this.#data[j] = this.#data[j - 1];
    this.#data[i] = value;
    this.#length++;
  }

  #grow(): void {                              // O(n), but rare
    const bigger = new Array<T | undefined>(this.#data.length * 2);
    for (let i = 0; i < this.#length; i++) bigger[i] = this.#data[i];
    this.#data = bigger;
  }
}

const a = new DynamicArray<number>();
for (let i = 0; i < 10; i++) a.push(i);       // grows 4 → 8 → 16
a.insertAt(0, -1);
console.log(a.length, a.capacity, a.get(0), a.pop());   // 11 16 -1 9
```

### Why `push` is amortised O(1)

Doubling seems expensive, because each grow copies every item. But copies get rarer as the array gets bigger. To push 16 items starting from capacity 1, the array copies 1 + 2 + 4 + 8 = 15 items in total. In general, n pushes cause fewer than n copies, so the **average** cost per push is constant.

> **Common mistake:** Growing by a fixed amount (for example, 10 extra slots each time) instead of by a multiple. Then n pushes cost about n²/20 copies, which is O(n²). Every real dynamic array grows by a multiple for this reason.

### Dynamic arrays in your languages

| Language | Type | Inside | Notes |
|---|---|---|---|
| JavaScript / TypeScript | `Array` | V8 stores dense arrays as contiguous "elements" and grows them by about 1.5× | Very sparse arrays (`a[1_000_000] = 1`) fall back to a slower dictionary mode |
| Dart | `List` (growable by default) | A contiguous array with spare capacity | `List.filled(n, x)` is fixed-length; `Uint8List` and friends are typed arrays |
| Python | `list` | A contiguous array of **pointers** to objects | Over-allocates by about 1/8 extra, plus a small constant |

```python
import sys
items = []
for i in range(17):
    items.append(i)
    print(len(items), sys.getsizeof(items))   # size jumps only at 1, 5, 9, 17: spare capacity
```

### Array operation costs

| Operation | Cost | JS / Dart / Python |
|---|---|---|
| Read or write by index | O(1) | `a[i]` |
| Push / pop at the end | amortised O(1) | `push`/`pop`, `add`/`removeLast`, `append`/`pop` |
| Insert / remove at the front | **O(n)** | `unshift`/`shift`, `insert(0, x)`/`removeAt(0)`, `insert(0, x)`/`pop(0)` |
| Insert / remove in the middle | O(n) | `splice`, `insert`, `insert` |
| Search by value | O(n) | `includes`/`indexOf`, `contains`, `in` |
| Sort | O(n log n) | `sort`, `sort`, `sort` |

> **Warning:** `array.shift()` and `list.pop(0)` look harmless but move every remaining item one slot left. Using an array as a queue by calling `shift()` in a loop is O(n²). On a test laptop, draining a 100,000-item array with `shift()` took over 6 seconds, while walking the same array with an index took about 40 milliseconds. Use a real queue (section 6.8) instead.

> **Try it:** Run `node -e "const b=Array.from({length:100000},(_, i)=>i); console.time('shift'); while(b.length) b.shift(); console.timeEnd('shift')"`, then try 200,000 items. If the time roughly quadruples when n doubles, you are looking at O(n²).

> **Real-world example:** In **NOX**, a dashboard might keep every location update for a device in an array and remove old points with `shift()`. With a device sending a point every few seconds, that array grows to thousands of items and every update shifts all of them. A circular buffer (section 6.8) keeps only the last N points with O(1) work per update.

> **In one line:** A dynamic array is a contiguous block with spare room that doubles when full, giving O(1) indexing and amortised O(1) appends but O(n) inserts at the front.

## 6.5 Strings

A **string** is a sequence of characters, stored as an array of code units (UTF-16 in JavaScript and Dart; Python stores each string in the most compact fixed width that fits its characters). Chapter 1 explained encodings; here the important fact is that in all three of your languages **strings are immutable**. Every "change" creates a new string.

```typescript
const s = "donor";
// s[0] = "D";               // has no effect: strings cannot be changed in place
const t = s[0].toUpperCase() + s.slice(1);   // a brand-new string "Donor"
```

This makes repeated concatenation in a loop potentially O(n²), because each step may copy everything built so far. JavaScript engines optimise `+=` well in many cases with internal "rope" structures, but the reliable pattern in every language is to collect parts in an array or buffer and join once.

```typescript
// Build a CSV export of donors
const rows: string[] = [];
for (const d of donors) rows.push(`${d.id},${d.name},${d.bloodType}`);
const csv = rows.join("\n");                 // one final copy

type Donor = { id: number; name: string; bloodType: string };
declare const donors: Donor[];
```

```dart
final buffer = StringBuffer();               // Dart's growable string builder
for (final d in donors) {
  buffer.writeln('${d.id},${d.name},${d.bloodType}');
}
final csv = buffer.toString();
```

```python
csv = "\n".join(f"{d.id},{d.name},{d.blood_type}" for d in donors)   # the Python idiom
```

| Operation | Cost |
|---|---|
| Length | O(1) |
| Read character *i* | O(1) (code unit, not always a visible character) |
| Concatenate two strings | O(length of result) |
| Substring / slice | O(length of slice) |
| Search for a substring (`includes`, `in`) | O(n × m) worst case, usually much faster |
| Compare two strings | O(length) |

> **Difference:** **string vs array of characters.** A string is **immutable** and optimised for text (search, compare, Unicode). An array of characters (or a `StringBuffer`) is **mutable** and suited to building or editing text step by step. Build with a buffer, then convert to a string once.

> **In one line:** Strings are immutable arrays of code units, so build large strings with a list or buffer and join once.

> **From the past:** In February 2021 a programmer who posts as **t0st** set out to learn why **GTA Online** took several minutes to load. By profiling the game, he found that it read a JSON file of about 10 MB, describing items in its online shop, with the C function `sscanf`. Each call to `sscanf` first measured the length of the whole remaining text, so reading the file became O(n²). A second loop checked every new item for duplicates by scanning the list of all earlier items. His patch cut his loading time by about 70 per cent, and Rockstar Games shipped an official fix in March 2021 and paid him a $10,000 bounty. The lesson for you: string operations have a cost that grows with length, so repeating one inside a loop can turn a fast program into a slow one.

> **Looking ahead:** UTF-8 is becoming the default everywhere, not just on the web. Java made UTF-8 its default character set in 2022 through JEP 400, and Python has accepted PEP 686 to turn on UTF-8 mode by default in a future release. Expect fewer bugs caused by a program reading a file in one encoding and writing it in another. Code-unit counting in JavaScript and Dart is likely to stay, because changing it would break existing code. What to learn now: the difference between bytes, code units and grapheme clusters, and tools such as `Intl.Segmenter` and Dart's `characters` package that count what users actually see.

## 6.6 Linked lists

A **linked list** is a chain of **nodes**. Each node holds a value and a reference to the next node. The list itself only remembers the first node (the **head**) and often the last (the **tail**).

> **Analogy:** A treasure hunt. Each clue tells you where the next clue is hidden. To reach clue 7 you must visit clues 1 to 6 first. But adding a new clue between 3 and 4 only means rewriting clue 3.

### Singly linked list

```text
 head                                      tail
  │                                          │
  ▼                                          ▼
┌───┬───┐     ┌───┬───┐     ┌───┬───┐     ┌───┬──────┐
│ A │ ●─┼────►│ B │ ●─┼────►│ C │ ●─┼────►│ D │ null │
└───┴───┘     └───┴───┘     └───┴───┘     └───┴──────┘
value next
```

```typescript
// linked-list.ts — run with: npx tsx linked-list.ts
class ListNode<T> {
  constructor(public value: T, public next: ListNode<T> | null = null) {}
}

class LinkedList<T> {
  head: ListNode<T> | null = null;
  tail: ListNode<T> | null = null;
  size = 0;

  prepend(value: T): void {                     // O(1)
    this.head = new ListNode(value, this.head);
    if (!this.tail) this.tail = this.head;
    this.size++;
  }

  append(value: T): void {                      // O(1) because we keep a tail
    const node = new ListNode(value);
    if (!this.tail) this.head = this.tail = node;
    else { this.tail.next = node; this.tail = node; }
    this.size++;
  }

  removeFirst(): T | undefined {                // O(1)
    if (!this.head) return undefined;
    const v = this.head.value;
    this.head = this.head.next;
    if (!this.head) this.tail = null;
    this.size--;
    return v;
  }

  remove(value: T): boolean {                   // O(n): must find it first
    let prev: ListNode<T> | null = null;
    let cur = this.head;
    while (cur) {
      if (cur.value === value) {
        if (prev) prev.next = cur.next; else this.head = cur.next;   // skip over cur
        if (cur === this.tail) this.tail = prev;
        this.size--;
        return true;
      }
      prev = cur;
      cur = cur.next;
    }
    return false;
  }

  reverse(): void {                             // O(n), a classic interview question
    let prev: ListNode<T> | null = null;
    let cur = this.head;
    this.tail = cur;
    while (cur) {
      const next = cur.next;                    // remember the rest of the list
      cur.next = prev;                          // point this node backwards
      prev = cur;
      cur = next;
    }
    this.head = prev;
  }

  *[Symbol.iterator]() {                        // lets you write [...list] and for...of
    for (let n = this.head; n; n = n.next) yield n.value;
  }
}

const list = new LinkedList<string>();
list.append("B"); list.append("C"); list.prepend("A");
list.remove("B"); list.append("D");
list.reverse();
console.log([...list], list.size, list.tail?.value);   // [ 'D', 'C', 'A' ] 3 A
```

### Doubly linked list

In a **doubly linked list**, each node also points to the **previous** node. That costs one more pointer per node, but if you already hold a reference to a node you can remove it in O(1), and you can walk the list in both directions.

```text
         head                             tail
          │                                 │
          ▼                                 ▼
       ┌───────┐        ┌───────┐        ┌───────┐
null ◄─┤ prev  │◄───────┤ prev  │◄───────┤ prev  │
       │   A   │        │   B   │        │   C   │
       │ next  ├───────►│ next  ├───────►│ next  ├─► null
       └───────┘        └───────┘        └───────┘
```

Doubly linked lists power **LRU caches** (section 6.9), browser back/forward history, and the "recently used" lists inside operating systems and databases.

| Operation | Singly linked | Doubly linked | Dynamic array |
|---|---|---|---|
| Access by index | O(n) | O(n) | **O(1)** |
| Insert/remove at front | **O(1)** | **O(1)** | O(n) |
| Insert/remove at end | O(1) with tail / O(n) to remove | **O(1)** | **amortised O(1)** |
| Remove a node you hold | O(n) (need previous) | **O(1)** | O(n) |
| Search | O(n) | O(n) | O(n) |
| Memory per item | value + 1 pointer | value + 2 pointers | value only |

> **Difference:** **array vs linked list.** An array is best when you **read by position** and add at the end, which is most of the time. A linked list is best when you **insert and remove at known positions** often and never need item *i* directly. In JavaScript, Dart and Python application code you rarely write a linked list yourself, but you will find them inside queues, caches and interview questions.

> **Common mistake:** Choosing a linked list "because inserting is O(1)". Inserting is O(1) only once you have **found** the position, and finding it is O(n) with poor cache behaviour. For most workloads a dynamic array is faster even for inserts in the middle of a few thousand items.

> **In one line:** A linked list is a chain of nodes that is cheap to splice at a known spot but slow to index.

## 6.7 Stacks

A **stack** is a collection where you add and remove only at one end, the **top**. The last item in is the first item out: **LIFO** (last in, first out).

```text
 push(C)        pop() → C
   │               ▲
   ▼               │
 ┌───┐           ┌───┐
 │ C │ ◄── top   │   │
 ├───┤           ├───┤
 │ B │           │ B │ ◄── top
 ├───┤           ├───┤
 │ A │           │ A │
 └───┘           └───┘
```

| Operation | Meaning | Cost |
|---|---|---|
| `push(x)` | Put x on top | O(1) amortised |
| `pop()` | Remove and return the top | O(1) |
| `peek()` | Look at the top without removing | O(1) |
| `isEmpty()` | Is it empty? | O(1) |

In all three languages, a dynamic array is already a perfect stack: `push`/`pop` in JavaScript, `add`/`removeLast` in Dart, `append`/`pop` in Python.

### Where stacks appear

- **The call stack.** Every function call pushes a frame; every return pops one (Chapter 1). A stack trace is the stack printed from top to bottom, and "Maximum call stack size exceeded" means it overflowed.
- **Undo and redo** in editors and form builders.
- **Back navigation.** Flutter's `Navigator.push` and `Navigator.pop` literally push and pop routes on a stack.
- **Parsing.** Checking brackets in JSON, HTML and code; evaluating expressions.
- **Depth-first search** in trees and graphs (section 6.11).

### Example: checking brackets

```typescript
function isBalanced(s: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of s) {
    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);   // opener: remember it
    else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;                // closer must match the top
    }
  }
  return stack.length === 0;                                      // nothing left unclosed
}

console.log(isBalanced("{ a: [1, (2)] }"), isBalanced("(]"), isBalanced("(("));
// true false false
```

### Example: undo and redo with two stacks

```typescript
class History<T> {
  #undo: T[] = [];
  #redo: T[] = [];
  constructor(private current: T) {}
  get value() { return this.current; }

  set(next: T) {
    this.#undo.push(this.current);
    this.current = next;
    this.#redo = [];                     // a new edit clears the redo stack
  }
  undo() {
    const prev = this.#undo.pop();
    if (prev === undefined) return;
    this.#redo.push(this.current);
    this.current = prev;
  }
  redo() {
    const next = this.#redo.pop();
    if (next === undefined) return;
    this.#undo.push(this.current);
    this.current = next;
  }
}

const h = new History("");
h.set("H"); h.set("He"); h.set("Hel");
h.undo(); h.undo(); h.redo();
console.log(h.value);   // "He"
```

> **Real-world example:** In your **portfolio site**, a "theme playground" that lets visitors try colours could keep each chosen accent on an undo stack. Pressing Ctrl+Z pops the last accent; Ctrl+Shift+Z pops from the redo stack. Two arrays and six lines of logic give a feature users expect from every editor.

> **In one line:** A stack adds and removes at the top only (last in, first out), and it is behind function calls, undo, back navigation and bracket matching.

> **From the past:** In November 1988 a Cornell graduate student, **Robert Tappan Morris**, released a program that spread across the early internet and slowed or crashed thousands of computers. One way the **Morris worm** got in was through `fingerd`, a small server that read each request into a fixed-size buffer on the call stack using the C function `gets`, which never checks length. A long, carefully built request overflowed the buffer and overwrote the return address saved in the stack frame, so the function "returned" into the worm's own code. It was one of the first widely known stack buffer overflow attacks, and Morris became the first person convicted under the US Computer Fraud and Abuse Act. The lesson for you: the call stack holds both your data and the addresses the program will jump back to, which is why modern languages check array bounds and why you should always limit the size of input.

## 6.8 Queues, deques and circular buffers

### Queues

A **queue** adds at the **back** and removes from the **front**. The first item in is the first item out: **FIFO** (first in, first out).

```text
 dequeue() ◄── front                      back ◄── enqueue(x)
             ┌──────┬──────┬──────┬──────┐
             │ job1 │ job2 │ job3 │ job4 │
             └──────┴──────┴──────┴──────┘
```

| Operation | Meaning | Cost (good implementation) |
|---|---|---|
| `enqueue(x)` | Add at the back | O(1) |
| `dequeue()` | Remove from the front | O(1) |
| `peek()` | Look at the front | O(1) |

JavaScript has no built-in queue, and section 6.4 showed that `shift()` is O(n). A simple fix keeps a moving **head index** so nothing ever shifts:

```typescript
class Queue<T> {
  #items: Record<number, T> = {};
  #head = 0;                              // index of the front item
  #tail = 0;                              // index where the next item goes

  enqueue(v: T) { this.#items[this.#tail++] = v; }
  dequeue(): T | undefined {
    if (this.#head === this.#tail) return undefined;
    const v = this.#items[this.#head];
    delete this.#items[this.#head++];     // forget it; nothing moves
    return v;
  }
  peek(): T | undefined {
    return this.#head === this.#tail ? undefined : this.#items[this.#head];
  }
  get size() { return this.#tail - this.#head; }
}

const q = new Queue<string>();
q.enqueue("job1"); q.enqueue("job2"); q.enqueue("job3");
console.log(q.dequeue(), q.peek(), q.size);   // job1 job2 2
```

Dart and Python have proper queues built in:

```dart
import 'dart:collection';

void main() {
  final q = Queue<String>();      // a ListQueue: a circular buffer inside
  q.addLast('job1');              // enqueue
  q.addLast('job2');
  print(q.removeFirst());         // job1, O(1)
}
```

```python
from collections import deque

q = deque()
q.append("job1")          # enqueue at the right
q.append("job2")
print(q.popleft())        # job1, O(1); never use list.pop(0) for this
```

### Where queues appear

- **The event loop.** The task and microtask queues (Chapter 4, section 4.17) are FIFO queues of callbacks.
- **Job queues.** BullMQ with Redis (Chapter 24) holds jobs such as "send 500 donor notifications" so the API can respond immediately and workers process jobs in order.
- **Breadth-first search** (section 6.11, Chapter 7).
- **Buffers** for network data, keyboard input and print jobs.
- **Rate limiting.** A queue of request timestamps per user; drop ones older than a minute and count the rest.

### Deques

A **deque** (double-ended queue, pronounced "deck") allows adding and removing at **both** ends in O(1). Python's `collections.deque` and Dart's `Queue` are deques. A deque can act as a stack, a queue, or both, and it is the key structure in the "sliding window maximum" algorithm (Chapter 7).

### Circular buffers

A **circular buffer** (ring buffer) is a fixed-size array whose end wraps around to the start. When it is full, a new item overwrites the oldest one. It needs no allocation after creation and every operation is O(1).

```text
capacity 5, after pushing 1..7 (1 and 2 were overwritten)

  index:    0     1     2     3     4
         ┌─────┬─────┬─────┬─────┬─────┐
         │  6  │  7  │  3  │  4  │  5  │
         └─────┴─────┴──▲──┴─────┴─────┘
                        │
                      start (oldest)
 reading in order from start: 3, 4, 5, 6, 7
```

```typescript
class RingBuffer<T> {
  #buf: (T | undefined)[];
  #start = 0;                                     // index of the oldest item
  #count = 0;
  constructor(readonly capacity: number) { this.#buf = new Array(capacity); }

  push(v: T): void {
    const end = (this.#start + this.#count) % this.capacity;   // wrap with %
    this.#buf[end] = v;
    if (this.#count < this.capacity) this.#count++;
    else this.#start = (this.#start + 1) % this.capacity;      // full: drop the oldest
  }

  toArray(): T[] {                                // oldest to newest
    const out: T[] = [];
    for (let i = 0; i < this.#count; i++) {
      out.push(this.#buf[(this.#start + i) % this.capacity] as T);
    }
    return out;
  }
}

const trail = new RingBuffer<number>(3);
[1, 2, 3, 4, 5].forEach((n) => trail.push(n));
console.log(trail.toArray());    // [ 3, 4, 5 ]
```

Python's `deque(maxlen=50)` is a ready-made bounded buffer: appending to a full one drops the item at the other end.

> **Real-world example:** **NOX** shows a short "trail" behind each device on the live map. The server keeps a `RingBuffer<GeoPoint>` of the last 50 points per device in memory. Each Socket.IO location update is one O(1) `push`, memory per device is fixed, and drawing the trail is one `toArray()`. The full history goes to PostgreSQL in batches, not into this buffer.

> **Difference:** **stack vs queue vs deque.** A **stack** removes the **newest** item (LIFO): undo, call stack, DFS. A **queue** removes the **oldest** item (FIFO): jobs, events, BFS. A **deque** can remove from **either end**. Pick by asking: "should the next item processed be the most recent one or the one that has waited longest?".

> **Difference:** **queue vs circular buffer.** A **queue** grows as needed and never loses items. A **circular buffer** has a **fixed** capacity and silently overwrites the oldest item when full. Use a queue when every item must be processed (jobs, payments); use a circular buffer when only the latest N matter (recent GPS points, recent log lines, moving averages).

> **In one line:** Queues serve items in arrival order, deques work at both ends, and circular buffers keep only the latest N items in fixed memory.

## 6.9 Hash tables

A **hash table** (hash map) stores **key–value pairs** and finds the value for a key in O(1) on average, no matter how many pairs it holds. It is probably the most useful data structure in everyday programming. JavaScript objects and `Map`, Dart `Map`, Python `dict`, Redis, database hash indexes and every cache you build rest on it.

> **Analogy:** A wall of 100 numbered lockers in the hospital. To store a patient's file, you turn the patient's name into a locker number with a fixed rule (say, add up the letters and take the remainder after dividing by 100). To find the file later, you apply the same rule and open that one locker. You never search the whole wall.

### How it works

1. A **hash function** turns the key into a large number, the **hash**.
2. The hash is reduced to a **bucket index**, usually `hash % bucketCount`.
3. The pair is stored in that bucket of an underlying array.

```text
key "O-"  ──hash()──►  2913847712  ──% 8──►  bucket 0
key "A+"  ──hash()──►  1123009837  ──% 8──►  bucket 5
key "B+"  ──hash()──►  3418002253  ──% 8──►  bucket 5   ← collision

 bucket  ┌──────────────────────────────┐
   0     │ ("O-", 12)                   │
   1     │                              │
   ...   │                              │
   5     │ ("A+", 30) → ("B+", 8)       │  chaining: a small list
   6     │                              │
   7     │                              │
         └──────────────────────────────┘
```

A good hash function is **deterministic** (the same key always gives the same hash), **fast**, and **spreads keys evenly** across buckets.

### Collisions

Two different keys can land in the same bucket. This is a **collision**, and it is unavoidable, because there are far more possible keys than buckets. There are two main strategies:

- **Separate chaining:** each bucket holds a small list of pairs. Java's `HashMap` and the example below use this.
- **Open addressing:** if a bucket is taken, probe other buckets in a fixed order until a free one is found. Python's `dict` and V8's internal tables use variants of this; it is more cache-friendly because everything stays in one array.

### Load factor and resizing

The **load factor** is `items / buckets`. As it rises, collisions increase and lookups slow down. So the table **resizes**: it allocates about twice as many buckets and re-inserts every pair (a **rehash**). Java resizes at 0.75; CPython's `dict` resizes at about two-thirds full. Like a dynamic array, the occasional O(n) resize averages out to amortised O(1) per insert.

Here is a complete hash map with chaining and resizing:

```typescript
// hash-map.ts — run with: npx tsx hash-map.ts
class HashMap<V> {
  #buckets: [string, V][][];
  #size = 0;

  constructor(initialBuckets = 8) {
    this.#buckets = Array.from({ length: initialBuckets }, () => []);
  }

  // FNV-1a: a simple, well-known string hash
  #hash(key: string): number {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);          // 32-bit multiply
    }
    return (h >>> 0) % this.#buckets.length;   // >>> 0 makes it unsigned
  }

  set(key: string, value: V): void {
    const bucket = this.#buckets[this.#hash(key)];
    const entry = bucket.find(([k]) => k === key);
    if (entry) { entry[1] = value; return; }   // existing key: update
    bucket.push([key, value]);
    this.#size++;
    if (this.#size / this.#buckets.length > 0.75) this.#resize();   // keep chains short
  }

  get(key: string): V | undefined {
    return this.#buckets[this.#hash(key)].find(([k]) => k === key)?.[1];
  }

  delete(key: string): boolean {
    const bucket = this.#buckets[this.#hash(key)];
    const i = bucket.findIndex(([k]) => k === key);
    if (i === -1) return false;
    bucket.splice(i, 1);
    this.#size--;
    return true;
  }

  get size() { return this.#size; }
  get bucketCount() { return this.#buckets.length; }

  #resize(): void {
    const old = this.#buckets;
    this.#buckets = Array.from({ length: old.length * 2 }, () => []);
    this.#size = 0;
    for (const bucket of old) for (const [k, v] of bucket) this.set(k, v);   // rehash all
  }
}

const m = new HashMap<number>();
for (let i = 0; i < 20; i++) m.set(`donor-${i}`, i);
m.set("donor-3", 300);
console.log(m.size, m.bucketCount, m.get("donor-3"), m.get("nobody"));   // 20 32 300 undefined
```

| Operation | Average | Worst case |
|---|---|---|
| Get / set / delete by key | **O(1)** | O(n), if every key collides |
| Iterate all pairs | O(n) | O(n) |
| Find smallest key, or keys in a range | O(n): hash tables have no order | O(n) |

> **Warning:** If attackers can choose keys and know your hash function, they can send thousands of keys that all collide, turning every lookup into O(n) and freezing your server. This **hash flooding** attack hit many web frameworks in 2011. Modern runtimes defend against it with randomised hash seeds (Python since 3.3, and V8 and Dart internally), which is one more reason to use built-in maps instead of your own.

### Hash tables in your languages

| | JavaScript / TypeScript | Dart | Python |
|---|---|---|---|
| Main type | `Map<K, V>` (and plain objects) | `Map<K, V>` (default: `LinkedHashMap`) | `dict` |
| Key types | `Map`: any value; objects: strings and symbols only | Any object with `==` and `hashCode` | Any **hashable** (immutable) value |
| Order | `Map`: insertion order | Insertion order (`HashMap` is unordered) | Insertion order (guaranteed since 3.7) |
| Object keys compared by | Identity | `==` and `hashCode` (Chapter 5) | `__eq__` and `__hash__` |
| Size | `map.size` | `map.length` | `len(d)` |

### `Map` vs plain object in JavaScript

```typescript
const obj: Record<string, string> = {};
obj["2"] = "b"; obj["a"] = "x"; obj["1"] = "a";
console.log(Object.keys(obj));          // [ '1', '2', 'a' ]: integer-like keys are reordered

const map = new Map<string, string>();
map.set("2", "b"); map.set("a", "x"); map.set("1", "a");
console.log([...map.keys()]);           // [ '2', 'a', '1' ]: true insertion order

const byDevice = new Map<{ id: number }, string>();   // objects as keys: only Map allows this
```

> **Difference:** **`Map` vs plain object.** Use a **plain object** (or a `Record` type) for a fixed shape known in advance, such as a DTO or JSON payload. Use a **`Map`** for a dictionary whose keys come from data: caches, counters, lookups by id. `Map` accepts any key type, keeps insertion order, has `.size`, is faster for frequent adds and deletes, and cannot clash with inherited names such as `"constructor"` or `"__proto__"`. Remember that `JSON.stringify(map)` gives `{}`; convert with `Object.fromEntries(map)` first.

> **Common mistake:** Looking things up inside a loop with `array.find()` or `list.contains()`, which is O(n) per lookup and O(n²) overall. Build a `Map` (or `Set`) from the list once, then each lookup is O(1).

```typescript
type Donor = { id: number; name: string };
type Donation = { donorId: number; units: number };
declare const donors: Donor[];
declare const donations: Donation[];

// ❌ O(donations × donors)
const slow = donations.map((d) => ({ ...d, donor: donors.find((x) => x.id === d.donorId) }));

// ✅ O(donations + donors): one pass to index, one pass to join
const byId = new Map(donors.map((d) => [d.id, d] as const));
const fast = donations.map((d) => ({ ...d, donor: byId.get(d.donorId) }));
```

### Counting and grouping

Two of the most common hash table jobs:

```typescript
const types = ["O+", "A+", "O+", "B-", "O+", "A+"];

const counts = new Map<string, number>();
for (const t of types) counts.set(t, (counts.get(t) ?? 0) + 1);
console.log(counts);                     // Map(3) { 'O+' => 3, 'A+' => 2, 'B-' => 1 }

// Grouping (Node 21+ / ES2024)
const people = [
  { name: "Sara", city: "Lahore" },
  { name: "Ali", city: "Karachi" },
  { name: "Hina", city: "Lahore" },
];
const byCity = Map.groupBy(people, (d) => d.city);
console.log(byCity.get("Lahore")?.map((d) => d.name));   // [ 'Sara', 'Hina' ]
```

```python
from collections import Counter, defaultdict

print(Counter(["O+", "A+", "O+", "B-", "O+", "A+"]).most_common(1))   # [('O+', 3)]

by_city = defaultdict(list)
for name, city in [("Sara", "Lahore"), ("Ali", "Karachi"), ("Hina", "Lahore")]:
    by_city[city].append(name)
```

### An LRU cache

A **cache** keeps recent results in memory so you do not recompute or refetch them. An **LRU** (least recently used) cache has a fixed capacity and, when full, throws away the item that was used longest ago. The classic implementation combines a hash map (O(1) lookup) with a doubly linked list (O(1) "move to most recent"). In JavaScript, `Map` already remembers insertion order, so deleting and re-inserting a key moves it to the end:

```typescript
class LRUCache<K, V> {
  #map = new Map<K, V>();
  constructor(private readonly capacity: number) {}

  get(key: K): V | undefined {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key)!;
    this.#map.delete(key);                // move to the "most recent" end
    this.#map.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.capacity) {
      const oldest = this.#map.keys().next().value as K;   // first key = least recent
      this.#map.delete(oldest);
    }
  }
}

const cache = new LRUCache<string, number>(2);
cache.set("a", 1); cache.set("b", 2);
cache.get("a");                           // "a" is now the most recent
cache.set("c", 3);                        // evicts "b"
```

> **Real-world example:** **Pillpoint** geocodes pharmacy addresses with the Google Maps API, which costs money per request. An LRU cache of 10,000 recent addresses in the NestJS service (or Redis for several servers, Chapter 24) means repeated searches for the same areas cost nothing and return in microseconds. Chapter 7 solves "design an LRU cache" as a full interview problem.

> **In one line:** A hash table turns a key into an array index with a hash function, giving O(1) average lookups at the cost of having no ordering.

> **From the past:** In December 2011, at the Chaos Communication Congress in Berlin, **Alexander Klink** and **Julian Wälde** showed an attack called **hash flooding**. Many web frameworks put every form field from a request into a hash table, and the string hash functions of PHP, Java, Python, Ruby and others were predictable. By sending thousands of field names that all landed in the same bucket, an attacker turned each O(1) insert into an O(n) scan, so one small request could keep a server's CPU busy for a long time. Languages responded by mixing a random secret into their string hashes, and Python later switched to a hash function called SipHash. The lesson for you: "average O(1)" assumes keys spread out evenly, and an attacker can choose keys that do not, so limit how many keys you accept from users.

> **Looking ahead:** Hash table design is still changing. Google's **Swiss Table** design, published in its Abseil C++ library in 2017, keeps small fingerprints of the keys in a compact array so the CPU can check many slots at once. Rust's standard `HashMap` is based on the same idea, and Go switched its built-in map to a Swiss Table design in 2025. Expect more runtimes to adopt cache-friendly layouts like this, and expect randomised hashing against flooding to stay the norm. What to learn now: the basics in this section (hashing, collisions, load factor and resizing) apply to every one of these designs, so the next speed-up will make sense to you.

## 6.10 Sets

A **set** is a collection of **unique** values with fast membership tests. Most sets are hash tables that store keys without values.

```typescript
const notified = new Set<number>();
notified.add(42);
notified.add(42);                          // ignored: already present
console.log(notified.has(42), notified.size);   // true 1

// Remove duplicates from a list in O(n)
const cities = [...new Set(["Lahore", "Karachi", "Lahore"])];   // [ 'Lahore', 'Karachi' ]

// Set algebra (built in from Node 22 / ES2025)
const oNeg = new Set([1, 2, 3, 4]);       // donor ids with O-
const nearby = new Set([3, 4, 5]);        // donor ids within 10 km
console.log(oNeg.intersection(nearby));   // Set { 3, 4 }
console.log(oNeg.difference(nearby));     // Set { 1, 2 }
```

```dart
final oNeg = {1, 2, 3, 4};                // a Set literal (LinkedHashSet)
final nearby = {3, 4, 5};
print(oNeg.intersection(nearby));         // {3, 4}
print(oNeg.union(nearby));                // {1, 2, 3, 4, 5}
```

```python
o_neg, nearby = {1, 2, 3, 4}, {3, 4, 5}
print(o_neg & nearby, o_neg | nearby, o_neg - nearby)   # {3, 4} {1, 2, 3, 4, 5} {1, 2}
```

| Operation | Hash set | Array |
|---|---|---|
| Add | O(1) average | O(1) push (but allows duplicates) |
| Contains | **O(1)** average | O(n) |
| Remove | O(1) average | O(n) |
| Union / intersection of sizes n and m | O(n + m) | O(n × m) with nested loops |

> **Difference:** **Set vs array (list).** An array keeps **order and duplicates** and is indexed by position. A set keeps **unique values** and answers "is x in here?" in O(1). Convert to a set when you test membership often or need to remove duplicates.

> **Real-world example:** When **BloodBridge** sends alerts for a request in several waves (5 km, then 10 km), a `Set` of donor ids already notified ensures nobody receives the same alert twice. In PostgreSQL, the same guarantee is a `UNIQUE (request_id, donor_id)` constraint on the notifications table (Chapter 27).

> **In one line:** A set stores unique values and tests membership in O(1), usually by being a hash table with keys only.

## 6.11 Trees and binary search trees

A **tree** is a hierarchy of **nodes**. One node at the top is the **root**. Every other node has exactly one **parent** and zero or more **children**. A node with no children is a **leaf**. There are no loops: from the root there is exactly one path to each node.

```text
                 MaterialApp            ← root (depth 0)
                      │
                  Scaffold              ← depth 1
               ┌──────┴──────┐
             AppBar       ListView      ← depth 2 (siblings)
                          ┌───┴───┐
                     DonorCard DonorCard ← leaves (depth 3)

 height of the tree = 4 levels
```

| Term | Meaning |
|---|---|
| Root | The top node; it has no parent |
| Parent / child | A node directly above / below another |
| Siblings | Nodes with the same parent |
| Leaf | A node with no children |
| Subtree | A node together with all its descendants |
| Depth | Number of edges from the root to a node |
| Height | Number of levels from the root to the deepest leaf |

### Trees you already use

- **The DOM.** The browser parses HTML into a tree of elements (Chapter 11). React compares trees of elements to decide what to update (Chapter 16).
- **The Flutter widget, element and render trees** (Chapter 19). "Constraints go down, sizes go up" is a tree traversal.
- **The file system** (Chapter 3), JSON documents, nested comments and menu categories.
- **Abstract syntax trees.** TypeScript, Dart and Python compilers parse your code into a tree before checking or running it. ESLint and Prettier work on that tree.
- **Database indexes**: B-trees (section 6.12).

### Traversals: depth-first and breadth-first

To **traverse** a tree is to visit every node once. There are two basic orders.

**Depth-first search (DFS)** goes as deep as possible down one branch before backing up. It is naturally written with recursion, which uses the call stack, or with an explicit stack.

**Breadth-first search (BFS)** visits all nodes at depth 0, then all at depth 1, and so on, level by level. It uses a queue.

```typescript
type UiNode = { name: string; children: UiNode[] };

const ui: UiNode = {
  name: "MaterialApp",
  children: [{
    name: "Scaffold",
    children: [
      { name: "AppBar", children: [] },
      { name: "ListView", children: [{ name: "DonorCard", children: [] }] },
    ],
  }],
};

function dfs(n: UiNode, depth = 0, out: string[] = []): string[] {
  out.push("  ".repeat(depth) + n.name);        // visit, indented by depth
  for (const c of n.children) dfs(c, depth + 1, out);
  return out;
}

function bfs(root: UiNode): string[] {
  const out: string[] = [];
  const queue: UiNode[] = [root];
  for (let i = 0; i < queue.length; i++) {      // index instead of shift(): O(1)
    out.push(queue[i].name);
    queue.push(...queue[i].children);
  }
  return out;
}

console.log(dfs(ui).join("\n"));   // indented outline, like Flutter's widget inspector
console.log(bfs(ui));
// [ 'MaterialApp', 'Scaffold', 'AppBar', 'ListView', 'DonorCard' ]
```

> **Difference:** **DFS vs BFS.** DFS uses a **stack** (or recursion) and explores one branch fully before the next; it needs little memory on wide trees and suits "visit everything" or "find any path". BFS uses a **queue** and explores level by level; it finds the **shortest path** in steps and suits "nearest first" questions. Both are O(n) for a tree of n nodes.

### Binary trees

A **binary tree** is a tree in which every node has at most **two** children, called **left** and **right**. Binary trees are the basis of binary search trees and heaps.

For binary trees there are three depth-first orders, named by when the node itself is visited:

| Order | Sequence | Typical use |
|---|---|---|
| Pre-order | node, left, right | Copying a tree, printing structure |
| In-order | left, node, right | Visiting a BST in sorted order |
| Post-order | left, right, node | Deleting a tree, evaluating expressions |

### Binary search trees

A **binary search tree** (BST) is a binary tree with an ordering rule: for every node, **all keys in the left subtree are smaller** and **all keys in the right subtree are larger**. Searching starts at the root and goes left or right at each step, discarding half of the remaining tree each time, like looking up a word in a dictionary.

```text
              50
           ┌───┴───┐
          30       70           search 60:
        ┌─┴─┐    ┌─┴─┐          60 > 50 → go right
       20   40  60   80         60 < 70 → go left
                                found in 3 steps
```

```typescript
// bst.ts — run with: npx tsx bst.ts
class TreeNode {
  left: TreeNode | null = null;
  right: TreeNode | null = null;
  constructor(public key: number) {}
}

class BST {
  root: TreeNode | null = null;

  insert(key: number): void {                  // O(height)
    const node = new TreeNode(key);
    if (!this.root) { this.root = node; return; }
    let cur = this.root;
    while (true) {
      if (key === cur.key) return;             // ignore duplicates
      if (key < cur.key) {
        if (!cur.left) { cur.left = node; return; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = node; return; }
        cur = cur.right;
      }
    }
  }

  has(key: number): boolean {                  // O(height)
    let cur = this.root;
    while (cur) {
      if (key === cur.key) return true;
      cur = key < cur.key ? cur.left : cur.right;
    }
    return false;
  }

  inOrder(node = this.root, out: number[] = []): number[] {   // sorted output
    if (node) {
      this.inOrder(node.left, out);
      out.push(node.key);
      this.inOrder(node.right, out);
    }
    return out;
  }

  range(lo: number, hi: number, node = this.root, out: number[] = []): number[] {
    if (!node) return out;
    if (lo < node.key) this.range(lo, hi, node.left, out);    // skip whole subtrees
    if (lo <= node.key && node.key <= hi) out.push(node.key);
    if (node.key < hi) this.range(lo, hi, node.right, out);
    return out;
  }

  height(node = this.root): number {
    return node ? 1 + Math.max(this.height(node.left), this.height(node.right)) : 0;
  }
}

const t = new BST();
[50, 30, 70, 20, 40, 60, 80].forEach((k) => t.insert(k));
console.log(t.inOrder());          // [ 20, 30, 40, 50, 60, 70, 80 ]
console.log(t.has(60), t.has(65)); // true false
console.log(t.range(35, 65));      // [ 40, 50, 60 ]
console.log(t.height());           // 3
```

The big advantage of a BST over a hash table is **order**: sorted iteration, the minimum and maximum, "the next key after x" and **range queries** ("donors aged 18 to 25", "requests between 9:00 and 17:00") are all fast. A hash table cannot do any of these without scanning everything.

### The problem with plain BSTs

A BST is only fast if it is **balanced**, meaning its height stays close to log₂ n. Insert keys that are already sorted and every new node goes to the right of the last one. The tree becomes a linked list.

```typescript
const skewed = new BST();
[1, 2, 3, 4, 5, 6, 7].forEach((k) => skewed.insert(k));
console.log(skewed.height());      // 7, not 3: every search is now O(n)
```

```text
balanced (height 3)          skewed (height 7)
        4                    1
      ┌─┴─┐                   └─2
      2   6                      └─3
     ┌┴┐ ┌┴┐                        └─4
     1 3 5 7                           └─5 ...
```

Sorted input is very common in real data (ids, timestamps), so plain BSTs are rarely used in production.

> **In one line:** A tree is a hierarchy with one root; a binary search tree keeps smaller keys left and larger keys right, giving O(log n) search and fast range queries only while it stays balanced.

## 6.12 Balanced trees and B-trees

### Self-balancing binary trees

A **self-balancing** BST rearranges itself after inserts and deletes so that its height always stays O(log n). It does this with **rotations**: small local rearrangements of a parent and child that keep the BST ordering rule intact.

```text
right-heavy               after a left rotation at 1
  1                              2
   └─2           ───►          ┌─┴─┐
      └─3                      1   3
```

| Tree | Invented | Balancing rule | Used in |
|---|---|---|---|
| **AVL tree** | 1962, Georgy Adelson-Velsky and Evgenii Landis | Heights of the two subtrees of any node differ by at most 1 | Read-heavy in-memory indexes |
| **Red-black tree** | 1978, Leonidas Guibas and Robert Sedgewick (from Rudolf Bayer's earlier work) | Nodes are coloured red or black with rules that keep the longest path at most twice the shortest | Java `TreeMap`, C++ `std::map`, the Linux kernel scheduler |

AVL trees are more strictly balanced, so lookups are slightly faster; red-black trees do less rebalancing work on inserts and deletes. You will almost never implement either in application code, but you should know they exist and what they guarantee: **O(log n) search, insert and delete, plus sorted order**. Dart ships an ordered map in `dart:collection` called `SplayTreeMap` (a splay tree, another self-adjusting BST). JavaScript and Python have no built-in sorted map; in Python, the `sortedcontainers` package is the usual choice.

### B-trees: why databases use them

A binary tree with a million keys has a height of about 20. In memory, 20 steps is nothing. On disk, each step might be a separate read of a separate block, and Chapter 1 showed that a disk read is thousands of times slower than a memory read. Twenty random disk reads per lookup is too slow.

> **The problem it solved:** In 1970, **Rudolf Bayer** and **Edward McCreight**, working at Boeing's research labs, needed indexes for data far larger than memory. Their **B-tree** makes each node **wide** instead of binary: one node fills a whole disk page and holds hundreds of sorted keys with hundreds of child pointers. The tree becomes very short, so a lookup touches only a handful of pages. Almost every relational database since then, including PostgreSQL, MySQL and SQLite, uses B-trees (usually the **B+ tree** variant) for its default indexes.

```text
B+ tree (tiny example: real nodes hold hundreds of keys per 8 KB page)

                      ┌────────────────┐
 root (1 page)        │   40   │  80   │
                      └──┬─────┬────┬──┘
           ┌─────────────┘     │    └─────────────┐
           ▼                   ▼                  ▼
     ┌───────────┐       ┌───────────┐      ┌───────────┐
     │ 10 20 30  │       │ 50 60 70  │      │ 85 90 95  │  leaves: keys
     └─────┬─────┘       └─────┬─────┘      └───────────┘  + row locations
           └──────►────────────┘──────►─────────┘
            leaves are linked in order: range scans walk sideways
```

| Feature | Why it matters for a database |
|---|---|
| Very wide nodes (high **fan-out**) | With about 300 keys per node, 3 levels index about 27 million rows, 4 levels about 8 billion |
| Always perfectly balanced | Every lookup costs the same few page reads |
| Keys kept sorted | Supports `=`, `<`, `>`, `BETWEEN`, `ORDER BY` and prefix `LIKE 'abc%'` |
| Linked leaves (B+ tree) | A range query finds the start, then reads neighbouring leaves in order |

When you write this in PostgreSQL:

```sql
CREATE INDEX donations_donor_date_idx ON donations (donor_id, donated_at);

-- Uses the B-tree: find donor 42's leaf entries, already sorted by date
SELECT donated_at FROM donations
WHERE donor_id = 42 AND donated_at >= now() - interval '90 days'
ORDER BY donated_at DESC;
```

PostgreSQL builds a B-tree of `(donor_id, donated_at)` pairs. The 90-day cooldown check becomes a few page reads instead of scanning millions of donation rows. Chapter 29 (PostgreSQL in Production) shows how to confirm this with `EXPLAIN ANALYZE` and why the column order in a composite index matters.

> **Difference:** **binary search tree vs B-tree.** A BST node has **2** children and is designed for memory, where following a pointer is cheap. A B-tree node has **hundreds** of children and fills a whole disk page, because reading a page is expensive and reading one wide page costs about the same as reading one narrow node. Same idea (sorted keys, divide the search space), tuned for different hardware.

> **Difference:** **hash index vs B-tree index.** A hash index answers only **equality** (`WHERE phone = '...'`) and is unordered. A B-tree answers equality **and** ranges, sorting and prefixes. This is why B-tree is PostgreSQL's default and hash indexes are rarely used.

> **In one line:** Balanced trees keep search at O(log n) whatever the input order, and B-trees make the tree very wide and shallow so databases can find any row in a few disk reads.

> **From the past:** In 2007 **Ingo Molnár** wrote a new process scheduler for Linux called the **Completely Fair Scheduler** (CFS), and it was merged into the kernel the same year. CFS had to pick, many times per second, the runnable task that had received the least CPU time so far. It kept all runnable tasks in a **red-black tree**, a self-balancing binary search tree, sorted by that time. The next task to run was always the leftmost node, and adding or removing a task cost O(log n) however many tasks there were. The Linux kernel uses red-black trees in other places as well. The lesson for you: when you need fast inserts and fast access to the smallest item in sorted order, a balanced tree is a proven choice in real systems, not just a textbook exercise.

## 6.13 Tries for autocomplete

A **trie** (prefix tree, usually pronounced "try") stores strings character by character. Each edge is one character; each path from the root spells a prefix; nodes are marked where a complete word ends. All words that share a prefix share the same path.

> **The problem it solved:** Looking up "every word that starts with *pan*" in a list means checking every word. In 1959 René de la Briandais described storing words as a tree of letters, and in 1960 Edward Fredkin named it a **trie**, from "re*trie*val". Finding all words with a prefix becomes: walk down the prefix (as many steps as it has letters), then list everything below that node.

```text
(root)
 ├── p
 │   └── a
 │       ├── n
 │       │   ├── a ─ d ─ o ─ l ●  ─ " " ─ e ─ x ─ t ─ r ─ a ●
 │       │   └── t ─ o ─ p ─ r ─ a ─ z ─ o ─ l ─ e ●
 │       └── r ─ a ─ c ─ e ─ t ─ a ─ m ─ o ─ l ●
 └── a
     ├── m ─ o ─ x ─ i ─ l ●
     └── u ─ g ─ m ─ e ─ n ─ t ─ i ─ n ●

 ● = a complete word ends here
 prefix "pan": 3 steps down, then collect everything below:
 panadol, panadol extra, pantoprazole
```

```typescript
// trie.ts — run with: npx tsx trie.ts
class TrieNode {
  children = new Map<string, TrieNode>();
  isWord = false;
}

class Trie {
  #root = new TrieNode();

  insert(word: string): void {                    // O(length of word)
    let node = this.#root;
    for (const ch of word.toLowerCase()) {
      let next = node.children.get(ch);
      if (!next) { next = new TrieNode(); node.children.set(ch, next); }
      node = next;
    }
    node.isWord = true;
  }

  startsWith(prefix: string, limit = 10): string[] {
    let node = this.#root;
    const p = prefix.toLowerCase();
    for (const ch of p) {                          // O(length of prefix)
      const next = node.children.get(ch);
      if (!next) return [];                        // no word has this prefix
      node = next;
    }
    const results: string[] = [];
    const walk = (n: TrieNode, path: string) => {  // DFS below the prefix node
      if (results.length >= limit) return;
      if (n.isWord) results.push(path);
      const sorted = [...n.children].sort(([a], [b]) => a.localeCompare(b));
      for (const [ch, child] of sorted) walk(child, path + ch);
    };
    walk(node, p);
    return results;
  }
}

const medicines = new Trie();
["Panadol", "Panadol Extra", "Paracetamol", "Pantoprazole", "Augmentin", "Amoxil"]
  .forEach((m) => medicines.insert(m));

console.log(medicines.startsWith("pan"));  // [ 'panadol', 'panadol extra', 'pantoprazole' ]
console.log(medicines.startsWith("a"));    // [ 'amoxil', 'augmentin' ]
console.log(medicines.startsWith("x"));    // []
```

| Operation | Trie | Sorted array + binary search | Hash set |
|---|---|---|---|
| Insert a word of length L | O(L) | O(n) (shift items) | O(L) |
| Exact lookup | O(L) | O(L log n) | O(L) |
| All words with a prefix | **O(P + results)** | O(L log n + results) | O(n × L): scan all |
| Memory | High: one node per character | Low | Medium |

> **Real-world example:** **Pillpoint**'s search box suggests medicines as the user types. A trie of a few thousand medicine names fits easily in memory: it can be built once in the Next.js client, or in the NestJS API at startup, and each keystroke costs microseconds. For large catalogues, typo tolerance ("panadl") and Urdu or brand names, you move this into PostgreSQL with the `pg_trgm` extension or a search engine (Chapter 29), which use related index structures on disk.

> **Tip:** In a UI, combine the trie with **debouncing** (wait about 150 to 300 ms after the last keystroke before searching) and a minimum prefix length of 2 or 3 characters. Fewer searches matter more than faster ones when each search is a network request.

> **In one line:** A trie stores strings as paths of characters, so finding every word with a given prefix costs time proportional to the prefix and the results, not to the size of the dictionary.

## 6.14 Heaps and priority queues

A **priority queue** is an ADT where each item has a priority, and `pop` always returns the item with the **highest priority** (or the lowest value), not the oldest. The usual implementation is a **binary heap**.

A **binary min-heap** is a binary tree with two rules:

1. **Shape:** it is **complete**: every level is full except possibly the last, which fills from left to right.
2. **Heap order:** every parent is **smaller than or equal to** its children. So the smallest item is always at the root. (A **max-heap** reverses this.)

Unlike a BST, a heap does **not** keep the whole tree sorted. It only guarantees that the root is the minimum, which is cheaper to maintain.

Because the tree is complete, it can be stored in a plain array with no pointers at all:

```text
          1                 array: [ 1, 3, 2, 7, 4, 5 ]
       ┌──┴──┐              index:   0  1  2  3  4  5
       3     2
     ┌─┴─┐  ┌┘              for the node at index i:
     7   4  5                 parent      = (i - 1) / 2  (rounded down)
                              left child  = 2i + 1
                              right child = 2i + 2
```

**Push:** put the new item at the end of the array, then **sift up**: swap it with its parent while it is smaller. **Pop:** take the root, move the last item to the root, then **sift down**: swap it with its smaller child while it is larger. Both walk one path of the tree, so both are O(log n).

```typescript
// priority-queue.ts — run with: npx tsx priority-queue.ts
class PriorityQueue<T> {
  #heap: T[] = [];
  constructor(private readonly less: (a: T, b: T) => boolean) {}   // the priority rule

  get size() { return this.#heap.length; }
  peek(): T | undefined { return this.#heap[0]; }                  // O(1)

  push(item: T): void {                                            // O(log n)
    const h = this.#heap;
    h.push(item);
    let i = h.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;                 // >> 1 divides by 2, rounding down
      if (!this.less(h[i], h[parent])) break;
      [h[i], h[parent]] = [h[parent], h[i]];       // sift up
      i = parent;
    }
  }

  pop(): T | undefined {                                           // O(log n)
    const h = this.#heap;
    if (h.length === 0) return undefined;
    const top = h[0];
    const last = h.pop()!;
    if (h.length > 0) {
      h[0] = last;
      let i = 0;
      while (true) {                               // sift down
        const l = 2 * i + 1, r = l + 1;
        let best = i;
        if (l < h.length && this.less(h[l], h[best])) best = l;
        if (r < h.length && this.less(h[r], h[best])) best = r;
        if (best === i) break;
        [h[i], h[best]] = [h[best], h[i]];
        i = best;
      }
    }
    return top;
  }
}

// BloodBridge: urgency 1 = critical. Equal urgency → older request first.
type BloodRequest = { id: number; urgency: 1 | 2 | 3; createdAt: number };
const pq = new PriorityQueue<BloodRequest>((a, b) =>
  a.urgency !== b.urgency ? a.urgency < b.urgency : a.createdAt < b.createdAt,
);
pq.push({ id: 1, urgency: 3, createdAt: 1 });
pq.push({ id: 2, urgency: 1, createdAt: 2 });
pq.push({ id: 3, urgency: 2, createdAt: 3 });
pq.push({ id: 4, urgency: 1, createdAt: 4 });

const order: number[] = [];
while (pq.size) order.push(pq.pop()!.id);
console.log(order);   // [ 2, 4, 3, 1 ]: critical first, then by age
```

| Operation | Binary heap | Sorted array | Unsorted array |
|---|---|---|---|
| Peek at min | O(1) | O(1) | O(n) |
| Push | **O(log n)** | O(n) | O(1) |
| Pop min | **O(log n)** | O(1) from the end | O(n) |
| Build from n items | O(n) | O(n log n) | O(1) |

### Top-k with a small heap

To find the k largest of n items (top 10 pharmacies by stock, top 5 most active donors), sorting everything costs O(n log n). Keeping a **min-heap of size k** costs O(n log k): push each item, and if the heap grows past k, pop the smallest. What remains is the k largest.

```typescript
function topK(nums: number[], k: number): number[] {
  const heap = new PriorityQueue<number>((a, b) => a < b);   // min-heap
  for (const n of nums) {
    heap.push(n);
    if (heap.size > k) heap.pop();          // throw away the smallest so far
  }
  const out: number[] = [];
  while (heap.size) out.push(heap.pop()!);
  return out.reverse();                     // largest first
}
console.log(topK([5, 1, 9, 3, 7, 8, 2], 3));   // [ 9, 8, 7 ]
```

### Heaps in your languages and tools

| Where | What |
|---|---|
| JavaScript / TypeScript | No built-in heap; write one (above) or use a package |
| Dart | `HeapPriorityQueue` in `package:collection` |
| Python | `heapq` module: functions that treat a plain `list` as a min-heap |
| BullMQ | Job priorities (Chapter 24) |
| Operating systems | Schedulers and timers ("which timer fires next?") |
| Dijkstra's shortest path | A priority queue of "nearest unvisited place" (Chapter 7) |

```python
import heapq

requests = []
heapq.heappush(requests, (3, 1, "routine"))     # tuples compare item by item:
heapq.heappush(requests, (1, 2, "critical"))    # (urgency, created_at, label)
heapq.heappush(requests, (2, 3, "urgent"))
print(heapq.heappop(requests))                  # (1, 2, 'critical')
print(heapq.nlargest(2, [5, 1, 9, 3, 7]))       # [9, 7]
```

> **Difference:** **heap vs binary search tree.** A **heap** gives you only the minimum (or maximum) quickly; everything else is unordered, but it is a compact array and very fast. A **BST** (balanced) keeps **everything** in order, so it supports ranges, "next larger" and sorted iteration, at the cost of pointers and rebalancing. Use a heap for "what is next?"; use a balanced tree for "what is between x and y?".

> **Difference:** **queue vs priority queue.** A **queue** serves items by **arrival time** (FIFO). A **priority queue** serves them by **priority**, so a critical blood request that arrived last is still served first.

> **In one line:** A binary heap is a complete tree stored in an array that always keeps the smallest item at the root, giving O(log n) push and pop for priority queues.

## 6.15 Graphs

A **graph** is a set of **vertices** (nodes) connected by **edges**. Trees are a special kind of graph with no cycles and one root. General graphs can have cycles, many paths between two vertices, and parts that are not connected at all.

> **The problem it solved:** In 1736 the mathematician **Leonhard Euler** was asked whether someone could walk through the city of Königsberg crossing each of its seven bridges exactly once. He showed it was impossible by reducing the city to dots (land) and lines (bridges), and in doing so founded **graph theory**. Today the same dots and lines model road maps, social networks, the internet's routers, package dependencies and recommendation systems.

### Kinds of graphs

```text
undirected               directed                 weighted (km)
 A ─── B                  A ───► B                 A ──4.2── B
 │     │                  ▲      │                 │         │
 │     │                  │      ▼                3.1       2.0
 C ─── D                  C ◄─── D                 │         │
                                                   C ──6.5── D
friendships              "follows", task order    roads between
(both ways)              (one way)                hospitals
```

| Term | Meaning | Example |
|---|---|---|
| Undirected | Edges go both ways | Mutual friendship, a two-way road |
| Directed | Edges have a direction | "Follows" on social media, "depends on" in npm |
| Weighted | Each edge has a number (cost, distance, time) | Road distance in km |
| Cycle | A path that returns to its start | A → B → C → A |
| DAG | Directed acyclic graph: directed, no cycles | Build steps, course prerequisites, Git commits |
| Degree | Number of edges at a vertex | Number of friends |
| Connected | A path exists between every pair of vertices | One road network with no islands |

### Representations: adjacency list vs adjacency matrix

```text
graph:  A ─ B,  A ─ C,  B ─ D

adjacency list                 adjacency matrix
A: [B, C]                          A  B  C  D
B: [A, D]                      A [ 0  1  1  0 ]
C: [A]                         B [ 1  0  0  1 ]
D: [B]                         C [ 1  0  0  0 ]
                               D [ 0  1  0  0 ]
```

| | Adjacency list | Adjacency matrix |
|---|---|---|
| Memory | O(V + E) | O(V²) |
| "Is there an edge A–B?" | O(degree of A) (O(1) with a set or map per vertex) | **O(1)** |
| "List all neighbours of A" | **O(degree of A)** | O(V) |
| Best for | **Sparse** graphs: most real graphs | **Dense** graphs, small V, some maths algorithms |

V is the number of vertices and E the number of edges. A social network with a million users who each have 200 friends has 200 million edges. An adjacency list stores those; an adjacency matrix would need a million × a million = 10¹² cells, almost all zero. This is why **adjacency lists are the default**.

```typescript
// graph.ts — run with: npx tsx graph.ts
class Graph {
  #adj = new Map<string, Map<string, number>>();   // vertex → (neighbour → weight)

  addVertex(v: string) {
    if (!this.#adj.has(v)) this.#adj.set(v, new Map());
  }
  addEdge(a: string, b: string, weight = 1, directed = false) {
    this.addVertex(a);
    this.addVertex(b);
    this.#adj.get(a)!.set(b, weight);
    if (!directed) this.#adj.get(b)!.set(a, weight);
  }
  neighbours(v: string): string[] {
    return [...(this.#adj.get(v)?.keys() ?? [])];
  }

  // BFS: the path with the fewest edges (ignores weights)
  shortestHops(from: string, to: string): string[] | null {
    const prev = new Map<string, string | null>([[from, null]]);   // also marks "visited"
    const queue = [from];
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      if (cur === to) {
        const path: string[] = [];
        for (let at: string | null = to; at !== null; at = prev.get(at)!) path.unshift(at);
        return path;
      }
      for (const n of this.neighbours(cur)) {
        if (!prev.has(n)) { prev.set(n, cur); queue.push(n); }
      }
    }
    return null;                                   // not connected
  }
}

const g = new Graph();
g.addEdge("Sara", "Hina"); g.addEdge("Hina", "Ali");
g.addEdge("Ali", "Zara"); g.addEdge("Sara", "Omar");
console.log(g.neighbours("Hina"));               // [ 'Sara', 'Ali' ]
console.log(g.shortestHops("Sara", "Zara"));     // [ 'Sara', 'Hina', 'Ali', 'Zara' ]
console.log(g.shortestHops("Sara", "Nobody"));   // null
```

> **Common mistake:** Traversing a graph like a tree, without remembering which vertices have been visited. Trees have no cycles, so that works there. In a graph, A → B → A → B... loops forever. Every graph traversal needs a **visited set** (here, the `prev` map does that job).

### Graphs in real apps

| Graph | Vertices | Edges | Typical question |
|---|---|---|---|
| Road network (Google Maps, ride apps) | Junctions | Roads, weighted by time | Fastest route (Dijkstra, A*, Chapter 7) |
| Social network | Users | Follows / friendships | Mutual friends, "people you may know" |
| npm / pub / pip dependencies | Packages | "depends on" (a DAG) | Install order (topological sort), duplicate versions |
| Build systems and CI pipelines | Tasks | "must run before" (a DAG) | What can run in parallel? |
| Git history | Commits | Parent links (a DAG) | Merge base of two branches |
| Database foreign keys | Tables | References | Order to create or delete tables |
| Knowledge graphs, GraphRAG | Entities | Relationships | Multi-step questions (Volume 2, Chapter 7) |

> **Real-world example:** In **NOX**, an organisation has regions, regions have teams, and teams have devices, which is a tree. But supervisors can watch several teams, and devices can be shared between teams, which turns it into a graph. Answering "which supervisors must receive this device's alert?" is a traversal from the device vertex along "watched by" edges, with a visited set so that a supervisor reachable two ways is alerted once.

> **Difference:** **tree vs graph.** A **tree** has exactly one path between any two nodes, one root and no cycles, so it can be traversed without a visited set. A **graph** may have cycles, many paths and no root, so traversals need a visited set and "shortest path" becomes a real question.

> **In one line:** A graph is vertices joined by edges, usually stored as adjacency lists, and it models anything defined by relationships: roads, friendships, dependencies and routes.

> **Looking ahead:** Graphs are becoming central to AI search. The **HNSW** index (Hierarchical Navigable Small World), described by Yury Malkov and Dmitry Yashunin around 2016, stores vectors as points in a layered graph where each point links to its near neighbours, and a search hops from point to point toward the query. pgvector, which you will use for RAG in Volume 2 (AI Engineering), supports HNSW indexes, as do most vector databases. Expect graph-based indexes like this to become as ordinary as B-tree indexes for apps that search by meaning. What to learn now: adjacency lists and graph traversal from this section, because they explain why these indexes are fast and why their answers are approximate.

## 6.16 Spatial structures for location apps

BloodBridge's core query is: **find compatible donors within 10 km of this hospital**. With 100 donors, you can compute the distance to every one and keep those under 10 km. With 500,000 donors across Pakistan and requests arriving every minute, checking every donor for every request is too slow and too expensive. None of the structures so far helps directly: a hash table answers only exact keys, and a B-tree on latitude alone finds a thin strip of the whole country, not a circle.

**Spatial data structures** group nearby points together so that a "nearby" query only looks at a small region.

### Measuring distance first: Haversine

The Earth is (nearly) a sphere, so the distance between two latitude/longitude points is not a straight-line formula. The **Haversine formula** gives the great-circle distance. Chapter 7 derives it; here is the code you will use:

```typescript
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;                                  // mean Earth radius in km
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Lahore to Karachi
console.log(haversineKm(31.5204, 74.3587, 24.8607, 67.0011).toFixed(0));   // 1033
```

Two useful facts: one degree of latitude is about **111 km** everywhere, and one degree of longitude is about **111 km × cos(latitude)**, which is about 95 km at Lahore's latitude and shrinks to 0 at the poles.

### Idea 1: a grid (spatial hashing)

Divide the map into square cells, for example 0.1° × 0.1° (about 11 km × 9.5 km around Lahore). Store each donor in a hash map keyed by its cell. For a query, compute which cells the 10 km circle could touch, look only in those cells, and check exact distances only for the donors found there.

```text
 0.1° cells around a hospital H, radius 10 km

   ┌──────┬──────┬──────┬──────┐
   │      │  •   │      │      │
   ├──────┼──────┼──────┼──────┤
   │   •  │ ╭────┼───╮  │  •   │   only the cells under the
   ├──────┼─┼────┼───┼──┼──────┤   circle's bounding box are
   │      │ │  • H   • │      │   searched; the rest of the
   ├──────┼─┼────┼───┼──┼──────┤   country is never touched
   │      │ ╰────┼───╯  │      │
   └──────┴──────┴──────┴──────┘
```

```typescript
type Point = { id: number; lat: number; lng: number };

class GridIndex {
  #cells = new Map<string, Point[]>();             // a hash table of cells
  constructor(private readonly cellDeg = 0.1) {}

  #key(lat: number, lng: number) {
    return `${Math.floor(lat / this.cellDeg)}:${Math.floor(lng / this.cellDeg)}`;
  }

  insert(p: Point) {
    const k = this.#key(p.lat, p.lng);
    const cell = this.#cells.get(k) ?? [];
    cell.push(p);
    this.#cells.set(k, cell);
  }

  within(lat: number, lng: number, km: number): (Point & { km: number })[] {
    // 1. Bounding box of the circle, in degrees
    const dLat = km / 111.32;
    const dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
    const cell = (deg: number) => Math.floor(deg / this.cellDeg);
    const [r0, r1] = [cell(lat - dLat), cell(lat + dLat)];
    const [c0, c1] = [cell(lng - dLng), cell(lng + dLng)];

    // 2. Look only in the cells under the box; 3. exact distance check
    const out: (Point & { km: number })[] = [];
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        for (const p of this.#cells.get(`${r}:${c}`) ?? []) {
          const d = haversineKm(lat, lng, p.lat, p.lng);
          if (d <= km) out.push({ ...p, km: Math.round(d * 10) / 10 });
        }
      }
    }
    return out.sort((a, b) => a.km - b.km);        // nearest first
  }
}

const grid = new GridIndex();
grid.insert({ id: 1, lat: 31.5204, lng: 74.3587 });   // central Lahore
grid.insert({ id: 2, lat: 31.4504, lng: 74.3000 });   // south Lahore
grid.insert({ id: 3, lat: 31.6000, lng: 74.4500 });   // about 13 km away
grid.insert({ id: 4, lat: 24.8607, lng: 67.0011 });   // Karachi: never even looked at
console.log(grid.within(31.5, 74.35, 10));
// [ { id: 1, ..., km: 2.4 }, { id: 2, ..., km: 7.3 } ]
```

This pattern, a cheap **filter** by cell followed by an exact **refine** by distance, is how every spatial index works. Grids are simple and fast when points are spread evenly, but cities are dense and deserts are empty, so some cells hold thousands of points and most hold none.

### Idea 2: geohash

> **The problem it solved:** Grids need two numbers per cell and fixed sizes. In 2008 **Gustavo Niemeyer** published **geohash**, which encodes a location as a short string such as `ttsgk4`. It repeatedly halves the world, alternating between longitude and latitude, writing a 1 or 0 for "upper half" or "lower half", and encodes the bits in base 32. Each extra character makes the cell about 32 times smaller.

```typescript
const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";   // no a, i, l, o

function geohash(lat: number, lng: number, precision = 6): string {
  let latLo = -90, latHi = 90, lngLo = -180, lngHi = 180;
  let hash = "", bits = 0, ch = 0, useLng = true;
  while (hash.length < precision) {
    if (useLng) {
      const mid = (lngLo + lngHi) / 2;
      if (lng >= mid) { ch = (ch << 1) | 1; lngLo = mid; } else { ch <<= 1; lngHi = mid; }
    } else {
      const mid = (latLo + latHi) / 2;
      if (lat >= mid) { ch = (ch << 1) | 1; latLo = mid; } else { ch <<= 1; latHi = mid; }
    }
    useLng = !useLng;                               // alternate the two axes
    if (++bits === 5) { hash += BASE32[ch]; bits = 0; ch = 0; }   // 5 bits = 1 character
  }
  return hash;
}

console.log(geohash(31.5204, 74.3587));   // ttsgk4  (central Lahore)
console.log(geohash(31.5310, 74.3600));   // ttsgkh  (about 1 km north: same 5-char prefix)
```

| Length | Cell size (approx., at the equator) |
|---|---|
| 4 | 39 km × 19.5 km |
| 5 | 4.9 km × 4.9 km |
| 6 | 1.2 km × 0.61 km |
| 7 | 153 m × 153 m |

The key property is that **nearby points usually share a prefix**, so a geohash stored in an ordinary B-tree index turns "nearby" into a prefix query: `WHERE geohash LIKE 'ttsgk%'`. For a 10 km radius you take the cell that contains the hospital and its 8 neighbours at a precision whose cells are at least about as large as the radius (length 4 here), then refine with Haversine.

> **Warning:** Two points a few metres apart can have completely different geohashes if a cell border runs between them (for example, either side of the equator or of a big cell edge). Always search the **neighbouring cells** as well as the centre cell, never the centre cell alone, or donors just across a border will be missed.

Redis uses a 52-bit geohash-style score inside a sorted set for its `GEOADD` and `GEOSEARCH` commands, which is a fast way to keep live positions such as NOX device locations in memory.

### Idea 3: quadtrees

A **quadtree** (Raphael Finkel and Jon Bentley, 1974) adapts to density. Start with one square for the whole map. When a square holds more than a set number of points, split it into four quadrants, and repeat. Dense cities get many small squares; empty areas stay as one large square.

```text
 ┌───────────────┬───────────────┐
 │               │       │   •   │
 │               │   •   ├───┬───┤
 │      •        │       │• •│ • │   Lahore: split deeply
 │               ├───────┼───┴───┤
 │               │       │   •   │
 ├───────────────┼───────┴───────┤
 │               │               │
 │               │       •       │   empty areas: one big square
 │               │               │
 └───────────────┴───────────────┘
```

A query walks down only the squares that overlap the search circle, so it is O(log n) on typical data. Quadtrees are common in games, map tile servers and in-memory spatial indexes; map tiles at zoom levels 0, 1, 2... are themselves a quadtree of the world.

### Idea 4: R-trees and PostGIS GiST indexes

An **R-tree** (Antonin Guttman, 1984) is a B-tree for shapes. Each node stores **bounding rectangles** that contain all the points or shapes in its children. A search skips any rectangle that does not overlap the query area. Like a B-tree, it is balanced, wide and designed for disk pages, which makes it the standard spatial index in databases.

```text
 R-tree: rectangles inside rectangles

 ┌───────────── R1 ─────────────┐ ┌────────── R2 ──────────┐
 │ ┌── a ──┐   ┌──── b ───┐     │ │  ┌──── c ────┐         │
 │ │ • •   │   │  •    •  │     │ │  │ •    •    │         │
 │ └───────┘   └──────────┘     │ │  └───────────┘         │
 └──────────────────────────────┘ └────────────────────────┘

 query circle overlaps only R1 → b: points in a and R2 are skipped
```

PostgreSQL's **PostGIS** extension stores locations in `geometry` or `geography` columns and indexes them with **GiST** (Generalized Search Tree), a framework inside PostgreSQL on which PostGIS builds an R-tree-style index. This is what BloodBridge should use in production:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE donors ADD COLUMN location geography(Point, 4326);   -- WGS 84 lat/lng

-- Note the order: ST_MakePoint(longitude, latitude)
UPDATE donors SET location = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography;

CREATE INDEX donors_location_gist ON donors USING GIST (location);

-- Compatible, eligible donors within 10 km of the hospital, nearest first
SELECT id, name, blood_type,
       ST_Distance(location, ST_MakePoint(74.3587, 31.5204)::geography) / 1000 AS km
FROM donors
WHERE blood_type = ANY ('{O-,O+}')
  AND (last_donation_at IS NULL OR last_donation_at < now() - interval '90 days')
  AND ST_DWithin(location, ST_MakePoint(74.3587, 31.5204)::geography, 10000)   -- metres
ORDER BY km
LIMIT 50;
```

`ST_DWithin` uses the GiST index to **filter** to donors whose bounding boxes are near the circle, then **refines** with an exact distance on the `geography` type, which measures on the Earth's surface in metres. Chapter 29 (PostgreSQL in Production) covers PostGIS setup, `EXPLAIN` output for this query and using it from Prisma with `$queryRaw`.

| Approach | Where it lives | Strength | Weakness |
|---|---|---|---|
| Scan everything + Haversine | Application | Trivial, exact | O(n) per query |
| Grid / spatial hash | Application memory | Very simple, O(1) cell lookup | Uneven density, fixed cell size |
| Geohash | String column + B-tree, Redis | Works with any database or key-value store | Border effects; needs neighbour cells |
| Quadtree | Application memory | Adapts to density | In memory only; must be rebuilt or updated |
| R-tree / GiST (PostGIS) | Database | Disk-based, balanced, handles shapes, exact geography | Needs PostGIS |
| MongoDB `2dsphere` | Database | Built into MongoDB (Chapter 30) | MongoDB only |

> **Real-world example:** **BloodBridge**'s "10 km radius" search runs in PostgreSQL with PostGIS: a GiST index on `donors.location` and `ST_DWithin`, combined with B-tree conditions on blood type and the 90-day cooldown. The NestJS API sends one query and gets back at most 50 nearby, eligible donors in a few milliseconds, instead of loading every donor into Node and computing half a million Haversine distances per request.

> **Difference:** **geometry vs geography (PostGIS).** `geometry` treats coordinates as points on a flat plane, which is fast, but distances come out in degrees unless you project the data. `geography` treats them as points on the Earth's surface and returns distances in **metres**, which is exactly what "within 10 km" means. For city-scale radius searches with lat/lng data, `geography` is the simpler and safer choice.

> **In one line:** Spatial indexes (grids, geohash, quadtrees, R-trees) group nearby points so a radius query filters a small region first and refines with exact distance, and PostGIS GiST indexes do this inside PostgreSQL.

> **From the past:** In 2018 **Uber** open-sourced **H3**, the spatial index it built to analyse trips and set prices by area. H3 covers the Earth with hexagons at many sizes, instead of the square cells of a grid or geohash. All six neighbours of a hexagon are the same distance from its centre, while a square has neighbours at two different distances (sides and corners), which makes "nearby" calculations more even. Each cell has a 64-bit id, so counting drivers or requests per cell becomes a hash table lookup. The lesson for you: a spatial index is a choice of how to cut up the map, and companies pick the shape that fits their most common query.

## 6.17 Choosing the right structure

Most choices come down to the question you will ask most often.

| If you mostly need to... | Use | Built-in |
|---|---|---|
| Keep items in order and read by position | Dynamic array | `Array`, `List`, `list` |
| Look up by key (id, phone, email) | Hash map | `Map`, `Map`, `dict` |
| Check "have I seen this?" / remove duplicates | Hash set | `Set`, `Set`, `set` |
| Process most recent first (undo, back, DFS) | Stack | array `push`/`pop` |
| Process oldest first (jobs, BFS) | Queue / deque | write one (JS), `Queue`, `deque` |
| Keep only the latest N items | Circular buffer | write one, `deque(maxlen=N)` |
| Always get the most urgent / smallest next | Heap / priority queue | write one (JS), `HeapPriorityQueue`, `heapq` |
| Ranges, sorted order, "next after x" in memory | Balanced BST / sorted structure | `SplayTreeMap` (Dart), `sortedcontainers` (Python) |
| Ranges and sorting on stored data | B-tree index | `CREATE INDEX` (PostgreSQL default) |
| Prefix search / autocomplete | Trie (or `pg_trgm`, search engine) | write one |
| Relationships and paths | Graph (adjacency list) | `Map<string, Set<string>>` |
| "Near this location" | Spatial index | PostGIS GiST, Redis GEO, MongoDB 2dsphere |
| Least recently used eviction | Hash map + linked list | JS `Map` ordering, Python `functools.lru_cache` |

### Complexity summary

| Structure | Access | Search | Insert | Delete | Notes |
|---|---|---|---|---|---|
| Dynamic array | O(1) | O(n) | O(1)* end, O(n) middle | O(1) end, O(n) middle | *amortised |
| Sorted array | O(1) | O(log n) | O(n) | O(n) | binary search |
| Linked list | O(n) | O(n) | O(1) at known node | O(1) at known node (doubly) | |
| Stack / queue / deque | top/ends O(1) | O(n) | O(1) | O(1) | |
| Hash map / set | n/a | O(1) avg | O(1) avg | O(1) avg | O(n) worst; no order |
| Balanced BST | O(log n) | O(log n) | O(log n) | O(log n) | sorted, ranges |
| B-tree | O(log n) | O(log n) | O(log n) | O(log n) | few disk reads |
| Binary heap | min O(1) | O(n) | O(log n) | min O(log n) | |
| Trie | n/a | O(L) | O(L) | O(L) | L = word length |
| Graph (adjacency list) | n/a | O(V + E) traversal | O(1) edge | O(degree) | |

> **Tip:** Before reaching for a clever structure, ask where the data lives. If it is in PostgreSQL, the right "data structure" is usually an **index** plus a well-written query, not loading rows into Node and organising them there. In-memory structures are for data that is already in memory: request-scoped calculations, caches, real-time state in a Socket.IO server, and the UI.

> **Common mistake:** Optimising the wrong thing. Replacing an array of 50 items with a balanced tree gains nothing measurable, while one N+1 database query pattern (Chapter 29) costs more than every loop in the app. Measure first, then choose the structure that fixes the measured bottleneck.

> **In one line:** Choose the structure that makes your most frequent operation cheap, and let the database's indexes handle data that lives in the database.

> **Looking ahead:** AI coding assistants already write whole functions, and in doing so they often pick the data structure for you. Expect this to become routine. Expect the suggestions to be correct for small inputs but sometimes wrong at scale, such as a list searched inside a loop where a set was needed, or a sort inside every request. These choices pass tests with ten items and fail in production with a million. What to learn now: the cost table in this section, so you can spot an O(n²) suggestion in a code review before your users do.

## 6.18 Putting it all together: a real-time donor dispatcher

Imagine the BloodBridge NestJS server also runs a small in-memory **dispatcher** for live requests: hospitals submit requests over Socket.IO, the most urgent request is handled first, nearby compatible donors who are out of their cooldown are picked, nobody is alerted twice for the same request, and the admin dashboard shows the last few events. In production the donor data would come from PostgreSQL with PostGIS (section 6.16); building it in memory shows how the structures in this chapter fit together.

| Need | Structure | Why |
|---|---|---|
| Find a donor by id | `Map<number, Donor>` | O(1) lookup |
| Donors near a hospital | `GridIndex` | Search a few cells, not the whole country |
| Is this blood type compatible? | `Set<string>` | O(1) membership |
| Has this donor already been alerted for this request? | `Map<requestId, Set<donorId>>` | O(1) check, no duplicates |
| Most urgent request next | `PriorityQueue` (binary heap) | O(log n) push and pop |
| Last 5 events for the dashboard | `RingBuffer<string>` | Fixed memory, O(1) per event |

```text
src/
├── ds/
│   ├── grid-index.ts        haversineKm + GridIndex (section 6.16), exported
│   ├── priority-queue.ts    PriorityQueue (section 6.14), exported
│   └── ring-buffer.ts       RingBuffer (section 6.8), exported
└── matching/
    └── dispatcher.ts        uses all three
```

Copy each class from its section into its file and add `export` before it. Then:

```typescript
// src/matching/dispatcher.ts — run with: npx tsx src/matching/dispatcher.ts
import { GridIndex } from "../ds/grid-index";
import { PriorityQueue } from "../ds/priority-queue";
import { RingBuffer } from "../ds/ring-buffer";

type Donor = { id: number; name: string; bloodType: string; lat: number; lng: number };
type Request = {
  id: number; bloodType: string; urgency: 1 | 2 | 3;
  lat: number; lng: number; createdAt: number;
};

const COMPATIBLE: Record<string, string[]> = {        // patient type → donor types that fit
  "A+": ["A+", "A-", "O+", "O-"], "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"], "B-": ["B-", "O-"],
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], "AB-": ["A-", "B-", "AB-", "O-"],
  "O+": ["O+", "O-"], "O-": ["O-"],
};

export class Dispatcher {
  #donors = new Map<number, Donor>();                 // hash map: O(1) lookup by id
  #grid = new GridIndex(0.1);                         // spatial index: a few cells per query
  #lastDonation = new Map<number, number>();          // donorId → timestamp
  #notified = new Map<number, Set<number>>();         // requestId → donor ids already alerted
  #queue = new PriorityQueue<Request>((a, b) =>       // heap: most urgent, then oldest
    a.urgency !== b.urgency ? a.urgency < b.urgency : a.createdAt < b.createdAt,
  );
  #log = new RingBuffer<string>(5);                   // ring buffer: last 5 events only

  addDonor(d: Donor, lastDonationAt?: number) {
    this.#donors.set(d.id, d);
    this.#grid.insert({ id: d.id, lat: d.lat, lng: d.lng });
    if (lastDonationAt) this.#lastDonation.set(d.id, lastDonationAt);
  }

  submit(r: Request) {
    this.#queue.push(r);
    this.#log.push(`queued request ${r.id} (${r.bloodType}, urgency ${r.urgency})`);
  }

  /** Process the most urgent request and return the donors to notify. */
  dispatchNext(now: number, radiusKm = 10) {
    const r = this.#queue.pop();
    if (!r) return null;
    const allowed = new Set(COMPATIBLE[r.bloodType]);            // set: O(1) membership
    const sent = this.#notified.get(r.id) ?? new Set<number>();
    const cooldownMs = 90 * 86_400_000;

    const picked = this.#grid
      .within(r.lat, r.lng, radiusKm)                            // nearest first
      .map((p) => ({ donor: this.#donors.get(p.id)!, km: p.km }))
      .filter(({ donor }) => allowed.has(donor.bloodType))
      .filter(({ donor }) => now - (this.#lastDonation.get(donor.id) ?? 0) >= cooldownMs)
      .filter(({ donor }) => !sent.has(donor.id))                // never alert twice
      .slice(0, 3);

    for (const { donor } of picked) sent.add(donor.id);
    this.#notified.set(r.id, sent);
    this.#log.push(`request ${r.id}: notified ${picked.length}`);
    const names = picked.map(({ donor, km }) => `${donor.name} (${km} km)`);
    return { requestId: r.id, donors: names };
  }

  recentEvents() { return this.#log.toArray(); }
}

// ---------- demo ----------
const now = Date.parse("2026-11-07T09:00:00Z");
const daysAgo = (n: number) => now - n * 86_400_000;
const d = new Dispatcher();
d.addDonor({ id: 1, name: "Sara", bloodType: "O-", lat: 31.5204, lng: 74.3587 });
d.addDonor({ id: 2, name: "Hina", bloodType: "A-", lat: 31.5, lng: 74.33 }, daysAgo(30));
d.addDonor({ id: 3, name: "Ali", bloodType: "A+", lat: 31.48, lng: 74.32 });
d.addDonor({ id: 4, name: "Omar", bloodType: "B+", lat: 31.51, lng: 74.34 });
d.addDonor({ id: 5, name: "Zara", bloodType: "O+", lat: 24.8607, lng: 67.0011 });   // Karachi

const at = { lat: 31.52, lng: 74.35 };                  // hospital location
d.submit({ id: 101, bloodType: "B+", urgency: 3, ...at, createdAt: now - 60_000 });
d.submit({ id: 102, bloodType: "A+", urgency: 1, lat: 31.5, lng: 74.34, createdAt: now });

console.log(d.dispatchNext(now));   // request 102 first: it is critical
console.log(d.dispatchNext(now));
console.log(d.dispatchNext(now));   // null: the queue is empty
console.log(d.recentEvents());
```

Output:

```text
{ requestId: 102, donors: [ 'Ali (2.9 km)', 'Sara (2.9 km)' ] }
{ requestId: 101, donors: [ 'Sara (0.8 km)', 'Omar (1.5 km)' ] }
null
[
  'queued request 101 (B+, urgency 3)',
  'queued request 102 (A+, urgency 1)',
  'request 102: notified 2',
  'request 101: notified 2'
]
```

Request 102 was submitted last but handled first because the heap orders by urgency. Hina is compatible with A+ but donated 30 days ago, so the cooldown filter skips her. Zara is in Karachi, so her grid cell is never even read. Every step is O(1) or O(log n) except the final filter, which only touches the handful of donors in nearby cells.

To make this production-ready you would move the donor search into PostGIS, keep the queue in Redis or BullMQ so it survives restarts and works across several servers (Chapter 24), and wrap the dispatcher in a NestJS provider that the Socket.IO gateway calls (Chapter 25).

## Data structures cheat sheet

| Task | TypeScript | Dart | Python |
|---|---|---|---|
| List / dynamic array | `const a: T[] = []` · `a.push(x)` | `final a = <T>[]` · `a.add(x)` | `a = []` · `a.append(x)` |
| Fixed-size numeric array | `new Float64Array(n)` | `Float64List(n)` | `array.array("d")` / NumPy |
| Stack | `a.push(x)` · `a.pop()` | `a.add(x)` · `a.removeLast()` | `a.append(x)` · `a.pop()` |
| Queue / deque | write one (section 6.8) | `Queue<T>()` · `addLast` · `removeFirst` | `deque()` · `append` · `popleft` |
| Bounded buffer | `RingBuffer` (section 6.8) | `ListQueue` + manual trim | `deque(maxlen=n)` |
| Hash map | `new Map<K, V>()` · `get` · `set` | `<K, V>{}` · `m[k]` · `m[k] = v` | `{}` · `d[k]` · `d.get(k)` |
| Count items | `m.set(k, (m.get(k) ?? 0) + 1)` | `m.update(k, (v) => v + 1, ifAbsent: () => 1)` | `Counter(items)` |
| Group items | `Map.groupBy(items, fn)` | `groupBy` in `package:collection` | `defaultdict(list)` |
| Set | `new Set<T>()` · `has` | `<T>{}` · `contains` | `set()` · `in` |
| Sorted map | none built in | `SplayTreeMap` | `sortedcontainers.SortedDict` |
| Priority queue | write one (section 6.14) | `HeapPriorityQueue` (`package:collection`) | `heapq` |
| LRU cache | `Map` + delete/re-set | `LinkedHashMap` + remove/re-add | `@functools.lru_cache(maxsize=n)` |
| Nearby points (database) | PostGIS `ST_DWithin` + GiST | (via your API) | PostGIS / GeoAlchemy2 |

## Chapter summary

- A **data structure** organises data so that the operations you need most are cheap; an **abstract data type** is the contract and a data structure is one implementation of it.
- Memory is either **contiguous** (fast indexing, cache-friendly, slow middle inserts) or **linked** (cheap splicing, slow indexing, poor cache use). Contiguous usually wins in practice.
- **Big-O** describes growth: O(1) and O(log n) scale to millions, O(n²) does not. **Amortised** cost averages rare expensive steps over many cheap ones.
- **Dynamic arrays** (`Array`, `List`, `list`) double their capacity when full, giving O(1) indexing and amortised O(1) appends, but `shift()`/`pop(0)` and middle inserts are O(n).
- **Strings** are immutable in all three languages; build large strings with an array, `StringBuffer` or `join`.
- **Linked lists** are chains of nodes; doubly linked lists allow O(1) removal of a known node and power LRU caches.
- **Stacks** are LIFO (call stack, undo, back navigation, DFS); **queues** are FIFO (event loop, job queues, BFS); **deques** work at both ends; **circular buffers** keep the last N items in fixed memory.
- **Hash tables** map keys to buckets with a hash function, handle **collisions** by chaining or open addressing, and **resize** when the **load factor** grows. They give O(1) average lookup but no order. Prefer `Map` over plain objects for dynamic keys in JavaScript.
- **Sets** store unique values with O(1) membership; turn O(n²) "find in a loop" code into O(n) with a `Map` or `Set`.
- **Trees** are hierarchies (DOM, widget tree, file system, syntax trees). **BSTs** give O(log n) search and range queries only when balanced; **AVL** and **red-black** trees keep themselves balanced.
- **B-trees** are wide, shallow, balanced trees designed for disk pages; they are the default index in PostgreSQL and most databases.
- **Tries** make prefix search and autocomplete cost O(prefix length + results).
- **Binary heaps** keep the minimum at the root of an array-stored complete tree, giving O(log n) priority queues and efficient top-k.
- **Graphs** model relationships; store them as **adjacency lists** (sparse) or **matrices** (dense) and always track visited vertices when traversing.
- **Spatial indexes** (grids, geohash, quadtrees, R-trees) filter by region and refine by exact distance. For BloodBridge's 10 km search, use PostGIS `geography` with a **GiST** index and `ST_DWithin`.
- Choose the structure that makes your most frequent operation cheap, and let database indexes handle data that lives in the database.

## Key terms

| Term | Simple meaning |
|---|---|
| Data structure | A way of organising data in memory so certain operations are fast |
| Abstract data type (ADT) | A description of operations without an implementation |
| Contiguous memory | Items stored side by side in one block |
| Node / pointer | A separate block holding a value / the address of another block |
| Big-O | How the cost of an operation grows with the data size n |
| Amortised cost | Average cost per operation over a long sequence |
| Dynamic array | An array that grows by reallocating a bigger block |
| Capacity | How many items an array can hold before it must grow |
| Linked list | A chain of nodes, each pointing to the next |
| Stack (LIFO) | Add and remove at the top: last in, first out |
| Queue (FIFO) | Add at the back, remove at the front: first in, first out |
| Deque | A queue that allows adding and removing at both ends |
| Circular buffer | A fixed-size array that wraps around and overwrites the oldest item |
| Hash function | A function that turns a key into a number |
| Bucket | One slot of a hash table's underlying array |
| Collision | Two keys that map to the same bucket |
| Load factor | Items divided by buckets in a hash table |
| Rehash | Moving all items into a bigger hash table |
| Set | A collection of unique values |
| LRU cache | A cache that evicts the least recently used item |
| Tree / root / leaf | A hierarchy / its top node / a node with no children |
| Height | Number of levels from the root to the deepest leaf |
| DFS / BFS | Depth-first (stack) / breadth-first (queue) traversal |
| Binary search tree | A binary tree with smaller keys left and larger keys right |
| Balanced tree | A tree whose height stays O(log n) |
| AVL / red-black tree | Two kinds of self-balancing binary search tree |
| B-tree / B+ tree | Wide, shallow balanced trees used for database indexes |
| Fan-out | Number of children per node |
| Trie | A tree of characters for fast prefix search |
| Heap | A complete tree where each parent is smaller (or larger) than its children |
| Priority queue | A queue that always returns the highest-priority item |
| Graph / vertex / edge | A set of nodes / one node / a connection between two nodes |
| Directed / weighted graph | Edges with a direction / edges with a cost |
| DAG | A directed graph with no cycles |
| Adjacency list / matrix | Neighbours stored per vertex / a V × V table of edges |
| Haversine formula | The distance between two lat/lng points on a sphere |
| Geohash | A string that encodes a map cell; nearby points share prefixes |
| Quadtree | A tree that splits space into four quadrants where it is dense |
| R-tree | A balanced tree of bounding rectangles for spatial data |
| GiST | PostgreSQL's generalised search tree index, used by PostGIS |

## Exercises

1. Run the `DynamicArray` from section 6.4 with a starting capacity of 1, push 1,000 items, and count how many item copies `#grow` performs in total. Compare with n.
2. Time `shift()` on arrays of 50,000, 100,000 and 200,000 items, then replace it with the `Queue` class from section 6.8 and time it again. Explain the growth you see.
3. Add `insertAfter(node, value)`, `find(value)` and `toArray()` to the `LinkedList` class. Then write a doubly linked version with `removeNode(node)` in O(1).
4. Write a function that checks whether a Flutter-style string such as `Column(children: [Text('a'), Row(children: [])])` has balanced brackets, ignoring brackets inside quotes.
5. Using two stacks, implement a queue (`enqueue`, `dequeue`) with amortised O(1) operations. Explain why it is amortised.
6. Given 10,000 donations `{ donorId, units }` and 2,000 donors, write code that returns total units per donor name. Do it first with `find()` in a loop, then with a `Map`, and measure both.
7. Extend the `HashMap` class with `keys()`, `values()` and an `#shrink()` that halves the buckets when the load factor drops below 0.2.
8. Build a `TTLCache<K, V>` in TypeScript where each entry expires after a given number of milliseconds, and an LRU limit also applies.
9. Add `delete(key)` and `min()`/`max()` to the `BST` class. Insert 1,000 sorted keys and print the height, then insert them in random order and print it again.
10. Extend the `Trie` to store a popularity count per medicine and return suggestions sorted by popularity. Then add Urdu medicine names and confirm it still works.
11. Use the `PriorityQueue` to merge three sorted arrays of request timestamps into one sorted array in O(n log k).
12. Model five Lahore hospitals and the roads between them as a weighted graph. Use BFS to find the route with the fewest roads, and explain why it is not necessarily the shortest in kilometres (Chapter 7 solves that with Dijkstra).
13. Generate 100,000 random donor points in and around Lahore. Compare a full scan with Haversine against the `GridIndex` for 1,000 radius queries of 10 km. Then try cell sizes of 0.05° and 0.2° and explain the results.
14. In a local PostgreSQL with PostGIS (or a Docker container from `postgis/postgis`), create the `donors` table from section 6.16, insert 100,000 random points, and compare `EXPLAIN ANALYZE` for the `ST_DWithin` query with and without the GiST index.

## Interview questions

> **Interview:** What is the difference between an array and a linked list?

An array stores elements contiguously, so access by index is O(1) by address arithmetic and iteration is cache-friendly, but inserting or deleting anywhere except the end requires shifting elements, which is O(n). A linked list stores elements in separate nodes connected by pointers, so inserting or removing at a known node is O(1) and it never needs to reallocate, but access by index and search are O(n) and every node may cause a cache miss. In practice dynamic arrays are the default, and linked lists are used inside structures such as LRU caches and some queues.

> **Interview:** Why is appending to a dynamic array O(1) amortised?

When the array is full, it allocates a new block of a constant multiple of the old capacity, usually 1.5 or 2 times, and copies the elements. That single append is O(n), but with doubling the copies over n appends sum to less than 2n, because each resize happens only after the array has doubled in size. Dividing the total work by n gives a constant average cost per append. Growing by a fixed amount instead of a multiple would make n appends cost O(n²).

> **Interview:** How does a hash table work, and what happens on a collision?

A hash table computes a hash of the key, reduces it to an index into an array of buckets, and stores the key–value pair there, so lookups are O(1) on average. A collision happens when two keys map to the same bucket. With separate chaining, each bucket holds a small list of entries that is searched by comparing keys; with open addressing, the table probes other buckets in a fixed sequence until it finds the key or an empty slot. To keep collisions rare, the table tracks its load factor and resizes and rehashes when it passes a threshold such as 0.75. The worst case is O(n) if many keys collide, which is why runtimes use randomised hash seeds to resist hash flooding attacks.

> **Interview:** When would you use a `Map` instead of a plain object in JavaScript?

When the keys are dynamic data rather than a fixed shape: caches, counters, lookups by id, or anything with frequent additions and deletions. `Map` accepts any key type including objects, preserves insertion order for all keys, exposes `size`, iterates directly, is optimised for frequent changes, and cannot collide with inherited properties such as `__proto__`. Plain objects are better for fixed records, DTOs and JSON, which is what they serialise to naturally.

> **Interview:** Why do databases use B-trees instead of binary search trees or hash tables?

Database data lives on disk in pages, and the cost of a lookup is dominated by the number of pages read. A B-tree node fills a whole page and holds hundreds of keys, so the tree is only three or four levels deep even for billions of rows, and every lookup reads the same small number of pages because the tree is always balanced. A binary tree would be about 30 levels deep with many more page reads. Hash indexes only support equality, while B-trees keep keys sorted and support ranges, ordering and prefix matches, and B+ trees link their leaves so range scans can read sideways.

> **Interview:** Explain a heap and how you would find the top k elements of a large list.

A binary heap is a complete binary tree stored in an array where every parent is no larger than its children in a min-heap, so the minimum is at index 0. Insert appends and sifts up, and removing the minimum moves the last element to the root and sifts down, both O(log n). For top k, I keep a min-heap of size k: for each element I push it, and if the heap exceeds k I pop the minimum. At the end the heap contains the k largest elements. This is O(n log k) time and O(k) memory, better than sorting in O(n log n) when k is small, and it works on streams.

> **Interview:** What is the difference between BFS and DFS, and when would you use each?

Breadth-first search uses a queue and explores vertices in order of their distance in edges from the start, so it finds the shortest path in an unweighted graph and suits questions like "friends within two hops". Depth-first search uses a stack or recursion and explores one path as deep as possible before backtracking, so it suits exhaustive exploration, cycle detection, topological sorting and maze-style problems. Both are O(V + E), and on graphs both need a visited set to avoid infinite loops.

> **Interview:** How would you implement "find donors within 10 km" efficiently?

I would not compute the distance to every donor. I would store locations in PostgreSQL with PostGIS as a `geography(Point, 4326)` column, create a GiST index on it, and query with `ST_DWithin(location, point, 10000)` combined with ordinary conditions such as blood type and the last donation date, ordered by `ST_Distance` with a limit. The GiST index is an R-tree-style structure that filters candidates by bounding boxes, and PostGIS then refines with the exact distance on the sphere. Without PostGIS, the same filter-then-refine idea works with a geohash or grid cell column indexed by a B-tree, querying the centre cell and its neighbours and checking Haversine distance, or with Redis `GEOSEARCH` for live positions.

> **Interview:** Design an LRU cache with O(1) get and put.

Combine a hash map from key to node with a doubly linked list ordered from most to least recently used. On `get`, look up the node in the map, move it to the front of the list in O(1) by relinking its neighbours, and return its value. On `put`, update or insert the node at the front; if the size exceeds capacity, remove the node at the tail and delete its key from the map. Both operations are O(1). In JavaScript, a `Map` already preserves insertion order, so deleting and re-inserting a key on access and evicting `map.keys().next().value` gives the same behaviour with less code.
