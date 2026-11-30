# Chapter 5: Object-Oriented Programming and Design Patterns

Open any NestJS project and you will see classes everywhere: `DonorsController`, `DonorsService`, `PrismaService`, `CreateDonorDto`. Open a Flutter app and every screen is a class that `extends StatelessWidget` or `StatefulWidget`. FastAPI models are classes that inherit from Pydantic's `BaseModel`. Object-oriented programming is not one optional style among many in your stack. It is the shape that NestJS, Flutter and most libraries you use were built in, and you cannot read their code, or their documentation, without it.

Knowing the syntax of `class` is the easy part. The hard part is deciding **where code should live**. Should the 90-day cooldown rule sit in the controller, the service, the database or the `Donor` class? Should `PushNotifier` extend `BaseNotifier` or receive a sender object? Why does NestJS insist that you never write `new DonorsService()` yourself? These are design questions, and getting them wrong produces code that works on day one and becomes painful to change by month three. Design principles (SOLID) and design patterns are the shared answers that experienced developers have collected over fifty years.

This chapter starts with a single class and a single object, and builds up to the architecture of a full NestJS backend and a full Flutter app. Every important example is shown in TypeScript, Dart and, where it helps, Python, because you will meet the same ideas in all three with small but important differences.

**What you will learn in this chapter**

- Why object-oriented programming was invented and what problem it solved
- Classes, objects, fields, methods, `this` and `self`
- Constructors in TypeScript, Dart (initialiser lists, named and factory constructors) and Python
- Access modifiers, getters and setters, and static members
- The four pillars: encapsulation, abstraction, inheritance and polymorphism
- Abstract classes, interfaces, Dart implicit interfaces and Python ABCs and Protocols
- Composition over inheritance, and mixins in Dart and TypeScript
- Coupling and cohesion, and the five SOLID principles with bad and good code
- Dependency injection in NestJS, in Riverpod and by hand
- Value objects vs entities, immutability, `copyWith`, and equality (`==`, `hashCode`, Equatable)
- The design patterns you will actually use: Singleton, Factory, Builder, Adapter, Facade, Decorator, Observer, Strategy and Repository
- MVC, MVVM and Clean Architecture in Flutter and NestJS
- When object-oriented programming is the right tool and when functional programming is better

> **Analogy:** Throughout this chapter we will use one picture: **a hospital**. A **class** is a job description, such as "Nurse: has a name and a ward, can check a pulse, can give medicine". An **object** is one real nurse, Nurse Sara on Ward 3. **Encapsulation** is the pharmacy counter: you ask for medicine, you do not walk into the store room. An **interface** is a licence: anyone holding a nursing licence may work the night shift, whoever trained them. **Dependency injection** is the hospital assigning staff to each doctor, instead of every doctor hiring their own nurses. Keep this hospital in mind as the ideas pile up.

## 5.1 Why object-oriented programming exists

### Programs as lists of instructions

The first programs were long lists of instructions with jumps (`goto`) from one line to another. As programs grew, the jumps formed a tangle that nobody could follow, which programmers called "spaghetti code".

**Structured programming** fixed the jumps. In 1968 Edsger Dijkstra published a famous letter titled "Go To Statement Considered Harmful", arguing that programs should be built only from sequences, `if`/`else` decisions, loops and functions (the tools from Chapter 4, Programming Fundamentals). Languages such as Pascal and C followed this idea.

Structured programming solved the control-flow tangle but left a second problem. **Data and the functions that change it were separate.** A `donor` record was a plain structure, and any of hundreds of functions anywhere in the program could change any field. If a donor's `lastDonation` date was wrong, the bug could be in any one of those functions.

```typescript
// Structured style: data is a bare record; any function can change anything
type Donor = { name: string; lastDonation: Date | null; donationCount: number };

function recordDonation(d: Donor) { d.lastDonation = new Date(); d.donationCount++; }
// Forgot the date:
function importFromCsv(d: Donor, row: string[]) { d.donationCount = Number(row[2]); }
function adminFix(d: Donor) { d.lastDonation = null; }   // breaks the rule silently
```

Nothing stops `importFromCsv` from setting a count without a date, or `adminFix` from wiping the cooldown. The rule "a donation always updates both fields together" exists only in the developers' heads.

> **The problem it solved:** In the 1960s two Norwegian researchers, **Ole-Johan Dahl** and **Kristen Nygaard**, were writing simulations of ships, queues and factories. Each simulated thing had its own data and its own behaviour, and keeping them in separate places made the programs unmanageable. Their language **Simula 67** introduced **classes**, **objects** and **inheritance**: a way to bundle data with the code that is allowed to change it. In the 1970s **Alan Kay** and his team at Xerox PARC built **Smalltalk**, where everything is an object and objects talk only by sending messages; Kay is credited with the term "object-oriented". **C++** (Bjarne Stroustrup, from 1979, released 1985) brought classes to C, and **Java** (Sun, 1995) made object-oriented programming the industry default. TypeScript, Dart and Python all inherit these ideas.

### The core idea

**Object-oriented programming (OOP)** organises a program as a set of **objects**. Each object holds its own data (its **state**) and offers operations (its **behaviour**) that are the only safe way to change that data.

```typescript
// Object-oriented style: data and rules travel together
class Donor {
  private lastDonation: Date | null = null;
  private donationCount = 0;

  constructor(public readonly name: string) {}

  recordDonation(on: Date): void {
    // The rule lives in exactly one place and cannot be bypassed
    this.lastDonation = on;
    this.donationCount++;
  }
}
```

Now the only way to change the donation fields is `recordDonation`, so the rule always holds. If the date is wrong, there is exactly one place to look.

> **Key idea:** OOP is mainly about **protecting rules**. An object guards its own data so that it can never be put into an invalid state, and every change goes through a method that enforces the rules.

> **In one line:** Object-oriented programming bundles data with the only code allowed to change it, so business rules live in one place.

## 5.2 Classes and objects

A **class** is a blueprint that describes what data an object has and what it can do. An **object** (also called an **instance**) is one concrete thing built from that blueprint. Creating an object from a class is called **instantiation**.

```text
          class Donor  (the blueprint, written once)
          ┌─────────────────────────────────┐
          │ fields:  id, name, bloodType    │
          │ methods: canDonate(), donate()  │
          └───────────────┬─────────────────┘
                          │ new Donor(...)
         ┌────────────────┼────────────────┐
         ▼                ▼                ▼
  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │ id: 1       │  │ id: 2       │  │ id: 3       │
  │ name: Sara  │  │ name: Hina  │  │ name: Ali   │
  │ type: O-    │  │ type: A+    │  │ type: B+    │
  └─────────────┘  └─────────────┘  └─────────────┘
     object 1         object 2         object 3
```

Each object has its **own copy of the fields** but they all **share the same methods**. In memory (recall the heap from Chapter 1, How a Computer Works), each object is a block on the heap, and your variable holds a **reference** to that block.

### The same class in three languages

```typescript
// donor.ts — run with: npx tsx donor.ts
class Donor {
  id: number;
  name: string;
  bloodType: string;
  lastDonation: Date | null;

  constructor(id: number, name: string, bloodType: string) {
    this.id = id;                 // 'this' is the object being built
    this.name = name;
    this.bloodType = bloodType;
    this.lastDonation = null;
  }

  canDonate(today: Date = new Date()): boolean {
    if (this.lastDonation === null) return true;
    const days = (today.getTime() - this.lastDonation.getTime()) / 86_400_000;
    return days >= 90;            // the BloodBridge 90-day cooldown
  }
}

const sara = new Donor(1, "Sara", "O-");   // instantiation with 'new'
console.log(sara.name, sara.canDonate()); // Sara true
```

```dart
// donor.dart — run with: dart run donor.dart
class Donor {
  Donor(this.id, this.name, this.bloodType);   // constructor (section 5.3)

  final int id;
  final String name;
  final String bloodType;
  DateTime? lastDonation;                       // nullable: may be null

  bool canDonate([DateTime? today]) {
    final last = lastDonation;                  // local copy so null-check sticks
    if (last == null) return true;
    return (today ?? DateTime.now()).difference(last).inDays >= 90;
  }
}

void main() {
  final sara = Donor(1, 'Sara', 'O-');          // 'new' is optional in Dart
  print('${sara.name} ${sara.canDonate()}');    // Sara true
}
```

```python
# donor.py — run with: python3 donor.py
from datetime import datetime

class Donor:
    def __init__(self, donor_id: int, name: str, blood_type: str):
        self.id = donor_id            # 'self' is the object, passed explicitly
        self.name = name
        self.blood_type = blood_type
        self.last_donation: datetime | None = None

    def can_donate(self, today: datetime | None = None) -> bool:
        if self.last_donation is None:
            return True
        return ((today or datetime.now()) - self.last_donation).days >= 90

sara = Donor(1, "Sara", "O-")         # no 'new' keyword in Python
print(sara.name, sara.can_donate())   # Sara True
```

> **Difference:** **class vs object.** A class is the **description**, written once in your code, like the job description "Nurse". An object is a **real instance** that exists in memory while the program runs, like Nurse Sara. You can create thousands of objects from one class. `Donor` is a class; `sara` is an object.

### Fields and methods

A **field** (also called a property, attribute or member variable) is a piece of data stored inside each object. A **method** is a function that belongs to a class and works on an object's data.

| Term | TypeScript | Dart | Python |
|---|---|---|---|
| Field | property | instance variable / field | instance attribute |
| Method | method | method | method |
| The current object | `this` | `this` (usually omitted) | `self` (always written) |
| Create an object | `new Donor(...)` | `Donor(...)` | `Donor(...)` |
| Check the type | `x instanceof Donor` | `x is Donor` | `isinstance(x, Donor)` |

### `this` and `self`

Inside a method, `this` (TypeScript, Dart) or `self` (Python) means **the object the method was called on**. When you call `sara.canDonate()`, `this` is `sara`. When you call `hina.canDonate()`, `this` is `hina`. One method, many objects.

In Dart, `this.` is optional unless a parameter has the same name as a field. In Python, `self` is an ordinary first parameter that Python fills in for you: `sara.can_donate()` is really `Donor.can_donate(sara)`.

In TypeScript and JavaScript, `this` is decided by **how a function is called**, not where it was written. This causes one of the most common bugs in JavaScript classes.

```typescript
class Counter {
  count = 0;
  increment() { this.count++; }
  // An arrow function field captures 'this' when the object is created
  incrementSafe = () => { this.count++; };
}

const c = new Counter();
const fn = c.increment;          // the method is detached from its object
// fn();                         // ❌ TypeError: Cannot read properties of undefined
const safe = c.incrementSafe;
safe();                          // ✅ works: the arrow function remembers 'this'
setTimeout(() => c.increment(), 0);   // ✅ also fine: called on 'c'
console.log(c.count);
```

> **Common mistake:** Passing a TypeScript method as a callback, such as `button.addEventListener("click", this.handleClick)` or `items.forEach(this.process)`. The method loses its object and `this` becomes `undefined`. Fix it with an arrow function at the call site (`() => this.handleClick()`), an arrow-function field, or `.bind(this)`. Dart and Python do not have this problem: a method taken from an object (a "tear-off" in Dart, a "bound method" in Python) remembers its object.

> **In one line:** A class is a blueprint, an object is one instance built from it, and `this`/`self` is the instance a method is working on.

## 5.3 Constructors

A **constructor** is a special method that runs once, when an object is created. Its job is to put the new object into a **valid starting state**. If an object can exist in an invalid state, even for a moment, bugs will eventually use it in that state.

### TypeScript: parameter properties

The constructor in section 5.2 repeated every field name three times. TypeScript offers a shortcut called **parameter properties**: put an access modifier (`public`, `private`, `protected` or `readonly`) in front of a constructor parameter and TypeScript declares the field and assigns it for you.

```typescript
class Donor {
  constructor(
    public readonly id: number,            // declares and assigns this.id
    public name: string,                   // declares and assigns this.name
    private lastDonation: Date | null = null,  // default value
  ) {}                                     // empty body: nothing else to do
}
```

You will see this form in every NestJS service, because dependency injection (section 5.12) passes dependencies through the constructor:

```typescript
@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}   // field + assignment in one
}
```

> **Note:** Parameter properties are a TypeScript feature that generates JavaScript code. Node's built-in TypeScript support (type stripping) only removes types, so it rejects parameter properties unless you enable its extra transform option. Tools such as `tsc`, `tsx`, SWC (used by NestJS and Next.js) and esbuild handle them normally.

### Dart: initialising formals, initialiser lists and `const`

Dart's shortest form is the **initialising formal**, `this.name` in the parameter list:

```dart
class Donor {
  Donor(this.id, this.name, {this.city = 'Lahore', this.lastDonation});
  //    positional     named (with default)    named (nullable, optional)

  final int id;
  final String name;
  final String city;
  final DateTime? lastDonation;
}

final d = Donor(1, 'Sara', city: 'Karachi');   // named arguments read clearly
```

An **initialiser list** runs **before** the constructor body, after the colon. Use it to compute `final` fields, call `assert` for validation in debug mode, or call a parent constructor.

```dart
class GeoPoint {
  const GeoPoint(this.lat, this.lng)
      : assert(lat >= -90 && lat <= 90),       // checked in debug builds
        assert(lng >= -180 && lng <= 180);

  final double lat;
  final double lng;
}

class Circle {
  Circle(double radius)
      : radius = radius,                        // initialiser list sets final fields
        area = 3.14159 * radius * radius;       // computed once, before the body

  final double radius;
  final double area;
}
```

A **`const` constructor** lets Dart create the object at compile time when all arguments are constants. Identical `const` objects are shared in memory. This is why Flutter's linter keeps asking you to write `const SizedBox(height: 16)`: Flutter can skip rebuilding a `const` widget because it knows it never changes (Chapter 19, Flutter Fundamentals).

### Named constructors and factory constructors

Dart has no constructor overloading (you cannot write two constructors with the same name), so it uses **named constructors** for alternative ways to create an object.

```dart
class Donor {
  Donor(this.id, this.name, {this.lastDonation});

  // A named constructor that redirects to the main one
  Donor.newcomer(int id, String name) : this(id, name);

  // A named constructor used for JSON, very common in Flutter models
  Donor.fromJson(Map<String, dynamic> json)
      : id = json['id'] as int,
        name = json['name'] as String,
        lastDonation = json['lastDonation'] == null
            ? null
            : DateTime.parse(json['lastDonation'] as String);

  final int id;
  final String name;
  final DateTime? lastDonation;
}
```

A **factory constructor** (keyword `factory`) does not have to create a new object. It can return a cached object, an object of a subclass, or throw. It has no access to `this`, because no object has been created yet.

```dart
class BloodType {
  const BloodType._(this.code);           // private named constructor
  final String code;

  static const _valid = {'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'};
  static final Map<String, BloodType> _cache = {};

  factory BloodType(String raw) {
    final code = raw.trim().toUpperCase();
    if (!_valid.contains(code)) throw ArgumentError('Invalid blood type: $raw');
    return _cache.putIfAbsent(code, () => BloodType._(code));   // reuse if seen
  }
}

void main() {
  print(identical(BloodType(' o- '), BloodType('O-')));   // true: same object
}
```

### Python: `__init__` and `@classmethod`

Python's constructor is `__init__`. Strictly speaking, `__new__` creates the object and `__init__` initialises it, but you almost never need `__new__`. Alternative constructors are written as **class methods**, which receive the class (`cls`) instead of an object.

```python
class Donor:
    def __init__(self, donor_id: int, name: str, city: str = "Lahore"):
        if not name.strip():
            raise ValueError("Name is required")   # refuse an invalid state
        self.id = donor_id
        self.name = name
        self.city = city

    @classmethod
    def from_json(cls, data: dict) -> "Donor":    # alternative constructor
        return cls(data["id"], data["name"], data.get("city", "Lahore"))

d = Donor.from_json({"id": 1, "name": "Sara"})
```

TypeScript also uses this pattern, with a **static factory method**: `static fromJson(json: unknown): Donor`.

> **Difference:** **generative vs factory constructor (Dart).** A generative constructor **always creates a new object** and can use `this` and initialiser lists. A factory constructor **may return any object of the right type**: a cached one, a subclass, or none (by throwing). Use a factory when creation needs logic such as caching, validation that picks a subclass, or parsing.

> **Common mistake:** Leaving objects half-built: creating `new Order()` and then setting ten fields one by one, with the rule that "`total` must be set before saving" living only in comments. Require everything an object needs in the constructor, validate it there, and make the fields `readonly`/`final` where possible. An object that cannot be created invalid never needs to be checked later.

> **In one line:** A constructor's job is to make every new object valid from its first moment.

## 5.4 Access modifiers, getters, setters and static members

### Access modifiers

An **access modifier** controls which code may use a field or method.

| Modifier | Who can access | TypeScript | Dart | Python |
|---|---|---|---|---|
| Public | Everyone | `public` (the default) | the default | the default |
| Private | Only this class | `private` (compile time) or `#field` (runtime) | `_name`: only this **library** (file) | `_name` by convention, `__name` name-mangled |
| Protected | This class and subclasses | `protected` | no keyword; `@protected` annotation from `package:meta` | `_name` by convention |
| Read-only | Read anywhere, set once | `readonly` | `final` | `@property` without a setter, or a frozen dataclass |

```typescript
class BankAccount {
  #balancePaisa = 0;                    // true private: enforced by JavaScript itself
  private auditLog: string[] = [];      // TypeScript private: checked only by the compiler
  constructor(public readonly owner: string) {}

  deposit(paisa: number): void {
    if (!Number.isInteger(paisa) || paisa <= 0) throw new Error("Deposit must be positive");
    this.#balancePaisa += paisa;
    this.auditLog.push(`+${paisa}`);
  }
}

const acc = new BankAccount("Willaye");
// acc.#balancePaisa = 999;   // ❌ syntax error, even in plain JavaScript
// acc.auditLog;              // ❌ compile error, but (acc as any).auditLog works at runtime
```

> **Difference:** **TypeScript `private` vs `#private`.** `private` is erased when TypeScript compiles to JavaScript, so it protects you at compile time only; `(obj as any).field` or `JSON.stringify(obj)` still reach it. `#field` is a real JavaScript private field: it is invisible outside the class at runtime and is not included in `JSON.stringify`. Use `private` for normal NestJS code (it is shorter and works with parameter properties); use `#` when the privacy must hold at runtime, for example in a library.

Dart's privacy is different from every other language you use. A name starting with `_` is private to its **library**, which normally means its **file**, not its class. Two classes in the same file can read each other's `_fields`.

```dart
// account.dart
class BankAccount {
  int _balancePaisa = 0;        // private to account.dart, not just to this class
  int get balancePaisa => _balancePaisa;
}

class Auditor {
  int peek(BankAccount a) => a._balancePaisa;   // ✅ allowed: same file
}
// In another file, a._balancePaisa is a compile error.
```

Python has no enforced privacy. A single underscore (`_balance`) is a convention meaning "internal, do not touch". A double underscore (`__balance`) triggers **name mangling**: Python renames it to `_BankAccount__balance`, which prevents accidental clashes in subclasses but does not stop a determined caller. Python's culture is "we are all consenting adults": conventions instead of locks.

### Getters and setters

A **getter** looks like a field to the caller but runs code. A **setter** runs code when a value is assigned. They let you compute values, validate assignments, or expose data as read-only, without changing how callers use the object.

```typescript
class Donor {
  #bloodType = "O+";
  constructor(private readonly dob: Date) {}

  get age(): number {                          // computed on every read
    return Math.floor((Date.now() - this.dob.getTime()) / (365.25 * 86_400_000));
  }
  get bloodType(): string { return this.#bloodType; }
  set bloodType(value: string) {               // validated on every write
    if (!/^(A|B|AB|O)[+-]$/.test(value)) throw new Error(`Invalid blood type: ${value}`);
    this.#bloodType = value;
  }
}

const d = new Donor(new Date("2000-05-01"));
console.log(d.age);       // looks like a field, no ()
d.bloodType = "AB-";      // runs the setter
```

Dart writes the same thing as `int get age => ...;` and `set bloodType(String value) { ... }`. Python uses the `@property` decorator for the getter and `@blood_type.setter` for the setter, so `donor.blood_type = "AB-"` runs validation code.

> **Common mistake:** Writing a getter and setter for every private field "because that is OOP". A public setter that assigns anything is just a public field with extra typing. Expose **behaviour** instead: `donor.recordDonation(date)` rather than `donor.setLastDonation(date)` plus `donor.setDonationCount(count + 1)`. Only add a setter when assignment is a natural operation and you need to validate it.

### Static members

A **static** field or method belongs to the **class itself**, not to any one object. There is one copy, shared by everyone. Use static members for constants, counters, caches and factory methods.

```typescript
class Donor {
  static readonly COOLDOWN_DAYS = 90;          // one value for the whole class
  static fromRow(row: { id: number; name: string }): Donor {
    return new Donor(row.id, row.name);
  }
  constructor(public id: number, public name: string) {}
}
console.log(Donor.COOLDOWN_DAYS);              // accessed on the class, not an object
```

```dart
class Donor {
  static const cooldownDays = 90;
  static int created = 0;                      // shared counter
  Donor() { created++; }
}
```

```python
class Donor:
    COOLDOWN_DAYS = 90            # class attribute: shared by all instances

    @staticmethod
    def is_valid_type(t: str) -> bool:     # no self, no cls
        return t in {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
```

> **Difference:** **instance member vs static member.** An instance member has **one copy per object** and is reached through the object (`sara.name`). A static member has **one copy for the whole class** and is reached through the class name (`Donor.COOLDOWN_DAYS`). A static method cannot use `this`, because there is no object.

> **Difference:** **`@staticmethod` vs `@classmethod` (Python).** A static method receives nothing automatically; it is a plain function stored in the class. A class method receives the class as `cls`, so it can create instances (`cls(...)`) and works correctly in subclasses. Use `@classmethod` for alternative constructors.

> **Warning:** Mutable static state is shared by **every request** on a server. A static `currentUser` field in a NestJS service will leak one user's data into another user's request, because thousands of requests share the same class. Keep per-request data in the request, in local variables, or in a request-scoped provider (Chapter 23, NestJS Fundamentals).

> **In one line:** Access modifiers decide who may touch a member, getters and setters run code behind field syntax, and static members belong to the class instead of each object.

> **Looking ahead:** JavaScript gained true private fields with the `#` prefix in ES2022. Unlike TypeScript's `private` keyword, they are enforced while the code runs, not only by the type checker. Expect more new TypeScript code and libraries to use `#name` for state that must never be reached from outside, while `private` stays common in frameworks such as NestJS because of its simpler syntax. Python is likely to keep its convention-based `_name` style. What to learn now: know which kind of privacy each language gives you (checked at compile time, enforced at runtime, or only a convention), so you know how far you can rely on it.

## 5.5 Encapsulation: the first pillar

OOP is usually described with **four pillars**: encapsulation, abstraction, inheritance and polymorphism. They are not four separate features. They are four angles on one goal: code that is easy to change safely.

**Encapsulation** means hiding an object's internal data and allowing changes only through methods that keep the data valid. The set of rules that must always be true about an object's data is called its **invariant**. For a donor: "if `donationCount` is more than 0, then `lastDonation` is not null". Encapsulation exists to protect invariants.

> **Analogy:** The hospital pharmacy has a counter. You hand over a prescription; the pharmacist checks it, checks stock, records it and gives you the medicine. You never walk into the store room and take boxes yourself. The counter is the object's public methods; the store room is its private fields; the pharmacist's checks are the invariants.

### Bad: exposed state

```typescript
class BloodStock {
  units: Record<string, number> = {};   // anyone can write anything
}

const stock = new BloodStock();
stock.units["O-"] = -3;                  // negative stock: nothing stops it
stock.units["Z+"] = 10;                  // a blood type that does not exist
```

### Good: encapsulated state

```typescript
type BloodType = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

class BloodStock {
  #units = new Map<BloodType, number>();

  receive(type: BloodType, count: number): void {
    if (!Number.isInteger(count) || count <= 0) throw new Error("Count must be positive");
    this.#units.set(type, this.available(type) + count);
  }

  issue(type: BloodType, count: number): void {
    const have = this.available(type);
    if (count > have) throw new Error(`Only ${have} units of ${type} available`);
    this.#units.set(type, have - count);
  }

  available(type: BloodType): number {
    return this.#units.get(type) ?? 0;
  }
}
```

Now stock can never go negative and only real blood types exist, because the type system and the methods guarantee it. Every future feature that touches stock gets these guarantees for free.

### Encapsulating collections

A common leak is returning an internal list directly. The caller can then change your private data without going through any method.

```typescript
class Ward {
  #patients: string[] = [];
  admit(name: string) { this.#patients.push(name); }

  get patientsLeaky(): string[] { return this.#patients; }          // ❌ caller can push()
  get patients(): readonly string[] { return [...this.#patients]; } // ✅ read-only copy
}
```

```dart
import 'dart:collection';

class Ward {
  final _patients = <String>[];
  void admit(String name) => _patients.add(name);
  // A read-only view: calling add() on it throws UnsupportedError
  UnmodifiableListView<String> get patients => UnmodifiableListView(_patients);
}
```

> **Common mistake:** Making every field `private` and then adding a public getter that returns the mutable internal list or map. Encapsulation is about whether **the invariants can be broken from outside**, not about the word `private`. Return copies, read-only views (`readonly T[]`, `UnmodifiableListView`, a `tuple` in Python), or expose specific methods instead.

> **Real-world example:** In **Pillpoint**, a `PharmacyStock` object should be the only thing that changes a medicine's quantity, through `reserve()`, `release()` and `restock()`. If the search page, the admin panel and the import job all write `quantity` directly, you will eventually show a medicine as "in stock" when it is not. With encapsulation, the rule "quantity is never negative and reservations never exceed stock" is enforced in one class, and the database constraint (Chapter 27) is a second safety net.

> **In one line:** Encapsulation hides an object's data behind methods so that its rules can never be broken from outside.

## 5.6 Abstraction: the second pillar

**Abstraction** means showing **what** something does and hiding **how** it does it. You call `notifier.send(to, message)` without knowing whether it uses Firebase, Twilio or email. A good abstraction lets you forget details until you need them.

Encapsulation and abstraction are related but different. Encapsulation hides **data** to protect rules. Abstraction hides **implementation** to reduce what you must think about.

> **Difference:** **encapsulation vs abstraction.** Encapsulation is about **protection**: private fields, controlled changes, invariants. Abstraction is about **simplification**: a simple interface in front of complex work. A car's locked bonnet is encapsulation; its steering wheel and pedals are abstraction.

The two main tools for abstraction in OOP are **interfaces** and **abstract classes**.

### Interfaces

An **interface** is a contract: a list of methods (and sometimes fields) that a type promises to have, with no implementation. Any class that provides those methods can be used wherever the interface is expected.

```typescript
// The contract
interface Notifier {
  send(to: string, message: string): Promise<void>;
}

// Two classes that fulfil it in completely different ways
class FcmNotifier implements Notifier {
  async send(to: string, message: string): Promise<void> {
    console.log(`Push to device ${to}: ${message}`);   // would call firebase-admin here
  }
}

class SmsNotifier implements Notifier {
  async send(to: string, message: string): Promise<void> {
    console.log(`SMS to ${to}: ${message}`);           // would call an SMS gateway here
  }
}

// Code that depends only on the contract
async function alertDonor(n: Notifier, to: string) {
  await n.send(to, "Urgent: O- blood needed within 10 km");
}
```

TypeScript interfaces exist only at compile time. TypeScript is **structurally typed**: any object with the right shape satisfies the interface, even without `implements`. The keyword just asks the compiler to check the class early.

```typescript
const fake: Notifier = { send: async () => {} };   // valid: it has the right shape
```

### Abstract classes

An **abstract class** is a class that cannot be instantiated on its own. It may contain normal fields and finished methods (shared code) as well as **abstract methods** that subclasses must implement.

```typescript
abstract class BaseNotifier implements Notifier {
  protected sent = 0;
  abstract readonly channel: string;                               // subclasses must set this
  protected abstract deliver(to: string, msg: string): Promise<void>;  // and implement this

  // Shared, finished logic: validation, counting, logging
  async send(to: string, message: string): Promise<void> {
    if (message.trim() === "") throw new Error("Empty message");
    await this.deliver(to, message);
    this.sent++;
    console.log(`[${this.channel}] sent #${this.sent} to ${to}`);
  }
}

class PushNotifier extends BaseNotifier {
  readonly channel = "push";
  protected async deliver(to: string, msg: string) {
    console.log(`FCM ${to}: ${msg}`);
  }
}

// new BaseNotifier();   // ❌ Cannot create an instance of an abstract class
void new PushNotifier().send("device-42", "Test");   // prints "[push] sent #1 to device-42"
```

This shape, where a base class defines the steps and subclasses fill in one of them, is called the **Template Method** pattern.

### Dart: every class is an interface

Dart has no `interface` keyword in the TypeScript sense. Instead, **every class implicitly defines an interface** made of all its public members. You can `implements` any class, and you must then provide every member yourself.

```dart
abstract class Notifier {                 // abstract: no instances, only a contract
  Future<void> send(String to, String message);
}

class FcmNotifier implements Notifier {
  @override
  Future<void> send(String to, String message) async {
    print('Push $to: $message');
  }
}

// Implicit interface: implement a normal, concrete class
class Logger {
  void log(String message) => print('LOG $message');
}

class SilentLogger implements Logger {    // must re-implement log() itself
  @override
  void log(String message) {}             // useful in tests
}
```

Dart 3 added **class modifiers** that control how a class may be used outside its library: `interface class` (may be implemented but not extended), `base class` (may be extended but not implemented), `final class` (neither), `sealed class` (a closed set of subtypes, so `switch` can check that every case is handled) and `mixin class`. Chapter 18 (Dart) covers them; you will see `sealed` again in section 5.8.

### Python: ABCs and Protocols

Python offers two kinds of interface. An **abstract base class** (ABC) works like an abstract class: subclasses must inherit from it, and Python refuses to create an object until every abstract method is implemented.

```python
from abc import ABC, abstractmethod

class Notifier(ABC):
    @abstractmethod
    def send(self, to: str, message: str) -> None: ...

class SmsNotifier(Notifier):
    def send(self, to: str, message: str) -> None:
        print(f"SMS {to}: {message}")

# Notifier()  → TypeError: Can't instantiate abstract class Notifier ...
```

A **Protocol** (from `typing`, Python 3.8+) describes a shape, like a TypeScript interface. A class satisfies it simply by having the right methods; no inheritance is needed. The check happens in a type checker such as mypy or Pyright, not at runtime.

```python
from typing import Protocol

class SupportsSend(Protocol):
    def send(self, to: str, message: str) -> None: ...

class EmailSender:                       # inherits nothing
    def send(self, to: str, message: str) -> None:
        print(f"EMAIL {to}: {message}")

def broadcast(senders: list[SupportsSend], to: str, msg: str) -> None:
    for s in senders:
        s.send(to, msg)

broadcast([SmsNotifier(), EmailSender()], "user-1", "Hello")   # both accepted
```

### Interfaces vs abstract classes

| Question | Interface | Abstract class |
|---|---|---|
| Contains code? | No (only signatures) | Yes, shared methods and fields |
| Has a constructor or state? | No | Yes |
| How many can one class use? | Many (`implements A, B, C`) | Only one (`extends`) |
| Relationship it expresses | "can do" (capability) | "is a kind of" (family) |
| Exists at runtime? | TS: no. Dart: yes (it is a class). Python Protocol: no | Yes |
| Typical use | Ports to swap implementations: `Notifier`, `DonorRepository` | Shared skeleton: `BaseNotifier`, Flutter's `State<T>` |

> **Difference:** **interface vs abstract class.** Use an **interface** when unrelated classes should be interchangeable and share **no code**, such as an in-memory repository and a Prisma repository. Use an **abstract class** when related classes share **real code and state** and differ in a few steps. When in doubt, start with an interface; you can add an abstract base class later behind it.

> **Difference:** **`implements` vs `extends`.** `extends` **inherits** the parent's code: you get its methods for free and may override some. `implements` **inherits nothing**: you promise to provide every member yourself. In Dart, `class A implements B` means "A has B's shape"; `class A extends B` means "A is built on B's code".

> **In one line:** Abstraction puts a simple contract in front of complex work, using interfaces for "can do" and abstract classes for shared code.

## 5.7 Inheritance: the third pillar

**Inheritance** lets one class (the **subclass**, child or derived class) reuse and extend another class (the **superclass**, parent or base class). The child gets all the parent's public and protected members and can add new ones or **override** existing ones.

```typescript
class Person {
  constructor(public name: string, protected phone: string) {}
  contactLine(): string { return `${this.name} (${this.phone})`; }
}

class Donor extends Person {
  constructor(name: string, phone: string, public bloodType: string) {
    super(name, phone);                 // must call the parent constructor first
  }

  // Override: replace the parent's version, optionally reusing it via super
  override contactLine(): string {
    return `${super.contactLine()} · ${this.bloodType}`;
  }
}

const d = new Donor("Sara", "0300-1234567", "O-");
console.log(d.contactLine());          // Sara (0300-1234567) · O-
console.log(d instanceof Person);      // true: a Donor IS a Person
```

```dart
class Person {
  Person(this.name, this.phone);
  final String name;
  final String phone;
  String contactLine() => '$name ($phone)';
}

class Donor extends Person {
  // 'super.name' passes the parameter straight to the parent constructor (Dart 2.17+)
  Donor(super.name, super.phone, this.bloodType);
  final String bloodType;

  @override                              // annotation: the analyser checks it really overrides
  String contactLine() => '${super.contactLine()} · $bloodType';
}
```

Python writes `class Donor(Person):`, calls the parent with `super().__init__(name, phone)`, and overrides by simply defining a method with the same name.

> **Tip:** Turn on `"noImplicitOverride": true` in `tsconfig.json`. TypeScript then requires the `override` keyword, and reports an error if the parent method is renamed so your "override" silently became a new, unused method. Dart's `@override` and the `annotate_overrides` lint do the same job; Python 3.12 added `typing.override` for type checkers.

### Inheritance you already use every day

| Framework | You write | Parent provides |
|---|---|---|
| Flutter | `class DonorCard extends StatelessWidget` | Being part of the widget tree, `key`, the `build` contract |
| Flutter | `class _MapState extends State<MapScreen>` | `setState`, `context`, `widget`, `initState`, `dispose` |
| NestJS | `class DonorNotFound extends NotFoundException` | HTTP 404 status and a standard error body |
| TypeScript | `class ValidationError extends Error` | Message and stack trace |
| FastAPI | `class DonorIn(BaseModel)` | Validation, parsing, JSON serialisation |

### Multi-level inheritance

A class can extend a class that extends another class. Each level adds or changes something.

```text
Error                         (built in: message, stack)
  └── AppError                (adds: code, httpStatus)
        ├── NotFoundError     (httpStatus = 404)
        └── ValidationError   (httpStatus = 400, adds: fields)
              └── PhoneFormatError   (fields = ["phone"])
```

```typescript
class AppError extends Error {
  constructor(message: string, readonly code: string, readonly httpStatus: number) {
    super(message);
    this.name = new.target.name;   // shows "NotFoundError" in stack traces, not "Error"
  }
}
class NotFoundError extends AppError {
  constructor(what: string) { super(`${what} not found`, "NOT_FOUND", 404); }
}
class ValidationError extends AppError {
  constructor(message: string, readonly fields: string[]) {
    super(message, "VALIDATION", 400);
  }
}

try { throw new NotFoundError("Donor 42"); }
catch (e) {
  if (e instanceof AppError) console.log(e.name, e.httpStatus, e.message);
  // NotFoundError 404 Donor 42 not found
}
```

A shallow error hierarchy like this is one of the best uses of inheritance: an error **really is** a kind of `AppError`, the parent has real shared code, and a single `catch (e instanceof AppError)` handles them all.

### The problems with deep inheritance

Inheritance is the most tempting and the most overused OOP feature. Problems appear when hierarchies get deep or are used only to share code.

**The fragile base class problem.** Every subclass depends on the parent's internal behaviour. A harmless-looking change in the parent can break children you have never seen.

**The rigid taxonomy problem.** Real things do not fit one family tree. Consider vehicles in **NOX**:

```text
                    Vehicle
                  /         \
          GpsVehicle      LockableVehicle
           /                     \
   GpsCar, GpsBike          LockableCar, LockableBike

   A car with GPS AND a remote lock?  It cannot extend both.
   GpsLockableCar? Then GpsLockableBike, GpsLockableTruck, ...
   Every new feature doubles the number of classes.
```

**The gorilla and banana problem.** Joe Armstrong, the creator of Erlang, described it like this: you wanted a banana, but you got a gorilla holding the banana, and the whole jungle. Inheriting from a big class to reuse one method drags every other field, method and dependency of that class into yours.

**The "is-a" test fails silently.** `class Admin extends Donor` to reuse `name` and `phone` gives admins a `bloodType` and a `canDonate()` method that make no sense.

> **Common mistake:** Using inheritance only to **reuse code**, for example `class DonorsService extends BaseCrudService` with twenty generic methods, or `class ReportsService extends PrismaService` "to get database access". Inherit only when the child truly **is a kind of** the parent and could be used anywhere the parent is used (the Liskov rule, section 5.11). For code reuse, prefer composition (section 5.9).

> **Remember:** Keep inheritance hierarchies shallow: one or two levels below a framework class is normal; four or more is a warning sign.

> **In one line:** Inheritance lets a child class reuse and override a parent's code, and works well only for true, shallow "is-a" relationships.

> **From the past:** When Java 1.0 shipped in 1996, its `java.util.Stack` class was written as a subclass of `Vector`, Java's growable list. A stack should only allow push, pop and peek. Because `Stack` *is a* `Vector`, it also inherited every list method, so any code could insert or remove items in the middle of a "stack". The mistake could never be removed without breaking programs that relied on it. Java's own documentation now recommends the `Deque` interface instead of `Stack`. The lesson for you: inherit only when the child really can do everything the parent can, and when you only want to reuse some code, hold the other object as a field instead.

## 5.8 Polymorphism: the fourth pillar

**Polymorphism** (Greek for "many forms") means one piece of code can work with objects of many different types, and each object responds in its own way. You write `notifier.send(...)` once; the push notifier pushes, the SMS notifier texts.

```typescript
abstract class Shape {
  abstract area(): number;
  describe(): string { return `${this.constructor.name} with area ${this.area().toFixed(2)}`; }
}
class Square extends Shape {
  constructor(private side: number) { super(); }
  area() { return this.side ** 2; }
}
class Circle extends Shape {
  constructor(private r: number) { super(); }
  area() { return Math.PI * this.r ** 2; }
}

const shapes: Shape[] = [new Square(2), new Circle(1)];
for (const s of shapes) console.log(s.describe());   // each computes its own area
```

The loop never asks "is this a square or a circle?". It calls `area()`, and each object answers for itself. Adding a `Triangle` requires **no change** to the loop. This is what makes polymorphism powerful: new behaviour is added by **adding** classes, not by **editing** old code.

### Kinds of polymorphism

| Kind | What it means | Example |
|---|---|---|
| **Subtype** (runtime) | A variable of a parent or interface type holds a child object; the child's method runs | `const n: Notifier = new SmsNotifier()` |
| **Parametric** | The same code works for any type parameter | Generics: `List<T>`, `Repository<T>` (Chapter 4) |
| **Ad hoc** | Different implementations chosen by argument types at compile time | Method overloading, operator overloading (`+` on `Money`) |
| **Duck typing** | "If it walks like a duck and quacks like a duck, it is a duck": any object with the right method works | Python, TypeScript structural types |

### Overriding vs overloading

**Overriding** means a subclass replaces a parent's method with the same name and signature. The choice of which version runs happens at **runtime**, based on the real object. This is called **dynamic dispatch**.

**Overloading** means one class has several methods with the **same name but different parameters**. The choice happens at **compile time**, based on the argument types.

The three languages treat overloading differently:

- **TypeScript** allows overload **signatures** followed by one implementation that handles every case.
- **Dart** does **not** support overloading. Use optional or named parameters, or named constructors.
- **Python** does not support overloading. A later `def` with the same name replaces the earlier one. `typing.overload` describes overloads for type checkers, and `functools.singledispatch` chooses a function by the type of the first argument.

```typescript
// TypeScript overloads: several signatures, one implementation
function findDonor(id: number): Donor | undefined;
function findDonor(phone: string): Donor | undefined;
function findDonor(key: number | string): Donor | undefined {
  return typeof key === "number" ? byId.get(key) : byPhone.get(key);
}

class Donor { constructor(public id: number, public phone: string) {} }
const byId = new Map<number, Donor>();
const byPhone = new Map<string, Donor>();
```

In Dart the same API is written with named parameters: `Donor? findDonor({int? id, String? phone})`.

> **Difference:** **overriding vs overloading.** Overriding is **same name, same parameters, different class**: a child replaces the parent's behaviour, chosen at runtime. Overloading is **same name, different parameters, same class**: several versions side by side, chosen at compile time. Overriding is the heart of polymorphism; overloading is a convenience.

### Duck typing

In Python, and in TypeScript's structural type system, an object does not need to declare which interface it follows. It only needs the right methods. This is called **duck typing**.

```python
class FcmClient:
    def send(self, to, msg): print("push", to, msg)

class FakeClient:                    # used in tests; unrelated to FcmClient
    def __init__(self): self.calls = []
    def send(self, to, msg): self.calls.append((to, msg))

def notify(client, donors):
    for d in donors:
        client.send(d, "Blood needed")   # works with ANY object that has send()

notify(FcmClient(), ["a"])
fake = FakeClient(); notify(fake, ["b"]); print(fake.calls)
```

Dart is **nominally typed**: a class matches an interface only if it says `implements` or `extends`. This is stricter but catches mistakes such as two unrelated `send` methods with different meanings.

> **Difference:** **structural vs nominal typing.** **Structural** typing (TypeScript, Python Protocols) accepts any value with the right **shape**. **Nominal** typing (Dart, Java) accepts only values whose class **declares** the relationship by name. Structural typing makes test fakes trivial to write; nominal typing makes relationships explicit.

### Polymorphism vs `switch` on type

Without polymorphism, code fills up with checks like this:

```typescript
// ❌ Every new alert type means editing this function, and every function like it
function describe(alert: { type: string; percent?: number; zone?: string }): string {
  if (alert.type === "battery") return `Battery at ${alert.percent}%`;
  if (alert.type === "geofence") return `Left zone ${alert.zone}`;
  return "Unknown";
}
```

There are two good answers. The OOP answer: give each alert class its own `describe()` method. The modern answer, very common in Dart 3 and TypeScript: a **closed set of types** with **exhaustive pattern matching**, where the compiler tells you every place that must handle a new type.

```dart
sealed class Alert {}                         // all subtypes must be in this file
class LowBattery extends Alert { LowBattery(this.percent); final int percent; }
class GeofenceExit extends Alert { GeofenceExit(this.zone); final String zone; }

String describe(Alert a) => switch (a) {      // compiler error if a case is missing
      LowBattery(percent: final p) => 'Battery at $p%',
      GeofenceExit(zone: final z) => 'Left zone $z',
    };
```

```typescript
type Alert =
  | { kind: "battery"; percent: number }
  | { kind: "geofence"; zone: string };

function describe(a: Alert): string {
  switch (a.kind) {
    case "battery": return `Battery at ${a.percent}%`;
    case "geofence": return `Left zone ${a.zone}`;
    default: { const never: never = a; return never; }   // error if a kind is unhandled
  }
}
```

> **Tip:** Use **polymorphic methods** when new **types** are added often and operations are few (new notifier channels, new payment providers). Use **sealed types with exhaustive switches** when the set of types is fixed and new **operations** are added often (alerts that you render, log, store and translate). This trade-off is known as the **expression problem**.

> **Real-world example:** **NOX** handles many device events: location updates, low battery, geofence exit, SIM change, lock and unlock confirmations. A `sealed class DeviceEvent` in the Flutter app, decoded from each Socket.IO message, lets the UI `switch` over events with the compiler guaranteeing that a new event type cannot be forgotten in the alerts screen.

> **In one line:** Polymorphism lets one piece of code work with many types, each responding in its own way, so new behaviour arrives as new classes rather than edited `if` chains.

## 5.9 Composition over inheritance, and mixins

**Composition** means building an object out of other objects that it **holds**, instead of inheriting from them. Inheritance says "a donor **is a** person". Composition says "a vehicle **has a** GPS tracker and **has a** remote lock".

> **The problem it solved:** By the early 1990s, large C++ and Smalltalk systems were suffering from the deep, fragile hierarchies described in section 5.7. In 1994 four authors, **Erich Gamma, Richard Helm, Ralph Johnson and John Vlissides** (nicknamed the "Gang of Four"), published *Design Patterns: Elements of Reusable Object-Oriented Software*. Its best-known advice is "favour object composition over class inheritance". Most of the patterns in the book are ways of combining small objects instead of extending big ones.

Here is the NOX vehicle problem solved with composition:

```typescript
interface Tracker { currentLocation(): Promise<{ lat: number; lng: number }>; }
interface RemoteLock { lock(): Promise<void>; unlock(): Promise<void>; }

class GpsTracker implements Tracker {
  async currentLocation() { return { lat: 31.5204, lng: 74.3587 }; }   // Lahore
}
class SimLock implements RemoteLock {
  async lock() { console.log("lock command sent"); }
  async unlock() { console.log("unlock command sent"); }
}

class Vehicle {
  // A vehicle HAS optional capabilities; any combination is possible
  constructor(
    readonly plate: string,
    private readonly tracker?: Tracker,
    private readonly remoteLock?: RemoteLock,
  ) {}

  async locate() {
    if (!this.tracker) throw new Error(`${this.plate} has no tracker`);
    return this.tracker.currentLocation();
  }
  async lock() {
    if (!this.remoteLock) throw new Error(`${this.plate} has no remote lock`);
    await this.remoteLock.lock();               // delegation: pass the work on
  }
}

const car = new Vehicle("LEA-1234", new GpsTracker(), new SimLock());
const bike = new Vehicle("LHR-77", new GpsTracker());            // tracker only
```

Two capability classes give every combination with no class explosion. A new capability (say, a fuel sensor) is one new interface and one new constructor parameter. Handing a call on to a held object, as `lock()` does, is called **delegation**.

> **Difference:** **inheritance vs composition.** Inheritance is an **"is-a"** relationship fixed at compile time: the child gets all the parent's code, wanted or not. Composition is a **"has-a"** relationship assembled at runtime: the object holds exactly the parts it needs, and parts can be swapped (a fake tracker in tests). Use inheritance for true families with shared code; use composition for everything else.

### Flutter is built on composition

Flutter takes this idea further than any framework you use. `Container` does not inherit padding, colour and decoration from a chain of parent classes. It is **composed** from smaller widgets: `Padding`, `DecoratedBox`, `ConstrainedBox`, `Align`. You build your screens the same way: a `DonorCard` **contains** a `ListTile`, an `Avatar` and a `Chip`; it does not extend them.

```dart
class DonorCard extends StatelessWidget {        // inherit only from the framework base
  const DonorCard({super.key, required this.name, required this.bloodType});
  final String name;
  final String bloodType;

  @override
  Widget build(BuildContext context) {
    return Card(                                  // compose small widgets
      child: ListTile(
        leading: CircleAvatar(child: Text(bloodType)),
        title: Text(name),
        trailing: const Icon(Icons.chevron_right),
      ),
    );
  }
}
```

> **Common mistake:** Extending a Flutter widget such as `class PrimaryButton extends ElevatedButton` to change its style. The Flutter team recommends composing instead: a `PrimaryButton` `StatelessWidget` whose `build` returns a configured `ElevatedButton`, or a theme. Subclassing framework widgets ties you to their internal constructors and breaks on upgrades.

### Mixins

A **mixin** is a bundle of fields and methods that can be "mixed into" many classes without being their parent. It solves the case where several unrelated classes need the same small piece of behaviour, such as timestamps or soft deletion.

Dart has mixins built into the language with the `mixin` and `with` keywords:

```dart
mixin Timestamped {
  DateTime createdAt = DateTime.now();
  void touch() => createdAt = DateTime.now();
}

mixin SoftDeletable {
  DateTime? deletedAt;
  bool get isDeleted => deletedAt != null;
  void softDelete() => deletedAt = DateTime.now();
}

class BloodRequest with Timestamped, SoftDeletable {   // mix in both
  BloodRequest(this.bloodType);
  final String bloodType;
}

void main() {
  final r = BloodRequest('O-')..softDelete();          // '..' is the cascade operator
  print('${r.bloodType} ${r.isDeleted}');              // O- true
}
```

You meet mixins constantly in Flutter. `class _MapState extends State<MapScreen> with SingleTickerProviderStateMixin` mixes in the ability to provide a `Ticker` for animations. A mixin can restrict which classes may use it with `on`: `mixin Logs on State<StatefulWidget>`.

TypeScript has no `mixin` keyword. The common pattern is a function that takes a class and returns a new class extending it:

```typescript
type Constructor<T = {}> = new (...args: any[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
    touch() { this.createdAt = new Date(); }
  };
}

function SoftDeletable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    deletedAt: Date | null = null;
    softDelete() { this.deletedAt = new Date(); }
  };
}

class BloodRequest { constructor(public bloodType: string) {} }
const TrackedRequest = SoftDeletable(Timestamped(BloodRequest));

const r = new TrackedRequest("O-");
r.softDelete();
console.log(r.bloodType, r.createdAt instanceof Date, r.deletedAt !== null); // O- true true
```

Python supports **multiple inheritance**, so a mixin there is a small class you list among the parents: `class Request(TimestampedMixin, Base)`. Python decides which parent's method wins with the **method resolution order** (MRO), visible with `Request.__mro__`.

> **Difference:** **mixin vs parent class vs interface.** A **parent class** gives code and an "is-a" identity, and you get only one. An **interface** gives an identity and a contract but no code, and you can have many. A **mixin** gives **reusable code** without an "is-a" identity, and you can mix in many. Mixins are best for small, generic behaviour (timestamps, logging, animation tickers), not for core business logic.

> **In one line:** Prefer building objects from smaller parts they hold (composition), and use mixins for small reusable behaviour, instead of deep inheritance.

> **From the past:** Before Dart 3, almost any ordinary Dart class could be used as a mixin. The author of a class could never be sure how others were reusing it, so changing the class could break someone else's code. Dart 3, released in May 2023, added class modifiers such as `mixin class`, `base`, `interface`, `final` and `sealed`. In code written for Dart 3, a class can only be mixed in if it is declared as a `mixin` or a `mixin class`. The lesson for you: say clearly how your class is meant to be reused. A type designed for one kind of reuse is much easier to change safely than one that allows everything.

## 5.10 Coupling and cohesion

Two words describe the quality of almost any design.

**Coupling** is how much one piece of code depends on another. **Tight** coupling means a change in one class forces changes in others. **Loose** coupling means classes depend only on small, stable contracts.

**Cohesion** is how closely the contents of one class (or module) belong together. **High** cohesion means everything in a class serves one purpose. **Low** cohesion means a class is a drawer of unrelated things, such as a `Utils` class with date formatting, password hashing and PDF export.

> **Remember:** The goal is **low coupling and high cohesion**. Things that change together live together; things that change for different reasons are kept apart and talk through small interfaces.

```typescript
// ❌ Tight coupling: the service creates its own concrete dependencies
import { PrismaClient } from "@prisma/client";
import admin from "firebase-admin";

class RequestService {
  private db = new PrismaClient();                 // cannot swap for tests
  async create(bloodType: string) {
    const req = await this.db.bloodRequest.create({ data: { bloodType } });
    await admin.messaging().send({
      topic: bloodType,
      notification: { title: "Blood needed" },
    });
    return req;                                    // Firebase details leak into business logic
  }
}
```

```typescript
// ✅ Loose coupling: the service depends on two small contracts it is given
interface RequestStore { create(bloodType: string): Promise<{ id: number }>; }
interface DonorAlerts { broadcast(bloodType: string): Promise<void>; }

class RequestService {
  constructor(private readonly store: RequestStore, private readonly alerts: DonorAlerts) {}
  async create(bloodType: string) {
    const req = await this.store.create(bloodType);
    await this.alerts.broadcast(bloodType);
    return req;
  }
}
```

The second version can be tested with two tiny fakes, can switch from Firebase to another push service without being touched, and reads as pure business logic.

> **Difference:** **coupling vs cohesion.** Coupling is measured **between** modules (how much they depend on each other; you want it low). Cohesion is measured **inside** one module (how well its parts belong together; you want it high). A NestJS feature module such as `DonorsModule` should be highly cohesive inside and loosely coupled to `AuthModule` outside.

> **In one line:** Good design means each module does one thing well (high cohesion) and depends on others only through small contracts (low coupling).

## 5.11 The SOLID principles

**SOLID** is a set of five design principles for object-oriented code. They are guidelines, not laws, and each one is a specific way of achieving low coupling and high cohesion.

> **The problem it solved:** By the 1990s, many object-oriented projects had become as hard to change as the procedural code OOP was meant to replace: giant classes, deep hierarchies and dependencies everywhere. **Robert C. Martin** ("Uncle Bob") collected five principles in his writing around 2000, drawing on earlier work such as **Bertrand Meyer**'s open/closed principle (1988) and **Barbara Liskov**'s substitution principle (1987). **Michael Feathers** later noticed that their initials spelled SOLID, and the name stuck.

| Letter | Principle | In plain words |
|---|---|---|
| **S** | Single Responsibility | A class should have one reason to change |
| **O** | Open/Closed | Add new behaviour by adding code, not by editing working code |
| **L** | Liskov Substitution | A subclass must work anywhere its parent works |
| **I** | Interface Segregation | Many small interfaces are better than one big one |
| **D** | Dependency Inversion | Depend on abstractions, not on concrete classes |

### S: Single Responsibility Principle

A class should have **one reason to change**, which usually means it serves one group of people or one concern.

```typescript
// ❌ One class, four reasons to change: rules, database, email wording, PDF layout
class DonationService {
  async record(donorId: number) { /* check 90-day rule, write SQL, ... */ }
  async sendThankYouEmail(donorId: number) { /* build HTML, call SMTP */ }
  async exportCertificatePdf(donorId: number) { /* draw a PDF */ }
}
```

```typescript
// ✅ Each class changes for one reason
class DonationService {
  constructor(private repo: DonationRepository, private events: EventBus) {}
  async record(donorId: number) { /* rules + save + emit 'donation.recorded' */ }
}
class ThankYouMailer { /* listens for 'donation.recorded', sends email */ }
class CertificateRenderer { /* builds the PDF */ }

interface DonationRepository { save(donorId: number, at: Date): Promise<void>; }
interface EventBus { emit(name: string, payload: unknown): void; }
```

NestJS nudges you towards SRP by design: a **controller** only handles HTTP (routes, status codes, DTOs), a **service** holds business rules, and the database work sits in Prisma (or a repository).

### O: Open/Closed Principle

Software should be **open for extension but closed for modification**: you add a new feature by writing new code, without editing code that already works and is tested.

```typescript
// ❌ Every new channel means editing this method and re-testing all channels
class Notifications {
  async send(channel: "sms" | "push" | "email", to: string, msg: string) {
    if (channel === "sms") { /* Twilio */ }
    else if (channel === "push") { /* FCM */ }
    else if (channel === "email") { /* SMTP */ }
  }
}
```

```typescript
// ✅ New channels are new classes; Notifications never changes
interface Channel { readonly name: string; send(to: string, msg: string): Promise<void>; }

class Notifications {
  private channels = new Map<string, Channel>();
  constructor(channels: Channel[]) { channels.forEach((c) => this.channels.set(c.name, c)); }

  async send(channelName: string, to: string, msg: string) {
    const channel = this.channels.get(channelName);
    if (!channel) throw new Error(`Unknown channel ${channelName}`);
    await channel.send(to, msg);
  }
}

class WhatsAppChannel implements Channel {          // added later, nothing else edited
  readonly name = "whatsapp";
  async send(to: string, msg: string) { console.log(`WhatsApp ${to}: ${msg}`); }
}
const n = new Notifications([new WhatsAppChannel()]);
```

### L: Liskov Substitution Principle

If `B` is a subclass of `A`, then you must be able to use a `B` anywhere an `A` is expected **without surprising the caller**. A subclass may do more, but it must not break the parent's promises: it must not demand stricter inputs, return weaker results, or throw where the parent would not.

```dart
// ❌ A subclass that breaks the parent's promise
class DonorRepository {
  Future<void> save(String donor) async { /* writes to the database */ }
}

class ReadOnlyDonorRepository extends DonorRepository {
  @override
  Future<void> save(String donor) async =>
      throw UnsupportedError('read-only');      // callers of save() now crash
}
```

```dart
// ✅ Split the contract so nobody is promised what they cannot get
abstract interface class DonorReader { Future<List<String>> findAll(); }
abstract interface class DonorWriter { Future<void> save(String donor); }

class DbDonorRepository implements DonorReader, DonorWriter {
  @override Future<List<String>> findAll() async => [];
  @override Future<void> save(String donor) async {}
}

class CachedDonorReader implements DonorReader {   // read-only, and honest about it
  @override Future<List<String>> findAll() async => [];
}
```

The classic textbook example is `Square extends Rectangle`: a square "is a" rectangle in maths, but if `Rectangle` lets you set width and height separately, a `Square` cannot honour that promise. The "is-a" test is about **behaviour**, not about how things are named in real life.

### I: Interface Segregation Principle

**No class should be forced to depend on methods it does not use.** Split large interfaces into small, focused ones. The fix for the Liskov example above, separate `DonorReader` and `DonorWriter`, is interface segregation at work.

```typescript
// ❌ One fat interface: a simple GPS-only device must fake lock() and wipe()
interface NoxDevice {
  location(): Promise<{ lat: number; lng: number }>;
  lock(): Promise<void>;
  wipe(): Promise<void>;
  battery(): Promise<number>;
}

// ✅ Small capability interfaces, combined only where real
interface Locatable { location(): Promise<{ lat: number; lng: number }>; }
interface Lockable { lock(): Promise<void>; unlock(): Promise<void>; }
interface HasBattery { battery(): Promise<number>; }

class BasicTracker implements Locatable, HasBattery {
  async location() { return { lat: 24.86, lng: 67.0 }; }   // Karachi
  async battery() { return 81; }
}
```

### D: Dependency Inversion Principle

**High-level code (business rules) should not depend on low-level code (databases, HTTP clients, SDKs). Both should depend on abstractions.** The business rule "notify compatible donors within 10 km" is the valuable, stable part of BloodBridge. Firebase, Prisma and Twilio are details that might change.

```text
Without inversion                     With inversion

DonorMatchingService                  DonorMatchingService
        │ depends on                          │ depends on
        ▼                                     ▼
  FirebaseMessaging (SDK)               «interface» PushSender
                                              ▲ implements
                                              │
                                        FcmPushSender ──uses──► firebase-admin
```

The arrow from the low-level detail now points **up** to the interface that the business layer owns. That reversal is the "inversion".

```typescript
// The business layer owns the abstraction
interface PushSender {
  sendToTokens(tokens: string[], title: string, body: string): Promise<void>;
}

class DonorMatchingService {
  constructor(private readonly push: PushSender) {}        // depends on the abstraction
  async alertDonors(tokens: string[], bloodType: string) {
    if (tokens.length === 0) return;
    await this.push.sendToTokens(tokens, "Blood needed", `${bloodType} needed within 10 km`);
  }
}

// The infrastructure layer implements it (Chapter 21 covers firebase-admin in detail)
class FcmPushSender implements PushSender {
  async sendToTokens(tokens: string[], title: string, body: string) {
    console.log(`FCM multicast to ${tokens.length} devices: ${title} / ${body}`);
  }
}
```

> **Difference:** **Dependency Inversion vs Dependency Injection.** Dependency **inversion** is a design **principle**: business code depends on abstractions it owns, not on concrete details. Dependency **injection** is a **technique**: an object receives its dependencies from outside instead of creating them. Injection is the usual way to achieve inversion, but you can inject a concrete class (no inversion) and you can invert without a DI framework.

> **Common mistake:** Applying SOLID mechanically, for example creating an interface for every class, or splitting a 40-line service into six classes "for SRP". Abstractions have a cost: more files and more jumps to read the code. Add an interface when you have, or clearly expect, a **second implementation** (a fake in tests counts) or a **boundary** to an outside system. SOLID exists to make change cheap, not to maximise the number of classes.

> **In one line:** SOLID means small focused classes, extension without editing, honest subclasses, small interfaces, and business rules that depend on abstractions instead of details.

## 5.12 Dependency injection

**Dependency injection** (DI) means an object receives the objects it needs (its **dependencies**) from outside, usually through its constructor, instead of creating them itself with `new`.

> **The problem it solved:** In large Java systems of the late 1990s and early 2000s, classes created their own databases, mailers and loggers internally. Testing a class meant starting a real database; changing a mailer meant editing dozens of classes. Frameworks such as **Spring** (first released around 2002 to 2004) introduced containers that built objects and wired their dependencies automatically. In 2004 **Martin Fowler** wrote an article that named the technique "dependency injection". Angular brought DI containers to the frontend, and **NestJS** (2017) brought Angular's style to Node.js.

> **Analogy:** In the hospital, a surgeon does not hire her own anaesthetist and buy her own scalpels before each operation. The hospital assigns them. The surgeon only says what she needs ("an anaesthetist", "a sterile kit"). For training, the hospital can assign a simulator instead of a patient, and the surgeon's routine does not change. The hospital administration is the **DI container**.

### DI by hand

You do not need a framework to use DI. Constructor injection is just passing arguments:

```typescript
interface Clock { now(): Date; }
const systemClock: Clock = { now: () => new Date() };

class EligibilityService {
  constructor(private readonly clock: Clock) {}           // injected
  canDonate(lastDonation: Date | null): boolean {
    if (!lastDonation) return true;
    return (this.clock.now().getTime() - lastDonation.getTime()) / 86_400_000 >= 90;
  }
}

// Production: the real clock
const service = new EligibilityService(systemClock);

// Test: a frozen clock makes date logic deterministic
const fixed = new EligibilityService({ now: () => new Date("2026-06-01") });
console.log(fixed.canDonate(new Date("2026-03-01")));   // true (92 days)
console.log(fixed.canDonate(new Date("2026-04-01")));   // false (61 days)
```

Injecting even something as small as the clock turns a test that depends on today's date into one that always gives the same answer.

The place where you create the real objects and connect them is called the **composition root**. In a small script it is `main()`. In NestJS it is the module system. In Flutter with Riverpod it is your providers and `ProviderScope`.

### DI in NestJS

NestJS has a built-in **DI container** (also called an **IoC container**, from "inversion of control": the framework, not your code, controls object creation). You mark a class with `@Injectable()`, register it as a **provider** in a module, and ask for it in a constructor. Nest reads the constructor's parameter types (using TypeScript's `emitDecoratorMetadata` output), creates one instance, and passes it in.

```typescript
// src/donors/donors.service.ts
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()                                         // "the container may create this"
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}   // "please give me a PrismaService"

  findByBloodType(bloodType: string) {
    return this.prisma.donor.findMany({ where: { bloodType } });
  }
}
```

```typescript
// src/donors/donors.module.ts
import { Module } from "@nestjs/common";
import { DonorsController } from "./donors.controller";
import { DonorsService } from "./donors.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],          // gives access to PrismaService (PrismaModule exports it)
  controllers: [DonorsController],
  providers: [DonorsService],       // registers DonorsService with the container
})
export class DonorsModule {}
```

TypeScript interfaces disappear at runtime, so Nest cannot inject "a `PushSender`" by type. Use an **injection token**: a unique value (a string or a `Symbol`) that names the dependency.

```typescript
// src/notifications/push-sender.ts
export const PUSH_SENDER = Symbol("PUSH_SENDER");
export interface PushSender {
  sendToTokens(tokens: string[], title: string, body: string): Promise<void>;
}

// src/notifications/notifications.module.ts
import { Module } from "@nestjs/common";
@Module({
  providers: [{ provide: PUSH_SENDER, useClass: FcmPushSender }],   // token → implementation
  exports: [PUSH_SENDER],
})
export class NotificationsModule {}

// src/matching/matching.service.ts
import { Inject, Injectable } from "@nestjs/common";
@Injectable()
export class MatchingService {
  constructor(@Inject(PUSH_SENDER) private readonly push: PushSender) {}
}
```

In a unit test, you replace the implementation without touching the service:

```typescript
// src/matching/matching.service.spec.ts
import { Test } from "@nestjs/testing";

it("alerts donors", async () => {
  const fakePush = { sendToTokens: jest.fn().mockResolvedValue(undefined) };
  const moduleRef = await Test.createTestingModule({
    providers: [MatchingService, { provide: PUSH_SENDER, useValue: fakePush }],
  }).compile();

  const service = moduleRef.get(MatchingService);
  // ...call service and assert fakePush.sendToTokens was called
});
```

Chapter 23 (NestJS Fundamentals) covers `useValue`, `useClass`, `useFactory`, scopes and circular dependencies in depth.

### DI in Flutter with Riverpod

Riverpod is a state management library (Chapter 20), but it is also a DI system. A **provider** declares how to build an object; `ref.watch` asks for it; `ProviderScope` (or `ProviderContainer`) is the container, and **overrides** replace implementations in tests.

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

abstract interface class DonorRepository {
  Future<List<String>> nearby(String bloodType);
}

class ApiDonorRepository implements DonorRepository {
  ApiDonorRepository(this.baseUrl);
  final String baseUrl;
  @override
  Future<List<String>> nearby(String bloodType) async => ['Sara', 'Hina']; // would call Dio
}

// Providers: the "registrations" of the container
final baseUrlProvider = Provider<String>((ref) => 'https://api.bloodbridge.example');
final donorRepositoryProvider = Provider<DonorRepository>(
  (ref) => ApiDonorRepository(ref.watch(baseUrlProvider)),   // dependency on another provider
);
```

```dart
// test/donor_repository_test.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bloodbridge_app/donors/donor_providers.dart';   // the providers above

class FakeDonorRepository implements DonorRepository {
  @override
  Future<List<String>> nearby(String bloodType) async => ['Test Donor'];
}

void main() {
  test('uses the fake repository', () async {
    final container = ProviderContainer(
      overrides: [donorRepositoryProvider.overrideWithValue(FakeDonorRepository())],
    );
    addTearDown(container.dispose);
    expect(await container.read(donorRepositoryProvider).nearby('O-'), ['Test Donor']);
  });
}
```

> **Difference:** **DI container vs Service Locator.** With a **DI container** (NestJS, constructor injection), dependencies are **pushed in** and listed in the constructor, so you can see everything a class needs at a glance. With a **service locator** (`GetIt.I<ApiClient>()` called inside a method, or a global registry), the class **pulls** dependencies from a global object whenever it wants, which hides them and makes tests depend on global setup. Prefer constructor injection; use a locator only at the edges, such as in `main()`.

> **Common mistake:** Writing `new` for a NestJS provider inside another provider, for example `private mailer = new MailerService()` in `DonorsService`. That instance is outside the container: it does not receive its own injected dependencies, configuration or lifecycle hooks, and tests cannot replace it. Ask for it in the constructor and register it in a module.

> **Real-world example:** In **ScamShield AI**, the FastAPI service that classifies messages depends on an "LLM client". Injecting it with FastAPI's `Depends` (Chapter 26) means the tests use a fake client that returns a fixed verdict, so the test suite runs in seconds without calling the OpenAI API or spending money, and production uses the real client with the API key from the environment.

> **In one line:** Dependency injection means a class receives what it needs instead of creating it, which makes code swappable, testable and honest about its dependencies.

> **Looking ahead:** Large DI containers that wire objects together at runtime are slowly sharing ground with simpler styles. Riverpod's code generation, compile-time DI tools such as Dagger on Android, and plain constructor injection in small services all point the same way. Expect more frameworks to check the dependency graph at build time, so a missing dependency fails the build instead of crashing the app on startup. The core idea will not change: a class receives what it needs. What to learn now: practise DI by hand first, as in the first example of this section, so that any container you meet later is a convenience on top of an idea you already understand.

## 5.13 Entities, value objects, immutability and equality

### Entities and value objects

These two terms come from **Domain-Driven Design** (DDD), a book by **Eric Evans** (2003) about modelling complex business software.

An **entity** is an object defined by its **identity**, which stays the same while its data changes. Donor #42 is still Donor #42 after she changes her phone number. Two donors with the same name are still two different people.

A **value object** is defined only by its **values**. It has no identity. Rs 500 is Rs 500; any two Rs 500 values are interchangeable. A blood type, a GPS point, a phone number, an email address and a date range are value objects.

| | Entity | Value object |
|---|---|---|
| Defined by | Identity (an `id`) | Its values |
| Equality | Same `id` → same entity | All fields equal → equal |
| Mutable? | Yes, its state changes over time | No: create a new one instead |
| Examples | `User`, `Donor`, `BloodRequest`, `Device` | `Money`, `BloodType`, `GeoPoint`, `PhoneNumber` |
| Database | Its own table row with a primary key | Columns inside an entity's row, or JSON |

> **Difference:** **entity vs value object.** Ask "if all its fields were the same, would it be the same thing?". For two `GeoPoint(31.52, 74.35)` values, yes: value object. For two users called "Ali Khan" born on the same day, no: entity. Value objects should be immutable and compared by value; entities are compared by id.

A value object is also the best place to put validation that would otherwise be repeated everywhere:

```typescript
class PhoneNumber {
  private constructor(readonly e164: string) {}          // only create() can build one

  static create(raw: string): PhoneNumber {
    const digits = raw.replace(/[\s-]/g, "");
    // Accept 03001234567 or +923001234567 and store one canonical form
    const normalised = digits.startsWith("0") ? `+92${digits.slice(1)}` : digits;
    if (!/^\+92\d{10}$/.test(normalised)) throw new Error(`Invalid phone: ${raw}`);
    return new PhoneNumber(normalised);
  }
  equals(other: PhoneNumber) { return this.e164 === other.e164; }
}

const p1 = PhoneNumber.create("0300-1234567");
console.log(p1.equals(PhoneNumber.create("+923001234567")));   // true
```

Once a `PhoneNumber` exists, it is valid. No other code needs to check the format again.

### Immutability and `copyWith`

An **immutable** object cannot change after it is created. To "change" it, you make a new object with the new values. Chapter 4 (section 4.13) explained why immutability prevents bugs. It matters even more with objects, because many parts of an app can hold a reference to the same object.

Flutter and React both depend on this. Riverpod, Bloc and React's `useState` decide whether to rebuild by checking whether the state is a **different** object. If you mutate the old object in place, the framework sees "same object" and nothing updates on screen.

The usual pattern is a `copyWith` method that returns a copy with some fields replaced:

```dart
class DonorProfile {
  const DonorProfile({required this.name, required this.city, this.available = true});
  final String name;
  final String city;
  final bool available;

  DonorProfile copyWith({String? name, String? city, bool? available}) => DonorProfile(
        name: name ?? this.name,            // keep the old value unless a new one is given
        city: city ?? this.city,
        available: available ?? this.available,
      );
}

void main() {
  const before = DonorProfile(name: 'Hina', city: 'Lahore');
  final after = before.copyWith(available: false);    // a NEW object
  print('${before.available} ${after.available}');    // true false
}
```

```typescript
type DonorProfile = Readonly<{ name: string; city: string; available: boolean }>;
const before: DonorProfile = { name: "Hina", city: "Lahore", available: true };
const after: DonorProfile = { ...before, available: false };   // spread = copyWith
// before.available = false;  // ❌ compile error: read-only property
```

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)          # frozen: assigning a field raises FrozenInstanceError
class DonorProfile:
    name: str
    city: str
    available: bool = True

after = replace(DonorProfile("Hina", "Lahore"), available=False)
```

> **Tip:** Writing `copyWith`, `==`, `hashCode`, `toString` and JSON methods by hand in Dart is repetitive and easy to get wrong when you add a field. The **freezed** package generates all of them from a short class declaration using `build_runner` (Chapter 18, Dart). It is the standard choice for models and states in serious Flutter apps.

### Equality: `==`, identity and `hashCode`

There are two different questions you can ask about two variables:

- **Identity:** are they the **same object** in memory?
- **Equality:** do they **represent the same value**?

| | Identity | Equality (default) | Equality (customisable) |
|---|---|---|---|
| TypeScript | `a === b` (objects) | `===` compares references | No operator overloading; write `a.equals(b)` |
| Dart | `identical(a, b)` | `==` compares identity | Override `operator ==` and `hashCode` |
| Python | `a is b` | `==` compares identity | Define `__eq__` and `__hash__` (or use `@dataclass`) |

```typescript
const a = { lat: 31.52, lng: 74.35 };
const b = { lat: 31.52, lng: 74.35 };
console.log(a === b);                    // false: two different objects
console.log(new Set([a, b]).size);       // 2: Set and Map use identity for objects
```

In Dart you can define value equality. The rule is strict: **if you override `==`, you must override `hashCode`** so that equal objects have equal hash codes. Hash-based collections (`Set`, `Map` keys) look up by hash first (Chapter 6, Data Structures, explains why).

```dart
class Money {
  const Money(this.paisa, [this.currency = 'PKR']);
  final int paisa;
  final String currency;

  Money operator +(Money other) {
    if (other.currency != currency) throw StateError('Currency mismatch');
    return Money(paisa + other.paisa, currency);
  }

  @override
  bool operator ==(Object other) =>
      other is Money && other.paisa == paisa && other.currency == currency;

  @override
  int get hashCode => Object.hash(paisa, currency);   // combine the same fields as ==

  @override
  String toString() => '$currency ${(paisa / 100).toStringAsFixed(2)}';
}

void main() {
  print(const Money(1010) + const Money(2020) == const Money(3030));   // true
  print({Money(500), Money(500)}.length);                              // 1
}
```

The **equatable** package removes the boilerplate: extend `Equatable` and list the fields in `props`.

```dart
import 'package:equatable/equatable.dart';

class GeoPoint extends Equatable {
  const GeoPoint(this.lat, this.lng);
  final double lat;
  final double lng;

  @override
  List<Object?> get props => [lat, lng];   // == and hashCode use these fields
}
```

> **Common mistake:** Overriding `==` without `hashCode` in Dart (or `__eq__` without `__hash__` in Python, which makes the object unhashable). A `Set<Money>` then contains "duplicates" and `map[key]` fails to find keys that are equal. Always change them together, using the same fields, or use Equatable, freezed or a frozen dataclass.

> **Warning:** Do not use a **mutable** object as a `Map` key or `Set` element and then change the fields that its hash code depends on. The object stays in the bucket for its old hash, so the collection can no longer find it. Keys should be immutable values: strings, numbers, ids or immutable value objects.

> **In one line:** Entities are equal when their ids match; value objects are immutable and equal when their values match, which requires `==` and `hashCode` to agree.

> **From the past:** Java's `java.net.URL` class, part of the language since its first release, has a famous flaw in its `equals` and `hashCode` methods. To decide whether two URLs point to the same host, they look up both host names on the network using DNS. Comparing two objects can therefore block while waiting for the network, and the answer can change when DNS answers change. Putting URLs into a `HashSet` becomes slow and unpredictable. Joshua Bloch's book *Effective Java* uses this as a warning, and Java later added the `URI` class, whose equality does not touch the network. The lesson for you: equality for a value object should depend only on its own fields, be fast, and always give the same answer.

> **Looking ahead:** Writing `==`, `hashCode` and `copyWith` by hand is long and easy to get wrong, so Dart developers rely on code generators such as `freezed`. The Dart team spent years on a language feature called macros that was meant to replace these generators, then announced in January 2025 that it had stopped that work. Expect code generation to remain the normal approach in Flutter for some time, with smaller language and build-tool improvements around it. In TypeScript and Python, expect continued use of built-in helpers such as `readonly` types and frozen dataclasses. What to learn now: understand what the generated code does, because when equality breaks you will need to read it.

## 5.14 Design patterns: creational

A **design pattern** is a named, reusable solution to a problem that keeps appearing in software design. It is not a library or finished code. It is a shape you adapt to your situation. The Gang of Four book described 23 patterns in three groups: **creational** (how objects are made), **structural** (how objects are combined) and **behavioural** (how objects communicate). This chapter covers the ones you will meet weekly in your stack.

> **Tip:** Patterns are a **vocabulary** first. Saying "wrap the SMS client in an adapter and add a retrying decorator" tells another developer the whole design in one sentence. Learn to recognise them in the frameworks you use before forcing them into your own code.

### Singleton

A **Singleton** guarantees that a class has **only one instance** and gives global access to it. Typical uses: a configuration object, a database connection pool, a logger.

```typescript
class AppConfig {
  static #instance: AppConfig | undefined;
  private constructor(readonly apiUrl: string) {}       // 'new' is blocked from outside

  static get instance(): AppConfig {
    // Create on first use, then always return the same object
    AppConfig.#instance ??= new AppConfig(process.env.API_URL ?? "http://localhost:3000");
    return AppConfig.#instance;
  }
}
console.log(AppConfig.instance === AppConfig.instance);  // true
```

```dart
class ApiClient {
  ApiClient._internal();                                 // private constructor
  static final ApiClient instance = ApiClient._internal();   // created lazily, once
  factory ApiClient() => instance;                       // ApiClient() returns the same one
}
```

In practice, you rarely write this by hand. **NestJS providers are singletons by default**: the container creates one `PrismaService` and shares it with every class that asks for it. A Riverpod `Provider` holds one value per `ProviderScope`. In Node, a module is evaluated once, so `export const prisma = new PrismaClient()` is effectively a singleton too.

> **Common mistake:** Using hand-written singletons as global variables that any class reaches for (`Database.instance.query(...)` deep inside business code). That is hidden coupling: tests cannot replace the database and the class's real dependencies are invisible. Let a container make the one instance and **inject** it. "One instance" is fine; "global access" is the dangerous half.

> **Real-world example:** In Next.js development mode, hot reloading re-runs your modules, so `new PrismaClient()` in a module can create a new connection pool on every edit until PostgreSQL refuses connections ("too many clients"). The standard fix stores the client on `globalThis` in development so the same instance survives reloads. That is a deliberate singleton, and Chapter 31 (Prisma ORM) shows the exact code.

### Factory

A **Factory** is a function or method whose job is to create objects, so the caller does not need to know **which class** to instantiate or **how** to build it. You have already seen factory constructors (`BloodType('O-')`, `Donor.fromJson`) and static factory methods (`PhoneNumber.create`).

```typescript
interface PaymentGateway { charge(paisa: number): Promise<string>; }
class JazzCashGateway implements PaymentGateway {
  async charge(paisa: number) { return `jazzcash-${paisa}`; }
}
class StripeGateway implements PaymentGateway {
  async charge(paisa: number) { return `stripe-${paisa}`; }
}

// The factory hides the decision and the construction details
function createPaymentGateway(country: string): PaymentGateway {
  switch (country) {
    case "PK": return new JazzCashGateway();
    default: return new StripeGateway();
  }
}

const gateway = createPaymentGateway("PK");    // caller only knows the interface
```

NestJS has factories built in: `{ provide: PUSH_SENDER, useFactory: (config: ConfigService) => config.get("PUSH") === "fake" ? new FakePush() : new FcmPushSender(), inject: [ConfigService] }`.

### Builder

A **Builder** constructs a complex object step by step, with readable method calls, and validates the result at the end. It is useful when an object has many optional settings.

```typescript
class DonorQuery {
  constructor(
    readonly bloodType: string | undefined,
    readonly radiusKm: number,
    readonly availableOnly: boolean,
    readonly limit: number,
  ) {}
}

class DonorQueryBuilder {
  #bloodType?: string;
  #radiusKm = 10;
  #availableOnly = true;
  #limit = 20;

  bloodType(t: string) { this.#bloodType = t; return this; }   // 'return this' allows chaining
  within(km: number) {
    if (km <= 0 || km > 50) throw new Error("Radius must be 1-50 km");
    this.#radiusKm = km; return this;
  }
  includeUnavailable() { this.#availableOnly = false; return this; }
  take(n: number) { this.#limit = n; return this; }
  build() {
    return new DonorQuery(this.#bloodType, this.#radiusKm, this.#availableOnly, this.#limit);
  }
}

const q = new DonorQueryBuilder().bloodType("B+").within(5).take(10).build();
```

You use builders all the time without naming them: Prisma's query objects, `new DocumentBuilder().setTitle("BloodBridge API").addBearerAuth().build()` in NestJS Swagger, `Dio`'s `BaseOptions`, and SQL query builders such as Knex and Drizzle. In Dart, **named parameters** with defaults remove most of the need for builders, and the cascade operator (`..`) gives similar chaining on any object.

> **In one line:** Creational patterns control how objects are made: Singleton ensures one instance, Factory hides which class is created, and Builder assembles complex objects step by step.

> **From the past:** In 2008 **Miško Hevery**, a Google engineer who went on to co-create AngularJS, wrote a widely read blog post called "Singletons are Pathological Liars". His point was that a class which quietly reaches for a global singleton hides its real dependencies. Its constructor says it needs nothing, yet it fails in a test unless some global object was set up first, and tests start affecting each other through the shared state. His answer was dependency injection, which later became a core feature of AngularJS. The lesson for you: if you need exactly one instance, create it once at startup and pass it in, as in section 5.12, instead of letting classes fetch it from a global.

## 5.15 Design patterns: structural

### Adapter

An **Adapter** converts the interface of an existing class into the interface your code expects. It is a travel plug for software: the wall socket (a third-party SDK) does not change, and neither does your laptop (your business code); the adapter sits between them.

```typescript
// Your app's own interface
interface SmsSender { send(phone: string, text: string): Promise<{ ok: boolean }>; }

// A third-party SDK with a different shape (simplified)
class VendorSmsClient {
  async createMessage(opts: { to: string; body: string; from: string }) {
    return { sid: "SM123", status: "queued" as "queued" | "failed" };
  }
}

// The adapter translates one shape to the other
class VendorSmsAdapter implements SmsSender {
  constructor(private readonly client: VendorSmsClient, private readonly from: string) {}
  async send(phone: string, text: string) {
    const res = await this.client.createMessage({ to: phone, body: text, from: this.from });
    return { ok: res.status !== "failed" };
  }
}
```

If you switch SMS vendors, you write a new adapter. Nothing else in the app changes. Adapters are the classes that implement the "ports" in Clean Architecture (section 5.18). Repositories are adapters for databases; your Dio-based API client is an adapter for HTTP.

### Facade

A **Facade** gives one simple entry point to a complicated group of classes. The caller makes one call; the facade coordinates many steps.

```typescript
class RemoteLockFacade {
  constructor(
    private readonly devices: { findOwned(userId: number, id: string): Promise<boolean> },
    private readonly socket: { emitTo(room: string, event: string, data: unknown): void },
    private readonly audit: { record(entry: string): Promise<void> },
    private readonly push: { notifyOwner(userId: number, text: string): Promise<void> },
  ) {}

  // One call hides authorisation, real-time command, audit and notification
  async lockDevice(userId: number, deviceId: string): Promise<void> {
    if (!(await this.devices.findOwned(userId, deviceId))) throw new Error("Not your device");
    this.socket.emitTo(`device:${deviceId}`, "command:lock", { at: Date.now() });
    await this.audit.record(`user ${userId} locked ${deviceId}`);
    await this.push.notifyOwner(userId, "Lock command sent");
  }
}
```

A NestJS **service** that a controller calls is often a facade over Prisma, other services and external SDKs. Flutter's `MaterialApp` is a facade over navigation, theming, localisation and more.

> **Difference:** **Adapter vs Facade.** An **adapter** changes **one** interface into **another** that already exists in your code, so incompatible pieces fit. A **facade** creates a **new, simpler** interface over **many** pieces, so callers do less work. An adapter is a plug converter; a facade is a hotel reception desk.

### Decorator (the pattern)

A **Decorator** wraps an object to **add behaviour** while keeping the **same interface**. Because the wrapper looks exactly like the original, decorators can be stacked: retry around logging around the real sender.

```typescript
class RetryingSender implements SmsSender {
  constructor(private readonly inner: SmsSender, private readonly attempts = 3) {}

  async send(phone: string, text: string) {
    let lastError: unknown;
    for (let i = 1; i <= this.attempts; i++) {
      try {
        return await this.inner.send(phone, text);    // delegate to the wrapped object
      } catch (e) {
        lastError = e;                                 // remember and try again
      }
    }
    throw lastError;
  }
}

class LoggingSender implements SmsSender {
  constructor(private readonly inner: SmsSender) {}
  async send(phone: string, text: string) {
    console.log(`SMS → ${phone.slice(0, 6)}****`);     // never log full numbers
    return this.inner.send(phone, text);
  }
}

const sender: SmsSender = new LoggingSender(
  new RetryingSender(new VendorSmsAdapter(new VendorSmsClient(), "BloodBridge")),
);
```

Each class does one thing (SRP), new behaviours are new classes (Open/Closed), and the business code sees only `SmsSender`. Express and NestJS **middleware** and NestJS **interceptors** follow the same wrapping idea around request handlers.

### Decorators in TypeScript and NestJS

TypeScript also has a **language feature** called a decorator: a function written with `@` before a class, method, property or parameter, which runs when the class is defined and can change or annotate it. It is related to the pattern in spirit (adding behaviour without editing the code) but it is a different thing.

NestJS is built on decorators. Most of them do not change your code at all; they attach **metadata** that Nest reads at startup to build routes, validation and the DI graph.

```typescript
import { Controller, Get, Param, ParseIntPipe, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { DonorsService } from "./donors.service";

@Controller("donors")                       // class decorator: route prefix /donors
@UseGuards(JwtAuthGuard)                    // every route requires a valid JWT
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}

  @Get(":id")                               // method decorator: GET /donors/:id
  findOne(@Param("id", ParseIntPipe) id: number) {   // parameter decorator + pipe
    return this.donors.findOne(id);
  }
}
```

There are two decorator systems in TypeScript. NestJS uses the older **experimental decorators**, which need `"experimentalDecorators": true` and `"emitDecoratorMetadata": true` in `tsconfig.json`; `nest new` sets both for you. TypeScript 5.0 added **standard decorators**, which follow the JavaScript (TC39) proposal and need no flag. Here is a standard method decorator that times any async method:

```typescript
function logTime<This, Args extends unknown[], Return>(
  method: (this: This, ...args: Args) => Promise<Return>,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<Return>>,
) {
  const name = String(context.name);
  return async function (this: This, ...args: Args): Promise<Return> {
    const start = performance.now();
    try {
      return await method.apply(this, args);        // run the original method
    } finally {
      console.log(`${name} took ${(performance.now() - start).toFixed(1)} ms`);
    }
  };
}

class DonorSearch {
  @logTime
  async nearby(bloodType: string): Promise<string[]> {
    await new Promise((r) => setTimeout(r, 20));    // pretend database work
    return [`donor with ${bloodType}`];
  }
}

new DonorSearch().nearby("O-").then(console.log);   // "nearby took 21.3 ms", then the result
```

> **Difference:** **the Decorator pattern vs TypeScript decorators.** The **pattern** is an object that wraps another object at runtime and implements the same interface (`new RetryingSender(sender)`). A **TypeScript decorator** is compile-time syntax (`@Get()`) that runs a function when a class is defined, usually to attach metadata or replace a method. Python decorators (`@app.get("/")`, `@property`) are a third thing: functions that wrap functions, closer to the pattern.

> **In one line:** Structural patterns combine objects: Adapter makes interfaces fit, Facade simplifies many classes behind one, and Decorator wraps an object to add behaviour without changing its interface.

> **From the past:** TypeScript added decorators behind the `experimentalDecorators` flag in 2015, largely because the Angular team wanted them, and NestJS was later built on that version. Meanwhile the official JavaScript proposal changed its design several times. When it finally reached stage 3 at TC39 in 2022, standard decorators worked differently from the experimental ones. TypeScript 5.0 in 2023 supported the standard kind while keeping the old flag for existing code. Many frameworks, NestJS included, still depend on that flag. The lesson for you: a feature marked "experimental" can end up very different from the final standard, so check which kind of decorators your framework expects before you write your own.

## 5.16 Design patterns: behavioural

### Observer

The **Observer** pattern lets one object (the **subject** or publisher) notify many other objects (the **observers** or subscribers) when something happens, without knowing who they are. Subscribers register interest; the publisher just announces events.

It is the most widely used pattern in your stack, under many names:

| Where | Subject | Subscribe | Notify |
|---|---|---|---|
| Node.js | `EventEmitter` | `emitter.on("event", fn)` | `emitter.emit("event", data)` |
| NestJS | `EventEmitter2` (`@nestjs/event-emitter`) | `@OnEvent("request.created")` | `this.events.emit(...)` |
| Socket.IO | a socket or a room | `socket.on("location", fn)` | `io.to(room).emit(...)` |
| Dart | `Stream` / `StreamController` | `stream.listen(fn)` | `controller.add(value)` |
| Flutter | `ChangeNotifier`, `ValueNotifier` | `addListener(fn)`, `ListenableBuilder` | `notifyListeners()` |
| Browser | DOM elements | `addEventListener("click", fn)` | the browser fires events |
| React / Riverpod | state stores | `useSyncExternalStore`, `ref.watch` | state changes |

```typescript
import { EventEmitter } from "node:events";

type Events = { requestCreated: [{ id: number; bloodType: string }] };
const bus = new EventEmitter<Events>();          // typed events (recent @types/node)

// Two independent subscribers; the publisher knows neither
bus.on("requestCreated", (req) => console.log("notify donors for", req.bloodType));
bus.on("requestCreated", (req) => console.log("write audit log for request", req.id));

bus.emit("requestCreated", { id: 7, bloodType: "AB-" });
```

```dart
import 'dart:async';

class GeoPoint { const GeoPoint(this.lat, this.lng); final double lat, lng; }

class LocationService {
  final _controller = StreamController<GeoPoint>.broadcast();   // many listeners allowed
  Stream<GeoPoint> get updates => _controller.stream;           // expose only the stream
  void push(GeoPoint p) => _controller.add(p);
  Future<void> dispose() => _controller.close();
}

Future<void> main() async {
  final service = LocationService();
  final sub = service.updates.listen((p) => print('moved to ${p.lat},${p.lng}'));
  service.push(const GeoPoint(31.52, 74.35));
  await Future<void>.delayed(Duration.zero);    // let the stream deliver the event
  await sub.cancel();                           // always unsubscribe
  await service.dispose();
}
```

> **Common mistake:** Subscribing without unsubscribing. A Flutter `State` that calls `stream.listen` in `initState` but never cancels the subscription in `dispose`, or a React effect that calls `socket.on` without returning a clean-up function that calls `socket.off`, keeps old listeners alive. The result is a memory leak and duplicated handlers: one GPS update triggers the same toast three times. Every `on`/`listen` needs a matching `off`/`cancel`.

> **Real-world example:** In **NOX**, when a device reports that it left its geofence, the NestJS gateway emits a `device.geofence_exit` event. Separate listeners save the alert in PostgreSQL, push it over Socket.IO to the dashboard room for that organisation, and send an FCM notification to the owner's phone. Adding SMS alerts later means adding one listener; the gateway code is not edited.

### Strategy

The **Strategy** pattern defines a family of interchangeable algorithms behind one interface, so the algorithm can be chosen at runtime. It replaces long `if`/`switch` chains that select behaviour.

```typescript
interface Candidate { name: string; distanceKm: number; donations: number }
interface RankingStrategy { score(c: Candidate): number }

const nearestFirst: RankingStrategy = { score: (c) => -c.distanceKm };
const experiencedFirst: RankingStrategy = { score: (c) => c.donations * 10 - c.distanceKm };

function rank(candidates: Candidate[], strategy: RankingStrategy): Candidate[] {
  return [...candidates].sort((a, b) => strategy.score(b) - strategy.score(a));
}

const pool = [
  { name: "A", distanceKm: 2, donations: 0 },
  { name: "B", distanceKm: 6, donations: 5 },
];
console.log(rank(pool, nearestFirst).map((c) => c.name));      // [ 'A', 'B' ]
console.log(rank(pool, experiencedFirst).map((c) => c.name));  // [ 'B', 'A' ]
```

In TypeScript, Dart and Python, a strategy is often just a **function** passed as an argument, which is the same idea with less ceremony: `items.sort(compareFn)` is the Strategy pattern. Passport.js in NestJS (Chapter 24) calls its login methods "strategies" for exactly this reason: `LocalStrategy`, `JwtStrategy` and `GoogleStrategy` are interchangeable ways to authenticate.

> **Difference:** **Strategy vs Factory.** A **factory** decides **which object to create**. A **strategy** is **an algorithm you plug in** to change how something behaves. They often appear together: a factory reads configuration and returns the right strategy.

> **Difference:** **Observer vs Strategy.** With Observer, **many** subscribers react **after** something happens, and the publisher does not care what they do. With Strategy, **one** chosen algorithm is called to **do the work**, and the caller uses its result.

### Repository

The **Repository** pattern puts all access to stored data for one kind of entity behind a collection-like interface (`findById`, `findNearby`, `save`). Business code asks the repository for objects and never sees SQL, Prisma or HTTP. The pattern was described by Martin Fowler (2002) and Eric Evans (2003).

```typescript
// domain/donor.repository.ts — the contract the business layer owns
export interface DonorRecord {
  id: number; name: string; bloodType: string; lat: number; lng: number;
}

export interface DonorRepository {
  findById(id: number): Promise<DonorRecord | null>;
  findNearby(bloodType: string, lat: number, lng: number, km: number): Promise<DonorRecord[]>;
  save(donor: DonorRecord): Promise<void>;
}
```

```typescript
// infrastructure/prisma-donor.repository.ts — one implementation (simplified)
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DonorRecord, DonorRepository } from "../domain/donor.repository";

@Injectable()
export class PrismaDonorRepository implements DonorRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: number) {
    return this.prisma.donor.findUnique({ where: { id } });
  }
  findNearby(bloodType: string, lat: number, lng: number, km: number) {
    // Real version: a PostGIS ST_DWithin query (Chapter 29) via $queryRaw
    return this.prisma.$queryRaw<DonorRecord[]>`
      SELECT id, name, "bloodType", lat, lng FROM "Donor"
      WHERE "bloodType" = ${bloodType}
        AND ST_DWithin(location, ST_MakePoint(${lng}, ${lat})::geography, ${km * 1000})`;
  }
  async save(d: DonorRecord) {
    await this.prisma.donor.upsert({ where: { id: d.id }, update: d, create: d });
  }
}
```

```typescript
// testing/in-memory-donor.repository.ts — a second implementation for tests
export class InMemoryDonorRepository implements DonorRepository {
  #rows = new Map<number, DonorRecord>();
  async findById(id: number) { return this.#rows.get(id) ?? null; }
  async findNearby(bloodType: string) {
    return [...this.#rows.values()].filter((r) => r.bloodType === bloodType);
  }
  async save(d: DonorRecord) { this.#rows.set(d.id, { ...d }); }
}
```

> **Common mistake:** Wrapping Prisma in a repository that only renames its methods (`findMany` → `getAll`) for every table "because Clean Architecture says so". Prisma Client is already a well-typed data access layer. A repository earns its place when it hides **real complexity** (raw PostGIS SQL, caching, combining two sources), when you need a **fake for tests**, or when the domain must not depend on Prisma types. In a small NestJS app, calling `PrismaService` from services is perfectly reasonable.

> **Real-world example:** In **BloodBridge**, the Flutter app has a `DonorRepository` that first returns cached donors from local storage, then calls the NestJS API with Dio, then updates the cache. The donor search screen only calls `repository.nearby(bloodType)`. The offline cache, retry logic and JSON parsing are invisible to the UI, and the widget tests use a fake repository that returns three donors instantly (Chapter 20).

> **In one line:** Behavioural patterns organise communication: Observer broadcasts events to subscribers, Strategy plugs in interchangeable algorithms, and Repository hides storage behind a collection-like interface.

## 5.17 Patterns at a glance

| Pattern | Problem | Where you meet it in your stack |
|---|---|---|
| Singleton | Exactly one shared instance | NestJS default provider scope, `PrismaClient`, Dart `static final instance` |
| Factory | Hide which class gets created | Dart `factory` constructors, `fromJson`, NestJS `useFactory` |
| Builder | Many optional settings, readable construction | Swagger `DocumentBuilder`, query builders, Dio options |
| Adapter | Make a third-party API fit your interface | Repositories, SDK wrappers, API clients |
| Facade | One simple call over many steps | NestJS services, `MaterialApp` |
| Decorator | Add behaviour by wrapping, same interface | Retry/logging wrappers, interceptors, middleware |
| Observer | Notify many listeners of events | `EventEmitter`, Socket.IO, Dart `Stream`, `ChangeNotifier` |
| Strategy | Swap algorithms at runtime | Passport strategies, sort comparators, ranking rules |
| Repository | Hide data access behind a collection | Data layer in Flutter clean architecture, NestJS |
| Dependency Injection | Supply dependencies from outside | NestJS container, Riverpod, FastAPI `Depends` |
| Template Method | Fixed steps, one step varies | Abstract base classes, Flutter `State` lifecycle |

## 5.18 Architecture: MVC, MVVM and Clean Architecture

Patterns organise a few classes. **Architectural patterns** organise a whole application into **layers**, each with one job and strict rules about which layers may depend on which.

### MVC

> **The problem it solved:** In 1979, while working with Smalltalk at Xerox PARC, **Trygve Reenskaug** wanted users to see and edit the same data in several views at once without the views getting out of sync. His answer was **Model-View-Controller**: keep the data and rules (model) separate from what is drawn (view) and from the code that handles input (controller). Web frameworks such as Ruby on Rails (2004) made MVC the standard shape of server-side apps.

| Layer | Job | In NestJS terms |
|---|---|---|
| **Model** | Data and business rules | Prisma models, entities, services |
| **View** | What the user sees | JSON responses (or a Next.js / Flutter client) |
| **Controller** | Receive input, call the model, choose the response | `@Controller()` classes |

A NestJS API is MVC with the view replaced by JSON: a controller receives HTTP, calls a service, and returns data that becomes the JSON "view".

### MVVM

**Model-View-ViewModel** is the common shape of modern UI apps. The **ViewModel** holds the screen's state and actions, exposes them as observable values, and knows nothing about widgets. The **View** watches the ViewModel and redraws when it changes.

In Flutter with Riverpod, a `Notifier` or `AsyncNotifier` is the ViewModel and the widget that calls `ref.watch` is the View:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// ViewModel: state + actions, no widgets
class DonorSearchViewModel extends AsyncNotifier<List<String>> {
  @override
  Future<List<String>> build() async => [];            // initial state

  Future<void> search(String bloodType) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => ref.read(donorRepositoryProvider).nearby(bloodType),   // Model via repository
    );
  }
}

final donorSearchProvider =
    AsyncNotifierProvider<DonorSearchViewModel, List<String>>(DonorSearchViewModel.new);

// View: draws whatever state the ViewModel holds
class DonorSearchScreen extends ConsumerWidget {
  const DonorSearchScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final donors = ref.watch(donorSearchProvider);
    return donors.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(child: Text('Error: $e')),
      data: (list) => ListView(children: [for (final d in list) ListTile(title: Text(d))]),
    );
  }
}
```

> **Difference:** **MVC vs MVVM.** In **MVC**, the controller actively handles input and tells the view what to show. In **MVVM**, the view **binds** to observable state in the ViewModel and updates itself; the ViewModel never references the view. MVC fits request/response servers; MVVM fits reactive UIs such as Flutter and React.

### Clean Architecture

> **The problem it solved:** In many projects, business rules were mixed into UI code and database code, so changing the database or the framework meant rewriting the rules. Ideas such as **Hexagonal Architecture** (Alistair Cockburn, "ports and adapters", around 2005) and **Onion Architecture** addressed this. In 2012 **Robert C. Martin** combined them under the name **Clean Architecture**: business rules in the centre, frameworks and databases on the outside, and dependencies pointing only inward.

```text
   ┌───────────────────────────────────────────────┐
   │ Presentation / Frameworks                     │
   │ (Flutter widgets, NestJS controllers)         │
   │   ┌───────────────────────────────────────┐   │
   │   │ Application (use cases, services)     │   │
   │   │   ┌───────────────────────────────┐   │   │
   │   │   │ Domain                        │   │   │
   │   │   │ entities, value objects,      │   │   │
   │   │   │ repository INTERFACES         │   │   │
   │   │   └───────────────────────────────┘   │   │
   │   └───────────────────────────────────────┘   │
   │ Data / Infrastructure                         │
   │ (Prisma, Dio, Firebase: implement interfaces) │
   └───────────────────────────────────────────────┘

   Rule: source code dependencies point INWARD only.
   The domain imports nothing from Flutter, NestJS or Prisma.
```

The **Dependency Rule** is Dependency Inversion (section 5.11) applied to a whole app. The domain defines `DonorRepository`; the data layer implements it with Prisma or Dio; DI connects them at the composition root.

A Flutter app organised this way, by feature and then by layer (the folder structure Chapter 20 builds out fully):

```text
lib/
├── main.dart                     composition root: ProviderScope, runApp
├── core/                         shared: theme, Dio client, errors, utils
└── features/
    └── donor_search/
        ├── domain/               pure Dart, no Flutter imports
        │   ├── donor.dart                 entity / value objects
        │   └── donor_repository.dart      abstract interface
        ├── data/                 talks to the outside world
        │   ├── donor_dto.dart             JSON model (json_serializable)
        │   └── api_donor_repository.dart  implements DonorRepository with Dio
        ├── application/          use cases / ViewModels (Riverpod Notifiers)
        │   └── donor_search_view_model.dart
        └── presentation/         widgets and screens only
            ├── donor_search_screen.dart
            └── donor_card.dart
```

A NestJS backend uses the same idea with its module system:

```text
src/
├── main.ts                       bootstrap: create app, global pipes, listen
├── app.module.ts                 composition root: imports feature modules
├── prisma/                       PrismaModule + PrismaService (infrastructure)
└── donors/
    ├── donors.module.ts          wires controller, service, repository token
    ├── donors.controller.ts      presentation: HTTP routes, DTOs, status codes
    ├── dto/create-donor.dto.ts   input validation (class-validator)
    ├── donors.service.ts         application: use cases and business rules
    ├── domain/                   entities, value objects, repository interface
    └── infrastructure/           PrismaDonorRepository, external SDK adapters
```

> **Common mistake:** Adopting full Clean Architecture for a small app: four layers, mappers between three model types and a use-case class per button, for an app with five screens. Architecture should match the size and lifetime of the project. For a freelance landing page or a prototype, a simple feature-folder structure is better. Add layers when the app grows, when several developers work on it, or when the business rules are valuable enough to protect, as in NOX and BloodBridge.

> **In one line:** Architectural patterns split an app into layers; Clean Architecture keeps business rules in the centre and makes frameworks and databases depend on them, never the reverse.

> **Looking ahead:** AI coding agents now work inside real repositories: they read files, make changes and run tests. They do best in code where each layer has a clear job and dependencies point one way, because they can change one part without understanding the whole app. Expect clear architecture to matter more as teams hand routine changes to agents. Expect teams to write their layer rules down so that both people and tools can follow them. What to learn now: be able to explain which layer a piece of code belongs in and why, because you will be the one reviewing changes that break those rules.

## 5.19 OOP vs functional programming

**Functional programming** (FP) builds programs from **pure functions** (the same input always gives the same output, with no side effects) and **immutable data**, combined with higher-order functions such as `map`, `filter` and `reduce` (Chapter 4). OOP builds programs from objects that bundle state and behaviour.

| | Object-oriented | Functional |
|---|---|---|
| Basic unit | Objects (data + methods) | Functions and plain data |
| State | Encapsulated, often mutable, inside objects | Immutable; new values are returned |
| Reuse | Inheritance, composition, interfaces | Function composition, higher-order functions |
| Variation | Polymorphism (subclasses) | Passing functions, pattern matching on data |
| Strength | Modelling long-lived things with rules and identity | Data transformations, concurrency, easy testing |
| Examples in your stack | NestJS services, Flutter `State`, Dart models | React function components and hooks, array pipelines, Redux reducers |

The two are not enemies, and your languages are all **multi-paradigm**. Modern code mixes them: immutable value objects (an FP idea) inside OOP classes, `copyWith` instead of setters, strategies passed as plain functions, sealed classes with pattern matching. React moved from class components to function components and hooks in 2019; Flutter widgets are classes whose `build` method behaves like a pure function from state to UI.

```typescript
// Functional style: plain data in, new data out, no hidden state
type Donor = Readonly<{
  name: string; bloodType: string; distanceKm: number; available: boolean;
}>;

const nearbyAvailable = (donors: readonly Donor[], type: string, km: number) =>
  donors
    .filter((d) => d.available && d.bloodType === type && d.distanceKm <= km)
    .toSorted((a, b) => a.distanceKm - b.distanceKm)      // toSorted returns a new array
    .map((d) => d.name);
```

> **Difference:** **OOP vs FP.** OOP asks "**which object is responsible** for this behaviour and its data?". FP asks "**what transformation** turns this input into that output?". Use objects for things with identity, lifecycle and rules (a device connection, a database service, a screen's state). Use functions for calculations and data pipelines (filtering donors, formatting reports, reducers).

> **In one line:** OOP organises code around responsible objects, FP around pure transformations of immutable data, and professional code uses both where each fits.

> **Looking ahead:** The old split between "OOP languages" and "functional languages" keeps fading. Java added records and sealed classes, Dart 3 added records, patterns and sealed classes, Python added structural pattern matching, and TypeScript code often mixes classes with pure functions. Expect this mixing to continue. Immutable data, exhaustive matching and small service classes are likely to become the usual style in all three of your languages. What to learn now: get comfortable with both styles and choose by the problem. Use objects for things with identity and rules, and functions for transforming data.

## 5.20 Putting it all together: the BloodBridge request alert module

Here is a small but complete design that uses most of this chapter. When a hospital creates an urgent blood request, BloodBridge must find eligible, compatible donors within 10 km and notify them, without notifying anyone who donated in the last 90 days.

```text
BloodRequestService.create()          application layer (use case)
  │  uses
  ├── BloodType (value object)        domain: valid types + compatibility
  ├── Donor (entity)                  domain: 90-day rule lives here
  ├── DonorRepository (interface)     domain port
  │      └── InMemory / Prisma impl   infrastructure adapters
  ├── Notifier (interface)            domain port
  │      └── LoggingNotifier(Fcm...)  decorator around an adapter
  └── EventEmitter                    observer: audit + analytics listeners
```

```typescript
// alert-module.ts — run with: npx tsx alert-module.ts
import { EventEmitter } from "node:events";

// ---------- domain: value object ----------
const TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
type BloodTypeCode = (typeof TYPES)[number];

class BloodType {
  private constructor(readonly code: BloodTypeCode) {}
  static parse(raw: string): BloodType {
    const code = raw.trim().toUpperCase();
    if (!(TYPES as readonly string[]).includes(code)) {
      throw new Error(`Invalid blood type ${raw}`);
    }
    return new BloodType(code as BloodTypeCode);
  }
  /** Can a donor with this type give red cells to a patient with `patient` type? */
  canDonateTo(patient: BloodType): boolean {
    const [dAbo, dRh] = [this.code.replace(/[+-]/, ""), this.code.endsWith("+")];
    const [pAbo, pRh] = [patient.code.replace(/[+-]/, ""), patient.code.endsWith("+")];
    const aboOk = dAbo === "O" || dAbo === pAbo || pAbo === "AB";
    const rhOk = !dRh || pRh;                    // Rh+ blood only to Rh+ patients
    return aboOk && rhOk;
  }
  equals(o: BloodType) { return o.code === this.code; }
}

// ---------- domain: entity ----------
class Donor {
  constructor(
    readonly id: number,
    readonly name: string,
    readonly bloodType: BloodType,
    readonly distanceKm: number,
    private lastDonation: Date | null,
    readonly deviceToken: string,
  ) {}
  isEligible(today: Date): boolean {
    if (!this.lastDonation) return true;
    return (today.getTime() - this.lastDonation.getTime()) / 86_400_000 >= 90;
  }
}

// ---------- domain: ports (interfaces) ----------
interface DonorRepository { findWithinKm(km: number): Promise<Donor[]> }
interface Notifier { send(token: string, message: string): Promise<void> }
interface Clock { now(): Date }

// ---------- infrastructure: adapters ----------
class InMemoryDonorRepository implements DonorRepository {
  constructor(private readonly donors: Donor[]) {}
  async findWithinKm(km: number) { return this.donors.filter((d) => d.distanceKm <= km); }
}
class ConsoleFcmNotifier implements Notifier {           // stands in for firebase-admin
  async send(token: string, message: string) {
    console.log(`  push → ${token}: ${message}`);
  }
}
class CountingNotifier implements Notifier {             // decorator: same interface
  count = 0;
  constructor(private readonly inner: Notifier) {}
  async send(token: string, message: string) {
    this.count++;
    await this.inner.send(token, message);
  }
}

// ---------- application: the use case ----------
type RequestEvents = { "request.alerted": [{ bloodType: string; notified: number }] };

class BloodRequestService {
  static readonly RADIUS_KM = 10;
  constructor(
    private readonly donors: DonorRepository,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
    private readonly events: EventEmitter<RequestEvents>,
  ) {}

  async create(patientTypeRaw: string, hospital: string): Promise<number> {
    const patientType = BloodType.parse(patientTypeRaw);          // validate at the boundary
    const today = this.clock.now();
    const nearby = await this.donors.findWithinKm(BloodRequestService.RADIUS_KM);
    const matches = nearby
      .filter((d) => d.bloodType.canDonateTo(patientType) && d.isEligible(today))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    for (const d of matches) {
      await this.notifier.send(d.deviceToken, `${patientType.code} needed at ${hospital}`);
    }
    this.events.emit("request.alerted", {
      bloodType: patientType.code,
      notified: matches.length,
    });
    return matches.length;
  }
}

// ---------- composition root ----------
const today = new Date("2026-11-07");
const daysAgo = (n: number) => new Date(today.getTime() - n * 86_400_000);
const repo = new InMemoryDonorRepository([
  new Donor(1, "Sara", BloodType.parse("O-"), 2.5, null, "tok-sara"),
  new Donor(2, "Hina", BloodType.parse("A-"), 4.0, daysAgo(30), "tok-hina"),
  new Donor(3, "Ali", BloodType.parse("A+"), 6.0, null, "tok-ali"),
  new Donor(4, "Zara", BloodType.parse("O+"), 12.0, null, "tok-zara"),
  new Donor(5, "Omar", BloodType.parse("A-"), 8.0, daysAgo(120), "tok-omar"),
]);
const notifier = new CountingNotifier(new ConsoleFcmNotifier());
const events = new EventEmitter<RequestEvents>();
events.on("request.alerted", (e) =>
  console.log(`audit: ${e.bloodType} request, ${e.notified} notified`),
);

const service = new BloodRequestService(repo, notifier, { now: () => today }, events);
service
  .create("a+", "Mayo Hospital")
  .then((n) => console.log(`done: ${n} donors, ${notifier.count} pushes`));
```

Running it prints:

```text
  push → tok-sara: A+ needed at Mayo Hospital
  push → tok-ali: A+ needed at Mayo Hospital
  push → tok-omar: A+ needed at Mayo Hospital
audit: A+ request, 3 notified
done: 3 donors, 3 pushes
```

Hina is compatible but donated 30 days ago, so the entity's rule excludes her. Zara is 12 km away, so the repository excludes her. Each class has one job:

- **Value object** `BloodType`: validation and compatibility, written once.
- **Entity** `Donor`: identity plus the 90-day rule.
- **Interfaces** `DonorRepository`, `Notifier`, `Clock`: the ports, owned by the domain (Dependency Inversion).
- **Adapters** and a **decorator**: replaceable infrastructure.
- **Service** `BloodRequestService`: the use case, depending only on abstractions (dependency injection through the constructor).
- **Observer** `EventEmitter`: auditing added without touching the use case (Open/Closed).

To move this into NestJS, each class becomes an `@Injectable()` provider, the interfaces get injection tokens, `PrismaDonorRepository` replaces the in-memory one with a PostGIS query, and the composition root becomes `@Module({ providers: [...] })`. The business code does not change.

> **Note:** The compatibility rule here covers red cell donation with ABO and Rh only. Real transfusion rules involve more checks and are decided by medical staff; an app should present matches, not make clinical decisions.

## OOP and patterns cheat sheet

| Goal | TypeScript | Dart | Python |
|---|---|---|---|
| Declare a class | `class Donor {}` | `class Donor {}` | `class Donor:` |
| Short constructor | `constructor(public name: string) {}` | `Donor(this.name);` | `def __init__(self, name): self.name = name` |
| Alternative constructor | `static fromJson(j): Donor` | `Donor.fromJson(...)` / `factory` | `@classmethod def from_json(cls, j)` |
| Private member | `private x` / `#x` | `_x` (library-private) | `_x` (convention) |
| Read-only field | `readonly x` | `final x` | `@property` / frozen dataclass |
| Inherit | `class B extends A` + `super(...)` | `class B extends A` + `super.x` | `class B(A):` + `super().__init__()` |
| Override | `override m()` | `@override m()` | define `m` again (`@override` for checkers) |
| Interface | `interface I {}` + `implements` | `abstract interface class I` / any class | `Protocol` or `ABC` |
| Abstract class | `abstract class A` | `abstract class A` | `class A(ABC)` + `@abstractmethod` |
| Mixin | function returning a class | `mixin M` + `with M` | mixin class + multiple inheritance |
| Value equality | `equals()` method | `==` + `hashCode` / Equatable | `@dataclass` (`__eq__`, `__hash__`) |
| Copy with changes | `{ ...obj, x: 1 }` | `copyWith(x: 1)` / freezed | `dataclasses.replace(obj, x=1)` |
| Inject a dependency | constructor parameter / `@Inject(TOKEN)` | constructor parameter / `ref.watch` | constructor parameter / `Depends` |

## Chapter summary

- **OOP** bundles data with the only code allowed to change it. It grew from Simula 67 and Smalltalk to fix the problems of structured programs where any function could change any data.
- A **class** is a blueprint; an **object** is an instance. `this`/`self` is the current object. In TypeScript, `this` depends on how a method is called, so detached methods lose it.
- **Constructors** make objects valid from the start. TypeScript has parameter properties; Dart has initialising formals, initialiser lists, `const`, named and factory constructors; Python has `__init__` and `@classmethod`.
- **Access modifiers** control visibility: TypeScript `private` is compile-time, `#private` is runtime; Dart `_` is private to the file; Python privacy is a convention. **Getters/setters** run code behind field syntax; **static** members belong to the class.
- **Encapsulation** protects invariants; **abstraction** hides implementation behind interfaces and abstract classes; **inheritance** reuses code for true "is-a" relationships and should stay shallow; **polymorphism** lets one piece of code work with many types.
- Dart classes are **implicit interfaces**; Python offers **ABCs** (nominal) and **Protocols** (structural). TypeScript and Python are structurally typed; Dart is nominally typed.
- **Overriding** is runtime replacement in a subclass; **overloading** is several signatures chosen at compile time (TypeScript only, of your three languages).
- **Prefer composition over inheritance**; use **mixins** for small reusable behaviour.
- Aim for **low coupling and high cohesion**. **SOLID**: single responsibility, open/closed, Liskov substitution, interface segregation, dependency inversion.
- **Dependency injection** supplies dependencies from outside. NestJS has a DI container with providers and tokens; Riverpod providers and overrides act as DI in Flutter.
- **Entities** are defined by identity; **value objects** by their values, and should be immutable. Use `copyWith`, and always override `==` and `hashCode` together.
- Key patterns: **Singleton, Factory, Builder** (creational); **Adapter, Facade, Decorator** (structural); **Observer, Strategy, Repository** (behavioural). TypeScript decorators are a language feature, distinct from the Decorator pattern.
- **MVC** suits servers, **MVVM** suits reactive UIs, and **Clean Architecture** keeps business rules in the centre with dependencies pointing inward.
- OOP and functional programming are complementary; modern code uses immutable data and functions inside a clear object structure.

## Key terms

| Term | Simple meaning |
|---|---|
| Class | A blueprint describing an object's data and behaviour |
| Object / instance | One concrete thing created from a class |
| Field / property | A piece of data stored in each object |
| Method | A function that belongs to a class |
| `this` / `self` | The object a method is working on |
| Constructor | Code that runs when an object is created and makes it valid |
| Parameter property | TypeScript shortcut that declares and assigns a field from a constructor parameter |
| Initialiser list | Dart code after `:` in a constructor that runs before the body |
| Factory constructor | A Dart constructor that may return an existing or subclass object |
| Access modifier | A keyword controlling who can use a member (`public`, `private`, `protected`) |
| Getter / setter | Methods that run when a property is read / assigned |
| Static member | A field or method that belongs to the class, not to each object |
| Invariant | A rule about an object's data that must always be true |
| Encapsulation | Hiding data behind methods so invariants cannot be broken |
| Abstraction | Showing what something does while hiding how |
| Interface | A contract of methods with no implementation |
| Abstract class | A class that cannot be instantiated and may contain shared code |
| Inheritance | A subclass reusing and extending a parent class |
| Override | A subclass replacing a parent's method |
| Overload | Several versions of a method with different parameters |
| Polymorphism | One piece of code working with many types |
| Duck typing | Accepting any object that has the needed methods |
| Composition | Building an object from other objects it holds |
| Delegation | Passing a call on to a held object |
| Mixin | Reusable code mixed into classes without being their parent |
| Coupling | How much modules depend on each other |
| Cohesion | How well the parts of one module belong together |
| SOLID | Five design principles for maintainable OOP code |
| Dependency injection | Supplying an object's dependencies from outside |
| DI / IoC container | A framework component that creates and wires objects |
| Injection token | A unique key that names a dependency for the container |
| Composition root | The one place where real objects are created and connected |
| Entity | An object defined by its identity |
| Value object | An immutable object defined only by its values |
| `copyWith` | A method returning a copy with some fields changed |
| `hashCode` | A number derived from an object, used by hash-based collections |
| Design pattern | A named, reusable solution to a common design problem |
| Repository | An object that hides data access behind a collection-like interface |
| MVVM | Model-View-ViewModel: the view observes state held by a ViewModel |
| Clean Architecture | Layers with business rules in the centre and dependencies pointing inward |

## Exercises

1. Write a `Medicine` class for Pillpoint in TypeScript, Dart and Python with `name`, `pharmacyId` and a private `quantity`. Add `restock(n)` and `sell(n)` so that quantity can never go negative. Show that direct assignment to `quantity` fails in TypeScript (`#quantity`) and Dart (from another file).
2. In TypeScript, create a class with a method that uses `this`, pass the method to `setTimeout` directly, and observe the error. Fix it in three different ways.
3. Write a Dart `Donor` class with a main constructor, a `Donor.fromJson` named constructor and a `toJson` method. Round-trip a donor through JSON and print it.
4. Create a Dart `factory` constructor for `BloodType` that caches instances, and prove with `identical` that two calls with `'o+'` and `'O+'` return the same object.
5. Build an error hierarchy for your NestJS app: `AppError`, `NotFoundError`, `ForbiddenError` and `ValidationError` with a `fields` list. Write one function that converts any `AppError` into `{ statusCode, code, message }`.
6. Define a `Notifier` interface and three implementations (console, fake that records calls, and a "slow" one that waits 500 ms). Write a function that sends the same message through a list of notifiers.
7. Rewrite the `Vehicle` example from section 5.9 so it also supports an optional fuel sensor, without creating any new subclasses of `Vehicle`.
8. Write a Dart mixin `Validatable` with a method `List<String> validate()` that subclasses fill in, and an `isValid` getter. Mix it into two unrelated classes.
9. Write a Dart `GeoPoint` value object with correct `==` and `hashCode`. Then remove `hashCode` and show that a `Set<GeoPoint>` now keeps duplicates. Finally, rewrite it with Equatable.
10. Take this method and refactor it to follow the Open/Closed principle using the Strategy pattern: `price(plan: "basic" | "pro" | "enterprise", months: number)`, where each plan has a different discount rule.
11. Build a retrying, logging SMS sender using the Decorator pattern, with a fake inner sender that fails twice and then succeeds. Print the attempts.
12. In a fresh NestJS project (`nest new di-practice`), create a `PUSH_SENDER` token with two implementations, choose one with `useFactory` based on an environment variable, and write a Jest test that injects a fake with `useValue`.
13. Sketch the folder structure for the ScamShield AI Flutter app using clean architecture (domain, data, application, presentation) for two features: "scan message" and "history". List which classes go in each folder.
14. Extend the alert module in section 5.20: add a `SmsNotifier` used only for donors without a device token, add a listener that counts requests per blood type, and write three tests with a frozen clock.

## Interview questions

> **Interview:** What are the four pillars of object-oriented programming?

Encapsulation hides an object's internal state and allows changes only through methods that enforce its invariants. Abstraction exposes what an object does through a simple interface while hiding how it does it. Inheritance lets a subclass reuse and specialise the code of a parent class in an "is-a" relationship. Polymorphism lets code written against a parent type or interface work with any subtype, with each object responding through its own implementation, usually chosen at runtime by dynamic dispatch. Together they aim to make code easier to change safely.

> **Interview:** What is the difference between an interface and an abstract class?

An interface is a pure contract: method signatures with no implementation or state, and a class can implement many interfaces. An abstract class cannot be instantiated but can contain fields, constructors and finished methods alongside abstract ones, and a class can extend only one. I use an interface when unrelated implementations should be interchangeable, such as a Prisma repository and an in-memory fake, and an abstract class when related classes share real code and differ in a few steps. In TypeScript interfaces disappear at runtime, which is why NestJS needs injection tokens for them; in Dart every class also defines an implicit interface.

> **Interview:** Why is composition often preferred over inheritance?

Inheritance creates a tight, compile-time coupling to the parent's implementation. Deep hierarchies suffer from the fragile base class problem, cannot express combinations of features without a class explosion, and drag unwanted members into subclasses. Composition builds objects from smaller parts they hold behind interfaces, so behaviour can be combined freely, swapped at runtime and replaced with fakes in tests. I still use inheritance for genuine, shallow "is-a" relationships with shared code, such as an error hierarchy or framework base classes like `StatelessWidget`.

> **Interview:** Explain the SOLID principles briefly.

Single Responsibility: a class should have one reason to change. Open/Closed: add new behaviour by adding code rather than modifying tested code, usually through polymorphism or strategies. Liskov Substitution: subtypes must be usable wherever their base type is expected without breaking its contract. Interface Segregation: prefer several small, focused interfaces so clients do not depend on methods they do not use. Dependency Inversion: high-level business code and low-level details should both depend on abstractions that the business layer owns. In NestJS this shows up as thin controllers, focused services, small interfaces with injection tokens, and infrastructure adapters behind them.

> **Interview:** What is dependency injection and how does NestJS implement it?

Dependency injection means an object receives its dependencies from outside, normally through its constructor, instead of creating them with `new`. It makes dependencies explicit, lets implementations be swapped, and makes unit testing with fakes easy. NestJS has an IoC container: classes marked `@Injectable()` are registered as providers in a module, and when Nest instantiates a class it reads the constructor parameter types from decorator metadata and supplies the matching providers, which are singletons by default. For interfaces, which do not exist at runtime, you register a custom provider with a token and use `@Inject(TOKEN)`. In tests, `Test.createTestingModule` lets you override any provider with `useValue` or `useClass`.

> **Interview:** What is the difference between overriding and overloading?

Overriding is when a subclass provides its own implementation of a method with the same signature as the parent's; which version runs is decided at runtime by the actual object type, which is the basis of subtype polymorphism. Overloading is when several methods share a name but have different parameter lists, and the compiler chooses one from the argument types at compile time. TypeScript supports overload signatures with one implementation; Dart does not support overloading and uses optional and named parameters instead; Python replaces earlier definitions and uses `functools.singledispatch` or `typing.overload` for similar effects.

> **Interview:** What is the difference between an entity and a value object?

An entity has an identity that persists while its attributes change, so two entities are equal only if they have the same identifier, for example a donor with id 42. A value object has no identity and is defined entirely by its values, so two value objects with the same values are interchangeable, for example `Money(500, "PKR")` or a `GeoPoint`. Value objects should be immutable, validate themselves on creation, and implement value equality, which in Dart means overriding both `==` and `hashCode` consistently.

> **Interview:** Describe the Observer pattern and where you have used it.

The Observer pattern lets a subject notify any number of subscribers when an event occurs, without knowing who they are, which decouples the producer of an event from its consumers. In Node it is `EventEmitter`, in NestJS the event emitter module with `@OnEvent`, in Dart it is `Stream` and `ChangeNotifier`, and Socket.IO is observer over the network. In a monitoring app, a geofence-exit event can have separate listeners that store the alert, push it to the dashboard over Socket.IO and send an FCM notification. The important practical rule is to always unsubscribe, cancelling stream subscriptions in `dispose` or removing socket listeners in effect clean-ups, to avoid leaks and duplicate handlers.

> **Interview:** How would you structure a Flutter app using Clean Architecture?

I organise by feature, and inside each feature by layer. The domain layer holds entities, value objects and abstract repository interfaces in pure Dart with no Flutter or package dependencies. The data layer holds DTOs with JSON serialisation and repository implementations using Dio, local storage or Firebase. The application layer holds use cases or Riverpod Notifiers acting as ViewModels. The presentation layer holds widgets that watch providers. Dependencies point inward only, and Riverpod providers act as the composition root, with overrides used in tests to inject fakes. For small apps I simplify the layers rather than adding ceremony.

> **Interview:** When would you avoid object-oriented design in favour of a functional style?

For data transformations and calculations that have no identity or lifecycle, such as filtering and sorting search results, computing totals or formatting reports, pure functions over immutable data are simpler, easier to test and safe to run concurrently. React function components, reducers and array pipelines are good examples. I keep objects for things with state, identity and rules, such as services, database clients, socket connections and domain entities, and I combine both: immutable value objects, strategies as plain functions and pattern matching on sealed types inside an object-oriented structure.
