# Chapter 4: Programming Fundamentals

You will write code in at least three languages in this book: TypeScript for Next.js and NestJS, Dart for Flutter, and Python for FastAPI and AI work. They look different on the surface. Underneath, they share the same small set of ideas: values, variables, types, decisions, repetition, functions, errors and waiting for slow work. A developer who understands those ideas can read almost any language within a week. A developer who only memorised one language's syntax is lost the moment the stack changes.

This chapter teaches those shared ideas once, and shows every example side by side in TypeScript, Dart and Python. You will see where the three languages agree, where they differ, and why. The differences are where most real bugs live: a value that is `null` when you did not expect it, a loop that captures the wrong variable, an `await` that was forgotten, or an error that was swallowed silently.

We start with the smallest thing a program can hold, a single value, and finish with the event loop in depth and a small but realistic BloodBridge feature written in all three languages.

**What you will learn in this chapter**

- What values, expressions and statements are, and how to run code in each language
- Variables and constants: `let`/`const`, `var`/`final`/`const`, and Python names
- Primitive types and type systems: static vs dynamic, strong vs weak, inference
- Null safety in TypeScript, Dart and Python
- Operators, equality and truthiness
- Strings and interpolation
- Conditionals, `switch` and pattern matching
- Loops and the collections you loop over: lists, maps, sets, tuples and records
- Functions: parameters, defaults, named arguments, return types, arrow functions and lambdas
- Closures, higher-order functions, and `map`, `filter` and `reduce`
- Scope, hoisting and immutability
- Error handling and custom errors
- Synchronous and asynchronous code: callbacks, Promises, Futures, coroutines and `async`/`await`
- Streams, and the event loop in depth (microtasks and macrotasks)
- Modules and imports, generics and recursion
- Naming conventions, comments, and how to read error messages and stack traces

> **Analogy:** Throughout this chapter, a program is a **recipe** followed by a cook who never improvises. Values are the ingredients. Variables are labelled jars that hold ingredients. Types are what is allowed in each jar (flour, not water). Conditionals are "if the dough is sticky, add flour". Loops are "stir twenty times". Functions are smaller recipes you can reuse, such as "make the sauce". Asynchronous code is putting the cake in the oven and preparing the icing while you wait.

## 4.1 Values, expressions and statements

A **value** is a single piece of data: the number `42`, the text `"O+"`, the answer `true`. Everything a program does is creating, storing, combining and passing values around.

An **expression** is any piece of code that produces a value. `42` is an expression. So are `2 + 3`, `age >= 18` and `getDonor(7)`.

A **statement** is a complete instruction that does something. Declaring a variable, an `if` block and a `return` are statements. Statements are made of expressions.

```text
const total = price * quantity + delivery;
└─┬─┘ └─┬─┘ └──────────────┬───────────┘
  │     │                  └── expression: produces one value
  │     └── name of the variable
  └── keyword that starts the statement
```

> **Difference:** **expression vs statement.** An expression **produces a value** and can be placed anywhere a value is expected, for example inside a function call. A statement **performs an action** and cannot be used as a value. In TypeScript, `if` is a statement but `cond ? a : b` is an expression. In Dart 3, `switch` can be either. In Python, `x if cond else y` is an expression and `if` is a statement. This is why JSX in React uses `? :` and `&&` instead of `if`: JSX needs expressions.

### Your first program in each language

```typescript
// hello.ts — run with: npx tsx hello.ts
const name: string = "Willaye";
console.log(`Hello, ${name}`);
```

```dart
// hello.dart — run with: dart run hello.dart
void main() {
  // Dart always starts at a top-level function called main
  final name = 'Willaye';
  print('Hello, $name');
}
```

```python
# hello.py — run with: python3 hello.py
name = "Willaye"
print(f"Hello, {name}")
```

```bash
# Setting up a scratch folder for this chapter
mkdir -p ~/code/fundamentals && cd ~/code/fundamentals
npm init -y && npm install -D typescript tsx @types/node   # TypeScript runner
npx tsc --init                                             # creates tsconfig.json
dart --version                                             # comes with the Flutter SDK
python3 --version                                          # 3.10 or newer for this chapter
```

`tsx` runs a TypeScript file directly without a separate compile step. Recall from Chapter 1 (How a Computer Works) that TypeScript is compiled to JavaScript, Dart is compiled ahead of time or run by its VM, and Python is interpreted. Chapter 8 (Anatomy of a Project) explains `tsconfig.json` field by field. For this chapter, make sure it contains `"strict": true`, which `tsc --init` sets by default.

> **Tip:** Keep three terminals or a REPL for quick experiments. Node gives you a REPL with `node`, Python with `python3`, and DartPad (dartpad.dev) runs Dart in the browser. A **REPL** (Read, Evaluate, Print, Loop) runs one line at a time and prints the result, which is the fastest way to test a small idea.

> **In one line:** A program is a list of statements, and statements are built from expressions that produce values.

## 4.2 Variables and constants

A **variable** is a name that refers to a value, so you can use the value later. In the recipe analogy, it is a labelled jar.

> **The problem it solved:** The first programmers wrote machine code and referred to data by its **memory address**, for example "the number stored at location 0x3F2". Change the program and every address could shift. **Assembly languages** (late 1940s and 1950s) allowed symbolic names for locations. **FORTRAN** (1957, led by John Backus at IBM) let scientists write `AREA = WIDTH * HEIGHT`, and the compiler chose the memory addresses. Named variables are the oldest and most important abstraction in programming: you think in names, and the machine handles addresses.

### Declaring variables

```typescript
// TypeScript
let count = 0;             // can be reassigned later
count = count + 1;
const bloodType = "O+";    // cannot be reassigned
// bloodType = "A+";       // ❌ error: Cannot assign to 'bloodType' because it is a constant
var old = "avoid";         // the pre-2015 keyword; function-scoped and hoisted (section 4.12)
```

```dart
// Dart
void main() {
  var count = 0;               // type inferred as int; can be reassigned
  count = count + 1;
  int donors = 12;             // explicit type
  final bloodType = 'O+';      // set once at runtime, never reassigned
  const maxRadiusKm = 10;      // a compile-time constant: known before the app runs
  late String token;           // "I promise to assign this before reading it"
  token = 'abc';
  print('$count $donors $bloodType $maxRadiusKm $token');
}
```

```python
# Python: no keyword, just assign
count = 0
count = count + 1
blood_type = "O+"
MAX_RADIUS_KM = 10     # UPPER_CASE means "treat as constant" (a convention, not enforced)
```

| Concept | TypeScript | Dart | Python |
|---|---|---|---|
| Reassignable variable | `let` | `var` or a type (`int x`) | plain assignment |
| Cannot be reassigned | `const` | `final` | no keyword; `Final` type hint for tools |
| Compile-time constant | no direct equivalent (`as const` for literals) | `const` | none |
| Assign later | `let x: string;` | `late String x;` | assign when ready |
| Old style to avoid | `var` | none | none |

> **Difference:** **`final` vs `const` in Dart.** `final` means "this variable is assigned exactly once", and the value can be calculated at runtime, such as `final now = DateTime.now();`. `const` means "this value is known at compile time" and is also deeply frozen, such as `const radius = 10;` or `const Text('Hello')`. Flutter uses `const` widgets so it can create them once and reuse them on every rebuild, which saves work.

> **Difference:** **`const` in TypeScript vs `const` in Dart.** In TypeScript, `const` only stops the **name** from being pointed at a new value. The object behind it can still change: `const user = { name: "A" }; user.name = "B";` is allowed. In Dart, a `const` object is completely immutable all the way down. TypeScript's `const` is closer to Dart's `final`.

> **Key idea:** Use the strictest declaration that works: `const` in TypeScript, `final` (or `const`) in Dart. Most variables never need to change. When a reader sees `let` or `var`, it should be a signal that this value **will** change, so they pay attention.

### How Python names work

Python variables are **names attached to objects**, not boxes with a fixed type. `x = 5` creates an integer object `5` and attaches the label `x` to it. `x = "five"` moves the label to a new string object. The name has no type; the object does.

```python
x = 5
print(type(x))   # <class 'int'>
x = "five"
print(type(x))   # <class 'str'> — the same name now points to a different kind of object
```

Recall the **value vs reference** section of Chapter 1. Numbers and strings behave like values. Lists, objects and maps are reached through a reference, in all three languages. Assigning them copies the reference, not the data:

```typescript
const a = [1, 2, 3];
const b = a;         // b points to the SAME array
b.push(4);
console.log(a);      // [1, 2, 3, 4] — a changed too
const c = [...a];    // a shallow copy: a new array with the same items
```

> **In one line:** A variable is a name for a value; prefer names that cannot be reassigned unless the value truly needs to change.

## 4.3 Types and type systems

A **type** says what kind of value something is and what you can do with it. You can multiply two numbers, but not two booleans. You can make text upper case, but not a number.

### Primitive types

**Primitive types** are the built-in basic types that everything else is made from.

| Idea | TypeScript | Dart | Python |
|---|---|---|---|
| Whole number | `number` (also `bigint`) | `int` | `int` (unlimited size) |
| Decimal number | `number` (64-bit float) | `double` | `float` |
| Any number | `number` | `num` (`int` or `double`) | `int \| float` |
| Text | `string` | `String` | `str` |
| True/false | `boolean` | `bool` | `bool` |
| "No value" | `null`, `undefined` | `null` (type `Null`) | `None` |
| Unique key | `symbol` | `Symbol` (rare) | none |
| Anything at all | `any`, `unknown` | `dynamic`, `Object?` | `Any` (from `typing`) |

Chapter 1 explained how these are stored in bits: why `0.1 + 0.2` is not `0.3`, why JavaScript numbers are only exact up to 2⁵³ − 1, and why money must be stored in paisa as an integer.

### Static vs dynamic typing

> **The problem it solved:** Early languages forced a choice. Statically typed languages such as FORTRAN, C and later Java caught many mistakes before the program ran, but needed type names written everywhere. Dynamically typed languages such as Lisp, Smalltalk, Python (1991, Guido van Rossum) and JavaScript (1995, Brendan Eich at Netscape) were quick to write, but a typo in a property name only crashed when that line ran, sometimes in front of a customer. Large JavaScript codebases at companies such as Microsoft became hard to change safely. **TypeScript** (released by Microsoft in 2012, designed by Anders Hejlsberg) added optional static types on top of JavaScript. Python added **type hints** (PEP 484, Python 3.5) for the same reason. Dart moved from optional types to a fully sound static type system with Dart 2.

> **Difference:** **static vs dynamic typing.** In a **statically typed** language, types are checked **before the program runs**, by the compiler or type checker. In a **dynamically typed** language, types are checked **while the program runs**, at the moment each operation happens. TypeScript and Dart are static. JavaScript and Python are dynamic. A static checker finds `user.nmae` while you type; a dynamic language finds it when that line executes, which may be in production.

```typescript
// TypeScript: caught before running
function greet(name: string) {
  return name.toUpperCase();
}
greet(42); // ❌ Argument of type 'number' is not assignable to parameter of type 'string'.
```

```python
# Python: runs until the bad line is reached
def greet(name: str) -> str:
    return name.upper()

greet(42)   # AttributeError: 'int' object has no attribute 'upper'  (at runtime)
```

The `: str` in Python is a **type hint**. Python itself ignores it at runtime. A separate tool, such as **mypy** or **Pyright** (used by VS Code's Pylance extension), reads the hints and reports the mistake before you run the code. FastAPI and Pydantic also read hints to validate request data (Chapter 26).

```bash
pip install mypy
mypy hello.py      # error: Argument 1 to "greet" has incompatible type "int"; expected "str"
```

### Strong vs weak typing

> **Difference:** **strong vs weak typing.** This is a different question from static vs dynamic. A **strongly typed** language refuses to mix types silently. A **weakly typed** language converts one type to another automatically, called **implicit coercion**. Python and Dart are strong: `"5" + 1` is an error. JavaScript is weak: `"5" + 1` is `"51"` and `"5" - 1` is `4`. TypeScript reports most of these mistakes at compile time, but the JavaScript it produces still behaves weakly at runtime.

```typescript
// JavaScript's coercion (TypeScript blocks most of these, plain JS does not)
console.log("5" + 1);    // "51"   + with a string joins text
console.log("5" - 1);    // 4      - converts the string to a number
console.log([] + {});    // "[object Object]"
```

```python
print("5" + 1)   # TypeError: can only concatenate str (not "int") to str
print("5" + str(1), int("5") + 1)   # "51" 6 — convert explicitly
```

```dart
void main() {
  // print('5' + 1);         // ❌ compile error: int can't be assigned to String
  print('5' + 1.toString()); // 51
  print(int.parse('5') + 1); // 6
}
```

| Language | Static or dynamic | Strong or weak |
|---|---|---|
| JavaScript | Dynamic | Weak |
| TypeScript | Static (types erased at runtime) | Weak at runtime, mostly strong at compile time |
| Dart | Static, and **sound** | Strong |
| Python | Dynamic (optional hints) | Strong |

A type system is **sound** when "the checker says this is a `String`" is a guarantee at runtime. Dart is sound. TypeScript is deliberately not fully sound: `any`, type assertions (`as`) and data from outside (JSON from an API) can break its promises. This is why you validate external data with Zod in TypeScript (Chapter 15).

### Type inference

**Type inference** means the compiler works out the type from the value, so you do not have to write it.

```typescript
let city = "Lahore";        // inferred: string
const radius = 10;          // inferred: the literal type 10 (a const can never change)
let ids = [1, 2, 3];        // inferred: number[]
```

```dart
var city = 'Lahore';        // inferred: String
final ids = [1, 2, 3];      // inferred: List<int>
```

```python
city = "Lahore"             # type checkers infer str
ids = [1, 2, 3]             # inferred list[int]
```

> **Tip:** Write types explicitly at the **boundaries**: function parameters, return types and public class fields. Let inference handle local variables. Explicit boundary types are documentation that the compiler checks, and inference keeps the inside of functions short.

### any, unknown, dynamic and Object

> **Difference:** **`any` vs `unknown` (and `dynamic` vs `Object?`).** `any` in TypeScript and `dynamic` in Dart switch type checking **off**: anything is allowed, and mistakes appear at runtime. `unknown` in TypeScript and `Object?` in Dart mean "this could be anything, so you must **check** before using it". Use `unknown` and `Object?` for data you do not control, such as parsed JSON.

> **In one line:** Static typing checks before running, dynamic typing checks while running; strong typing refuses silent conversions, weak typing performs them.

> **From the past:** In September 1999 NASA lost the **Mars Climate Orbiter** as it arrived at Mars. Software built by the contractor Lockheed Martin reported thruster impulse in pound-force seconds, while NASA's navigation software expected newton-seconds. Both sides passed plain numbers, so nothing in the code noticed that the units did not match. The small errors added up over months of flight, and the spacecraft came in far too low and was destroyed. A type such as `number` or `double` says what kind of value something is, but not what it means. The lesson for you: when a mistake would be expensive, give values more specific types, or at least names such as `distanceKm`, so a mismatch becomes visible.

> **Looking ahead:** In 2025 Microsoft announced that it is porting the TypeScript compiler and type checker to the Go language, and early builds checked large projects many times faster. Python is seeing the same trend, with new type checkers written in Rust appearing alongside mypy. Expect type checking to become fast enough to run on every keystroke and every commit, even in very large codebases. That removes one of the last excuses for skipping static types. What to learn now: turn on strict mode in TypeScript, add type hints to your Python, and get used to reading type errors, because the tools will check more and check faster.

## 4.4 Null and null safety

`null` means "there is no value here". It is useful: a donor may have no phone number, a search may find nothing. It is also dangerous: calling a method on nothing crashes the program.

> **The problem it solved:** **Tony Hoare** introduced the null reference in the ALGOL W language in 1965. In a 2009 talk he called it his **"billion-dollar mistake"**, because of the countless crashes it caused: `NullPointerException` in Java, `Cannot read properties of undefined` in JavaScript, `Null check operator used on a null value` in Flutter. **Null safety** fixes this at the type level: a type such as `String` can never be null, and only `String?` (or `string | null`) can. The checker then forces you to handle the null case before using the value.

### TypeScript: strictNullChecks

JavaScript has **two** "empty" values. `undefined` means "never assigned" (a missing property, a missing argument). `null` means "deliberately empty". With `"strictNullChecks": true` (part of `"strict": true`), neither can be put into a `string` unless you say so.

```typescript
function findPhone(id: number): string | null {
  return id === 1 ? "0300-1234567" : null;
}

const phone = findPhone(2);
// phone.length;                       // ❌ 'phone' is possibly 'null'.
if (phone !== null) {
  console.log(phone.length);           // ✅ narrowed to string
}
console.log(phone?.length);            // optional chaining: undefined if phone is null
console.log(phone ?? "No phone");      // nullish coalescing: a default for null/undefined
// phone!.length;                     // non-null assertion: "trust me" (crashes here)

type Donor = { name: string; city?: string };   // city may be missing (string | undefined)
```

### Dart: sound null safety

Since Dart 2.12 (2021), Dart has **sound null safety**, and since Dart 3 it is the only mode. Every type is non-nullable unless it ends with `?`.

```dart
String? findPhone(int id) => id == 1 ? '0300-1234567' : null;

void main() {
  final phone = findPhone(2);       // type: String?
  // print(phone.length);           // ❌ compile error: 'phone' can be null
  if (phone != null) {
    print(phone.length);            // ✅ promoted to String inside the if
  }
  print(phone?.length);             // null-aware access
  print(phone ?? 'No phone');       // if-null operator
  String name = 'A';
  String? maybe;                    // defaults to null
  maybe ??= 'default';              // assign only if currently null
  // print(phone!.length);          // ! throws if phone is null: avoid
  print('$name $maybe');
}
```

### Python: Optional and None

Python has one empty value, `None`. Type hints describe it as `str | None` (Python 3.10+) or `Optional[str]` (older style, from `typing`). Python does not enforce it at runtime; mypy or Pyright do.

```python
def find_phone(donor_id: int) -> str | None:
    return "0300-1234567" if donor_id == 1 else None

phone = find_phone(2)
if phone is not None:              # always compare with None using 'is'
    print(len(phone))
print(phone or "No phone")         # careful: 'or' also replaces "" and 0 (section 4.5)
```

| Operation | TypeScript | Dart | Python |
|---|---|---|---|
| Nullable type | `string \| null` | `String?` | `str \| None` |
| Safe access | `a?.b` | `a?.b` | no operator; use `if a is not None` |
| Default if null | `a ?? b` | `a ?? b` | `b if a is None else a` |
| Assign if null | `a ??= b` | `a ??= b` | `if a is None: a = b` |
| Force non-null | `a!` | `a!` | none |

> **Common mistake:** Silencing the checker with `!` everywhere (`user!.name!`) because it is quicker than handling null. Each `!` is a crash waiting to happen, and Flutter's `Null check operator used on a null value` is one of the most common production errors. Handle the null case with `if`, `?.`, `??` or an early `return`, and keep `!` for cases where you have just proved the value exists.

> **Real-world example:** In BloodBridge, `lastDonationDate` is `DateTime?` because new donors have never donated. The eligibility check must handle that case explicitly: "no previous donation" means eligible, not "crash". The type system forces you to think about it when you write the code, instead of discovering it when the first new user signs up.

> **In one line:** Null safety makes "might be empty" part of the type, so the compiler forces you to handle it before it can crash.

> **Looking ahead:** Null safety has spread from newer languages such as Kotlin, Swift and Dart into older ones. C# added nullable reference types in 2019, and the `tsconfig.json` that `tsc --init` creates turns on `strict`, which includes `strictNullChecks`. Expect null safety to be treated as the normal default in new projects and new languages. Expect reviewers to question every `!` or `as` that silences the checker. What to learn now: model "might be missing" with `?` types from the start, and practise the narrowing patterns in this section until handling null feels automatic.

## 4.5 Operators, equality and truthiness

An **operator** is a symbol that combines values: `+`, `>`, `&&`. Most are the same in all three languages, but a few differ in ways that cause bugs.

### Arithmetic

| Operation | TypeScript | Dart | Python | Result for 7 and 2 |
|---|---|---|---|---|
| Add, subtract, multiply | `+ - *` | `+ - *` | `+ - *` | 9, 5, 14 |
| Divide | `/` | `/` (always `double`) | `/` (always `float`) | 3.5 |
| Integer division | `Math.trunc(7 / 2)` | `7 ~/ 2` | `7 // 2` | 3 |
| Remainder | `%` | `%` | `%` | 1 |
| Power | `**` | `pow(7, 2)` from `dart:math` | `**` | 49 |
| Increment | `x++`, `x += 1` | `x++`, `x += 1` | `x += 1` only | |

> **Common mistake:** Assuming integer division and remainder agree for negative numbers. For −7 and 2: Python's `//` rounds **down** (`-7 // 2` is `-4`), while Dart's `~/` and `Math.trunc` round **towards zero** (`-3`). Python's `%` and Dart's `%` give `1`; JavaScript's `%` gives `-1`. If you ever compute "which page" or "which time slot" with negative values, test it in the language you are using.

### Comparison and equality

| Meaning | TypeScript | Dart | Python |
|---|---|---|---|
| Equal value | `===` | `==` | `==` |
| Not equal | `!==` | `!=` | `!=` |
| Same object in memory | `===` for objects | `identical(a, b)` | `a is b` |
| Loose equality with coercion | `==` (avoid) | none | none |

```typescript
console.log(0 == "0");          // true  (coercion: avoid ==)
console.log(0 === "0");         // false (no coercion)
console.log({ a: 1 } === { a: 1 }); // false: two different objects
console.log(NaN === NaN);       // false: use Number.isNaN(x)
```

```python
print([1, 2] == [1, 2])   # True: same contents
print([1, 2] is [1, 2])   # False: two different list objects
```

> **Difference:** **`==` vs `===` in TypeScript.** `==` converts both sides to a common type before comparing, so `0 == ""` and `null == undefined` are both `true`. `===` compares without conversion, so different types are never equal. Always use `===`. The one accepted exception is `x == null`, which checks for both `null` and `undefined` at once.

> **Difference:** **`==` vs `is` in Python.** `==` asks "do these have the same value?" and can be customised by a class. `is` asks "are these the very same object?". Use `is` only for `None`, `True` and `False` (`if x is None`). Using `is` to compare strings or numbers sometimes works by accident, because Python reuses small objects, and then fails with larger ones.

### Logical operators

| Meaning | TypeScript | Dart | Python |
|---|---|---|---|
| And | `&&` | `&&` | `and` |
| Or | `\|\|` | `\|\|` | `or` |
| Not | `!` | `!` | `not` |
| Ternary | `c ? a : b` | `c ? a : b` | `a if c else b` |

All three use **short-circuit evaluation**: in `a && b`, if `a` is false, `b` is never evaluated. This is often used as a guard: `user && user.isAdmin`.

### Truthiness

**Truthiness** is the rule for what counts as true or false when a non-boolean value is used in a condition.

| Value | TypeScript / JS | Python | Dart |
|---|---|---|---|
| `0` | falsy | falsy | ❌ compile error: condition must be `bool` |
| `""` (empty string) | falsy | falsy | ❌ |
| `null` / `undefined` / `None` | falsy | falsy | ❌ |
| `NaN` | falsy | not applicable | ❌ |
| `[]` (empty list) | **truthy** | **falsy** | ❌ |
| `{}` (empty object/dict) | **truthy** | **falsy** | ❌ |
| `"0"`, `"false"` | truthy | truthy | ❌ |

JavaScript's complete falsy list is: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN`. Everything else is truthy, including empty arrays and objects. Python treats empty collections as falsy. Dart has no truthiness at all: `if (list)` does not compile; you must write `if (list.isNotEmpty)`.

```typescript
const donors: string[] = [];
if (donors) console.log("runs!");            // runs: [] is truthy in JS
if (donors.length > 0) console.log("ok");    // correct check
```

```python
donors = []
if donors:                 # False: empty list is falsy in Python
    print("has donors")
```

> **Difference:** **`||` vs `??`.** `a || b` returns `b` when `a` is **any falsy value**, including `0` and `""`. `a ?? b` returns `b` only when `a` is `null` or `undefined`. If a donor's `unitsDonated` is `0`, `unitsDonated || "unknown"` wrongly prints `"unknown"`, while `unitsDonated ?? "unknown"` correctly prints `0`. Python's `or` behaves like `||`, so `count or 10` replaces a real `0` with `10`.

> **Common mistake:** In React, `{items.length && <List items={items} />}` renders the number `0` on the screen when the list is empty, because `0` is falsy but still a renderable value. Write `{items.length > 0 && <List items={items} />}`.

> **In one line:** Use strict equality, prefer `??` over `||` for defaults, and remember that Python treats empty collections as false while JavaScript does not.

> **From the past:** On 31 December 2008, Microsoft **Zune** 30 GB music players around the world froze during start-up at the same moment. The clock code turned a count of days into a year with a loop: while more than 365 days remained, subtract one year's worth of days. In a leap year it only subtracted when more than 366 days were left. On 31 December 2008, the 366th day of a leap year, the count was exactly 366, so neither branch changed anything and the loop ran forever. The players worked again once the date moved on to 1 January 2009. The lesson for you: `>` and `>=` differ in exactly one value, so test the boundary cases (zero, the limit and the limit plus one) of every comparison you write.

## 4.6 Strings and interpolation

A **string** is a sequence of characters. Chapter 1 explained how characters are stored as Unicode code points and encoded as UTF-8. In all three languages, strings are **immutable**: methods such as `toUpperCase()` return a **new** string and never change the original.

**Interpolation** means inserting values into a string.

```typescript
const name = "Ayesha";
const units = 3;
console.log(`${name} has donated ${units} units`);       // backticks only
console.log(`Next: ${units >= 3 ? "thank-you badge" : "keep going"}`);
const multi = `Line one
Line two`;                                                 // multi-line string
```

```dart
void main() {
  const name = 'Ayesha';
  const units = 3;
  print('$name has donated $units units');                 // $name for a simple name
  print('Next: ${units >= 3 ? 'thank-you badge' : 'keep going'}'); // ${} for expressions
  const multi = '''Line one
Line two''';                                               // triple quotes
  const raw = r'C:\new\folder';                            // raw string: \n is not a newline
  print('$multi $raw');
}
```

```python
name = "Ayesha"
units = 3
print(f"{name} has donated {units} units")             # f-string
print(f"Next: {'thank-you badge' if units >= 3 else 'keep going'}")
print(f"{3.14159:.2f}")                               # format spec: 3.14
print(f"{units=}")                                    # debug form: units=3
multi = """Line one
Line two"""
raw = r"C:\new\folder"
```

### Common string operations

| Task | TypeScript | Dart | Python |
|---|---|---|---|
| Length | `s.length` | `s.length` | `len(s)` |
| Upper / lower | `s.toUpperCase()` | `s.toUpperCase()` | `s.upper()` |
| Trim spaces | `s.trim()` | `s.trim()` | `s.strip()` |
| Contains | `s.includes("x")` | `s.contains('x')` | `"x" in s` |
| Starts with | `s.startsWith("x")` | `s.startsWith('x')` | `s.startswith("x")` |
| Split | `s.split(",")` | `s.split(',')` | `s.split(",")` |
| Join a list | `arr.join(", ")` | `list.join(', ')` | `", ".join(lst)` |
| Replace all | `s.replaceAll("a", "b")` | `s.replaceAll('a', 'b')` | `s.replace("a", "b")` |
| Substring | `s.slice(0, 3)` | `s.substring(0, 3)` | `s[0:3]` |
| To number | `Number(s)` | `int.parse(s)` / `int.tryParse(s)` | `int(s)` |
| Number to string | `String(n)` | `n.toString()` | `str(n)` |

> **Common mistake:** Building a string in a loop with `+` thousands of times. Because strings are immutable, each `+` creates a new string and copies the old content. For many pieces, collect them in a list and `join` once, or use Dart's `StringBuffer`.

> **Warning:** Never build SQL, shell commands or HTML by interpolating user input: `` `SELECT * FROM users WHERE email = '${email}'` `` is an **SQL injection** hole. Use parameterised queries (Chapter 28) or an ORM such as Prisma (Chapter 31), and let React or Flutter escape text for you.

> **In one line:** Strings are immutable sequences of characters; build them with interpolation, not with `+`, and never interpolate untrusted input into code.

> **From the past:** In December 2008 the Python team released **Python 3.0**, which was deliberately not backwards compatible with Python 2. The biggest change was about strings. In Python 2 the `str` type held raw bytes, and mixing it with Unicode text caused errors that often appeared only when a user typed a non-English character. Python 3 made `str` always mean Unicode text and moved raw bytes into a separate `bytes` type. Many companies took years to migrate, and the core team kept Python 2 supported until 1 January 2020. The lesson for you: text and bytes are different things, and a language that keeps them apart catches encoding bugs early. It also shows how costly a breaking change to a basic type can be.

## 4.7 Conditionals, switch and pattern matching

A **conditional** runs code only when something is true. In the recipe: "if the dough is sticky, add flour".

```typescript
function bloodBank(units: number): string {
  if (units === 0) {
    return "empty";
  } else if (units < 5) {
    return "low";
  } else {
    return "ok";
  }
}
```

```dart
String bloodBank(int units) {
  if (units == 0) {
    return 'empty';
  } else if (units < 5) {
    return 'low';
  } else {
    return 'ok';
  }
}
```

```python
def blood_bank(units: int) -> str:
    if units == 0:          # a colon starts the block; indentation defines it
        return "empty"
    elif units < 5:
        return "low"
    else:
        return "ok"
```

> **Tip:** Prefer **early returns** (also called guard clauses) to deep nesting. Check the error cases first and `return` or `throw`, so the main logic sits at the left margin. Code shaped like an arrow `>>>>` with five levels of `if` is hard to read and easy to break.

### switch

A `switch` compares one value against many cases.

```typescript
function urgencyLabel(level: "low" | "high" | "critical"): string {
  switch (level) {
    case "low":
      return "Within a week";
    case "high":
      return "Within 24 hours";
    case "critical":
      return "Immediately";
  }
}
```

> **Common mistake:** In TypeScript and JavaScript, forgetting `break` (or `return`) at the end of a `case`. Execution **falls through** into the next case and runs its code too. Dart and Python do not fall through, so developers moving between languages are caught by this. Enable the ESLint rule `no-fallthrough` and TypeScript's `noFallthroughCasesInSwitch` option.

### Pattern matching

**Pattern matching** checks the **shape** of a value and pulls out the parts you need in one step. It is a `switch` that understands types, objects, lists and conditions.

> **The problem it solved:** Pattern matching came from functional languages such as ML (1970s) and Haskell. Programmers in mainstream languages wrote long chains of `if (x is A) { ... cast ... } else if (x is B) ...`, which were verbose and easy to get wrong when a new case was added. Modern languages adopted patterns: Python 3.10 (2021) added `match`, Dart 3 (2023) added patterns, records and sealed classes, and TypeScript achieves the same effect with **discriminated unions** and narrowing.

```dart
// Dart 3: switch expression with patterns, sealed classes and exhaustiveness
sealed class SocketEvent {}

class LocationUpdate extends SocketEvent {
  LocationUpdate(this.lat, this.lng);
  final double lat;
  final double lng;
}

class Alert extends SocketEvent {
  Alert(this.level);
  final String level;
}

String describe(SocketEvent e) => switch (e) {
      LocationUpdate(:final lat, :final lng) => 'Device at $lat, $lng',
      Alert(level: 'critical') => 'CRITICAL alert!',
      Alert(:final level) => 'Alert: $level',
      // no default needed: the compiler knows these are ALL the subclasses
    };

void main() {
  print(describe(LocationUpdate(31.52, 74.35)));
  print(describe(Alert('critical')));

  final json = {'name': 'Ayesha', 'age': 24};
  if (json case {'name': String name, 'age': int age} when age >= 18) {
    print('$name can donate'); // destructures a map and checks a condition
  }
}
```

```typescript
// TypeScript: a discriminated union. The 'type' field tells the cases apart
type SocketEvent =
  | { type: "location"; lat: number; lng: number }
  | { type: "alert"; level: "low" | "critical" };

function describe(e: SocketEvent): string {
  switch (e.type) {
    case "location":
      return `Device at ${e.lat}, ${e.lng}`; // e is narrowed: lat and lng exist here
    case "alert":
      return e.level === "critical" ? "CRITICAL alert!" : `Alert: ${e.level}`;
    default: {
      const unreachable: never = e; // compile error if a new event type is not handled
      return unreachable;
    }
  }
}
```

```python
# Python 3.10+: structural pattern matching
def describe(event: dict) -> str:
    match event:
        case {"type": "location", "lat": lat, "lng": lng}:
            return f"Device at {lat}, {lng}"
        case {"type": "alert", "level": "critical"}:
            return "CRITICAL alert!"
        case {"type": "alert", "level": level}:
            return f"Alert: {level}"
        case _:                       # the wildcard: matches anything else
            return "Unknown event"

print(describe({"type": "location", "lat": 31.52, "lng": 74.35}))
```

> **Key idea:** **Exhaustiveness checking** is the real benefit. When every possible case must be handled, adding a new event type to NOX makes the compiler point to every `switch` that forgot it. Dart does this with `sealed` classes, TypeScript with the `never` trick shown above. Python's `match` has no compile-time check, but mypy and Pyright can check exhaustiveness for enums and unions.

> **Real-world example:** NOX receives many Socket.IO event kinds: location updates, battery warnings, geofence alerts, lock and unlock confirmations. Modelling them as a sealed class in the Flutter app and a discriminated union in NestJS means a new event kind cannot be silently ignored on either side.

> **In one line:** Pattern matching tests the shape of a value and extracts its parts at once, and exhaustiveness makes the compiler find unhandled cases.

> **From the past:** On 15 January 1990 the long-distance telephone network of **AT&T** in the United States failed for about nine hours, and millions of calls could not be connected. A recent software update to its switching computers contained a C `break` statement inside an `if` that sat within a `switch`. The programmer expected `break` to leave only the `if`, but in C it leaves the whole `switch`, so the code skipped work it should have done. When one switch restarted and announced that it was back, its messages made neighbouring switches fail and restart too, and the fault spread across the country. The network recovered after engineers went back to the previous version of the software. The lesson for you: know exactly where `break`, `continue` and `return` send control in every language you use, and test the rare paths as well as the normal one.

## 4.8 Loops

A **loop** repeats code. "Stir twenty times" is a counted loop; "stir until smooth" is a conditional loop.

```typescript
const donors = ["Ayesha", "Bilal", "Sana"];

for (let i = 0; i < donors.length; i++) console.log(i, donors[i]); // classic counter
for (const name of donors) console.log(name);                     // for...of: VALUES
for (const [i, name] of donors.entries()) console.log(i, name);   // index and value
for (const key in { a: 1, b: 2 }) console.log(key);               // for...in: KEYS

let attempts = 0;
while (attempts < 3) attempts++;                // check first, then run
do {
  attempts--;
} while (attempts > 0);                         // run first, then check
```

```dart
void main() {
  final donors = ['Ayesha', 'Bilal', 'Sana'];
  for (var i = 0; i < donors.length; i++) print('$i ${donors[i]}');
  for (final name in donors) print(name);
  donors.asMap().forEach((i, name) => print('$i $name'));
  var attempts = 0;
  while (attempts < 3) attempts++;
}
```

```python
donors = ["Ayesha", "Bilal", "Sana"]
for name in donors:
    print(name)
for i, name in enumerate(donors):          # index and value
    print(i, name)
for i in range(0, 10, 2):                  # 0, 2, 4, 6, 8 (start, stop, step)
    print(i)
for name, group in zip(donors, ["O+", "A-", "B+"]):   # two lists side by side
    print(name, group)

attempts = 0
while attempts < 3:
    attempts += 1
```

`break` leaves a loop immediately, and `continue` skips to the next round. Both work the same way in all three languages.

> **Difference:** **`for...of` vs `for...in` in TypeScript.** `for...of` loops over the **values** of an iterable (arrays, strings, Maps, Sets). `for...in` loops over the **keys** of an object, as strings, including inherited ones. Using `for...in` on an array gives `"0"`, `"1"`, `"2"` as strings, not the items. Use `for...of` for arrays and `Object.entries(obj)` for objects.

> **Common mistake:** Changing a list while looping over it, for example removing items inside `for (const d of donors)`. Items get skipped, and Dart throws `Concurrent modification during iteration`. Build a new list with `filter` (TypeScript), `where` (Dart) or a comprehension (Python) instead.

> **In one line:** Use `for...of` / `for...in` (Dart) / `for x in` (Python) to visit items, `while` when you do not know the count, and never modify a list you are looping over.

## 4.9 Collections

A **collection** holds many values in one variable. Every language has the same four basic kinds. Chapter 6 (Data Structures) explains how each one works inside memory and how fast its operations are.

| Kind | Use it for | TypeScript | Dart | Python |
|---|---|---|---|---|
| **List / array** | Ordered items, duplicates allowed | `string[]` | `List<String>` | `list[str]` |
| **Map / dictionary** | Look up a value by a key | `Map<K, V>` or object | `Map<K, V>` | `dict[K, V]` |
| **Set** | Unique items, fast "does it contain?" | `Set<T>` | `Set<T>` | `set[T]` |
| **Tuple / record** | A fixed group of values of known types | `[string, number]` | `(String, int)` | `tuple[str, int]` |

```typescript
const groups: string[] = ["O+", "A-"];
groups.push("B+");                                   // add to the end
const stock = new Map<string, number>([["O+", 12]]); // a real Map: any key type
stock.set("A-", 3);
console.log(stock.get("O+"), stock.has("AB+"));      // 12 false
const user = { name: "Sana", city: "Karachi" };       // a plain object: string keys
const seen = new Set<number>([1, 2, 2, 3]);          // {1, 2, 3}
const point: [number, number] = [31.52, 74.35];      // a tuple: fixed length and types
const [lat, lng] = point;                            // destructuring
const { name, ...rest } = user;                      // object destructuring and rest
const merged = { ...user, phone: "0300" };           // spread: copy and add
```

```dart
void main() {
  final groups = <String>['O+', 'A-'];
  groups.add('B+');
  final stock = <String, int>{'O+': 12};
  stock['A-'] = 3;
  print('${stock['O+']} ${stock.containsKey('AB+')}');
  final seen = <int>{1, 2, 2, 3};                    // a Set literal: {1, 2, 3}
  final point = (31.52, 74.35);                       // a record (Dart 3)
  final (lat, lng) = point;                          // destructuring
  final donor = (name: 'Sana', units: 3);            // a record with named fields
  final isAdmin = true;
  final menu = [
    'Home',
    if (isAdmin) 'Admin',                            // collection if
    for (final g in groups) 'Group $g',              // collection for
    ...['Help'],                                     // spread
  ];
  print('$seen $lat $lng ${donor.name} $menu');
}
```

```python
groups = ["O+", "A-"]
groups.append("B+")
stock = {"O+": 12}
stock["A-"] = 3
print(stock.get("O+"), "AB+" in stock)        # 12 False
seen = {1, 2, 2, 3}                           # {1, 2, 3}
point = (31.52, 74.35)                        # a tuple: immutable
lat, lng = point                              # unpacking
squares = [n * n for n in range(5)]           # list comprehension: [0, 1, 4, 9, 16]
adults = {name: age for name, age in [("A", 20), ("B", 16)] if age >= 18}  # dict comp
```

> **Difference:** **object vs `Map` in TypeScript.** A plain object `{}` is for a fixed, known shape such as a `User` with `name` and `email`. A `Map` is for a dynamic collection of key-value pairs: any key type (numbers, objects), a reliable `.size`, insertion order guaranteed and no accidental keys inherited from the prototype. Use objects for records and DTOs; use `Map` for caches and lookups, such as "socket ID → device ID" in NOX.

> **Difference:** **list vs tuple (or record).** A list is a variable-length sequence of items of the **same kind**, such as all donor names. A tuple or record is a fixed-size group of values that may have **different kinds** and fixed meanings, such as `(latitude, longitude)` or `(name, age)`. Python tuples and Dart records are immutable; TypeScript tuples are ordinary arrays with a fixed type.

> **Tip:** When you need to check "is X in this collection?" many times, convert the list to a `Set` first. Checking a list looks at every item; checking a set is close to instant, no matter its size. Chapter 7 (Algorithms and Complexity) shows the numbers.

> **In one line:** Lists are ordered sequences, maps look up by key, sets hold unique items, and tuples or records group a fixed number of values.

## 4.10 Functions

A **function** is a named, reusable block of code that takes inputs (**parameters**), does work and gives back an output (the **return value**). In the recipe analogy, it is a sub-recipe such as "make the sauce", written once and used in many dishes.

> **The problem it solved:** Early programs were long lists of instructions that jumped around with `GOTO`. The same calculation was copied in many places, and a fix in one copy was missed in the others. **Subroutines** appeared in the late 1940s and early 1950s (Maurice Wilkes' team at Cambridge, with David Wheeler's "Wheeler jump" on the EDSAC). In 1968 **Edsger Dijkstra** published the letter "Go To Statement Considered Harmful", and **structured programming**, built on functions, loops and conditionals, became the standard way to write code.

### Parameter and argument

> **Difference:** **parameter vs argument.** A **parameter** is the name in the function definition (`function add(a, b)`: `a` and `b`). An **argument** is the actual value passed when calling it (`add(2, 3)`: `2` and `3`). Parameters are the empty jars on the recipe card; arguments are what you pour in.

### Defining functions in each language

```typescript
// Declaration with typed parameters and a return type
function fullName(first: string, last: string): string {
  return `${first} ${last}`;
}

// Optional (?) and default parameters
function greet(name: string, title?: string, punctuation = "!"): string {
  return `Hello ${title ? title + " " : ""}${name}${punctuation}`;
}

// "Named" parameters in TypeScript are an object you destructure
function searchDonors({ group, radiusKm = 10 }: { group: string; radiusKm?: number }) {
  return `Searching ${group} within ${radiusKm} km`;
}

// Rest parameters: any number of arguments, collected into an array
function sum(...nums: number[]): number {
  return nums.reduce((total, n) => total + n, 0);
}

// Arrow function: shorter, and it does not have its own 'this'
const double = (n: number): number => n * 2;

// A function that returns nothing
function log(message: string): void {
  console.log(message);
}

console.log(greet("Sana"), searchDonors({ group: "O+" }), sum(1, 2, 3), double(4));
```

```dart
String fullName(String first, String last) {
  return '$first $last';
}

// Optional positional parameters go in [ ], with defaults
String greet(String name, [String? title, String punctuation = '!']) =>
    'Hello ${title != null ? '$title ' : ''}$name$punctuation';

// Named parameters go in { }. 'required' makes one mandatory
String searchDonors({required String group, int radiusKm = 10}) =>
    'Searching $group within $radiusKm km';

// Arrow syntax: => for a function whose body is ONE expression
int doubleIt(int n) => n * 2;

void main() {
  print(greet('Sana'));
  print(searchDonors(group: 'O+'));     // named arguments at the call site
  print(doubleIt(4));
  final triple = (int n) => n * 3;     // an anonymous function stored in a variable
  print(triple(4));
}
```

Flutter widgets use named parameters everywhere: `Text('Hi', style: ..., maxLines: 2)`. That is why Flutter code reads so clearly.

```python
def full_name(first: str, last: str) -> str:
    return f"{first} {last}"

def greet(name: str, title: str | None = None, punctuation: str = "!") -> str:
    prefix = f"{title} " if title else ""
    return f"Hello {prefix}{name}{punctuation}"

# Everything after * must be passed by name (keyword-only)
def search_donors(*, group: str, radius_km: int = 10) -> str:
    return f"Searching {group} within {radius_km} km"

def total(*nums: int, **options: str) -> int:   # *args → tuple, **kwargs → dict
    print(options)
    return sum(nums)

double = lambda n: n * 2         # lambda: a one-expression anonymous function

print(greet("Sana", punctuation="."))       # any parameter can be passed by name
print(search_donors(group="O+"))
print(total(1, 2, 3, unit="bags"), double(4))
```

| Feature | TypeScript | Dart | Python |
|---|---|---|---|
| Return type | `(): string` | `String f()` | `-> str` |
| Optional | `x?: T` | `[T? x]` or `{T? x}` | `x: T \| None = None` |
| Default | `x = 10` | `[int x = 10]` or `{int x = 10}` | `x: int = 10` |
| Named arguments | destructured object | `{ }` + `required` | any parameter, `*` forces it |
| Variable count | `...rest` | not supported (pass a `List`) | `*args`, `**kwargs` |
| Short form | `(x) => x * 2` | `(x) => x * 2` | `lambda x: x * 2` |
| No return value | `void` | `void` | `-> None` |

> **Common mistake:** In Python, using a mutable default value: `def add(item, items=[])`. The default list is created **once**, when the function is defined, and shared by every call, so items from earlier calls leak into later ones. Use `items: list | None = None` and create the list inside: `if items is None: items = []`.

> **Difference:** **arrow function vs regular function in TypeScript.** A regular `function` gets its own `this`, decided by how it is called. An arrow function has no `this` of its own; it uses the `this` of the surrounding code. Arrow functions are ideal for callbacks (`.map(x => ...)`, event handlers). Use regular functions or class methods when you need your own `this`. Chapter 14 (JavaScript in Depth) explains the `this` rules fully.

> **Tip:** A good function does **one thing**, has a name that says what it does (`isEligibleToDonate`, not `check`), takes few parameters (switch to a named-parameter object after about three), and either returns a value or causes an effect, rarely both. Functions like this are easy to test, which Chapter 10 builds on.

> **In one line:** A function turns parameters into a return value; give it clear types, a clear name and one job.

## 4.11 Closures and higher-order functions

### Functions are values

In all three languages, functions are **first-class**: you can store them in variables, pass them as arguments and return them from other functions. A **higher-order function** is a function that takes a function as an argument or returns one.

### Closures

A **closure** is a function that remembers the variables from the place where it was created, even after that place has finished running.

```typescript
function makeCounter() {
  let count = 0;                 // lives on after makeCounter returns
  return () => {
    count++;                     // the inner function "closes over" count
    return count;
  };
}
const next = makeCounter();
console.log(next(), next(), next()); // 1 2 3
const other = makeCounter();         // a separate count
console.log(other());                // 1
```

```dart
int Function() makeCounter() {
  var count = 0;
  return () => ++count;
}

void main() {
  final next = makeCounter();
  print('${next()} ${next()} ${next()}'); // 1 2 3
}
```

```python
def make_counter():
    count = 0
    def next_value():
        nonlocal count        # required to REASSIGN a variable from the outer function
        count += 1
        return count
    return next_value

next_value = make_counter()
print(next_value(), next_value(), next_value())  # 1 2 3
```

> **Analogy:** A closure is a cook who leaves the kitchen carrying a small backpack. In the backpack are the jars that were on the counter when she was hired. Wherever she goes, she can still open those jars, and nobody else can.

Closures are everywhere in real code. A React event handler remembers the props of the render that created it. A Flutter `onPressed: () => ref.read(...)` remembers `ref`. Middleware factories in NestJS and Express return closures that remember their configuration.

> **Common mistake:** The classic loop-closure bug. With `var`, every closure shares **one** variable, so `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` prints `3 3 3`. With `let`, each round gets its own `i`, so it prints `0 1 2`. Python has the same problem with `lambda` in a loop: `[lambda: i for i in range(3)]` all return `2`. Fix it with a default argument: `lambda i=i: i`.

> **Common mistake:** In React, a `useEffect` or `setInterval` callback that reads state sees the value from the render where it was created, a **stale closure**. The counter in the interval stays at `0` forever. Use the functional update `setCount(c => c + 1)` or include the value in the dependency list (Chapter 16).

### map, filter and reduce

These three higher-order functions replace most hand-written loops over collections.

```text
           [ 3,   8,   1,   6 ]
map(x*2)   [ 6,  16,   2,  12 ]   transform every item → same length
filter(>4) [      8,        6 ]   keep items that pass  → same or shorter
reduce(+)              18         combine all into one value
```

```typescript
type Donor = { name: string; group: string; units: number };
const donors: Donor[] = [
  { name: "Ayesha", group: "O+", units: 3 },
  { name: "Bilal", group: "A-", units: 1 },
  { name: "Sana", group: "O+", units: 5 },
];

const oPositive = donors.filter((d) => d.group === "O+");             // keep some
const names = oPositive.map((d) => d.name);                           // transform each
const totalUnits = donors.reduce((sum, d) => sum + d.units, 0);       // combine
const firstBig = donors.find((d) => d.units >= 5);                    // first match
const anyNegative = donors.some((d) => d.group.endsWith("-"));        // at least one?
const sorted = [...donors].sort((a, b) => b.units - a.units);         // copy, then sort
console.log(names, totalUnits, firstBig?.name, anyNegative, sorted[0].name);
```

```dart
class Donor {
  const Donor(this.name, this.group, this.units);
  final String name;
  final String group;
  final int units;
}

void main() {
  const donors = [Donor('Ayesha', 'O+', 3), Donor('Bilal', 'A-', 1), Donor('Sana', 'O+', 5)];
  final names = donors.where((d) => d.group == 'O+').map((d) => d.name).toList();
  final total = donors.fold<int>(0, (sum, d) => sum + d.units);   // reduce with a start
  final anyNegative = donors.any((d) => d.group.endsWith('-'));
  print('$names $total $anyNegative');
}
```

```python
from functools import reduce

donors = [
    {"name": "Ayesha", "group": "O+", "units": 3},
    {"name": "Bilal", "group": "A-", "units": 1},
    {"name": "Sana", "group": "O+", "units": 5},
]
names = [d["name"] for d in donors if d["group"] == "O+"]   # filter + map in one
total = sum(d["units"] for d in donors)                     # usually clearer than reduce
total_r = reduce(lambda acc, d: acc + d["units"], donors, 0)
any_negative = any(d["group"].endswith("-") for d in donors)
by_units = sorted(donors, key=lambda d: d["units"], reverse=True)
print(names, total, total_r, any_negative, by_units[0]["name"])
```

> **Note:** Dart's `map` and `where` are **lazy**: they return an `Iterable` that does no work until you loop over it or call `.toList()`. Forgetting `.toList()` is harmless for printing but surprising when a widget expects a `List`. JavaScript's array methods are **eager**: each one builds a new array immediately.

> **Common mistake:** In TypeScript, `array.sort()` sorts **in place** (it changes the original) and, without a compare function, sorts numbers as **text**: `[10, 9, 1].sort()` gives `[1, 10, 9]`. Always pass a compare function, and copy first (`[...a].sort(...)`) or use `toSorted()`, which returns a new array.

> **In one line:** A closure is a function plus the variables it remembers, and higher-order functions such as `map`, `filter` and `reduce` take functions as arguments to process collections.

## 4.12 Scope and hoisting

**Scope** is the region of code where a name is visible. Recall from Chapter 1 that each function call gets its own **stack frame** for its local variables.

| Scope | TypeScript | Dart | Python |
|---|---|---|---|
| Block `{ }` | `let`, `const` | every variable | **no** block scope |
| Function | `var`, parameters, `let`/`const` at top | parameters and locals | locals |
| Module / file | top-level declarations | top-level declarations | module globals |
| Global | `globalThis` | none | `builtins` |

```python
# Python has no block scope: a variable created inside if/for is visible after it
for i in range(3):
    last = i
print(i, last)   # 2 2 — both still exist after the loop
```

Python looks names up in the **LEGB** order: **L**ocal, **E**nclosing function, **G**lobal (module), **B**uilt-in. Assigning to a name anywhere in a function makes it local to that whole function:

```python
count = 0
def increment():
    count += 1      # UnboundLocalError: count is local here, but has no value yet
```

The fix is `global count` (rarely a good design) or, much better, passing the value in and returning the result.

### Hoisting

**Hoisting** is JavaScript's behaviour of registering declarations at the start of their scope, before the code runs line by line.

```typescript
console.log(sayHi());     // ✅ "hi": function declarations are fully hoisted
function sayHi() {
  return "hi";
}

console.log(a);           // undefined: 'var' is hoisted, but its value is not
var a = 1;

// console.log(b);        // ❌ ReferenceError: Cannot access 'b' before initialization
let b = 2;                // let/const are hoisted into the "temporal dead zone" (TDZ)
```

The **temporal dead zone** is the time between the start of a block and the line where a `let` or `const` is declared. Touching the variable in that zone is an error. This is good: it turns a silent `undefined` into a clear error.

Dart and Python do not hoist local variables. Using a local variable before its declaration is a compile error in Dart and a `NameError` or `UnboundLocalError` in Python. Top-level functions and classes in Dart can be used anywhere in the file, because the compiler sees the whole file first.

> **Difference:** **`var` vs `let` vs `const` in TypeScript.** `var` is function-scoped, hoisted with the value `undefined`, and can be declared twice. `let` is block-scoped, in the TDZ until declared, and reassignable. `const` is like `let` but cannot be reassigned. Modern code uses `const` by default, `let` when the value changes, and never `var`.

> **Key idea:** Keep scopes small. Declare a variable in the smallest block that needs it, as close as possible to where it is used. Global mutable variables make every function depend on hidden state that any other code may change.

> **In one line:** Scope decides where a name is visible; JavaScript hoists declarations, and `let`/`const` protect you with the temporal dead zone.

## 4.13 Immutability

An **immutable** value can never change after it is created. To "change" it, you create a new value with the difference. A **mutable** value can be changed in place.

Immutable data makes programs easier to reason about: if nothing can change a value behind your back, a bug cannot come from "some other code modified my object". React and Flutter both depend on this. React decides whether to re-render by comparing references, so you must create a **new** object for a change to be noticed. Riverpod and Bloc work the same way.

```typescript
type Donor = { readonly name: string; units: number };
const d: Donor = { name: "Sana", units: 3 };
// d.name = "X";                           // ❌ readonly: compile-time only
const updated = { ...d, units: d.units + 1 };  // new object, original untouched

const frozen = Object.freeze({ city: "Lahore", tags: ["a"] });
// frozen.city = "Karachi";                // fails (throws in strict mode)
frozen.tags.push("b");                     // ✅ works! freeze is SHALLOW
const GROUPS = ["O+", "A-"] as const;      // readonly tuple of literal types
```

```dart
class Donor {
  const Donor({required this.name, required this.units});
  final String name;      // final fields: the object is immutable
  final int units;

  // copyWith: the standard Dart pattern for "change one field"
  Donor copyWith({String? name, int? units}) =>
      Donor(name: name ?? this.name, units: units ?? this.units);
}

void main() {
  const d = Donor(name: 'Sana', units: 3);
  final updated = d.copyWith(units: 4);
  final fixed = List<String>.unmodifiable(['O+', 'A-']);
  // fixed.add('B+');     // throws UnsupportedError at runtime
  print('${d.units} ${updated.units} $fixed');
}
```

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)          # frozen: assigning a field raises an error
class Donor:
    name: str
    units: int

d = Donor("Sana", 3)
updated = replace(d, units=4)    # a new object with one field changed
groups = ("O+", "A-")            # tuple: immutable sequence
print(d, updated, groups)
```

> **Difference:** **reassignment vs mutation.** **Reassignment** points a name at a different value (`x = 5` then `x = 6`); `const`/`final` forbid it. **Mutation** changes the inside of an existing object (`list.push(4)`, `user.name = "B"`); `const`/`final` do **not** forbid it. Only immutable types (`readonly`, `Object.freeze`, Dart `const` and `final` fields, Python tuples and frozen dataclasses) stop mutation.

> **Real-world example:** In your portfolio's React code, `setProjects(projects)` after `projects.push(newProject)` does nothing visible, because the array reference did not change, so React thinks nothing happened. `setProjects([...projects, newProject])` creates a new array and React re-renders.

> **In one line:** Immutable values never change; you make new values with the difference, which is what React, Flutter and Riverpod rely on.

## 4.14 Error handling

An **error** (or **exception**) is a signal that something went wrong and normal execution cannot continue: a file is missing, JSON is invalid, the database is down. **Throwing** an error stops the current function and jumps up the call stack until some code **catches** it. If nobody catches it, the program (or the request) crashes.

> **The problem it solved:** Before exceptions, functions reported failure with special return values such as `-1` or `NULL`, and every caller had to check them. Callers forgot, and errors were silently ignored. Exception handling appeared in languages such as PL/I and Lisp, was refined in CLU in the 1970s and became mainstream with C++ and Java. It separates the normal path from the error path and makes ignored errors loud instead of silent.

```typescript
class NotEligibleError extends Error {
  constructor(public readonly daysLeft: number) {
    super(`Donor must wait ${daysLeft} more days`);
    this.name = "NotEligibleError";      // shows in logs and stack traces
  }
}

function checkCooldown(daysSinceLast: number): void {
  if (daysSinceLast < 90) throw new NotEligibleError(90 - daysSinceLast);
}

try {
  checkCooldown(60);
  const data = JSON.parse("{bad json");
  console.log(data);
} catch (err: unknown) {                  // under "strict", caught values are 'unknown'
  if (err instanceof NotEligibleError) {
    console.log(err.message, err.daysLeft);
  } else if (err instanceof SyntaxError) {
    console.log("Invalid JSON");
  } else {
    throw err;                            // not ours: let it go up
  }
} finally {
  console.log("always runs: close files, stop spinners");
}
```

```dart
class NotEligibleException implements Exception {
  NotEligibleException(this.daysLeft);
  final int daysLeft;
  @override
  String toString() => 'NotEligibleException: wait $daysLeft more days';
}

void checkCooldown(int daysSinceLast) {
  if (daysSinceLast < 90) throw NotEligibleException(90 - daysSinceLast);
}

void main() {
  try {
    checkCooldown(60);
  } on NotEligibleException catch (e) {      // catch one specific type
    print('Wait ${e.daysLeft} days');
  } on FormatException catch (e, stackTrace) { // the second variable is the stack trace
    print('Bad format: $e\n$stackTrace');
  } catch (e) {
    rethrow;                                 // pass anything else up unchanged
  } finally {
    print('always runs');
  }
}
```

```python
class NotEligibleError(Exception):
    def __init__(self, days_left: int):
        super().__init__(f"Donor must wait {days_left} more days")
        self.days_left = days_left

def check_cooldown(days_since_last: int) -> None:
    if days_since_last < 90:
        raise NotEligibleError(90 - days_since_last)

try:
    check_cooldown(60)
except NotEligibleError as e:
    print(e, e.days_left)
except (ValueError, KeyError) as e:      # several types in one clause
    raise RuntimeError("Could not read donor") from e   # chain: keeps the original cause
else:
    print("runs only if NO exception happened")
finally:
    print("always runs")
```

> **Difference:** **`Exception` vs `Error` in Dart.** An `Exception` is an expected failure that callers should handle: bad user input, a network timeout, a `FormatException`. An `Error` is a **bug** in the program: `RangeError` for a bad index, `StateError`, `TypeError`. You catch exceptions; you fix errors. In TypeScript and Python, everything extends `Error` or `Exception`, and the same idea is expressed by which errors you choose to catch.

> **Common mistake:** An empty catch block: `catch (e) {}` or `except: pass`. The error disappears, the program continues with bad data, and hours later something unrelated breaks. If you catch an error, either **handle** it (show a message, retry, use a fallback) or **log and re-throw** it. In Python, never write a bare `except:`; it even catches Ctrl+C.

> **Tip:** Throw errors close to where the problem is detected, catch them close to where you can **do** something about it. In a NestJS service, throw `NotFoundException`; NestJS's exception filter turns it into a `404` response (Chapter 23). In Flutter, catch at the repository or provider layer and show a friendly message in the UI.

> **Real-world example:** A payments app like JazzCash could handle two errors in a money transfer differently. If the balance check fails with "insufficient funds", the app knows nothing happened and shows a clear message. If the transfer request **times out**, the money may or may not have moved, so the app must not show "failed" and let the user pay again. It shows "checking status", asks the server what happened to that transfer ID, and only then tells the user the result.

> **In one line:** Throw when you cannot continue, catch only where you can handle it, and never swallow an error silently.

> **From the past:** On 21 September 1997 the US Navy cruiser **USS Yorktown** was testing a "Smart Ship" system that ran much of the ship from networked Windows NT computers. A crew member entered a zero into a field of a database application. The program then divided by that zero, and the error was not contained: it crashed the application, spread across the network, and the ship lost propulsion. The Yorktown sat dead in the water for a few hours until the systems were restarted. The lesson for you: validate input where it enters the program, and handle errors at a boundary that stops one bad value from bringing down everything else.

## 4.15 Synchronous and asynchronous code

**Synchronous** code runs one line after another; each line waits for the previous one to finish. **Asynchronous** code starts a slow task (a network request, a database query, a timer), **does not wait** for it, and continues with other work. When the slow task finishes, the code that needs its result runs.

> **Analogy:** Synchronous cooking: put the cake in the oven and stand in front of it for 40 minutes. Asynchronous cooking: put the cake in, set a timer, make the icing, and come back when the timer rings. Same cook, much more done.

Chapter 1 explained why this matters: a network call takes about a million times longer than a CPU instruction, and Node.js and Flutter each run your code on one main thread. Blocking that thread freezes every user of your API, or freezes the Flutter UI.

### Callbacks

The first solution was a **callback**: pass a function to run when the slow task finishes.

```typescript
import { readFile } from "node:fs";

readFile("donors.json", "utf8", (err, text) => {
  if (err) return console.error(err);
  console.log("file length", text.length);       // runs LATER
});
console.log("this prints FIRST");
```

When each step depends on the previous one, callbacks nest deeper and deeper, a shape called **callback hell**, and error handling must be repeated at every level.

### Promises, Futures and coroutines

> **The problem it solved:** The idea of a "future" value dates back to 1970s research (Baker and Hewitt's futures, Friedman and Wise's promises). JavaScript libraries adopted Promises to escape callback hell, and ES2015 made `Promise` standard. ES2017 added `async`/`await`, an idea popularised by C# in 2012. Dart had `Future` and added `async`/`await` in Dart 1.9 (2015). Python added `asyncio` in Python 3.4 and the `async`/`await` keywords in Python 3.5 (2015).

A **Promise** (TypeScript) or **Future** (Dart) is an object representing a value that is not ready **yet**. It is in one of three states: **pending**, **fulfilled** (it has a value) or **rejected** (it has an error). In Python, an `async def` function returns a **coroutine** object, which the event loop runs.

```text
           ┌────────────┐
           │  pending   │
           └─────┬──────┘
         ┌───────┴────────┐
         ▼                ▼
  ┌────────────┐   ┌────────────┐
  │ fulfilled  │   │  rejected  │   once settled, it never changes
  │  (value)   │   │  (error)   │
  └────────────┘   └────────────┘
```

### async and await in all three languages

`async` marks a function as asynchronous. `await` pauses **that function only** until the Promise or Future settles, while the rest of the program keeps running.

```typescript
type Donor = { id: number; name: string };

async function fetchDonor(id: number): Promise<Donor> {
  const res = await fetch(`https://api.example.com/donors/${id}`); // pauses here
  if (!res.ok) throw new Error(`HTTP ${res.status}`);              // fetch does NOT throw
  return (await res.json()) as Donor;  // in real code, validate with Zod (Chapter 15)
}

async function main() {
  try {
    const donor = await fetchDonor(1);
    console.log(donor.name);

    // Run independent requests in PARALLEL, not one after another
    const [a, b] = await Promise.all([fetchDonor(2), fetchDonor(3)]);
    console.log(a.name, b.name);

    // allSettled: wait for all, even if some fail
    const results = await Promise.allSettled([fetchDonor(4), fetchDonor(999)]);
    console.log(results.map((r) => r.status));          // ["fulfilled", "rejected"]
  } catch (err) {
    console.error("Request failed", err);
  }
}
main();
```

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;   // dart pub add http

Future<Map<String, dynamic>> fetchDonor(int id) async {
  final res = await http.get(Uri.parse('https://api.example.com/donors/$id'));
  if (res.statusCode != 200) throw Exception('HTTP ${res.statusCode}');
  return jsonDecode(res.body) as Map<String, dynamic>;
}

Future<void> main() async {
  try {
    final donor = await fetchDonor(1);
    print(donor['name']);
    final both = await Future.wait([fetchDonor(2), fetchDonor(3)]); // in parallel
    print(both.length);
    await Future.delayed(const Duration(seconds: 1));              // non-blocking pause
  } catch (e) {
    print('Request failed: $e');
  }
}
```

```python
import asyncio
import httpx   # pip install httpx: an HTTP client with async support

async def fetch_donor(client: httpx.AsyncClient, donor_id: int) -> dict:
    res = await client.get(f"https://api.example.com/donors/{donor_id}")
    res.raise_for_status()                 # raises for 4xx and 5xx
    return res.json()

async def main() -> None:
    async with httpx.AsyncClient(timeout=10) as client:
        donor = await fetch_donor(client, 1)
        print(donor["name"])
        a, b = await asyncio.gather(fetch_donor(client, 2), fetch_donor(client, 3))
        await asyncio.sleep(1)             # non-blocking; time.sleep(1) would BLOCK

asyncio.run(main())                        # starts the event loop and runs main
```

| Idea | TypeScript | Dart | Python |
|---|---|---|---|
| Future value | `Promise<T>` | `Future<T>` | coroutine / `Task` |
| Mark function | `async function` | `Future<T> f() async` | `async def` |
| Wait for it | `await p` | `await f` | `await c` |
| Run in parallel | `Promise.all([...])` | `Future.wait([...])` | `asyncio.gather(...)` |
| First to finish | `Promise.race` | `Future.any` | `asyncio.wait(..., return_when=FIRST_COMPLETED)` |
| Pause | `await new Promise(r => setTimeout(r, ms))` | `Future.delayed(d)` | `asyncio.sleep(s)` |
| Start the program | top-level code or `main()` | `main() async` | `asyncio.run(main())` |

> **Difference:** **Promise vs Python coroutine.** A JavaScript Promise starts running **as soon as you create it**; `await` only waits for the result. A Python coroutine does **nothing** until it is awaited or wrapped in a task (`asyncio.create_task`). Calling `fetch_donor(client, 1)` without `await` in Python only creates an object and prints a `RuntimeWarning: coroutine was never awaited`.

> **Common mistake:** Forgetting `await`. In TypeScript, `const donor = fetchDonor(1)` gives you a `Promise`, so `donor.name` is `undefined`, and a failed request becomes an "unhandled promise rejection". In Dart, a missing `await` means errors are not caught by your `try`. Turn on ESLint's `@typescript-eslint/no-floating-promises` and Dart's `unawaited_futures` lint to catch it.

> **Common mistake:** Awaiting independent requests one by one inside a loop: `for (const id of ids) results.push(await fetchDonor(id))`. Ten requests of 200 ms each take 2 seconds. `await Promise.all(ids.map(fetchDonor))` takes about 200 ms. Use the sequential form only when each step needs the previous result, or when you must limit load on the server.

> **In one line:** Asynchronous code starts slow work without waiting, and `async`/`await` lets you write it like ordinary top-to-bottom code.

## 4.16 Streams

A Promise or Future delivers **one** value, once. A **stream** delivers **many** values over time: GPS positions, chat messages, Socket.IO events, a file arriving in chunks, an OpenAI response arriving token by token.

> **Difference:** **Future/Promise vs Stream.** A Future is like ordering one parcel: it arrives once, or fails. A Stream is like a newspaper subscription: issues keep arriving until you cancel or it ends. Use a Future for "load this donor", and a Stream for "keep telling me where this NOX device is".

```dart
// Dart has Streams built into the language
Stream<int> countdown(int from) async* {      // async* creates a stream
  for (var i = from; i > 0; i--) {
    await Future.delayed(const Duration(milliseconds: 500));
    yield i;                                   // emit one value
  }
}

Future<void> main() async {
  await for (final n in countdown(3)) {        // await for: handle each value as it comes
    print(n);                                  // 3, 2, 1
  }
  final sub = Stream.periodic(const Duration(seconds: 1), (i) => i).listen(print);
  await Future.delayed(const Duration(seconds: 3));
  await sub.cancel();                          // ALWAYS cancel subscriptions you start
}
```

```typescript
// TypeScript: async generators produce async iterables
async function* countdown(from: number): AsyncGenerator<number> {
  for (let i = from; i > 0; i--) {
    await new Promise((r) => setTimeout(r, 500));
    yield i;
  }
}

async function main() {
  for await (const n of countdown(3)) console.log(n); // 3, 2, 1
}
main();
```

```python
import asyncio

async def countdown(start: int):
    for i in range(start, 0, -1):
        await asyncio.sleep(0.5)
        yield i                        # 'yield' inside 'async def' makes an async generator

async def main() -> None:
    async for n in countdown(3):
        print(n)

asyncio.run(main())
```

In TypeScript, event-style streams also appear as Node's `EventEmitter`, Socket.IO's `socket.on(...)`, web `ReadableStream` (used by `fetch` streaming) and RxJS `Observable` (used inside NestJS). Flutter's `StreamBuilder` widget and Riverpod's `StreamProvider` rebuild the UI each time a stream emits.

> **Common mistake:** Listening to a stream in a Flutter `StatefulWidget` and never cancelling the subscription in `dispose()`. The widget is gone, but the listener keeps running, calls `setState` on a dead widget and leaks memory. Store the `StreamSubscription` and call `cancel()` in `dispose()`, or let `StreamBuilder` or Riverpod manage it.

> **In one line:** A Future gives one value later; a Stream gives many values over time, and every subscription must eventually be cancelled.

## 4.17 The event loop in depth

Chapter 1 introduced the event loop as a waiter who never stands still. Here is exactly how it decides **what runs next**, because this explains many confusing bugs and is a favourite interview topic.

### The pieces

| Piece | What it holds |
|---|---|
| **Call stack** | The functions running right now. Only one thing runs at a time. |
| **Microtask queue** | Small, urgent jobs: Promise `.then`/`await` continuations, `queueMicrotask`. In Dart: `scheduleMicrotask` and completed Future callbacks. |
| **Macrotask queue** (task or event queue) | Bigger jobs: `setTimeout`, `setInterval`, I/O callbacks, UI events. In Dart: `Future(...)`, `Timer`, I/O, taps. |

### The rule

```text
  ┌──────────────────────────────────────────────┐
  │ 1. Run the current code until the call stack  │
  │    is empty                                  │
  │ 2. Run ALL microtasks, including any new     │
  │    microtasks they add                       │
  │ 3. (Browser) render the screen if needed     │
  │ 4. Take ONE macrotask from the queue, run it │
  │ 5. Go back to step 2                         │
  └──────────────────────────────────────────────┘
```

```typescript
console.log("1: sync");
setTimeout(() => console.log("2: macrotask (timeout 0)"), 0);
Promise.resolve().then(() => console.log("3: microtask (promise)"));
queueMicrotask(() => console.log("4: microtask (queueMicrotask)"));
console.log("5: sync");
// Output: 1, 5, 3, 4, 2
```

Even with a delay of `0`, the timeout runs **after** every microtask, because microtasks always empty first.

```dart
import 'dart:async';

void main() {
  print('1: sync');
  Future(() => print('2: event queue'));           // like setTimeout 0
  scheduleMicrotask(() => print('3: microtask'));
  Future.value(1).then((_) => print('4: microtask (completed future)'));
  print('5: sync');
  // Output: 1, 5, 3, 4, 2
}
```

```python
import asyncio

async def main() -> None:
    loop = asyncio.get_running_loop()
    print("1: sync")
    loop.call_soon(lambda: print("2: callback (next loop turn)"))
    await asyncio.sleep(0)       # yield control: lets the loop run other ready work
    print("3: after sleep(0)")
    # Output: 1, 2, 3

asyncio.run(main())
```

Python's `asyncio` has a single ready queue instead of separate micro and macro queues, but the principle is the same: one thing runs at a time, and other work runs only when the current coroutine reaches an `await`.

> **Note:** Node.js adds `process.nextTick`, which runs even before Promise microtasks, and splits macrotasks into **phases** (timers, I/O callbacks, `setImmediate`, close callbacks). Chapter 22 (Node.js and Express) covers these phases.

> **Key idea:** **`await` is not a pause of the whole program.** It ends the current synchronous run, lets the event loop do other work, and resumes your function later as a microtask. Code between two `await`s runs without interruption; nothing else can happen in the middle of it.

> **Warning:** Because microtasks run before anything else, a loop that keeps adding microtasks, or a long synchronous calculation, **starves** the event loop: no timers fire, no requests are answered, and in a browser or Flutter app the screen freezes. Move CPU-heavy work to a worker thread (`worker_threads` in Node, Web Workers in browsers), a Dart isolate (`Isolate.run`), or a separate process.

> **In one line:** The event loop runs your synchronous code, then every microtask, then one macrotask, and repeats, which is why promises resolve before timers.

> **Looking ahead:** Python has long had a Global Interpreter Lock (GIL) that lets only one thread run Python code at a time, which is one reason `asyncio` became popular for network work. PEP 703 was accepted in 2023, and CPython now offers an optional build without the GIL. JavaScript keeps its single-threaded event loop and adds parallel work through worker threads instead. Expect Python libraries to become safe for true multi-threading over the next few years, while the event-loop style stays the normal way to handle many network requests. What to learn now: understand the difference between concurrency (waiting on many things) and parallelism (computing many things at once), because you will soon choose between them in Python too.

## 4.18 Modules and imports

A **module** is a file whose names are private by default, except the ones it **exports**. Other files **import** what they need. Modules let you split a project into small files with clear dependencies instead of one huge file where everything can see everything.

```typescript
// src/donors/eligibility.ts
export const COOLDOWN_DAYS = 90;                         // named export
export function isEligible(days: number): boolean {
  return days >= COOLDOWN_DAYS;
}
export default function describe(days: number) {         // default export (one per file)
  return isEligible(days) ? "eligible" : "wait";
}

// src/main.ts
import describe, { isEligible, COOLDOWN_DAYS } from "./donors/eligibility";
import * as path from "node:path";                       // a namespace import of a core module
import { z } from "zod";                                 // from node_modules (npm install zod)
console.log(describe(100), isEligible(10), COOLDOWN_DAYS, path.sep, typeof z);
```

```dart
// lib/donors/eligibility.dart
const cooldownDays = 90;
bool isEligible(int days) => days >= cooldownDays;
int _secret() => 42;          // a leading _ makes it private to this library (file)

// lib/main.dart
import 'dart:math';                                   // core library
import 'package:http/http.dart' as http;              // a package, with a prefix
import 'donors/eligibility.dart' show isEligible;     // relative import, only one name
// 'hide' is the opposite of 'show': import everything EXCEPT the listed names
```

```python
# donors/eligibility.py   (a folder with __init__.py is a package)
COOLDOWN_DAYS = 90
def is_eligible(days: int) -> bool:
    return days >= COOLDOWN_DAYS
def _helper() -> None: ...       # leading underscore: "private" by convention only

# main.py
from donors.eligibility import is_eligible, COOLDOWN_DAYS
import donors.eligibility as elig
if __name__ == "__main__":       # True only when this file is run directly
    print(is_eligible(100), elig.COOLDOWN_DAYS)
```

> **Difference:** **named export vs default export.** A named export (`export function isEligible`) must be imported with its exact name in braces, so editors can find and rename it everywhere. A default export can be imported under any name, which makes renaming and searching harder. Many teams prefer named exports. Next.js is an exception: `page.tsx` and `layout.tsx` must use `export default` (Chapter 17).

> **Common mistake:** A **circular import**: `a.ts` imports `b.ts`, and `b.ts` imports `a.ts`. One of them sees the other's exports as `undefined` (TypeScript), or Python raises `ImportError: cannot import name ... (most likely due to a circular import)`. Move the shared code into a third module that both import. NestJS has `forwardRef` for circular module dependencies (Chapter 23), but needing it is usually a design warning.

Chapter 8 (Anatomy of a Project) explains ES modules vs CommonJS (`import` vs `require`), `package.json` `"type": "module"`, and path aliases such as `@/components`.

> **In one line:** A module keeps its names private and exports only what others should use; imports make dependencies between files explicit.

> **Looking ahead:** Recent versions of Node.js can run `.ts` files directly by stripping out the type annotations, and runtimes such as Deno and Bun have run TypeScript for years. A TC39 proposal to let JavaScript itself accept type annotations, which the engine would ignore like comments, is also under discussion at an early stage. Expect the build step between writing TypeScript and running it to shrink for scripts and servers, with ES modules as the normal format. Type checking will likely stay a separate step, because stripping types does not check them. What to learn now: write ES modules with explicit `import` and `export`, and keep `tsc --noEmit` or your editor's checker running.

## 4.19 Generics, recursion and naming

### Generics

A **generic** function or type works with **any** type while keeping type safety. The type is a parameter, written in angle brackets, usually `T`.

```typescript
function firstOf<T>(items: T[]): T | undefined {
  return items[0];
}
const n = firstOf([1, 2, 3]);        // T is number → n: number | undefined
const s = firstOf(["O+", "A-"]);     // T is string

type ApiResponse<T> = { data: T; error: string | null };   // a generic type
const res: ApiResponse<{ id: number }[]> = { data: [{ id: 1 }], error: null };
```

```dart
T? firstOf<T>(List<T> items) => items.isEmpty ? null : items.first;

class ApiResponse<T> {
  ApiResponse(this.data, this.error);
  final T data;
  final String? error;
}
```

```python
from typing import Generic, TypeVar

T = TypeVar("T")
def first_of(items: list[T]) -> T | None:   # Python 3.12+ also allows: def first_of[T](...)
    return items[0] if items else None

class ApiResponse(Generic[T]):
    def __init__(self, data: T, error: str | None = None):
        self.data = data
        self.error = error
```

You already use generics constantly: `Promise<Donor>`, `List<String>`, `Map<String, int>`, `useState<number>()`, `Future<void>`. Chapter 15 (TypeScript) covers constraints (`<T extends { id: number }>`), defaults and advanced generic types.

> **Difference:** **generics vs `any`.** `any` throws type information away: whatever goes in, you get `any` out and lose all checks. A generic **keeps** the information: put a `number[]` in and you get a `number` out. Use generics when the code genuinely works the same for every type.

### Recursion

A **recursive** function calls itself on a smaller version of the problem. It always needs a **base case** that stops the recursion.

```typescript
type Comment = { text: string; replies: Comment[] };

function countComments(c: Comment): number {
  // base case is implicit: a comment with no replies returns 1
  return 1 + c.replies.reduce((sum, r) => sum + countComments(r), 0);
}

const thread: Comment = { text: "a", replies: [{ text: "b", replies: [] }] };
console.log(countComments(thread)); // 2
```

Each recursive call adds a frame to the call stack (Chapter 1). Without a base case, or with very deep data, the stack runs out: `RangeError: Maximum call stack size exceeded` in JavaScript, `Stack Overflow` in Dart, and `RecursionError: maximum recursion depth exceeded` in Python, whose default limit is about 1,000 frames. Recursion is natural for tree-shaped data: comments, folders, the DOM, the Flutter widget tree, JSON. Chapter 7 compares recursion with iteration.

### Naming conventions and comments

| Thing | TypeScript | Dart | Python |
|---|---|---|---|
| Variables, functions | `camelCase` | `lowerCamelCase` | `snake_case` |
| Classes, types | `PascalCase` | `UpperCamelCase` | `PascalCase` |
| Constants | `UPPER_SNAKE` or `camelCase` | `lowerCamelCase` | `UPPER_SNAKE` |
| Files | `kebab-case.ts` or `donor.service.ts` | `snake_case.dart` | `snake_case.py` |
| Private | `#field` or `private` | `_name` | `_name` (convention) |
| Style guide | community / ESLint + Prettier | Effective Dart, `dart format` | PEP 8, `ruff` or `black` |

Names should say **what** and **why**: `daysUntilEligible`, not `d` or `temp2`. Booleans read as questions: `isEligible`, `hasPhone`, `canDonate`.

```typescript
// Bad: says WHAT the code does, which the code already says
i++; // increment i

// Good: says WHY, which the code cannot say
// The health ministry requires 90 days between whole-blood donations.
const COOLDOWN_DAYS = 90;

/** Returns true if the donor may donate today. Doc comments appear in editor tooltips. */
export function canDonate(lastDonation: Date | null): boolean {
  return lastDonation === null || Date.now() - lastDonation.getTime() >= 90 * 86_400_000;
}
```

Dart uses `///` for doc comments; Python uses a **docstring**, a string on the first line of the function (`"""Return True if..."""`).

> **In one line:** Generics keep type safety across types, recursion solves a problem through smaller copies of itself, and good names remove the need for most comments.

## 4.20 Reading error messages and stack traces

When code fails, the error message and **stack trace** tell you what went wrong and where. Many developers skim past them and start guessing. Reading them properly is the fastest debugging skill you can learn.

A **stack trace** is the list of function calls that were active when the error happened, which is the call stack frozen at that moment.

```text
TypeError: Cannot read properties of undefined (reading 'name')
    at formatDonor (/app/src/donors/format.ts:12:24)      ← where it broke
    at Array.map (<anonymous>)
    at listDonors (/app/src/donors/donors.service.ts:31:18)
    at DonorsController.findAll (/app/src/donors/donors.controller.ts:15:25)
    ... (framework lines from node_modules)
```

Read it in this order:

1. **The error type and message** (top line). `TypeError` plus "reading 'name'" means: something was `undefined`, and the code tried to read `.name` on it.
2. **The first line in your own code** (not `node_modules`). Here `format.ts`, line 12, column 24.
3. **Walk down** to see how you got there: the controller called the service, the service called `map`, `map` called `formatDonor`.
4. **Ask why the value was wrong,** not only where. Here, one item in the list was `undefined`.

```text
Traceback (most recent call last):
  File "/app/main.py", line 20, in <module>
    report(donors)
  File "/app/main.py", line 14, in report
    print(d["name"].upper())
          ~^^^^^^^^
KeyError: 'name'
```

Python prints the **most recent call last**, so read Python tracebacks from the **bottom up**: the error type and message are on the last line, and the line just above it is where it happened. Newer Python versions add `^^^^` markers under the exact expression.

```text
Unhandled exception:
Null check operator used on a null value
#0      DonorCard.build (package:bloodbridge_app/donors/donor_card.dart:24:31)
#1      StatelessElement.build (package:flutter/src/widgets/framework.dart:...)
```

Dart numbers the frames from `#0`, the innermost call. Find the first frame with your package name.

| Message | Usual meaning |
|---|---|
| `Cannot read properties of undefined (reading 'x')` | The object before `.x` is `undefined` |
| `x is not a function` | Wrong import, a typo, or the value is not what you think |
| `Maximum call stack size exceeded` | Infinite recursion |
| `Null check operator used on a null value` (Dart) | A `!` was applied to `null` |
| `type 'Null' is not a subtype of type 'String'` (Dart) | JSON field missing or null where the model expects a value |
| `KeyError` / `AttributeError` / `TypeError` (Python) | Missing dict key / missing attribute / wrong type for an operation |
| `UnhandledPromiseRejection` | A rejected Promise with no `catch` or a missing `await` |

> **Tip:** Copy the **exact** error message (without your file paths and values) into a search engine or the library's GitHub issues. Someone has almost always seen it before. When asking for help, include the full message, the stack trace, the code around the failing line and what you already tried.

> **Common mistake:** Fixing the line where the error **appeared** instead of the place where the bad value was **created**. Adding `?.` at line 12 hides the crash, but the real bug may be an API that returns a donor without a `name`. Follow the value back to its source.

> **In one line:** Read the error type and message, find the first frame in your own code, then trace the bad value back to where it came from.

> **Looking ahead:** AI coding assistants can already read a stack trace, find the matching line in your project and suggest a fix, and editors are building this into the place where errors appear. Expect this to become a normal part of debugging. Expect also that the suggestions will sometimes be wrong, especially when the real cause is a bad value created far from the line that crashed. Language error messages are getting friendlier too, as the "Did you mean" hints in recent Python versions show. What to learn now: practise reading traces yourself with the steps in this section, so you can tell whether a suggested fix addresses the cause or only hides the symptom.

## 4.21 Putting it all together: a donor eligibility service

Here is a small but realistic BloodBridge feature that uses most of this chapter: types, null safety, a discriminated union, pattern matching, collections, higher-order functions, closures, custom errors and async code. It loads donors, decides who can donate today, and produces a summary.

The rules: a donor must be 18 to 65 years old, weigh at least 50 kg, and wait 90 days after the last donation. A donor who has never donated has `lastDonation: null`.

```text
eligibility/
├── package.json
├── tsconfig.json          "strict": true
└── src/
    ├── types.ts           Donor and Eligibility types
    ├── rules.ts           pure functions: no I/O, easy to test
    ├── repository.ts      async data loading (fake API)
    └── main.ts            wires everything together
```

```typescript
// src/types.ts
export type BloodGroup = "O+" | "O-" | "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-";

export type Donor = {
  readonly id: number;
  readonly name: string;
  readonly group: BloodGroup;
  readonly age: number;
  readonly weightKg: number;
  readonly lastDonation: Date | null;     // null: never donated
};

export type Eligibility =
  | { kind: "eligible" }
  | { kind: "cooldown"; daysLeft: number }
  | { kind: "ineligible"; reason: string };
```

```typescript
// src/rules.ts
import type { Donor, Eligibility } from "./types";

export const COOLDOWN_DAYS = 90;
const MS_PER_DAY = 86_400_000;

export function checkEligibility(donor: Donor, today: Date = new Date()): Eligibility {
  // Guard clauses first
  if (donor.age < 18 || donor.age > 65) return { kind: "ineligible", reason: "age" };
  if (donor.weightKg < 50) return { kind: "ineligible", reason: "weight" };
  if (donor.lastDonation === null) return { kind: "eligible" };   // null handled explicitly

  const days = Math.floor((today.getTime() - donor.lastDonation.getTime()) / MS_PER_DAY);
  return days >= COOLDOWN_DAYS
    ? { kind: "eligible" }
    : { kind: "cooldown", daysLeft: COOLDOWN_DAYS - days };
}

export function describe(e: Eligibility): string {
  switch (e.kind) {
    case "eligible":
      return "Can donate today";
    case "cooldown":
      return `Can donate in ${e.daysLeft} days`;
    case "ineligible":
      return `Not eligible (${e.reason})`;
  }
}

// A higher-order function that returns a closure remembering 'group'
export const byGroup = (group: Donor["group"]) => (d: Donor) => d.group === group;
```

```typescript
// src/repository.ts
import type { Donor } from "./types";

export class DonorLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DonorLoadError";
  }
}

const days = (n: number) => new Date(Date.now() - n * 86_400_000);

// Simulates a NestJS API call that takes 300 ms
export async function loadDonors(): Promise<Donor[]> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return [
    { id: 1, name: "Ayesha", group: "O+", age: 24, weightKg: 55, lastDonation: null },
    { id: 2, name: "Bilal", group: "O+", age: 30, weightKg: 70, lastDonation: days(40) },
    { id: 3, name: "Sana", group: "A-", age: 17, weightKg: 52, lastDonation: null },
    { id: 4, name: "Usman", group: "O+", age: 45, weightKg: 80, lastDonation: days(120) },
  ];
}
```

```typescript
// src/main.ts — run with: npx tsx src/main.ts
import { byGroup, checkEligibility, describe } from "./rules";
import { DonorLoadError, loadDonors } from "./repository";

async function main(): Promise<void> {
  const donors = await loadDonors().catch((err: unknown) => {
    throw new DonorLoadError("Could not load donors", { cause: err }); // keep the cause
  });

  const report = donors
    .filter(byGroup("O+"))                                    // closure from byGroup
    .map((d) => ({ name: d.name, result: checkEligibility(d) }));

  for (const { name, result } of report) console.log(`${name}: ${describe(result)}`);

  const readyCount = report.filter((r) => r.result.kind === "eligible").length;
  console.log(`${readyCount} of ${report.length} O+ donors can donate today`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;                                        // non-zero exit = failure
});
```

```text
$ npx tsx src/main.ts
Ayesha: Can donate today
Bilal: Can donate in 50 days
Usman: Can donate today
2 of 3 O+ donors can donate today
```

The same rules port directly to the other two languages. In the Flutter app, `Eligibility` becomes a Dart `sealed class` with `Eligible`, `Cooldown` and `Ineligible` subclasses, `lastDonation` becomes `DateTime?`, and `describe` becomes an exhaustive `switch` expression, exactly as in section 4.7. In a FastAPI report service, `Donor` becomes a `@dataclass(frozen=True)` with `last_donation: date | None`, and `describe` uses `match`. Exercise 14 asks you to write one of these versions yourself.

> **Real-world example:** This is a good shape for the real BloodBridge code. The **rules** are pure functions with no network or database access, so a unit test can call `checkEligibility` with a fixed `today` and check every case in milliseconds. The **repository** does the slow async work. The NestJS service uses the same rule before sending FCM notifications, so ineligible donors are never alerted, and the Flutter app shows the "Can donate in 50 days" message using the Dart version.

## Chapter summary

- A program is made of **statements**; statements contain **expressions** that produce **values**.
- Declare with the strictest keyword that works: `const` (TypeScript), `final`/`const` (Dart). Python names are labels attached to objects.
- **Static** typing (TypeScript, Dart) checks types before running; **dynamic** typing (JavaScript, Python) checks while running. **Strong** typing (Python, Dart) refuses silent conversions; **weak** typing (JavaScript) performs them. **Inference** works out types for you.
- **Null safety** puts "might be empty" into the type: `string | null`, `String?`, `str | None`. Handle null with `if`, `?.` and `??`, and avoid `!`.
- Use `===` in TypeScript and `is None` in Python. Prefer `??` over `||` for defaults. Empty collections are truthy in JavaScript, falsy in Python, and Dart has no truthiness.
- Strings are **immutable**; use interpolation (`${}`, `$name`, f-strings) and never interpolate untrusted input into SQL or HTML.
- `switch` in TypeScript falls through without `break`. **Pattern matching** (Dart 3 patterns, Python `match`, TypeScript discriminated unions) checks shapes, and **exhaustiveness** finds missing cases.
- Lists, maps, sets and tuples/records are the core **collections**; prefer `map`, `filter`/`where` and `reduce`/`fold` to manual loops, and never modify a list while looping over it.
- **Functions** take parameters and return values. Dart has named `{required}` and optional `[ ]` parameters; Python has keyword arguments, `*args` and `**kwargs`; TypeScript uses an options object.
- A **closure** remembers variables from where it was created. **Higher-order functions** take or return functions.
- **Scope** decides where names are visible. JavaScript **hoists** declarations; `let`/`const` have a temporal dead zone; Python follows **LEGB** and has no block scope.
- **Immutability** means creating new values instead of changing old ones (spread, `copyWith`, `replace`), which React and Flutter rely on.
- **Throw** when you cannot continue, **catch** where you can handle the problem, use **custom error classes**, and never swallow errors.
- **Asynchronous** code starts slow work without blocking. **Promises**, **Futures** and **coroutines** represent future values; `async`/`await` makes them readable; `Promise.all`, `Future.wait` and `asyncio.gather` run work in parallel.
- A **Future** gives one value; a **Stream** gives many over time, and subscriptions must be cancelled.
- The **event loop** runs synchronous code, then all **microtasks**, then one **macrotask**, so promise callbacks run before `setTimeout(..., 0)`.
- **Modules** export and import names; **generics** keep type safety across types; **recursion** needs a base case.
- Read errors by their **type and message**, find the **first frame in your own code**, and trace the bad value back to its source.

## Key terms

| Term | Simple meaning |
|---|---|
| Value | One piece of data, such as `42` or `"O+"` |
| Expression | Code that produces a value |
| Statement | A complete instruction that performs an action |
| Variable | A name that refers to a value |
| Type | What kind of value something is and what you can do with it |
| Primitive type | A built-in basic type: number, string, boolean |
| Static typing | Types checked before the program runs |
| Dynamic typing | Types checked while the program runs |
| Strong / weak typing | Refuses / allows silent conversion between types |
| Type inference | The compiler works out a type from the value |
| Sound type system | A type system whose guarantees hold at runtime |
| Null safety | Types that cannot be null unless marked nullable |
| Truthiness | Whether a non-boolean value counts as true in a condition |
| Short-circuit | Stopping evaluation of `&&`/`\|\|` once the result is known |
| Interpolation | Inserting values into a string |
| Pattern matching | Checking a value's shape and extracting its parts |
| Exhaustiveness | The compiler checks that every case is handled |
| Discriminated union | A union of object types told apart by a shared field |
| Collection | A value holding many values: list, map, set, tuple |
| Record / tuple | A fixed-size group of values |
| Parameter / argument | The name in a function definition / the value passed in |
| Arrow function / lambda | A short anonymous function |
| First-class function | A function that can be stored, passed and returned like a value |
| Higher-order function | A function that takes or returns a function |
| Closure | A function plus the variables it remembers from where it was made |
| Scope | The region of code where a name is visible |
| Hoisting | JavaScript registering declarations before running the code |
| Temporal dead zone | The time before a `let`/`const` line when using it is an error |
| Immutable | Cannot be changed after creation |
| Exception | A signal that something went wrong, which can be thrown and caught |
| Stack trace | The list of active function calls when an error happened |
| Synchronous | Each step waits for the previous one |
| Asynchronous | Slow work starts without waiting; its result is handled later |
| Callback | A function passed in to run later |
| Promise / Future | An object for a value that will be ready later |
| Coroutine | A Python `async def` function's result, run by the event loop |
| Stream | A sequence of values delivered over time |
| Event loop | The loop that runs queued work one piece at a time |
| Microtask / macrotask | Urgent queued job (promise callback) / normal queued job (timer, I/O) |
| Module | A file with its own private names and explicit exports |
| Generic | Code that works for any type while keeping type safety |
| Recursion | A function calling itself on a smaller problem |
| Base case | The condition that stops recursion |

## Exercises

1. Write a program in all three languages that stores your name, age and blood group in variables and prints one sentence using string interpolation. Use `const`/`final` wherever possible.
2. Predict, then check in Node and Python: `"5" + 1`, `"5" - 1`, `0 == ""`, `[] == false`, and `bool([])` in Python. Explain each result.
3. Write `formatPhone(phone: string | null): string` in TypeScript and `String formatPhone(String? phone)` in Dart that returns `"No phone"` for null or empty input. Do not use `!`.
4. Show with code why `count || 10` and `count ?? 10` give different results when `count` is `0`.
5. Write a function that takes a list of numbers and returns the even numbers squared, using `filter` and `map` (TypeScript), `where` and `map` (Dart) and a list comprehension (Python).
6. Write `groupByBloodGroup(donors)` that returns a map from blood group to the list of donor names, in TypeScript, using `reduce`.
7. Write `makeRateLimiter(max)` that returns a function. The returned function returns `true` for the first `max` calls and `false` afterwards. Explain which variable the closure remembers.
8. Run the loop-closure bug with `var` and then with `let`, and explain the output. Write the Python `lambda` version and fix it.
9. Create a custom error class `InvalidBloodGroupError` in all three languages. Throw it from a validation function and catch it specifically, letting other errors pass through.
10. Without running it, write down the output order of a script that mixes two `console.log`, a `setTimeout(..., 0)`, a `Promise.resolve().then(...)` and a `queueMicrotask(...)`. Then run it.
11. Write an async function that fetches three URLs (use `https://jsonplaceholder.typicode.com/todos/1`, `/2`, `/3`) one after another, then in parallel with `Promise.all`. Measure both with `console.time`.
12. Write a Dart `Stream<double>` with `async*` that emits a fake GPS latitude every second five times, and print each value with `await for`.
13. Model NOX device events (`location`, `battery`, `lock`) as a Dart sealed class and as a TypeScript discriminated union with an exhaustive `switch`. Add a fourth event type and observe the compiler errors.
14. Take the eligibility service from section 4.21, add a rule that donors with `hasRecentIllness: true` are ineligible, and write three unit-test-style checks that call `checkEligibility` with a fixed `today` date. Then port `checkEligibility` and `describe` to Dart (sealed class and `switch` expression) or Python (frozen dataclass and `match`).

## Interview questions

> **Interview:** What is the difference between static and dynamic typing, and between strong and weak typing?

Static typing checks types before the program runs, using a compiler or type checker, as in TypeScript and Dart. Dynamic typing checks types at runtime, when each operation executes, as in JavaScript and Python. Strong versus weak is a separate axis: a strongly typed language such as Python refuses to mix types implicitly, so `"5" + 1` raises an error, while a weakly typed language such as JavaScript coerces values, so `"5" + 1` becomes `"51"`. TypeScript adds static checks over JavaScript, but its types are erased, so runtime behaviour is still JavaScript's.

> **Interview:** What is a closure? Give a practical use.

A closure is a function bundled with references to the variables of the scope where it was defined, so it can still read and update them after that scope has returned. Practical uses include counters and rate limiters with private state, function factories such as an Express middleware that remembers its configuration, memoisation caches, and event handlers in React that remember the props and state of their render. The common pitfall is the stale closure, where a callback keeps reading an old value.

> **Interview:** Explain `==` versus `===` in JavaScript.

`==` is loose equality: if the types differ, it converts them using coercion rules before comparing, so `0 == ""`, `"1" == 1` and `null == undefined` are all true. `===` is strict equality: different types are never equal and no conversion happens. For objects, both compare references, not contents. You should use `===` everywhere, with `x == null` as the only common exception because it checks both `null` and `undefined`.

> **Interview:** What is hoisting, and what is the temporal dead zone?

Hoisting is JavaScript's behaviour of processing declarations before executing code in a scope. Function declarations are hoisted completely, so they can be called before they appear. `var` declarations are hoisted and initialised to `undefined`, which hides bugs. `let`, `const` and `class` declarations are also hoisted but not initialised; accessing them before their declaration line throws a `ReferenceError`. The period between the start of the scope and the declaration is the temporal dead zone.

> **Interview:** Explain the JavaScript event loop, microtasks and macrotasks. What does this print: `console.log(1); setTimeout(() => console.log(2)); Promise.resolve().then(() => console.log(3)); console.log(4);`?

JavaScript runs on a single thread with a call stack. Asynchronous callbacks wait in queues. After the current synchronous code finishes and the stack is empty, the event loop runs every microtask, such as Promise callbacks and `queueMicrotask`, including microtasks added during that process. Then it takes one macrotask, such as a timer or I/O callback, runs it, and drains the microtasks again. So the output is `1, 4, 3, 2`: the synchronous logs first, then the Promise microtask, then the timer macrotask, even with a zero delay.

> **Interview:** What is the difference between a Promise and a Stream (or Observable)?

A Promise, or a Dart Future, represents a single asynchronous result: it settles once, either fulfilled with a value or rejected with an error, and then never changes. A Stream represents a sequence of zero or more values delivered over time, possibly ending with completion or an error, and it can be listened to and cancelled. You use a Promise for a single HTTP request and a Stream for continuous data such as GPS updates, WebSocket messages, or tokens streamed from an LLM.

> **Interview:** How does null safety work in Dart, and how is it different from TypeScript's?

In Dart, types are non-nullable by default; only types with `?`, such as `String?`, can hold null. The compiler forces you to check for null before use, and after a check it promotes the variable to the non-nullable type. Dart's null safety is sound, meaning the guarantee holds at runtime. TypeScript's `strictNullChecks` gives similar compile-time checks with `string | null` and `undefined`, narrowing, `?.` and `??`, but it is not sound: `any`, type assertions and unvalidated external data can still deliver null at runtime, which is why API data should be validated with a library such as Zod.

> **Interview:** When would you use `Promise.all` versus awaiting in a loop, and what happens if one promise fails?

Use `Promise.all` when the operations are independent, because they run concurrently and the total time is roughly the slowest one, not the sum. Awaiting in a loop runs them one after another, which is correct only when each step depends on the previous result or when you deliberately need to limit load. `Promise.all` rejects as soon as any promise rejects, and you lose the other results, although the other operations keep running. If you need every outcome, use `Promise.allSettled`, which waits for all of them and reports each as fulfilled or rejected.

> **Interview:** What should you do when you catch an exception?

Catch an exception only where you can do something meaningful: recover with a fallback, retry, translate it into a domain or HTTP error, or show a clear message to the user. Catch specific types rather than everything, keep the original error as the cause when you wrap it, and log enough context to debug it. If you cannot handle it, let it propagate or re-throw it. An empty catch block is almost always a bug, because it hides failures and lets the program continue with invalid state.
