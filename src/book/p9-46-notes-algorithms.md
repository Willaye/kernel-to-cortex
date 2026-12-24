# Chapter 46: Revision Notes: Algorithms

These notes are a fast review of Chapter 7 (Algorithms and Complexity), for the night before an interview or a quick refresh before a hard feature. They do not teach from zero. Each section lists the points to remember, one short code example, one trap to avoid, and the exact section of Chapter 7 where the full explanation lives. Chapter 6 (Data Structures) and Chapter 45 (Revision Notes: Data Structures) cover the containers these algorithms work on, and Chapter 10 (Professional Practices) covers how to present your thinking in an interview. All examples are in TypeScript unless the language itself is the point. Every code block runs as written with `npx tsx file.ts`, `python3 file.py` or `dart run file.dart`.

**What you will revise in this chapter**

- Big-O, Big-Θ, Big-Ω, time and space, worst, average and amortised cost
- Reading complexity from code and spotting hidden loops
- Recursion, the call stack and converting recursion to loops
- Linear search, binary search, lower and upper bound, binary search on the answer
- The sorting algorithms, stability, and what the built-in sorts do
- Two pointers, sliding window, prefix sums and hashing
- Divide and conquer, backtracking and greedy algorithms
- Dynamic programming: memoisation, tabulation and the classic problems
- BFS, DFS, topological sort, Dijkstra, A\* and union-find
- Haversine distance, string basics and a method for coding interviews

> **Analogy:** Chapter 7 used **the paper register at a city blood bank**. A clerk who reads every page is doing a linear search. A clerk who opens a sorted register in the middle is doing a binary search. How fast the clerk gets slower as the register grows from one book to a whole shelf is complexity. Keep this clerk in mind while you revise.

## 46.1 Complexity: Big-O, Big-Θ and Big-Ω

- **Complexity** describes how the work grows as the input size **n** grows. You count steps, not seconds, because seconds depend on the machine.
- **Big-O** is an upper bound ("grows no faster than"). **Big-Ω** is a lower bound. **Big-Θ** is the exact growth. In everyday speech "Big-O" means the tightest bound you can give.
- Drop constants and smaller terms: `3n² + 5n + 20` is O(n²).
- Quote the **worst case** unless asked otherwise. **Amortised** cost is the average per operation over a long sequence, such as `push` on a dynamic array: O(1) amortised, O(n) for the rare resize.
- **Space complexity** counts extra memory, including the recursion stack. The input itself is usually not counted.

| Class | Name | n = 1,000,000 needs about | Typical example |
|---|---|---|---|
| O(1) | Constant | 1 step | Array index, hash lookup |
| O(log n) | Logarithmic | 20 steps | Binary search, B-tree lookup |
| O(n) | Linear | 1 million | One loop, linear search |
| O(n log n) | Linearithmic | 20 million | Merge sort, built-in sort |
| O(n²) | Quadratic | 10¹² (hours) | All pairs, nested loops |
| O(2ⁿ) | Exponential | Impossible past n ≈ 40 | All subsets, naive Fibonacci |
| O(n!) | Factorial | Impossible past n ≈ 12 | All orderings |

Use the input limit to pick a target. A computer does roughly 10⁸ simple steps per second in a fast language and fewer in JavaScript or Python.

| Input limit | Target complexity |
|---|---|
| n ≤ 12 | O(n!) is fine |
| n ≤ 25 | O(2ⁿ) |
| n ≤ 5,000 | O(n²) |
| n ≤ 10⁶ | O(n log n) or O(n) |
| n ≤ 10¹⁸ | O(log n) or O(1) |

```typescript
// O(n) time, O(1) extra space: one pass, two variables
function maxAndMin(xs: number[]): [number, number] {
  let max = -Infinity;
  let min = Infinity;
  for (const x of xs) {
    if (x > max) max = x;
    if (x < min) min = x;
  }
  return [max, min];
}

console.log(maxAndMin([7, 2, 9, 4])); // [ 9, 2 ]
```

> **Difference:** **Big-O vs Big-Θ.** Big-O only promises "no worse than", so linear search is technically O(n²) as well as O(n). Big-Θ says "exactly this growth", so linear search is Θ(n) in the worst case. Interviewers say "Big-O" but expect the tight answer, so always give the smallest correct bound.

> **Looking ahead:** The attention step inside transformer models compares every token with every other token, which is O(n²) in the context length (Volume 2, Chapter 5). Long-context models are already working around this with memory-saving kernels and approximate attention. Expect "how does cost grow with context length?" to become a normal question in AI engineering reviews. Being fluent in Big-O lets you reason about token costs and latency the same way you reason about loops.

> **Remember:** Count how the work grows, drop the constants, quote the worst case, and include the recursion stack in space.

Full detail: Chapter 7, sections 7.3 to 7.5.

## 46.2 Reading complexity from code

- Steps one after another **add**: O(n) then O(n) is O(n).
- Nested loops **multiply**: a loop over n inside a loop over m is O(n × m).
- A loop that **halves** (or doubles) its range each time is O(log n).
- Recursion costs (number of calls) × (work per call). Draw the recursion tree when unsure.
- Watch **hidden loops**: `includes`, `indexOf`, `find`, `filter`, `slice`, `shift`, spread `[...a]`, string `+=` in a loop, and `await` inside a loop (which runs requests one at a time).

| Call | Cost | Why |
|---|---|---|
| `arr[i]`, `map.get(k)`, `set.has(k)` | O(1) | Direct address or hash |
| `arr.push(x)`, `arr.pop()` | O(1) amortised | Works at the end |
| `arr.shift()`, `arr.unshift(x)` | O(n) | Moves every element |
| `arr.includes(x)`, `indexOf`, `find` | O(n) | Linear scan |
| `arr.slice()`, `[...arr]`, `concat` | O(n) | Copies |
| `arr.sort(cmp)` | O(n log n) | Timsort |
| `str.split`, `JSON.stringify` | O(length) | Reads every character |

```typescript
// Looks like one loop, but includes() is a second loop: O(n * m)
function commonSlow(a: string[], b: string[]): string[] {
  return a.filter((x) => b.includes(x));
}

// Build a Set once (O(m)), then each lookup is O(1): O(n + m)
function commonFast(a: string[], b: string[]): string[] {
  const inB = new Set(b);
  return a.filter((x) => inB.has(x));
}

console.log(commonFast(["A+", "O-", "B+"], ["O-", "B+"])); // [ 'O-', 'B+' ]
```

> **Common mistake:** Building a result with spread inside `reduce`, as in `xs.reduce((acc, x) => [...acc, x * 2], [])`. Each step copies the whole array, so the total is O(n²). It looks like functional style but freezes on 50,000 items. Push into one array, or use `map`.

> **In one line:** Add the steps that follow each other, multiply the loops that nest, and treat every library call as a loop until you know its cost.

Full detail: Chapter 7, section 7.6.

## 46.3 Recursion and the call stack

- **Recursion** is a function that calls itself on a smaller input. It needs a **base case** that answers directly, and every call must move towards it.
- Each call pushes a **stack frame** (arguments, local variables, return address). Depth d costs O(d) memory.
- Too deep and you get a stack overflow: `RangeError: Maximum call stack size exceeded` in Node.js, `RecursionError` in Python (default limit 1,000), `Stack Overflow` in Dart.
- Recursion fits **tree-shaped data**: folders, comment threads, JSON, the DOM, menus.
- JavaScript engines do not reliably optimise tail calls, so convert deep recursion into a loop with an **explicit stack**.

```typescript
type Comment = { text: string; replies: Comment[] };

// Recursive: clear, but depth is limited by the call stack
function countRec(c: Comment): number {
  let total = 1;                          // this comment
  for (const r of c.replies) total += countRec(r);
  return total;
}

// Iterative: same answer, the stack lives on the heap, so depth is unlimited
function countIter(root: Comment): number {
  const stack: Comment[] = [root];
  let total = 0;
  while (stack.length > 0) {
    const c = stack.pop()!;
    total += 1;
    stack.push(...c.replies);
  }
  return total;
}

const thread: Comment = { text: "a", replies: [{ text: "b", replies: [] }, { text: "c", replies: [] }] };
console.log(countRec(thread), countIter(thread)); // 3 3
```

> **Common mistake:** A base case that some inputs never reach, such as `if (n === 0)` in a function that is called with a negative number or a non-integer. The call goes on forever until the stack overflows. Write the base case as a range (`n <= 1`) and validate input at the start.

Full detail: Chapter 7, section 7.7.

## 46.4 Searching and binary search

- **Linear search** checks items one by one: O(n), works on any data.
- **Binary search** halves a **sorted** range each step: O(log n). A million items need about 20 checks.
- **Lower bound** is the first index with value ≥ x. **Upper bound** is the first index with value > x. `upper − lower` counts copies of x, and the pair gives a range.
- **Binary search on the answer:** if "does answer k work?" is false, false, ..., true, true, binary search over k. Examples: minimum riders, smallest capacity, earliest day.
- Compute the middle as `lo + Math.floor((hi - lo) / 2)`. In languages with fixed-size integers, `(lo + hi) / 2` can overflow.

```typescript
// Lower bound: first index i with xs[i] >= target, or xs.length if none
function lowerBound(xs: number[], target: number): number {
  let lo = 0;
  let hi = xs.length;                 // half-open range [lo, hi)
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (xs[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Exact search built on lowerBound
function binarySearch(xs: number[], target: number): number {
  const i = lowerBound(xs, target);
  return i < xs.length && xs[i] === target ? i : -1;
}

const km = [1.2, 2.5, 2.5, 4.0, 9.8];
console.log(lowerBound(km, 2.5), binarySearch(km, 4.0), binarySearch(km, 3)); // 1 3 -1
```

> **Difference:** **Linear vs binary search.** Linear search needs no preparation and works on unsorted data, so it wins for one search over a small or unsorted list. Binary search needs sorted data, which costs O(n log n) once, then each search is O(log n). Sort once when you will search many times. A database index is this trade made permanent.

> **Common mistake:** Mixing the two loop styles. With an inclusive range `[lo, hi]` you need `hi = n - 1`, `while (lo <= hi)` and `hi = mid - 1`. With a half-open range `[lo, hi)` you need `hi = n`, `while (lo < hi)` and `hi = mid`. Mixing them skips the last element or loops forever. Pick one style and always write that one.

> **From the past:** In June 2006 **Joshua Bloch** of Google wrote a blog post titled "Extra, Extra - Read All About It: Nearly All Binary Searches and Mergesorts are Broken". The binary search he had written for Java's `java.util.Arrays` computed `(low + high) / 2`. On arrays of more than about a billion elements the sum went past the largest `int` and became negative, and the code crashed. The bug had sat in the JDK for about nine years, and the same line appeared in well-known textbook versions. The lesson is that even ten-line algorithms need their edge cases checked, including the size of the numbers.

> **Real-world example:** A food delivery app like **foodpanda** could plan how many riders to schedule for Friday evening. "Can k riders deliver every order within 40 minutes?" is false for small k and true from some k onward. The planner can run a simulation for a given k and binary search k between 1 and 500, which needs about 9 simulations instead of 500.

Full detail: Chapter 7, section 7.8.

## 46.5 Sorting

- **Bubble, selection and insertion sort** are O(n²). Insertion sort is fast on small or nearly sorted data, which is why real libraries use it for short runs.
- **Merge sort** splits, sorts the halves and merges: O(n log n) always, stable, O(n) extra memory.
- **Quicksort** partitions around a **pivot**: O(n log n) on average, in place, not stable, O(n²) worst case with bad pivots. Random pivots or **introsort** (switch to heap sort when recursion gets deep) protect it.
- **Heap sort** is O(n log n) always and O(1) extra space, but not stable and slower in practice.
- **Counting sort** and **radix sort** beat n log n for small integer ranges or fixed-length keys, because they do not compare elements.
- No comparison sort can beat O(n log n) in the worst case.

| Algorithm | Best | Average | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Bubble / selection | O(n) / O(n²) | O(n²) | O(n²) | O(1) | Yes / No |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) | No |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | No |
| Counting (range k) | O(n + k) | O(n + k) | O(n + k) | O(k) | Yes |
| Timsort / Powersort | O(n) | O(n log n) | O(n log n) | O(n) | Yes |

What the built-in sorts do:

| Where | Call | Algorithm | Stable |
|---|---|---|---|
| JavaScript (V8) | `arr.sort(cmp)`, `arr.toSorted(cmp)` | Timsort | Yes, required since ES2019 |
| Python | `list.sort()`, `sorted()` | Timsort, Powersort merge rules since 3.11 | Yes |
| Dart | `list.sort(cmp)` | Not specified | Not guaranteed |
| PostgreSQL | `ORDER BY` | Quicksort in memory, external merge on disk | No, add a unique tie-breaker |

```typescript
type Donor = { id: number; name: string; km: number };

const donors: Donor[] = [
  { id: 3, name: "Sana", km: 2.5 },
  { id: 1, name: "Bilal", km: 1.2 },
  { id: 2, name: "Ayesha", km: 2.5 },
];

// Nearest first; equal distance falls back to name, so the order is fully defined.
// toSorted (Node 20+) returns a new array and leaves `donors` untouched.
const nearest = donors.toSorted((a, b) => a.km - b.km || a.name.localeCompare(b.name));
console.log(nearest.map((d) => d.name)); // [ 'Bilal', 'Ayesha', 'Sana' ]

console.log([10, 9, 1, 100].sort());               // [ 1, 10, 100, 9 ]  compared as strings
console.log([10, 9, 1, 100].sort((a, b) => a - b)); // [ 1, 9, 10, 100 ]
```

Merge sort, the one to be able to write from memory:

```python
def merge_sort(xs: list[int]) -> list[int]:
    if len(xs) <= 1:
        return xs
    mid = len(xs) // 2
    left, right = merge_sort(xs[:mid]), merge_sort(xs[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:        # <= keeps equal items in order: stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

print(merge_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
```

> **Difference:** **Merge sort vs quicksort.** Merge sort guarantees O(n log n) and is stable, but needs O(n) extra memory. Quicksort works in place and is usually faster because of good cache use, but it is unstable and has an O(n²) worst case. Choose merge-based sorts when you need stability, and quicksort variants with pivot protection when memory is tight.

> **Difference:** **Stable vs unstable sort.** A stable sort keeps equal items in their original order, so you can sort by date and then stable-sort by blood group to get "grouped by blood group, oldest first inside each group". An unstable sort may shuffle equal items. If you cannot rely on stability, add a tie-breaker such as `id` to the compare function.

> **Common mistake:** Calling `arr.sort()` on numbers without a compare function. JavaScript converts the items to strings and sorts them as text, so `100` comes before `9`. A second trap is that `sort` changes the array in place, which breaks React state. Pass `(a, b) => a - b`, and use `toSorted` or sort a copy.

> **From the past:** In 2009 **Vladimir Yaroslavskiy** proposed a **dual-pivot quicksort** for Java. It splits the array around two pivots into three parts instead of two. It does a few more comparisons than classic quicksort but moves through memory in a more cache-friendly way, and it was faster in benchmarks on real machines. Java 7 adopted it in 2011 for sorting arrays of primitives such as `int[]`, while objects kept the stable Timsort. The lesson: Big-O is the same, but constant factors and memory access decide which algorithm wins in practice.

> **Real-world example:** An online store like **Daraz** sorts search results by price with pagination. If many products cost exactly Rs 999 and the query is `ORDER BY price LIMIT 20 OFFSET 20`, PostgreSQL may return equal-priced rows in a different order on each page, so some products repeat and others never appear. `ORDER BY price, id` gives every row one fixed position and fixes the paging.

> **Looking ahead:** In 2023 Google DeepMind published **AlphaDev**, a reinforcement learning system that found shorter machine-code routines for sorting very small arrays, and those routines were added to the LLVM C++ standard library. Libraries are also adding sorts that use the SIMD instructions of newer CPUs. Expect the built-in sorts you call to keep getting faster without any change to your code. What you should still own is the compare function, stability and the cost of sorting at all.

Full detail: Chapter 7, section 7.9.

## 46.6 Two pointers

- Two indexes move through the data so you never check every pair. O(n²) becomes O(n).
- **Opposite ends:** one pointer starts left, one right, and they move towards each other. Used for pair sums on sorted data, palindromes and "container with most water".
- **Same direction (fast and slow):** a write pointer and a read pointer, for removing duplicates or filtering in place. On linked lists, a fast pointer that moves two steps finds the middle or a cycle.
- Opposite-end pair sums need **sorted** input. On unsorted input use a hash map (section 46.8).

```typescript
// Sorted prices: find two items that add up to exactly the gift card value
function pairWithSum(sorted: number[], target: number): [number, number] | null {
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = sorted[left] + sorted[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;   // need a bigger sum: move the small side up
    else right--;               // need a smaller sum: move the big side down
  }
  return null;
}

console.log(pairWithSum([300, 500, 700, 1200, 1500], 2000)); // [ 1, 4 ]
```

> **Remember:** Opposite-end pointers need sorted data and stop when they meet. Each step moves one pointer, so there are at most n steps.

Full detail: Chapter 7, section 7.10.

## 46.7 Sliding window

- A **window** is a contiguous range `[left, right]` of an array or string. You move it forward and update a running value instead of recomputing the whole range.
- **Fixed size k:** add the item that enters, remove the item that leaves. Example: the best 7-day total.
- **Variable size:** grow `right` every step, and shrink `left` while the window breaks the rule. Examples: longest substring without repeats, shortest subarray with sum ≥ target, "at most k distinct".
- Each index enters and leaves the window at most once, so the total is O(n) even with the inner `while`.
- Key words in the problem: "contiguous", "substring", "subarray", "in the last k", "at most".

```typescript
// Longest substring without repeating characters, O(n)
function longestUnique(s: string): number {
  const lastSeen = new Map<string, number>(); // char -> last index
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    const prev = lastSeen.get(ch);
    if (prev !== undefined && prev >= left) left = prev + 1; // jump past the repeat
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

console.log(longestUnique("abcabcbb"), longestUnique("pwwkew")); // 3 3
```

> **Difference:** **Two pointers vs sliding window.** Both use two indexes. In two pointers the indexes usually come from opposite ends and you care about the two items they point at. In a sliding window both move forward and you care about everything between them. A sliding window is a special kind of two pointers for contiguous ranges.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could flag an account that sends more than Rs 200,000, or more than 10 transfers, in any 15-minute period. Transactions arrive sorted by time, so a variable window over the last 15 minutes keeps a running total and count. Each transaction enters and leaves the window once, so the check stays O(1) amortised per payment even at high volume.

> **Common mistake:** Using a sliding window when the array has negative numbers and you need "sum equals k". Shrinking the window no longer always lowers the sum, so the window logic gives wrong answers. Use prefix sums with a hash map instead (section 46.8).

Full detail: Chapter 7, section 7.10.

## 46.8 Prefix sums and hashing

- A **prefix sum** array stores running totals: `prefix[i]` is the sum of the first i items. Then the sum of `[a, b)` is `prefix[b] − prefix[a]`, in O(1).
- Build once in O(n). Pay off when you answer many range questions.
- **Hashing** with a `Map` or `Set` gives O(1) average lookups for "have I seen this?", counting and grouping.
- **Prefix sum + hash map** counts subarrays with sum k, even with negative numbers: look up how many earlier prefixes equal `current − k`.
- Two Sum on unsorted data: store each value's index and look up `target − x`.

```typescript
// Answer "total donations between hour a and hour b" in O(1) per question
function buildPrefix(xs: number[]): number[] {
  const p = [0];
  for (const x of xs) p.push(p[p.length - 1] + x);
  return p; // length n + 1
}
const rangeSum = (p: number[], a: number, b: number) => p[b] - p[a]; // [a, b)

// Count subarrays whose sum is exactly k, O(n), works with negatives
function countSubarrays(xs: number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]); // prefix sum -> how many times
  let sum = 0;
  let count = 0;
  for (const x of xs) {
    sum += x;
    count += seen.get(sum - k) ?? 0;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
  }
  return count;
}

// Two Sum: indexes of two values that add to target, O(n)
function twoSum(xs: number[], target: number): [number, number] | null {
  const index = new Map<number, number>();
  for (let i = 0; i < xs.length; i++) {
    const j = index.get(target - xs[i]);
    if (j !== undefined) return [j, i];
    index.set(xs[i], i);
  }
  return null;
}

const p = buildPrefix([4, 0, 3, 7, 2]);
console.log(rangeSum(p, 1, 4), countSubarrays([1, -1, 1, 1], 1), twoSum([2, 7, 11, 15], 9));
// 10 5 [ 0, 1 ]
```

> **Remember:** "Many range sums" means prefix sums. "Have I seen it?" means a Set. "How many times?" means a Map. Seed the subarray-count map with `0 → 1` for the empty prefix.

Full detail: Chapter 7, section 7.10.

## 46.9 Divide and conquer and backtracking

- **Divide and conquer:** split the problem into independent parts, solve each (often recursively), then combine. Merge sort, quicksort, binary search and fast multiplication all work this way.
- Cost often follows a pattern: two halves plus O(n) combining gives O(n log n). One half plus O(1) work gives O(log n).
- **Backtracking:** build a solution one choice at a time. When a partial solution cannot work, undo the last choice and try the next one.
- **Pruning** stops a branch early. It does not change the worst case (often O(2ⁿ) or O(n!)) but makes real inputs much faster.
- Use backtracking for "all combinations", "all permutations", Sudoku, N-Queens and timetable search on small inputs.

```typescript
// All subsets of items whose total price fits the budget (backtracking with pruning)
function subsetsWithin(prices: number[], budget: number): number[][] {
  const out: number[][] = [];
  const chosen: number[] = [];
  function go(i: number, spent: number): void {
    if (spent > budget) return;            // prune: already over budget
    if (i === prices.length) {
      out.push([...chosen]);               // copy, because chosen will change
      return;
    }
    chosen.push(prices[i]);                // choice 1: take item i
    go(i + 1, spent + prices[i]);
    chosen.pop();                          // undo the choice
    go(i + 1, spent);                      // choice 2: skip item i
  }
  go(0, 0);
  return out;
}

console.log(subsetsWithin([400, 300, 500], 800));
// [ [ 400, 300 ], [ 400 ], [ 300, 500 ], [ 300 ], [ 500 ], [] ]
```

> **Common mistake:** Pushing `chosen` itself into the results instead of a copy. Every saved result points to the same array, which is empty when the search ends, so you get a list of empty arrays. Push `[...chosen]`.

Full detail: Chapter 7, section 7.11.

## 46.10 Greedy algorithms

- A **greedy algorithm** takes the best-looking choice at each step and never goes back. It is fast and simple, usually a sort plus one pass: O(n log n).
- Greedy is only correct when the problem has the **greedy choice property**: a locally best choice is always part of some best overall solution. You must argue this, often with an "exchange argument".
- Classic correct greedy problems: interval scheduling (pick the meeting that **ends** first), fewest rooms for meetings, Huffman coding, Dijkstra, and Kruskal's and Prim's minimum spanning trees.
- Classic failure: coin change with coins `[1, 3, 4]` and amount 6. Greedy gives 4 + 1 + 1 (three coins), but 3 + 3 is two coins.

```typescript
type Slot = { start: number; end: number };

// Most appointments in one room without overlap: sort by end time, take whatever fits
function maxAppointments(slots: Slot[]): Slot[] {
  const byEnd = slots.toSorted((a, b) => a.end - b.end);
  const picked: Slot[] = [];
  let freeAt = -Infinity;
  for (const s of byEnd) {
    if (s.start >= freeAt) {
      picked.push(s);
      freeAt = s.end;
    }
  }
  return picked;
}

const requests = [
  { start: 9, end: 12 }, { start: 9, end: 10 }, { start: 10, end: 11 }, { start: 11, end: 13 },
];
console.log(maxAppointments(requests).length); // 3: 9-10, 10-11, 11-13
```

> **Difference:** **Greedy vs dynamic programming.** Greedy makes one choice per step and never reconsiders, so it is fast but only right for some problems. Dynamic programming considers every choice for each sub-problem and keeps the best, so it is always right when the sub-problems overlap, at the cost of more time and memory. If you cannot prove greedy correct, try a small counter-example, and fall back to DP.

> **Real-world example:** A **hospital** with one MRI scanner gets requests for scan slots. To fit the most patients into one day, the booking system can sort requests by end time and take each one that starts after the last booked scan ends. To find how many scanners are needed for all requests, it can sort by start time and keep a min-heap of end times, which is the "meeting rooms" problem.

> **Looking ahead:** Simple greedy rules such as "nearest free rider gets the order" are where most delivery and ride apps start. As volume grows, they are likely to move to batch matching and route optimisation with solver libraries such as Google OR-Tools, sometimes guided by learned models. Learn greedy first, then the idea of assignment problems and solvers, so you can judge when the simple rule stops being good enough.

Full detail: Chapter 7, section 7.11.

## 46.11 Dynamic programming

- **Dynamic programming (DP)** solves problems whose sub-problems **overlap** and that have **optimal substructure** (the best answer is built from best answers to smaller problems).
- **Memoisation** (top-down): write the recursion and cache results, with a `Map` in TypeScript or `@functools.cache` in Python. Easy to write; recursion depth can overflow.
- **Tabulation** (bottom-up): fill a table with loops from the base cases up. No recursion; often lets you keep only the last row or two variables.
- Design steps: define the **state** ("dp[i] means..."), write the **recurrence**, set the **base cases**, choose the **order**, read the **answer**.
- Cost is usually (number of states) × (work per state).

| Problem | State | Recurrence | Cost |
|---|---|---|---|
| Fibonacci / climbing stairs | dp[i] = ways to reach step i | dp[i] = dp[i-1] + dp[i-2] | O(n), O(1) space |
| Coin change (fewest coins) | dp[a] = fewest coins for amount a | min over coins c of dp[a-c] + 1 | O(amount × coins) |
| Longest common subsequence | dp[i][j] for prefixes of length i, j | match: dp[i-1][j-1] + 1, else max of the two neighbours | O(n × m) |
| 0/1 knapsack | dp[w] = best value with capacity w | max(dp[w], dp[w - weight] + value) | O(n × W) |
| Edit distance | dp[i][j] = edits between prefixes | min of insert, delete, replace | O(n × m) |
| Maximum subarray (Kadane) | best sum ending at i | max(x, prev + x) | O(n), O(1) space |

```typescript
// Fewest coins, tabulation. Returns -1 if the amount cannot be made.
function minCoins(coins: number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Infinity);
  dp[0] = 0;                                   // base case: zero coins make 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}

console.log(minCoins([1, 3, 4], 6), minCoins([2], 3)); // 2 -1
```

> **Difference:** **Memoisation vs tabulation.** Memoisation is top-down: natural recursion plus a cache, and it only computes the states it reaches. Tabulation is bottom-up: loops fill every state in order, with no stack risk and easy memory savings. Find the recurrence with memoisation, then convert to tabulation for production or very large inputs.

> **Common mistake:** Using a mutable or unhashable key for the cache, such as an array in a JavaScript `Map`. `map.get([1, 2])` never finds an earlier `[1, 2]`, because arrays are compared by reference, so the cache never hits and the code stays exponential. Build a string key like `` `${i},${j}` `` or use numbers.

> **From the past:** **Richard Bellman** developed dynamic programming at the RAND Corporation in the early 1950s. In his autobiography he explained the odd name. RAND was funded by the US Air Force, and the Secretary of Defense of the time, Charles Wilson, reportedly hated the word "research". Bellman wanted a name that sounded active and that no politician could object to, so he chose "dynamic programming", where "programming" meant planning, not writing code. The name hides the idea, which is why it confuses students to this day.

> **In one line:** Dynamic programming is recursion that writes down every answer so it never solves the same sub-problem twice.

Full detail: Chapter 7, section 7.12 (and Kadane's algorithm in section 7.17).

## 46.12 Graphs: BFS and DFS

- A **graph** is nodes (vertices, V) joined by edges (E). Edges can be directed or undirected, weighted or unweighted. Store it as an **adjacency list**: `Map<node, neighbours[]>`.
- **BFS (breadth-first search)** uses a **queue** and visits nodes layer by layer. It finds the **shortest path by number of edges** in an unweighted graph.
- **DFS (depth-first search)** uses a **stack** (or recursion) and goes as deep as possible first. It is used for exploring, counting connected parts ("number of islands"), cycle detection and topological sort.
- Both are O(V + E) time and O(V) space.
- Mark a node as visited **when you add it** to the queue, not when you take it out, or the same node is queued many times.
- A grid is a graph: each cell has up to four neighbours.

```typescript
type Graph = Map<string, string[]>;

// Fewest hops from start to every reachable node
function bfs(g: Graph, start: string): Map<string, number> {
  const dist = new Map<string, number>([[start, 0]]); // also acts as "visited"
  const queue: string[] = [start];
  let head = 0;                            // index instead of shift(): O(1) dequeue
  while (head < queue.length) {
    const node = queue[head++];
    for (const next of g.get(node) ?? []) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(node)! + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

const roads: Graph = new Map([
  ["Gulberg", ["DHA", "Model Town"]],
  ["DHA", ["Gulberg", "Cantt"]],
  ["Model Town", ["Gulberg"]],
  ["Cantt", ["DHA"]],
]);
console.log(bfs(roads, "Gulberg"));
// Map(4) { 'Gulberg' => 0, 'DHA' => 1, 'Model Town' => 1, 'Cantt' => 2 }
```

> **Difference:** **BFS vs DFS.** BFS uses a queue, explores in rings around the start and gives shortest paths by edge count, but it can hold a whole wide layer in memory. DFS uses a stack, follows one path to the end before backing up, uses memory proportional to depth, and suits "explore everything", cycles and ordering. Choose BFS for "fewest steps", DFS for "visit all" or "is there a cycle".

> **Common mistake:** Using `queue.shift()` for BFS in JavaScript. `shift` moves every remaining element, so BFS becomes O(V²) on large graphs. Keep a `head` index into the array, as above, or use a real queue.

> **From the past:** In 1736 the mathematician **Leonhard Euler** solved a puzzle from the city of Königsberg: could you walk through the city crossing each of its seven bridges exactly once? He replaced the land areas with points and the bridges with lines, and showed that such a walk is possible only if zero or two points have an odd number of lines. In Königsberg all four land areas had an odd number, so the walk was impossible. This is usually counted as the start of graph theory. The lesson still holds: once you draw the problem as nodes and edges, a known algorithm often answers it.

Full detail: Chapter 7, section 7.13 (and Number of Islands in section 7.17).

## 46.13 Topological sort, Dijkstra, A\* and union-find

- **Topological sort** orders a **DAG** (directed graph with no cycles) so every node comes after its dependencies. **Kahn's algorithm:** repeatedly take nodes with **in-degree** 0. If some nodes are never taken, there is a cycle. O(V + E).
- **Dijkstra's algorithm** finds the cheapest path in a graph with **non-negative** weights. It always expands the closest unfinished node, using a min-heap: O((V + E) log V).
- With negative weights Dijkstra can be wrong. Use **Bellman-Ford**, O(V × E).
- **A\*** is Dijkstra plus a **heuristic**, an estimate of the remaining distance (for maps, the straight-line distance). If the estimate never overestimates, A\* still finds the best path and explores far fewer nodes.
- **Union-find** (disjoint set union) answers "are these two in the same group?" and merges groups, in almost O(1) per operation with path compression and union by size. Used in Kruskal's spanning tree and in grouping connected accounts.

| Problem | Algorithm | Cost |
|---|---|---|
| Fewest hops, unweighted | BFS | O(V + E) |
| Cheapest path, weights ≥ 0 | Dijkstra with a heap | O((V + E) log V) |
| Cheapest path, negative weights | Bellman-Ford | O(V × E) |
| Point-to-point on a map | A\* | Usually much less than Dijkstra |
| Order with dependencies | Topological sort (Kahn) | O(V + E) |
| Same group? Merge groups | Union-find | ≈ O(1) each |
| Connect everything cheaply | Kruskal (sort + union-find) | O(E log E) |

```typescript
// Kahn's algorithm: course order from prerequisites, or null if there is a cycle
function courseOrder(courses: string[], prereqs: [string, string][]): string[] | null {
  const next = new Map<string, string[]>(courses.map((c) => [c, []]));
  const inDegree = new Map<string, number>(courses.map((c) => [c, 0]));
  for (const [before, after] of prereqs) {
    next.get(before)!.push(after);
    inDegree.set(after, inDegree.get(after)! + 1);
  }
  const ready = courses.filter((c) => inDegree.get(c) === 0);
  const order: string[] = [];
  while (ready.length > 0) {
    const c = ready.pop()!;
    order.push(c);
    for (const n of next.get(c)!) {
      inDegree.set(n, inDegree.get(n)! - 1);
      if (inDegree.get(n) === 0) ready.push(n);
    }
  }
  return order.length === courses.length ? order : null; // leftovers mean a cycle
}

console.log(courseOrder(
  ["Programming", "DSA", "Databases", "Web"],
  [["Programming", "DSA"], ["Programming", "Databases"], ["Databases", "Web"]],
)); // [ 'Programming', 'Databases', 'Web', 'DSA' ]
```

Dijkstra in Python, where `heapq` gives the min-heap:

```python
import heapq

def dijkstra(graph: dict[str, list[tuple[str, float]]], start: str) -> dict[str, float]:
    dist = {start: 0.0}
    heap = [(0.0, start)]                      # (distance so far, node)
    while heap:
        d, node = heapq.heappop(heap)
        if d > dist.get(node, float("inf")):
            continue                           # stale entry, a shorter path was found
        for nxt, w in graph.get(node, []):
            nd = d + w
            if nd < dist.get(nxt, float("inf")):
                dist[nxt] = nd
                heapq.heappush(heap, (nd, nxt))
    return dist

minutes = {"Depot": [("A", 7), ("B", 2)], "B": [("A", 3), ("C", 8)], "A": [("C", 1)]}
print(dijkstra(minutes, "Depot"))  # {'Depot': 0.0, 'A': 5.0, 'B': 2.0, 'C': 6.0}
```

> **Difference:** **BFS vs Dijkstra.** BFS counts edges, so it is only right when every edge costs the same. Dijkstra adds up weights, such as minutes or kilometres, and uses a heap to always expand the cheapest node next. On an unweighted graph both give the same answer, and BFS is simpler and faster.

> **Common mistake:** Running Dijkstra on a graph with negative edge weights, such as "discount" edges in a pricing graph. Dijkstra marks a node as final the first time it is popped, and a later negative edge could have made it cheaper. Use Bellman-Ford, or remodel the weights so they are not negative.

> **From the past:** In 1956 **Edsger Dijkstra** needed a problem to show off a new computer, the ARMAC, at the Mathematical Centre in Amsterdam. He chose the shortest route between two Dutch cities. He later said he designed the algorithm in about twenty minutes while sitting on a café terrace with his fiancée after shopping, without pencil and paper. It was published in 1959 in a paper of about three pages. He said that working without paper forced him to avoid every complication, and the result is one of the simplest and most used algorithms in computing.

> **Real-world example:** A ride-hailing app like **Careem** or **Uber** could model the road network as a weighted graph, with junctions as nodes and road segments as edges weighted by current travel time. Dijkstra, or A\* with straight-line distance as the heuristic, gives the fastest route and the arrival estimate. When traffic data changes an edge weight, the next search uses the new time automatically.

> **Looking ahead:** Vector search in RAG systems (Volume 2, Chapter 7) is now mostly a graph algorithm. Indexes such as HNSW, used by pgvector and most vector databases, link each vector to its near neighbours and answer a query with a greedy walk through that graph. Expect more everyday backend work to involve approximate graph search like this. Knowing BFS, greedy search and heaps makes these indexes much easier to tune.

> **In one line:** Draw the problem as nodes and edges, then ask whether you need fewest hops (BFS), cheapest path (Dijkstra), an order (topological sort) or groups (union-find).

Full detail: Chapter 7, section 7.13.

## 46.14 Distance on the Earth and string basics

- **Haversine** gives the great-circle distance between two latitude/longitude points, using the Earth's radius of about 6,371 km. Straight Pythagoras on degrees is wrong, because a degree of longitude shrinks towards the poles.
- For "donors within 10 km", filter first with a cheap **bounding box** (a latitude and longitude range that an index can use), then run Haversine on the few rows left. In PostgreSQL, PostGIS with a GiST index does both.
- Strings: build long strings with an array and `join`, not `+=` in a loop. Compare text with `localeCompare` or `Intl.Collator` for user-facing sorting.
- **Edit distance** (Levenshtein) is the fewest single-character inserts, deletes and replacements between two strings. It is an O(n × m) DP and powers "did you mean?" search.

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

// Lahore to Islamabad: roughly 270 km in a straight line
console.log(haversineKm(31.5204, 74.3587, 33.6844, 73.0479).toFixed(0));
```

> **Real-world example:** **BloodBridge** must show compatible donors within 10 km who have not donated in the last 90 days. The query filters by blood group and last donation date with ordinary indexes, uses a bounding box or PostGIS `ST_DWithin` to cut the set to nearby rows, computes the exact distance only for those, and sorts by distance with `id` as a tie-breaker. Each step uses an algorithm from this chapter.

> **Remember:** Cheap filter first, exact check second. A bounding box plus an index turns an O(n) scan of every donor into O(log n + matches).

Full detail: Chapter 7, sections 7.14 and 7.15 (and the full feature in section 7.18).

## 46.15 How to approach a coding interview

- **Understand:** repeat the problem in your own words, ask about input size, empty input, duplicates, negatives and sortedness.
- **Examples:** work one normal and one edge case by hand.
- **Brute force first:** say the simple solution and its cost, even if it is O(n²).
- **Optimise:** match the problem's key words ("sorted", "contiguous", "fewest steps", "number of ways") to a pattern from the cheat sheet below, then state the new cost.
- **Code, then test by hand:** walk through your example line by line, then say the final time and space complexity.

```text
Two Sum, said out loud:
brute force: check every pair             O(n²) time, O(1) space
better:      map value -> index, one pass O(n) time,  O(n) space
test:        [2, 7, 11, 15], target 9  -> [0, 1]; no pair -> null
```

> **Looking ahead:** AI coding assistants already solve most classic interview problems in seconds. Expect more interviews to ask you to read, review, test and improve code, possibly code an assistant wrote, and to explain its complexity and failure cases. The patterns in these notes are still the core skill, because you cannot judge generated code that you could not reason about yourself.

> **Common mistake:** Starting to type the optimised solution in the first minute. If you have not confirmed the input limits and edge cases, you often solve a different problem, and the interviewer cannot see your thinking. Spend the first few minutes on questions, examples and the brute force, out loud.

Full detail: Chapter 7, sections 7.16 and 7.17.

## Algorithms cheat sheet

| Topic | Key fact | Cost |
|---|---|---|
| Hidden loops | `includes`, `shift`, `slice`, spread, `+=` on strings | O(n) each |
| Recursion | Base case; one frame per level; loop + stack when deep | O(depth) space |
| Binary search | Sorted data; half-open `[lo, hi)`; `lo + (hi - lo) / 2` | O(log n) |
| Binary search on answer | Yes/no test that flips once | O(test × log range) |
| Built-in sort | Timsort in JS and Python, stable; Dart not guaranteed; JS needs `(a, b) => a - b` | O(n log n) |
| Merge sort | Stable, O(n) memory | O(n log n) |
| Quicksort | In place, unstable, O(n²) worst | O(n log n) average |
| Counting / radix | Small integer range / fixed-length keys | O(n + k) / O(d × n) |
| Two pointers | Sorted pair sums, palindromes, in-place filters | O(n) |
| Sliding window | Contiguous ranges; grow right, shrink left | O(n) |
| Prefix sums | `p[b] - p[a]`; with a map for "sum equals k" | O(n) build, O(1) query |
| Hashing | Seen, count, group, Two Sum | O(1) average |
| Backtracking | Choose, recurse, undo; prune | O(2ⁿ) or O(n!) |
| Greedy | Needs a proof; interval scheduling sorts by end | O(n log n) |
| DP | State, recurrence, base, order, answer | States × work per state |
| BFS / DFS | Queue / stack; mark visited on enqueue | O(V + E) |
| Topological sort | Kahn: take in-degree 0; leftovers mean a cycle | O(V + E) |
| Dijkstra | Min-heap; weights must be ≥ 0 | O((V + E) log V) |
| Union-find | Path compression + union by size | ≈ O(1) |
| Geo radius | Bounding box or PostGIS index, then Haversine | O(log n + matches) |

## Chapter summary

- Complexity measures how work grows with n. Give the tight bound, quote the worst case, and know amortised cost.
- Add sequential steps, multiply nested loops, and treat library calls as loops until you know their cost.
- Recursion needs a reachable base case and costs stack space; switch to an explicit stack for deep data.
- Binary search needs sorted data or a condition that flips once; one fixed loop style avoids off-by-one bugs.
- Comparison sorts cannot beat O(n log n). Merge sort is stable, quicksort is fast in place, and built-in sorts in JavaScript and Python are stable Timsort-family sorts.
- Two pointers, sliding windows, prefix sums and hash maps turn many O(n²) problems into O(n).
- Backtracking tries all choices with pruning; greedy takes the best local choice and needs a proof.
- Dynamic programming stores answers to overlapping sub-problems, top-down with memoisation or bottom-up with tabulation.
- BFS gives fewest hops, DFS explores and finds cycles, topological sort orders dependencies, Dijkstra finds cheapest paths with non-negative weights, A\* adds a heuristic, and union-find tracks groups.
- In interviews: understand, give examples, state the brute force, optimise with a pattern, code, test, and state the cost.

## Key terms

| Term | Simple meaning |
|---|---|
| Big-O / Big-Ω / Big-Θ | Upper bound / lower bound / exact growth of cost |
| Amortised cost | Average cost per operation over any long sequence |
| Stable sort | A sort that keeps equal items in their original order |
| Timsort | Stable merge and insertion sort hybrid used by JavaScript and Python |
| Two pointers | Two indexes moving through data to avoid checking all pairs |
| Sliding window | A moving contiguous range updated step by step |
| Prefix sum | Running totals that make any range sum one subtraction |
| Backtracking / pruning | Try a choice and undo it / stop a branch that cannot succeed |
| Greedy choice property | A locally best step is always part of a best overall answer |
| Memoisation / tabulation | Top-down caching / bottom-up table filling in DP |
| BFS / DFS | Layer-by-layer search with a queue / deep-first search with a stack |
| DAG / in-degree | Directed graph without cycles / number of edges coming into a node |
| Topological sort | An order of a DAG where dependencies come first |
| Dijkstra's algorithm | Cheapest paths with non-negative weights, using a min-heap |
| Union-find | A structure that merges groups and answers "same group?" |
| Edit distance | Fewest single-character edits that turn one string into another |

## Exercises

1. Give the time and space complexity of `commonSlow`, `commonFast`, `countRec` and `countIter` from these notes, with one sentence of reasoning each.
2. Write `upperBound` in the same half-open style as `lowerBound`, and use both to count how many GPS readings in a sorted array of timestamps fall between 10:00 and 10:15.
3. Sort an array of products by price ascending, then by rating descending, then by `id`, without changing the original array. Run it in Node.js and in Dart, and in Dart add the `id` tie-breaker yourself because stability is not guaranteed.
4. Write the longest substring with at most two distinct characters using a variable sliding window. Test it on `"eceba"` (answer 3) and on an empty string.
5. Given daily sales for a year, answer 1,000 random "total between day a and day b" questions with prefix sums, and time it against summing each range with a loop.
6. Write every way to choose 3 riders out of 6 with backtracking, then count the results and check the count against the formula 6! / (3! × 3!).
7. Find a set of coins where greedy coin change fails for some amount, then show `minCoins` gets the right answer for it.
8. Solve longest common subsequence with memoisation in Python (`@cache`) and with tabulation in TypeScript. Test both on `"ABCBDAB"` and `"BDCABA"` (answer 4).
9. Write "number of islands" for a grid of `"1"` and `"0"` using BFS with a `head` index. Then build a 1,000 × 1,000 grid of all `"1"` and compare against a recursive DFS.
10. Add path reconstruction to the Python `dijkstra` function (keep a `previous` map) and print the fastest route from `Depot` to `C`. Then add an edge with weight −5 and find an input where the result is wrong.

## Interview questions

> **Interview:** What is Big-O notation, and why do we drop constants?

Big-O describes an upper bound on how running time or memory grows as the input grows. We drop constants and smaller terms because they depend on the machine, the language and how we count a step, while the growth rate decides behaviour at large sizes. An O(n) algorithm with a large constant will eventually beat an O(n²) one with a small constant. In practice people say Big-O but mean the tight bound, Big-Θ. For small inputs constants can matter, so I still measure.

> **Interview:** What is amortised O(1), and how is it different from average case?

Amortised cost spreads the cost of rare expensive operations over a whole sequence. Appending to a dynamic array is usually O(1), but when it is full it copies everything into a larger block. Because capacity grows by a constant factor, n appends cost O(n) in total, so each is O(1) amortised. Average case is about typical random input, as with quicksort's O(n log n), and an unlucky input can still be slow. Amortised is a guarantee for any sequence.

> **Interview:** When can you use binary search, and what are the common bugs?

Binary search works when the data is sorted by the key, or more generally when a yes/no condition changes from false to true exactly once, which is why it also works on the answer space. The common bugs are mixing inclusive and half-open loop styles, writing `lo = mid` so the loop never ends, computing `(lo + hi) / 2` with fixed-size integers so it overflows, and searching data sorted by a different key. I pick one loop style and write down what is true about `lo` and `hi` on every step.

> **Interview:** Compare merge sort and quicksort. What does JavaScript use?

Both are O(n log n) on average. Merge sort is O(n log n) in every case and stable, but needs O(n) extra memory. Quicksort sorts in place and is usually faster in practice, but it is unstable and has an O(n²) worst case with bad pivots, which random pivots or introsort prevent. V8 uses Timsort, a stable merge and insertion sort hybrid, and the ECMAScript specification has required a stable `Array.prototype.sort` since ES2019.

> **Interview:** What is a stable sort and when does it matter?

A stable sort keeps items that compare as equal in their original order. It matters when sorting by several keys in steps, such as sorting donors by registration date and then by blood group, and in table UIs where clicking a column should not shuffle equal rows. It also matters for paging: in PostgreSQL `ORDER BY` with equal values can return rows in different orders on different pages. When I cannot rely on stability I add a unique tie-breaker such as `id`.

> **Interview:** Explain the sliding window technique with an example.

A sliding window keeps a contiguous range with a left and right index and updates a running value as the range moves, instead of recomputing it. For the longest substring without repeating characters, I move `right` one step at a time, store each character's last index in a map, and jump `left` past a repeat when I see one. Each index enters and leaves the window at most once, so it is O(n). It does not work for "sum equals k" with negative numbers, where I use prefix sums and a hash map.

> **Interview:** How do prefix sums work, and when do you combine them with a hash map?

A prefix sum array stores running totals, so the sum of any range `[a, b)` is `prefix[b] - prefix[a]`, one subtraction after an O(n) build. That is ideal when there are many range queries over data that does not change. To count subarrays that sum to k, I walk the array keeping the running sum and a map from each earlier prefix sum to how often it appeared. At each step I add the count of `sum - k`. The map starts with 0 seen once, and this works even with negative numbers.

> **Interview:** How do you know whether a greedy algorithm is correct?

Greedy is correct when a locally best choice is always part of some optimal solution. I try to prove it with an exchange argument: take any optimal solution and show that swapping in the greedy choice does not make it worse. For interval scheduling, choosing the meeting that ends first leaves the most room, so it is safe. I also try small counter-examples, because coin change with coins 1, 3 and 4 and amount 6 breaks greedy. If I cannot prove it, I use dynamic programming.

> **Interview:** Explain the difference between memoisation and tabulation.

Both are dynamic programming techniques that store answers to overlapping sub-problems. Memoisation is top-down: I write the natural recursion and cache each result, so only reachable states are computed, but deep recursion can overflow the stack. Tabulation is bottom-up: I fill a table from the base cases in dependency order with loops, which avoids recursion and often lets me keep only the last row or two variables. I usually find the recurrence with memoisation and then convert it to tabulation.

> **Interview:** Why does Dijkstra's algorithm fail with negative edge weights?

Dijkstra pops the node with the smallest known distance and treats that distance as final. That is safe only if no later path can be cheaper, which holds when every edge is non-negative, because adding edges can only increase the total. A negative edge discovered later could reduce the cost of a node already finished, and Dijkstra never revisits it. With negative weights I use Bellman-Ford, which relaxes every edge V − 1 times and can also detect negative cycles.

> **Interview:** How would you detect a cycle in a dependency graph?

For a directed graph I use Kahn's topological sort: count each node's in-degree, repeatedly remove nodes with in-degree zero and lower their neighbours' counts. If some nodes are never removed, they are on or behind a cycle. Another way is DFS with three colours, where finding an edge to a node that is still "in progress" means a cycle. For an undirected graph, union-find works: if an edge joins two nodes that are already in the same group, it closes a cycle.

> **Interview:** How would you find all donors within 10 km of a hospital among a million donors?

I would not compute the Haversine distance for every donor on each request, because that is O(n). I would store locations with PostGIS and a GiST index and use `ST_DWithin`, or use a latitude and longitude bounding box over indexed columns as a first filter. Then I would compute exact distances only for the candidates, filter by blood group and the 90-day cooldown, and sort by distance with `id` as a tie-breaker. The cost becomes O(log n + matches) instead of a full scan.
