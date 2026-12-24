# Chapter 15: TypeScript

Every part of your JavaScript stack is now written in TypeScript. Your portfolio is TypeScript with strict mode on. NestJS generates TypeScript projects by default. Prisma generates TypeScript types from your database schema, Zod infers TypeScript types from validation rules, and the Socket.IO, OpenAI and React packages all ship TypeScript declarations. When a job advert says "Node.js developer", the code you will read on day one is almost certainly TypeScript.

TypeScript is JavaScript with a type checker added in front of it. It does not make your code run faster and it does not exist when your code runs. What it gives you is a second pair of eyes that reads every file before it runs and says: "this property does not exist", "this might be `undefined`", "you forgot the `B-` case". In a 200-file NestJS API, that second pair of eyes is the difference between renaming a field in ten minutes and renaming it over three days of bug reports.

This chapter builds on Chapter 4 (Programming Fundamentals), where you met static types, inference and null safety, and Chapter 14 (JavaScript in Depth), which explained the runtime that TypeScript compiles to. Chapter 8 (Anatomy of a Project) explained `tsconfig.json` field by field. Here we go from the first type annotation to the type-level programming that libraries such as Prisma and Zod use internally, and finish with the patterns you will use every day in React components and NestJS DTOs.

**What you will learn in this chapter**

- What TypeScript is, why it was created and what "types are erased" really means
- How to install TypeScript, compile with `tsc`, and run `.ts` files directly with Node.js
- Type annotations, inference and the primitive types
- The three special types `any`, `unknown` and `never`, and when to use each
- Arrays, tuples, object types, optional and `readonly` properties
- `type` vs `interface`, union and intersection types, literal types
- Narrowing: `typeof`, `instanceof`, `in`, discriminated unions, type guards and assertion functions
- Function types, overloads and generics in depth
- The type operators: `keyof`, `typeof`, indexed access, mapped types, conditional types, `infer` and template literal types
- The built-in utility types such as `Partial`, `Pick`, `Omit`, `Record` and `ReturnType`
- Enums vs union literals vs `as const`, and the `satisfies` operator
- Classes, access modifiers and decorators as NestJS uses them
- Declaration files, `@types` packages and module resolution
- Runtime validation with Zod, and inferring types from schemas
- Typing React components and NestJS DTOs
- How to read TypeScript error messages quickly

> **Analogy:** Throughout this chapter, think of building a house. Your **types** are the **blueprint**. The TypeScript compiler is a **building inspector** who checks every blueprint before construction starts: "this door is wider than the wall", "this pipe connects to nothing". Once the house is built and people move in, the inspector goes home. Nobody checks the blueprint while the house is being lived in. If a stranger walks up to the front door with a parcel, the inspector is not there to look inside it. For that you need a **security guard at the door**, which in this chapter is runtime validation with Zod.

## 15.1 What TypeScript is

> **The problem it solved:** By 2010, companies were building very large applications in JavaScript, such as Gmail, Google Maps and Microsoft's Office web apps. JavaScript had no way to say "this function takes a `User` and returns a `string`". In a large codebase, nobody could safely rename a field, editors could not offer reliable autocompletion, and many bugs (calling a method on `undefined`, passing arguments in the wrong order) were only found by users. Microsoft released **TypeScript** in October 2012. Its lead designer was **Anders Hejlsberg**, who had earlier created Turbo Pascal, Delphi and C#. The key decision was that TypeScript is a **superset** of JavaScript: every valid JavaScript program is already a valid TypeScript program, and TypeScript only adds type syntax that is removed again before the code runs. Version 1.0 arrived in 2014. Version 2.0 (2016) added `strictNullChecks`, which made `null` and `undefined` separate types and removed a whole class of crashes. Google's Angular 2 adopted TypeScript in 2016, and over the following years React, Vue, Node.js frameworks and most popular libraries followed. In March 2025 Microsoft announced a port of the compiler from TypeScript to Go, and it shipped as **TypeScript 7.0** on 8 July 2026, with full builds typically 8 to 12 times faster and the same type-checking rules as TypeScript 6.

### A superset of JavaScript

"Superset" means TypeScript contains all of JavaScript plus extra syntax. You can rename `app.js` to `app.ts` and it still works. Then you add types where they help:

```typescript
// JavaScript is already valid TypeScript
function greet(name) {
  return "Salam, " + name;
}

// The same function with a type annotation on the parameter and the return value
function greetTyped(name: string): string {
  return "Salam, " + name;
}

greetTyped("Ayesha");  // fine
greetTyped(42);        // error TS2345: Argument of type 'number' is not assignable
                       // to parameter of type 'string'.
```

The first version compiles too. Under `strict` mode TypeScript complains that `name` "implicitly has an 'any' type" (error TS7006), which is its way of asking you to say what `name` is.

### Types are erased

The single most important fact about TypeScript: **types do not exist at runtime**. The compiler checks them, then deletes them. Here is what `tsc` produces from `greetTyped`:

```javascript
// Output JavaScript: the ": string" annotations are simply gone
function greetTyped(name) {
  return "Salam, " + name;
}
```

This has three consequences you must keep in mind for the rest of your career:

1. You cannot ask "is this value a `User`?" at runtime using the `User` type, because the type is gone. You can only check things JavaScript can see, such as `typeof x === "string"`.
2. Data that enters your program from outside (an HTTP body, a JSON file, `localStorage`, an environment variable, an OpenAI response) is **not checked** by TypeScript, whatever type you write on it.
3. TypeScript has almost no runtime cost. The output is plain JavaScript, close to what you would have written by hand.

> **Key idea:** TypeScript checks your code, not your data. It proves that your functions are used consistently with each other. It cannot prove that the JSON a client sends matches your types. That is the job of runtime validation (section 15.23).

### Structural typing

TypeScript compares types by their **shape**, not by their name. If two types have the same properties, they are compatible, even if they were declared separately. This is called **structural typing** (sometimes "duck typing at compile time": if it has the properties of a duck, it is a duck).

```typescript
interface Donor {
  name: string;
  bloodGroup: string;
}

interface Patient {
  name: string;
  bloodGroup: string;
}

const d: Donor = { name: "Bilal", bloodGroup: "O+" };
const p: Patient = d;   // fine: same shape, so TypeScript accepts it
```

> **Difference:** **Structural vs nominal typing.** In a **nominal** type system (Java, C#, Dart), a value is a `Donor` only if it was created as a `Donor` or from a class that declares it. In a **structural** type system (TypeScript), a value is a `Donor` if it has every property a `Donor` needs. Structural typing fits JavaScript, where objects are often created as plain literals `{ ... }` rather than from classes. The downside is that a `UserId` and an `OrderId`, both plain `string`, are interchangeable unless you add a trick called a **brand** (section 15.18).

### Gradual typing

TypeScript lets you add types gradually. A file can be fully typed, partly typed, or not typed at all, and you can tighten the rules with compiler flags as a project matures. This is why large companies were able to move million-line JavaScript codebases to TypeScript one file at a time.

> **In one line:** TypeScript is JavaScript plus a compile-time type checker that compares types by shape and then erases them, leaving plain JavaScript to run.

> **From the past:** TypeScript was not the only attempt to add types to JavaScript. In 2014 Facebook released **Flow**, a type checker with a very similar goal, and for a few years React itself and many Facebook projects were typed with Flow. Both tools added type annotations on top of JavaScript, so the contest was decided by tooling and community rather than by the idea. TypeScript won on editor support, ready-made type definitions for popular libraries and steady releases. Over time, well-known projects such as Jest moved their own code from Flow to TypeScript. The lesson for you: when two tools do the same job, the one with better editor support and a larger ecosystem usually wins, so weigh those things when you choose a tool.

## 15.2 Setting up and running TypeScript

### Installing the compiler

TypeScript is an npm package. Install it **per project** as a development dependency, so every developer and every CI machine uses the same version from the lock file.

```bash
mkdir ts-playground && cd ts-playground
npm init -y                       # creates package.json
npm pkg set type=module           # use ES modules ("type": "module")
npm install -D typescript @types/node
npx tsc --version                 # Version 7.0.2 (or newer)
npx tsc --init                    # writes a commented tsconfig.json
```

`@types/node` contains the type descriptions of Node.js itself (`process`, `fs`, `Buffer`). Section 15.21 explains `@types` packages.

> **Note:** TypeScript 7.0 does not yet ship a programmatic API for other tools. Tools that import the compiler as a library, such as `typescript-eslint` and the Vue and Svelte editor plugins, still run on TypeScript 6. The TypeScript team publishes a compatibility package, `@typescript/typescript6`, so a project can use TypeScript 7's fast `tsc` on the command line and TypeScript 6 for those tools. Your editor and the type rules are the same in both, so everything in this chapter applies to both versions.

### A minimal project

```text
ts-playground/
├── package.json         "type": "module", scripts
├── tsconfig.json        compiler settings
├── src/
│   ├── index.ts         entry point
│   └── donors.ts        a module imported by index.ts
└── dist/                compiled JavaScript (created by tsc, git-ignored)
```

A small `tsconfig.json` for a Node.js project:

```json
{
  "compilerOptions": {
    "target": "es2024",
    "module": "nodenext",
    "rootDir": "./src",
    "outDir": "./dist",
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "rewriteRelativeImportExtensions": true,
    "sourceMap": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

| Field | Meaning |
|---|---|
| `target` | Which JavaScript version to write. `es2024` keeps modern syntax as it is. |
| `module` | `nodenext` means "follow Node.js's own module rules", including full file extensions in imports |
| `rootDir` / `outDir` | `src/index.ts` is compiled to `dist/index.js` |
| `types` | Load the global types of Node.js. Since TypeScript 6 this list is empty by default. |
| `strict` | Turn on the whole family of strict checks (section 15.22) |
| `noUncheckedIndexedAccess` | `arr[i]` has type `T \| undefined`, because the index may be out of range |
| `verbatimModuleSyntax` | Type-only imports must be written `import type`, so they are removed reliably |
| `rewriteRelativeImportExtensions` | Lets you import `./donors.ts`; `tsc` rewrites it to `./donors.js` in the output |
| `sourceMap` | Stack traces and the debugger show your `.ts` lines, not the `.js` lines |
| `skipLibCheck` | Do not type-check the `.d.ts` files inside `node_modules` |

Chapter 8 covers every other option. Now two source files:

```typescript
// src/donors.ts
export interface Donor {
  id: number;
  name: string;
  bloodGroup: string;
}

export function describe(donor: Donor): string {
  return `${donor.name} (${donor.bloodGroup})`;
}
```

```typescript
// src/index.ts
import { describe, type Donor } from "./donors.ts";   // the real file name, extension included

const donor: Donor = { id: 1, name: "Hina", bloodGroup: "B+" };
console.log(describe(donor));
```

> **Common mistake:** Writing `import { describe } from "./donors"` without an extension under `"module": "nodenext"`. Node.js ES modules need the full file name, so TypeScript reports error TS2835. There are two correct styles. Projects compiled only by `tsc` traditionally write `./donors.js`, the name of the file that will exist after compiling; many libraries do this. Projects that also run `.ts` files directly with Node.js must write `./donors.ts`, because Node.js loads the `.ts` file itself, and they set `rewriteRelativeImportExtensions` so `tsc` still outputs `./donors.js`. Pick one style per project. In Next.js and Vite projects (`"moduleResolution": "bundler"`), extensions are optional because the bundler resolves them.

### Four ways to run TypeScript

| Command | What it does | When to use it |
|---|---|---|
| `npx tsc` then `node dist/index.js` | Type-checks, writes `.js` files, then Node.js runs them | Production builds of a Node.js app or library |
| `npx tsc --noEmit` | Type-checks only, writes nothing | CI and the `typecheck` script; Next.js and Vite projects |
| `node src/index.ts` | Node.js removes the types itself and runs the file, **without type-checking** | Scripts and quick experiments on recent Node.js (Node 24 does this by default) |
| `npx tsx src/index.ts` | The `tsx` package compiles in memory with esbuild, **without type-checking** | Development servers and scripts, including code Node.js cannot strip (enums) |

```bash
npx tsc                  # compile src/ to dist/
node dist/index.js       # Hina (B+)

node src/index.ts        # Hina (B+)  ← Node.js strips the types on the fly
npx tsc -w               # watch mode: re-check on every save
```

> **Difference:** **Type-checking vs transpiling.** **Type-checking** means reading all your files together and proving the types are consistent; only `tsc` (and your editor, which runs the same checker) does this. **Transpiling** means turning one `.ts` file into `.js` by deleting the types; Node.js, `tsx`, esbuild, SWC and Next.js all do this, and they do it file by file without checking anything. A project that only transpiles will happily run code full of type errors. This is why every project needs a `"typecheck": "tsc --noEmit"` script, and why CI must run it.

### Erasable syntax only

When Node.js runs a `.ts` file directly, it simply replaces the type annotations with spaces. That only works for syntax that can be **erased** without changing what the code does. A few older TypeScript features generate real JavaScript code, so they cannot be erased:

```typescript
// Node.js cannot run this file directly:
enum Role { Admin, Donor }       // an enum creates a real object at runtime
console.log(Role.Admin);
// node role.ts → SyntaxError ... code: 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX'
```

The non-erasable features are `enum`, `namespace` with code inside, constructor **parameter properties** (`constructor(private repo: Repo)`) and the old `import x = require("...")` syntax. If your code must run under Node's type stripping, turn on `"erasableSyntaxOnly": true` in `tsconfig.json` and `tsc` reports those features as errors. NestJS projects use parameter properties everywhere and compile with `tsc` or SWC, so they do not set this flag.

> **Tip:** Keep the TypeScript Playground (typescriptlang.org/play) open while you learn. You type on the left, see the JavaScript output on the right, and hover over any name to see its type. Most examples in this chapter can be pasted straight into it.

> **In one line:** Install TypeScript per project, type-check with `tsc --noEmit`, and remember that every tool except `tsc` only strips types without checking them.

> **From the past:** In 2018 the Babel team released **Babel 7**, which could compile TypeScript for the first time. The TypeScript and Babel teams worked together on it. Babel's approach was simple: delete the types from each file and do no type-checking at all. This let projects that already used Babel add TypeScript without changing their build, and it set the pattern that esbuild, SWC and Node.js follow today. It also created a common trap: teams saw their app build and run and assumed the types were correct. The lesson for you: a successful build only proves the types were removed, so always run `tsc --noEmit` as a separate step.

## 15.3 Type annotations and inference

### Annotations

A **type annotation** is a colon followed by a type, written after a variable, parameter or before a function body:

```typescript
let city: string = "Gujrat";
const age: number = 24;
let isAvailable: boolean = true;

function kmToMetres(km: number): number {   // parameter type, then return type
  return km * 1000;
}
```

### Inference

You rarely need to write all of these. TypeScript **infers** (works out) a type from the value:

```typescript
let city = "Gujrat";        // inferred: string
const age = 24;             // inferred: 24 (a literal type, because a const never changes)
const donors = ["Ali", "Sara"];   // inferred: string[]

function kmToMetres(km: number) {
  return km * 1000;         // return type inferred: number
}

city = 42;   // error TS2322: Type 'number' is not assignable to type 'string'.
```

Hover over any name in VS Code to see what TypeScript inferred.

### Widening: why `let` and `const` infer differently

```typescript
const status = "pending";   // type: "pending"   (it can never be anything else)
let state = "pending";      // type: string      (you might assign "done" later)
```

With `const`, the value can never change, so TypeScript gives it the narrowest possible type, the **literal type** `"pending"`. With `let`, TypeScript **widens** it to `string`, because you might reassign it. Section 15.8 explains literal types.

### Contextual typing

Inference also works backwards, from where a value is used. In the callback below, you did not annotate `d`, but TypeScript knows the array holds `Donor` objects, so it knows `d` is a `Donor`:

```typescript
interface Donor { name: string; age: number }
const donors: Donor[] = [{ name: "Ali", age: 30 }, { name: "Sara", age: 22 }];

const names = donors.map((d) => d.name);     // d: Donor, names: string[]

window.addEventListener("click", (e) => {
  console.log(e.clientX);                    // e: MouseEvent, inferred from "click"
});
```

This is called **contextual typing**: the context (the `map` signature, the `"click"` event name) supplies the type.

### When to annotate

| Situation | Annotate? | Why |
|---|---|---|
| Local variables with a value | No | Inference is exact and less noisy |
| Function parameters | **Yes** | TypeScript cannot guess what callers will pass |
| Return types of exported functions | Usually yes | Documents the contract; a mistake inside the function is reported inside it, not at every caller |
| Empty arrays and `null` starting values | **Yes** | `const list = []` and `let user = null` cannot be inferred usefully |
| Callback parameters | No | Contextual typing fills them in |

```typescript
const pending: string[] = [];            // without the annotation, pushes are not checked well
let current: Donor | null = null;        // will hold a Donor later
```

> **Tip:** A good rule used in many teams: annotate at the **boundaries** (function parameters, exported return types, class fields, data from outside) and let TypeScript infer everything inside.

> **In one line:** Annotate parameters and boundaries, let inference handle the rest, and remember that `const` gives literal types while `let` widens them.

> **Looking ahead:** In 2022 a group including members of the TypeScript team proposed to TC39, the committee that designs JavaScript, that JavaScript itself should accept type annotations and simply ignore them, an idea often called "types as comments". The proposal is still at an early stage and may change a lot or never be accepted. Node.js type stripping already works in a similar way, by treating annotations as text to skip. If something like this becomes part of JavaScript, expect simple TypeScript files to run in browsers and servers with no build step, while `tsc` stays the tool that checks them. What to learn now: the difference between erasable syntax and features that generate code, because only erasable syntax would fit that future.

## 15.4 Primitive types and the special types

### The primitive types

These match JavaScript's primitive values from Chapter 14:

| Type | Values | Example |
|---|---|---|
| `string` | Text | `"O+"`, `` `Hello ${name}` `` |
| `number` | All numbers: integers and decimals (64-bit floating point) | `24`, `31.5`, `NaN` |
| `bigint` | Whole numbers of any size | `9007199254740993n` |
| `boolean` | `true` or `false` | `true` |
| `symbol` | Unique identifiers | `Symbol("id")` |
| `null` | "Intentionally empty" | `null` |
| `undefined` | "Not set" | `undefined` |

> **Common mistake:** Writing `String`, `Number` or `Boolean` with a capital letter. Those are the JavaScript **wrapper objects**, not the primitive types. `let name: String` compiles but is wrong. Always use lower-case `string`, `number` and `boolean`.

TypeScript also has `object` (any non-primitive value) and the literal `{}` type, which means "any value except `null` and `undefined`", not "an empty object". Avoid both in your own code; describe the actual shape instead.

### `void`

`void` is the return type of a function that does not return a useful value:

```typescript
function logDonation(id: number): void {
  console.log(`Donation ${id} recorded`);
}
```

### `any`: switching the checker off

`any` means "do not check this value at all". Every operation on an `any` is allowed, and an `any` can be assigned to anything:

```typescript
let data: any = JSON.parse('{"name":"Ali"}');
data.name.toUpperCase();      // allowed
data.foo.bar.baz();           // also allowed, crashes at runtime
const n: number = data;       // allowed: any silently becomes a number
```

`any` also spreads. Anything you compute from an `any` is usually `any` too, so one `any` at the edge of a program can turn off checking deep inside it.

> **Warning:** Several built-in functions return `any`: `JSON.parse`, `response.json()` from `fetch`, and anything read from `localStorage` and then parsed. Values from them flow into your program completely unchecked. Treat their result as `unknown` and validate it.

### `unknown`: the safe version of `any`

`unknown` means "this could be anything, so prove what it is before you use it". You can assign anything **to** an `unknown`, but you cannot do anything **with** it until you narrow it:

```typescript
let input: unknown = JSON.parse('{"name":"Ali"}');

input.name;                   // error TS18046: 'input' is of type 'unknown'.

if (typeof input === "object" && input !== null && "name" in input) {
  console.log(input.name);    // fine: TypeScript now knows input has a 'name'
}
```

`catch` blocks give you an `unknown` error under `strict` (the `useUnknownInCatchVariables` flag), because JavaScript lets you `throw` anything, even a string:

```typescript
try {
  await fetch("https://api.bloodbridge.pk/donors");
} catch (err) {               // err: unknown
  if (err instanceof Error) {
    console.error(err.message);
  } else {
    console.error("Unknown error", err);
  }
}
```

### `never`: the type with no values

`never` is the type of something that **cannot happen**. A function that always throws, or loops forever, returns `never`:

```typescript
function fail(message: string): never {
  throw new Error(message);
}
```

`never` also appears when TypeScript has ruled out every possibility. After you have handled every case of a union, the remaining type is `never`. Section 15.9 uses this to make the compiler warn you when you forget a case.

> **Difference:** **`any` vs `unknown` vs `never`.** `any` accepts every value and allows every operation: the checker is off. `unknown` accepts every value but allows no operation until you check what it is: the checker is on and asks for proof. `never` accepts **no** value at all: it marks code that cannot be reached or a case that cannot exist. In set terms, `unknown` is the set of all values, `never` is the empty set, and `any` is outside the system.

> **Difference:** **`void` vs `undefined` vs `never` as return types.** `void` says "ignore what this returns". `undefined` says "this returns the value `undefined`", and the function must actually return it. `never` says "this function never returns at all", because it throws or loops forever.

> **Remember:** Use `unknown` for values you have not checked yet, `never` for impossible cases, and `any` almost never. Many teams turn on the ESLint rule `@typescript-eslint/no-explicit-any` to enforce this.

> **In one line:** `any` turns checking off, `unknown` keeps it on and demands proof, and `never` is the empty type of impossible values.

> **From the past:** For its first six years TypeScript had only `any` for "a value we know nothing about". The `unknown` type arrived in **TypeScript 3.0** in 2018, as a safe partner to `any`: you can store anything in it, but you must check it before you use it. Later, TypeScript 4.4 (2021) added the flag `useUnknownInCatchVariables`, which is part of `strict` and makes the error in a `catch` block `unknown` instead of `any`. Many existing codebases saw new errors when they turned it on, because their code had assumed every thrown value was an `Error`. The lesson for you: anything that crosses a boundary (JSON, a thrown value, user input) should start as `unknown`, so the compiler forces you to check it.

## 15.5 Arrays and tuples

### Arrays

There are two equivalent ways to write an array type:

```typescript
const groups: string[] = ["A+", "O-"];
const ages: Array<number> = [21, 34, 40];   // the generic form, same meaning
```

Most code uses `string[]`. The generic form reads better for complex element types, such as `Array<string | null>`.

With `noUncheckedIndexedAccess` turned on, reading by index gives `T | undefined`, because the index may be outside the array:

```typescript
const first = ages[0];          // number | undefined
console.log(first.toFixed(1));  // error TS18048: 'first' is possibly 'undefined'.
console.log((first ?? 0).toFixed(1));   // fine
```

### Readonly arrays

A `readonly` array has no `push`, `pop`, `splice` or other mutating methods. Use it for function parameters you promise not to change, and for React state you must not mutate (Chapter 16).

```typescript
function totalUnits(units: readonly number[]): number {
  units.push(1);               // error TS2339: Property 'push' does not exist
                               // on type 'readonly number[]'.
  return units.reduce((sum, u) => sum + u, 0);
}
```

`ReadonlyArray<number>` is the same type written generically.

### Tuples

A **tuple** is an array with a fixed length where each position has its own type. Use tuples for small groups of values where the position has a meaning, such as coordinates:

```typescript
type LatLng = [number, number];            // [latitude, longitude]
const gujrat: LatLng = [32.5731, 74.1005];
const bad: LatLng = [32.57];               // error TS2322: Type '[number]' is not
                                           // assignable to type 'LatLng'. Source has
                                           // 1 element(s) but target requires 2.

// Named tuple elements: the names appear in editor hints, nothing else changes
type Reading = [deviceId: string, lat: number, lng: number, speedKmh?: number];
const r: Reading = ["NOX-17", 32.57, 74.1];   // speedKmh is optional
```

React's `useState` returns a tuple, which is why you can name the two parts anything you like:

```typescript
const [count, setCount] = useState(0);   // [number, Dispatch<SetStateAction<number>>]
```

> **Difference:** **Array vs tuple.** An array (`number[]`) has any number of elements, all of the same type. A tuple (`[number, number]`) has a fixed number of elements, and each position can have a different type. If the positions have meanings that a reader must remember, and there are more than two or three, use an object with named properties instead: `{ lat: number; lng: number }` is clearer than `[number, number]`.

> **In one line:** Arrays are lists of one type, tuples are fixed-length rows with a type per position, and `readonly` removes every mutating method.

## 15.6 Object types

### Describing a shape

An **object type** lists properties and their types:

```typescript
const donor: { name: string; bloodGroup: string; age: number } = {
  name: "Ayesha",
  bloodGroup: "AB+",
  age: 27,
};
```

Writing the shape inline every time is tiring, so you usually give it a name with `type` or `interface` (section 15.7):

```typescript
interface Donor {
  id: string;
  name: string;
  bloodGroup: string;
  age: number;
}
```

### Optional properties

A `?` after the name makes a property optional. Its type then includes `undefined`, and TypeScript makes you check before you use it:

```typescript
interface Donor {
  id: string;
  name: string;
  phone?: string;              // may be missing
  lastDonationAt?: Date;
}

function daysSinceDonation(d: Donor): number | null {
  if (!d.lastDonationAt) return null;          // handle the missing case first
  const ms = Date.now() - d.lastDonationAt.getTime();
  return Math.floor(ms / 86_400_000);          // 86,400,000 ms in a day
}
```

> **Difference:** **`phone?: string` vs `phone: string | undefined`.** With `?`, the property may be **left out** of the object entirely. With `| undefined`, the property must be **present**, though its value may be `undefined`. `{ id, name }` satisfies the first but not the second. With the `exactOptionalPropertyTypes` flag on, `phone?: string` also forbids writing `phone: undefined` explicitly, which matters for update APIs where "missing" means "do not change" and `undefined` might be sent by mistake.

### Readonly properties

`readonly` stops a property being reassigned after the object is created:

```typescript
interface Donation {
  readonly id: string;
  readonly createdAt: Date;
  units: number;
}

const d: Donation = { id: "dn_1", createdAt: new Date(), units: 1 };
d.units = 2;            // fine
d.id = "dn_2";          // error TS2540: Cannot assign to 'id' because it is a
                        // read-only property.
```

`readonly` is **shallow** and **compile-time only**. `d.createdAt.setFullYear(2000)` is still allowed, because the `Date` object itself is not read-only, and nothing stops plain JavaScript from changing the property at runtime. For deep immutability at runtime, use `Object.freeze` (also shallow) or immutable update patterns (Chapter 14).

### Index signatures and `Record`

When you do not know the property names in advance, but every value has the same type, use an **index signature**:

```typescript
interface StockByMedicine {
  [medicineName: string]: number;      // any string key, number values
}

const stock: StockByMedicine = { Panadol: 120, Augmentin: 8 };
stock["Brufen"] = 40;
```

The built-in `Record<K, V>` type says the same thing more briefly, and also works with a fixed set of keys:

```typescript
type Stock = Record<string, number>;

type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
const unitsInBank: Record<BloodGroup, number> = {
  "A+": 4, "A-": 1, "B+": 6, "B-": 0, "AB+": 2, "AB-": 0, "O+": 9, "O-": 3,
};   // leave one group out and TypeScript reports the missing key
```

> **Tip:** For a dictionary whose keys come from users or the network, a JavaScript `Map<string, number>` is often better than an object. It has no inherited keys such as `toString`, keeps insertion order, and its `get` method already returns `number | undefined`.

### Excess property checks

Structural typing normally allows extra properties. But when you write an object **literal** directly where a type is expected, TypeScript checks for extra properties, because an unknown property in a fresh literal is almost always a typo:

```typescript
interface SearchQuery { bloodGroup: string; radiusKm: number }

const q: SearchQuery = { bloodGroup: "O-", radiusKm: 10, radiusKM: 5 };
// error TS2561: Object literal may only specify known properties, but 'radiusKM'
// does not exist in type 'SearchQuery'. Did you mean to write 'radiusKm'?

const raw = { bloodGroup: "O-", radiusKm: 10, page: 2 };
const q2: SearchQuery = raw;   // fine: not a fresh literal, extra 'page' is allowed
```

> **Common mistake:** Assuming that because `q2` has type `SearchQuery`, it has **only** the `SearchQuery` properties. It still carries `page` at runtime. If you pass such an object to `prisma.donor.create({ data: q2 })`, the extra property reaches Prisma. Copy the fields you want explicitly, or validate with a Zod schema, which strips unknown keys by default.

> **In one line:** Object types describe shapes; `?` marks properties that may be missing, `readonly` blocks reassignment at compile time, and `Record` describes dictionaries.

## 15.7 `type` vs `interface`

There are two ways to name a type. Both are used everywhere, so you need to read both.

```typescript
// A type alias: gives a name to any type
type DonorT = {
  id: string;
  name: string;
};

// An interface: names an object shape
interface DonorI {
  id: string;
  name: string;
}
```

For a plain object shape, these behave the same. The differences appear at the edges.

### Only `type` can name non-object types

```typescript
type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";  // a union
type LatLng = [number, number];                                             // a tuple
type Handler = (req: Request) => Promise<Response>;                         // a function
type Id = string;                                                           // an alias
```

An `interface` can only describe objects (including functions and classes, written as object shapes).

### Extending

```typescript
interface User { id: string; email: string }
interface Donor extends User { bloodGroup: string }      // interface inheritance

type UserT = { id: string; email: string };
type DonorT = UserT & { bloodGroup: string };            // intersection (section 15.8)
```

Both give the same result here. When the two sides conflict, `extends` reports an error immediately at the declaration, while `&` quietly produces a property of type `never`, which is harder to debug.

### Declaration merging

Two `interface` declarations with the same name in the same scope **merge** into one. Two `type` declarations with the same name are an error.

```typescript
interface Settings { theme: "dark" | "light" }
interface Settings { language: "en" | "ur" }

const s: Settings = { theme: "dark", language: "ur" };   // both properties required
```

This sounds odd, but libraries rely on it. It is how you add a `user` property to Express's `Request` type, or add your own fields to a library's interface (section 15.21).

| Feature | `type` | `interface` |
|---|---|---|
| Object shapes | Yes | Yes |
| Unions, tuples, primitives, mapped and conditional types | Yes | No |
| Extend another type | `&` | `extends` (clearer errors) |
| Declaration merging | No (duplicate name error) | Yes |
| Implemented by a class | Yes, if it is an object type | Yes |
| Error messages show the name | Sometimes expanded | Always by name |

> **Difference:** **`type` vs `interface`.** An `interface` names an object shape, can be extended with `extends` and can be reopened by declaration merging. A `type` alias can name **any** type, including unions, tuples and computed types, but cannot be reopened. Use `interface` for object shapes that others may extend (public library APIs, NestJS and Express augmentation), and `type` for unions, function types and anything computed. Inside one project, pick one style for plain objects and stay consistent; both are professional.

> **In one line:** `interface` is for extendable object shapes, `type` is for everything, and the only real behavioural differences are merging and what each can describe.

## 15.8 Union, intersection and literal types

### Union types: "one of these"

A **union** type, written with `|`, means a value can be any one of several types:

```typescript
type Id = string | number;

function findDonor(id: Id) {
  // Here id is string | number: you may only use what BOTH types support
  console.log(id.toString());     // fine: both have toString
  console.log(id.toUpperCase());  // error TS2339: Property 'toUpperCase' does not
                                  // exist on type 'Id'. Property 'toUpperCase'
                                  // does not exist on type 'number'.
}
```

To use something only one member has, you must first **narrow** the union (section 15.9).

### Literal types: exact values

A **literal type** is a type with exactly one value: `"O+"`, `42`, `true`. Alone they are not very useful. Combined in a union, they describe a closed set of allowed values, which is one of TypeScript's best features:

```typescript
type RequestStatus = "open" | "matched" | "fulfilled" | "cancelled";

function setStatus(status: RequestStatus) { /* ... */ }

setStatus("matched");      // fine
setStatus("Matched");      // error TS2345: Argument of type '"Matched"' is not
                           // assignable to parameter of type 'RequestStatus'.
```

Your editor also autocompletes the four allowed strings.

> **Real-world example:** In BloodBridge, a blood request moves through `"open"`, `"matched"`, `"fulfilled"` and `"cancelled"`. The Prisma schema declares the same values as a database enum, and Prisma generates exactly this union type for the `status` field. A typo like `"fulfiled"` in a NestJS service is now a compile error instead of a request that silently never closes.

### Intersection types: "all of these"

An **intersection** type, written with `&`, combines several types into one that has **all** their properties:

```typescript
type Timestamps = { createdAt: Date; updatedAt: Date };
type SoftDelete = { deletedAt: Date | null };

type DonorRecord = { id: string; name: string } & Timestamps & SoftDelete;

const rec: DonorRecord = {
  id: "d_1", name: "Ali",
  createdAt: new Date(), updatedAt: new Date(), deletedAt: null,
};
```

If two parts of an intersection give the same property incompatible types, the result is `never`, because no value can be both:

```typescript
type Impossible = { id: string } & { id: number };   // id: never
```

> **Difference:** **Union `A | B` vs intersection `A & B`.** A value of type `A | B` is **either** an `A` **or** a `B`, so you can only use what they have in common until you check which it is. A value of type `A & B` is **both** at once, so it has every property of both. The names feel backwards to many people: a union of object types gives you **fewer** usable properties, an intersection gives you **more**. Think in values, not properties: the union allows more values, the intersection allows fewer.

> **In one line:** `|` means "one of these", `&` means "all of these at once", and unions of literal types describe closed sets of allowed values.

## 15.9 Narrowing

**Narrowing** is how TypeScript turns a wide type, such as `string | number` or `unknown`, into a narrower one inside a block of code. You write ordinary JavaScript checks, and the compiler follows them. This is called **control-flow analysis**: TypeScript reads your `if`, `return`, `switch` and `throw` statements and works out which types are still possible at each line.

> **Analogy:** The building inspector cannot see the parcel at the door, but she can read the guard's checklist. If the guard's code says "if the parcel is a letter, put it in the letterbox", then inside that branch the inspector knows it is a letter.

### `typeof`

```typescript
function formatId(id: string | number): string {
  if (typeof id === "number") {
    return id.toFixed(0);           // id: number
  }
  return id.toUpperCase();          // id: string (the number case returned above)
}
```

`typeof` can test for `"string"`, `"number"`, `"bigint"`, `"boolean"`, `"symbol"`, `"undefined"`, `"function"` and `"object"`. Remember from Chapter 14 that `typeof null === "object"`, so a check for `"object"` still leaves `null` possible.

### Truthiness and equality

```typescript
function greet(name?: string | null) {
  if (name) {
    console.log(`Salam, ${name}`);  // name: string
  }
}

function sameDonor(a: string | number, b: string | boolean) {
  if (a === b) {
    console.log(a.toLowerCase());   // both must be string here: the only shared type
  }
}
```

> **Common mistake:** Using a truthiness check on numbers or strings where `0` or `""` are valid values. `if (units)` treats `0` units as "missing". Check for the missing case exactly: `if (units !== undefined)` or `units ?? defaultUnits`.

### `in`

The `in` operator checks whether a property exists, and narrows to the union members that have it:

```typescript
type SmsAlert = { phone: string; text: string };
type PushAlert = { fcmToken: string; title: string; body: string };

function send(alert: SmsAlert | PushAlert) {
  if ("fcmToken" in alert) {
    console.log(`Push to ${alert.fcmToken}: ${alert.title}`);   // PushAlert
  } else {
    console.log(`SMS to ${alert.phone}: ${alert.text}`);        // SmsAlert
  }
}
```

### `instanceof`

`instanceof` checks whether an object was created by a class, and narrows to that class:

```typescript
class NotFoundError extends Error {}
class ValidationError extends Error {
  constructor(public readonly fields: string[]) { super("Invalid input"); }
}

function toStatus(err: unknown): number {
  if (err instanceof ValidationError) return 400;   // err: ValidationError
  if (err instanceof NotFoundError) return 404;
  return 500;
}
```

`instanceof` only works with classes (things that exist at runtime). You cannot write `x instanceof Donor` when `Donor` is an `interface`, because interfaces are erased.

### Discriminated unions

The most useful pattern in this section. Give every member of a union a common property with a different **literal** value, called the **discriminant** (or tag). Checking that one property narrows the whole object:

```typescript
type DeviceEvent =
  | { type: "location"; deviceId: string; lat: number; lng: number }
  | { type: "alert"; deviceId: string; level: "low" | "high"; message: string }
  | { type: "lock"; deviceId: string; lockedBy: string };

function handle(event: DeviceEvent): string {
  switch (event.type) {
    case "location":
      return `${event.deviceId} at ${event.lat},${event.lng}`;   // has lat and lng
    case "alert":
      return `${event.level.toUpperCase()}: ${event.message}`;   // has level and message
    case "lock":
      return `Locked by ${event.lockedBy}`;
  }
}
```

> **Real-world example:** In NOX, every Socket.IO message from a device is one of a few kinds: a GPS location, an alert or a lock/unlock confirmation. Modelling them as one `DeviceEvent` discriminated union means the NestJS gateway, the Flutter app's Dart model (with a sealed class, Chapter 18) and the admin dashboard all agree on the exact shape of each kind. Inside each `case`, TypeScript knows exactly which fields exist, so `event.lat` in the `"alert"` branch is a compile error.

### Exhaustiveness checking with `never`

What happens when someone adds a fourth event type, `"unlock"`, and forgets to update `handle`? Add a `default` branch that assigns the remaining value to `never`. If every case is handled, the remaining type **is** `never` and this compiles. If a case is missing, the remaining type is that case, and the assignment fails:

```typescript
function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}

function handle2(event: DeviceEvent): string {
  switch (event.type) {
    case "location": return "moved";
    case "alert":    return "alert";
    default:
      return assertNever(event);
      // After adding { type: "unlock"; ... } to DeviceEvent and no case for it:
      // error TS2345: Argument of type '{ type: "unlock"; ... }' is not assignable
      // to parameter of type 'never'.
  }
}
```

Here the `"lock"` case is missing too, so this version already fails to compile with a message naming the `lock` object. That is the point: the compiler lists every case you forgot.

### Type predicates: writing your own guards

A **type guard** is a function that returns `boolean` and tells TypeScript what a `true` result means. Its return type is a **type predicate**, written `value is Type`:

```typescript
interface Donor { id: string; name: string; bloodGroup: string }

function isDonor(value: unknown): value is Donor {
  return (
    typeof value === "object" && value !== null &&
    "id" in value && typeof value.id === "string" &&
    "name" in value && typeof value.name === "string" &&
    "bloodGroup" in value && typeof value.bloodGroup === "string"
  );
}

const data: unknown = JSON.parse('{"id":"d1","name":"Ali","bloodGroup":"O+"}');
if (isDonor(data)) {
  console.log(data.bloodGroup);   // data: Donor
}
```

> **Warning:** TypeScript **trusts** your type predicate completely. If `isDonor` forgot to check `bloodGroup`, TypeScript would still treat the value as a full `Donor`, and the bug would appear later as `undefined`. Hand-written guards are fine for small shapes. For real API data, use a schema library such as Zod (section 15.23), which builds the check and the type from one definition so they cannot disagree.

Since TypeScript 5.5, simple arrow functions get an **inferred type predicate**, so filtering out missing values narrows the array automatically:

```typescript
const phones = ["0300-1234567", undefined, "0321-7654321"];
const valid = phones.filter((p) => p !== undefined);   // string[], not (string | undefined)[]
```

### Assertion functions

An **assertion function** throws if a condition is false, and tells TypeScript that the condition is true on every line after the call. Its return type uses `asserts`:

```typescript
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertIsDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value === undefined || value === null) throw new Error(`${name} is missing`);
}

const url = process.env.DATABASE_URL;   // string | undefined
assertIsDefined(url, "DATABASE_URL");
console.log(url.startsWith("postgresql://"));   // url: string from here on
```

> **Difference:** **Type predicate vs assertion function.** A type predicate (`value is Donor`) returns `true` or `false`, and narrows only inside the `if` that tests it. An assertion function (`asserts value is Donor`) returns nothing and **throws** on failure, so it narrows everything after the call. Use predicates when both outcomes are normal (filtering a list), and assertions when failure means the program cannot continue (a missing environment variable at start-up).

> **In one line:** Narrowing is TypeScript following your runtime checks; discriminated unions plus a `never` check give you compile-time proof that every case is handled.

> **From the past:** In 2009, at the QCon conference in London, the computer scientist **Tony Hoare** gave a talk in which he called his invention of the null reference, in the ALGOL W language in 1965, his "billion-dollar mistake". His point was that letting any reference be null makes every use of it a possible crash, and decades of bugs had followed. Modern languages answered by making "may be missing" part of the type: Kotlin, Swift, Rust and Dart's null safety all do this. TypeScript's narrowing is the same idea applied to JavaScript, where you prove a value is present before you use it. The lesson for you: when the compiler asks you to handle `undefined`, it is pointing at a real crash that has not happened yet.

## 15.10 Functions

### Parameters, optional and default values

```typescript
function findDonors(
  bloodGroup: string,
  radiusKm: number = 10,          // default value: the type is inferred as number
  city?: string,                  // optional: string | undefined
): string {
  return `${bloodGroup} within ${radiusKm} km${city ? ` of ${city}` : ""}`;
}

findDonors("O-");                 // "O- within 10 km"
findDonors("O-", 5, "Lahore");
```

Optional parameters must come after required ones. For more than two or three parameters, use a single **options object**; it is easier to read at the call site and to extend later:

```typescript
interface SearchOptions {
  bloodGroup: string;
  radiusKm?: number;
  city?: string;
  availableOnly?: boolean;
}

function search({ bloodGroup, radiusKm = 10, availableOnly = true }: SearchOptions) {
  return { bloodGroup, radiusKm, availableOnly };
}

search({ bloodGroup: "B+", availableOnly: false });
```

### Rest parameters

```typescript
function sum(...values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}
sum(1, 2, 3);
```

### Function types

A function's type describes its parameters and return value. You use function types for callbacks and for variables that hold functions:

```typescript
type DistanceFn = (a: [number, number], b: [number, number]) => number;

const flatDistance: DistanceFn = (a, b) =>       // a and b are inferred
  Math.hypot(a[0] - b[0], a[1] - b[1]);

// A callback parameter
function onLocation(cb: (lat: number, lng: number) => void) {
  cb(32.57, 74.1);
}
```

> **Note:** A callback typed as returning `void` may still return a value; TypeScript simply ignores it. This is deliberate, so that `[1, 2].forEach((n) => list.push(n))` is allowed even though `push` returns a number.

### Overloads

Sometimes a function's return type depends on which arguments it gets. **Overloads** let you write several signatures for one implementation. Callers see only the overload signatures; the implementation signature is hidden and must be compatible with all of them:

```typescript
function parseCoord(input: string): [number, number];
function parseCoord(input: string[]): [number, number][];
function parseCoord(input: string | string[]): [number, number] | [number, number][] {
  const one = (s: string): [number, number] => {
    const [lat, lng] = s.split(",").map(Number);
    return [lat ?? NaN, lng ?? NaN];
  };
  return Array.isArray(input) ? input.map(one) : one(input);
}

const a = parseCoord("32.57,74.10");               // [number, number]
const b = parseCoord(["32.57,74.10", "31.52,74.35"]);  // [number, number][]
```

> **Tip:** Before writing overloads, try a union parameter or a generic (section 15.11). Overloads are best when the return type truly depends on the argument type, as above. They are verbose and their implementation is checked loosely, so do not reach for them first.

### Typing `this`

A function can declare the type of `this` as a fake first parameter. It is erased in the output:

```typescript
function onClick(this: HTMLButtonElement, e: MouseEvent) {
  this.disabled = true;   // this: HTMLButtonElement
}
document.querySelector("button")?.addEventListener("click", onClick);
```

> **In one line:** Type every parameter, prefer an options object for many parameters, and use overloads only when the return type depends on the argument type.

## 15.11 Generics in depth

> **The problem it solved:** Without generics, a function that works on "a list of anything" must either be written once per type (`firstString`, `firstNumber`) or use `any` and lose all checking. Generics, borrowed from languages such as Ada, C++ templates, Java and C#, let you write the function once with a **type parameter** that callers fill in. TypeScript has had generics since version 0.9 (2013), and they are what make libraries like Prisma, Zod and TanStack Query feel "magically" typed.

### Generic functions

A **type parameter** is a placeholder for a type, written in angle brackets. By convention it is a single capital letter such as `T` (for "type"), or a short name such as `TItem`:

```typescript
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

const g = first(["A+", "O-"]);        // T inferred as string → string | undefined
const n = first([21, 34]);            // T inferred as number → number | undefined
const d = first<number>([]);          // T given explicitly
```

The caller rarely writes `<string>`: TypeScript infers `T` from the arguments, exactly as it infers a variable's type from its value.

> **Analogy:** A generic function is a delivery box with a label holder. The box is the same whatever goes inside, but once you slide in a label ("medicines"), everyone who handles the box knows what it contains.

### Generic types and interfaces

```typescript
// The shape of every paginated response from the BloodBridge API
interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface Donor { id: string; name: string; bloodGroup: string }
interface BloodRequest { id: string; hospital: string; status: "open" | "matched" }

type DonorPage = Page<Donor>;            // items: Donor[]
type RequestPage = Page<BloodRequest>;   // items: BloodRequest[]

// A typed result: either success with data, or failure with an error
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };
```

`E = Error` is a **default type parameter**: `Result<Donor>` means `Result<Donor, Error>`.

### Constraints with `extends`

Sometimes the function needs to know **something** about `T`. A **constraint** limits which types are allowed:

```typescript
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

longest("Gujrat", "Lahore");   // fine: strings have length
longest([1, 2], [3]);          // fine: arrays have length
longest(10, 20);               // error TS2345: Argument of type 'number' is not
                               // assignable to parameter of type '{ length: number; }'.

// Every entity in the database has an id
function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}
```

The constraint lets you use `item.id` inside, and the result keeps the **full** type `T`, not just `{ id: string }`. That is the difference between a generic with a constraint and a plain parameter of type `{ id: string }`.

### `keyof` constraints: typed property access

Combining two type parameters, where the second must be a key of the first, gives a fully typed "get a property" function:

```typescript
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

const donors: Donor[] = [{ id: "1", name: "Ali", bloodGroup: "O+" }];
const groups = pluck(donors, "bloodGroup");   // string[]
pluck(donors, "phone");   // error TS2345: Argument of type '"phone"' is not assignable
                          // to parameter of type 'keyof Donor'.
```

`keyof T` and `T[K]` are explained in section 15.12.

### Generic classes

```typescript
class TtlCache<V> {
  private store = new Map<string, { value: V; expiresAt: number }>();

  constructor(private readonly ttlMs: number) {}

  set(key: string, value: V): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  get(key: string): V | undefined {
    const hit = this.store.get(key);
    if (!hit || hit.expiresAt < Date.now()) return undefined;
    return hit.value;
  }
}

const nearbyCache = new TtlCache<Donor[]>(60_000);   // one minute
nearbyCache.set("O-:32.57:74.10", donors);
```

### Generic `fetch` helpers and the lie they can tell

A very common helper in Next.js and React Native code:

```typescript
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;   // trust me, it is a T
}

const page = await getJson<Page<Donor>>("/api/donors?group=O-");
```

> **Common mistake:** Believing that `getJson<Page<Donor>>` checks the response. It does not. The `as T` tells TypeScript to believe you, and the generic only decides which type to believe. If the API renames `items` to `data`, this code still compiles and crashes at runtime. A generic is not validation. Section 15.27 builds a version that validates with Zod.

### `const` type parameters and `NoInfer`

Two newer tools for library-style code. A `const` type parameter (TypeScript 5.0) infers literal types as if the caller had written `as const`. `NoInfer<T>` (TypeScript 5.4) stops one argument from influencing what `T` becomes:

```typescript
function routes<const T extends readonly string[]>(paths: T): T {
  return paths;
}
const r = routes(["/donors", "/requests"]);   // readonly ["/donors", "/requests"]

function pickDefault<T extends string>(options: T[], fallback: NoInfer<T>): T {
  return options[0] ?? fallback;
}
pickDefault(["en", "ur"], "ur");   // fine
pickDefault(["en", "ur"], "fr");   // error: '"fr"' is not assignable to '"en" | "ur"'
```

Without `NoInfer`, TypeScript would include `"fr"` in `T` and accept the call.

> **Difference:** **Generic parameter `<T>` vs `any`.** Both accept any type. `any` forgets the type immediately, so the result is unchecked. A generic **remembers** the type the caller used and connects inputs to outputs: `first(donors)` returns a `Donor`, not an `any`. Use a generic whenever the output type depends on the input type.

> **In one line:** Generics are type parameters that callers fill in (usually by inference), constraints say what a type parameter must support, and they connect input types to output types.

## 15.12 Type operators: `keyof`, `typeof`, indexed access and `as const`

TypeScript has a small language for computing new types from existing ones. These four operators are the building blocks.

### `keyof`: the union of a type's keys

```typescript
interface Donor { id: string; name: string; bloodGroup: string; age: number }

type DonorKey = keyof Donor;   // "id" | "name" | "bloodGroup" | "age"

function sortBy(donors: Donor[], key: keyof Donor) {
  return [...donors].sort((a, b) => String(a[key]).localeCompare(String(b[key])));
}
sortBy([], "age");     // fine
sortBy([], "email");   // error: '"email"' is not assignable to parameter of type 'keyof Donor'
```

### `typeof` in a type position: the type of a value

In JavaScript, `typeof x` gives a string at runtime. In a **type** position, TypeScript's `typeof x` gives the static type of the variable `x`. This lets you write a value once and derive its type:

```typescript
const defaultSearch = { bloodGroup: "O+", radiusKm: 10, availableOnly: true };

type SearchParams = typeof defaultSearch;
// { bloodGroup: string; radiusKm: number; availableOnly: boolean }

function createServer() { return { port: 3000, host: "0.0.0.0" }; }
type Server = ReturnType<typeof createServer>;   // { port: number; host: string }
```

### Indexed access types: `T["key"]`

Square brackets on a type look up the type of a property, just like square brackets on an object look up a value:

```typescript
type Age = Donor["age"];                    // number
type NameOrAge = Donor["name" | "age"];     // string | number

interface ApiResponse {
  data: { donors: { id: string; location: { lat: number; lng: number } }[] };
}
type DonorItem = ApiResponse["data"]["donors"][number];   // [number]: the element type
type Location = DonorItem["location"];                     // { lat: number; lng: number }
```

`[number]` on an array type means "the type of any element". It is how you get an element type from an array type you did not write yourself.

### `as const`: freezing a value's type

`as const` tells TypeScript to infer the narrowest possible type: literal types instead of `string` and `number`, `readonly` properties and `readonly` tuples:

```typescript
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
// readonly ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

type BloodGroup = (typeof BLOOD_GROUPS)[number];
// "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"

function isBloodGroup(s: string): s is BloodGroup {
  return (BLOOD_GROUPS as readonly string[]).includes(s);
}
```

This pattern is worth memorising: one runtime array gives you a list to loop over in a `<select>`, a union type for your functions, and a runtime check, all from one source of truth.

> **Difference:** **`typeof` in JavaScript vs `typeof` in a TypeScript type.** In an expression, `typeof donor === "object"` runs at runtime and returns a string. In a type, `type D = typeof donor` runs at compile time and returns the variable's static type. Same keyword, two different jobs; the position (value or type) tells you which one it is.

> **In one line:** `keyof` gives the keys, `typeof` gives a value's type, `T[K]` looks up a property type, and `as const` keeps literal types so one value can be the source of truth.

## 15.13 Utility types

TypeScript ships with generic types that transform other types. You will use these every day. All the examples use this type:

```typescript
interface Donor {
  id: string;
  name: string;
  phone: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  lastDonationAt?: Date;
  passwordHash: string;
}
```

| Utility | What it produces | Typical use |
|---|---|---|
| `Partial<T>` | Every property optional | Update payloads (PATCH) |
| `Required<T>` | Every property required | Config after defaults are applied |
| `Readonly<T>` | Every property `readonly` | Frozen config, React props |
| `Pick<T, K>` | Only the keys `K` | Public views of an entity |
| `Omit<T, K>` | Every key except `K` | Remove secrets or server-set fields |
| `Record<K, V>` | An object with keys `K` and values `V` | Lookup tables |
| `Exclude<U, X>` | Union members of `U` not assignable to `X` | Remove cases from a union |
| `Extract<U, X>` | Union members of `U` assignable to `X` | Keep cases from a union |
| `NonNullable<T>` | `T` without `null` and `undefined` | After a check |
| `ReturnType<F>` | The return type of function type `F` | Type of a factory's output |
| `Parameters<F>` | A tuple of `F`'s parameter types | Wrapping a function |
| `Awaited<T>` | The value a `Promise` resolves to (recursively) | Result of an async function |

```typescript
// The client sends these fields when registering; the server sets id and passwordHash
type CreateDonorInput = Omit<Donor, "id" | "passwordHash">;

// PATCH /donors/:id: any subset of the editable fields
type UpdateDonorInput = Partial<CreateDonorInput>;

// What the API returns publicly: never the password hash
type PublicDonor = Pick<Donor, "id" | "name" | "bloodGroup">;

type Rh = Extract<Donor["bloodGroup"], `${string}-`>;    // "A-" | "B-" | "AB-" | "O-"
type NotO = Exclude<Donor["bloodGroup"], "O+" | "O-">;   // six groups

async function loadDonor(id: string) {
  return { id, name: "Ali" };
}
type Loaded = Awaited<ReturnType<typeof loadDonor>>;   // { id: string; name: string }
type LoadArgs = Parameters<typeof loadDonor>;          // [id: string]

const env = process.env.API_URL;                // string | undefined
type Url = NonNullable<typeof env>;             // string
```

> **Difference:** **`Pick` vs `Omit`.** `Pick<T, "a" | "b">` keeps only the listed keys; `Omit<T, "c">` keeps everything except them. Prefer `Pick` for **public** shapes that leave the server, because a new secret field added to `Donor` later will not appear automatically. `Omit` would silently include it.

> **Difference:** **`Exclude` vs `Omit`.** `Exclude` works on the members of a **union** (`Exclude<"a" | "b", "a">` is `"b"`). `Omit` works on the **properties** of an object type. Using one where you meant the other is a common source of confusing errors.

> **Common mistake:** Using `Omit` with a misspelt key. `Omit<Donor, "passwordHsh">` is **not** an error, because `Omit` accepts any string as a key. The password hash is still in the type. `Pick` does check that its keys exist. Many teams define a stricter `type StrictOmit<T, K extends keyof T> = Omit<T, K>` to catch this.

> **Tip:** Hover a utility type in VS Code and you see the expanded result. If it shows `Omit<...>` instead of properties, write `type Expand<T> = { [K in keyof T]: T[K] } & {}` and hover `Expand<YourType>` to see the final shape.

> **In one line:** Utility types derive new types from existing ones, so create, update and public shapes all stay in sync with one source type.

## 15.14 Mapped types

The utility types above are not magic. They are written in TypeScript using **mapped types**, which loop over a set of keys and build a new object type, just as `array.map` builds a new array.

```typescript
// The syntax: for each key K in some union of keys, produce a property
type Flags<T> = { [K in keyof T]: boolean };

interface Donor { name: string; phone: string; age: number }
type DonorChanged = Flags<Donor>;   // { name: boolean; phone: boolean; age: boolean }

// This is (almost exactly) how the standard library defines them
type MyPartial<T>  = { [K in keyof T]?: T[K] };
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
type MyPick<T, K extends keyof T> = { [P in K]: T[P] };
```

### Modifiers: adding and removing `?` and `readonly`

A `-` before `?` or `readonly` **removes** the modifier. This is how `Required` is written:

```typescript
type MyRequired<T> = { [K in keyof T]-?: T[K] };
type Mutable<T>    = { -readonly [K in keyof T]: T[K] };
```

### Key remapping with `as`

Since TypeScript 4.1, you can rename keys while mapping, or drop them by mapping to `never`:

```typescript
// Make getters: { getName: () => string; getAge: () => number; ... }
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};
type DonorGetters = Getters<Donor>;

// Keep only the keys whose values are strings
type StringKeys<T> = {
  [K in keyof T as T[K] extends string ? K : never]: T[K];
};
type DonorStrings = StringKeys<Donor>;   // { name: string; phone: string }
```

> **Real-world example:** In your portfolio, `site.ts` holds all content. A mapped type such as `type SectionIds = { [K in keyof typeof site.sections]: string }` can describe the anchor id for every section, so adding a section to `site.ts` without giving it an id becomes a type error in the navbar component.

> **In one line:** A mapped type loops over keys with `[K in Keys]` to build a new object type, and can add or remove `?` and `readonly` or rename keys with `as`.

## 15.15 Conditional types and `infer`

A **conditional type** chooses between two types based on a test, using the same `? :` shape as JavaScript's ternary operator:

```typescript
// "If T can be assigned to string, the result is 'text', otherwise 'other'"
type Kind<T> = T extends string ? "text" : "other";

type A = Kind<"O+">;    // "text"
type B = Kind<42>;      // "other"
```

`extends` here means "is assignable to", the same relationship TypeScript uses everywhere else.

### Distribution over unions

When the checked type is a bare type parameter and you pass a union, the conditional type is applied to **each member separately** and the results are joined. This is called a **distributive** conditional type, and it is how `Exclude` and `NonNullable` work:

```typescript
type MyExclude<T, U> = T extends U ? never : T;

type R = MyExclude<"open" | "matched" | "cancelled", "cancelled">;
// = ("open" extends "cancelled" ? never : "open")
// | ("matched" extends "cancelled" ? never : "matched")
// | ("cancelled" extends "cancelled" ? never : "cancelled")
// = "open" | "matched"

type MyNonNullable<T> = T extends null | undefined ? never : T;
```

To stop distribution, wrap both sides in square brackets: `[T] extends [U] ? ... : ...`.

### `infer`: pulling a type out of another type

Inside the `extends` clause, `infer X` declares a new type variable that TypeScript fills in by matching. It is like destructuring, but for types:

```typescript
// What does a Promise resolve to?
type Unwrap<T> = T extends Promise<infer V> ? V : T;
type U1 = Unwrap<Promise<string[]>>;   // string[]
type U2 = Unwrap<number>;              // number

// What does a function return? (this is how ReturnType is written)
type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never;

// What is the element type of an array?
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
type E1 = ElementOf<string[]>;          // string
```

> **Real-world example:** Prisma uses conditional types and `infer` heavily. When you write `prisma.donor.findMany({ select: { id: true, name: true } })`, the return type is `{ id: string; name: string }[]`, not the full `Donor`. Prisma computes that type from the shape of your `select` object. You can capture it yourself with `Prisma.DonorGetPayload<{ select: { id: true; name: true } }>` (Chapter 31). You do not need to write types like this daily, but knowing they exist explains why your editor knows so much.

> **Tip:** Conditional and mapped types are powerful, and it is tempting to over-use them. Application code should stay readable by the next developer. If a type takes more than a minute to understand, write the plain object type out instead, or add a comment with an example of the result.

> **In one line:** Conditional types are `if` statements for types, they distribute over unions, and `infer` extracts a part of a matched type.

## 15.16 Template literal types

**Template literal types** build string literal types using the same backtick syntax as JavaScript template strings:

```typescript
type Entity = "donor" | "request" | "donation";
type Action = "created" | "updated" | "deleted";

type EventName = `${Entity}:${Action}`;
// "donor:created" | "donor:updated" | ... nine combinations

function emit(event: EventName, payload: unknown) { /* ... */ }
emit("donor:created", {});    // fine
emit("donor:create", {});     // error TS2345: not assignable to parameter of type EventName
```

TypeScript also provides four built-in string helpers: `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>` and `Uncapitalize<S>`.

```typescript
type Upper = Uppercase<"o+">;            // "O+"
type Handler = `on${Capitalize<Action>}`;   // "onCreated" | "onUpdated" | "onDeleted"

// Match a pattern and infer the parts
type RouteParam<S> = S extends `${string}:${infer P}/${infer Rest}`
  ? P | RouteParam<`/${Rest}`>
  : S extends `${string}:${infer P}` ? P : never;

type Params = RouteParam<"/donors/:donorId/donations/:donationId">;
// "donorId" | "donationId"
```

> **Real-world example:** NOX's Socket.IO events follow a `"<area>:<event>"` naming rule such as `"device:location"` and `"device:alert"`. Socket.IO's TypeScript types accept an interface of event names and payloads, `new Server<ClientToServerEvents, ServerToClientEvents>()`, and template literal types let you enforce the naming rule across the whole map of events (Chapter 25).

> **In one line:** Template literal types combine string literal unions with backtick syntax, so naming rules for events, routes and CSS classes can be checked at compile time.

## 15.17 Enums vs union literals vs `as const`

There are three common ways to describe a fixed set of values such as user roles. You will see all three in real code, so you need to know how they differ.

### Enums

> **The problem it solved:** JavaScript has no built-in way to name a fixed set of constants. Early TypeScript borrowed **enums** from C# so that developers could write `Role.Admin` instead of a "magic" number or string. Enums were added before TypeScript had string literal types (TypeScript 1.8, 2016). Once literal unions existed, many teams found they covered most of what enums did, with no runtime code.

```typescript
enum Role {
  Admin,       // 0
  Hospital,    // 1
  Donor,       // 2
}

enum RequestStatus {
  Open = "OPEN",
  Matched = "MATCHED",
  Fulfilled = "FULFILLED",
}

const r: Role = Role.Donor;
console.log(Role[2]);              // "Donor": numeric enums also map numbers back to names
console.log(RequestStatus.Open);   // "OPEN"
```

Unlike almost everything else in TypeScript, an `enum` **generates JavaScript**. `Role` compiles to an object built at runtime:

```javascript
var Role;
(function (Role) {
  Role[Role["Admin"] = 0] = "Admin";
  Role[Role["Hospital"] = 1] = "Hospital";
  Role[Role["Donor"] = 2] = "Donor";
})(Role || (Role = {}));
```

Enums have a few surprises:

- **Numeric enums accept computed numbers.** Since TypeScript 5.0, `const x: Role = 99` is an error, but `const y: Role = someNumber + 1` still compiles, so arithmetic can produce a value with no name. String enums do not have this problem.
- **String enums are nominal.** You cannot pass the plain string `"OPEN"` where a `RequestStatus` is expected; you must write `RequestStatus.Open`. This is safer in some ways, but awkward when the value arrives as JSON.
- **They are not erasable.** Node.js type stripping and `erasableSyntaxOnly` reject them (section 15.2).
- **`const enum`** is inlined at compile time and leaves no object, but single-file compilers (SWC, esbuild, Next.js) cannot inline values from another file, so it is best avoided in application code.

### Union of string literals

```typescript
type Role = "admin" | "hospital" | "donor";

function canApprove(role: Role) {
  return role === "admin" || role === "hospital";
}
canApprove("donor");   // plain strings work, with autocompletion
```

No runtime code, perfect autocompletion, JSON values fit directly. The only thing missing is a runtime list of the values to loop over.

### An `as const` object or array

Add the runtime list with `as const` (section 15.12), and derive the type from it:

```typescript
export const ROLES = ["admin", "hospital", "donor"] as const;
export type Role = (typeof ROLES)[number];            // "admin" | "hospital" | "donor"

// Or as an object when you want enum-like names
export const RequestStatus = {
  Open: "OPEN",
  Matched: "MATCHED",
  Fulfilled: "FULFILLED",
} as const;
export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus];
// "OPEN" | "MATCHED" | "FULFILLED"

const s: RequestStatus = RequestStatus.Open;   // reads like an enum
const t: RequestStatus = "MATCHED";            // and plain strings still work
```

Using the same name for the value and the type is allowed, because values and types live in separate namespaces.

| | `enum` | Union of literals | `as const` object/array |
|---|---|---|---|
| Runtime code | Yes, an object | None | Yes, your own object/array |
| Loop over values | Awkward (numeric enums include reverse keys) | No | Yes |
| Accepts plain strings from JSON | No (string enums) | Yes | Yes |
| Works with Node.js type stripping | No | Yes | Yes |
| Typical use today | Prisma-generated code, older NestJS code | Function parameters, props | Shared constants, dropdowns, Zod enums |

> **Difference:** **`enum` vs union literal type.** An `enum` is a TypeScript-only feature that creates a runtime object and, for string enums, forces callers to use the enum member instead of the plain string. A union of literals is pure type information, erased completely, and accepts the plain strings directly. Prefer unions (with an `as const` array when you need the list) in new code; use enums when a library or existing codebase expects them.

> **Note:** Prisma generates an `enum` block in `schema.prisma` into a TypeScript object plus a union type, so `$Enums.RequestStatus.OPEN` and the string `"OPEN"` are both accepted. NestJS's Swagger and class-validator decorators work with both enums and `as const` objects: `@IsEnum(RequestStatus)` accepts an object of values.

> **In one line:** Prefer string literal unions, derived from an `as const` array or object when you need runtime values; enums generate code and are best kept for libraries that expect them.

## 15.18 `satisfies`, type assertions, `!` and branded types

### Type assertions with `as`

A **type assertion** tells the compiler "I know better than you; treat this value as this type". It changes nothing at runtime:

```typescript
const input = document.getElementById("radius") as HTMLInputElement;
input.valueAsNumber;           // fine: TypeScript now treats it as an input element

const donor = JSON.parse(body) as Donor;   // no check happens; you are only promising
```

TypeScript only allows assertions between types that overlap. `"hello" as number` is an error (TS2352). The escape hatch `value as unknown as Donor` forces any assertion and is a strong code smell.

> **Warning:** Every `as` is a place where the compiler stops protecting you. `getElementById` returns `null` if the id does not exist, and the `as HTMLInputElement` above hides that. Prefer a check that narrows: `if (el instanceof HTMLInputElement) { ... }`. For data from outside, validate instead of asserting.

### The non-null assertion `!`

A postfix `!` removes `null` and `undefined` from a type:

```typescript
const el = document.querySelector("#map")!;   // Element, not Element | null
const key = process.env.MAPS_KEY!;            // string, not string | undefined
```

It is a shorter `as`, with the same danger. If the value is actually missing, you get a crash later, far from the cause. Use it only when the guarantee is truly outside TypeScript's view (an element you just rendered yourself), and never for environment variables, which should be validated at start-up (section 15.23).

### `satisfies`: check without changing the type

> **The problem it solved:** Developers had two bad choices when writing a configuration object. With an annotation (`const routes: Record<string, Route> = {...}`), TypeScript checked the object but then **forgot** the exact keys, so `routes.donrs` was not an error. Without an annotation, TypeScript kept the exact keys but did not check the values. The `satisfies` operator, added in TypeScript 4.9 (2022), checks a value against a type **and** keeps the value's own precise type.

```typescript
type Theme = Record<string, `#${string}`>;   // every colour must be a hex string

const withAnnotation: Theme = { a1: "#c08552", a2: "#8a5a35" };
withAnnotation.a3;            // no error: the type is Record<string, ...>, any key is allowed

const theme = {
  a1: "#c08552",
  a2: "#8a5a35",
  ink: "#efe3cf",
  bg: "#0b0907",
} satisfies Theme;             // each value is checked against `#${string}`

theme.a1;                      // fine, typed as the literal "#c08552"
theme.a3;                      // error TS2339: Property 'a3' does not exist on type ...
```

`satisfies` combines very well with `as const`:

```typescript
export const plans = [
  { id: "starter", priceUsd: 300, features: ["Landing page", "Contact form"] },
  { id: "pro", priceUsd: 900, features: ["Web app", "Admin dashboard"] },
] as const satisfies readonly { id: string; priceUsd: number; features: readonly string[] }[];

type PlanId = (typeof plans)[number]["id"];   // "starter" | "pro"
```

> **Real-world example:** Your portfolio keeps all content in `src/content/site.ts` and validates it with Zod at build time. Writing the content as `export const site = { ... } satisfies SiteContent` would add a second layer: the editor highlights a wrong field the moment you type it, while Zod still catches rules TypeScript cannot express, such as "the WhatsApp number contains only digits".

> **Difference:** **Annotation `: T` vs `as T` vs `satisfies T`.** An annotation **checks** the value and then **replaces** its type with `T`. `as T` **does not check** (beyond basic overlap) and replaces the type with `T`. `satisfies T` **checks** the value and **keeps** its own more precise type. Use annotations for variables whose type should be exactly `T`, `satisfies` for configuration and constant objects, and `as` only when you truly know more than the compiler.

### Branded types: nominal typing on purpose

Because typing is structural, `UserId` and `DonorId` are both just `string`, and swapping them is not an error. A **brand** adds a fake, compile-time-only property that makes the types incompatible:

```typescript
type Brand<T, B extends string> = T & { readonly __brand: B };

type DonorId = Brand<string, "DonorId">;
type HospitalId = Brand<string, "HospitalId">;

function toDonorId(raw: string): DonorId {
  if (!/^d_[a-z0-9]+$/.test(raw)) throw new Error("Bad donor id");
  return raw as DonorId;          // the only place an assertion is allowed
}

function notifyDonor(id: DonorId) { /* ... */ }

const hId = "h_9" as HospitalId;
notifyDonor(toDonorId("d_42"));   // fine
notifyDonor(hId);                 // error TS2345: 'HospitalId' is not assignable to 'DonorId'
notifyDonor("d_42");              // error: a plain string is not a DonorId either
```

The `__brand` property never exists at runtime. Zod can create branded types for you with `.brand<"DonorId">()`.

> **In one line:** `as` and `!` silence the compiler, `satisfies` checks without losing precision, and brands add deliberate nominal typing for ids and units.

## 15.19 Classes

Chapter 5 covered object-oriented design. Here we look at what TypeScript adds to JavaScript classes.

### Fields, constructors and access modifiers

```typescript
class DonorService {
  private readonly cache = new Map<string, string>();   // typed field with initialiser
  protected readonly maxRadiusKm = 50;
  public name = "donors";                               // public is the default

  constructor(private readonly apiUrl: string) {}       // a parameter property

  find(id: string): string | undefined {
    return this.cache.get(id);
  }
}

const svc = new DonorService("https://api.bloodbridge.pk");
svc.find("d_1");
svc.cache;        // error TS2341: Property 'cache' is private and only accessible
                  // within class 'DonorService'.
```

| Modifier | Accessible from | Notes |
|---|---|---|
| `public` | Anywhere | The default; usually not written |
| `protected` | The class and its subclasses | |
| `private` | Only the class itself | **Compile-time only**: still visible in JavaScript |
| `#field` | Only the class itself | **Real** JavaScript privacy, enforced at runtime |
| `readonly` | Can be read anywhere allowed, assigned only in the declaration or constructor | |

A **parameter property** is the shorthand `constructor(private readonly apiUrl: string) {}`. It declares the field and assigns the argument to it in one step. NestJS services use it for every injected dependency.

> **Difference:** **`private` vs `#private`.** TypeScript's `private` keyword is checked only at compile time; at runtime the property is ordinary, so `(svc as any).cache` or `JSON.stringify(svc)` can still reach it. A `#` field is a JavaScript feature: it is truly hidden at runtime, even from `JSON.stringify` and `Object.keys`. Use `private` in NestJS-style code where the convention is enough and decorators and DI tooling expect normal properties; use `#` when you must guarantee privacy at runtime, for example in a library.

### `implements`, `abstract` and `override`

```typescript
interface Notifier {
  send(to: string, message: string): Promise<void>;
}

abstract class BaseNotifier implements Notifier {
  abstract send(to: string, message: string): Promise<void>;   // subclasses must write this

  protected format(message: string): string {
    return `[BloodBridge] ${message}`;
  }
}

class SmsNotifier extends BaseNotifier {
  override async send(to: string, message: string): Promise<void> {
    console.log(`SMS to ${to}: ${this.format(message)}`);
  }
}

new BaseNotifier();   // error TS2511: Cannot create an instance of an abstract class.
```

`implements` checks that the class has everything in the interface. It does **not** add anything to the class or change the types of its methods. The `override` keyword, together with the `noImplicitOverride` flag, makes TypeScript report an error if the parent method is renamed and your "override" now overrides nothing.

### `strictPropertyInitialization`

Under `strict`, every field must be assigned in its declaration or in the constructor:

```typescript
class CreateDonorDto {
  name: string;         // error TS2564: Property 'name' has no initializer and is not
                        // definitely assigned in the constructor.
  bloodGroup!: string;  // the "definite assignment" ! says: something else will set it
}
```

NestJS DTOs are filled by `class-transformer`, not by a constructor, so NestJS projects set `"strictPropertyInitialization": false` in `tsconfig.json`, or use `!` on each field.

> **In one line:** TypeScript classes add typed fields, parameter properties, compile-time access modifiers, `abstract`, `implements` and `override` on top of JavaScript classes.

## 15.20 Decorators as NestJS uses them

A **decorator** is a function that is attached to a class, method, property or parameter with `@name`, and runs when the class is **defined**. It can record information about the thing it decorates (metadata) or replace it with a wrapped version.

> **The problem it solved:** Frameworks need to know things about your classes: "this class is an HTTP controller for `/donors`", "this method handles `GET /:id`", "this parameter is the request body". Without decorators, you would register every route and dependency by hand in a separate configuration file, and it would drift out of sync with the code. TypeScript added **experimental decorators** around 2015, based on an early proposal for JavaScript, and Angular built its whole design on them. NestJS (2017) followed. JavaScript's own decorator proposal then changed significantly. TypeScript 5.0 (2023) added support for the new **standard decorators**, but the older experimental version is still supported and is what NestJS, TypeORM and class-validator use.

### What NestJS code looks like

```typescript
import "reflect-metadata";
import { Body, Controller, Get, Injectable, Param, Post } from "@nestjs/common";

@Injectable()                                   // "the DI container may create this class"
export class DonorsService {
  findOne(id: string) {
    return { id, name: "Ali", bloodGroup: "O+" };
  }
}

@Controller("donors")                           // routes start with /donors
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}   // injected by type

  @Get(":id")                                   // GET /donors/:id
  findOne(@Param("id") id: string) {            // parameter decorator: read the URL param
    return this.donors.findOne(id);
  }

  @Post()                                       // POST /donors
  create(@Body() body: unknown) {
    return body;
  }
}
```

Two `tsconfig.json` flags make this work:

```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

- `experimentalDecorators` turns on the older decorator system that NestJS is written for.
- `emitDecoratorMetadata` makes the compiler write the **types of constructor parameters** into the JavaScript output, as metadata called `design:paramtypes`. This is the one place where a TypeScript type survives into runtime. NestJS reads it to see that `DonorsController` needs a `DonorsService`, and injects one.

```javascript
// Part of the compiled output (simplified):
DonorsController = __decorate([
  Controller("donors"),
  __metadata("design:paramtypes", [DonorsService])   // ← the type, kept as a value
], DonorsController);
```

> **Common mistake:** Injecting a dependency typed as an **interface**: `constructor(private readonly notifier: Notifier)`. Interfaces are erased, so the metadata records `Object`, and NestJS cannot tell what to inject (it reports that it "can't resolve dependencies"). Inject a class, or use an injection token with `@Inject(NOTIFIER)` (Chapter 23).

> **Common mistake:** Writing `import type { DonorsService } from "./donors.service"` in a controller, or letting an auto-fix do it under `verbatimModuleSyntax`. A type-only import is erased, so the class is not available as a value for the metadata, and injection fails at runtime. Constructor dependencies in NestJS must be imported with a normal `import`.

### Writing a decorator

A legacy method decorator receives the class prototype, the method name and its **property descriptor**, and can replace the method:

```typescript
export function LogTime(): MethodDecorator {
  return (_target, propertyKey, descriptor: PropertyDescriptor) => {
    const original = descriptor.value as (...args: unknown[]) => unknown;
    descriptor.value = async function (this: unknown, ...args: unknown[]) {
      const start = performance.now();
      try {
        return await original.apply(this, args);
      } finally {
        const ms = (performance.now() - start).toFixed(1);
        console.log(`${String(propertyKey)} took ${ms} ms`);
      }
    };
  };
}

class ReportService {
  @LogTime()
  async monthlyDonations() {
    await new Promise((r) => setTimeout(r, 50));
    return 128;
  }
}
```

In NestJS you rarely write decorators like this; you use **interceptors** for timing and logging, and `SetMetadata` or `Reflector.createDecorator` for custom decorators such as `@Roles("admin")` (Chapter 24).

> **Difference:** **Experimental (legacy) decorators vs standard decorators.** Experimental decorators (`experimentalDecorators: true`) receive the target, the property key and a descriptor, support **parameter** decorators, and can emit type metadata. Standard decorators (the default when the flag is off) receive the decorated value and a `context` object, are part of the JavaScript language proposal, but do not support parameter decorators or `emitDecoratorMetadata`. NestJS needs parameter decorators (`@Body()`, `@Param()`) and metadata, so NestJS projects use experimental decorators. A project uses one system or the other, not both.

> **In one line:** Decorators are functions that run when a class is defined and attach behaviour or metadata; NestJS uses the experimental system plus emitted constructor types to route requests and inject dependencies.

> **Looking ahead:** Standard decorators are now part of the JavaScript standards process and supported by TypeScript, while NestJS, TypeORM and class-validator still depend on the older experimental version and on emitted type metadata. The standard version does not emit constructor parameter types, which is what NestJS uses for dependency injection, so moving over is not a simple switch. Expect these frameworks to move slowly, and expect new libraries to target standard decorators first. For a while you will likely see both styles in real projects. What to learn now: what a decorator does (a function that runs when the class is defined), because that idea is the same in both systems.

## 15.21 Modules, declaration files and `@types`

### Modules and type-only imports

Every file with an `import` or `export` is a **module** with its own scope (Chapter 14). TypeScript adds **type-only** imports and exports, which are always removed from the output:

```typescript
import type { Donor } from "./types.js";          // only a type: erased completely
import { haversineKm, type LatLng } from "./geo.js";   // a value plus an inline type import
export type { Donor };
```

With `verbatimModuleSyntax: true`, TypeScript makes you mark type-only imports with `type`. The rule is simple: what you write is exactly what remains in the JavaScript, minus anything marked `type`. That predictability is why single-file compilers like Next.js's SWC prefer it.

### Declaration files (`.d.ts`)

A **declaration file** contains only types, no implementation. It describes JavaScript code that exists somewhere else, so TypeScript can check your use of it:

```typescript
// geo.d.ts: the types for a plain JavaScript file geo.js
export interface LatLng { lat: number; lng: number }
export declare function haversineKm(a: LatLng, b: LatLng): number;
```

You meet declaration files in three ways:

1. **Bundled with a package.** Most modern packages (Zod, Prisma Client, Socket.IO, Next.js, NestJS) are written in TypeScript and ship their own `.d.ts` files. The `"types"` condition in their `package.json` `exports` points to them (Chapter 8).
2. **From DefinitelyTyped.** For packages written in plain JavaScript, the community publishes types separately under the `@types` scope: `@types/node`, `@types/express`, `@types/react`. Install them as dev dependencies.
3. **Written by you**, for a package without types, for global variables, or to extend a library's types.

```bash
npm install express
npm install -D @types/express     # types for Express live in a separate package
npm install zod                   # no @types needed: Zod ships its own types
```

> **Difference:** **A package that ships types vs `@types/x`.** If a package contains its own `.d.ts` files, its types are always in sync with its code, and you install nothing extra. `@types/x` is written by the community for a JavaScript package; it is versioned separately and can lag behind. Keep the **major** version of `@types/x` the same as the package's (for example `express@5` with `@types/express@5`).

> **Common mistake:** Installing `@types/...` packages as normal dependencies, or forgetting them. They belong in `devDependencies`, because they are only needed while compiling. If you forget `@types/node`, or forget to list `"types": ["node"]` in `tsconfig.json` on TypeScript 6 or later, you see `Cannot find name 'process'` (TS2591) or `Cannot find module 'node:fs'`.

### Packages without types

If a package has no types at all, TypeScript reports error TS7016, "Could not find a declaration file for module". Write a small declaration yourself, in a file such as `src/types/vendor.d.ts`:

```typescript
// Describe only what you use
declare module "urdu-numerals" {
  export function toUrduDigits(n: number): string;
}

// Let bundlers import images and CSS modules (Next.js already provides these)
declare module "*.svg" {
  const src: string;
  export default src;
}
```

### Module augmentation and global declarations

**Module augmentation** adds properties to a type declared by a library, using declaration merging (section 15.7). The classic example: after your JWT guard runs, Express requests carry the logged-in user.

```typescript
// src/types/express.d.ts
import "express";   // makes this file a module, so the block below augments

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: "admin" | "hospital" | "donor" };
    }
  }
}
```

Now `req.user?.role` is typed everywhere in the project. The same technique types environment variables (`namespace NodeJS { interface ProcessEnv { ... } }`), though validating them with Zod is better because it also checks the values.

### How TypeScript finds a module

When you write `import { z } from "zod"`, TypeScript follows the rules chosen by `moduleResolution` (Chapter 8 explains `nodenext` and `bundler`). For a package name it looks in `node_modules/zod/package.json`, reads the `"exports"` map and its `"types"` condition, and loads that `.d.ts` file. For relative paths, it looks for the `.ts` file that will become the `.js` you named. For aliases like `@/lib/geo`, it uses `paths`.

```bash
npx tsc --traceResolution | grep '"zod"'   # print every step of the lookup
npx tsc --explainFiles | less              # why each file is part of the program
```

> **In one line:** `.d.ts` files describe JavaScript to the compiler; they come from the package, from `@types`, or from you, and module augmentation lets you extend library types such as Express's `Request`.

> **From the past:** In 2012, soon after TypeScript appeared, a developer named **Boris Yankov** started a GitHub repository called **DefinitelyTyped** to collect hand-written `.d.ts` files for popular JavaScript libraries such as jQuery. It grew into one of the busiest repositories on GitHub, maintained by thousands of volunteers. At first you had to fetch these files with separate tools such as `tsd` and later `typings`. With TypeScript 2.0 in 2016, the files began to be published automatically to npm under the `@types` scope, so `npm install @types/express` was all you needed. The lesson for you: `@types` packages are written by the community, not by the library authors, so they can lag behind or be wrong, and a library that ships its own types is usually the safer choice.

## 15.22 Strict mode and the flags worth turning on

Chapter 8 lists every flag. Here is what they mean for the code you write.

| Flag | Under `strict`? | What it changes in your code |
|---|---|---|
| `strictNullChecks` | Yes | `null` and `undefined` are separate types; `user.name` on `User \| null` is an error |
| `noImplicitAny` | Yes | Un-annotated parameters must get a type from somewhere |
| `strictFunctionTypes` | Yes | A callback that only handles `Dog` cannot be passed where any `Animal` may arrive |
| `strictPropertyInitialization` | Yes | Class fields must be assigned (off in NestJS) |
| `useUnknownInCatchVariables` | Yes | `catch (e)` gives `unknown` |
| `noUncheckedIndexedAccess` | No | `arr[i]` and `record[key]` include `undefined` |
| `exactOptionalPropertyTypes` | No | `x?: string` does not accept an explicit `undefined` |
| `noImplicitOverride` | No | Overriding methods must say `override` |
| `noFallthroughCasesInSwitch` | No | A `case` without `break` or `return` is an error |

```typescript
// The bug strictNullChecks exists to catch
interface User { name: string }
function findUser(id: string): User | undefined {
  return id === "1" ? { name: "Ali" } : undefined;
}

const u = findUser("2");
console.log(u.name);          // error TS18048: 'u' is possibly 'undefined'.
console.log(u?.name ?? "Unknown");   // fine
```

> **Common mistake:** Turning `strict` off to make errors disappear when converting a JavaScript project. The errors are real bugs or real gaps in information. Keep `strict` on, and use a temporary `// @ts-expect-error` comment with a reason on the few lines you cannot fix yet. Unlike `// @ts-ignore`, `@ts-expect-error` itself becomes an error once the line no longer has a problem, so these comments do not pile up forever.

> **In one line:** `strict` is the minimum for new code, and `noUncheckedIndexedAccess` is the most valuable extra flag because it catches "this element may not exist".

> **Looking ahead:** Strictness has moved steadily from an option to the default. Project templates from tools such as Vite and `create-next-app` already turn on `strict`, and most popular libraries now type-check under it. Expect stricter settings, and flags such as `noUncheckedIndexedAccess`, to show up in more templates and team style guides over the next few years. Expect code that only compiles with `strict` turned off to be seen as legacy code that needs fixing. What to learn now: write all new code with `strict` on, and learn to fix the errors properly instead of silencing them with `any` or `!`.

## 15.23 Runtime validation with Zod

Back to the analogy. The inspector (the compiler) has checked every blueprint and gone home. Now a parcel arrives at the door: a request body, a webhook from a payment provider, a row of JSON from `localStorage`, a reply from the OpenAI API. Somebody has to open it and check it before it goes inside. That is the **security guard**, and in TypeScript projects the most popular guard is **Zod**.

> **The problem it solved:** Developers used to write every shape twice: once as a TypeScript `interface` and once as runtime validation code (hand-written `if` checks, or a library such as Joi or Yup whose types were added later). The two copies drifted apart, and nothing warned you. **Zod**, created by Colin McDonnell and released in 2020, was designed TypeScript-first: you write the schema once, Zod validates data against it at runtime, and TypeScript **infers** the static type from the same schema. Zod 4 (2025) made it considerably faster and smaller. Your portfolio validates `site.ts` with Zod at build time.

```bash
npm install zod
```

### Schemas and inferred types

A **schema** is a runtime object that describes a shape. `z.infer` turns it into a TypeScript type:

```typescript
import { z } from "zod";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const DonorSchema = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  email: z.email(),
  phone: z.string().regex(/^03\d{2}-?\d{7}$/, "Use a Pakistani mobile number"),
  bloodGroup: z.enum(BLOOD_GROUPS),
  age: z.number().int().min(18).max(65),
  lastDonationAt: z.iso.datetime().optional(),   // an ISO 8601 date string
});

export type Donor = z.infer<typeof DonorSchema>;
// {
//   name: string; email: string; phone: string;
//   bloodGroup: "A+" | "A-" | ... | "O-";
//   age: number; lastDonationAt?: string | undefined;
// }
```

There is now **one** source of truth. Add a field to the schema and the type updates; there is no interface to forget.

### `parse` vs `safeParse`

```typescript
const body: unknown = JSON.parse('{"name":"A","email":"bad","bloodGroup":"C+","age":17}');

// parse: returns typed data or THROWS a ZodError
try {
  const donor = DonorSchema.parse(body);   // donor: Donor
} catch (err) {
  if (err instanceof z.ZodError) console.log(err.issues.length);
}

// safeParse: never throws; returns a discriminated union
const result = DonorSchema.safeParse(body);
if (!result.success) {
  console.log(z.flattenError(result.error).fieldErrors);
  // { name: ["Name is too short"], email: ["Invalid email address"],
  //   phone: ["Invalid input: expected string, received undefined"],
  //   bloodGroup: ['Invalid option: expected one of "A+"|"A-"|...'],
  //   age: ["Too small: expected number to be >=18"] }
} else {
  console.log(result.data.bloodGroup);     // result.data: Donor
}
```

`safeParse` returns `{ success: true; data: T } | { success: false; error: ZodError }`, a discriminated union exactly like the ones in section 15.9. `z.flattenError` groups the messages by field, which is the shape a form needs. `z.prettifyError(error)` gives a readable multi-line string for logs.

> **Difference:** **`parse` vs `safeParse`.** `parse` returns the data or throws, which suits places where invalid data is exceptional and an error handler will turn the exception into a response (a NestJS pipe, a start-up config check). `safeParse` returns a result object and never throws, which suits places where invalid data is normal and you need the messages (a form, a webhook you want to log and ignore).

### Input type vs output type

Some schemas change the data while validating it. `z.coerce.number()` turns the string `"25"` from a query string into the number `25`. `.default()` fills in missing values. `.transform()` runs your own function. So a schema has two types: what it **accepts** and what it **produces**:

```typescript
const NearbyQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(50).default(10),
  group: z.enum(BLOOD_GROUPS),
  name: z.string().optional().transform((s) => s?.toLowerCase()),
});

type NearbyQueryIn = z.input<typeof NearbyQuery>;    // lat: unknown, radiusKm?: unknown ...
type NearbyQueryOut = z.output<typeof NearbyQuery>;  // lat: number, radiusKm: number ...
// z.infer is the same as z.output

const q = NearbyQuery.parse({ lat: "32.57", lng: "74.10", group: "O-" });
// { lat: 32.57, lng: 74.1, radiusKm: 10, group: "O-" }
```

> **Real-world example:** BloodBridge's "find donors within 10 km" endpoint receives `GET /donors/nearby?lat=32.57&lng=74.10&group=O-`. Every query parameter arrives as a **string**. `NearbyQuery` turns them into numbers, applies the 10 km default and rejects a radius above 50 km, so the PostGIS query in the service (Chapter 29) only ever receives clean numbers.

### Unknown keys

By default, `z.object` **strips** properties it does not know about, so extra fields from a client never reach your database. `z.strictObject({...})` rejects them with an error instead, and `z.looseObject({...})` keeps them.

### Refinements and unions

```typescript
const DonationSchema = z
  .object({
    donorId: z.string(),
    donatedAt: z.coerce.date(),
    nextEligibleAt: z.coerce.date(),
  })
  .refine((d) => d.nextEligibleAt > d.donatedAt, {
    message: "Next eligible date must be after the donation",
    path: ["nextEligibleAt"],
  });

// A discriminated union: Zod checks the "type" field first, then the matching shape
const DeviceEvent = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("location"), deviceId: z.string(), lat: z.number(), lng: z.number(),
  }),
  z.object({ type: z.literal("alert"), deviceId: z.string(), message: z.string() }),
]);
type DeviceEvent = z.infer<typeof DeviceEvent>;
```

### Validating environment variables at start-up

`process.env` values are all `string | undefined`. Validate them once, when the process starts, and export a typed object. If something is missing, the app refuses to start with a clear message instead of crashing an hour later:

```typescript
// src/env.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  OPENAI_API_KEY: z.string().startsWith("sk-").optional(),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;   // env.PORT: number, env.DATABASE_URL: string
```

> **Warning:** Never print the whole `process.env` or the parsed `env` object in an error message or log. It contains your database password and API keys. Print only the names of the variables that failed, which is what `prettifyError` does.

> **Difference:** **A TypeScript type vs a Zod schema.** A type exists only at compile time, costs nothing at runtime, and checks your own code. A schema exists at runtime, costs a little CPU, and checks data that comes from outside. You need both; with Zod you write the schema and get the type for free.

> **Tip:** The OpenAI SDKs accept Zod schemas for **structured outputs**, so the model's JSON reply is validated and typed with the same tool (Volume 2, Chapter 6). ScamShield AI can describe its verdict as `z.object({ verdict: z.enum(["scam", "safe", "unsure"]), reasons: z.array(z.string()) })` and get a typed object back.

> **In one line:** Zod is the runtime guard at the door: write one schema, validate untrusted data with `parse` or `safeParse`, and get the TypeScript type with `z.infer`.

> **Looking ahead:** Zod now has well-known rivals such as Valibot and ArkType, and their authors worked together on **Standard Schema**, a small shared interface that each library implements. A form library, router or API framework can accept "any Standard Schema" instead of supporting each validator one by one, and several libraries already do. Expect more tools to accept your schema directly, so the same schema validates a form, an API request and an environment file. Expect the choice of validation library to matter less over time. What to learn now: the pattern of one schema as the single source of truth for both runtime checks and static types, because it stays the same whichever library you pick.

## 15.24 Typing React components

Chapter 16 teaches React itself. Here is how TypeScript describes it. Files containing JSX use the `.tsx` extension.

### Props

Props are just a function parameter, so you type them like one, usually with an `interface` or `type` named `...Props`:

```tsx
import type { ReactNode } from "react";

type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

interface DonorCardProps {
  name: string;
  bloodGroup: BloodGroup;
  distanceKm?: number;                       // optional prop
  onContact: (name: string) => void;         // a callback prop
  children?: ReactNode;                      // anything React can render
}

export function DonorCard(
  { name, bloodGroup, distanceKm, onContact, children }: DonorCardProps,
) {
  return (
    <article className="rounded-xl border p-4">
      <h3>{name} <span>{bloodGroup}</span></h3>
      {distanceKm !== undefined && <p>{distanceKm.toFixed(1)} km away</p>}
      {children}
      <button onClick={() => onContact(name)}>Contact</button>
    </article>
  );
}

// <DonorCard name="Ali" bloodGroup="O+" onContact={alert} />     fine
// <DonorCard name="Ali" bloodGroup="C+" onContact={alert} />     error: "C+" not allowed
// <DonorCard name="Ali" onContact={alert} />                     error: bloodGroup missing
```

> **Difference:** **`ReactNode` vs `ReactElement` vs `JSX.Element`.** `ReactNode` is anything React can render: elements, strings, numbers, `null`, `undefined`, booleans and arrays of these. Use it for `children` and other "slot" props. `ReactElement` (and `React.JSX.Element`, which is the same idea) is only the object produced by JSX such as `<div />`. A prop typed `ReactElement` rejects a plain string, which is usually not what you want.

### Events

Event handlers receive React's typed event objects. The element type goes in the angle brackets:

```tsx
import { useState, type ChangeEvent, type FormEvent } from "react";

export function RadiusForm({ onSearch }: { onSearch: (km: number) => void }) {
  const [radius, setRadius] = useState(10);            // inferred: number

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setRadius(e.target.valueAsNumber);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSearch(radius);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="number" value={radius} onChange={handleChange} min={1} max={50} />
      <button type="submit">Search</button>
    </form>
  );
}
```

> **Tip:** You do not need to remember every event type. Write the handler inline first, `onChange={(e) => ...}`, hover `e` to see its type (contextual typing again), then move it into a named function with that type.

### State and refs

```tsx
import { useEffect, useRef, useState } from "react";

interface Donor { id: string; name: string; bloodGroup: string }

export function DonorSearch() {
  const [donors, setDonors] = useState<Donor[]>([]);          // empty array: annotate
  const [selected, setSelected] = useState<Donor | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);            // a DOM ref starts as null

  useEffect(() => {
    inputRef.current?.focus();                                // current may be null
  }, []);

  return (
    <div>
      <input ref={inputRef} placeholder="Search by name" />
      <ul>
        {donors.map((d) => (
          <li key={d.id} onClick={() => setSelected(d)}>{d.name}</li>
        ))}
      </ul>
      {selected && <p>Selected: {selected.name}</p>}
    </div>
  );
}
```

> **Common mistake:** `useState([])` without a type. TypeScript infers `never[]`, an array that can hold nothing, and the first `setDonors(data)` fails with a confusing message about `never`. Always give empty arrays and `null` starting values a type argument: `useState<Donor[]>([])`.

### Reusing HTML props with `ComponentProps`

A design-system button should accept every normal `<button>` attribute plus your own props:

```tsx
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "ghost";
};

export function Button({ variant = "primary", className = "", ...rest }: ButtonProps) {
  const styles = variant === "primary" ? "bg-[#c08552] text-black" : "bg-transparent";
  return <button className={`${styles} rounded-lg px-4 py-2 ${className}`} {...rest} />;
}

// <Button type="submit" disabled onClick={save}>Save</Button>   all typed
```

In React 19, `ref` is a normal prop for function components, so `ComponentProps<"button">` already includes it and `forwardRef` is no longer needed.

### Generic components

A component can be generic, just like a function:

```tsx
import type { ReactNode } from "react";

interface ListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  render: (item: T) => ReactNode;
}

export function List<T>({ items, getKey, render }: ListProps<T>) {
  return <ul>{items.map((item) => <li key={getKey(item)}>{render(item)}</li>)}</ul>;
}

// <List items={donors} getKey={(d) => d.id} render={(d) => d.name} />
// T is inferred as Donor, so d.name is checked
```

> **Real-world example:** Pillpoint's search page shows pharmacies, medicines and stock levels in three lists. One generic `List<T>` component with typed `getKey` and `render` props replaces three copies, and if a pharmacy object loses its `id`, the compiler points at the one `getKey` that uses it.

> **In one line:** Type props as an interface, use `ReactNode` for children, React's `ChangeEvent<...>` family for events, give empty state a type argument, and reuse HTML attributes with `ComponentProps`.

## 15.25 Typing NestJS DTOs

In NestJS, a **DTO** (data transfer object) describes the body or query of a request. Because NestJS needs runtime information (section 15.20), DTOs are usually **classes** decorated with `class-validator` rules, not interfaces:

```typescript
// src/donors/dto/create-donor.dto.ts
import {
  IsEmail, IsIn, IsInt, IsOptional, IsString, Max, Min, MinLength,
} from "class-validator";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export class CreateDonorDto {
  @IsString() @MinLength(2)
  name!: string;

  @IsEmail()
  email!: string;

  @IsIn(BLOOD_GROUPS)
  bloodGroup!: BloodGroup;

  @IsInt() @Min(18) @Max(65)
  age!: number;

  @IsOptional() @IsString()
  city?: string;
}
```

```typescript
// src/donors/dto/update-donor.dto.ts
import { PartialType } from "@nestjs/mapped-types";   // or from @nestjs/swagger
import { CreateDonorDto } from "./create-donor.dto";

export class UpdateDonorDto extends PartialType(CreateDonorDto) {}
// every field optional, and the validation rules are copied too
```

`PartialType` is the runtime twin of the `Partial<T>` utility type. A TypeScript `Partial` would make the fields optional only in the type; `PartialType` builds a real class whose validation decorators are also marked optional. `PickType`, `OmitType` and `IntersectionType` do the same for `Pick`, `Omit` and `&`.

Turn validation on globally in `main.ts`:

```typescript
// src/main.ts
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,              // strip properties without decorators
      forbidNonWhitelisted: true,   // or reject them with 400
      transform: true,              // turn the plain body into a CreateDonorDto instance
    }),
  );
  await app.listen(3000);
}
bootstrap();
```

> **Difference:** **`Partial<CreateDonorDto>` vs `PartialType(CreateDonorDto)`.** `Partial<...>` is a compile-time type: it makes fields optional for the checker and disappears at runtime, so NestJS cannot validate against it. `PartialType(...)` is a function that runs at startup and returns a new class with every field and validation rule marked optional, which NestJS's `ValidationPipe` can use. In NestJS controllers, parameters must be typed with classes for validation to happen.

### Zod in NestJS

Some teams prefer one validation library across the whole stack. A small pipe lets NestJS use Zod schemas, which can then be shared with the Next.js frontend:

```typescript
// src/common/zod-validation.pipe.ts
import { BadRequestException, type PipeTransform } from "@nestjs/common";
import { z } from "zod";

export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: S) {}

  transform(value: unknown): z.output<S> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException(z.flattenError(result.error).fieldErrors);
    }
    return result.data;
  }
}
```

```typescript
// In a controller
@Get("nearby")
nearby(@Query(new ZodValidationPipe(NearbyQuery)) query: z.output<typeof NearbyQuery>) {
  return this.donors.findNearby(query);   // query.lat is a number here
}
```

> **Real-world example:** In BloodBridge, the Next.js hospital dashboard and the NestJS API can share a `packages/shared` workspace with `NearbyQuery` and `DonorSchema` (Chapter 8 shows the monorepo layout). The dashboard validates the search form with the schema before sending, the API validates the request with the same schema, and both infer their types from it. The Flutter app cannot import TypeScript, so its Dart models are generated from the API's OpenAPI document instead.

### Typing what Prisma returns

Prisma generates types for every model, so services rarely declare entity interfaces by hand:

```typescript
import type { Donor, Prisma } from "@prisma/client";   // or your generated client path

type DonorWithDonations = Prisma.DonorGetPayload<{ include: { donations: true } }>;

function toPublic(d: Donor) {
  const { passwordHash, ...rest } = d;   // remove the secret; rest is typed without it
  return rest;
}
```

Chapter 31 covers Prisma's types in full.

> **In one line:** NestJS DTOs are decorated classes because validation needs runtime information; `PartialType` and friends are the runtime versions of the utility types, and a Zod pipe lets the API share schemas with the frontend.

## 15.26 Reading TypeScript errors

TypeScript errors can be long, but they follow a pattern. Every error has a **code** (`TS2322`), a **location** (`file.ts(12,7)`, line 12, column 7) and a message. Long messages are a **chain**: the first line is the conclusion and each indented line explains one step deeper. The **last** line is usually the real cause.

```text
src/donors/donors.service.ts(24,5): error TS2322: Type '{ id: string;
name: string; bloodGroup: string; }' is not assignable to type 'PublicDonor'.
  Types of property 'bloodGroup' are incompatible.
    Type 'string' is not assignable to type 'BloodGroup'.
```

Read it bottom up: a plain `string` is being used where only the eight blood groups are allowed. The fix is to validate or type the value as `BloodGroup` where it was created, not to add `as` at line 24.

| Code | Message (short) | Usual cause and fix |
|---|---|---|
| TS2322 | Type 'X' is not assignable to type 'Y' | Wrong value assigned or returned; read the last line of the chain |
| TS2345 | Argument of type 'X' is not assignable to parameter of type 'Y' | Wrong argument; check the function's signature |
| TS2339 | Property 'x' does not exist on type 'Y' | Typo, or the value is a union and you have not narrowed it |
| TS2741 | Property 'x' is missing in type 'A' but required in type 'B' | Add the property or make it optional |
| TS2353 / TS2561 | Object literal may only specify known properties | Typo in a property name, or an extra field in a fresh literal |
| TS18047 / TS18048 | 'x' is possibly 'null' / 'undefined' | Narrow first: `if (x)`, `x?.y`, `x ?? fallback` |
| TS2532 | Object is possibly 'undefined' | The same, on an expression such as `arr[0].name` |
| TS18046 | 'x' is of type 'unknown' | Narrow or validate before use |
| TS7006 | Parameter 'x' implicitly has an 'any' type | Annotate the parameter |
| TS2554 | Expected 2 arguments, but got 1 | Missing or extra argument |
| TS2769 | No overload matches this call | Read each overload's sub-message; usually one argument is wrong |
| TS2304 | Cannot find name 'x' | Missing import, or missing global types (`"types": ["node"]`) |
| TS2307 | Cannot find module 'x' or its corresponding type declarations | Package not installed, wrong path, or `paths` not configured |
| TS7016 | Could not find a declaration file for module 'x' | Install `@types/x` or write a `declare module` |
| TS2835 | Relative import paths need explicit file extensions | Add `.js` under `nodenext` |
| TS1484 | 'X' is a type and must be imported using a type-only import | Use `import type` under `verbatimModuleSyntax` |
| TS2564 | Property has no initializer | Initialise it, assign it in the constructor, or use `!` |
| TS2589 | Type instantiation is excessively deep and possibly infinite | A recursive type is too deep; simplify it or annotate an intermediate value |

> **Tip:** Search for the error code, not the message: "TS2769" finds better answers than the full text. In VS Code, the "Pretty TypeScript Errors" extension formats long chains, and hovering a variable is the fastest way to see what TypeScript thinks its type is.

> **Common mistake:** "Fixing" an error by adding `as any` or `!` at the line where it appears. The error line is often where a wrong type is **used**, not where it was **created**. Follow the value back to its source and fix the type there. A cast at the end of the chain hides the problem and moves the crash to runtime.

> **In one line:** Read the error code, the location and the last line of the chain, then fix the type where the value is created, not where it is used.

> **Looking ahead:** The compiler rewritten in Go makes type-checking much faster, and editors built on it report errors sooner after each keystroke. Expect large monorepos to type-check the whole codebase in CI where they used to check only changed parts, and expect stricter type-level code to become practical because it costs less time. Tools that relied on the old JavaScript compiler API, such as some linters and code generators, will likely need updates, so expect a period of mixed support. Editors and AI assistants are also getting better at explaining long error chains in plain words. What to learn now: reading errors yourself, from the code to the last line of the chain, because explanations from tools are only useful if you can judge whether they are right.

## 15.27 Putting it all together: a typed, validated donor API client

Let us build a small module that your Next.js dashboard (or any TypeScript client) can use to call the BloodBridge API. It combines most of this chapter: `as const`, literal unions, Zod schemas with inferred types, generics, a discriminated `Result` type, narrowing, `unknown` errors and exhaustive checks.

```text
src/lib/bloodbridge/
├── schemas.ts      Zod schemas + inferred types (shareable with NestJS)
├── result.ts       a generic Result type and helpers
├── client.ts       a typed fetch helper that validates every response
└── demo.ts         an example caller
```

### 1. Schemas and types

```typescript
// src/lib/bloodbridge/schemas.ts
import { z } from "zod";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const BloodGroupSchema = z.enum(BLOOD_GROUPS);
export type BloodGroup = z.infer<typeof BloodGroupSchema>;

export const DonorSchema = z.object({
  id: z.string(),
  name: z.string(),
  bloodGroup: BloodGroupSchema,
  distanceKm: z.number().nonnegative(),
  lastDonationAt: z.iso.datetime().nullable(),
});
export type Donor = z.infer<typeof DonorSchema>;

// A generic schema factory: Page<T> for any item schema
export function pageOf<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  });
}
export const DonorPageSchema = pageOf(DonorSchema);
export type DonorPage = z.infer<typeof DonorPageSchema>;

export const NearbyQuerySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  group: BloodGroupSchema,
  radiusKm: z.number().positive().max(50).default(10),
});
export type NearbyQuery = z.input<typeof NearbyQuerySchema>;   // radiusKm optional for callers
```

### 2. A generic `Result` type

```typescript
// src/lib/bloodbridge/result.ts
export type ApiError =
  | { kind: "network"; message: string }
  | { kind: "http"; status: number }
  | { kind: "invalid-response"; issues: string[] };

export type Result<T, E = ApiError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });
```

`Result<T, never>` says "this result can never be an error", and `never` is assignable to every type, so `ok(page)` fits any `Result<DonorPage, ApiError>`.

### 3. The typed client

```typescript
// src/lib/bloodbridge/client.ts
import { z } from "zod";
import {
  DonorPageSchema, NearbyQuerySchema, type DonorPage, type NearbyQuery,
} from "./schemas.js";
import { err, ok, type ApiError, type Result } from "./result.js";

const BASE_URL = "https://api.bloodbridge.pk/v1";

// Fetch JSON and validate it with a schema. The return type follows the schema.
async function getJson<S extends z.ZodType>(
  url: string,
  schema: S,
): Promise<Result<z.output<S>>> {
  let res: Response;
  try {
    res = await fetch(url, { headers: { Accept: "application/json" } });
  } catch (e: unknown) {
    return err({ kind: "network", message: e instanceof Error ? e.message : String(e) });
  }

  if (!res.ok) return err({ kind: "http", status: res.status });

  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) {
    return err({
      kind: "invalid-response",
      issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    });
  }
  return ok(parsed.data);
}

export async function findNearbyDonors(query: NearbyQuery): Promise<Result<DonorPage>> {
  const q = NearbyQuerySchema.parse(query);   // validate our own input; applies the default
  const params = new URLSearchParams({
    lat: String(q.lat),
    lng: String(q.lng),
    group: q.group,
    radiusKm: String(q.radiusKm),
  });
  return getJson(`${BASE_URL}/donors/nearby?${params}`, DonorPageSchema);
}

// Turn any ApiError into a message for the UI. The never check proves every kind is handled.
export function describeError(e: ApiError): string {
  switch (e.kind) {
    case "network":
      return "No connection. Check your internet and try again.";
    case "http":
      return e.status === 404 ? "Not found." : `Server error (${e.status}).`;
    case "invalid-response":
      return "The server sent data in an unexpected format.";
    default: {
      const unreachable: never = e;
      return unreachable;
    }
  }
}
```

### 4. Using it

```typescript
// src/lib/bloodbridge/demo.ts
import { describeError, findNearbyDonors } from "./client.js";

const result = await findNearbyDonors({ lat: 32.5731, lng: 74.1005, group: "O-" });

if (result.ok) {
  for (const d of result.value.items) {        // d: Donor
    console.log(`${d.name} (${d.bloodGroup}) ${d.distanceKm.toFixed(1)} km`);
  }
} else {
  console.error(describeError(result.error));  // result.error: ApiError
}

// findNearbyDonors({ lat: 32.57, lng: 74.1, group: "C+" });
// error TS2322: Type '"C+"' is not assignable to type '"A+" | "A-" | ... | "O-"'.
```

Walk through what each layer guarantees:

- **At compile time**, the caller cannot pass a wrong blood group, forget `lat`, or use `result.value` before checking `result.ok`. Adding a new `ApiError` kind makes `describeError` fail to compile until the UI handles it.
- **At runtime**, a response that does not match `DonorPageSchema` (a renamed field, a `null` where a number was expected, an HTML error page from a proxy) becomes a clear `invalid-response` error with the exact paths, instead of `Cannot read properties of undefined` somewhere inside a React component.
- **One source of truth**: if the API team changes `distanceKm` to `distanceMetres` in the shared schema, the TypeScript build of the dashboard fails at every line that reads `distanceKm`.

> **Try it:** Build this module in a fresh folder with `npm pkg set type=module`, `npm install zod` and `npm install -D typescript @types/node tsx`. Run `demo.ts` with `npx tsx src/lib/bloodbridge/demo.ts` (tsx maps the `.js` imports to the `.ts` files). To test without a server, temporarily point the request at a `data:` URL: Node's `fetch` accepts `data:application/json,{"items":[],"total":0,"page":1,"pageSize":20}`. Then change `"total":0` to `"total":"0"` and watch the `invalid-response` error list `total: Invalid input: expected number, received string`. Finally run `npx tsc --noEmit` after deleting the `"network"` case in `describeError`.

> **Key idea:** Types at the core, validation at the edges. Inside your program, trust the types and let the compiler do the work. At every boundary where data enters (HTTP, storage, environment, AI responses), validate once and convert `unknown` into a typed value.

## TypeScript cheat sheet

| Goal | Syntax |
|---|---|
| Annotate | `let x: string`, `function f(a: number): boolean` |
| Optional / readonly property | `{ phone?: string; readonly id: string }` |
| Array / tuple | `string[]`, `readonly number[]`, `[lat: number, lng: number]` |
| Union / intersection | `A \| B`, `A & B` |
| Literal union from a list | `const X = [...] as const; type T = (typeof X)[number]` |
| Dictionary | `Record<string, number>` or `Map<string, number>` |
| Narrow | `typeof`, `instanceof`, `"key" in obj`, `switch (x.kind)` |
| Exhaustive check | `const n: never = x` in `default` |
| Type guard | `function isX(v: unknown): v is X` |
| Assertion function | `function assertX(v: unknown): asserts v is X` |
| Generic | `function f<T>(x: T): T`, `<T extends { id: string }>` |
| Keys / property type | `keyof T`, `T["key"]`, `T[number]` |
| Type of a value | `typeof value`, `ReturnType<typeof fn>` |
| Derive shapes | `Partial`, `Required`, `Pick`, `Omit`, `Readonly`, `Record` |
| Union filtering | `Exclude<U, X>`, `Extract<U, X>`, `NonNullable<T>` |
| Async result type | `Awaited<ReturnType<typeof fn>>` |
| Mapped type | `{ [K in keyof T]?: T[K] }` |
| Conditional / infer | `T extends Promise<infer V> ? V : T` |
| Template literal type | `` `${Entity}:${Action}` `` |
| Check without widening | `const config = {...} satisfies Config` |
| Type-only import | `import type { X } from "./x.js"` |
| Runtime validation | `Schema.safeParse(data)`, `type T = z.infer<typeof Schema>` |
| Type-check only | `npx tsc --noEmit` |

## Chapter summary

- TypeScript is a **superset** of JavaScript that adds a compile-time type checker. Types are **erased**: they check your code, never your data.
- TypeScript uses **structural typing**: types are compatible if their shapes match, whatever their names.
- Install it per project, type-check with `tsc --noEmit`, and remember that Node.js, `tsx`, SWC and Next.js only **strip** types without checking them. Node.js can run erasable TypeScript directly; `enum`, `namespace` and parameter properties are not erasable.
- Annotate parameters and boundaries; let **inference** and **contextual typing** handle the rest. `const` gives literal types, `let` widens.
- `any` turns checking off, `unknown` demands proof before use, and `never` marks impossible values.
- Object types support `?` (may be missing) and `readonly` (compile-time, shallow). Fresh object literals get **excess property checks**.
- `interface` describes extendable object shapes and supports **declaration merging**; `type` can name any type, including unions and computed types.
- **Unions** (`|`) mean "one of", **intersections** (`&`) mean "all of", and unions of **literal types** describe closed sets of values.
- **Narrowing** follows `typeof`, truthiness, `in`, `instanceof` and discriminants. **Discriminated unions** with a `never` exhaustive check prove every case is handled. Type predicates and assertion functions are trusted completely, so keep them correct.
- **Generics** connect input types to output types; **constraints** say what a type parameter must support; a generic is not validation.
- `keyof`, `typeof`, indexed access, **mapped types**, **conditional types**, `infer` and **template literal types** compute new types; the **utility types** (`Partial`, `Pick`, `Omit`, `Record`, `ReturnType`, `Awaited`) are built from them.
- Prefer **literal unions** and `as const` over `enum` in new code. `satisfies` checks a value without losing its precise type; `as` and `!` silence the compiler. **Brands** give deliberate nominal types.
- Classes add parameter properties, compile-time `private` (vs runtime `#private`), `abstract`, `implements` and `override`.
- NestJS uses **experimental decorators** and `emitDecoratorMetadata`, which keeps constructor parameter types at runtime for dependency injection; inject classes or tokens, not interfaces.
- `.d.ts` files describe JavaScript; types come bundled with packages, from `@types/*`, or from your own `declare module` and **module augmentation**.
- Use **Zod** to validate data at every boundary and infer the types from the schemas. `parse` throws, `safeParse` returns a result; schemas have an input and an output type.
- In React, type props with an interface, `children` as `ReactNode`, events as `ChangeEvent<...>`, and give empty state a type argument. In NestJS, DTOs are decorated classes and `PartialType` is the runtime version of `Partial`.
- Read errors by code, location and the **last line** of the chain, and fix the type where the value is created.

## Key terms

| Term | Simple meaning |
|---|---|
| TypeScript | JavaScript plus a compile-time type checker |
| Superset | A language that contains another language completely and adds to it |
| Type erasure | Removing all type information when compiling to JavaScript |
| Structural typing | Comparing types by their shape, not their name |
| Type annotation | A written type, such as `: string` |
| Type inference | The compiler working out a type from a value |
| Contextual typing | Inferring a type from where a value is used, such as a callback |
| Literal type | A type with exactly one value, such as `"O+"` |
| Widening | Turning a literal type into its general type (`"O+"` into `string`) |
| `any` | A type that switches checking off |
| `unknown` | A type that accepts anything but must be narrowed before use |
| `never` | The type with no values; marks impossible cases |
| Tuple | A fixed-length array with a type per position |
| Union type | A value that may be one of several types (`A \| B`) |
| Intersection type | A value that is all of several types at once (`A & B`) |
| Narrowing | Refining a wide type to a narrower one using runtime checks |
| Discriminated union | A union whose members share a literal "tag" property |
| Type predicate | A return type `x is T` that narrows when the function returns true |
| Assertion function | A function with `asserts x is T` that throws if the check fails |
| Generic | A type or function with a type parameter, such as `Page<T>` |
| Constraint | A limit on a type parameter, such as `T extends { id: string }` |
| Utility type | A built-in generic type that transforms types, such as `Partial` |
| Mapped type | A type built by looping over keys, `{ [K in keyof T]: ... }` |
| Conditional type | A type chosen by a test, `T extends U ? X : Y` |
| `infer` | Declares a type variable to capture part of a matched type |
| Template literal type | A string type built with backticks, such as `` `on${string}` `` |
| `satisfies` | Checks a value against a type without changing the value's type |
| Type assertion | `as T`: telling the compiler to treat a value as `T`, unchecked |
| Brand | A fake property that makes structurally equal types incompatible |
| Decorator | A function attached with `@` that runs when a class is defined |
| Declaration file | A `.d.ts` file containing only types for JavaScript code |
| `@types` | Community-maintained type packages for JavaScript libraries |
| Module augmentation | Adding to a type declared by a library |
| Schema | A runtime description of a data shape used to validate data (Zod) |
| DTO | Data transfer object: the class describing a request's data in NestJS |

## Exercises

1. Create a project with `npm init -y`, `npm pkg set type=module` and `npm install -D typescript @types/node`. Run `npx tsc --init`, write `src/index.ts` that imports a function from `src/geo.ts`, and run it three ways: with `tsc` then `node dist/index.js`, with `node src/index.ts`, and with `npx tsx src/index.ts`. Then add a deliberate type error and note which of the three ways reports it.
2. Without running it, write down the inferred type of each: `const a = "O+"`, `let b = "O+"`, `const c = [1, "x"]`, `const d = { group: "O+" }`, `const e = { group: "O+" } as const`. Check each by hovering in VS Code.
3. Write a function `parseAge(input: unknown): number` that accepts a number or a numeric string, throws a clear error otherwise, and returns an integer. Use only narrowing, no `as`.
4. Define `BLOOD_GROUPS` as an `as const` array, derive the `BloodGroup` union from it, and write a type guard `isBloodGroup(s: string): s is BloodGroup`. Use it to filter `["O+", "C+", "AB-"]` into a `BloodGroup[]`.
5. Model BloodBridge notifications as a discriminated union of `"sms"`, `"push"` and `"email"` with different fields. Write `deliver(n: Notification): string` with a `switch` and an exhaustive `never` check. Add a fourth kind, `"whatsapp"`, and read the compiler error.
6. Given an `interface Donor` with `id`, `name`, `phone`, `bloodGroup`, `passwordHash` and `createdAt`, use utility types to define `CreateDonorInput` (no `id`, `passwordHash`, `createdAt`), `UpdateDonorInput` (all optional) and `PublicDonor` (only `id`, `name`, `bloodGroup`). Explain why `Pick` is safer than `Omit` for `PublicDonor`.
7. Write a generic `groupBy<T, K extends PropertyKey>(items: T[], key: (item: T) => K): Record<K, T[]>` and use it to group donors by blood group. Check that the result's keys are typed.
8. Write your own `MyPartial`, `MyRequired`, `MyPick` and `MyReturnType` using mapped and conditional types, and test each with `const x: MyPick<Donor, "id"> = ...` style assignments.
9. Write a template literal type `EventName` for the entities `"device"` and `"alert"` and the actions `"created"` and `"resolved"`, then a function `on(event: EventName, handler: () => void)`. Confirm that `on("device:create", ...)` is an error.
10. Rewrite a small `enum Status { Open = "OPEN", Closed = "CLOSED" }` as an `as const` object with a derived type. Show that both `Status.Open` and the plain string `"OPEN"` are accepted by a function taking `Status`.
11. Write an `env.ts` for a NestJS or FastAPI-calling Node service with Zod: `DATABASE_URL` (URL), `PORT` (number, default 3000), `JWT_SECRET` (at least 32 characters) and `NODE_ENV` (one of three values). Start the program with a missing variable and confirm it exits with a readable message that does not print any secret.
12. Write a React `SearchForm` component in `.tsx` with typed props (`onSearch: (q: { group: BloodGroup; radiusKm: number }) => void`), typed `ChangeEvent` and `FormEvent` handlers, and state for both fields. Run `tsc --noEmit` on it.
13. In a NestJS project, create `CreateDonorDto` with class-validator decorators and `UpdateDonorDto` with `PartialType`. Enable `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, then send a body with an extra `isAdmin: true` field using `curl` and observe the 400 response.
14. Build the typed API client from section 15.27, test it with a `data:` URL, and add an `invalid-response` test by sending a wrong type. Then add a new `ApiError` kind `"timeout"` using `AbortSignal.timeout(5000)` in `fetch`, and let the exhaustive check guide you to every place that must change.

## Interview questions

> **Interview:** What is the difference between `any`, `unknown` and `never`?

`any` disables type checking for a value: it can be assigned to and from anything, and any operation on it is allowed, so errors surface only at runtime. `unknown` also accepts any value, but you cannot use it until you narrow it with checks such as `typeof`, `instanceof` or a schema, so it is the safe type for untrusted input and `catch` variables. `never` is the empty type with no values; it is the return type of functions that always throw, and it is what remains after every member of a union has been handled, which makes it the basis of exhaustive checks.

> **Interview:** Do TypeScript types exist at runtime? What are the consequences?

No. The compiler erases types when it produces JavaScript, with small exceptions such as enums, which generate objects, and decorator metadata, which records constructor parameter types. The consequence is that TypeScript cannot check data from outside the program, such as HTTP bodies, JSON files, environment variables or API responses, and an annotation like `body: CreateDonorDto` is only a promise. That is why applications validate at their boundaries with `class-validator` in NestJS or a schema library such as Zod, ideally inferring the static types from the same schemas so the two cannot drift.

> **Interview:** When would you use `type` and when `interface`?

Both describe object shapes and behave the same for most uses. `interface` supports declaration merging and `extends`, gives clearer errors when extending, and is the natural choice for object shapes that other code may extend, including augmenting library types such as Express's `Request`. `type` aliases can name any type: unions, tuples, function types, mapped and conditional types, so anything computed must be a `type`. In practice I use `type` for unions and derived types, either for plain objects as long as the codebase is consistent, and `interface` where augmentation or public extension is expected.

> **Interview:** What is a discriminated union and why is it useful?

It is a union of object types that all have a common property with a distinct literal value, such as `type: "location" | "alert" | "lock"`. Checking that property in an `if` or `switch` narrows the value to exactly one member, so TypeScript knows which other fields exist in each branch. Combined with a `default` branch that assigns the value to `never`, the compiler reports an error whenever a new member is added and some code does not handle it. It is the standard way to model events, API results, state machines and Redux-style actions.

> **Interview:** Explain generics with an example, and the role of constraints.

Generics are type parameters that let one function or type work with many types while keeping the relationship between inputs and outputs. For example, `function first<T>(items: T[]): T | undefined` returns a `Donor` when given `Donor[]` and a `string` when given `string[]`, whereas an `any` version would lose the type. A constraint such as `<T extends { id: string }>` restricts which types are allowed and lets the function use `item.id` while still returning the full `T`. `K extends keyof T` is a common constraint that makes property access like `item[key]` fully typed.

> **Interview:** What does `satisfies` do, and how is it different from a type annotation or `as`?

`satisfies` checks that an expression is assignable to a type but keeps the expression's own inferred type. An annotation also checks, but replaces the inferred type with the annotated one, so exact keys and literal values are lost. `as` does not check assignability in any meaningful way; it simply tells the compiler to treat the value as the type, so it can hide bugs. `satisfies` is ideal for configuration objects, theme tokens and route tables where you want validation against a general type and precise types for later use.

> **Interview:** How does NestJS dependency injection work with TypeScript if types are erased?

NestJS projects enable `experimentalDecorators` and `emitDecoratorMetadata`. When a class has a decorator such as `@Injectable()` or `@Controller()`, the compiler emits metadata called `design:paramtypes` that lists the constructor parameter types as runtime values, which works because those types are classes. NestJS reads this metadata via `reflect-metadata` to know which providers to inject. This is why injecting an interface fails, since it is erased and recorded as `Object`, and why such dependencies need an injection token with `@Inject()`, and why constructor dependencies must not be imported with `import type`.

> **Interview:** What are conditional types and `infer`? Give a practical use.

A conditional type selects one of two types based on assignability, written `T extends U ? X : Y`. When `T` is a type parameter and receives a union, it is applied to each member separately, which is how `Exclude` and `NonNullable` work. Inside the `extends` clause, `infer` introduces a type variable that TypeScript fills in by pattern matching, so `T extends Promise<infer V> ? V : T` extracts what a promise resolves to. Built-ins such as `ReturnType`, `Parameters` and `Awaited` are written this way, and libraries like Prisma use the same techniques to compute the exact result type of a query from its `select` argument.

> **Interview:** Should you use enums in TypeScript?

Enums are one of the few TypeScript features that generate runtime code, which makes them incompatible with Node.js type stripping and `erasableSyntaxOnly`. String enums are nominal, so plain strings from JSON must be converted, while numeric enums still accept computed numbers. For new code I prefer string literal unions, with an `as const` array or object when I need the values at runtime, because they are erased, accept plain strings and autocomplete well. I still use enums where a library or existing codebase expects them, such as some Prisma or NestJS Swagger code.

> **Interview:** How do you keep frontend and backend types in sync in a TypeScript full-stack project?

Define the contract once and derive everything else from it. In a monorepo, a shared package can hold Zod schemas that both the Next.js app and the NestJS API import; the API validates requests with them, the frontend validates forms and responses with them, and both use `z.infer` for their types. Alternatively, generate a typed client from the API's OpenAPI document, which also serves non-TypeScript clients such as a Flutter app. Either way, a breaking change to the contract fails type-checking in CI on both sides before it reaches production.
