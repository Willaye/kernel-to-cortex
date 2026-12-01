# Chapter 49: Revision Notes: JavaScript

These notes are a fast review of JavaScript for interviews, for the week before an exam, or for the day you come back to the language after months of Dart or Python. They do not teach from zero. Each section lists the facts you must know, shows one short example, flags the trap that catches most people and points to the full explanation. The main source is Chapter 14 (JavaScript in Depth). Some topics also connect to Chapter 15 (TypeScript), Chapter 16 (React) and Chapter 22 (Node.js and Express).

Read one section, close the book and say the bullets out loud. Then run the example and predict the output before you look. If you cannot explain a section in your own words, go to the "Full detail" line and read that section of Chapter 14 again.

## 49.1 Values and types

- JavaScript has seven **primitive** types: `string`, `number`, `bigint`, `boolean`, `undefined`, `null` and `symbol`. Everything else is an **object** (arrays, functions, dates, maps).
- Primitives are immutable and copied by value. Objects are copied by **reference**, so two variables can point at the same object.
- `number` is a 64-bit IEEE 754 float. `0.1 + 0.2` is `0.30000000000000004`. Integers are exact only up to `Number.MAX_SAFE_INTEGER` (2^53 − 1).
- Use `bigint` (`10n`) for whole numbers bigger than that. You cannot mix `bigint` and `number` in arithmetic without converting.
- `typeof` has two famous oddities: `typeof null` is `"object"` and `typeof function () {}` is `"function"`. Use `Array.isArray(x)` for arrays and `Number.isNaN(x)` for `NaN`.

```javascript
console.log(typeof null);               // "object" (a historic bug)
console.log(typeof NaN);                // "number"
console.log(Array.isArray([1, 2]));     // true
console.log(0.1 + 0.2 === 0.3);         // false
console.log(2n ** 64n);                 // 18446744073709551616n
```

> **From the past:** The `typeof null` result comes from the very first JavaScript engine in 1995. Values were stored with a small type tag, the tag for objects was 0, and `null` was the null pointer, which also looked like 0. Years later a proposal for the next edition of ECMAScript tried to change `typeof null` to return `"null"`. It was dropped because testing showed it broke existing websites that relied on the old answer. The lesson is that the web almost never removes a mistake. It adds a better tool beside it, which is why you check `x === null` directly.

> **Real-world example:** A payments app like JazzCash or Easypaisa could never store Rs 10.50 as the float `10.5` and add many of them, because rounding errors would build up across millions of transactions. It would store amounts as whole paisa (`1050`) in a `number`, or in a `bigint` for very large ledger totals, and format them only for display.

> **Remember:** Seven primitives plus object. `typeof null` is `"object"`, so test for null with `=== null`.

Full detail: Chapter 14, section 14.3.

## 49.2 Coercion and equality

- **Coercion** is JavaScript converting a value to another type automatically. It only ever converts to boolean, number or string.
- There are exactly eight **falsy** values: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN`. Everything else is truthy, including `"0"`, `[]` and `{}`.
- `+` with a string joins strings. The other maths operators (`-`, `*`, `/`) convert to numbers.
- `==` converts types before comparing. `===` compares type and value with no conversion. Use `===` everywhere, with one accepted exception: `x == null` is true for both `null` and `undefined`.
- Objects are equal only if they are the same object in memory. `{} === {}` is `false`.

```javascript
console.log("5" + 2);           // "52"
console.log("5" - 2);           // 3
console.log([] + {});           // "[object Object]"
console.log(0 == "");           // true  (both become 0)
console.log(null == 0);         // false (null only equals undefined)
console.log(NaN === NaN);       // false
console.log(Object.is(NaN, NaN)); // true
```

| Expression | `==` | `===` |
|---|---|---|
| `0` vs `""` | `true` | `false` |
| `"1"` vs `1` | `true` | `false` |
| `null` vs `undefined` | `true` | `false` |
| `NaN` vs `NaN` | `false` | `false` |

> **Difference:** **`==` vs `===` vs `Object.is`.** `==` converts both sides first, so it has many surprising results. `===` never converts, but it says `NaN !== NaN` and `0 === -0`. `Object.is` is like `===` except that it treats `NaN` as equal to itself and `0` and `-0` as different. React uses `Object.is` to decide whether state changed.

Full detail: Chapter 14, section 14.4.

## 49.3 `var`, `let`, `const` and the temporal dead zone

- `let` and `const` are **block-scoped**: they live only inside the nearest `{ }`. `var` is **function-scoped** and ignores blocks.
- `const` stops you from reassigning the variable. It does not freeze the object it points to.
- **Hoisting** means declarations are registered before the code runs. `var` is hoisted and set to `undefined`. Function declarations are hoisted with their body.
- `let`, `const` and `class` are hoisted too, but reading them before their line throws a `ReferenceError`. That gap is the **temporal dead zone** (TDZ).
- Default to `const`, use `let` when you must reassign, and do not use `var` in new code.

```javascript
console.log(a); // undefined (var is hoisted with undefined)
var a = 1;

// console.log(b); // ReferenceError: b is in the TDZ
let b = 2;

const user = { name: "Ayesha" };
user.name = "Sana"; // allowed: the object is not frozen
// user = {};       // TypeError: assignment to constant variable

for (var i = 0; i < 3; i++) setTimeout(() => console.log("var", i)); // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log("let", j)); // 0 1 2
```

> **Common mistake:** Thinking `const` makes data read-only. `const cart = []` still lets you `cart.push(item)`. If you need a read-only object, use `Object.freeze` (shallow) or, in TypeScript, `readonly` and `as const`.

> **In one line:** `let` and `const` live in their block and throw if used too early, while `var` leaks out of blocks and quietly gives `undefined`.

Full detail: Chapter 14, section 14.5.

## 49.4 Scope and closures

- **Lexical scope** means a function can see the variables of the place where it was **written**, not where it is called.
- When a name is not found locally, the engine looks outward through the **scope chain** until it reaches the global scope.
- A **closure** is a function together with the variables it remembers from its outer scope. The variables stay alive as long as the function does.
- Closures give you private state, factories, `once`, memoisation, debounce and React hooks.
- Closures capture **variables**, not values. If the variable changes later, the closure sees the new value.

```javascript
function makeCounter() {
  let count = 0; // private: only the returned functions can reach it
  return {
    increment: () => ++count,
    current: () => count,
  };
}

const counter = makeCounter();
counter.increment();
counter.increment();
console.log(counter.current()); // 2
console.log(counter.count);     // undefined: there is no way in from outside
```

> **Common mistake:** A stale closure in React. A `setInterval` created inside `useEffect` with an empty dependency array keeps reading the `count` from the first render forever. Fix it with the updater form `setCount((c) => c + 1)` or by listing the value in the dependencies (Chapter 16).

> **In one line:** A closure is a function that carries the variables of the place it was written, wherever it goes.

Full detail: Chapter 14, section 14.6.

## 49.5 `this`: the four rules

- `this` is decided by **how a function is called**, not where it is written. Check the rules in this order:
- **`new` binding:** `new Fn()` sets `this` to the new object.
- **Explicit binding:** `fn.call(obj)`, `fn.apply(obj, args)` and `fn.bind(obj)` set `this` to `obj`.
- **Implicit binding:** `obj.fn()` sets `this` to `obj` (the object before the dot).
- **Default binding:** a plain call `fn()` gives `undefined` in strict mode and in modules (the global object in old sloppy scripts).
- **Arrow functions** have no `this` of their own. They use the `this` of the code around them, and `call`, `apply` and `bind` cannot change it.

```javascript
"use strict";
const rider = {
  name: "Bilal",
  greet() { return `Hi, ${this?.name}`; },
};

console.log(rider.greet());       // "Hi, Bilal" (implicit)
const loose = rider.greet;
console.log(loose());             // "Hi, undefined" (default: this is undefined)
console.log(loose.call({ name: "Hina" })); // "Hi, Hina" (explicit)
```

> **Difference:** **Regular function vs arrow function.** A regular function gets its own `this` from the call, has an `arguments` object and can be used with `new`. An arrow function borrows `this` from its surroundings, has no `arguments` and cannot be a constructor. Use arrows for callbacks and regular methods for object and class methods that need the object.

> **Remember:** new, then explicit, then implicit, then default. Arrows skip all four and look outside.

Full detail: Chapter 14, section 14.7.

## 49.6 Functions

- Functions are **first-class values**: you can store them, pass them and return them. A function that takes or returns a function is a **higher-order function**.
- A **function declaration** is hoisted with its body. A **function expression** or arrow assigned to `const` is not usable before its line.
- **Default parameters** apply only when the argument is `undefined`, not when it is `null`.
- **Rest parameters** (`...args`) collect extra arguments into a real array. Prefer them to the old `arguments` object.
- Functions are objects, so they have properties such as `name` and `length` (the count of parameters before the first default).

```javascript
function greet(name = "guest", ...tags) {
  return `${name} [${tags.join(", ")}]`;
}

console.log(greet());                 // "guest []"
console.log(greet(null));             // "null []" (null does not trigger the default)
console.log(greet.length);            // 0
```

Full detail: Chapter 14, section 14.8.

## 49.7 Objects, optional chaining and nullish coalescing

- Object literals support **shorthand** (`{ name }`), **computed keys** (`{ [key]: value }`) and methods (`save() {}`).
- Loop with `Object.keys`, `Object.values` or `Object.entries`. Rebuild with `Object.fromEntries`.
- `?.` (**optional chaining**) stops and returns `undefined` if the left side is `null` or `undefined`.
- `??` (**nullish coalescing**) uses the right side only for `null` or `undefined`. `||` uses it for every falsy value, including `0` and `""`.
- **Logical assignment**: `a ??= b`, `a ||= b`, `a &&= b`.
- `{ ...obj }` and `Object.assign` copy only one level deep. `structuredClone(obj)` makes a deep copy (but cannot copy functions).

```javascript
const order = { id: 7, rider: null, tip: 0 };

console.log(order.rider?.name);        // undefined (no TypeError)
console.log(order.tip || 50);          // 50 (wrong: 0 is a valid tip)
console.log(order.tip ?? 50);          // 0  (right)

const settings = {};
settings.retries ??= 3;                // set only if missing
console.log(settings);                 // { retries: 3 }
```

> **Difference:** **`||` vs `??`.** `count || 10` replaces `0`, `""` and `false` as well as missing values. `count ?? 10` replaces only `null` and `undefined`. For numbers, quantities and form fields where `0` or an empty string is meaningful, use `??`.

Full detail: Chapter 14, section 14.9.

## 49.8 Destructuring, spread and rest

- **Destructuring** unpacks values from arrays (by position) and objects (by name) into variables.
- You can rename (`{ id: orderId }`), give defaults (`{ qty = 1 }`) and go deep (`{ address: { city } }`).
- **Spread** (`...`) expands an array or object into another one or into function arguments.
- **Rest** (`...`) gathers what is left. In destructuring it must be last.
- The same `...` is spread when it builds and rest when it collects.

```javascript
const [first, , third = "none"] = ["a", "b"];
console.log(first, third); // "a" "none"

const user = { id: 1, name: "Zara", password: "x", address: { city: "Lahore" } };
const { password, ...safeUser } = user;             // rest: drop a field
const { address: { city }, name: fullName } = user; // nested and renamed
console.log(safeUser.password, city, fullName);     // undefined "Lahore" "Zara"

const merged = { ...{ theme: "light", lang: "en" }, ...{ theme: "dark" } };
console.log(merged); // { theme: "dark", lang: "en" } (later keys win)
console.log(Math.max(...[3, 9, 4])); // 9
```

> **Common mistake:** Destructuring a value that might be `undefined`, such as `const { data } = await res.json()` when the body is `null`. It throws `TypeError`. Give a default: `const { data } = (await res.json()) ?? {}` or `function f({ page = 1 } = {})`.

Full detail: Chapter 14, section 14.10.

## 49.9 Prototypes and the prototype chain

- Every object has a hidden link to another object, its **prototype**. Read it with `Object.getPrototypeOf(obj)`.
- When a property is missing, the engine looks at the prototype, then its prototype, and so on. This is the **prototype chain**. It ends at `Object.prototype`, whose prototype is `null`.
- Methods such as `[].map` live once on `Array.prototype` and are shared by every array.
- `Object.create(proto)` makes an object with a chosen prototype. `Object.create(null)` makes one with no prototype at all.
- `obj.hasOwnProperty("k")` or, better, `Object.hasOwn(obj, "k")` tells you if a property is the object's own and not inherited.

```javascript
const animal = { speak() { return `${this.name} makes a sound`; } };
const cat = Object.create(animal);
cat.name = "Billi";

console.log(cat.speak());                              // "Billi makes a sound"
console.log(Object.getPrototypeOf(cat) === animal);    // true
console.log(Object.hasOwn(cat, "speak"));              // false (inherited)
console.log(Object.getPrototypeOf(Object.prototype));  // null (end of the chain)
```

> **From the past:** In July 2019 a security flaw, CVE-2019-10744, was reported in **Lodash**, one of the most downloaded npm packages. Its `defaultsDeep` function merged user input into objects, and a payload containing `constructor` and `prototype` keys could add properties to `Object.prototype` itself. After that, every object in the app appeared to have those properties, which can bypass checks such as `if (user.isAdmin)`. The bug was fixed in version 4.17.12. This kind of attack is called **prototype pollution**, and the defence is to validate input, block the keys `__proto__`, `constructor` and `prototype` when merging, and use `Object.create(null)` or `Map` for dictionaries built from user data.

> **In one line:** A missing property is looked up along a chain of prototype objects until it is found or the chain ends at `null`.

Full detail: Chapter 14, section 14.11.

## 49.10 Classes

- A `class` is clearer syntax over prototypes and constructor functions. Methods go on `ClassName.prototype`.
- `constructor` runs on `new`. `extends` sets up inheritance and `super(...)` must be called before using `this` in a subclass constructor.
- `#field` is a truly **private** field, checked by the language. `static` members belong to the class, not to instances.
- Classes are not hoisted for use (they are in the TDZ), their bodies always run in strict mode, and calling a class without `new` throws.
- Class fields declared with arrow functions (`handle = () => {}`) keep `this` bound, but each instance gets its own copy.

```javascript
class Account {
  #balance = 0;               // private
  static count = 0;           // shared by the class

  constructor(owner) {
    this.owner = owner;
    Account.count++;
  }
  deposit(paisa) {
    if (paisa <= 0) throw new RangeError("Amount must be positive");
    this.#balance += paisa;
    return this;              // allows chaining
  }
  get balance() { return this.#balance; }
}

class Savings extends Account {
  constructor(owner, rate) { super(owner); this.rate = rate; } // super before this
}

const acc = new Savings("Fatima", 0.05).deposit(5000).deposit(2500);
console.log(acc.balance, Account.count); // 7500 1
// console.log(acc.#balance);            // SyntaxError outside the class
```

> **Difference:** **`#private` vs TypeScript `private`.** `#balance` is enforced by JavaScript at run time, so no code outside the class can read it. TypeScript's `private balance` is checked only at compile time and becomes a normal, readable property in the output. Use `#` when privacy must hold at run time.

Full detail: Chapter 14, section 14.12.

## 49.11 Arrays and their methods

- **Mutating** methods change the array: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`.
- **Non-mutating** methods return a new array: `map`, `filter`, `slice`, `concat`, `flatMap`, and the ES2023 copies `toSorted`, `toReversed`, `toSpliced` and `with`.
- Search with `find`, `findIndex`, `findLast`, `includes`, `some` and `every`. `includes` finds `NaN`; `indexOf` does not.
- `reduce` folds an array into one value. Always pass a starting value.
- `sort()` with no compare function sorts as **strings**. For numbers use `(a, b) => a - b`.
- `Object.groupBy(items, fn)` (ES2024) groups items into an object of arrays.

```javascript
const cart = [
  { name: "Kurta", price: 2500, qty: 2, category: "clothes" },
  { name: "Lamp", price: 1800, qty: 1, category: "home" },
  { name: "Scarf", price: 900, qty: 3, category: "clothes" },
];

const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
const cheapFirst = cart.toSorted((a, b) => a.price - b.price).map((i) => i.name);
const byCategory = Object.groupBy(cart, (i) => i.category);

console.log(total);                    // 9500
console.log(cheapFirst);               // ["Scarf", "Lamp", "Kurta"]
console.log(Object.keys(byCategory));  // ["clothes", "home"]
console.log([10, 1, 2].sort());        // [1, 10, 2] (string order)
console.log([10, 1, 2].sort((a, b) => a - b)); // [1, 2, 10]
```

> **Real-world example:** An online store like Daraz could compute the cart total with `reduce`, show "sorted by price" with `toSorted` so the original order stays intact for "sorted by date added", and build category filters with `Object.groupBy`. Because none of these mutate the cart, a React component can compare old and new arrays by reference and re-render correctly.

> **Common mistake:** Calling `sort()` on an array that came from props or state. It sorts in place, so you silently change data that another part of the app owns. Use `toSorted` or `[...arr].sort(...)`.

Full detail: Chapter 14, section 14.13.

## 49.12 Iterators and generators

- An **iterable** is any object with a `[Symbol.iterator]()` method. Arrays, strings, `Map`, `Set` and `arguments` are iterable; plain objects are not.
- `for...of`, spread `[...x]`, destructuring and `Array.from` all work with any iterable.
- A **generator** (`function*`) pauses at each `yield` and resumes when asked for the next value. It produces values **lazily**, one at a time.
- An **async generator** (`async function*`) yields values over time, and you read it with `for await...of`.
- ES2025 **iterator helpers** add `map`, `filter`, `take` and `toArray` directly on iterators.

```javascript
function* ids(start = 1) {
  let id = start;
  while (true) yield id++; // infinite, but only computes what is asked for
}

const firstThree = ids(100).take(3).toArray(); // iterator helpers (ES2025)
console.log(firstThree); // [100, 101, 102]
```

> **Difference:** **`for...of` vs `for...in`.** `for...of` walks the **values** of an iterable such as an array. `for...in` walks the enumerable **keys** of an object, including inherited ones, and gives array indexes as strings. Use `for...of` for arrays and `Object.entries` with `for...of` for objects.

Full detail: Chapter 14, section 14.14.

## 49.13 `Map`, `Set`, `WeakMap` and `WeakSet`

- **`Map`** is a real dictionary: keys of any type, insertion order kept, `size` built in and no clash with prototype keys.
- **`Set`** stores unique values. `[...new Set(arr)]` removes duplicates. ES2025 adds `union`, `intersection` and `difference`.
- **`WeakMap`** and **`WeakSet`** hold their keys **weakly**: if nothing else refers to a key object, it can be garbage-collected and its entry disappears.
- Weak collections have object keys only and cannot be looped over or sized.
- Use a plain object for fixed, known fields (a record). Use `Map` when keys come from data.

```javascript
const onlineRiders = new Map();
onlineRiders.set("r-17", { lat: 31.52, lng: 74.35 });
console.log(onlineRiders.size, onlineRiders.has("r-17")); // 1 true

const tags = new Set(["urgent", "o+", "urgent"]);
console.log([...tags]); // ["urgent", "o+"]
console.log([...new Set([1, 2, 3]).intersection(new Set([2, 3, 4]))]); // [2, 3]

const metadata = new WeakMap();
let socket = { id: "abc" };
metadata.set(socket, { joinedAt: Date.now() });
socket = null; // the entry can now be garbage-collected
```

> **Difference:** **`Map` vs plain object.** An object's keys become strings (or symbols), it inherits keys from `Object.prototype` and has no `size`. A `Map` keeps any key type, keeps insertion order, has `size`, and is faster for frequent adds and deletes. JSON supports objects directly but not `Map`.

Full detail: Chapter 14, section 14.15.

## 49.14 Symbols

- `Symbol("label")` creates a **unique** value. Two symbols with the same label are still different.
- Symbols make property keys that never clash with other keys and are skipped by `Object.keys` and `JSON.stringify`.
- `Symbol.for("key")` returns a shared symbol from a global registry, the same one each time.
- **Well-known symbols** let your objects plug into the language: `Symbol.iterator` (for `for...of`), `Symbol.asyncIterator`, `Symbol.toPrimitive` and `Symbol.hasInstance`.

```javascript
const id = Symbol("id");
const donor = { name: "Omar", [id]: 991 };

console.log(Object.keys(donor));    // ["name"]
console.log(JSON.stringify(donor)); // {"name":"Omar"}
console.log(donor[id]);             // 991
console.log(Symbol("x") === Symbol("x"));         // false
console.log(Symbol.for("x") === Symbol.for("x")); // true
```

Full detail: Chapter 14, section 14.16.

## 49.15 Modules: ES modules and CommonJS

- **ES modules (ESM)** use `import` and `export`. They are the standard in browsers and modern Node.js. Imports are **static**, so tools can tree-shake unused code.
- **CommonJS (CJS)** uses `require()` and `module.exports`. It is Node.js's older system, loaded synchronously at run time.
- Node.js treats a `.js` file as ESM when the nearest `package.json` has `"type": "module"`. `.mjs` is always ESM and `.cjs` is always CommonJS.
- ESM runs in strict mode, supports **top-level `await`** and has no `__dirname`; use `import.meta.dirname` in recent Node.js versions or `import.meta.url`.
- `import()` (dynamic import) loads a module on demand and returns a promise. It works in both systems.

```javascript
// money.js (ESM, with "type": "module" in package.json)
export const toRupees = (paisa) => (paisa / 100).toFixed(2);
export default function formatPKR(paisa) {
  return `Rs ${toRupees(paisa)}`;
}

// app.js
import formatPKR, { toRupees } from "./money.js"; // the .js extension is required in Node ESM
console.log(formatPKR(12550), toRupees(99));     // "Rs 125.50" "0.99"
```

| | ES modules | CommonJS |
|---|---|---|
| Syntax | `import` / `export` | `require` / `module.exports` |
| Loading | Static, can be async | Synchronous, at run time |
| Top-level `await` | Yes | No |
| `__dirname` | No (`import.meta.dirname`) | Yes |
| Tree-shaking | Easy | Hard |
| Strict mode | Always | Only with `"use strict"` |

> **Common mistake:** Leaving out the file extension in Node.js ESM (`import x from "./money"`). Node's ESM loader does not guess extensions, so it fails with `ERR_MODULE_NOT_FOUND`. Bundlers such as Vite and Next.js allow it, which is why the habit forms.

Full detail: Chapter 14, section 14.17.

## 49.16 Promises and `async`/`await`

- A **promise** is an object for a value that will arrive later. It is **pending**, then settles once as **fulfilled** or **rejected**.
- `.then`, `.catch` and `.finally` each return a **new** promise, which is why chains work. Returning a promise inside `.then` makes the chain wait for it.
- `async` functions always return a promise. `await` pauses only that function until the promise settles; the rest of the program keeps running.
- Independent work should run in parallel with `Promise.all`. Awaiting one by one in a loop makes it sequential.
- `await` inside `array.forEach` does not wait. Use `for...of` for sequential work or `Promise.all(arr.map(...))` for parallel work.

```javascript
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

async function loadDashboard() {
  // both waits run at the same time: about 300 ms in total, not 600 ms
  const [donors, requests] = await Promise.all([wait(300, ["d1"]), wait(300, ["r1"])]);

  const results = await Promise.allSettled([
    wait(50, "ok"),
    Promise.reject(new Error("SMS service down")),
  ]);
  console.log(results.map((r) => r.status)); // ["fulfilled", "rejected"]
  return { donors, requests };
}

loadDashboard().then((d) => console.log(d));
```

| Combinator | Settles when | Rejects when |
|---|---|---|
| `Promise.all` | All fulfil | Any one rejects (fails fast) |
| `Promise.allSettled` | All settle | Never |
| `Promise.race` | The first settles | The first settled one rejected |
| `Promise.any` | The first fulfils | All reject (`AggregateError`) |

> **Real-world example:** A university LMS could build a student's home page from courses, results and announcements. With `Promise.allSettled`, a slow or failing announcements service shows a small "could not load" card while the courses and results still appear, instead of the whole page failing as it would with `Promise.all`.

> **From the past:** In October 2020 **Node.js 15** changed how it treats an **unhandled promise rejection**, a rejected promise that no code ever catches. Earlier versions printed a warning and kept running, so many servers ran for years with hidden failures. From version 15 the default became to throw, which crashes the process. Many apps broke on upgrade, and the lesson was clear: every promise needs a `catch`, either directly or through an `await` inside `try`.

Full detail: Chapter 14, section 14.18.

## 49.17 Error handling

- Built-in error types include `Error`, `TypeError`, `RangeError`, `SyntaxError` and `ReferenceError`. Throw `Error` objects, never strings, so you keep the stack trace.
- Make custom errors by extending `Error` and setting `name`. Add a **`cause`** to keep the original error: `new Error("msg", { cause: err })`.
- `try`/`catch` only catches errors from `await`ed promises. A promise you do not `await` escapes the `try`.
- `finally` runs whether the code succeeded or failed. Use it to close resources or hide spinners.
- Last-resort handlers: `process.on("unhandledRejection")` in Node.js and the `unhandledrejection` event in browsers. Log and report there; do not use them as normal control flow.

```javascript
// Run as an ES module (for example errors.mjs) so top-level await works.
class NotFoundError extends Error {
  name = "NotFoundError";
}

async function findDonor(id) {
  try {
    if (id !== 1) throw new TypeError(`no row for ${id}`);
    return { id, group: "O+" };
  } catch (err) {
    throw new NotFoundError(`Donor ${id} not found`, { cause: err });
  }
}

try {
  await findDonor(5);
} catch (err) {
  console.log(err instanceof NotFoundError, err.name); // true "NotFoundError"
  console.log(err.cause.message);                      // "no row for 5"
}
```

> **Common mistake:** An empty `catch {}` that swallows the error. The bug is still there, but now nothing logs it and the user sees a blank screen. Catch only what you can handle, add context with `cause`, and rethrow everything else.

Full detail: Chapter 14, section 14.19.

## 49.18 The event loop

- JavaScript runs your code on **one thread** with one **call stack**. Slow work such as timers and network calls is handed to the runtime, which queues a callback when it is done.
- The **event loop** repeats: run one **task** (macrotask) to completion, then run **all microtasks**, then the browser may **render** a frame.
- **Tasks:** `setTimeout`, `setInterval`, I/O, UI events, `MessageChannel`. **Microtasks:** promise callbacks, code after `await`, `queueMicrotask`.
- Because all microtasks run before the next task, a resolved promise's `.then` always runs before a `setTimeout(fn, 0)`.
- A long task blocks clicks, typing and painting. Split the work into chunks, yield with `await new Promise((r) => setTimeout(r))` or `scheduler.yield()` where supported, or move it to a **Web Worker**.

```javascript
console.log("1 sync");
setTimeout(() => console.log("5 task"), 0);
Promise.resolve().then(() => console.log("3 microtask"));
queueMicrotask(() => console.log("4 microtask"));
(async () => {
  console.log("2 sync inside async");
  await null;
  console.log("4b after await (microtask)");
})();
// Order: 1 sync, 2 sync inside async, 3 microtask, 4 microtask,
//        4b after await (microtask), 5 task
```

> **Analogy:** The event loop is a single cashier at a bank. The cashier serves one customer from the main queue completely. Before calling the next customer, the cashier finishes every small "one more thing" request (microtasks) from the people already served. A customer who takes twenty minutes holds up the whole bank, which is a long task.

Full detail: Chapter 14, section 14.20.

## 49.19 Timers, debounce and throttle

- `setTimeout(fn, ms)` runs once after **at least** `ms`. `setInterval` repeats. Both return an id for `clearTimeout` / `clearInterval`.
- `requestAnimationFrame(fn)` runs just before the next paint. Use it for animation, not timers.
- **Debounce** waits until calls stop for `ms`, then runs once. Use it for search boxes and resize.
- **Throttle** runs at most once per `ms`. Use it for scroll handlers and sending GPS updates.

```javascript
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);                       // cancel the previous wait
    timer = setTimeout(() => fn(...args), ms); // start a new one
  };
}

function throttle(fn, ms) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
  };
}

const search = debounce((q) => console.log("search", q), 300);
search("bir"); search("biry"); search("biryani"); // logs "search biryani" once
```

> **Real-world example:** A food delivery app like foodpanda could debounce its restaurant search so it calls the API once after the user stops typing for 300 ms, not once per key. The rider app could throttle location uploads to one every five seconds, however often the GPS fires.

Full detail: Chapter 14, section 14.21.

## 49.20 The DOM and events

- Select with `document.querySelector` and `querySelectorAll`. Create with `createElement`, fill with `textContent` and insert with `append`.
- `innerHTML` with user data allows **XSS** (cross-site scripting). Use `textContent` for text.
- An event goes through three phases: **capture** (down from `window`), **target**, then **bubble** (back up).
- **Event delegation** puts one listener on a parent and uses `e.target.closest(...)` to find which child was clicked. It also covers children added later.
- `e.preventDefault()` stops the browser's default action (such as submitting a form). `e.stopPropagation()` stops the event moving to other elements.
- Pass `{ signal }` from an `AbortController` to remove many listeners with one `abort()`.

```javascript
const list = document.querySelector("#donors");
const controller = new AbortController();

list.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-id]");
  if (!button) return;                       // click was not on a button
  console.log("contact donor", button.dataset.id);
}, { signal: controller.signal });

const li = document.createElement("li");
li.textContent = "<b>Ali</b> (O+)";          // shown as text, not run as HTML
list.append(li);

// later, for example when the widget is removed:
controller.abort();                          // removes the listener
```

> **Difference:** **`e.target` vs `e.currentTarget`.** `target` is the element the user actually clicked, perhaps an icon inside a button. `currentTarget` is the element the listener is attached to. In delegation you read `target` and walk up with `closest`.

Full detail: Chapter 14, sections 14.22 and 14.23.

## 49.21 `fetch`, `AbortController` and storage

- `fetch` returns a promise for a `Response`. It **does not reject on HTTP errors** such as 404 or 500; check `res.ok`. It rejects only on network failure or abort.
- Read the body once with `res.json()`, `res.text()` or `res.blob()`.
- Cancel with `AbortController`, or time out with `AbortSignal.timeout(ms)`. Cancelling old requests stops slow answers from overwriting newer ones.
- `credentials: "include"` sends cookies to another origin, which also needs the right CORS headers from the server.
- Store auth in **`HttpOnly`, `Secure`, `SameSite` cookies**. `localStorage` (per origin, survives restarts) and `sessionStorage` (per tab) hold strings only and any script on the page can read them. **IndexedDB** holds large or offline data.

```javascript
async function getJSON(url, { timeoutMs = 8000 } = {}) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

localStorage.setItem("prefs", JSON.stringify({ theme: "dark" })); // strings only
const prefs = JSON.parse(localStorage.getItem("prefs") ?? "{}");
```

> **Warning:** Never keep access tokens in `localStorage`. One XSS bug lets an attacker's script read and send them anywhere. An `HttpOnly` cookie cannot be read by JavaScript at all.

> **Looking ahead:** Expect more apps to move cancellation and timeouts onto `AbortSignal` everywhere, since `AbortSignal.timeout` and `AbortSignal.any` now work in browsers and Node.js. Learn the pattern of passing one `signal` through every layer, from the click handler to `fetch` and database calls, because many libraries now accept it.

Full detail: Chapter 14, sections 14.24 and 14.25.

## 49.22 JSON, dates and `Intl`

- `JSON.stringify` drops `undefined` and functions from objects, turns `NaN` into `null`, turns a `Date` into an ISO string, turns `Map` and `Set` into `{}`, and **throws** on `BigInt`.
- `JSON.parse` gives back strings for dates. Revive them yourself, or validate the whole payload with a schema library such as Zod.
- `Date` months start at **0** (January is 0). A date-only string like `"2026-03-01"` is read as UTC, but `"2026-03-01T09:00"` is read as local time.
- Store and send instants as **UTC ISO strings** (`toISOString()`). Convert to a time zone only for display.
- Format for people with `Intl`: `DateTimeFormat`, `NumberFormat`, `RelativeTimeFormat` and `PluralRules`.

```javascript
console.log(JSON.stringify({ a: undefined, b: NaN, d: new Date(0), m: new Map() }));
// {"b":null,"d":"1970-01-01T00:00:00.000Z","m":{}}

const appointment = new Date("2026-03-01T04:30:00Z"); // an instant in UTC
console.log(new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi",
}).format(appointment)); // the same instant shown as 9:30 am in Karachi

console.log(new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" })
  .format(125050)); // Rs 125,050.00 style output (exact symbol depends on the runtime)
```

> **From the past:** In 1995 Brendan Eich was told to make JavaScript's dates work like Java's, so the `Date` object copied the design of `java.util.Date`, including months counted from 0. In 1997 Java 1.1 deprecated most of those methods and moved on to better classes. JavaScript could not drop them without breaking the web, so the same confusing API has lasted for three decades.

> **From the past:** In the early 2000s **Douglas Crockford** described **JSON**, a tiny data format built from JavaScript's object and array literal syntax, and published it at json.org. He left out comments on purpose, later explaining that people had begun to put parsing instructions in them, which would have broken compatibility between parsers. JSON was standardised as ECMA-404 in 2013 and replaced XML as the usual format for web APIs.

> **Real-world example:** A hospital system could store every appointment as a UTC instant in PostgreSQL and send it as an ISO string. The patient's phone formats it with `Intl.DateTimeFormat` in `Asia/Karachi`, and a visiting doctor's laptop in Dubai shows the right local time from the same data, so nobody turns up an hour late.

> **Looking ahead:** The **Temporal** API, a modern replacement for `Date` with separate types for plain dates, times, zoned date-times and durations, has started shipping in browsers. Expect it to become the normal way to handle dates in the next few years. Learn the idea behind it now: keep instants, calendar dates and time zones as different things.

Full detail: Chapter 14, sections 14.26 and 14.27.

## 49.23 Regular expressions

- A regex literal is `/pattern/flags`. Common flags: `g` (all matches), `i` (ignore case), `m` (multi-line `^` and `$`), `u` / `v` (Unicode), `s` (`.` matches newlines).
- Anchor validation patterns with `^` and `$`, or a "valid" check will pass on text that only contains a match.
- Use `test` for yes or no, `match` or `matchAll` (needs `g`) to extract, and `replace` / `replaceAll` to change text.
- **Named groups** `(?<name>...)` make results readable through `match.groups`.
- Nested quantifiers such as `(a+)+` can take exponential time on bad input (**ReDoS**). Keep patterns simple and limit input length.

```javascript
const pkMobile = /^03\d{2}-?\d{7}$/;
console.log(pkMobile.test("0300-1234567")); // true
console.log(pkMobile.test("call 0300-1234567 now")); // false (anchored)

const text = "Order #A12 and order #B7";
for (const m of text.matchAll(/#(?<code>[A-Z]\d+)/g)) console.log(m.groups.code); // A12, B7
```

> **Common mistake:** Reusing a regex with the `g` flag in `test` calls. A global regex remembers `lastIndex`, so the second `test` on the same string can return `false`. Drop `g` for validation, or create the regex inside the function.

Full detail: Chapter 14, section 14.28.

## 49.24 Immutability, memory, tooling and runtimes

- **Immutable updates** create new objects instead of changing old ones: `{ ...state, count: state.count + 1 }`, `arr.with(i, v)`, `arr.filter(...)`. React and Redux rely on this to detect changes by reference.
- The engine frees memory with a **garbage collector**: an object is collected once nothing reachable refers to it. **Leaks** come from forgotten listeners, timers, growing caches and closures that hold large data.
- **Measure** before optimising: DevTools Performance and Memory panels, `console.time`, and `node --inspect` for servers.
- Build tools **transpile** (Babel, SWC, esbuild), **bundle** (Vite, webpack, Turbopack, Rollup), **tree-shake** unused exports and **minify**.
- The browser is a sandbox with `window`, the DOM and storage. Node.js has `process`, the file system and the network. Both now share `fetch`, `URL`, `AbortController`, `structuredClone` and web streams. Never ship secrets to the browser.

```javascript
const state = { items: [{ id: 1, qty: 1 }], total: 100 };
const next = { ...state, items: state.items.map((i) => ({ ...i, qty: i.qty + 1 })) };
console.log(state.items[0].qty, next.items[0].qty, state === next); // 1 2 false
```

> **Looking ahead:** Node.js can now run many TypeScript files directly by stripping the type annotations, and a TC39 proposal for type annotations in JavaScript itself is under discussion. Expect less build setup for small servers and scripts. Keep learning plain JavaScript semantics, because the types are removed and the JavaScript is what runs.

> **Looking ahead:** **Explicit resource management**, the `using` declaration that closes files, sockets and database connections automatically at the end of a block, has begun shipping in JavaScript engines. Expect libraries to add `Symbol.dispose` support. It will replace many `try`/`finally` blocks you write today.

> **Looking ahead:** TC39 adds a new edition every June, and recent ones brought `Object.groupBy`, `toSorted`, `Promise.withResolvers`, `Set` methods and iterator helpers. Expect this steady pace to continue, with **decorators** (already used by NestJS through TypeScript) likely to arrive natively. Check the MDN compatibility table before using a new feature in a browser app.

Full detail: Chapter 14, sections 14.29 to 14.32.

## JavaScript cheat sheet

| Goal | Code |
|---|---|
| Compare safely | `a === b`; null or undefined: `x == null` |
| Default for missing only | `value ?? fallback` |
| Safe deep read | `order?.rider?.name` |
| Set if missing | `opts.retries ??= 3` |
| Shallow / deep copy | `{ ...obj }` / `structuredClone(obj)` |
| Drop a field | `const { password, ...safe } = user` |
| Sort numbers, no mutation | `arr.toSorted((a, b) => a - b)` |
| Sum | `arr.reduce((s, x) => s + x, 0)` |
| Unique values | `[...new Set(arr)]` |
| Group | `Object.groupBy(arr, (x) => x.key)` |
| Loop an object | `for (const [k, v] of Object.entries(obj))` |
| Keep `this` in a callback | arrow function or `fn.bind(obj)` |
| Parallel / tolerant | `Promise.all([...])` / `Promise.allSettled([...])` |
| Sequential async loop | `for (const x of list) await work(x)` |
| Timeout a fetch | `fetch(url, { signal: AbortSignal.timeout(8000) })` |
| HTTP error check | `` if (!res.ok) throw new Error(`HTTP ${res.status}`) `` |
| Error with context | `throw new Error("Load failed", { cause: err })` |
| Safe text in DOM | `el.textContent = text` |
| Store an instant | `date.toISOString()` |
| Order of execution | sync code, then all microtasks, then one task |

## Chapter summary

- Seven **primitives** plus **object**; objects are shared by reference. Floats are inexact, so keep money in integer units.
- **Coercion** follows fixed rules and eight values are falsy. Use `===`; `Object.is` handles `NaN`.
- `let`/`const` are block-scoped with a **TDZ**; `var` is function-scoped. **Closures** keep the variables of the place a function was written. `this` comes from the call: `new`, explicit, implicit, default. Arrows borrow `this`.
- `?.`, `??`, destructuring, spread and rest make object code short and safe. Lookups walk the **prototype chain**; **classes** are clearer syntax over it, with `#private` fields.
- Prefer non-mutating array methods and always pass a compare function to `sort`. Iterables power `for...of`; generators are lazy; `Map`, `Set` and weak collections fit dynamic keys and object metadata; symbols are unique keys.
- **ESM** is the standard module system; CommonJS remains in older Node.js code. Promises settle once; use `Promise.all` for parallel work, catch every rejection and add `cause` to errors.
- The **event loop** runs one task, then all microtasks, then renders. Long tasks freeze the page.
- Debounce waits for silence; throttle limits the rate. Use `textContent`, delegation and `AbortController`. `fetch` needs a `res.ok` check. Keep tokens in `HttpOnly` cookies. Send dates as UTC ISO strings and format with `Intl`.
- Anchor regexes, avoid nested quantifiers, update state immutably and measure before optimising.

## Key terms

| Term | Simple meaning |
|---|---|
| Primitive | A simple, immutable value such as a number or string |
| Coercion | Automatic conversion of a value to another type |
| Hoisting | Declarations registered before code runs |
| Temporal dead zone | The time before a `let`/`const` line when reading it throws |
| Closure | A function plus the outer variables it remembers |
| Prototype chain | The links an object follows to find missing properties |
| Iterable | An object with `Symbol.iterator`, usable in `for...of` |
| Generator | A function that pauses at `yield` and produces values lazily |
| WeakMap | A map whose object keys do not stop garbage collection |
| ES module | A file using `import`/`export` |
| Promise | An object for a value that arrives later |
| Microtask | A queued job (promise callback, code after `await`) run before the next task |
| Event loop | The cycle that runs tasks, microtasks and rendering |
| Debounce / throttle | Run after calls stop / run at most once per interval |
| Event delegation | One listener on a parent handling events for its children |
| XSS | Running an attacker's script inside your page |
| ReDoS | A regex that takes exponential time on crafted input |

## Exercises

1. Without running it, write the output of `[] == false`, `null == 0`, `"10" > "9"`, `[2, 10, 1].sort()` and `typeof typeof 1`. Then run them and explain each result.
2. Write `makeRateLimiter(limit)` that returns a function allowing only `limit` calls and returning `false` afterwards, using a closure and no global variables.
3. Create an object with a method that logs `this.name` inside a `setTimeout`. Make it fail with a regular function, then fix it in two ways: an arrow function and `bind`.
4. Given a cart array, write one expression each for the total, the most expensive item, items grouped by category and a copy sorted by name, without mutating the original.
5. Build a `range(from, to, step)` generator and use it with spread, `for...of` and iterator helpers to get the first five even numbers above 100.
6. Write a `withTimeout(promise, ms)` helper using `Promise.race`, then rewrite it with `AbortSignal.timeout` around `fetch`.
7. Write five lines mixing `console.log`, `setTimeout`, `Promise.resolve().then`, `queueMicrotask` and an `async` function with `await`. Predict the order, run it in Node.js and in a browser, and explain any difference.
8. Build a small page with a list of 100 donors, one delegated click listener, a debounced search box and an `AbortController` that cancels the previous search request.
9. Write a `safeMerge(target, source)` that copies nested objects but ignores the keys `__proto__`, `constructor` and `prototype`, and prove with a test that a polluting payload no longer affects `{}`.

## Interview questions

> **Interview:** What is the difference between `==` and `===`?

`===` compares type and value with no conversion, so `1 === "1"` is `false`. `==` first converts the operands by the abstract equality rules, which gives surprises such as `0 == ""` and `[1] == 1` being `true`, while `null` equals only `undefined`. I use `===` everywhere and allow `x == null` only as a short check for null or undefined. Neither operator treats `NaN` as equal to itself, so I use `Number.isNaN` or `Object.is` for that.

> **Interview:** Explain `var`, `let` and `const`, hoisting and the temporal dead zone.

`var` is function-scoped and hoisted with the value `undefined`, so reading it early gives `undefined` and it leaks out of blocks. `let` and `const` are block-scoped and hoisted too, but they stay in the temporal dead zone until their declaration runs, so reading them early throws a `ReferenceError`. `const` prevents reassignment of the variable, not changes to the object. A loop with `let` gets a fresh binding each iteration, which fixes the classic `setTimeout` loop that prints 3, 3, 3 with `var`.

> **Interview:** What is a closure? Give a practical use.

A closure is a function together with the variables from the scope where it was defined, kept alive even after the outer function has returned. Because scope is lexical, the inner function can still read and update those variables. I use closures for private state such as a counter or a rate limiter, for factories, for `once` and memoisation, and for debounce, where the timer id lives in the closure. React hooks also depend on closures, which is why stale closures appear when dependencies are missing.

> **Interview:** How is `this` decided in JavaScript?

`this` is set by how a function is called. With `new`, it is the new object. With `call`, `apply` or `bind`, it is the object passed. With `obj.method()`, it is `obj`. In a plain call it is `undefined` in strict mode and modules. Arrow functions have no `this` of their own and use the `this` of the surrounding code, which makes them good for callbacks inside methods. A common bug is passing `obj.method` as a callback, which loses `obj`; binding or wrapping it in an arrow fixes it.

> **Interview:** What is the prototype chain, and how do classes relate to it?

Every object has an internal link to a prototype object. When a property is not found on the object, the engine looks on its prototype and continues up the chain until it reaches `Object.prototype` and then `null`. Shared methods live once on a prototype, for example `Array.prototype.map`. A `class` is syntax over this model: methods go on `Class.prototype`, `extends` links one prototype to another, and `super` calls the parent. Classes also add real `#private` fields, strict mode and an error if called without `new`.

> **Interview:** Explain the event loop, tasks and microtasks.

JavaScript runs on one thread with a call stack. Timers, network and I/O are handled by the runtime, which queues callbacks when they finish. The event loop takes one task, such as a timer callback or a click handler, runs it to completion, then runs every queued microtask, such as promise callbacks and code after `await`, and then the browser may render. That is why `Promise.resolve().then(...)` runs before `setTimeout(..., 0)`. A long task delays everything, so heavy work should be split up or moved to a Web Worker or worker thread.

> **Interview:** What is the difference between `Promise.all`, `allSettled`, `race` and `any`?

`Promise.all` waits for all promises and rejects as soon as one rejects, so it suits tasks that all must succeed. `Promise.allSettled` waits for all and never rejects, returning a status for each, which suits independent widgets. `Promise.race` settles with the first promise to settle, which is useful for timeouts. `Promise.any` fulfils with the first success and rejects with an `AggregateError` only if all fail, which suits trying several mirrors.

> **Interview:** Why does `await` inside `forEach` not work as expected?

`forEach` calls the callback for each item and ignores its return value, so the promises returned by the async callbacks are never awaited. The loop finishes at once, the code after it runs before the work is done, and rejections may go unhandled. For sequential work I use `for...of` with `await`. For parallel work I use `await Promise.all(items.map(async (item) => ...))`, with a concurrency limit if there are many items.

> **Interview:** What is event delegation and why use it?

Events bubble from the target up through its ancestors. Event delegation puts one listener on a parent and uses `event.target.closest(selector)` to find which child the event came from. It uses less memory than one listener per item, it works for children added later, and it makes cleanup easy. Events that do not bubble, such as `focus`, need `focusin` or a capture listener instead.

> **Interview:** Why does `fetch` not throw on a 404, and how do you handle errors and timeouts?

`fetch` rejects only when the request could not complete, such as a network failure, a CORS block or an abort. A 404 or 500 is still a valid HTTP response, so the promise fulfils and I must check `res.ok` or `res.status` and throw myself. For timeouts I pass `signal: AbortSignal.timeout(ms)`, and for user cancellation an `AbortController`, which also prevents an old slow response from overwriting a newer one.

> **Interview:** Where should a web app store an authentication token?

I prefer an `HttpOnly`, `Secure`, `SameSite` cookie set by the server, because JavaScript cannot read it, so an XSS bug cannot steal it. `localStorage` and `sessionStorage` are readable by any script on the page, so a single XSS flaw exposes the token. Cookies need CSRF protection, which `SameSite` and, where needed, CSRF tokens provide. In memory only is also an option for short-lived access tokens, with a refresh token in an `HttpOnly` cookie.

> **Interview:** What is the difference between ES modules and CommonJS?

ES modules use `import` and `export`, are static so tools can tree-shake them, always run in strict mode and support top-level `await`. CommonJS uses `require` and `module.exports`, loads synchronously at run time and provides `__dirname`. In Node.js, `"type": "module"` in `package.json` or the `.mjs` extension selects ESM, and `.cjs` selects CommonJS. New code should use ESM, while many older packages and tools still ship CommonJS.
