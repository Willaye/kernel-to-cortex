# Chapter 7: Algorithms and Complexity

Most of the code you write at work is not "algorithm code". It is controllers, forms, queries and widgets. Yet the same small set of ideas decides whether that everyday code is fast or slow. A donor search that loops over every donor inside another loop over every request works perfectly with 50 test rows and freezes the server with 50,000 real ones. A list that is sorted with the wrong comparison shows "100" before "9". A screen that recalculates everything on every keystroke feels laggy on a cheap Android phone. None of these are exotic problems. They are algorithm problems hiding inside normal features.

Algorithms are also the language of technical interviews. Almost every company, from a local software house to a large product company, asks you to solve a small problem on a whiteboard or in a shared editor and explain how fast your solution is. The interviewer is not checking whether you have memorised answers. They are checking whether you can break a problem down, choose a sensible approach, write correct code and reason about its cost out loud.

This chapter builds both skills. We start with what "fast" even means and how to measure it with Big-O notation. Then we work through recursion, searching, sorting, the common problem-solving patterns, dynamic programming and graph algorithms, with every example in TypeScript (and Dart, Python or SQL where it helps). We finish with a step-by-step method for interviews, thirteen classic interview problems solved in full, and a realistic BloodBridge "nearest compatible donors" feature that uses many of the ideas together. Chapter 6 (Data Structures) introduced the containers; this chapter is about what you do with them.

**What you will learn in this chapter**

- What an algorithm is, and what makes one correct and efficient
- Big-O, Big-Θ and Big-Ω, time and space complexity, best, average, worst and amortised cases
- How to read the complexity of real code, including hidden costs
- The common complexity classes, with real numbers for real input sizes
- Recursion, the call stack, and when to prefer iteration
- Linear search, binary search and its useful variations
- Bubble, selection, insertion, merge, quick, heap, counting and radix sort; stability; what the built-in sorts of JavaScript, Dart, Python and PostgreSQL actually do
- Problem-solving patterns: two pointers, sliding window, prefix sums and hashing
- Divide and conquer, greedy algorithms and backtracking
- Dynamic programming: memoisation, tabulation and the classic problems
- Graph algorithms: BFS, DFS, topological sort, Dijkstra, the idea of A*, and union-find
- Distance on the Earth with the Haversine formula, for BloodBridge's 10 km radius
- String algorithm basics, including edit distance for fuzzy search
- A repeatable method for coding interviews, and thirteen classic problems solved in TypeScript

> **Analogy:** Throughout this chapter, picture **the paper register at a city blood bank**. It holds thousands of donor entries. A clerk who reads every page to find one donor is doing a *linear search*. A clerk who keeps the register sorted by name and opens it in the middle is doing a *binary search*. How the register is kept sorted is a *sorting algorithm*. How long the clerk takes as the register grows from one book to a whole shelf is *complexity*. We will come back to this clerk often.

## 7.1 What an algorithm is

An **algorithm** is a finite, exact list of steps that turns an input into an output. A recipe is an algorithm for food. Long division is an algorithm you learned at school. `Array.prototype.sort` is an algorithm someone wrote so you do not have to.

> **The problem it solved:** The word comes from **Muhammad ibn Musa al-Khwarizmi**, a ninth-century mathematician in Baghdad whose book on calculating with Hindu-Arabic numerals was translated into Latin; his name became "algorism" and later "algorithm". For a thousand years algorithms were procedures for people. When electronic computers arrived in the 1940s and 1950s, programmers found that two programs solving the same problem could differ by hours of machine time, and machine time was very expensive. They needed a way to compare methods *before* running them, independent of any particular machine. **Donald Knuth's** *The Art of Computer Programming* (first volume 1968) turned the analysis of algorithms into a discipline of its own, and the Big-O notation you will learn in this chapter became its everyday language.

A good algorithm has these properties:

| Property | Meaning | Example of breaking it |
|---|---|---|
| **Input** | It takes zero or more defined inputs | A function that reads a global variable nobody set |
| **Output** | It produces at least one result | A search that never reports "not found" |
| **Definite** | Every step is exact, with no guessing | "Sort the donors sensibly" |
| **Finite** | It always stops | A `while` loop whose condition never becomes false |
| **Correct** | It gives the right output for **every** valid input | A search that fails when the list is empty |
| **Efficient** | It does not waste time or memory | Comparing every pair when one pass would do |

> **Difference:** **algorithm vs program.** An algorithm is the *idea*: "keep the list sorted and always look at the middle". A program is one *implementation* of that idea in a real language, with real types, edge cases and bugs. The same binary search algorithm can be written in TypeScript, Dart, Python or SQL. When you analyse complexity, you analyse the algorithm; when you debug, you debug the program.

### Correctness first

A fast wrong answer is worthless. Before you think about speed, check the edge cases that break most algorithms:

- The empty input: `[]`, `""`, `null`.
- One element.
- Two elements (many off-by-one bugs appear here).
- All elements equal; duplicates.
- Already sorted; sorted in reverse.
- Negative numbers, zero, very large numbers.
- The answer at the very first or very last position, or not present at all.

> **Key idea:** A useful way to prove a loop correct is a **loop invariant**: a statement that is true before the loop starts, stays true after every iteration, and gives you the answer when the loop ends. For binary search the invariant is "if the target exists, it is between `lo` and `hi`". You will see it in section 7.8.

> **In one line:** An algorithm is an exact, finite recipe from input to output; it must first be correct, then efficient.

## 7.2 Measuring cost: why we count steps, not seconds

Suppose you time a function and it takes 12 ms. That number depends on your laptop, the Node.js version, what else was running, whether the JIT had warmed up (Chapter 1), and the exact input. It tells you very little about what happens when the input is a thousand times bigger.

Instead, we ask a different question: **how does the amount of work grow as the input grows?** We call the size of the input **n**: the number of donors, the length of a string, the number of nodes in a graph. Then we count the basic steps (comparisons, additions, array reads) as a function of n.

```typescript
// How many steps for n donors?
function countO(donors: { group: string }[]): number {
  let count = 0;                       // 1 step
  for (const d of donors) {            // the loop body runs n times
    if (d.group === "O+") count++;     // about 2 steps each time
  }
  return count;                        // 1 step
}
// Total ≈ 2n + 2 steps
```

When n is 10, that is 22 steps. When n is 1,000,000, it is 2,000,002 steps. The `+ 2` stops mattering almost immediately, and the `2×` depends on how you count "a step". What matters is that the work grows **in direct proportion to n**. Double the donors, double the work. That shape is what complexity notation captures.

> **Analogy:** The blood bank clerk reads one entry per second. Whether she is a fast reader (0.5 s per entry) or a slow one (2 s per entry) changes the answer by a fixed factor. What really matters is that reading the whole register takes time *proportional to its size*. Give her a register ten times thicker, and she takes ten times longer, whatever her speed.

> **In one line:** Complexity describes how work grows with input size, not how many milliseconds one run took.

> **Looking ahead:** For decades processors have become faster much more quickly than main memory has, and that gap is still growing. Big-O counts steps as if every step cost the same, but on real hardware reading data that is already in the CPU cache is far cheaper than fetching it from memory. Expect more of the performance work you see in databases, runtimes and AI libraries to be about memory layout: arrays instead of linked structures, data packed close together, and work done in batches. Big-O will still be the first question, and memory access will often be the second. What to learn now: understand why an array scan beats a linked list scan with the same complexity, and always measure with a profiler before you trust a guess.

## 7.3 Big-O, Big-Θ and Big-Ω

> **The problem it solved:** Mathematicians needed a short way to say "this function grows roughly like that one" while ignoring details. **Paul Bachmann** introduced the O symbol in 1894 in a book on number theory, and **Edmund Landau** made it popular, which is why it is sometimes called Landau notation. Computer scientists used it loosely for decades, often writing O when they meant something stricter. In 1976 **Donald Knuth** published a short paper arguing for three separate symbols, O, Ω and Θ, with exact meanings. Those are the meanings used today.

### Big-O: an upper bound

**f(n) is O(g(n))** means: for large enough n, f(n) is at most some constant times g(n). In plain words, "it grows **no faster than** g(n)".

Two rules make Big-O easy in practice:

1. **Drop constant factors.** 2n, 5n and n/3 are all O(n).
2. **Keep only the fastest-growing term.** n² + 100n + 5000 is O(n²), because for large n the n² term dominates everything else.

```text
f(n) = 3n² + 20n + 100

  n          3n²            20n        100      share of 3n²
  10         300            200        100      50%
  100        30,000         2,000      100      93%
  10,000     300,000,000    200,000    100      99.9%

For large n only the n² term matters, so f(n) is O(n²).
```

### Big-Ω and Big-Θ

| Notation | Read as | Meaning | Everyday phrase |
|---|---|---|---|
| **O(g(n))** | "Big-O of g" | Grows no faster than g (upper bound) | "at most" |
| **Ω(g(n))** | "Big-Omega of g" | Grows no slower than g (lower bound) | "at least" |
| **Θ(g(n))** | "Big-Theta of g" | Grows exactly like g, within constant factors (both bounds) | "exactly, roughly" |

Linear search is O(n): it never needs more than n comparisons. It is also Ω(1): if the target is first, one comparison is enough. Summing an array is Θ(n): you must touch every element, no more and no less.

> **Difference:** **Big-O vs Big-Θ vs Big-Ω.** Big-O is a ceiling ("no worse than"), Big-Ω is a floor ("no better than") and Big-Θ is both at once ("exactly this growth"). Strictly, a linear algorithm is also O(n²), because n² is a valid (loose) ceiling. In industry and interviews, people say "Big-O" but mean the **tightest** bound, which is really Θ. Follow that convention, but know the difference if an interviewer asks.

> **Common mistake:** Thinking O(n) code is always faster than O(n²) code. Big-O describes growth for **large** n and hides constants. For 10 items, an O(n²) insertion sort can beat an O(n log n) merge sort because it has no recursion or extra arrays. This is exactly why real sort implementations switch to insertion sort for small pieces (section 7.9). Use Big-O to choose for large inputs, and measure for small ones.

> **In one line:** Big-O is an upper bound on growth; Θ is the exact growth; Ω is a lower bound; in practice "Big-O" means the tightest bound.

## 7.4 Time, space, and which case you are measuring

### Time complexity and space complexity

**Time complexity** counts steps. **Space complexity** counts extra memory the algorithm needs *beyond its input*, often called **auxiliary space**.

```typescript
// O(n) time, O(1) extra space: a few variables, whatever n is
function sum(values: number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

// O(n) time, O(n) extra space: builds a new array as big as the input
function doubled(values: number[]): number[] {
  return values.map((v) => v * 2);
}
```

> **Difference:** **time vs space complexity.** Time is how many steps the algorithm takes; space is how much extra memory it holds at its peak. They often trade against each other: a `Set` of seen IDs uses O(n) memory to turn an O(n²) duplicate check into O(n) time. On a server with plenty of RAM, trading memory for speed is usually right. On a low-end phone, or with millions of items, memory can be the real limit.

Recursion uses space too: every active call keeps a stack frame (Chapter 1). A recursive function that goes n levels deep uses O(n) stack space even if it creates no arrays.

### Best, average and worst case

The same algorithm can do different amounts of work on different inputs of the same size.

| Case | Meaning | Linear search for a donor |
|---|---|---|
| **Best case** | The luckiest input | The donor is first: 1 comparison, O(1) |
| **Average case** | The expected work over typical inputs | About n/2 comparisons, O(n) |
| **Worst case** | The unluckiest input | The donor is last or missing: n comparisons, O(n) |

When people quote one number, it is usually the **worst case**, because that is the guarantee you can rely on when a server is under load. The best case is rarely useful: almost every algorithm is fast on some lucky input.

> **Real-world example:** Quicksort is O(n log n) on average but O(n²) in its worst case. Early quicksort implementations that always picked the first element as the pivot hit that worst case on input that was **already sorted**, which is extremely common in real data (a list of donors already ordered by ID). Production sorts protect themselves with random or median-of-three pivots, or switch to heap sort when recursion gets too deep. When a BloodBridge endpoint is slow only for "some" requests, ask what is special about those inputs: you may be hitting a worst case.

### Amortised complexity

Some operations are usually cheap and occasionally expensive. **Amortised** analysis spreads the occasional expensive cost over all the cheap operations to give an honest average *per operation over a long sequence*, with no assumptions about random input.

The classic example is adding to a dynamic array (`push` in JavaScript, `add` in Dart, `append` in Python). Chapter 6 showed that the array has spare capacity. Most pushes just write into the next free slot: O(1). When the array is full, it allocates a bigger block (typically about 1.5 to 2 times bigger) and copies everything: O(n) for that one push.

```text
Capacity doubles: 1 → 2 → 4 → 8 → 16

push #   copies needed
1        0
2        1        (grow 1 → 2)
3        2        (grow 2 → 4)
4        0
5        4        (grow 4 → 8)
6–8      0
9        8        (grow 8 → 16)

Total copies for n pushes ≤ 1 + 2 + 4 + ... + n/2 < n
So n pushes cost O(n) in total: O(1) amortised per push.
```

> **Difference:** **average case vs amortised.** *Average case* is about **inputs**: on typical random input, how much work does one run take? It can be unlucky. *Amortised* is about **sequences of operations**: over any long series of pushes, the total cost divided by the number of pushes is O(1), guaranteed, even though one push in that series may be slow. A hash table lookup is O(1) on *average*; an array push is O(1) *amortised*.

> **In one line:** Quote the worst case unless told otherwise, count memory as well as time, and use amortised cost for operations that are cheap except now and then.

## 7.5 The common complexity classes, with real numbers

Almost every algorithm you meet falls into one of a few classes. The table below shows roughly how many steps each needs, and a rough time assuming about 100 million simple steps per second, a reasonable ballpark for a loop in Node.js, Dart or compiled code. Python is often 10 to 50 times slower for pure loops.

| Class | Name | n = 10 | n = 1,000 | n = 1,000,000 | Typical example |
|---|---|---|---|---|---|
| O(1) | Constant | 1 | 1 | 1 | Read `arr[i]`, `Map.get`, push to a stack |
| O(log n) | Logarithmic | 3 | 10 | 20 | Binary search, B-tree index lookup |
| O(n) | Linear | 10 | 1,000 | 10⁶ (≈ 10 ms) | One loop over the data, linear search |
| O(n log n) | Linearithmic | 33 | 10,000 | 2×10⁷ (≈ 0.2 s) | Merge sort, built-in sorts |
| O(n²) | Quadratic | 100 | 10⁶ (≈ 10 ms) | 10¹² (≈ 3 hours) | Nested loops over the same data |
| O(n³) | Cubic | 1,000 | 10⁹ (≈ 10 s) | 10¹⁸ (≈ 300 years) | Triple nested loops, naive matrix multiply |
| O(2ⁿ) | Exponential | 1,024 | 10³⁰¹ (never) | never | Trying every subset |
| O(n!) | Factorial | 3,628,800 | never | never | Trying every ordering |

Read the O(n²) row again. Code that is instant on 1,000 test rows takes **hours** on a million production rows. This is the single most common performance disaster in real apps.

A second view helps in interviews: roughly how large can n be if the algorithm must finish in about one second?

| Complexity | Largest practical n in ~1 second |
|---|---|
| O(n!) | about 10 to 11 |
| O(2ⁿ) | about 25 to 27 |
| O(n³) | about 500 |
| O(n²) | about 10,000 |
| O(n log n) | about 5,000,000 |
| O(n) | about 100,000,000 |
| O(log n), O(1) | practically unlimited |

> **Tip:** Interview problems often state limits such as "1 ≤ n ≤ 10⁵". Use this table backwards. With n up to 10⁵, an O(n²) solution needs 10¹⁰ steps and will time out, so the interviewer expects O(n log n) or O(n). With n up to 20, they are inviting an exponential backtracking solution.

### Where log n comes from

A logarithm answers the question: **how many times can you halve n before you reach 1?** log₂(1,000) ≈ 10 and log₂(1,000,000) ≈ 20. Every time an algorithm throws away half of the remaining work in one step, it is O(log n).

> **Analogy:** The clerk's register has 1,000,000 sorted entries. She opens it in the middle, sees she is too far, and ignores the second half. She opens the middle of the first half, and so on. After only 20 openings she has found the entry or proved it is missing. That is why a database index on a million-row table answers in microseconds.

The base of the logarithm does not matter in Big-O, because log₂ n and log₁₀ n differ only by a constant factor. We just write O(log n).

## 7.6 Reading complexity from code

You do not need formal maths to find the complexity of most code. A few rules cover nearly everything.

### The rules

| Code shape | Complexity | Why |
|---|---|---|
| Statements one after another | **Add** them, keep the biggest | O(n) then O(n²) is O(n²) |
| A loop over n items | O(n) × cost of the body | The body runs n times |
| A loop inside a loop, both over n | O(n²) | n × n |
| Loops over **different** inputs | O(n × m) or O(n + m) | Keep both letters; do not call it n² |
| A loop that halves (or doubles) each time | O(log n) | log n iterations |
| A loop over n with an O(log n) body | O(n log n) | Sorting, or n binary searches |
| Recursion | Number of calls × work per call | Draw the call tree |

```typescript
// O(n + m): two separate loops over two different inputs
function printAll(donors: string[], requests: string[]): void {
  for (const d of donors) console.log(d);      // n
  for (const r of requests) console.log(r);    // m
}

// O(n × m): one loop inside the other
function matchAll(donors: string[], requests: string[]): number {
  let matches = 0;
  for (const d of donors) {                    // n times
    for (const r of requests) {                // m times each
      if (d === r) matches++;
    }
  }
  return matches;
}

// O(log n): i doubles every iteration, so the loop runs about log₂ n times
function doublings(n: number): number {
  let steps = 0;
  for (let i = 1; i < n; i *= 2) steps++;
  return steps;                                 // doublings(1_000_000) === 20
}

// O(n²) even though it "looks like" n/2: constants are dropped
function allPairs(ids: number[]): number {
  let pairs = 0;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) pairs++;   // n(n−1)/2 pairs
  }
  return pairs;
}
```

### Hidden costs: the loops you do not see

The most dangerous loops are inside library calls. One innocent line can hide a full pass over the data.

| Operation | Cost | Notes |
|---|---|---|
| `array.includes(x)`, `indexOf`, `find`, `some` | O(n) | Scans from the start |
| `array.slice()`, `[...array]`, `concat` | O(n) | Copies every element |
| `array.shift()`, `unshift()`, `splice(0, 1)` | O(n) | Can move every other element |
| `array.sort()` | O(n log n) | Never "free" |
| `Object.keys(obj)`, `JSON.stringify(obj)` | O(size) | Walks the whole object |
| `str1 + str2` in a loop | Often O(total length) per step | Prefer collecting parts and `join` |
| `set.has(x)`, `map.get(k)` | O(1) average | Hash table (Chapter 6) |
| `arr[i]`, `arr.push(x)`, `arr.pop()` | O(1) (push is amortised) | |
| `await fetch(...)` / a database query | One network round trip | Millions of times slower than a loop step (Chapter 1) |

```typescript
// Looks like one loop. Is actually O(n × m), because includes() is a loop.
const eligibleIds: number[] = [/* thousands of ids */];
const alerted = requests.filter((r) => eligibleIds.includes(r.donorId));

// The fix: build a Set once (O(m)), then each lookup is O(1). Total O(n + m).
const eligibleSet = new Set(eligibleIds);
const alertedFast = requests.filter((r) => eligibleSet.has(r.donorId));
```

> **Try it:** Save this as `bench.ts` and run `npx tsx bench.ts`. On a typical laptop the first version takes over a second and the second takes a few milliseconds for the same answer.

```typescript
const n = 20_000;
const ids = Array.from({ length: n }, (_, i) => i);
const wanted = Array.from({ length: n }, (_, i) => i * 2);

console.time("array.includes (O(n·m))");
let hits1 = 0;
for (const w of wanted) if (ids.includes(w)) hits1++;
console.timeEnd("array.includes (O(n·m))");

console.time("Set.has (O(n + m))");
const idSet = new Set(ids);
let hits2 = 0;
for (const w of wanted) if (idSet.has(w)) hits2++;
console.timeEnd("Set.has (O(n + m))");

console.log(hits1, hits2); // 10000 10000
```

> **Common mistake:** Building an array with `reduce` and spread: `items.reduce((acc, x) => [...acc, x * 2], [])`. Each step copies the whole accumulator, so the total is 1 + 2 + ... + n = O(n²). It is invisible with 100 items and painful with 50,000. Push into one array instead, or just use `map`.

> **Common mistake:** `await` inside a loop for independent work. `for (const id of ids) await prisma.donor.findUnique(...)` makes n sequential database round trips (the N+1 problem from Chapter 1). The loop itself is O(n), but each step costs milliseconds instead of nanoseconds. Load them in one query (`findMany({ where: { id: { in: ids } } })`) or run independent calls together with `Promise.all`.

> **Real-world example:** Imagine the Pillpoint stock search page marks each result as a "favourite pharmacy" with `favourites.includes(pharmacy.id)` inside `results.map(...)`. With 20 favourites nobody notices. A pharmacy chain account with 400 branches makes the page stutter on every keystroke. Converting the favourites to a `Set` once, outside the render loop (and memoising it with `useMemo`, Chapter 16), removed the problem without changing any behaviour.

> **In one line:** Add sequential steps, multiply nested ones, halving gives log n, and always count the loops hidden inside library calls and network calls.

> **Looking ahead:** AI coding assistants already write a large share of everyday code, and they are likely to write even more of it. They produce code that works on small test data but often hides an `includes` inside a loop or a database call inside a `map`. As more code is generated, the valuable skill shifts from typing a loop to reading one and spotting its real cost. Expect code review, by people and by tools, to ask "what happens when n is a million?" more often. What to learn now: practise reading unfamiliar code and stating its time and space complexity, including the hidden loops this section describes.

## 7.7 Recursion and the call stack

### What recursion is

A **recursive** function solves a problem by calling itself on a smaller version of the same problem. Chapter 4 introduced it; here we go deeper.

Every correct recursive function has two parts:

1. A **base case** that answers directly, without recursing.
2. A **recursive case** that makes the problem smaller and calls itself.

```typescript
function factorial(n: number): number {
  if (n <= 1) return 1;            // base case
  return n * factorial(n - 1);     // recursive case: a smaller problem
}
console.log(factorial(5)); // 120
```

### What happens on the call stack

Each call gets its own **stack frame** (Chapter 1) holding its own `n`. The calls pile up until the base case, then the answers flow back down the pile.

```text
factorial(5)
│  waits for factorial(4)
│  │  waits for factorial(3)
│  │  │  waits for factorial(2)
│  │  │  │  waits for factorial(1)
│  │  │  │  └─ returns 1                 ← base case, deepest frame
│  │  │  └─ returns 2 × 1 = 2
│  │  └─ returns 3 × 2 = 6
│  └─ returns 4 × 6 = 24
└─ returns 5 × 24 = 120

Maximum stack depth: 5 frames → O(n) space
```

### Recursion is natural for tree-shaped data

Recursion shines when the data is itself recursive: a folder contains folders, a comment has replies, a React component renders components, a Flutter widget has children.

```typescript
type TreeNode = { name: string; children: TreeNode[] };

// Count every file and folder under a node
function countNodes(node: TreeNode): number {
  let total = 1;                                   // this node
  for (const child of node.children) total += countNodes(child);
  return total;                                    // base case: no children, loop does nothing
}

const tree: TreeNode = {
  name: "src",
  children: [
    { name: "app", children: [{ name: "page.tsx", children: [] }] },
    { name: "lib", children: [] },
  ],
};
console.log(countNodes(tree)); // 4
```

### Stack limits in each language

The stack is small (Chapter 1). Each language stops runaway recursion differently:

| Language | What happens when recursion is too deep |
|---|---|
| JavaScript / TypeScript (V8) | `RangeError: Maximum call stack size exceeded`, typically after around ten thousand frames, depending on frame size and settings |
| Dart | `Stack Overflow` error; the limit depends on platform and frame size |
| Python | `RecursionError: maximum recursion depth exceeded`; the default limit is 1,000 frames (`sys.getrecursionlimit()`) |

> **Warning:** Never recurse over **user-controlled** depth without a limit. A malicious JSON body nested 100,000 levels deep, or a comment thread that someone deliberately chains, can crash a recursive Node.js handler with a stack overflow and take the request (or a worker) down. Validate depth, or use an iterative version with an explicit stack.

### Converting recursion to iteration

Any recursion can be rewritten with a loop and your own stack (an array). The call stack becomes a data structure you control, on the heap, which can be as large as memory allows.

```typescript
function countNodesIterative(root: TreeNode): number {
  const stack: TreeNode[] = [root];       // our own stack replaces the call stack
  let total = 0;
  while (stack.length > 0) {
    const node = stack.pop()!;            // take the most recent node (LIFO)
    total++;
    for (const child of node.children) stack.push(child);
  }
  return total;
}
console.log(countNodesIterative(tree)); // 4
```

> **Difference:** **recursion vs iteration.** Recursion expresses tree-shaped and divide-and-conquer problems clearly and briefly, but every call costs a stack frame, and deep inputs can overflow the stack. Iteration with a loop (and an explicit stack or queue when needed) uses constant or heap memory and is usually a little faster, but can be harder to read for tree problems. Write the recursive version first when it is clearer, then switch to iteration if depth can be large.

> **Note:** Some languages remove the stack cost of a **tail call** (a recursive call that is the very last thing a function does) by reusing the frame. The ECMAScript 2015 standard specified proper tail calls, but most engines, including V8 in Node.js and Chrome, do not implement them. Python deliberately does not either. Do not rely on tail-call optimisation in your stack; convert deep recursion to a loop.

### The recursion tree: why naive Fibonacci is slow

The Fibonacci numbers are 0, 1, 1, 2, 3, 5, 8, 13, where each number is the sum of the two before it. The direct recursive version is short and very slow.

```typescript
function fibNaive(n: number): number {
  if (n < 2) return n;
  return fibNaive(n - 1) + fibNaive(n - 2);
}
```

```text
                        fib(5)
                 ┌────────┴────────┐
              fib(4)             fib(3)
            ┌───┴───┐           ┌──┴──┐
         fib(3)   fib(2)     fib(2) fib(1)
         ┌─┴─┐    ┌─┴─┐      ┌─┴─┐
     fib(2) f(1) f(1) f(0)  f(1) f(0)
     ┌─┴─┐
   f(1) f(0)

fib(3) is computed twice, fib(2) three times. Each call makes two more,
so the tree has roughly 2ⁿ nodes: O(2ⁿ) time, O(n) stack depth.
```

`fibNaive(40)` makes over 300 million calls. Section 7.12 fixes this with dynamic programming and turns it into O(n).

> **Common mistake:** A recursive function whose base case is never reached. `factorial(-1)` with the base case `if (n === 1)` recurses forever, because −1, −2, −3 never equal 1, and ends in a stack overflow. Make the base case cover the whole "small" range (`n <= 1`) and validate inputs at the boundary.

> **In one line:** Recursion is a function solving a smaller copy of its own problem; it needs a base case, costs one stack frame per level, and can always be turned into a loop with an explicit stack.

## 7.8 Searching

### Linear search

**Linear search** checks each element in turn until it finds the target or runs out. It works on any list, sorted or not.

```typescript
function linearSearch<T>(items: T[], target: T): number {
  for (let i = 0; i < items.length; i++) {
    if (items[i] === target) return i;   // found: return its position
  }
  return -1;                             // not found
}
```

It is O(n) time and O(1) space. `indexOf`, `includes`, `find` and `findIndex` are all linear searches. For a few hundred items, or a search you do once, linear search is perfectly fine.

### Binary search

> **The problem it solved:** People searched sorted lists by halving long before computers (think of a dictionary). As a computer algorithm it was described in the 1940s, yet getting it exactly right proved surprisingly hard. Knuth noted that although the idea was published in 1946, the first published version without bugs for every list length did not appear until 1962. In 2006 Joshua Bloch of Google reported that the binary search in Java's standard library, used for nearly a decade, had an overflow bug in the line that computed the middle index. Binary search is the classic lesson that simple ideas still need careful code.

**Binary search** finds a target in a **sorted** array by repeatedly halving the range that could contain it.

```text
Find 23 in a sorted array of 9 numbers

index:  0   1   2   3   4   5   6   7   8
value:  2   5   8  12  16  23  38  56  72

step 1: lo=0 hi=8 mid=4 → 16 < 23, discard left half   → lo = 5
step 2: lo=5 hi=8 mid=6 → 38 > 23, discard right half  → hi = 5
step 3: lo=5 hi=5 mid=5 → 23 found at index 5

3 steps instead of 6. For 1,000,000 items: at most 20 steps.
```

```typescript
function binarySearch(sorted: number[], target: number): number {
  let lo = 0;
  let hi = sorted.length - 1;                     // invariant: target, if present, is in [lo, hi]
  while (lo <= hi) {                              // the range is not empty
    const mid = lo + Math.floor((hi - lo) / 2);   // the middle, written safely
    if (sorted[mid] === target) return mid;
    if (sorted[mid] < target) lo = mid + 1;       // target is to the right of mid
    else hi = mid - 1;                            // target is to the left of mid
  }
  return -1;                                      // range became empty: not present
}
console.log(binarySearch([2, 5, 8, 12, 16, 23, 38, 56, 72], 23)); // 5
```

Every detail matters:

- `lo <= hi`, not `lo < hi`: with `<`, a one-element range is never checked.
- `lo = mid + 1` and `hi = mid - 1`: if you write `lo = mid`, the loop can get stuck forever on two elements.
- `lo + (hi - lo) / 2` instead of `(lo + hi) / 2`: in languages with fixed-size integers (Java, C, Dart native `int` at its limits) `lo + hi` can overflow. In JavaScript it cannot overflow at array sizes, but writing it safely is a good habit, and interviewers notice.

> **Common mistake:** Running binary search on data that is **not sorted**, or sorted by a different key. It does not crash; it silently returns -1 for items that are present. If you binary-search donors by name, the array must be sorted by name with the same comparison you use while searching.

> **Difference:** **linear search vs binary search.** Linear search works on any data and is O(n). Binary search needs sorted data and is O(log n). Sorting first costs O(n log n), so for a single search linear is cheaper; for many searches on the same data, sort once and binary-search many times. A database index (a B-tree, Chapter 6) is a permanently sorted structure that gives you binary-search-like lookups on disk.

### Variations: first, last and insertion point

Real problems rarely ask "is it there?". They ask "where is the first donor aged 30 or more?" or "how many readings fall between 9:00 and 10:00?". Two variations answer these.

- **lowerBound(x):** the first index whose value is **≥ x**.
- **upperBound(x):** the first index whose value is **> x**.

```typescript
// First index with sorted[i] >= target (sorted.length if none)
function lowerBound(sorted: number[], target: number): number {
  let lo = 0;
  let hi = sorted.length;                          // note: hi is one past the end
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (sorted[mid] < target) lo = mid + 1;        // mid is too small, answer is to the right
    else hi = mid;                                 // mid might be the answer, keep it
  }
  return lo;
}

// First index with sorted[i] > target
function upperBound(sorted: number[], target: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (sorted[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const ages = [1, 3, 3, 3, 7, 9];
console.log(lowerBound(ages, 3));                         // 1  (first 3)
console.log(upperBound(ages, 3));                         // 4  (just after the last 3)
console.log(upperBound(ages, 3) - lowerBound(ages, 3));   // 3  (how many 3s)
```

Python has these in its standard library, and Dart has them in `package:collection`:

```python
import bisect

ages = [18, 22, 22, 22, 30, 41]
print(bisect.bisect_left(ages, 22))    # 1  (lower bound)
print(bisect.bisect_right(ages, 22))   # 4  (upper bound)
bisect.insort(ages, 25)                # insert while keeping the list sorted
```

```dart
import 'package:collection/collection.dart';   // dart pub add collection

void main() {
  final ages = [18, 22, 22, 22, 30, 41];
  print(lowerBound(ages, 22));        // 1
  print(binarySearch(ages, 30));      // 4  (-1 if missing)
}
```

> **Real-world example:** NOX stores each device's GPS readings in time order. To show "where was this device between 14:00 and 14:30?", the dashboard does not scan the whole day. `lowerBound(times, start)` and `upperBound(times, end)` give the slice in O(log n), and only that slice is drawn on the map. In PostgreSQL the same idea is a B-tree index on `(device_id, recorded_at)` with `WHERE recorded_at BETWEEN $1 AND $2`.

### Binary search on the answer

Binary search also works on a range of **possible answers**, when you can test a candidate answer with a yes/no function that flips from "no" to "yes" exactly once.

Example: BloodBridge has a list of blood bag requests, in order, that must be delivered within `days` days. Each day the van can carry a fixed capacity. What is the smallest daily capacity that gets everything delivered in time? If capacity C works, every capacity above C also works, so the answers look like `no no no yes yes yes`. Binary search finds the first `yes`.

```typescript
function minDailyCapacity(requests: number[], days: number): number {
  // Can a van with this capacity deliver everything, in order, within 'days'?
  const canFinish = (cap: number): boolean => {
    let usedDays = 1;
    let load = 0;
    for (const r of requests) {
      if (load + r > cap) {       // this request does not fit today, start a new day
        usedDays++;
        load = 0;
      }
      load += r;
    }
    return usedDays <= days;
  };

  let lo = Math.max(...requests);                  // must fit the largest single request
  let hi = requests.reduce((s, r) => s + r, 0);    // one day carrying everything always works
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (canFinish(mid)) hi = mid;                  // works: try smaller
    else lo = mid + 1;                             // fails: need more
  }
  return lo;
}
console.log(minDailyCapacity([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)); // 15
```

Each check is O(n), and we do O(log S) checks where S is the sum, so the total is O(n log S).

> **In one line:** Binary search halves a sorted range each step, O(log n); its variations find first and last positions, and it can even search over possible answers.

## 7.9 Sorting

Sorting puts items in order: donors by distance, requests by urgency, pharmacies by price. It is also a building block: once data is sorted, binary search, duplicate removal, merging and "closest pair" problems become easy.

You will almost never write a sorting algorithm at work; you will call `sort`. But you must know how the main ones work, what they cost, and which properties matter, because interviewers ask and because choosing the right comparison and knowing about **stability** prevents real bugs.

### The three simple sorts: O(n²)

**Bubble sort** walks through the array, swapping neighbours that are in the wrong order. After each pass, the largest remaining value has "bubbled" to the end.

```typescript
function bubbleSort(input: number[]): number[] {
  const arr = [...input];                       // do not change the caller's array
  for (let end = arr.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (arr[i] > arr[i + 1]) {
        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];   // swap neighbours
        swapped = true;
      }
    }
    if (!swapped) break;                        // no swaps: already sorted, stop early
  }
  return arr;
}
```

**Selection sort** finds the smallest remaining element and swaps it into the next position, then repeats for the rest of the array. It always does about n²/2 comparisons, even on sorted input.

**Insertion sort** grows a sorted section at the front. Each new element is moved left until it sits in the right place, exactly as you sort playing cards in your hand.

```typescript
function insertionSort(input: number[]): number[] {
  const arr = [...input];
  for (let i = 1; i < arr.length; i++) {
    const current = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > current) {
      arr[j + 1] = arr[j];                      // shift bigger values one place right
      j--;
    }
    arr[j + 1] = current;                       // drop current into the gap
  }
  return arr;
}
```

Insertion sort is the only one of the three you will meet in real libraries. On **nearly sorted** data it is close to O(n), because each element moves only a little, and on very small arrays its low overhead makes it the fastest choice. Production sorts use it for small pieces.

### Merge sort: divide and conquer, O(n log n)

> **The problem it solved:** Early computers had tiny memories, and business data (payrolls, census records) lived on magnetic tape that could only be read in order. **John von Neumann** described merge sort in 1945: split the data, sort each part, and **merge** sorted runs, which only needs sequential reading. That property is why merge-based sorts are still used whenever data does not fit in memory, including inside PostgreSQL when a big `ORDER BY` spills to disk.

Merge sort splits the array in half, sorts each half recursively, then merges the two sorted halves by repeatedly taking the smaller front element.

```typescript
function mergeSort(arr: number[]): number[] {
  if (arr.length <= 1) return arr;                   // base case: already sorted
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid));
  return merge(left, right);
}

function merge(left: number[], right: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    // '<=' takes from the left on ties: this is what makes merge sort stable
    if (left[i] <= right[j]) out.push(left[i++]);
    else out.push(right[j++]);
  }
  while (i < left.length) out.push(left[i++]);      // copy whatever is left over
  while (j < right.length) out.push(right[j++]);
  return out;
}
```

```text
             [38 27 43 3 9 82 10]
          split ↓              ↓
        [38 27 43]        [3 9 82 10]
        ↓        ↓        ↓         ↓
      [38]   [27 43]    [3 9]    [82 10]
              ↓   ↓     ↓   ↓    ↓    ↓
            [27] [43]  [3] [9] [82] [10]
     merge ↑                          ↑
      [38]   [27 43]    [3 9]    [10 82]
        [27 38 43]        [3 9 10 82]
             [3 9 10 27 38 43 82]

log₂ n levels of splitting, and each level merges n elements in total:
O(n log n) time in every case, O(n) extra space for the merged arrays.
```

### Quicksort: fast in practice

> **The problem it solved:** In 1959, **Tony Hoare**, a British student working on machine translation in Moscow, needed to sort words quickly using little memory. He invented **quicksort**, published in 1961. It sorts in place, needs almost no extra memory and has excellent cache behaviour, so it became the default fast sort for decades.

Quicksort picks a **pivot**, **partitions** the array so that smaller values are on the left and larger values on the right, then sorts each side recursively.

```typescript
function quickSort(arr: number[], lo = 0, hi = arr.length - 1): number[] {
  if (lo >= hi) return arr;               // zero or one element: done
  const p = partition(arr, lo, hi);       // pivot ends up at its final index p
  quickSort(arr, lo, p - 1);
  quickSort(arr, p + 1, hi);
  return arr;                             // sorts in place and returns the same array
}

// Lomuto partition with a random pivot
function partition(arr: number[], lo: number, hi: number): number {
  const r = lo + Math.floor(Math.random() * (hi - lo + 1));
  [arr[r], arr[hi]] = [arr[hi], arr[r]];  // move a random pivot to the end
  const pivot = arr[hi];
  let i = lo;                             // everything before i is < pivot
  for (let j = lo; j < hi; j++) {
    if (arr[j] < pivot) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      i++;
    }
  }
  [arr[i], arr[hi]] = [arr[hi], arr[i]];  // put the pivot between the two parts
  return i;
}
```

If the pivot splits the array roughly in half, there are log n levels and quicksort is O(n log n). If the pivot is always the smallest or largest value, one side is empty every time, there are n levels, and it degrades to O(n²). A **random** pivot makes that worst case extremely unlikely on any input.

> **Difference:** **merge sort vs quicksort.** Merge sort is O(n log n) **guaranteed** and stable, but needs O(n) extra memory. Quicksort is O(n log n) **on average**, usually faster in practice because it works in place with good cache use, but has an O(n²) worst case and is not stable. Libraries that need stability use merge-based sorts; libraries that need low memory use quicksort variants with protection against bad pivots.

> **From the past:** In 1999 **Doug McIlroy** of Bell Labs published a paper called "A Killer Adversary for Quicksort". His program did not feed quicksort a fixed bad input. Instead it watched the comparisons as they happened and answered them in the way that would choose the worst pivot every time. Many standard library `qsort` functions of the time slowed down to O(n²) against it. The lesson is that an average case is only a promise about typical input, and an attacker does not send typical input. This is one reason modern libraries use **introsort**, a quicksort that switches to heap sort when the recursion gets too deep, so the worst case stays O(n log n).

### Heap sort

**Heap sort** builds a max-heap (Chapter 6) inside the array, then repeatedly swaps the largest element to the end and restores the heap. It is O(n log n) in every case and needs O(1) extra space, but it is not stable and jumps around memory, so it is usually slower than quicksort in practice. Its main real use is as a safety net: **introsort** (used by many C++ standard libraries) starts with quicksort and switches to heap sort if recursion gets too deep.

### Faster than n log n: counting sort and radix sort

Any sort that only **compares** two elements at a time needs at least about n log n comparisons in the worst case. This is a proven lower bound. You can only beat it by *not comparing*, using the values themselves as positions.

**Counting sort** works when values are small integers in a known range, such as donor ages from 0 to 120.

```typescript
function countingSort(ages: number[], maxAge: number): number[] {
  const counts = new Array<number>(maxAge + 1).fill(0);
  for (const age of ages) counts[age]++;              // count each value: O(n)
  const out: number[] = [];
  for (let age = 0; age <= maxAge; age++) {           // walk the range: O(k)
    for (let c = 0; c < counts[age]; c++) out.push(age);
  }
  return out;
}
console.log(countingSort([30, 18, 45, 18, 22], 120)); // [18, 18, 22, 30, 45]
```

It runs in O(n + k), where k is the size of the range. With ages, k is 121, so it is effectively O(n). With values up to a billion, k is huge and counting sort is useless.

**Radix sort** sorts integers digit by digit, from the last digit to the first, using a stable bucket pass for each digit. With d digits it is O(d × n). It suits fixed-length keys such as phone numbers, postcodes or 64-bit IDs.

### Stability

A sort is **stable** if elements that compare as equal keep their original relative order.

```text
Input, already ordered by registration time:
  Ayesha (O+)   Bilal (A+)   Sana (O+)   Usman (A+)

Sort by blood group, stable:     Bilal  Usman  Ayesha  Sana
                                 (A+ keeps Bilal before Usman,
                                  O+ keeps Ayesha before Sana)

Sort by blood group, unstable:   Usman  Bilal  Sana  Ayesha   ← also "sorted",
                                                               but the earlier
                                                               order is lost
```

Stability lets you sort by several keys in steps: sort by registration time, then stable-sort by blood group, and you get "grouped by blood group, earliest registered first within each group". In a table UI where users click column headers one after another, stability is what makes the result feel correct.

> **Difference:** **stable vs unstable sort.** A stable sort keeps equal elements in their original order; an unstable sort may reorder them. Merge sort, insertion sort, counting sort, radix sort and Timsort are stable. Quicksort, heap sort and selection sort (in their usual forms) are not. If equal keys must keep their order, either use a stable sort or add a tie-breaker to the comparison (for example, compare `id` when distances are equal).

### Comparison of sorting algorithms

| Algorithm | Best | Average | Worst | Extra space | Stable | When it is used |
|---|---|---|---|---|---|---|
| Bubble | O(n) | O(n²) | O(n²) | O(1) | Yes | Teaching only |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | No | Teaching; minimal writes |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | Yes | Small or nearly sorted data, inside hybrid sorts |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes | Stable sorting, linked lists, data on disk |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) stack | No | Fast general in-memory sorting |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | No | Guaranteed time with no extra memory |
| Counting | O(n + k) | O(n + k) | O(n + k) | O(n + k) | Yes | Small integer ranges |
| Radix | O(d·n) | O(d·n) | O(d·n) | O(n) | Yes | Fixed-length integers or strings |
| Timsort / Powersort | O(n) | O(n log n) | O(n log n) | O(n) | Yes | Built-in sort in Python and JavaScript |

### What the built-in sorts actually do

> **The problem it solved:** Textbook sorts assume random data, but real data is full of runs that are already in order: logs sorted by time with a few late arrivals, a list sorted yesterday with ten new items. **Tim Peters** designed **Timsort** for Python in 2002 to exploit this. It finds existing sorted runs, extends short runs with insertion sort, and merges runs cleverly. It is stable and close to O(n) on nearly sorted input. Java adopted it for object arrays, and V8 switched JavaScript's `Array.prototype.sort` to Timsort in 2018.

| Platform | Built-in | Algorithm | Stable? |
|---|---|---|---|
| JavaScript (V8: Node.js, Chrome) | `array.sort()`, `toSorted()` | Timsort | Yes; required by the language specification since ES2019 |
| Dart | `list.sort()` | A quicksort variant with insertion sort for small lists | **Not guaranteed**; use `mergeSort` from `package:collection` if you need stability |
| Python | `list.sort()`, `sorted()` | Timsort, with the improved **Powersort** merge policy since Python 3.11 | Yes, guaranteed |
| PostgreSQL | `ORDER BY` | Quicksort in memory; external merge sort on disk when `work_mem` is too small; a bounded heap sort for `ORDER BY ... LIMIT` | Not guaranteed: add a unique tie-breaker column |

```typescript
// JavaScript: the most common sorting bug
console.log([10, 9, 1, 100].sort());               // [1, 10, 100, 9]  ← compared as STRINGS
console.log([10, 9, 1, 100].sort((a, b) => a - b)); // [1, 9, 10, 100]

// Sorting objects: return negative, zero or positive
type Result = { name: string; km: number; id: number };
const results: Result[] = [
  { name: "Bilal", km: 2.4, id: 7 },
  { name: "Ayesha", km: 1.1, id: 3 },
  { name: "Sana", km: 2.4, id: 5 },
];
results.sort((a, b) => a.km - b.km || a.id - b.id);   // by distance, then id as tie-breaker
const byName = results.toSorted((a, b) => a.name.localeCompare(b.name)); // new array (ES2023)
```

```dart
void main() {
  final donors = [(name: 'Bilal', km: 2.4), (name: 'Ayesha', km: 1.1)];
  donors.sort((a, b) => a.km.compareTo(b.km));          // compareTo returns -1, 0 or 1
  print(donors.map((d) => d.name).toList());            // [Ayesha, Bilal]
}
```

```python
donors = [("Ayesha", 24), ("Bilal", 30), ("Aamir", 24)]
print(sorted(donors, key=lambda d: d[1]))                 # stable: Ayesha before Aamir
print(sorted(donors, key=lambda d: (-d[1], d[0])))        # age descending, then name
```

```sql
-- PostgreSQL: always add a unique tie-breaker when paginating
SELECT id, name, distance_km
FROM nearby_donors
ORDER BY distance_km, id
LIMIT 20;
```

> **Common mistake:** Calling `.sort()` on numbers in JavaScript without a compare function. The default converts elements to strings and compares them character by character, so `100` comes before `9`. Always pass `(a, b) => a - b` for numbers and `localeCompare` for human-readable strings (it handles accents and, with the right locale, Urdu).

> **Common mistake:** Forgetting that `array.sort()` in JavaScript and `list.sort()` in Dart and Python **change the original** array. Sorting a React state array or a Riverpod state list in place mutates state without creating a new reference, so the UI may not update (Chapter 1). Use `toSorted()` in modern JavaScript, `[...list]..sort()` in Dart, or `sorted()` in Python to get a new list.

> **Warning:** Pagination with `ORDER BY created_at LIMIT 20 OFFSET 20` on a column with duplicate values can show the same row on two pages or skip a row entirely, because PostgreSQL's sort is not stable and the order of ties can change between queries. Always end `ORDER BY` with a unique column such as `id`.

> **In one line:** Simple sorts are O(n²), good sorts are O(n log n), non-comparison sorts can be O(n) for special data; in real code call the built-in sort with a correct comparison and a tie-breaker.

## 7.10 Problem-solving patterns: two pointers, sliding window, prefix sums and hashing

Most array and string problems, in interviews and in real code, are solved with one of a handful of patterns. Recognising the pattern is most of the work.

### Two pointers

Keep two indexes and move them towards each other (or in the same direction) based on what you see. On **sorted** data this often turns an O(n²) "check every pair" into O(n).

```typescript
// In a sorted array, find two values that add up to target. O(n) time, O(1) space.
function pairWithSum(sorted: number[], target: number): [number, number] | null {
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = sorted[left] + sorted[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;      // need a bigger sum: move the small side up
    else right--;                  // need a smaller sum: move the big side down
  }
  return null;
}
console.log(pairWithSum([1, 2, 4, 7, 11], 15)); // [2, 4]  (4 + 11)
```

Why it is safe to discard: if `sorted[left] + sorted[right]` is too small, then `sorted[left]` plus *anything* to the left of `right` is even smaller, so `left` can never be part of the answer. One comparison rules out a whole row of pairs.

```typescript
// Two pointers from both ends: is this a palindrome, ignoring case and punctuation?
function isPalindrome(s: string): boolean {
  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, "");
  let i = 0;
  let j = clean.length - 1;
  while (i < j) {
    if (clean[i] !== clean[j]) return false;
    i++;
    j--;
  }
  return true;
}
console.log(isPalindrome("A man, a plan, a canal: Panama")); // true
```

### Sliding window

A **window** is a contiguous range `[start, end]` of an array or string. Instead of recomputing each window from scratch, you **slide** it: add the element entering on the right and remove the one leaving on the left.

```typescript
// Highest total over any k consecutive values. O(n) instead of O(n × k).
function maxWindowSum(values: number[], k: number): number {
  if (values.length < k) throw new Error("window larger than input");
  let windowSum = 0;
  for (let i = 0; i < k; i++) windowSum += values[i];      // the first window
  let best = windowSum;
  for (let i = k; i < values.length; i++) {
    windowSum += values[i] - values[i - k];                // add the new, drop the old
    best = Math.max(best, windowSum);
  }
  return best;
}
console.log(maxWindowSum([3, 1, 4, 1, 5, 9, 2, 6], 3)); // 17  (the window 9 + 2 + 6)
```

That was a **fixed-size** window. A **variable-size** window grows its right edge and shrinks its left edge until a condition holds. Problem 9 in section 7.17 (longest substring without repeating characters) is the classic example.

> **Real-world example:** API rate limiting is a sliding window. "At most 5 OTP requests per phone number in any 15 minutes" means: keep the timestamps of recent requests, drop those older than 15 minutes from the left, and reject the new request if 5 remain. ScamShield AI can use exactly this to stop one user from spending the whole OpenAI budget, and `@nestjs/throttler` (Chapter 24) implements the same idea for NestJS.

### Prefix sums

A **prefix sum** array stores running totals: `prefix[i]` is the sum of the first `i` values. After one O(n) pass, the sum of **any** range is a single subtraction.

```text
values:    5   3   8   6   2
prefix: 0  5   8  16  22  24

sum of values[1..3] = 3 + 8 + 6 = prefix[4] − prefix[1] = 22 − 5 = 17
```

```typescript
function buildPrefix(values: number[]): number[] {
  const prefix = new Array<number>(values.length + 1).fill(0);
  for (let i = 0; i < values.length; i++) prefix[i + 1] = prefix[i] + values[i];
  return prefix;
}
const rangeSum = (prefix: number[], from: number, to: number) => prefix[to + 1] - prefix[from];

const donationsPerDay = [5, 3, 8, 6, 2];
const prefix = buildPrefix(donationsPerDay);
console.log(rangeSum(prefix, 1, 3)); // 17
```

> **Real-world example:** The BloodBridge admin dashboard shows "donations in the selected date range" while the admin drags a date slider. Recomputing the sum over thousands of days on every drag event is wasteful. A prefix-sum array computed once when the data loads makes every slider position O(1). In SQL the same idea is a running total with a window function: `SUM(count) OVER (ORDER BY day)` (Chapter 28).

### Hashing tricks

A `Set` or `Map` gives O(1) average lookup (Chapter 6). Many O(n²) "compare everything with everything" problems become O(n) by remembering what you have already seen.

```typescript
// Has any donor ID appeared twice? O(n) time, O(n) space.
function hasDuplicate(ids: number[]): boolean {
  const seen = new Set<number>();
  for (const id of ids) {
    if (seen.has(id)) return true;
    seen.add(id);
  }
  return false;
}

// Count each value (a "frequency map")
function frequencies(words: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  return counts;
}
```

Prefix sums and hashing combine into a powerful trick: "how many subarrays sum to exactly k?". A subarray from `i` to `j` sums to k exactly when `prefix[j] − prefix[i] = k`, so as you walk, count how many earlier prefixes equal `currentSum − k`.

```typescript
function subarraySumEqualsK(nums: number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]);   // the empty prefix has sum 0
  let sum = 0;
  let count = 0;
  for (const n of nums) {
    sum += n;
    count += seen.get(sum - k) ?? 0;                 // earlier prefixes that complete a k-sum
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
  }
  return count;
}
console.log(subarraySumEqualsK([1, 1, 1], 2)); // 2
```

| Pattern | Signal in the problem | Typical complexity |
|---|---|---|
| Two pointers | Sorted array, pairs, palindromes, "in place" | O(n) time, O(1) space |
| Sliding window | "Contiguous", "substring", "subarray", "at most k" | O(n) |
| Prefix sums | Many range-sum queries; "sum equals k" | O(n) build, O(1) per query |
| Hashing | "Seen before?", counts, pairs with a target, grouping | O(n) time, O(n) space |

> **Difference:** **two pointers vs sliding window.** Both use two indexes. In *two pointers* the indexes usually start at opposite ends and you reason about the **pair** they point to. In a *sliding window* both indexes move in the same direction and you reason about **everything between** them. If the answer is "a range", think window; if it is "two elements", think pointers.

> **In one line:** Two pointers and sliding windows avoid re-checking pairs and ranges, prefix sums make range totals O(1), and hashing remembers what you have seen in O(1).

> **From the past:** In 2001 **Paul Viola** and **Michael Jones** presented a face detector fast enough to run on live video. It judged each window of an image by comparing the brightness of neighbouring rectangles, and it had to do this many thousands of times per picture. The trick that made it fast was the **integral image**, a two-dimensional prefix sum in which each cell stores the total of all pixels above and to its left. With that table, the sum of any rectangle needs only four lookups, whatever its size. Their method became the standard face detector of the 2000s, and the OpenCV library still includes it. The lesson for you: pay O(n) once to precompute prefix sums, and every range question afterwards costs O(1).

## 7.11 Divide and conquer, greedy algorithms and backtracking

These are three general strategies for designing algorithms.

### Divide and conquer

**Divide and conquer** splits a problem into smaller independent pieces of the same kind, solves each piece (usually recursively) and **combines** the results. You have already seen it: merge sort (split, sort halves, merge) and quicksort (partition, sort sides). Binary search is the special case where you only need to solve one of the halves.

The cost follows a pattern. If you split into 2 halves and combining takes O(n), the work is O(n) per level and there are log n levels: O(n log n). If you only recurse into 1 half with O(1) work, it is O(log n).

> **Real-world example:** Divide and conquer is how big systems work too. Rendering a long BloodBridge donor list in Flutter with `ListView.builder` only builds the visible part. Splitting a big export job into chunks of 1,000 donors that worker processes handle in parallel and then combine (a "map-reduce") is divide and conquer at the architecture level (Chapter 9).

> **From the past:** In 1960 the Soviet mathematician **Andrey Kolmogorov** ran a seminar in Moscow where he suggested that multiplying two n-digit numbers must take about n² steps, the way you learned at school. A 23-year-old student, **Anatoly Karatsuba**, found a faster method within about a week. His trick splits each number into two halves and needs only three half-size multiplications instead of four, which gives roughly O(n^1.58). The method was published in 1962 and opened a whole field of faster multiplication algorithms, which cryptography libraries still use for very large numbers. The lesson: "the obvious way is the only way" is a claim to test, and divide and conquer is often the tool that breaks it.

### Greedy algorithms

A **greedy** algorithm builds a solution step by step, always taking the choice that looks best **right now**, and never reconsiders. It is simple and fast, but it is only correct for problems where local best choices are guaranteed to add up to the global best.

A classic case where greedy is correct: you have one blood donation chair and many appointment requests, each with a start and end time. Which requests should you accept to serve as many donors as possible? Always take the appointment that **ends earliest** among those that do not clash.

```typescript
type Slot = { start: number; end: number };

function maxNonOverlapping(slots: Slot[]): Slot[] {
  const byEnd = [...slots].sort((x, y) => x.end - y.end);   // earliest finish first
  const chosen: Slot[] = [];
  let lastEnd = -Infinity;
  for (const s of byEnd) {
    if (s.start >= lastEnd) {          // does not clash with the last accepted slot
      chosen.push(s);
      lastEnd = s.end;
    }
  }
  return chosen;
}

console.log(maxNonOverlapping([
  { start: 9, end: 12 }, { start: 10, end: 11 }, { start: 11, end: 13 }, { start: 12, end: 14 },
]));
// [{ start: 10, end: 11 }, { start: 11, end: 13 }]  → 2 donors, the maximum possible
```

Finishing earliest leaves the most room for everyone else, and this can be proved. Now a case where greedy is **wrong**: making change with the fewest coins when the coins are 1, 3 and 4.

```typescript
function greedyCoins(amount: number, coins: number[]): number[] {
  const out: number[] = [];
  for (const c of [...coins].sort((x, y) => y - x)) {   // biggest coin first
    while (amount >= c) {
      out.push(c);
      amount -= c;
    }
  }
  return out;
}
console.log(greedyCoins(6, [1, 3, 4])); // [4, 1, 1]  → 3 coins, but 3 + 3 uses only 2
```

Greedy happens to work for real currency systems such as Pakistani rupee notes, but not for every coin set. Section 7.12 solves the general case correctly with dynamic programming.

> **Common mistake:** Using a greedy algorithm because it "seems obviously right" without checking a counterexample. Before trusting greedy, try to break it with a small input, like the 1, 3, 4 coins above. If you cannot prove that the local choice is always safe, use dynamic programming or search.

### Backtracking

**Backtracking** explores all possible solutions by building them one choice at a time, and **undoing** the last choice (backtracking) when it leads to a dead end. It is a smart brute force: it still explores an exponential space, but it abandons a partial solution as soon as it cannot possibly work, which is called **pruning**.

Every backtracking solution has the same shape: choose, explore, un-choose.

```typescript
// All subsets of a list: 2ⁿ of them
function subsets<T>(items: T[]): T[][] {
  const result: T[][] = [];
  const current: T[] = [];
  const explore = (start: number) => {
    result.push([...current]);                 // every partial choice is a valid subset
    for (let i = start; i < items.length; i++) {
      current.push(items[i]);                  // choose
      explore(i + 1);                          // explore with that choice
      current.pop();                           // un-choose (backtrack)
    }
  };
  explore(0);
  return result;
}
console.log(subsets(["a", "b", "c"]).length); // 8
```

Permutations (all n! orderings) use the same shape, with a `used` array instead of a `start` index.

Pruning in action: find every combination of blood bag sizes that adds up exactly to a target volume (each size may be used many times). Sorting first lets us stop the loop as soon as a size is too big.

```typescript
function combinationSum(candidates: number[], target: number): number[][] {
  const result: number[][] = [];
  const current: number[] = [];
  const sorted = [...candidates].sort((x, y) => x - y);
  const explore = (start: number, remaining: number) => {
    if (remaining === 0) {
      result.push([...current]);
      return;
    }
    for (let i = start; i < sorted.length; i++) {
      if (sorted[i] > remaining) break;          // prune: every later size is bigger too
      current.push(sorted[i]);
      explore(i, remaining - sorted[i]);         // i, not i + 1: the same size may repeat
      current.pop();
    }
  };
  explore(0, target);
  return result;
}
console.log(combinationSum([2, 3, 6, 7], 7)); // [[2, 2, 3], [7]]
```

Sudoku solvers, the N-queens puzzle, timetable generators and "find a word in a grid" all use backtracking.

> **Difference:** **greedy vs dynamic programming vs backtracking.** *Greedy* makes one choice per step and never looks back: fast, but only correct for special problems. *Backtracking* tries every choice and undoes the bad ones: always correct, but exponential. *Dynamic programming* (next section) also considers every choice, but notices when different paths reach the same sub-problem and reuses the answer, which often turns exponential work into polynomial work.

> **In one line:** Divide and conquer splits and combines, greedy takes the best-looking step and hopes it is right, and backtracking tries everything but abandons dead ends early.

> **Looking ahead:** Single CPU cores are no longer getting much faster each year; extra speed now comes from more cores and from GPUs with thousands of simple units. Divide and conquer fits this world well, because independent halves can run at the same time. Expect more libraries, from data frames to databases, to split work across cores for you, and expect GPU computing to keep spreading beyond AI into sorting, search and analytics. The algorithms themselves will look familiar; the new questions are which parts can run in parallel and how much data must move between them. What to learn now: get comfortable spotting independent sub-problems, and learn the basics of async work and worker threads in your own languages.

## 7.12 Dynamic programming

> **The problem it solved:** In the early 1950s, **Richard Bellman** at the RAND Corporation worked on multi-stage decision problems: planning, resource allocation, control. Trying every sequence of decisions was hopeless, but he noticed the same sub-decisions appeared again and again. He called his method **dynamic programming**; in his autobiography he explained that he chose the impressive-sounding name partly to shield the mathematical research from a government official who disliked the word "research". "Programming" here means planning, not writing code.

**Dynamic programming** (DP) solves a problem by breaking it into overlapping sub-problems, solving each sub-problem **once**, and storing the answer for reuse. It applies when a problem has two properties:

1. **Optimal substructure:** the best answer can be built from best answers to smaller versions of the problem.
2. **Overlapping sub-problems:** the same smaller problems come up again and again (like `fib(3)` in the recursion tree of section 7.7).

### Memoisation: top-down

**Memoisation** keeps the natural recursive solution and adds a cache. Before computing, check the cache; after computing, store the result.

```typescript
function fibMemo(n: number, memo = new Map<number, number>()): number {
  if (n < 2) return n;
  const cached = memo.get(n);
  if (cached !== undefined) return cached;       // solved before: reuse
  const value = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
  memo.set(n, value);                            // remember for next time
  return value;
}
console.log(fibMemo(50)); // 12586269025, instantly. fibNaive(50) would take hours.
```

Each `fib(k)` for k from 0 to n is computed once, so it is O(n) time and O(n) space, down from O(2ⁿ).

### Tabulation: bottom-up

**Tabulation** removes the recursion. You fill a table from the smallest sub-problems upwards, so that every value you need is already there.

```typescript
function fibTable(n: number): number {
  if (n < 2) return n;
  const dp = new Array<number>(n + 1).fill(0);   // dp[i] = fib(i)
  dp[1] = 1;
  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
  return dp[n];
}
```

Each value only needs the previous two, so the table can shrink to two variables, O(1) space; problem 8 in section 7.17 does exactly that.

Python can memoise any pure function with one decorator:

```python
from functools import cache

@cache                      # stores every result keyed by the arguments
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(100))             # 354224848179261915075 (Python ints never overflow)
```

> **Difference:** **memoisation vs tabulation.** *Memoisation* is top-down: write the recursion, add a cache, and only the sub-problems you actually need are computed; it is easy to write but uses stack depth. *Tabulation* is bottom-up: fill an array in order with a loop; there is no recursion and no stack-overflow risk, it is often faster, and it frequently allows shrinking the table to a few variables. Start with memoisation to find the recurrence, then convert to tabulation if depth or speed matters.

### How to design a DP solution

1. **Define the state:** what does `dp[i]` (or `dp[i][j]`) mean, in one sentence?
2. **Write the recurrence:** how is `dp[i]` built from smaller states?
3. **Set the base cases:** the smallest states you know directly.
4. **Choose the order:** fill states so that dependencies are ready first.
5. **Find the answer:** which state holds the final result?
6. **Optimise space** if each row depends only on the previous one.

### Coin change: the fewest coins

Back to the coins 1, 3 and 4 where greedy failed. State: `dp[a]` = the fewest coins that make amount `a`. Recurrence: for each coin `c`, `dp[a] = min(dp[a], dp[a − c] + 1)`. Base: `dp[0] = 0`.

```typescript
function minCoins(coins: number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Infinity);   // Infinity = impossible so far
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}
console.log(minCoins([1, 3, 4], 6)); // 2  (3 + 3), where greedy gave 3
console.log(minCoins([2], 3));       // -1 (impossible)
```

O(amount × number of coins) time, O(amount) space.

### Longest common subsequence

A **subsequence** keeps characters in order but may skip some: "ACE" is a subsequence of "ABCDE". The longest common subsequence (LCS) of two strings is the basis of `diff` tools, including the line comparison in `git diff` (which uses a related algorithm by Eugene Myers). State: `dp[i][j]` = the LCS length of the first `i` characters of `a` and the first `j` of `b`.

```typescript
function lcs(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1                         // characters match: extend
        : Math.max(dp[i - 1][j], dp[i][j - 1]);        // skip one character from a or b
    }
  }
  return dp[a.length][b.length];
}
console.log(lcs("ABCBDAB", "BDCABA")); // 4  (for example "BCBA")
```

### 0/1 knapsack

You have items with weights and values and a bag with a weight limit. Each item is taken whole or not at all (0 or 1). What is the most value you can carry? Example: an ambulance cooler can hold 7 kg of supplies; which mix of blood units and medicines gives the most "urgency points"?

```typescript
function knapsack(weights: number[], values: number[], capacity: number): number {
  const dp = new Array<number>(capacity + 1).fill(0);   // dp[w] = best value with weight limit w
  for (let i = 0; i < weights.length; i++) {
    // Go downwards so each item is used at most once in this row
    for (let w = capacity; w >= weights[i]; w--) {
      dp[w] = Math.max(dp[w], dp[w - weights[i]] + values[i]);   // skip it, or take it
    }
  }
  return dp[capacity];
}
console.log(knapsack([1, 3, 4, 5], [1, 4, 5, 7], 7)); // 9  (weights 3 + 4)
```

O(n × capacity) time, O(capacity) space.

> **Common mistake:** In the one-row knapsack, looping `w` **upwards**. Then `dp[w - weights[i]]` may already include item `i` from this same pass, so an item can be taken twice, which silently solves a different problem (the unbounded knapsack). The direction of the loop is part of the algorithm.

| Classic DP problem | State | Complexity |
|---|---|---|
| Fibonacci / climbing stairs | `dp[i]` = ways to reach step i | O(n), O(1) space |
| Coin change (fewest coins) | `dp[a]` = fewest coins for amount a | O(amount × coins) |
| Longest common subsequence | `dp[i][j]` = LCS of prefixes | O(n × m) |
| Edit distance | `dp[i][j]` = edits to turn a prefix into another | O(n × m) |
| 0/1 knapsack | `dp[w]` = best value with weight limit w | O(n × W) |
| Longest increasing subsequence | `dp[i]` = longest ending at i | O(n²), or O(n log n) with binary search |
| Maximum subarray (Kadane) | best sum ending at i | O(n), O(1) space |

> **In one line:** Dynamic programming is recursion plus a memory of solved sub-problems; define the state, write the recurrence, set the base cases, and fill the table in order.

> **From the past:** In 1976 **James Hunt** and **Douglas McIlroy** at Bell Labs published the algorithm behind the Unix `diff` command. It treats each file as a sequence of lines and finds a longest common subsequence: the lines that stayed, so everything else must have been added or removed. The plain DP table you saw above would need memory proportional to the product of the two file lengths, which was far too much for the machines of the time, so their method only looked at lines that actually matched. In 1986 **Eugene Myers** published another diff algorithm, and a version of it is the default in Git today. Every pull request you review is a dynamic programming result, made practical by careful attention to memory.

## 7.13 Graph algorithms

Chapter 6 showed that a **graph** is a set of **nodes** (vertices) connected by **edges**, and that an **adjacency list** (a map from each node to its neighbours) is the usual way to store one. Here we use that structure. For graphs, complexity is written in terms of **V** (the number of vertices) and **E** (the number of edges).

```typescript
// A directed graph as an adjacency list
type Graph = Map<string, string[]>;

const g: Graph = new Map([
  ["A", ["B", "C"]],
  ["B", ["D"]],
  ["C", ["D", "E"]],
  ["D", ["F"]],
  ["E", ["F"]],
  ["F", []],
]);
```

### Breadth-first search (BFS)

**BFS** explores the graph in **layers**: first the start node, then all nodes one edge away, then two edges away, and so on. It uses a **queue** (first in, first out). Because it reaches nodes in order of distance, BFS finds the **shortest path in an unweighted graph**.

```typescript
// Shortest number of edges from start to every reachable node. O(V + E).
function bfs(graph: Graph, start: string): Map<string, number> {
  const distance = new Map<string, number>([[start, 0]]);   // also our "visited" set
  const queue: string[] = [start];
  let head = 0;                         // read position: avoids O(n) queue.shift()
  while (head < queue.length) {
    const node = queue[head++];
    for (const next of graph.get(node) ?? []) {
      if (!distance.has(next)) {        // first time we reach it = shortest distance
        distance.set(next, distance.get(node)! + 1);
        queue.push(next);
      }
    }
  }
  return distance;
}
console.log(bfs(g, "A").get("F")); // 3  (A → B → D → F)
```

> **Common mistake:** Using `queue.shift()` in a BFS over a big graph in JavaScript. `shift` removes the first element and can move every other element down one place, which is O(n) per call and makes the whole BFS O(V²). Keep a `head` index as above, or use a real queue (Chapter 6). Python has `collections.deque` with O(1) `popleft()` for exactly this reason.

### Depth-first search (DFS)

**DFS** goes as deep as possible along one path before backing up and trying the next. It uses a **stack**, either the call stack (recursion) or an explicit array.

```typescript
function dfs(graph: Graph, start: string): string[] {
  const visited = new Set<string>();
  const order: string[] = [];
  const visit = (node: string) => {
    if (visited.has(node)) return;      // never process a node twice (cycles!)
    visited.add(node);
    order.push(node);
    for (const next of graph.get(node) ?? []) visit(next);
  };
  visit(start);
  return order;
}
console.log(dfs(g, "A")); // ["A", "B", "D", "F", "C", "E"]
```

DFS is the natural tool for "explore everything connected to this", detecting cycles, finding connected components, solving mazes and walking trees (a tree is a graph without cycles; the recursive `countNodes` in section 7.7 is a DFS).

> **Difference:** **BFS vs DFS.** BFS uses a queue, explores level by level and finds the shortest path by edge count; it can use a lot of memory on wide graphs. DFS uses a stack (or recursion), dives deep first and uses memory proportional to the depth; it does not find shortest paths but is simpler for exploring, cycle detection and topological sort. Both are O(V + E) and both need a `visited` set on graphs with cycles.

### Topological sort

A **topological sort** orders the nodes of a **directed acyclic graph** (DAG, a directed graph with no cycles) so that every node comes after everything it depends on. It answers "in what order can I do these tasks?".

You meet it constantly: npm installs dependencies before the packages that need them; a build tool compiles imported files first; Prisma applies migrations in order; NestJS must create `PrismaModule` before the modules that inject `PrismaService`.

**Kahn's algorithm** counts how many unmet dependencies (the **in-degree**) each node has, starts with the nodes that have none, and removes them one by one.

```typescript
// deps maps each node to the nodes it depends on. Throws if there is a cycle.
function topoSort(deps: Map<string, string[]>): string[] {
  const indegree = new Map<string, number>();   // unmet dependencies per node
  const users = new Map<string, string[]>();    // dependency → nodes that need it
  for (const [node, needs] of deps) {
    indegree.set(node, indegree.get(node) ?? 0);
    for (const dep of needs) {
      indegree.set(node, (indegree.get(node) ?? 0) + 1);
      if (!indegree.has(dep)) indegree.set(dep, 0);
      users.set(dep, [...(users.get(dep) ?? []), node]);
    }
  }

  const queue = [...indegree].filter(([, d]) => d === 0).map(([n]) => n);
  const order: string[] = [];
  let head = 0;
  while (head < queue.length) {
    const node = queue[head++];
    order.push(node);
    for (const user of users.get(node) ?? []) {
      const left = indegree.get(user)! - 1;     // one dependency of 'user' is now met
      indegree.set(user, left);
      if (left === 0) queue.push(user);
    }
  }
  if (order.length !== indegree.size) throw new Error("Cycle detected");
  return order;
}

const modules = new Map([
  ["AppModule", ["UsersModule", "DonorsModule"]],
  ["DonorsModule", ["PrismaModule"]],
  ["UsersModule", ["PrismaModule"]],
  ["PrismaModule", ["ConfigModule"]],
]);
console.log(topoSort(modules));
// ["ConfigModule", "PrismaModule", "DonorsModule", "UsersModule", "AppModule"]
```

If some nodes never reach in-degree 0, they are waiting on each other in a cycle. This is exactly the situation behind NestJS's "circular dependency" error and the reason it offers `forwardRef` (Chapter 23).

### Dijkstra's shortest path

When edges have **weights** (road distances, travel times, costs), BFS no longer gives the shortest path, because fewer edges does not mean fewer kilometres.

> **The problem it solved:** In 1956 **Edsger Dijkstra**, a Dutch computer scientist, wanted a demonstration for a new computer and chose a problem anyone could understand: the shortest route between two Dutch cities. He designed the algorithm, he later said, in about twenty minutes while sitting at a café with his fiancée, without pencil and paper, and published it in 1959. Today the same idea, with many refinements, runs inside every navigation app and in network routing protocols such as OSPF.

Dijkstra keeps the best known distance to each node and always expands the **closest unfinished node next**, using a **min-heap** (priority queue, Chapter 6) to find it quickly. It requires that no edge weight is negative.

```typescript
// A small binary min-heap keyed by a number
class MinHeap<T> {
  private items: { key: number; value: T }[] = [];
  get size(): number {
    return this.items.length;
  }
  push(key: number, value: T): void {
    this.items.push({ key, value });
    let i = this.items.length - 1;
    while (i > 0) {                                     // bubble up
      const parent = Math.floor((i - 1) / 2);
      if (this.items[parent].key <= this.items[i].key) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      i = parent;
    }
  }
  pop(): { key: number; value: T } | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let i = 0;
      while (true) {                                    // sift down
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.items.length && this.items[l].key < this.items[smallest].key) smallest = l;
        if (r < this.items.length && this.items[r].key < this.items[smallest].key) smallest = r;
        if (smallest === i) break;
        [this.items[i], this.items[smallest]] = [this.items[smallest], this.items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

type Edge = { to: string; km: number };

function dijkstra(graph: Map<string, Edge[]>, source: string): Map<string, number> {
  const dist = new Map<string, number>([[source, 0]]);
  const heap = new MinHeap<string>();
  heap.push(0, source);
  while (heap.size > 0) {
    const { key: d, value: node } = heap.pop()!;
    if (d > (dist.get(node) ?? Infinity)) continue;       // an outdated heap entry, skip it
    for (const { to, km } of graph.get(node) ?? []) {
      const candidate = d + km;
      if (candidate < (dist.get(to) ?? Infinity)) {        // found a shorter way to 'to'
        dist.set(to, candidate);
        heap.push(candidate, to);
      }
    }
  }
  return dist;
}

const roads = new Map<string, Edge[]>([
  ["Gujrat", [{ to: "Lalamusa", km: 18 }, { to: "Sialkot", km: 55 }]],
  ["Lalamusa", [{ to: "Kharian", km: 15 }, { to: "Sialkot", km: 60 }]],
  ["Kharian", [{ to: "Jhelum", km: 50 }]],
  ["Sialkot", [{ to: "Jhelum", km: 120 }]],
  ["Jhelum", []],
]);
console.log(dijkstra(roads, "Gujrat").get("Jhelum")); // 83  (via Lalamusa and Kharian)
```

With a binary heap, Dijkstra is O((V + E) log V). (The road distances above are illustrative, not exact.)

### A*: Dijkstra with a sense of direction

Dijkstra expands outwards in every direction, like a ripple. **A\*** (A-star, 1968) adds a **heuristic**: an estimate of the remaining distance to the goal, such as the straight-line distance. It always expands the node with the smallest *distance so far + estimated distance left*, so it heads towards the goal and explores far fewer nodes. If the estimate never overestimates the true remaining distance, A* still finds the shortest path. Map routing, game path-finding and robot navigation use it. You rarely implement it yourself; the Google Maps Directions API (Pillpoint) or a routing engine does it for you.

> **Difference:** **BFS vs Dijkstra vs A\*.** BFS finds the fewest **edges** and ignores weights: O(V + E). Dijkstra finds the smallest **total weight** with non-negative weights, exploring outward evenly: O((V + E) log V). A* is Dijkstra plus a heuristic that steers the search towards one goal, so it explores less when you have a single destination and a good estimate.

> **From the past:** A\* was created in 1968 by **Peter Hart**, **Nils Nilsson** and **Bertram Raphael** at the Stanford Research Institute. They were working on **Shakey**, one of the first mobile robots that could plan its own actions, and it needed to find paths around obstacles in a room without trying every direction. Their paper also proved when A\* is guaranteed to find the shortest path: the heuristic must never overestimate the remaining distance. That rule is why straight-line distance is a safe heuristic on a map, since no road can be shorter than a straight line. The same algorithm later became the standard way characters find paths in video games.

### Union-find (disjoint set union)

**Union-find** tracks which items belong to the same group, and supports two operations: `find(x)` (which group is x in?) and `union(a, b)` (merge the groups of a and b). With two optimisations, **path compression** and **union by rank**, both operations are effectively O(1) on average (the exact bound grows so slowly it is below 5 for any real input).

```typescript
class UnionFind {
  private parent: number[];
  private rank: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);   // everyone is their own group
    this.rank = new Array<number>(n).fill(0);
  }
  find(x: number): number {
    if (this.parent[x] !== x) this.parent[x] = this.find(this.parent[x]);  // path compression
    return this.parent[x];
  }
  union(a: number, b: number): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;                 // already in the same group
    if (this.rank[ra] < this.rank[rb]) this.parent[ra] = rb;   // attach the shorter tree
    else if (this.rank[ra] > this.rank[rb]) this.parent[rb] = ra;
    else {
      this.parent[rb] = ra;
      this.rank[ra]++;
    }
    return true;
  }
}

const uf = new UnionFind(5);
uf.union(0, 1);
uf.union(3, 4);
console.log(uf.find(0) === uf.find(1)); // true
console.log(uf.find(1) === uf.find(3)); // false
```

> **Real-world example:** NOX groups devices into fleets, and an admin can link two fleets so that alerts are shared. "Are device 17 and device 902 in the same alert group?" after hundreds of link operations is a union-find question. The same structure powers **Kruskal's algorithm** for the cheapest way to connect all nodes (a minimum spanning tree), used when planning cables or delivery networks.

| Algorithm | Solves | Data structure | Complexity |
|---|---|---|---|
| BFS | Shortest path by edge count; levels | Queue | O(V + E) |
| DFS | Reachability, cycles, components | Stack / recursion | O(V + E) |
| Topological sort (Kahn) | Dependency order in a DAG | Queue + in-degrees | O(V + E) |
| Dijkstra | Shortest weighted path, weights ≥ 0 | Min-heap | O((V + E) log V) |
| A* | Shortest path to one goal, with a heuristic | Min-heap | Depends on the heuristic |
| Union-find | Grouping, connectivity | Parent array | ≈ O(1) per operation |

> **In one line:** BFS finds the fewest hops, DFS explores deeply, topological sort orders dependencies, Dijkstra finds the cheapest weighted route, and union-find answers "same group?" almost instantly.

## 7.14 Distance on the Earth: Haversine for BloodBridge

BloodBridge shows donors within **10 km** of a hospital. Latitude and longitude are angles on a sphere, not x and y on a flat page, so Pythagoras (`√(dx² + dy²)`) gives wrong answers: one degree of longitude is about 111 km at the equator but only about 94 km at Gujrat's latitude, and zero at the poles.

The **Haversine formula** gives the **great-circle distance**, the shortest distance along the surface of a sphere, from two latitude/longitude pairs. It treats the Earth as a sphere with a mean radius of about 6,371 km. The Earth is slightly flattened, so the result can be off by up to about 0.5%, which is far more accurate than a donor search needs.

```text
a = sin²(Δlat / 2) + cos(lat₁) × cos(lat₂) × sin²(Δlon / 2)
d = 2 × R × asin(√a)

All angles in radians. R ≈ 6371 km.
```

```typescript
const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

// Lahore to Islamabad, in a straight line
console.log(haversineKm(31.5204, 74.3587, 33.6844, 73.0479).toFixed(1)); // "270.1"
```

```dart
import 'dart:math';

const earthRadiusKm = 6371.0;
double _toRad(double deg) => deg * pi / 180;

double haversineKm(double lat1, double lon1, double lat2, double lon2) {
  final dLat = _toRad(lat2 - lat1);
  final dLon = _toRad(lon2 - lon1);
  final a = pow(sin(dLat / 2), 2) +
      cos(_toRad(lat1)) * cos(_toRad(lat2)) * pow(sin(dLon / 2), 2);
  return 2 * earthRadiusKm * asin(sqrt(a));
}
```

### Making radius search fast

Computing Haversine for every donor in the country is O(n) with expensive trigonometry per row. Two ideas make it fast.

**1. A bounding box first.** A 10 km circle fits inside a box. Checking whether a point is inside a box is two cheap comparisons, and it rejects almost everyone. Only points inside the box need the exact Haversine check.

```typescript
function boundingBox(lat: number, lon: number, radiusKm: number) {
  const dLat = radiusKm / 111.32;                          // km per degree of latitude
  const dLon = radiusKm / (111.32 * Math.cos(toRad(lat))); // shrinks away from the equator
  return { minLat: lat - dLat, maxLat: lat + dLat, minLon: lon - dLon, maxLon: lon + dLon };
}
// (This simple version ignores the poles and the 180° meridian, which is fine for Pakistan.)
```

**2. Let the database use an index.** With a B-tree index on `lat`, the condition `WHERE lat BETWEEN $1 AND $2 AND lon BETWEEN $3 AND $4` becomes an index range scan instead of reading every row, and the exact Haversine check runs only on the rows that survive. Better still, PostGIS (Chapter 29) stores locations as `geography` points with a GiST spatial index (the R-tree idea from Chapter 6), and `ST_DWithin` does the box-then-exact-check work for you.

```sql
-- PostGIS: one indexed call (location is geography(Point, 4326), distance in metres)
SELECT id, name, ST_Distance(location, ST_MakePoint($2, $1)::geography) / 1000 AS km
FROM donors
WHERE ST_DWithin(location, ST_MakePoint($2, $1)::geography, 10000)
ORDER BY km
LIMIT 20;
```

> **Common mistake:** Swapping latitude and longitude. Many libraries and formats (GeoJSON, PostGIS `ST_MakePoint`) take **longitude first** (x, y), while people and Google Maps usually say latitude first. A swapped point for Gujrat (lat 32.57, lon 74.08) lands in a completely different place, and the "nearest donors" are hundreds of kilometres away. Name your parameters `lat` and `lon` explicitly and check one known distance in a test.

> **Real-world example:** The BloodBridge NestJS endpoint `GET /donors/nearby?lat=32.57&lon=74.08&radiusKm=10&group=A+` sends the PostGIS query above through Prisma's `$queryRaw` (Chapter 31). The Flutter app then uses the Dart `haversineKm` only for display ("2.4 km away") on the 20 rows it received, never for searching. The database does the O(log n) indexed search; the phone does 20 cheap calculations.

> **In one line:** Use Haversine for distance on a sphere, filter with a cheap bounding box first, and let a spatial index in the database do the searching.

> **Looking ahead:** The "find the nearest" problem you just solved for donors is now everywhere in AI. Search with embeddings (Volume 2, Chapter 7) asks for the nearest vectors among millions, each with hundreds of dimensions instead of two. Exact search is too slow at that size, so tools such as pgvector use **approximate** nearest neighbour indexes like HNSW, which accept a small chance of missing the true nearest item in exchange for huge speed-ups. Expect more applications to mix both kinds of search, for example "nearest donors within 10 km whose notes match this request". What to learn now: understand the trade-off between exact and approximate answers, and learn how a bounding-box filter and an index work together, because the same ideas carry over.

## 7.15 String algorithms: the basics

Strings are arrays of characters (with the UTF-16 and Unicode subtleties from Chapter 1), so most array patterns apply. A few string-specific ideas are worth knowing.

**Anagram check by counting.** Two words are anagrams if they contain the same letters with the same counts: O(n) with a frequency map, instead of sorting both in O(n log n).

```typescript
function isAnagram(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const counts = new Map<string, number>();
  for (const ch of a) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const ch of b) {
    const left = (counts.get(ch) ?? 0) - 1;
    if (left < 0) return false;          // b has a letter a does not
    counts.set(ch, left);
  }
  return true;
}
console.log(isAnagram("listen", "silent")); // true
```

**Substring search.** `text.includes(pattern)` checks whether `pattern` occurs in `text`. The naive method tries every start position, O(n × m) in the worst case. Cleverer algorithms avoid re-checking characters: **KMP** (Knuth–Morris–Pratt, 1977) precomputes how far to jump after a mismatch and runs in O(n + m); **Rabin–Karp** compares rolling hashes of each window; **Boyer–Moore** skips ahead using the last character of the pattern. Built-in string search in V8, Dart and CPython already uses fast algorithms, so you call `includes`, `contains` or `in`. Know the names for interviews.

**Building strings.** Strings are immutable, so `s += piece` in a loop may create a new string each time. Engines optimise this well in simple cases, but the reliable habit is to collect pieces in an array and `join` once (`StringBuffer` in Dart, `"".join(parts)` in Python).

**Edit distance (Levenshtein distance).** The minimum number of single-character insertions, deletions or replacements that turn one string into another. It is a DP over two prefixes, like LCS, and it is the basis of "did you mean ...?" suggestions.

```typescript
function editDistance(a: string, b: string): number {
  // dp[i][j] = edits to turn the first i chars of a into the first j chars of b
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,          // delete a character from a
        dp[i][j - 1] + 1,          // insert a character into a
        dp[i - 1][j - 1] + cost,   // replace it (or keep it if equal)
      );
    }
  }
  return dp[a.length][b.length];
}
console.log(editDistance("kitten", "sitting")); // 3
console.log(editDistance("panadol", "panadool")); // 1
```

> **Real-world example:** Pillpoint users type medicine names quickly on their phones: "panadool", "augmenten". An exact `WHERE name = $1` finds nothing. For a small list, edit distance ≤ 2 gives good suggestions. For a whole catalogue in PostgreSQL, the `pg_trgm` extension compares sets of three-letter chunks with an index (Chapter 29), which scales far better than running Levenshtein against every row.

> **In one line:** Count characters for anagrams, trust the built-in substring search but know KMP by name, join strings instead of concatenating in loops, and use edit distance for fuzzy matching.

## 7.16 How to approach a coding interview

Interviewers judge **how you think** as much as whether your final code passes. A candidate who talks through a clear plan and reaches a working O(n²) solution often does better than one who silently writes half of a clever O(n) solution. Use the same method every time.

1. **Understand the problem.** Repeat it in your own words. Ask about the input: can it be empty? Sorted? Negative numbers? Duplicates? How large is n? What should happen if there is no answer?
2. **Work through examples.** Write one normal example and one or two edge cases by hand, with the expected output. This catches misunderstandings before you write code.
3. **State a brute-force solution.** Say the simplest correct idea and its complexity: "I could check every pair, which is O(n²)." It proves you can solve the problem and gives you something to improve.
4. **Optimise.** Ask the pattern questions: Is it sorted, or can I sort it (binary search, two pointers)? Do I need "seen before?" (hash map)? Is it a contiguous range (sliding window, prefix sums)? Is it a grid or network (BFS/DFS)? Do sub-problems repeat (DP)? Use the input limits (section 7.5) to guess the target complexity.
5. **Write the code.** Use clear names. Talk while you write. Handle edge cases explicitly.
6. **Test by hand.** Walk your examples through the code line by line, tracking variables. Then try the edge cases: empty, one element, all equal.
7. **State the complexity.** Time and space, with a one-sentence reason. Mention trade-offs: "This uses O(n) extra memory to get O(n) time."

> **Tip:** When you are stuck, say so and think out loud: "A hash map would give me O(1) lookups, so let me see what I would need to look up." Interviewers can only give hints if they know where you are. Silence looks the same as being lost.

> **Common mistake:** Starting to type immediately. Most failed interview answers solve the wrong problem or miss an edge case that two minutes of questions and examples would have revealed. Spend the first few minutes on steps 1 and 2.

> **Looking ahead:** Because AI assistants can now solve most classic puzzle problems instantly, many companies are already rethinking take-home tests and online coding rounds. Expect more interviews to happen live, with more weight on explaining trade-offs, reading and debugging existing code, and reasoning about why a solution is fast or slow. Some companies may even let candidates use AI tools and judge how well they check the output. The patterns in this chapter will still matter, because you cannot judge an answer you do not understand. What to learn now: practise saying your reasoning out loud and explaining the complexity of code you did not write.

## 7.17 Thirteen classic interview problems, solved

Each problem shows the idea, the full TypeScript solution and its complexity. All of them were run against test cases. Try each one yourself before reading the solution.

### 1. Two Sum

*Given an array of numbers and a target, return the indexes of two numbers that add up to the target.*

Brute force checks every pair, O(n²). Better: walk once, and for each number ask a map "have I already seen `target − x`?".

```typescript
function twoSum(nums: number[], target: number): [number, number] | null {
  const indexOf = new Map<number, number>();       // value → index where we saw it
  for (let i = 0; i < nums.length; i++) {
    const j = indexOf.get(target - nums[i]);
    if (j !== undefined) return [j, i];
    indexOf.set(nums[i], i);       // store AFTER checking, so i is never paired with itself
  }
  return null;
}
console.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]
```

O(n) time, O(n) space. If the array were sorted, two pointers would give O(1) space.

### 2. Valid Parentheses

*Given a string of `()[]{}`, decide whether every bracket is closed in the correct order.*

The most recent unclosed bracket must be closed first: that is a **stack**.

```typescript
function isValid(s: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of s) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;   // wrong type, or nothing to close
    }
  }
  return stack.length === 0;                         // anything left open is invalid
}
console.log(isValid("({[]})"), isValid("(]"), isValid("((")); // true false false
```

O(n) time, O(n) space.

### 3. Reverse a Linked List

*Reverse a singly linked list and return the new head.*

Walk the list once, turning each `next` pointer around. Keep three references: `prev`, `curr` and the saved `next`.

```typescript
class ListNode {
  constructor(public val: number, public next: ListNode | null = null) {}
}

function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let curr = head;
  while (curr !== null) {
    const next = curr.next;   // save the rest of the list
    curr.next = prev;         // turn this pointer around
    prev = curr;              // move both references one step forward
    curr = next;
  }
  return prev;                // the old tail is the new head
}
```

```text
before:  1 → 2 → 3 → null
step 1:  null ← 1    2 → 3 → null
step 2:  null ← 1 ← 2    3 → null
step 3:  null ← 1 ← 2 ← 3          return 3
```

O(n) time, O(1) space. A recursive version also works but uses O(n) stack space.

### 4. Merge Intervals

*Given time intervals, merge all overlapping ones.* For example, merge a donor's overlapping availability slots.

Sort by start time. Then each interval either overlaps the last merged one (extend it) or starts a new one.

```typescript
function mergeIntervals(intervals: [number, number][]): [number, number][] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [[...sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) last[1] = Math.max(last[1], end);   // overlap: extend
    else merged.push([start, end]);                            // gap: new interval
  }
  return merged;
}
console.log(mergeIntervals([[8, 10], [1, 3], [2, 6], [15, 18]])); // [[1, 6], [8, 10], [15, 18]]
```

O(n log n) time for the sort, O(n) space for the output.

### 5. Top K Frequent Elements

*Return the k most frequent values.* For example, the k most searched medicines in Pillpoint.

Count with a map, then put values into **buckets** by frequency (a frequency can be at most n) and read the buckets from the highest. This avoids a full sort.

```typescript
function topKFrequent(nums: number[], k: number): number[] {
  const count = new Map<number, number>();
  for (const n of nums) count.set(n, (count.get(n) ?? 0) + 1);
  const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
  for (const [value, freq] of count) buckets[freq].push(value);   // bucket index = frequency
  const result: number[] = [];
  for (let freq = buckets.length - 1; freq > 0 && result.length < k; freq--) {
    for (const value of buckets[freq]) {
      result.push(value);
      if (result.length === k) break;
    }
  }
  return result;
}
console.log(topKFrequent([1, 1, 1, 2, 2, 3], 2)); // [1, 2]
```

O(n) time and space. Alternatives: sort the counts, O(n log n); or keep a min-heap of size k, O(n log k), which is best when the data is a stream.

### 6. LRU Cache

*Design a cache with a fixed capacity that evicts the **least recently used** entry when full. `get` and `put` must be O(1).*

The classic answer is a hash map plus a doubly linked list. In JavaScript, a `Map` already remembers **insertion order**, so deleting and re-inserting a key moves it to the "most recent" end, and the first key is always the least recent.

```typescript
class LRUCache<K, V> {
  private map = new Map<K, V>();
  constructor(private readonly capacity: number) {}

  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key)!;
    this.map.delete(key);              // move to the most-recent end
    this.map.set(key, value);
    return value;
  }

  put(key: K, value: V): void {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as K;   // first key = least recently used
      this.map.delete(oldest);
    }
  }
}

const cache = new LRUCache<string, number>(2);
cache.put("a", 1);
cache.put("b", 2);
cache.get("a");                 // "a" is now most recent
cache.put("c", 3);              // evicts "b"
console.log(cache.get("b"));    // undefined
```

O(1) for both operations. In an interview, mention the hash map + doubly linked list design (Chapter 6) too, because the interviewer may ask you to build it without relying on `Map` ordering.

> **Real-world example:** ScamShield AI can put an LRU cache in front of the OpenAI API: the same viral scam message is checked thousands of times, so caching the verdict by a hash of the message saves money and latency. Redis can apply the same idea across servers with its `allkeys-lru` eviction policy (Chapter 24).

### 7. Number of Islands

*Given a grid of `"1"` (land) and `"0"` (water), count the islands. Cells connect up, down, left and right.*

Scan the grid. Each time you find unvisited land, count one island and flood-fill (DFS or BFS) everything connected to it so it is not counted again.

```typescript
function numIslands(grid: string[][]): number {
  const rows = grid.length;
  const cols = rows === 0 ? 0 : grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let islands = 0;

  const flood = (r0: number, c0: number) => {        // iterative DFS: no stack overflow
    const stack: [number, number][] = [[r0, c0]];
    seen[r0][c0] = true;
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      for (const [dr, dc] of directions) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
            grid[nr][nc] === "1" && !seen[nr][nc]) {
          seen[nr][nc] = true;
          stack.push([nr, nc]);
        }
      }
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "1" && !seen[r][c]) {
        islands++;
        flood(r, c);
      }
    }
  }
  return islands;
}
```

O(rows × cols) time and space: each cell is visited once. The same idea finds "clusters" of NOX devices on a map grid.

### 8. Climbing Stairs

*You can climb 1 or 2 steps at a time. How many different ways reach step n?*

To reach step n, your last move was from step n − 1 or n − 2, so `ways(n) = ways(n − 1) + ways(n − 2)`: Fibonacci in disguise. Keep only the last two values.

```typescript
function climbStairs(n: number): number {
  let twoBack = 1;     // ways to reach step 0
  let oneBack = 1;     // ways to reach step 1
  for (let i = 2; i <= n; i++) [twoBack, oneBack] = [oneBack, oneBack + twoBack];
  return oneBack;
}
console.log(climbStairs(5)); // 8
```

O(n) time, O(1) space.

### 9. Longest Substring Without Repeating Characters

*Return the length of the longest substring with no repeated character.*

A variable-size sliding window. Move `end` forward; if the new character already appears inside the window, jump `start` to just after its last position.

```typescript
function lengthOfLongestSubstring(s: string): number {
  const lastSeen = new Map<string, number>();   // character → last index
  let start = 0;
  let best = 0;
  for (let end = 0; end < s.length; end++) {
    const prev = lastSeen.get(s[end]);
    if (prev !== undefined && prev >= start) start = prev + 1;   // only if inside the window
    lastSeen.set(s[end], end);
    best = Math.max(best, end - start + 1);
  }
  return best;
}
console.log(lengthOfLongestSubstring("abcabcbb")); // 3 ("abc")
console.log(lengthOfLongestSubstring("abba"));     // 2
```

O(n) time, O(alphabet size) space. The `prev >= start` check is the subtle part: without it, `"abba"` gives the wrong answer, because the old `a` is outside the window.

### 10. Search in a Rotated Sorted Array

*A sorted array was rotated at an unknown point, for example `[4, 5, 6, 7, 0, 1, 2]`. Find a target in O(log n).*

At any `mid`, at least one half (`lo..mid` or `mid..hi`) is still properly sorted. Check whether the target lies inside the sorted half; if so, search there, otherwise search the other half.

```typescript
function searchRotated(nums: number[], target: number): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {                                   // left half is sorted
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {                                                       // right half is sorted
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
console.log(searchRotated([4, 5, 6, 7, 0, 1, 2], 0)); // 4
```

O(log n) time, O(1) space (assuming no duplicate values).

### 11. Best Time to Buy and Sell Stock

*Given daily prices, find the largest profit from one buy followed by one later sell.*

Walk once, tracking the lowest price so far and the best profit if you sold today.

```typescript
function maxProfit(prices: number[]): number {
  let minSoFar = Infinity;
  let best = 0;
  for (const p of prices) {
    minSoFar = Math.min(minSoFar, p);
    best = Math.max(best, p - minSoFar);
  }
  return best;
}
console.log(maxProfit([7, 1, 5, 3, 6, 4])); // 5 (buy at 1, sell at 6)
```

O(n) time, O(1) space.

### 12. Product of Array Except Self

*Return an array where each element is the product of all the other elements, without using division, in O(n).*

The answer at `i` is (product of everything left of i) × (product of everything right of i). Two passes: left-to-right fills the left products, right-to-left multiplies in the right products.

```typescript
function productExceptSelf(nums: number[]): number[] {
  const out = new Array<number>(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i++) {
    out[i] = left;          // product of everything before i
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    out[i] *= right;        // times product of everything after i
    right *= nums[i];
  }
  return out;
}
console.log(productExceptSelf([1, 2, 3, 4])); // [24, 12, 8, 6]
```

O(n) time, O(1) extra space besides the output. This is prefix sums with multiplication.

### 13. Maximum Subarray (Kadane's algorithm)

*Find the largest sum of any contiguous subarray.*

At each position, the best subarray ending here either extends the previous one or starts fresh, whichever is larger. This is a one-variable DP.

```typescript
function maxSubArray(nums: number[]): number {
  let current = nums[0];        // best sum of a subarray ending at i
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);   // start fresh, or extend
    best = Math.max(best, current);
  }
  return best;
}
console.log(maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4])); // 6 ([4, -1, 2, 1])
```

O(n) time, O(1) space. Starting from `nums[0]` (not 0) makes all-negative input correct.

| # | Problem | Pattern | Time | Space |
|---|---|---|---|---|
| 1 | Two Sum | Hash map | O(n) | O(n) |
| 2 | Valid Parentheses | Stack | O(n) | O(n) |
| 3 | Reverse Linked List | Pointer manipulation | O(n) | O(1) |
| 4 | Merge Intervals | Sort + sweep | O(n log n) | O(n) |
| 5 | Top K Frequent | Counting + buckets | O(n) | O(n) |
| 6 | LRU Cache | Hash map + ordering | O(1) per op | O(capacity) |
| 7 | Number of Islands | Grid DFS/BFS | O(rows × cols) | O(rows × cols) |
| 8 | Climbing Stairs | 1-D DP | O(n) | O(1) |
| 9 | Longest Substring | Sliding window | O(n) | O(alphabet) |
| 10 | Rotated Array Search | Modified binary search | O(log n) | O(1) |
| 11 | Buy and Sell Stock | Running minimum | O(n) | O(1) |
| 12 | Product Except Self | Prefix/suffix products | O(n) | O(1) extra |
| 13 | Maximum Subarray | Kadane (DP) | O(n) | O(1) |

## 7.18 Putting it all together: nearest compatible donors

Here is a realistic BloodBridge feature that combines hashing, filtering order, the Haversine formula, a bounding box and a top-k selection. A hospital needs **A+** blood. Find the 5 nearest donors within 10 km who can give to an A+ patient and are past their 90-day cooldown.

The first version is what most developers write first: correct, readable, and wasteful.

```typescript
// nearest.ts (version 1): correct but does expensive work for everyone
function nearestNaive(donors: Donor[], patientGroup: BloodGroup, lat: number,
                      lon: number, radiusKm: number, k: number, now: number) {
  return donors
    .filter((d) => CAN_RECEIVE_FROM[patientGroup].includes(d.group))
    .filter((d) => d.lastDonation === null || now - d.lastDonation >= COOLDOWN_MS)
    .map((d) => ({ donor: d, km: haversineKm(lat, lon, d.lat, d.lon) }))   // trig for all
    .filter((r) => r.km <= radiusKm)
    .sort((a, b) => a.km - b.km)          // sorts every match
    .slice(0, k);
}
```

The second version applies the lessons of this chapter: O(1) checks first, cheap box test before trigonometry, and a bounded list of the best k instead of a full sort.

```typescript
// nearest.ts (version 2): the same answer with less work. Run with: npx tsx nearest.ts
type BloodGroup = "O-" | "O+" | "A-" | "A+" | "B-" | "B+" | "AB-" | "AB+";
type Donor = { id: number; group: BloodGroup; lat: number; lon: number;
               lastDonation: number | null };   // epoch ms, null = never donated

// Which donor groups can give red cells to each patient group
const CAN_RECEIVE_FROM: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};
const COOLDOWN_MS = 90 * 86_400_000;
// haversineKm and toRad as in section 7.14

function nearestFast(donors: Donor[], patientGroup: BloodGroup, lat: number,
                     lon: number, radiusKm: number, k: number, now: number) {
  const allowed = new Set(CAN_RECEIVE_FROM[patientGroup]);    // O(1) lookups
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.cos(toRad(lat)));
  const best: { donor: Donor; km: number }[] = [];             // sorted, never more than k

  for (const d of donors) {
    if (!allowed.has(d.group)) continue;                                    // cheapest test
    if (d.lastDonation !== null && now - d.lastDonation < COOLDOWN_MS) continue;
    if (Math.abs(d.lat - lat) > dLat || Math.abs(d.lon - lon) > dLon) continue; // the box
    const km = haversineKm(lat, lon, d.lat, d.lon);                         // only now: trig
    if (km > radiusKm) continue;
    if (best.length === k && km >= best[k - 1].km) continue;                // not top k
    let i = best.length;                // insertion-sort step into a list of at most k items
    best.push({ donor: d, km });
    while (i > 0 && best[i - 1].km > km) {
      best[i] = best[i - 1];
      i--;
    }
    best[i] = { donor: d, km };
    if (best.length > k) best.pop();
  }
  return best;
}
```

With 200,000 generated donors spread around Gujrat, both versions returned identical results. After a JIT warm-up, version 1 took about 110 ms and version 2 about 55 ms in one test run on a laptop. Your numbers will differ, but the ratio is typical.

| Step | Version 1 | Version 2 |
|---|---|---|
| Group check | `includes` on a small array | `Set.has`, O(1) |
| Haversine calls | Every compatible, eligible donor | Only donors inside the box |
| Ordering | Sort all matches, O(m log m) | Keep the best k, O(m × k) with tiny k |
| Overall | O(n) scan, heavy constant | O(n) scan, light constant |

Both are still **O(n)**: they read every donor. Halving the constant is useful, but at 5 million donors the real fix is not to scan at all. Move the search into PostgreSQL with a spatial index (section 7.14), so the database reads only the rows near the hospital, O(log n + matches). The NestJS service then becomes a thin layer: validate the request, run one indexed query, apply the cooldown rule, and return 5 rows.

```text
Flutter app            NestJS API                    PostgreSQL + PostGIS
───────────            ──────────                    ────────────────────
tap "Find donors" ──►  GET /donors/nearby
                       validate lat, lon, group
                       one $queryRaw with
                       ST_DWithin + ORDER BY + LIMIT ──►  GiST index lookup
                                                         O(log n + matches)
                  ◄──  5 donors + km  ◄───────────────
show "2.4 km away"
```

> **Key idea:** Optimise in this order. First choose the right **complexity** (an index instead of a scan, a `Set` instead of `includes`). Then reduce **round trips** (one query, not N). Only then tune **constants** (cheap checks before expensive ones). Measure before and after each change.

## Algorithms cheat sheet

| If the problem says... | Think of... | Typical cost |
|---|---|---|
| "Sorted array", "find position" | Binary search, lower/upper bound | O(log n) |
| "Minimum X such that it works" | Binary search on the answer | O(n log range) |
| "Pair with sum", "palindrome", "in place" | Two pointers | O(n) |
| "Contiguous subarray/substring", "at most k" | Sliding window | O(n) |
| "Sum of a range", many times | Prefix sums | O(1) per query |
| "Seen before?", "count", "group by" | Hash map / set | O(n) |
| "Most recent unmatched", "undo", "brackets" | Stack | O(n) |
| "Top k", "smallest/largest so far", "schedule next" | Heap | O(n log k) |
| "Shortest path", unweighted, "levels" | BFS | O(V + E) |
| "All connected", "islands", "explore" | DFS / flood fill | O(V + E) |
| "Order with dependencies", "prerequisites" | Topological sort | O(V + E) |
| "Cheapest route", weighted | Dijkstra | O((V + E) log V) |
| "Same group?", "connect" | Union-find | ≈ O(1) per operation |
| "Number of ways", "min/max cost", repeated sub-problems | Dynamic programming | Usually O(n) to O(n²) |
| "All combinations/permutations", small n | Backtracking | O(2ⁿ) or O(n!) |
| "Within 10 km" | Bounding box + Haversine, PostGIS index | O(log n + matches) with an index |

## Chapter summary

- An **algorithm** is a finite, exact procedure from input to output. Make it **correct** first (edge cases, loop invariants), then efficient.
- **Complexity** describes how work grows with input size n. **Big-O** is an upper bound, **Big-Ω** a lower bound and **Big-Θ** the exact growth; in practice "Big-O" means the tightest bound. Drop constants and lower-order terms.
- Measure **time** and **space**. Quote the **worst case** unless told otherwise. **Amortised** cost averages occasional expensive operations over a sequence, as with array `push`.
- O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!). O(n²) on a million items takes hours; use input limits to choose a target complexity.
- Read complexity by adding sequential steps, multiplying nested loops, and spotting halving (log n). Watch the **hidden loops** in `includes`, `slice`, `shift`, spread inside `reduce`, and `await` inside loops.
- **Recursion** needs a base case and costs one stack frame per level. Deep recursion overflows; convert it to a loop with an explicit stack. JavaScript engines do not reliably optimise tail calls.
- **Linear search** is O(n) on any data; **binary search** is O(log n) on sorted data. Lower and upper bound find ranges; binary search also works over possible answers.
- Simple sorts are O(n²); merge, quick and heap sort are O(n log n); counting and radix sort beat n log n for special data. **Stable** sorts keep equal elements in order. JavaScript and Python use stable Timsort-family sorts; Dart's `sort` is not guaranteed stable; PostgreSQL `ORDER BY` needs a unique tie-breaker.
- Pass a compare function to JavaScript's `sort`, and avoid sorting state in place.
- **Two pointers**, **sliding windows**, **prefix sums** and **hashing** turn many O(n²) problems into O(n).
- **Divide and conquer** splits and combines; **greedy** takes the locally best step and is only right for some problems; **backtracking** tries every choice with pruning.
- **Dynamic programming** stores answers to overlapping sub-problems: **memoisation** top-down, **tabulation** bottom-up.
- **BFS** finds shortest paths by edges, **DFS** explores and detects cycles, **topological sort** orders dependencies, **Dijkstra** finds the cheapest weighted path, **A\*** adds a heuristic, and **union-find** tracks groups.
- **Haversine** computes distance on the Earth; combine it with a **bounding box** and a **spatial index** for radius search.
- In interviews: understand, give examples, state brute force, optimise with patterns, code, test by hand, and state complexity.

## Key terms

| Term | Simple meaning |
|---|---|
| Algorithm | An exact, finite list of steps from input to output |
| Loop invariant | A statement that stays true on every loop iteration |
| Time complexity | How the number of steps grows with input size |
| Space complexity | How much extra memory an algorithm needs as input grows |
| Big-O | Upper bound on growth: "no faster than" |
| Big-Ω (Omega) | Lower bound on growth: "no slower than" |
| Big-Θ (Theta) | Exact growth, within constant factors |
| Worst / average / best case | The slowest, typical and fastest inputs of a given size |
| Amortised cost | Average cost per operation over a long sequence |
| Logarithm (log n) | How many times you can halve n before reaching 1 |
| Recursion | A function calling itself on a smaller problem |
| Base case | The input a recursive function answers directly |
| Tail call | A call that is the last action of a function |
| Linear search | Checking items one by one |
| Binary search | Halving a sorted range on each step |
| Lower / upper bound | First position ≥ x / first position > x |
| Stable sort | A sort that keeps equal items in their original order |
| Pivot | The element quicksort partitions around |
| Partition | Rearranging so smaller items are left and larger are right |
| Timsort | The stable, run-aware sort used by Python and V8 |
| Two pointers | Two indexes moving through data to avoid checking all pairs |
| Sliding window | A moving contiguous range updated incrementally |
| Prefix sum | Running totals that make range sums one subtraction |
| Divide and conquer | Split, solve the parts, combine |
| Greedy algorithm | Always take the best-looking choice now |
| Backtracking | Build choices one at a time and undo dead ends |
| Pruning | Stopping a search branch that cannot succeed |
| Dynamic programming | Solving overlapping sub-problems once and reusing answers |
| Memoisation | Caching results of a recursive function |
| Tabulation | Filling a DP table bottom-up with loops |
| BFS / DFS | Breadth-first (layers, queue) / depth-first (deep, stack) search |
| DAG | Directed graph with no cycles |
| Topological sort | Ordering a DAG so dependencies come first |
| In-degree | Number of edges coming into a node |
| Dijkstra's algorithm | Shortest weighted paths with non-negative weights |
| Heuristic | An informed estimate used to guide a search |
| Union-find | A structure that merges groups and answers "same group?" |
| Haversine formula | Great-circle distance between two latitude/longitude points |
| Bounding box | A rectangle used as a cheap first filter |
| Edit distance | Fewest single-character edits between two strings |

## Exercises

1. State the time and space complexity of each function in section 7.6 and explain each answer in one sentence.
2. Write a function that returns `true` if any two donors in an array share a phone number. Write an O(n²) version and an O(n) version, and time both with 20,000 random donors.
3. Run `[10, 9, 1, 100].sort()` in Node.js and explain the result. Then sort an array of `{ name, km }` objects by distance, using name as a tie-breaker, without mutating the original array.
4. Implement `lowerBound` and use it to count how many readings in a sorted array of timestamps fall between two times.
5. Write `factorial` iteratively and recursively in TypeScript, Dart and Python. Find the input that makes the Python recursive version fail and explain why.
6. Rewrite `countNodes` for a nested comment tree (`{ text, replies: Comment[] }`) both recursively and with an explicit stack. Build a comment chain 100,000 levels deep and compare.
7. Implement merge sort for an array of donors sorted by `lastDonation`, keeping it stable. Write a test that proves stability.
8. Given hourly donation counts for a month, answer 1,000 random "total between hour a and hour b" queries in O(1) each using prefix sums.
9. Implement a sliding-window rate limiter `allow(userId, now)` that permits at most 5 calls per user in any 60-second window.
10. Solve "minimum coins" with memoisation, then with tabulation. Show an input where the greedy approach fails.
11. Model five cities and road distances near your home as a weighted graph and run Dijkstra from your city. Then run BFS on the same graph and explain why the answers differ.
12. Write a topological sort for NestJS modules and make it report **which** modules form a cycle when one exists.
13. Using `haversineKm`, write a test that checks the Lahore to Islamabad distance is about 270 km. Then write the PostGIS query that returns donors within 10 km, and explain which index it needs.
14. Solve five of the thirteen interview problems in section 7.17 in Dart or Python without looking at the solutions, then compare with the TypeScript versions.

## Interview questions

> **Interview:** What is Big-O notation, and why do we drop constants?

Big-O describes an upper bound on how an algorithm's running time or memory grows as the input size grows. We drop constant factors and lower-order terms because they depend on the machine, the language and how you count a step, while the growth rate is what decides behaviour at large sizes. An O(n) algorithm with a big constant will eventually beat an O(n²) one with a small constant. In practice people say Big-O but mean the tight bound, Big-Θ; Big-Ω is the lower bound. For small inputs constants can dominate, so you still measure.

> **Interview:** What is amortised complexity? Give an example.

Amortised complexity is the average cost per operation over a worst-case sequence of operations. The standard example is appending to a dynamic array. Most appends write into spare capacity in O(1), but occasionally the array is full, so it allocates a larger block, usually about one and a half to two times the size, and copies everything in O(n). Because the capacity grows geometrically, the total copying over n appends is less than about 2n, so each append is O(1) amortised. Unlike average-case analysis, this guarantee does not depend on random input.

> **Interview:** When is binary search applicable, and what are the common bugs?

Binary search applies when the data is sorted by the key you search on, or more generally when a yes/no condition over a range changes from false to true exactly once. That is why it also works for "binary search on the answer". Common bugs are using `lo < hi` when the range is inclusive, so the last element is never checked; updating with `lo = mid` instead of `mid + 1`, which loops forever; computing `(lo + hi) / 2` with fixed-size integers, which can overflow; and searching data that is unsorted or sorted by a different key. Writing down the loop invariant prevents most of them.

> **Interview:** Compare merge sort and quicksort. Which does JavaScript use?

Both are O(n log n) on average. Merge sort guarantees O(n log n) in the worst case and is stable, but needs O(n) extra memory. Quicksort sorts in place with O(log n) stack space and is usually faster in practice because of cache locality, but it has an O(n²) worst case with bad pivots and is not stable. Random or median-of-three pivots, or switching to heap sort as introsort does, prevent the worst case. V8, the engine in Node.js and Chrome, uses Timsort, a stable hybrid of merge sort and insertion sort, and the ECMAScript specification has required `Array.prototype.sort` to be stable since ES2019.

> **Interview:** What does it mean for a sort to be stable, and when does it matter?

A stable sort keeps elements that compare as equal in their original relative order. It matters when you sort by several keys in turn, for example first by registration date and then by blood group, so that within each group the earlier order survives. It also matters in user interfaces where clicking column headers should not shuffle equal rows. If your sort is not stable, as with Dart's `List.sort` or PostgreSQL's `ORDER BY`, add a unique tie-breaker such as the ID to the comparison.

> **Interview:** Explain the difference between memoisation and tabulation.

Both are dynamic programming techniques that store answers to overlapping sub-problems. Memoisation is top-down: you write the natural recursive solution and cache each result, so only the sub-problems actually reached are computed, but recursion depth can overflow the stack. Tabulation is bottom-up: you define a table, fill it in dependency order with loops starting from the base cases, and read the answer at the end. It has no recursion overhead and often allows reducing memory to a few variables, as with Fibonacci. A good workflow is to find the recurrence with memoisation and then convert to tabulation.

> **Interview:** When would you use BFS instead of DFS?

Use BFS when you need the shortest path in an unweighted graph or anything defined by levels, such as degrees of connection or the minimum number of moves, because BFS visits nodes in order of distance from the start. Use DFS for exhaustive exploration, connected components, cycle detection, topological sorting and backtracking, where depth-first order is natural and memory is proportional to depth rather than width. Both run in O(V + E), and both need a visited set on graphs with cycles. For weighted shortest paths neither is enough; use Dijkstra.

> **Interview:** How would you find all donors within 10 km of a location among millions of rows?

I would not compute the distance for every row in application code, because that is a full O(n) scan. I would store locations in PostgreSQL with PostGIS as `geography` points with a GiST spatial index, and query with `ST_DWithin(location, point, 10000)`, which uses the index to find candidates near the point and then applies the exact distance check. Then I would order by `ST_Distance` and use `LIMIT`, with an ID tie-breaker. Without PostGIS, a bounding-box condition on indexed latitude and longitude columns followed by the Haversine formula gives a similar effect. Distances shown on the device can be computed locally with Haversine for the few rows returned.

> **Interview:** Design an LRU cache with O(1) get and put.

Combine a hash map with a doubly linked list. The map goes from key to list node, giving O(1) lookup. The list keeps nodes in order of use, with the most recent at the head. On `get`, find the node through the map and move it to the head, which is O(1) because the node has previous and next pointers. On `put`, update or insert the node at the head, and if the size exceeds capacity, remove the tail node and delete its key from the map. In JavaScript the same behaviour can be built on `Map`, which preserves insertion order: deleting and re-inserting a key on access moves it to the end, and the first key is always the least recently used.
