# Chapter 45: Revision Notes: Data Structures

These notes are a fast review of the data structures you need for real work and for technical interviews. They do not teach from zero. Each section gives the key facts, the costs in Big-O, a short example in TypeScript and Python, and the most common trap. Every section ends with a pointer to the full explanation in Chapter 6 (Data Structures). For the algorithms that run on these structures, such as sorting, binary search, BFS, DFS and Dijkstra, read Chapter 7 (Algorithms and Complexity) and the revision notes in Chapter 46. For indexes inside databases, read Chapter 29 (PostgreSQL in Production) and Chapter 44 (Revision Notes: Databases).

## 45.1 Big-O and memory layout

- **Big-O** describes how the work grows as the input size **n** grows. It ignores constant factors.
- O(1) and O(log n) scale to millions of items. O(n²) does not: one million items means about a trillion steps.
- **Contiguous** memory (arrays) gives fast indexing and good **CPU cache** use. **Linked** memory (nodes with pointers) gives cheap splicing but slow indexing and many cache misses.
- **Amortised** cost is the average cost per operation over a long run. A rare expensive step is spread over many cheap ones.
- An **abstract data type** (ADT) is the contract, such as "a queue has enqueue and dequeue". A **data structure** is one way to build it, such as a ring buffer.

| Notation | Name | Steps for n = 1,000,000 | Typical example |
|---|---|---|---|
| O(1) | constant | 1 | Array index, hash lookup |
| O(log n) | logarithmic | about 20 | Binary search, balanced tree |
| O(n) | linear | 1,000,000 | Scan a list |
| O(n log n) | linearithmic | about 20,000,000 | Good sorting |
| O(n²) | quadratic | 1,000,000,000,000 | Nested loop over the same list |

```typescript
type User = { id: string; name: string };
type Order = { id: string; userId: string };

// O(n²) version: orders.map((o) => users.find((u) => u.id === o.userId))
// O(n) version: build a Map once, then each lookup is O(1) on average.
function fastJoin(orders: Order[], users: User[]) {
  const byId = new Map(users.map((u) => [u.id, u] as const));
  return orders.map((o) => byId.get(o.userId)?.name);
}
```

```python
# The same fix in Python: a dict turns the inner scan into one lookup.
def fast_join(orders: list[dict], users: list[dict]) -> list[str | None]:
    by_id = {u["id"]: u for u in users}
    return [by_id.get(o["user_id"], {}).get("name") for o in orders]
```

> **Remember:** O(1) means the cost does not grow with n, not that it is fast. Big-O tells you what happens at scale, and measuring tells you what happens today.

Full detail: Chapter 6, sections 6.1, 6.2 and 6.3.

## 45.2 Arrays and dynamic arrays

- A **static array** is a fixed-size block of slots. Element `i` lives at `start + i × size`, so indexing is O(1).
- A **dynamic array** (`Array` in JavaScript, `List` in Dart, `list` in Python) keeps spare **capacity**. When full, it allocates a bigger block (about 1.5 to 2 times) and copies everything.
- Because capacity grows by a multiple, appending is **amortised O(1)**.
- Inserting or deleting at the front or middle shifts every later element: O(n). This includes `shift()`, `unshift()` and Python's `pop(0)`.
- **Typed arrays** (`Float64Array`, Dart `Float64List`, NumPy arrays) store raw numbers in one block. They are much more compact and faster for numeric work.

| Operation | Cost | TypeScript | Python |
|---|---|---|---|
| Read by index | O(1) | `a[i]` | `a[i]` |
| Append | O(1) amortised | `a.push(x)` | `a.append(x)` |
| Insert or remove at front | O(n) | `a.unshift(x)`, `a.shift()` | `a.insert(0, x)`, `a.pop(0)` |
| Search by value | O(n) | `a.includes(x)` | `x in a` |
| Search in a sorted array | O(log n) | write binary search | `bisect.bisect_left(a, x)` |

```typescript
const prices: number[] = [450, 120, 999];
prices.push(300);                       // amortised O(1)
const cheap = prices.filter((p) => p < 500); // O(n), creates a new array
const sorted = [...prices].sort((a, b) => a - b); // copy, then sort numbers
console.log(cheap, sorted);             // [450, 120, 300] [120, 300, 450, 999]
```

```python
import bisect

prices = [120, 300, 450, 999]       # kept sorted
bisect.insort(prices, 500)          # O(log n) to find the place, O(n) to shift
i = bisect.bisect_left(prices, 450) # binary search: O(log n)
print(prices, i)                    # [120, 300, 450, 500, 999] 2
```

> **Common mistake:** Calling `sort()` on numbers in JavaScript without a compare function. The default sort compares values as strings, so `[10, 9, 1].sort()` gives `[1, 10, 9]`. Always write `sort((a, b) => a - b)` for numbers, and copy first (or use `toSorted`) if you must not change the original array.

> **Looking ahead:** ES2025 added `Float16Array`, a typed array of 16-bit floats. Half-size numbers are common in machine learning, so expect more AI work, such as storing embeddings or running small models, to happen in the browser and in Node with half the memory. Learn how typed arrays and NumPy arrays lay numbers out in memory now.

Full detail: Chapter 6, section 6.4.

## 45.3 Strings

- A string is a sequence of characters stored like an array of code units. Reading `s[i]` is O(1).
- Strings are **immutable** in JavaScript, Dart and Python. Every "change" creates a new string.
- Building a long string with `+=` in a loop can copy the text again and again, which is O(n²) in the worst case. JavaScript engines often optimise `+=`, but Python and Dart code should use `join` or `StringBuffer`.
- JavaScript strings are UTF-16, so `length` counts code units. An emoji can count as 2.
- Comparing, hashing or slicing a string costs O(length), not O(1).

| Task | TypeScript | Python |
|---|---|---|
| Join many parts | `parts.join("")` | `"".join(parts)` |
| Count real characters | `[...s].length` | `len(s)` (counts code points) |
| Reverse | `[...s].reverse().join("")` | `s[::-1]` |

```typescript
const rows = ["id,name", "1,Ali", "2,Sara"];
const csv = rows.join("\n");             // one allocation, O(total length)
console.log("🩸".length, [..."🩸"].length); // 2 1 (UTF-16 code units vs characters)
```

```python
rows = ["id,name"] + [f"{i},user{i}" for i in range(1, 4)]
csv = "\n".join(rows)          # builds the result once
print(len("🩸"), csv.count("\n"))  # 1 3
```

> **Remember:** Strings cannot be changed in place. Collect pieces in a list and join once at the end. This is the standard answer whenever an interviewer asks how to build a large string efficiently.

Full detail: Chapter 6, section 6.5.

## 45.4 Linked lists

- A **linked list** is a chain of **nodes**. Each node holds a value and a pointer to the next node.
- A **doubly linked list** also points to the previous node, so you can remove a known node in O(1).
- Reading item `i` means walking from the head: O(n). There is no address arithmetic.
- Inserting or removing at the head, or next to a node you already hold, is O(1).
- In everyday app code a dynamic array is almost always faster. Linked lists matter inside other structures: LRU caches, queues, and operating system and database internals.

| Operation | Singly linked | Doubly linked | Dynamic array |
|---|---|---|---|
| Access by index | O(n) | O(n) | O(1) |
| Insert at head | O(1) | O(1) | O(n) |
| Insert at tail | O(1) with a tail pointer | O(1) | O(1) amortised |
| Delete a known node | O(n) (need previous) | O(1) | O(n) |

```typescript
class ListNode<T> {
  constructor(public value: T, public next: ListNode<T> | null = null) {}
}

// Reverse a singly linked list in O(n) time and O(1) extra space.
function reverse<T>(head: ListNode<T> | null): ListNode<T> | null {
  let prev: ListNode<T> | null = null;
  while (head) {
    const next = head.next; // remember the rest of the list
    head.next = prev;       // point this node backwards
    prev = head;
    head = next;
  }
  return prev;
}
```

```python
from dataclasses import dataclass

@dataclass
class Node:
    value: int
    next: "Node | None" = None

def has_cycle(head: Node | None) -> bool:
    # Floyd's slow and fast pointers: they meet only if there is a loop.
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
```

> **From the past:** In February 2012, in his keynote at Microsoft's **GoingNative** conference, **Bjarne Stroustrup**, the creator of C++, showed a benchmark that surprised many programmers. He inserted and removed numbers at random positions in a sorted sequence, a job textbooks give to linked lists. A plain dynamic array (`std::vector`) beat the linked list (`std::list`), even though the array had to shift elements. Finding the position meant walking the list node by node with constant cache misses, while the array was scanned in one fast, cache-friendly block. The lesson: Big-O is not the whole story, and memory layout often decides real speed.

Full detail: Chapter 6, section 6.6.

## 45.5 Stacks and queues

- A **stack** is **LIFO**: last in, first out. You only touch the top.
- Operations: `push`, `pop` and `peek`, each O(1).
- In all three languages, a dynamic array is the stack: `push`/`pop` in TypeScript, `add`/`removeLast` in Dart, `append`/`pop` in Python.
- Stacks appear in the **call stack**, undo and redo, browser back navigation, bracket matching, expression parsing and depth-first search.
- A **stack overflow** happens when recursion goes too deep for the call stack. The fix is usually an explicit stack in a loop.

```typescript
// Check that brackets are balanced: O(n) time, O(n) space.
function isBalanced(text: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of text) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}
console.log(isBalanced("{[()]}"), isBalanced("(]")); // true false
```

```python
# Undo and redo with two stacks.
undo: list[str] = []
redo: list[str] = []

def do(action: str) -> None:
    undo.append(action)
    redo.clear()            # a new action makes old redo history invalid

def undo_last() -> None:
    if undo:
        redo.append(undo.pop())  # move the newest action to the redo stack
```

> **In one line:** A stack gives you the most recent item first, which is exactly what undo, back buttons, nested brackets and function calls need.

### Queues, deques and circular buffers

- A **queue** is **FIFO**: first in, first out. Operations: `enqueue` at the back, `dequeue` at the front, both O(1) when built correctly.
- A **deque** (double-ended queue) adds and removes at both ends in O(1). Python has `collections.deque`. Dart has `Queue` and `ListQueue`.
- JavaScript has no built-in queue. Using `array.shift()` makes every dequeue O(n). Use a head index or a ring buffer.
- A **circular buffer** (ring buffer) is a fixed-size array whose start and end wrap around. It keeps the latest N items in fixed memory.
- Queues appear in the event loop, job queues (BullMQ, Celery), message brokers, rate limiters and breadth-first search.

| Need | TypeScript | Python |
|---|---|---|
| FIFO queue | array plus head index (below) | `deque()` · `append` · `popleft` |
| Both ends | write a ring buffer | `deque` · `appendleft` · `pop` |
| Last N items only | ring buffer | `deque(maxlen=n)` |

```typescript
// O(1) amortised queue without shift().
class Queue<T> {
  private items: T[] = [];
  private head = 0;
  enqueue(x: T): void { this.items.push(x); }
  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    return this.items[this.head++]; // a real queue also trims used slots now and then
  }
}
```

```python
from collections import deque

last_points = deque(maxlen=5)          # circular buffer of the latest 5 GPS points
for p in [(31.5, 74.3), (31.6, 74.3), (31.7, 74.4), (31.8, 74.4), (31.9, 74.5), (32.0, 74.5)]:
    last_points.append(p)              # the oldest point falls off automatically
print(len(last_points), last_points[0])  # 5 (31.6, 74.3)
```

> **Difference:** **Queue vs deque vs priority queue.** A queue serves items strictly in arrival order. A deque lets you add and remove at both ends, so it can act as a stack, a queue or a sliding window. A priority queue ignores arrival order and always serves the smallest or most urgent item next, so it is built on a heap (section 45.11), not on a list.

> **Real-world example:** A food delivery app like **foodpanda** could keep each rider's last 20 GPS points in a circular buffer in the tracking service. Memory per rider stays fixed however long the shift is. The map draws a short trail from the buffer, and the full history goes to the database in batches.

Full detail: Chapter 6, sections 6.7 and 6.8.

## 45.6 Hash tables

- A **hash table** maps keys to values. A **hash function** turns the key into a number, and the number picks a **bucket** in an array.
- Lookup, insert and delete are **O(1) on average**. The worst case is O(n) when many keys land in the same bucket.
- A **collision** is two keys in the same bucket. It is handled by **chaining** (a small list per bucket) or **open addressing** (try the next free slot).
- The **load factor** is items divided by buckets. When it passes a limit, the table **resizes** and rehashes every key. Resizing is O(n), but amortised inserts stay O(1).
- Built-ins: JavaScript `Map`, Dart `Map` (a `LinkedHashMap` by default), Python `dict`. All three keep insertion order.
- Keys must not change after insertion. A changed key hashes to a different bucket and is lost.

| Task | TypeScript | Python |
|---|---|---|
| Create | `new Map<string, number>()` | `{}` or `dict()` |
| Set and get | `m.set(k, v)`, `m.get(k)` | `d[k] = v`, `d.get(k)` |
| Check a key | `m.has(k)` | `k in d` |
| Delete | `m.delete(k)` | `del d[k]` or `d.pop(k, None)` |
| Count items | `m.set(k, (m.get(k) ?? 0) + 1)` | `collections.Counter(items)` |
| Group items | `Map.groupBy(items, fn)` | `collections.defaultdict(list)` |

```python
from collections import Counter, defaultdict

orders = [("Lahore", 1200), ("Karachi", 800), ("Lahore", 450)]
by_city: defaultdict[str, list[int]] = defaultdict(list)
for city, total in orders:
    by_city[city].append(total)
print(dict(by_city), Counter(c for c, _ in orders).most_common(1))
# {'Lahore': [1200, 450], 'Karachi': [800]} [('Lahore', 2)]
```

> **Difference:** **`Map` vs plain object in JavaScript.** A plain object is best for records with a fixed shape, such as `{ id, name }`. Its keys are always strings or symbols, and inherited names such as `constructor` or `__proto__` can cause bugs. A `Map` accepts any key type, has a `size`, iterates in insertion order and is built for frequent adds and deletes. Use `Map` for caches, counters and lookups by id.

> **Common mistake:** Using objects or arrays as `Map` or `Set` keys and expecting them to match by content. In JavaScript, `new Map([[{ id: 1 }, "a"]]).get({ id: 1 })` is `undefined`, because keys are compared by reference. Use a string or number key such as the id. Python refuses lists as dict keys for a related reason: a mutable key could change its hash.

> **From the past:** In March 2014 **Java 8** changed how its `HashMap` handles collisions, a change described in JDK Enhancement Proposal 180. When one bucket collects too many keys, Java now turns that bucket's chain into a balanced tree. This was a defence against hash flooding, where attackers send many keys that share one hash and turn every lookup into a slow list scan. With tree buckets, the worst case for that bucket drops from O(n) to O(log n). The lesson: an "average O(1)" structure facing the internet must also have a safe worst case.

> **Looking ahead:** Python 3.13 shipped an experimental **free-threaded** build without the global interpreter lock (PEP 703), and Python 3.14 made it officially supported. Expect more Python code where several threads share one `dict` or `list` at the same time. Single operations stay safe, but "check then update" sequences will need locks. Learn which operations are atomic and when to reach for `queue.Queue` or a lock.

### LRU cache

- An **LRU** (least recently used) cache has a fixed capacity and evicts the item unused for the longest time.
- The classic design is a hash map (O(1) lookup) plus a doubly linked list (O(1) "move to most recent").
- In JavaScript a `Map` keeps insertion order, so delete and re-insert moves a key to the end. In Python, `@functools.lru_cache(maxsize=n)` wraps any function in an LRU cache.

```typescript
class LRUCache<K, V> {
  private map = new Map<K, V>();
  constructor(private capacity: number) {}
  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key)!;
    this.map.delete(key);       // move to the "most recent" end
    this.map.set(key, value);
    return value;
  }
  put(key: K, value: V): void {
    this.map.delete(key);
    this.map.set(key, value);
    // The first key in a Map is the oldest one.
    if (this.map.size > this.capacity) this.map.delete(this.map.keys().next().value as K);
  }
}
```

Full detail: Chapter 6, section 6.9.

## 45.7 Sets and Bloom filters

- A **set** stores unique values. Membership checks, adds and deletes are O(1) on average, because a set is a hash table with keys only.
- The most common use is turning "is this in the list?" inside a loop from O(n) per check into O(1).
- Set operations: **union** (in either), **intersection** (in both), **difference** (in the first, not the second).
- JavaScript `Set` now has `union`, `intersection`, `difference` and `isSubsetOf` (ES2025). Python has `|`, `&`, `-` and `<=`.
- A **Bloom filter** is a compact bit array that answers "definitely not present" or "probably present". It can give false positives but never false negatives, and you cannot remove items from a basic one.

| Operation | TypeScript (ES2025) | Python | Cost |
|---|---|---|---|
| Add | `s.add(x)` | `s.add(x)` | O(1) avg |
| Check | `s.has(x)` | `x in s` | O(1) avg |
| Union | `a.union(b)` | `a \| b` | O(len a + len b) |
| Intersection | `a.intersection(b)` | `a & b` | O(smaller set) |
| Difference | `a.difference(b)` | `a - b` | O(len a) |
| Remove duplicates | `[...new Set(arr)]` | `list(dict.fromkeys(arr))` keeps order | O(n) |

```typescript
// Needs "lib": ["ES2025"] or "ESNext" in tsconfig and Node 22 or later.
const enrolled = new Set(["s1", "s2", "s3", "s4"]);
const submitted = new Set(["s2", "s4"]);
const missing = enrolled.difference(submitted);
console.log([...missing]); // [ 's1', 's3' ]
```

```python
import hashlib

class BloomFilter:
    def __init__(self, size_bits: int, num_hashes: int) -> None:
        self.size, self.k = size_bits, num_hashes
        self.bits = bytearray((size_bits + 7) // 8)

    def _positions(self, item: str):
        for i in range(self.k):  # k different hashes from one hash function
            digest = hashlib.sha256(f"{i}:{item}".encode()).digest()
            yield int.from_bytes(digest[:8], "big") % self.size

    def add(self, item: str) -> None:
        for p in self._positions(item):
            self.bits[p // 8] |= 1 << (p % 8)

    def might_contain(self, item: str) -> bool:
        return all(self.bits[p // 8] & (1 << (p % 8)) for p in self._positions(item))

bf = BloomFilter(size_bits=10_000, num_hashes=4)
bf.add("+923001234567")
print(bf.might_contain("+923001234567"))  # True; a "False" is always correct
```

> **Looking ahead:** ES2025 brought `Set` methods such as `union` and `intersection`, and also **iterator helpers**, so `map.values().filter(...).take(10)` works lazily without building an array first. Expect hand-written set helpers and many `Array.from` calls to disappear from TypeScript codebases. Learn the new methods and set `lib` in `tsconfig.json` to match your Node version.

> **From the past:** In 1970 **Burton Howard Bloom** published "Space/Time Trade-offs in Hash Coding with Allowable Errors" in Communications of the ACM. Memory was tiny and expensive, and storing a full table of words was often impossible. He showed that if you accept a small, known rate of false "yes" answers, you can store membership in far fewer bits. The idea is now used in databases such as Cassandra to skip files that cannot contain a key.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** must never process the same transfer twice when a phone retries a request. It could keep a set of recent idempotency keys in memory or in Redis. If the key is already in the set, the server returns the first result instead of moving money again. A Bloom filter in front of the set could quickly rule out most new keys.

> **Remember:** A set answers "have I seen this?" in O(1). A Bloom filter answers "have I definitely not seen this?" in very little memory. Confirm every Bloom filter "yes" with the real store.

Full detail: Chapter 6, section 6.10 (sets). Bloom filters are not covered in Chapter 6.

## 45.8 Trees and binary search trees

- A **tree** is a hierarchy of nodes. It has one **root**. Every other node has exactly one **parent**, and nodes without children are **leaves**.
- You already use trees: the DOM, the React and Flutter widget trees, the file system, JSON documents and syntax trees.
- **Depth-first** traversal (pre-order, in-order, post-order) uses recursion or a stack. **Breadth-first** (level order) uses a queue.
- A **binary search tree** (BST) keeps smaller keys on the left and larger keys on the right. Search, insert and delete are O(height).
- **In-order** traversal of a BST returns keys in sorted order. This makes ranges and "next larger" queries easy.
- If keys arrive already sorted, a plain BST becomes a long chain with height n, and every operation is O(n).

| BST operation | Balanced | Degenerate (chain) |
|---|---|---|
| Search | O(log n) | O(n) |
| Insert | O(log n) | O(n) |
| Delete | O(log n) | O(n) |

```typescript
class TreeNode {
  left: TreeNode | null = null;
  right: TreeNode | null = null;
  constructor(public key: number) {}
}

function insert(root: TreeNode | null, key: number): TreeNode {
  if (!root) return new TreeNode(key);
  if (key < root.key) root.left = insert(root.left, key);
  else if (key > root.key) root.right = insert(root.right, key);
  return root; // equal keys are ignored
}

function inOrder(node: TreeNode | null, out: number[] = []): number[] {
  if (node) { inOrder(node.left, out); out.push(node.key); inOrder(node.right, out); }
  return out;
}

let root: TreeNode | null = null;
for (const k of [50, 30, 70, 20, 40]) root = insert(root, k);
console.log(inOrder(root)); // [20, 30, 40, 50, 70]
```

```python
import bisect

keys = [20, 30, 40, 50, 70]           # for read-heavy data, a sorted list can replace a BST
print(bisect.bisect_right(keys, 35))  # 2: two keys are <= 35, found in O(log n)
```

> **Difference:** **Binary tree vs binary search tree.** A binary tree only limits each node to two children. A binary search tree adds an ordering rule: everything in the left subtree is smaller and everything in the right subtree is larger. Only the BST lets you search by halving. Interviewers often ask you to check whether a binary tree is a valid BST, which needs a min and max bound passed down, not just a comparison with each child.

> **In one line:** A BST is a sorted structure you can search by halving, but only while it stays balanced.

Full detail: Chapter 6, section 6.11.

## 45.9 Balanced trees and B-trees

- **Self-balancing** trees fix their shape after every insert and delete, so height stays O(log n).
- **AVL trees** keep the two subtree heights of every node within 1 of each other. They are strictly balanced, so lookups are slightly faster.
- **Red-black trees** use node colours and looser rules. They do fewer rotations on writes, which is why many standard libraries use them, including Java's `TreeMap` and the Linux kernel.
- A **B-tree** is a wide, shallow balanced tree. Each node fills one disk **page** and holds hundreds of keys, so a table with millions of rows needs only 3 or 4 page reads per lookup.
- A **B+ tree** keeps all rows (or row pointers) in the leaves and links the leaves together, which makes range scans fast. PostgreSQL's default index is a B-tree of this family.

| Structure | Height for 1,000,000 keys | Best for |
|---|---|---|
| Plain BST, sorted input | 1,000,000 | Nothing: avoid |
| AVL or red-black tree | about 20 to 40 | Sorted data in memory |
| B-tree, 200 keys per node | about 3 | Indexes on disk |

```sql
-- A B-tree index serves equality, ranges and ORDER BY on the same column.
CREATE INDEX idx_orders_created_at ON orders (created_at);
SELECT id, total FROM orders
WHERE created_at >= now() - interval '7 days' ORDER BY created_at DESC LIMIT 20;
```

```python
# pip install sortedcontainers
# A sorted map in Python: keys stay ordered, so ranges are cheap.
from sortedcontainers import SortedDict

slots = SortedDict({"09:00": "Dr Amna", "09:30": "Dr Bilal", "11:00": "Dr Amna"})
print(list(slots.irange("09:15", "10:59")))  # ['09:30']
```

> **From the past:** In 1990 **William Pugh** published "Skip Lists: A Probabilistic Alternative to Balanced Trees" in Communications of the ACM. A skip list is a sorted linked list with extra "express lane" levels chosen by coin flips. It gives O(log n) expected search without any rotations, and it is much simpler to write than a red-black tree. Redis later built its sorted sets on a skip list plus a hash table. The lesson: a simpler structure with the same expected cost can be the better engineering choice.

> **Difference:** **B-tree index vs hash index.** A hash index can only answer "equals this value". A B-tree keeps keys sorted, so it also answers `<`, `>`, `BETWEEN`, `ORDER BY` and prefix `LIKE 'abc%'`. That is why B-tree is the default in PostgreSQL and MySQL, and hash indexes are a rare special case.

> **Looking ahead:** In 2018 researchers led by **Tim Kraska** published "The Case for Learned Index Structures", which replaces parts of a B-tree with a small model that predicts where a key is stored. Research has continued since. Expect such ideas to appear inside some databases, while the B-tree stays the default for years. Understanding exactly why B-trees are fast is what lets you judge these claims.

> **Common mistake:** Expecting a JavaScript `Map` or a Python `dict` to be sorted. They keep insertion order, not key order. If you need keys in sorted order with fast inserts, use a sorted structure (`SortedDict` in Python, `SplayTreeMap` in Dart) or sort once when you read.

Full detail: Chapter 6, section 6.12.

## 45.10 Tries

- A **trie** (prefix tree) stores strings one character per level. Words that share a prefix share the same path from the root.
- Insert and exact search cost O(L), where L is the length of the word, whatever the number of words.
- **Prefix search** walks to the prefix node in O(prefix length) and then collects the words below it.
- Tries use more memory than a hash set, because every node has its own map of children.
- Uses: autocomplete, spell checking, IP routing tables (longest prefix match) and word games.

```typescript
class TrieNode {
  children = new Map<string, TrieNode>();
  isWord = false;
}

class Trie {
  private root = new TrieNode();
  insert(word: string): void {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, new TrieNode());
      node = node.children.get(ch)!;
    }
    node.isWord = true;
  }
  hasPrefix(prefix: string): boolean {
    let node: TrieNode | undefined = this.root;
    for (const ch of prefix) {
      node = node.children.get(ch);
      if (!node) return false; // no word continues this way
    }
    return true;
  }
}

const t = new Trie();
["panadol", "pantoprazole", "paracetamol"].forEach((w) => t.insert(w));
console.log(t.hasPrefix("pan"), t.hasPrefix("pex")); // true false
```

```python
def build_trie(words: list[str]) -> dict:
    root: dict = {}
    for word in words:
        node = root
        for ch in word:
            node = node.setdefault(ch, {})  # create the child if missing
        node["$"] = True                    # "$" marks the end of a word
    return root

trie = build_trie(["math 101", "maths lab", "marketing"])
print("t" in trie["m"]["a"])  # True: some word starts with "mat"
```

> **From the past:** In 1968 **Donald R. Morrison** published **PATRICIA** ("Practical Algorithm To Retrieve Information Coded in Alphanumeric") in the Journal of the ACM. A plain trie wastes nodes on long chains where each node has only one child. PATRICIA skips those chains and stores only the points where words branch, which saves a lot of memory. Compressed tries of this kind, often called **radix trees**, later became a common way to store network routing tables, where a router must find the longest matching address prefix for every packet.

> **Real-world example:** A university **LMS** could load all course names and codes into a trie when the server starts. As a student types "mat", the search box shows "Mathematics I", "Mathematics II" and "Maths Lab" instantly, with no database query per key press. For tens of thousands of courses that is cheap. For millions of items, PostgreSQL `pg_trgm` or a search engine (Chapter 37) is the better tool.

Full detail: Chapter 6, section 6.13.

## 45.11 Heaps and priority queues

- A **priority queue** always gives you the smallest (or most urgent) item next. A **binary heap** is the usual way to build one.
- A binary heap is a complete binary tree stored in an array. In a **min-heap** every parent is no larger than its children, so the minimum sits at index 0.
- For the node at index `i`, the children are at `2i + 1` and `2i + 2`, and the parent is at `(i - 1) // 2`.
- `push` adds at the end and **sifts up**. `pop` moves the last item to the root and **sifts down**. Both are O(log n). Building a heap from n items (heapify) is O(n).
- **Top-k** of a huge list: keep a min-heap of size k. Cost is O(n log k) instead of O(n log n) for a full sort.
- A heap is not sorted. Only the root is guaranteed. Searching for any other item is O(n).

| Operation | Cost | Python `heapq` |
|---|---|---|
| Peek min | O(1) | `h[0]` |
| Push | O(log n) | `heapq.heappush(h, x)` |
| Pop min | O(log n) | `heapq.heappop(h)` |
| Build from list | O(n) | `heapq.heapify(a)` |
| k smallest or largest | O(n log k) | `heapq.nsmallest(k, a)`, `heapq.nlargest(k, a)` |

```typescript
// Minimal min-heap; TypeScript has no built-in priority queue.
class MinHeap<T> {
  private a: T[] = [];
  constructor(private less: (x: T, y: T) => boolean) {}
  push(x: T): void {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]]; // sift up
      i = p;
    }
  }
  pop(): T | undefined {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length === 0 || last === undefined) return top;
    a[0] = last;
    for (let i = 0, m = 0; ; i = m) {
      const l = 2 * i + 1, r = l + 1;
      if (l < a.length && this.less(a[l], a[m])) m = l;
      if (r < a.length && this.less(a[r], a[m])) m = r;
      if (m === i) break;
      [a[i], a[m]] = [a[m], a[i]]; // sift down
    }
    return top;
  }
}

const triage = new MinHeap<{ name: string; level: number }>((x, y) => x.level < y.level);
triage.push({ name: "sprained wrist", level: 4 });
triage.push({ name: "chest pain", level: 1 });
console.log(triage.pop()?.name); // chest pain
```

```python
import heapq
import itertools

counter = itertools.count()  # tie-breaker keeps arrival order for equal priority
queue: list[tuple[int, int, str]] = []
heapq.heappush(queue, (4, next(counter), "sprained wrist"))
heapq.heappush(queue, (1, next(counter), "chest pain"))
heapq.heappush(queue, (1, next(counter), "breathing difficulty"))
print([heapq.heappop(queue)[2] for _ in range(3)])
# ['chest pain', 'breathing difficulty', 'sprained wrist']
```

> **Real-world example:** A **hospital** emergency system could put waiting patients in a min-heap keyed by triage level, then by arrival time. The doctor's screen always shows the most urgent patient at the top, in O(log n) per change. A plain queue would serve a sprained wrist before a heart attack that arrived later.

> **Common mistake:** Pushing objects that cannot be compared into Python's `heapq`. If two entries have the same priority, Python compares the next tuple field, and comparing two dicts raises `TypeError`. Add a counter as the second field, as in the example above. For a max-heap in Python, push negative priorities.

Full detail: Chapter 6, section 6.14.

## 45.12 Graphs

- A **graph** is a set of **vertices** (nodes) joined by **edges**. Trees are a special case: connected graphs with no cycles.
- Edges can be **directed** (follows, one-way roads) or **undirected** (friendship), and **weighted** (distance, time, cost) or unweighted.
- An **adjacency list** stores each vertex's neighbours. Space is O(V + E), and it suits **sparse** graphs, which most real graphs are.
- An **adjacency matrix** is a V × V grid. It checks an edge in O(1) but needs O(V²) space even when there are few edges.
- **BFS** (queue) finds shortest paths by edge count. **DFS** (stack or recursion) explores deeply and finds cycles and connected parts. Both are O(V + E). Always keep a **visited** set.

| Representation | Space | Check edge u–v | List neighbours of u | Best for |
|---|---|---|---|---|
| Adjacency matrix | O(V²) | O(1) | O(V) | Small, dense graphs |

```typescript
type Graph = Map<string, string[]>;

// Breadth-first search: fewest hops from start to every reachable vertex.
function hops(graph: Graph, start: string): Map<string, number> {
  const dist = new Map<string, number>([[start, 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) { // head index: no shift()
    const v = queue[head];
    for (const n of graph.get(v) ?? []) {
      if (!dist.has(n)) { dist.set(n, dist.get(v)! + 1); queue.push(n); }
    }
  }
  return dist;
}

const roads: Graph = new Map([
  ["A", ["B", "C"]], ["B", ["D"]], ["C", ["D"]], ["D", []],
]);
console.log(hops(roads, "A")); // Map(4) { 'A' => 0, 'B' => 1, 'C' => 1, 'D' => 2 }
```

```python
def reachable(graph: dict[str, list[str]], start: str) -> set[str]:
    # Iterative DFS with an explicit stack and a visited set.
    seen, stack = {start}, [start]
    while stack:
        for n in graph.get(stack.pop(), []):
            if n not in seen:
                seen.add(n)
                stack.append(n)
    return seen

print(sorted(reachable({"A": ["B"], "B": ["C"], "C": ["A"], "D": []}, "A")))  # ['A', 'B', 'C']
```

> **Difference:** **BFS vs DFS.** BFS uses a queue and visits vertices in rings of distance, so it gives shortest paths in unweighted graphs, such as "friends within 2 hops". DFS uses a stack and goes as deep as possible first, so it suits cycle detection, topological sort and exploring every path. For weighted shortest paths, use Dijkstra's algorithm with a heap (Chapter 7).

> **Looking ahead:** Vector databases and pgvector already use **HNSW**, a layered graph of nearest neighbours, to search millions of embeddings quickly (Volume 2, Chapter 7). As more apps add AI search, expect graph-based indexes to become as common as B-trees in everyday systems, and expect interview questions on them. Learn adjacency lists, greedy graph search and the speed versus accuracy trade-off now.

Full detail: Chapter 6, section 6.15.

## 45.13 Spatial structures

- "Find everything near this point" is slow if you compute the distance to every point. Spatial structures first filter by area, then check the exact distance only for nearby candidates.
- Use the **Haversine** formula for distance on the Earth. Latitude and longitude are not flat x and y coordinates.
- A **grid** (spatial hashing) maps each point to a cell. To search, look in the cell and its neighbours.
- A **geohash** turns a location into a string where a shared prefix means a nearby area. Edges between cells need neighbour checks.
- **Quadtrees** split dense areas into four smaller squares. **R-trees** group shapes in bounding boxes. PostGIS builds an R-tree-like **GiST** index.
- For data in PostgreSQL, use a PostGIS `geography` column, a GiST index and `ST_DWithin`.

```sql
-- PostGIS: donors within 10 km, served by a GiST index.
CREATE INDEX idx_donors_location ON donors USING GIST (location);

SELECT id, name
FROM donors
WHERE ST_DWithin(location, ST_MakePoint(74.3436, 31.5497)::geography, 10000)
LIMIT 50;
```

```python
from math import asin, cos, radians, sin, sqrt

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return 2 * 6371 * asin(sqrt(a))  # 6371 km is the Earth's mean radius

print(round(haversine_km(31.5497, 74.3436, 31.4504, 73.1350)))  # 115 (Lahore to Faisalabad)
```

> **Real-world example:** A ride-hailing app like **Careem** could keep every free driver in an in-memory grid keyed by cell. When a rider asks for a car, the matching service reads the rider's cell and its eight neighbours, computes the Haversine distance for those few drivers, and takes the nearest five with a small heap. Location updates only move a driver from one cell set to another, which is O(1).

> **Common mistake:** Putting longitude and latitude in the wrong order. `ST_MakePoint` takes longitude first (x, then y), while most people say "lat, long". Swapped values can place Lahore in the ocean and still run without an error. Name your variables `lng` and `lat` and check one known point on a map.

Full detail: Chapter 6, section 6.16.

## 45.14 Choosing the right structure

- Start from the operation you do most often, then pick the structure that makes it cheap.
- If the data lives in a database, the right structure is usually an **index** plus a good query, not loading rows into memory.
- Prefer the built-ins. Write your own only when the language has none (a heap or queue in TypeScript).
- For small n, such as under a hundred items, simple arrays usually win. Measure before you optimise.

The decision diagram below and the cheat sheet that follows map each common need to a structure.

```text
Which structure? Ask what you do most often.

  by position ............ array          by key ............... hash map
  seen before? ........... set            newest first ......... stack
  oldest first ........... queue          most urgent .......... heap
  sorted + ranges ........ balanced tree  on disk .............. B-tree
  prefix ................. trie           relationships ........ graph
  near a point ........... spatial index  evict oldest use ..... LRU
```

> **Real-world example:** **BloodBridge** combines several structures for one request. PostGIS with a GiST index finds donors within 10 km. A `Set` of donor ids removes anyone already notified. A heap keeps the nearest eligible donors who are past the 90-day cooldown. A queue sends the FCM notifications in batches.

> **In one line:** Choose the structure that makes your most frequent operation cheap, and let database indexes handle data that lives in the database.

Full detail: Chapter 6, sections 6.17 and 6.18.

## Data structures cheat sheet

| Structure | Key cost | TypeScript | Python | Classic use |
|---|---|---|---|---|
| Queue | enqueue/dequeue O(1) | head index or ring | `deque` · `popleft` | Jobs, BFS |
| Circular buffer | O(1), fixed memory | write one | `deque(maxlen=n)` | Last N GPS points |
| Hash map | O(1) avg | `Map` | `dict` | Lookup by id, counting |
| Hash set | O(1) avg | `Set` | `set` | Dedupe, "seen?" |
| LRU cache | get/put O(1) | `Map` delete + set | `lru_cache` | Paid API results |
| Bloom filter | O(k), tiny memory | write one | write one | Skip impossible lookups |
| Balanced BST | O(log n) | none built in | `SortedDict` | Sorted map, ranges |
| B-tree | 3 to 4 page reads | `CREATE INDEX` | `CREATE INDEX` | Database indexes |
| Binary heap | push/pop O(log n) | write one | `heapq` | Priority, top-k |
| Graph | BFS/DFS O(V + E) | `Map<V, V[]>` | `dict[V, list]` | Routes, networks |

*amortised

## Chapter summary

- Big-O describes growth. Aim for O(1) or O(log n) on the hot path and remove accidental O(n²) loops with a `Map` or `Set`.
- Dynamic arrays give O(1) indexing and amortised O(1) appends. Front and middle changes are O(n).
- Stacks are LIFO, queues are FIFO, deques work at both ends, and circular buffers keep the last N items.
- Hash tables give O(1) average lookups with no key order. Collisions, load factor and resizing explain the worst case.
- Sets give O(1) membership. Bloom filters trade a small false-positive rate for very little memory.
- BSTs are O(log n) only when balanced. AVL and red-black trees stay balanced. B-trees are the shallow, wide trees behind database indexes.
- Binary heaps give O(log n) priority queues and O(n log k) top-k.
- Graphs are stored as adjacency lists in most apps. BFS and DFS are O(V + E) with a visited set.
- Spatial indexes filter by area and then check exact distance. Use PostGIS GiST with `ST_DWithin` for data in PostgreSQL.

## Key terms

| Term | Simple meaning |
|---|---|
| Big-O | How the cost grows as the input grows |
| Dynamic array | An array that grows by copying into a bigger block |
| Linked list | Nodes connected by pointers |
| Circular buffer | A fixed-size array whose ends wrap around |
| Hash function | Turns a key into a number that picks a bucket |
| Collision | Two keys that land in the same bucket |
| Load factor | Items divided by buckets; too high triggers a resize |
| LRU cache | A fixed-size cache that drops the least recently used item |
| Bloom filter | Bits that say "definitely not" or "probably yes" |
| Binary search tree | Left smaller, right larger, searched by halving |
| Red-black tree | A self-balancing BST used by many standard libraries |
| B-tree | A wide, shallow balanced tree with one node per disk page |
| Trie | A tree of characters for prefix search |
| Binary heap | An array-stored tree with the smallest item at the root |
| Adjacency list | Each vertex stores a list of its neighbours |
| Spatial index | A structure that finds items by location quickly |

## Exercises

1. Without running it, give the Big-O of `items.filter(x => other.includes(x))`. Rewrite it in TypeScript so it is O(n + m).
2. Write a function that returns the first non-repeating character of a string in O(n), in both TypeScript and Python.
3. Implement a `RingBuffer<T>` class in TypeScript with `push`, `toArray` and a fixed capacity. Test it with 7 pushes into a buffer of size 5.
4. Write `isValidBST(root)` in Python using min and max bounds. Build one tree where checking only the children gives the wrong answer.
5. Extend the trie from section 45.10 with `startsWith(prefix, limit)` that returns up to `limit` words, and test it with 20 medicine names.
6. Use `heapq.nlargest` to find the 3 highest-spending customers in a list of 1,000,000 random orders. Then do it with a size-3 min-heap by hand.
7. Model five cities and their roads as an adjacency list. Use BFS to find the fewest hops between two cities, and DFS to check whether the graph has a cycle.
8. Create a PostGIS table of 10,000 random points around Lahore. Run a 5 km `ST_DWithin` query with `EXPLAIN ANALYZE` before and after adding a GiST index, and compare the plans.

## Interview questions

> **Interview:** What is amortised O(1), and where does it appear?

Amortised O(1) means that the average cost per operation over a long sequence is constant, even though a few single operations are expensive. A dynamic array is the standard example. Most appends write into spare capacity, and when the array is full it copies everything into a block about twice as large. Because capacity doubles, the total copying for n appends is less than 2n, so the average is O(1). Hash tables behave the same way when they resize.

> **Interview:** How does a hash table handle collisions, and what is its worst case?

A collision happens when two keys map to the same bucket. With chaining, each bucket holds a small list and lookups scan it. With open addressing, the table probes other slots in a fixed pattern until it finds the key or an empty slot. The table resizes when the load factor passes a limit, which keeps chains short and the average cost O(1). If many keys collide, through a weak hash or a deliberate attack, a lookup degrades to O(n). Defences include randomised hash seeds and tree buckets like Java 8's `HashMap`.

> **Interview:** What is the difference between a set and a Bloom filter?

A set stores the actual values, so it answers membership exactly and lets you list and remove items, but its memory grows with the data. A Bloom filter stores only bits set by k hash functions. It can say "definitely not present" or "probably present", so it has false positives but never false negatives. It uses far less memory, and a basic one cannot remove items. I use a Bloom filter in front of a slow store to skip lookups that cannot succeed, and I confirm every "yes" in the real store.

> **Interview:** When does a binary search tree become slow, and how do you prevent it?

A plain BST's cost is its height. If keys arrive in sorted order, each new key goes to the right of the last one and the tree becomes a chain of height n, so search, insert and delete become O(n). Self-balancing trees such as AVL and red-black trees rotate nodes after changes to keep the height O(log n). In practice I use the language's sorted map or a database index rather than writing my own balanced tree.

> **Interview:** Why do databases use B-trees and not binary search trees or hash tables?

Database data lives in disk pages, and the cost of a lookup is mostly the number of pages read. A B-tree node fills a whole page and holds hundreds of keys, so even a table with hundreds of millions of rows needs only three or four page reads, and the top levels usually sit in memory. The keys are sorted, so the same index serves equality, ranges, `ORDER BY` and prefix matches. A hash index only handles equality, and a binary tree would be far too deep.

> **Interview:** How would you find the 10 largest values in a stream of a billion numbers?

I would keep a min-heap of size 10. For each number, if the heap has fewer than 10 items I push it. Otherwise, if the number is larger than the heap's minimum, I replace the minimum. The heap always holds the 10 largest values seen so far. Each step is O(log 10), so the whole stream is O(n) in practice and memory is O(10). Sorting would need O(n log n) time and all the data in memory.

> **Interview:** Explain how a trie supports autocomplete, and its trade-offs.

A trie stores one character per level, so all words with the same prefix share a path. To autocomplete, I walk down the prefix in O(prefix length) and then collect the words below that node, usually stopping after a limit. The cost does not depend on the total number of words. The trade-off is memory, because every node has its own children map. For large or fuzzy search I would use PostgreSQL `pg_trgm` or a search engine instead.

> **Interview:** Adjacency list or adjacency matrix: which do you choose?

It depends on density. An adjacency list uses O(V + E) space and lists a vertex's neighbours in O(degree), which suits sparse graphs such as road networks or social graphs. An adjacency matrix uses O(V²) space and checks a single edge in O(1), which only pays off for small or dense graphs. Most real graphs are sparse, so I default to adjacency lists, for example a `Map` from id to a list or set of neighbour ids.

> **Interview:** How would you design an LRU cache with O(1) `get` and `put`?

I combine a hash map from key to node with a doubly linked list ordered from most to least recently used. `get` finds the node through the map and moves it to the front by relinking pointers, which is O(1). `put` updates or inserts at the front. If the size passes capacity, I remove the tail node and delete its key from the map. In JavaScript a `Map` already keeps insertion order, so deleting and re-setting a key gives the same behaviour in a few lines.

> **Interview:** How would you find all drivers within 3 km of a rider efficiently?

I would not compute the distance to every driver. For live driver positions in memory I would use a grid or geohash: put each driver in a cell, look in the rider's cell and its neighbours, then compute the exact Haversine distance for those few candidates and pick the nearest with a small heap. For data stored in PostgreSQL I would use a PostGIS `geography` column with a GiST index and `ST_DWithin`, which filters with the index and then checks exact distances.
