# Chapter 50: Revision Notes: TypeScript

These notes are for quick review before an exam, an interview or a new job. They cover the TypeScript you use every day in Next.js, NestJS and Node.js: the type system, narrowing, generics, the type operators, utility types, `satisfies`, classes and decorators, declaration files, runtime validation with Zod, and typing React components and NestJS DTOs. Each section is short and ends with a pointer to the full explanation in Chapter 15 (TypeScript). For the runtime underneath, such as closures, the event loop, promises and modules, read Chapter 14 (JavaScript in Depth) and the JavaScript notes in Chapter 49. For `tsconfig.json` field by field, see Chapter 8 (Anatomy of a Project).

**What you will revise in this chapter**

- What TypeScript is, type erasure and structural typing
- The toolchain: `tsc`, `--noEmit`, running `.ts` with Node.js, and the strict flags
- Inference, widening, `any`, `unknown`, `never` and `void`
- Arrays, tuples, object types, `type` vs `interface`
- Unions, intersections, literal types and every kind of narrowing
- Functions, overloads and generics with constraints
- `keyof`, `typeof`, indexed access, `as const`, utility types, mapped, conditional and template literal types
- Enums vs unions, `satisfies`, `as`, `!` and branded types
- Classes, decorators, modules and `.d.ts` files
- Zod, React props and NestJS DTOs, and how to read error messages

> **Analogy:** Chapter 15 compared types to a house **blueprint** and the compiler to a **building inspector** who checks the blueprint before building starts. The inspector goes home when people move in. Anything that arrives at the front door later, such as a JSON body or a form value, needs a **security guard**, which is runtime validation. Keep this picture in mind for every section below.

## 50.1 What TypeScript is

- TypeScript is a **superset** of JavaScript: every valid JavaScript file is valid TypeScript syntax, and TypeScript adds type annotations on top.
- Types are **erased**. The compiler checks them and then deletes them, so the JavaScript that runs has no types in it.
- The type system is **structural**: two types are compatible if their shapes match, whatever their names are.
- Typing is **gradual**: you can type a file a little at a time and use `any` or JSDoc while you migrate.

```typescript
interface Point { lat: number; lng: number }

class GpsFix { constructor(public lat: number, public lng: number) {} }

function show(p: Point): string {
  return `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;
}

show(new GpsFix(24.86, 67.0)); // OK: same shape, different name (structural)
show({ lat: 24.86, lng: 67.0 }); // OK: object literal with the right shape
```

> **Remember:** Types check your code, never your data. A value that arrives over the network has whatever shape the sender gave it, whatever your types say.

> **From the past:** In October 2012 Microsoft released **TypeScript 0.8** as an open-source project. Its lead designer was **Anders Hejlsberg**, who had earlier created Turbo Pascal and led the design of C#. The team chose to follow JavaScript's own syntax and add only types, instead of inventing a new language. That choice meant any JavaScript file was already a valid start, which is a large part of why teams could adopt it one file at a time.

> **In one line:** TypeScript is JavaScript plus a compile-time checker whose types disappear before the code runs.

Full detail: Chapter 15, section 15.1

## 50.2 Tooling, running and strict mode

- `npm install -D typescript` installs the compiler. `npx tsc --init` writes a starter `tsconfig.json`.
- `npx tsc` type-checks and writes `.js` files. `npx tsc --noEmit` only type-checks, which is what CI and bundled apps usually run.
- Recent Node.js versions can run `.ts` files directly by **stripping types**. They do not type-check, so you still run `tsc --noEmit`.
- Type stripping only removes syntax. Features that generate code, such as `enum` and constructor parameter properties, need a real compiler. The `erasableSyntaxOnly` flag (TypeScript 5.8) reports them.

| Command or flag | What it does |
|---|---|
| `npx tsc` | Type-check and emit JavaScript |
| `npx tsc --noEmit` | Type-check only |
| `node src/index.ts` | Run with type stripping (recent Node.js), no checking |
| `"strict": true` | Turns on `strictNullChecks`, `noImplicitAny` and the rest of the strict family |
| `"noUncheckedIndexedAccess": true` | `arr[i]` and `record[key]` include `undefined` |
| `"verbatimModuleSyntax": true` | Keeps imports exactly as written, forces `import type` for types |

> **Common mistake:** Thinking that because `node app.ts` or `tsx` runs the file, the types are correct. Both tools only remove types. Add `"typecheck": "tsc --noEmit"` to `package.json` scripts and run it in CI, or broken types will reach production silently.

> **Looking ahead:** In March 2025 the TypeScript team announced a port of the compiler to Go, planned to ship as TypeScript 7, with large speed-ups in type-checking. Expect CI checks and editor errors to get much faster, and some tools that use the compiler's internal API to need updates. Learn the `tsconfig` options well now, because they carry over unchanged.

Full detail: Chapter 15, sections 15.2 and 15.22

## 50.3 Annotations, inference and widening

- An **annotation** states a type: `let radiusKm: number = 10`.
- **Inference** works the type out from the value. Let inference do the work for local variables.
- `const` keeps the **literal type** (`"O+"`), while `let` **widens** to the general type (`string`), because a `let` can change.
- **Contextual typing** gives callback parameters their types from where the callback is used.
- Annotate function parameters, exported function return types and empty values (`[]`, `null`) that will be filled later.

```typescript
const group = "O+";        // type "O+"
let other = "O+";          // type string (widened)
const ids: string[] = [];  // clear

const names = ["Ali", "Sara"];
names.map((n) => n.toUpperCase()); // n: string from context
```

> **Remember:** Annotate at the boundaries (parameters, exported returns, public APIs) and infer inside. Too many annotations add noise and can hide a more exact inferred type.

Full detail: Chapter 15, section 15.3

## 50.4 `any`, `unknown`, `never` and `void`

- `any` switches the checker off for that value, and the "off" spreads to everything it touches.
- `unknown` accepts any value but lets you do nothing with it until you narrow it. Use it for `JSON.parse`, `catch` variables and external input.
- `never` is the type with no values: a function that always throws, an impossible branch, an empty union.
- `void` means "the return value is not used". A function returning `void` may still return `undefined`.
- With `strict`, `catch (err)` gives `err` the type `unknown`, so you must check it first.

```typescript
function parseAge(input: unknown): number {
  if (typeof input === "number") return Math.trunc(input);
  if (typeof input === "string" && input.trim() !== "" && !Number.isNaN(Number(input))) {
    return Math.trunc(Number(input));
  }
  throw new Error("age must be a number");
}

function fail(message: string): never {
  throw new Error(message);
}

try {
  parseAge({});
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err); // err: unknown
  console.log(msg);
}
```

| Type | Can hold | Can use without checks | Typical use |
|---|---|---|---|
| `any` | Anything | Yes (unsafe) | Migration, last resort |
| `unknown` | Anything | No | External input, `catch` |
| `never` | Nothing | Not applicable | Exhaustive checks, throwing functions |
| `void` | `undefined` | Not applicable | Callbacks whose result is ignored |

> **In one line:** `any` says "trust me", `unknown` says "prove it", and `never` says "this cannot happen".

> **Common mistake:** Writing `const data = JSON.parse(text)` and using `data.user.name` directly. `JSON.parse` returns `any`, so nothing is checked. Write `const data: unknown = JSON.parse(text)` and validate it with a schema first.


Full detail: Chapter 15, section 15.4

## 50.5 Arrays, tuples and object types

- Arrays: `string[]` or `Array<string>`. Read-only: `readonly string[]` or `ReadonlyArray<string>`.
- **Tuples** have a fixed length and a type per position: `[lat: number, lng: number]`.
- Object types describe shapes. `phone?: string` is **optional**, `readonly id: string` cannot be reassigned.
- `Record<string, number>` or an **index signature** `{ [key: string]: number }` types dictionaries.
- **Excess property checks** reject unknown keys in a fresh object literal, but not in a variable passed later.

```typescript
type LatLng = readonly [lat: number, lng: number];

interface Donor {
  readonly id: string;
  name: string;
  phone?: string;
  location: LatLng;
}

const stock: Record<string, number> = { panadol: 40, brufen: 0 };

const d: Donor = { id: "d1", name: "Sara", location: [24.86, 67.0] };
// d.id = "d2";              // Error: id is read-only
// const bad: Donor = { id: "x", name: "A", location: [0, 0], age: 3 }; // excess property
```

> **Common mistake:** Trusting `stock["aspirin"]` to be a `number`. Without `noUncheckedIndexedAccess`, TypeScript says the type is `number` even when the key does not exist and the real value is `undefined`. Turn the flag on, or use a `Map` and check the result of `get`.

Full detail: Chapter 15, sections 15.5 and 15.6

## 50.6 `type` vs `interface`

- Both describe object shapes and are interchangeable for most code.
- Only `type` can name unions, tuples, primitives, mapped and conditional types.
- `interface` uses `extends` and supports **declaration merging**: two declarations with the same name join into one.
- Merging is how libraries let you add fields, for example to Express's `Request` type.
- A common team rule: `interface` for object shapes and classes, `type` for everything else. Be consistent.

```typescript
type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

interface Person { name: string }
interface Donor extends Person { group: BloodGroup }

type Admin = Person & { role: "admin" }; // the type-alias way to combine

interface AppConfig { apiUrl: string }
interface AppConfig { timeoutMs: number } // merged: AppConfig has both fields
const cfg: AppConfig = { apiUrl: "/api", timeoutMs: 5000 };
```

> **Difference:** **`type` vs `interface`.** A `type` alias is a name for any type and is closed once declared. An `interface` only describes object shapes but can be reopened and merged, and its `extends` reports conflicts more clearly than `&`. Use `interface` when others may need to extend the shape, and `type` for unions and computed types.

> **Remember:** `interface` cannot describe a union. `type Result = Ok | Err` must be a `type` alias.


Full detail: Chapter 15, section 15.7

## 50.7 Unions, literals and intersections

- A **union** `A | B` means "one of these". You may only use members that all options share until you narrow.
- A **literal type** is one exact value, such as `"pending"` or `404`. Unions of literals replace most enums.
- An **intersection** `A & B` means "all of these at once". It combines object shapes.
- Intersecting incompatible primitives gives `never`: `string & number` has no values.
- `T | null` together with `strictNullChecks` is how TypeScript models "might be missing".

```typescript
type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";

type Timestamps = { createdAt: Date; updatedAt: Date };
type Order = { id: string; status: OrderStatus; totalPaisa: number } & Timestamps;

function label(status: OrderStatus): string {
  return status.toUpperCase(); // fine: every member is a string
}
```

> **Real-world example:** An online store like Daraz could model an order's life as `"pending" | "paid" | "packed" | "shipped" | "delivered" | "cancelled"`. A typo such as `"shiped"` in any service then fails to compile. Adding a new status `"returned"` makes the compiler point at every `switch` that does not handle it yet, once those switches use the exhaustive check from the next section.

> **Remember:** On an unnarrowed union you can only use members that every option has. Narrow first, then read the special fields.


Full detail: Chapter 15, section 15.8

## 50.8 Narrowing and discriminated unions

- **Narrowing** is how TypeScript shrinks a union inside a branch, based on a check you wrote.
- Built-in guards: `typeof`, truthiness, `===`, `in`, `instanceof` and `Array.isArray`.
- A **discriminated union** gives each member a shared literal field such as `kind`. Switching on it narrows to one member.
- Exhaustiveness: assign the value to `never` in `default`. A new member then causes a compile error.
- A **type predicate** `v is X` writes your own guard. An **assertion function** `asserts v is X` throws instead of returning `false`.

```typescript
type SocketEvent =
  | { kind: "location"; deviceId: string; lat: number; lng: number }
  | { kind: "alert"; deviceId: string; level: "low" | "high" }
  | { kind: "lock"; deviceId: string; locked: boolean };

function handle(e: SocketEvent): string {
  switch (e.kind) {
    case "location": return `${e.deviceId} at ${e.lat},${e.lng}`;
    case "alert":    return `${e.deviceId} alert ${e.level}`;
    case "lock":     return `${e.deviceId} locked=${e.locked}`;
    default: {
      const unreachable: never = e; // error here if a kind is not handled
      return unreachable;
    }
  }
}

function isString(v: unknown): v is string {
  return typeof v === "string";
}
```

| Guard | Narrows | Example |
|---|---|---|
| `typeof` | Primitives, functions | `typeof x === "string"` |
| `in` | Object members by key | `if ("lat" in e)` |
| `instanceof` | Class instances | `if (err instanceof HttpError)` |
| Discriminant | Union members | `switch (e.kind)` |
| Predicate | Anything you check | `function isDonor(v): v is Donor` |

> **Common mistake:** Using truthiness to narrow numbers or strings. `if (count)` is false for `0` and `if (name)` is false for `""`, so a valid stock count of zero is treated as missing. Compare with `!== undefined` or `!= null` when zero or empty string are valid values.

> **From the past:** **TypeScript 2.0**, released in September 2016, added `strictNullChecks`. Before it, `null` and `undefined` could be assigned to every type, so `user.name` compiled even when `user` might be `null`. The same release added the `never` type and made narrowing far more precise. Many large codebases spent months switching the flag on, and most of the bugs it found were real.

Full detail: Chapter 15, section 15.9

## 50.9 Functions and overloads

- Type parameters and, for exported functions, the return type: `function f(a: number): string`.
- `b?: number` is optional (type `number | undefined`). `b = 10` has a default and is optional for callers.
- Rest parameters are arrays: `(...ids: string[])`.
- A function type: `type Handler = (event: SocketEvent) => void`.
- **Overloads** list several call signatures above one implementation. Prefer a union parameter when the return type does not change.
- `this` can be typed as a fake first parameter: `function f(this: HTMLElement)`.

```typescript
type Formatter = (amountPaisa: number, currency?: string) => string;

const formatPrice: Formatter = (amountPaisa, currency = "PKR") =>
  `${currency} ${(amountPaisa / 100).toFixed(2)}`;

function sum(...values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

// Overloads: the return type depends on the argument
function find(id: string): { id: string };
function find(ids: string[]): { id: string }[];
function find(arg: string | string[]) {
  return Array.isArray(arg) ? arg.map((id) => ({ id })) : { id: arg };
}
```

> **Remember:** `currency?: string` gives the body a `string | undefined` that you must check. `currency = "PKR"` gives the body a plain `string`, because the default fills the gap. Callers see both as optional, so prefer a default when one makes sense.

Full detail: Chapter 15, section 15.10

## 50.10 Generics

- A **generic** is a type parameter, like `T`, that links the types of inputs and outputs.
- TypeScript usually infers `T` from the arguments, so you rarely write `f<string>(...)`.
- A **constraint** `T extends { id: string }` says what `T` must at least have.
- `K extends keyof T` gives typed property access: the result type is `T[K]`.
- Generic types and classes: `ApiResponse<T>`, `Repository<T>`, `Result<T, E>`.
- A generic `fetchJson<T>()` does not check anything at runtime. It is a type assertion in disguise unless you validate.

```typescript
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

const n = first([3, 1, 2]);                     // number | undefined
const g = getProp({ group: "O+", age: 30 }, "age"); // number
const r: Result<number> = { ok: false, error: "not found" };
```

> **Common mistake:** Writing `async function fetchJson<T>(url: string): Promise<T> { return (await fetch(url)).json(); }` and believing the result is checked. `json()` returns `any`, and `T` is only what you claimed. Validate with a Zod schema and infer `T` from it instead (section 50.18).

> **In one line:** Generics let one function work for many types while remembering which type went in.

Full detail: Chapter 15, section 15.11

## 50.11 Type operators: `keyof`, `typeof`, indexed access and `as const`

- `keyof T` is the union of `T`'s keys: `keyof Donor` is `"id" | "name" | ...`.
- `typeof value` in a type position gives the type of a JavaScript value.
- **Indexed access** `T["key"]` reads one property's type. `T[number]` reads an array's element type.
- `as const` makes a value deeply `readonly` and keeps every literal type.
- Together they let you write a list once and derive the type from it, so the two never drift apart.

```typescript
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
type BloodGroup = (typeof BLOOD_GROUPS)[number]; // "A+" | "A-" | ... | "O-"

const defaults = { radiusKm: 10, cooldownDays: 90 };
type Defaults = typeof defaults;        // { radiusKm: number; cooldownDays: number }
type DefaultKey = keyof Defaults;       // "radiusKm" | "cooldownDays"
type Radius = Defaults["radiusKm"];     // number
```

> **Remember:** `typeof` in a value position (`typeof x === "string"`) is JavaScript and runs at runtime. `typeof` in a type position (`type T = typeof x`) is TypeScript and is erased.

Full detail: Chapter 15, section 15.12

## 50.12 Utility types

- Utility types are built-in generic types that transform other types. Learn the common ones by heart.
- Use them to derive DTOs and form types from one main type instead of copying fields.
- `Partial` for updates, `Omit` for create inputs, `Pick` for list views, `Record` for lookup tables.
- `ReturnType`, `Parameters` and `Awaited` pull types out of functions you do not control.

| Utility | Result | Typical use |
|---|---|---|
| `Partial<T>` | Every property optional | PATCH body |
| `Pick<T, K>` | Only keys `K` | List card, public profile |
| `Omit<T, K>` | All keys except `K` | Create input without `id` |
| `Record<K, V>` | Object with keys `K` and values `V` | Lookup tables |
| `Exclude<U, X>` | Union members not assignable to `X` | Remove a status |
| `Extract<U, X>` | Union members assignable to `X` | Keep some statuses |
| `NonNullable<T>` | `T` without `null` and `undefined` | After a check |
| `ReturnType<F>` | A function's return type | Types of library helpers |
| `Awaited<T>` | The value inside a promise | Result of an async function |

```typescript
interface Patient {
  id: string;
  mrn: string;
  name: string;
  dateOfBirth: string;
  diagnosis?: string;
  createdAt: Date;
}

type CreatePatientInput = Omit<Patient, "id" | "createdAt">;
type UpdatePatientInput = Partial<CreatePatientInput>;
type PatientListItem = Pick<Patient, "id" | "name" | "mrn">;
```

> **Real-world example:** A hospital system could keep one `Patient` type and derive `PatientListItem` with `Pick` for the ward screen, so the list view never even has the `diagnosis` field to show by accident. The reception form would use `Omit<Patient, "id" | "createdAt">`. When a new required field such as `cnic` is added to `Patient`, the create form stops compiling until it collects it.

> **Common mistake:** Copying fields from `Patient` into a new `PatientForm` type by hand. The copies drift apart when `Patient` changes. Derive with `Omit`, `Pick` and `Partial` so one edit updates every use.


Full detail: Chapter 15, section 15.13

## 50.13 Mapped, conditional and template literal types

- A **mapped type** loops over keys: `{ [K in keyof T]: ... }`. Add or remove modifiers with `?`, `-?`, `readonly` and `-readonly`.
- **Key remapping** with `as` renames or filters keys inside a mapped type.
- A **conditional type** `T extends U ? X : Y` picks a type. With a bare type parameter it **distributes** over a union.
- `infer` captures a part of a type inside a conditional, as in `T extends Promise<infer V> ? V : T`.
- **Template literal types** build string types: `` `${Entity}:${Action}` ``.

```typescript
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};
type RiderGetters = Getters<{ name: string; rating: number }>;
// { getName: () => string; getRating: () => number }

type Unwrap<T> = T extends Promise<infer V> ? V : T;
type A = Unwrap<Promise<number>>; // number

type Entity = "order" | "rider";
type Action = "created" | "assigned";
type EventName = `${Entity}:${Action}`; // "order:created" | "order:assigned" | ...
```

> **Real-world example:** A food delivery app like foodpanda could type its Socket.IO events as `` `${"order" | "rider"}:${"created" | "assigned" | "delivered"}` ``. A typo such as `"order:deliverd"` in the rider app then fails to compile. A mapped type over an `EventPayloads` interface can also tie each event name to the exact payload its handler receives.

> **From the past:** **TypeScript 2.8**, released in March 2018, added conditional types and the `infer` keyword. They let the standard library define `ReturnType`, `Exclude`, `Extract` and `NonNullable` in TypeScript itself instead of hard-coding them. Later releases built on the same idea: **TypeScript 4.1** in November 2020 added template literal types and key remapping with `as`. Libraries such as Prisma, tRPC and Zod depend on these features to compute types from your schemas.

> **Remember:** A conditional type distributes over a union only when the checked type is a bare type parameter. Wrap it as `[T] extends [U]` to stop that.


Full detail: Chapter 15, sections 15.14, 15.15 and 15.16

## 50.14 Enums vs union literals vs `as const`

- A TypeScript `enum` generates a real JavaScript object, so it is not erasable syntax.
- Numeric enums have reverse mapping and accept any number in older versions. String enums are **nominal**: a plain `"PAID"` is not accepted.
- A **union of string literals** has no runtime cost and works with plain strings from JSON.
- An **`as const` object** gives you both a runtime value (`Status.Paid`) and a derived union type.
- New code usually prefers unions or `as const` objects. You still meet enums in NestJS, Prisma and older code.

```typescript
// 1. Enum (generates code)
enum PaymentStatusEnum { Pending = "PENDING", Paid = "PAID" }

// 2. Union of literals (no runtime value)
type PaymentStatusUnion = "PENDING" | "PAID";

// 3. as const object (runtime value + type)
const PaymentStatus = { Pending: "PENDING", Paid: "PAID" } as const;
type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus]; // "PENDING" | "PAID"

function markPaid(s: PaymentStatus) { return s; }
markPaid(PaymentStatus.Paid); // OK
markPaid("PAID");             // OK as well
// const e: PaymentStatusEnum = "PAID"; // Error: string is not the enum
```

> **Difference:** **String `enum` vs `as const` object.** Both give you `X.Paid` in code and a type for parameters. The enum is nominal, generates code and fails under type stripping. The `as const` object is plain JavaScript with a derived union, so values read from JSON or the database fit it directly.

> **Looking ahead:** Node.js now strips types when it runs `.ts` files, and the `erasableSyntaxOnly` flag marks enums, namespaces and parameter properties as errors. Expect new templates and style guides to turn this flag on, which pushes code towards unions and `as const` objects. Write new code in the erasable style so it runs anywhere without a build step.

> **Remember:** Derive the union from the `as const` object with `(typeof X)[keyof typeof X]`, so the list of values is written only once.


Full detail: Chapter 15, section 15.17

## 50.15 `satisfies`, `as`, `!` and branded types

- `value as T` is a **type assertion**: you tell the compiler what the type is, and it believes you. No check happens at runtime.
- `x!` is the **non-null assertion**: it removes `null` and `undefined` from the type. If you are wrong, the crash happens later.
- `value satisfies T` checks that the value fits `T` but **keeps the value's own, more exact inferred type**.
- A **branded type** such as `string & { readonly __brand: "UserId" }` adds nominal typing on purpose, so two kinds of string id cannot be mixed up.
- Create branded values only in one checked function, such as a parser or validator.

```typescript
type Route = { path: string; auth: boolean };

const routes = {
  home: { path: "/", auth: false },
  wallet: { path: "/wallet", auth: true },
} satisfies Record<string, Route>;

routes.wallet.path; // OK, and keys are exactly "home" | "wallet"
// routes.profile;  // Error: property does not exist (an annotation would allow any key)

type AccountId = string & { readonly __brand: "AccountId" };
type TxnId = string & { readonly __brand: "TxnId" };

function toAccountId(s: string): AccountId {
  if (!/^PK\d{2}[A-Z]{4}\d{16}$/.test(s)) throw new Error("invalid IBAN");
  return s as AccountId; // the only place this assertion is allowed
}

function transfer(from: AccountId, to: AccountId, amountPaisa: number) {
  return { from, to, amountPaisa };
}
// transfer(txnId, ...) does not compile: a TxnId is not an AccountId
```

| Syntax | Checks the value fits | Changes the type you get | Runtime effect |
|---|---|---|---|
| `const x: T = v` | Yes | Yes, becomes `T` | None |
| `const x = v satisfies T` | Yes | No, keeps inferred type | None |
| `const x = v as T` | Only that types overlap | Yes, becomes `T` | None |
| `x!` | No | Removes `null \| undefined` | None |

> **Difference:** **Annotation vs `satisfies` vs `as`.** An annotation checks and then widens the value to the declared type, so exact keys and literals are lost. `satisfies` checks and keeps the exact type. `as` does not really check at all, it overrides. Reach for `satisfies` for config objects, and treat every `as` in a code review as a claim that needs a reason.

> **Real-world example:** A payments app like JazzCash or Easypaisa could brand `AccountId`, `WalletId` and `TxnId`. They are all strings in the database, and a function `refund(txnId, walletId)` with the two arguments swapped would compile without brands. With brands the mistake fails at compile time, and only the parser that validates an incoming id may create one.

> **From the past:** The `satisfies` operator arrived in **TypeScript 4.9** in November 2022. Developers had asked for years, in a long-running GitHub issue, for a way to check an object against a type without losing its exact inferred type. Before it, teams wrote small helper functions such as `defineConfig<T>(c: T)` just to get the same effect.

> **Common mistake:** Writing `const body = req.body as CreateOrderDto` and treating the body as checked. `as` only changes what the compiler believes. Parse the body with a schema or a validation pipe instead.


Full detail: Chapter 15, section 15.18

## 50.16 Classes and decorators

- Access modifiers: `public` (default), `protected`, `private`. They are compile-time only. JavaScript `#field` is private at runtime too.
- **Parameter properties** `constructor(private readonly repo: Repo)` declare and assign a field in one step. They generate code, so they are not erasable.
- `strictPropertyInitialization` requires every field to be set in the constructor, or marked `!` or optional.
- NestJS uses the older **experimental decorators** with `emitDecoratorMetadata`, which records constructor parameter types so dependency injection can work after types are erased.

```typescript
// NestJS: these decorators need experimentalDecorators and emitDecoratorMetadata
import { Controller, Get, Injectable, Param } from "@nestjs/common";

@Injectable()
export class DonorsService {
  findOne(id: string) { return { id, group: "O+" }; }
}

@Controller("donors")
export class DonorsController {
  constructor(private readonly donors: DonorsService) {} // injected by type

  @Get(":id")
  findOne(@Param("id") id: string) { return this.donors.findOne(id); }
}
```

> **Remember:** TypeScript's `private` is checked only by the compiler. After compiling, `obj["donors"]` still works and the field shows in `JSON.stringify`. Use a JavaScript `#field` when privacy must hold at runtime.

Full detail: Chapter 15, sections 15.19 and 15.20

## 50.17 Modules, declaration files and `@types`

- Every file with an `import` or `export` is a **module** with its own scope.
- `import type { X }` imports only a type and is erased completely. With `verbatimModuleSyntax` you must use it for type-only imports.
- With `"module": "NodeNext"`, relative imports in ESM need the `.js` extension, even in `.ts` source.
- A **declaration file** (`.d.ts`) holds only types. Libraries ship them, or the community publishes them as `@types/name` from DefinitelyTyped.
- For an untyped package, write `declare module "name";` as a stop-gap, or a small typed declaration.
- **Module augmentation** adds fields to another library's types, for example `user` on Express's `Request`.

```typescript
// src/types/express.d.ts
import "express";

declare module "express-serve-static-core" {
  interface Request {
    user?: { id: string; role: "student" | "teacher" | "admin" };
  }
}
```

> **Real-world example:** A university LMS built on Express could augment `Request` with `user: { id, role }` once, in one `.d.ts` file. Every route handler that reads `req.user.role` is then typed, and a check such as `role === "techer"` fails to compile. Without augmentation each handler would cast `(req as any).user`, and the checker would see nothing.

> **Common mistake:** Writing `import { average } from "./math"` in a Node.js ESM project. The type-checker may accept it under older settings, but Node.js fails at runtime with "Cannot find module". Use `"module": "NodeNext"` so `tsc` reports the missing extension, and write `./math.js`.

Full detail: Chapter 15, section 15.21

## 50.18 Runtime validation with Zod

- Types are erased, so request bodies, form data, environment variables and LLM output must be checked at runtime.
- A **Zod schema** is a runtime validator. `z.infer<typeof Schema>` derives the TypeScript type from it, so there is one source of truth.
- `parse` returns the data or throws. `safeParse` returns `{ success: true, data }` or `{ success: false, error }`.
- Transforms and defaults make the **input type** and **output type** differ. `z.input` and `z.output` give each.
- `z.object` strips unknown keys by default. Use a strict object when extra keys should be an error.

```typescript
import { z } from "zod";

export const EnrolSchema = z.object({
  studentId: z.string().min(1),
  courseCode: z.string().regex(/^[A-Z]{2,4}-\d{3}$/),
  semester: z.enum(["spring", "fall"]),
  credits: z.number().int().min(1).max(4).default(3),
});

export type EnrolInput = z.input<typeof EnrolSchema>; // credits optional
export type Enrolment = z.infer<typeof EnrolSchema>;   // credits: number

const result = EnrolSchema.safeParse({ studentId: "s1", courseCode: "CS-101", semester: "fall" });
if (result.success) {
  console.log(result.data.credits); // 3
} else {
  console.log(result.error.issues);
}

const Env = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().int().default(3000),
  JWT_SECRET: z.string().min(32),
});
export const env = Env.parse(process.env); // throws at boot if anything is wrong
```

> **Difference:** **TypeScript types vs Zod schemas.** A type is checked once, by the compiler, against your own code, and costs nothing at runtime. A schema runs every time data arrives and checks the actual values. You need both: the schema guards the edge of the system, and the type it infers protects everything inside.

> **Looking ahead:** Zod, Valibot and ArkType now implement a shared interface called **Standard Schema**, so frameworks and form libraries can accept a schema from any of them. Expect more tools, including routers, API frameworks and LLM SDKs for structured output, to take "any Standard Schema" as input. The habit to build now is the same: one schema per boundary, with types inferred from it.

> **Common mistake:** Writing a Zod schema and a separate `interface` for the same data. They drift apart. Infer the type with `z.infer` and delete the hand-written interface.


Full detail: Chapter 15, section 15.23

## 50.19 Typing React components and NestJS DTOs

- React props are a plain object type. Children are `React.ReactNode`. Callbacks are function types such as `(id: string) => void`.
- Events: `React.ChangeEvent<HTMLInputElement>`, `React.FormEvent<HTMLFormElement>`, `React.MouseEvent<HTMLButtonElement>`.
- `useState<Donor | null>(null)` when the start value does not show the full type. `useRef<HTMLInputElement>(null)` for DOM refs.
- NestJS DTOs are **classes**, because class-validator decorators and `ValidationPipe` need something that exists at runtime.
- `PartialType`, `PickType` and `OmitType` from `@nestjs/mapped-types` (or `@nestjs/swagger`) derive DTOs and keep the validation rules.

```tsx
import { useState, type ComponentProps, type FormEvent } from "react";

type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "ghost" };
const Button = ({ variant = "primary", ...rest }: ButtonProps) => <button className={variant} {...rest} />;

type SearchProps = { onSearch: (q: { group: string; radiusKm: number }) => void };

export function DonorSearch({ onSearch }: SearchProps) {
  const [group, setGroup] = useState("O+");
  const [radiusKm, setRadiusKm] = useState(10);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSearch({ group, radiusKm });
  }

  return (
    <form onSubmit={submit}>
      <input value={group} onChange={(e) => setGroup(e.target.value)} />
      <input type="number" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} />
      <Button type="submit">Search</Button>
    </form>
  );
}
```

```typescript
// create-donor.dto.ts
import { IsIn, IsOptional, IsPhoneNumber, IsString, Length } from "class-validator";
import { PartialType } from "@nestjs/mapped-types";

export class CreateDonorDto {
  @IsString() @Length(2, 80)
  name!: string;

  @IsIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
  bloodGroup!: string;

  @IsOptional() @IsPhoneNumber("PK")
  phone?: string;
}

export class UpdateDonorDto extends PartialType(CreateDonorDto) {}
```

> **Real-world example:** In BloodBridge, `CreateDonorDto` rejects a blood group of `"C+"` with a 400 response before the service runs. With `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` a request that also sends `isAdmin: true` is rejected too. The Flutter app and the Next.js admin panel can then trust that every donor row in PostgreSQL has a valid group.

> **Common mistake:** Declaring a NestJS DTO as an `interface` or `type`. The body is then typed but never validated, because interfaces are erased and `ValidationPipe` has nothing to read. DTOs must be classes with decorators, or you must validate with a Zod pipe.

> **Looking ahead:** NestJS, class-validator and TypeORM still depend on experimental decorators and emitted metadata, while the language moves to standard decorators. Expect gradual changes in these libraries, and more teams using Zod-based DTOs that work without metadata. Knowing both styles keeps you ready for either.

Full detail: Chapter 15, sections 15.24 and 15.25

## 50.20 Reading TypeScript errors

- Read the **last line** of a long error first. It names the exact property or member that does not fit.
- Learn the common codes in the table below. Each one points to a small set of fixes.
- For "possibly undefined" errors, narrow first. Do not add `!` by reflex.

| Code | Message starts with | Usual fix |
|---|---|---|
| TS2322 | Type ... is not assignable to type ... | Fix the value or widen the type |
| TS2339 | Property ... does not exist on type ... | Narrow the union or fix the name |
| TS2345 | Argument of type ... is not assignable ... | Fix the argument at the call |
| TS18048 | ... is possibly 'undefined' | Check, use `?.` or `??` |
| TS2307 | Cannot find module ... | Install `@types/...`, fix path or extension |

```typescript
type Ride = { id: string; driver?: { name: string; rating: number } };

function driverName(r: Ride): string {
  // return r.driver.name;        // TS18048: 'r.driver' is possibly 'undefined'
  return r.driver?.name ?? "Searching for a driver";
}
```

> **From the past:** At JSConf Hawaii in 2019, **Brie Bunge** of **Airbnb** described how the company moved its large frontend codebase to TypeScript. The team had studied past bug reports and post-mortems and concluded that about 38% of those bugs could have been prevented by TypeScript. That estimate became one of the most quoted reasons for adopting it, and it shows where types help most: wrong shapes, missing fields and `undefined` values.

> **Looking ahead:** A TC39 proposal, often called "types as comments", would let JavaScript engines accept type annotations and ignore them. It has been at an early stage since 2022, so treat it as a possibility rather than a plan. If it advances, browsers could run typed code directly, while type-checking would still be done by tools such as `tsc`.

> **Remember:** A long error is a chain of reasons. The first line names the outer types, and the last line names the property that actually fails.


Full detail: Chapter 15, section 15.26

## TypeScript revision cheat sheet

| Goal | Syntax |
|---|---|
| Check types only | `npx tsc --noEmit` |
| Array, tuple | `string[]`, `readonly T[]`, `[lat: number, lng: number]` |
| Union, intersection | `A \| B`, `A & B` |
| Literal union from a list | `const L = [...] as const; type T = (typeof L)[number]` |
| Safe unknown input | `unknown`, then narrow |
| Narrow | `typeof`, `instanceof`, `"k" in o`, `switch (x.kind)` |
| Exhaustive check | `const n: never = x` in `default` |
| Type guard | `function isX(v: unknown): v is X` |
| Assertion function | `function assertX(v: unknown): asserts v is X` |
| Generic with constraint | `function f<T extends { id: string }>(x: T): T` |
| Typed property access | `<T, K extends keyof T>(o: T, k: K): T[K]` |
| Type of a value | `typeof value`, `ReturnType<typeof fn>` |
| Derive shapes | `Partial`, `Required`, `Pick`, `Omit`, `Readonly` |
| Filter unions | `Exclude`, `Extract`, `NonNullable` |
| Mapped type | `{ [K in keyof T]?: T[K] }`, `-readonly`, `-?` |
| Conditional, infer | `T extends Promise<infer V> ? V : T` |
| Template literal type | `` `${Entity}:${Action}` `` |
| Enum alternative | `const S = {...} as const; type S = (typeof S)[keyof typeof S]` |
| Check, keep exact type | `const c = {...} satisfies Config` |
| Nominal id | `type Id = string & { readonly __brand: "Id" }` |
| Type-only import | `import type { X } from "./x.js"` |
| Runtime validation | `Schema.safeParse(data)`, `z.infer<typeof Schema>` |

## Chapter summary

- TypeScript is a superset of JavaScript with a structural, gradual type system. Types are erased, so they check code and never data.
- Run `tsc --noEmit` in CI. Node.js type stripping and `tsx` run code but do not check it. Keep `strict` on, and add `noUncheckedIndexedAccess`.
- Let inference work inside functions and annotate the boundaries. `const` keeps literal types, `let` widens.
- Prefer `unknown` to `any`. `never` marks impossible cases. `type` names any type, while `interface` describes object shapes and can merge.
- Narrow with `typeof`, `instanceof`, `in`, equality and discriminants. Write type predicates and assertion functions for your own checks.
- Generics link input and output types. Constraints with `extends` and `keyof` give typed property access.
- `keyof`, `typeof`, indexed access and `as const` derive types from values. Utility, mapped, conditional and template literal types derive types from other types.
- Prefer unions or `as const` objects to enums in new code. Prefer `satisfies` to `as`. Use branded types for ids that must not mix.
- NestJS depends on experimental decorators and emitted metadata. DTOs must be classes with class-validator decorators.
- Validate every external input with a schema such as Zod and infer the type from the schema.
- Read long errors from the bottom line, and learn the common codes such as TS2322, TS2339 and TS18048.

## Key terms

| Term | Simple meaning |
|---|---|
| Type erasure | Types are removed when TypeScript becomes JavaScript |
| Structural typing | Types match when their shapes match, not their names |
| `unknown` | Any value, but it must be checked before use |
| `never` | The type with no values, used for impossible cases |
| Union type | A value that is one of several types, `A \| B` |
| Narrowing | Shrinking a union inside a branch after a check |
| Discriminated union | A union whose members share a literal field such as `kind` |
| Mapped type | A type that loops over keys to build a new object type |
| Conditional type | `T extends U ? X : Y`, a type-level if |
| `infer` | Captures a part of a type inside a conditional type |
| `satisfies` | Checks a value against a type but keeps its exact type |
| Branded type | A primitive plus a fake tag, so look-alike ids cannot mix |
| Declaration file | A `.d.ts` file holding only types for JavaScript code |
| Type stripping | Running TypeScript by deleting the types, with no checking |
| Schema | A runtime description of data that validates real values |

## Exercises

1. Set up a Node.js project with `typescript`, `strict`, `noUncheckedIndexedAccess` and `"module": "NodeNext"`. Add a `typecheck` script and make it fail on purpose with a wrong import extension, then fix it.
2. Without running code, write the inferred types of `const a = "paid"`, `let b = "paid"`, `const c = [1, "x"]`, `const d = { s: "paid" }` and `const e = { s: "paid" } as const`. Check each by hovering in your editor.
3. Write `parseQuantity(input: unknown): number` for a store cart that accepts a positive integer or a numeric string and throws otherwise. Use only narrowing, no `as`.
4. Model hospital lab results as a discriminated union of `"blood"`, `"xray"` and `"urine"` with different fields. Write `summary(r: LabResult): string` with an exhaustive `never` check, then add `"mri"` and read the error.
5. From an `Order` interface with `id`, `customerId`, `items`, `status`, `totalPaisa` and `createdAt`, derive `CreateOrderInput`, `UpdateOrderInput` and `OrderListItem` using utility types only.
6. Write a generic `groupBy<T, K extends PropertyKey>(items: T[], key: (item: T) => K): Partial<Record<K, T[]>>` and use it to group foodpanda-style orders by status.
7. Write your own `MyPartial`, `MyPick`, `MyReturnType` and `MyAwaited` with mapped and conditional types, and test each with assignments that should pass and fail.
8. Create branded `StudentId` and `CourseId` types for an LMS with one parsing function each. Show that `enrol(courseId, studentId)` with swapped arguments does not compile.
9. Write a Zod schema for a ride request (`pickup` and `dropoff` as `{ lat, lng }`, `vehicle` as one of three values, optional `promoCode`). Infer the type, use `safeParse` in an Express handler, and return the issues as a 400 response.

## Interview questions

> **Interview:** What is the difference between `any`, `unknown` and `never`?

`any` turns type checking off for a value: you can call it, index it and pass it anywhere, so errors only show up at runtime, and the `any` spreads to values computed from it. `unknown` also accepts every value, but you must narrow it with `typeof`, `instanceof`, a type guard or a schema before using it, so it is the safe choice for `JSON.parse` results, `catch` variables and request bodies. `never` is the type with no values. It is the return type of functions that always throw, the result of impossible intersections, and the tool for exhaustive checks: if a `switch` over a union leaves a case unhandled, assigning the leftover value to `never` fails to compile.

> **Interview:** Do TypeScript types exist at runtime? What follows from that?

No. The compiler erases types when it outputs JavaScript. The exceptions are features that generate code, such as enums, parameter properties and decorator metadata. Because of erasure, a value that arrives at runtime, such as an HTTP body, a database row, `localStorage` data or an LLM response, is not checked by its declared type. You must validate it with a schema such as Zod or class-validator. It also means you cannot check `if (x instanceof MyInterface)`, and that generics such as `fetchJson<T>()` describe a hope rather than a check.

> **Interview:** What is a discriminated union and why is it useful?

It is a union of object types that share one property with a different literal value in each member, such as `kind: "location" | "alert" | "lock"`. Checking that property in a `switch` or `if` narrows the value to exactly one member, so fields that exist only on that member are available safely. Combined with a `never` check in `default`, adding a new member makes the compiler list every place that does not handle it yet. It is the standard way to type Socket.IO events, Redux actions, API results and state machines.

> **Interview:** Explain generics and constraints with an example.

Generics are type parameters that keep the link between input and output types. `function first<T>(items: T[]): T | undefined` returns `number | undefined` for a number array and `Donor | undefined` for a donor array, while one written with `any` would lose that information. A constraint limits what `T` can be: `T extends { id: string }` allows the body to read `item.id`. With `K extends keyof T` the function `getProp(obj, key)` can return `T[K]`, so the result type depends on which key you pass.

> **Interview:** What does `satisfies` do, and how is it different from an annotation or `as`?

`satisfies` checks that a value is assignable to a type but keeps the value's own inferred type. An annotation also checks, but replaces the inferred type with the declared one, so exact keys and literal values are lost: a `Record<string, Route>` annotation lets you access `routes.anything`. `as` overrides the type and only checks that the two types overlap, so it can hide real mistakes. I use `satisfies` for config objects and lookup tables, annotations for function boundaries, and `as` only in small, checked places such as creating a branded value.

> **Interview:** What are mapped and conditional types? Give a practical use.

A mapped type builds an object type by looping over keys, for example `{ [K in keyof T]?: T[K] }`, which is how `Partial` is defined. It can add or remove `readonly` and `?` and rename keys with `as`. A conditional type picks between two types with `T extends U ? X : Y`, distributes over unions when `T` is a bare type parameter, and can capture parts of a type with `infer`. In practice, `Awaited<ReturnType<typeof getOrders>>` gives the result type of a library function you do not control, and `Exclude<Status, "cancelled">` removes one status from a union.

> **Interview:** Should you use enums in TypeScript?

Enums generate runtime code, so they do not work with Node.js type stripping or under `erasableSyntaxOnly`. Numeric enums have historically been loose about which numbers they accept, and string enums are nominal, so a plain `"PAID"` from JSON does not fit without a cast. For new code I prefer a union of string literals, or an `as const` object with a derived union type when I also need runtime values and `Object.values`. I still use enums when a framework generates them, such as Prisma, or when a codebase already uses them consistently.

> **Interview:** How does NestJS dependency injection work if types are erased?

NestJS projects turn on `experimentalDecorators` and `emitDecoratorMetadata`. When a class has a decorator such as `@Injectable()` or `@Controller()`, the compiler emits `design:paramtypes` metadata that lists the constructor parameter types as runtime class references. Nest reads that metadata with `reflect-metadata` and looks up a provider for each class. This only works for classes, so interfaces cannot be injected by type, and you use `@Inject(TOKEN)` with a string or symbol token instead. It is also why tools that strip types without emitting metadata, such as plain esbuild, need extra setup for NestJS.

> **Interview:** How do you validate data that comes into a TypeScript app?

At every trust boundary I parse the data with a runtime schema and only then let it into typed code. In NestJS that is a DTO class with class-validator and a global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, or a Zod pipe. In Next.js and plain Node.js it is a Zod schema with `safeParse`, returning a 400 response with the issues on failure. I derive the TypeScript type from the schema with `z.infer`, so the validator and the type cannot drift apart. I validate environment variables the same way at start-up, so the app fails at boot instead of at the first request.

> **Interview:** How do you keep frontend and backend types in sync?

I define the contract once and derive everything else from it. In a monorepo, a shared package can export Zod schemas and inferred types that both the Next.js app and the NestJS API import. The API validates requests with them, and the client can validate responses. Without a monorepo, I generate types from an OpenAPI document that NestJS produces with `@nestjs/swagger`, or use an end-to-end typed tool such as tRPC when both sides are TypeScript. Prisma's generated types cover the database layer, and I map them to response DTOs so internal fields such as `passwordHash` never leak.

> **Interview:** A teammate fixes a compile error with `as any` or `!`. How do you review it?

I ask what the error was protecting against, because the error is usually right: `possibly undefined` means a real code path has no value. The better fix is to narrow, with a check, `?.` and `??`, a type guard, or a schema parse at the boundary. If the developer truly knows more than the compiler, for example right after a validated lookup, I prefer a small assertion function that throws with a clear message, or a narrowly scoped `as` with a comment. A lint rule such as `@typescript-eslint/no-explicit-any` and `no-non-null-assertion` keeps these exceptions visible in review.
