# Chapter 42: Revision Notes: Dart

These notes are a fast review of the Dart language for Flutter work and for interviews. They do not teach Dart from zero. Each section covers one topic in a few bullets and one short example, and points you to the section of Chapter 18 (Dart) with the full explanation. Read Chapter 18 first if a topic feels new. For Dart inside Flutter widgets, state and networking, see Chapter 19 (Flutter Fundamentals) and Chapter 20 (Flutter State, Navigation and Networking). Before an interview, read the bullets and boxes, then answer the interview questions at the end out loud. While coding, keep the cheat sheet open in a second window. Every complete example runs with a current Dart 3 SDK (`dart run file.dart`), so test anything you are unsure about.

**What you will learn in this chapter**

- How Dart runs (JIT, AOT, JavaScript, WebAssembly) and the main `dart` commands
- Variables, numbers, strings, operators, control flow and sound null safety
- Collections, functions and the four kinds of parameters
- Classes, constructors, equality, inheritance, mixins, extensions and enums
- Generics, records, patterns, sealed classes and class modifiers
- Exceptions, Futures, the event loop, Streams and isolates
- Libraries, packages, JSON code generation, testing and the analyser
- The differences between Dart and TypeScript that cause bugs

## 42.1 How Dart runs and the toolchain

- Dart runs in a **VM with a JIT compiler** during development. This gives hot reload in Flutter.
- Release builds are compiled **AOT** to native machine code for Android, iOS, desktop and servers.
- For the web, `dart compile js` produces JavaScript and `dart compile wasm` produces WebAssembly.
- One SDK holds every tool: `create`, `run`, `pub`, `test`, `analyze`, `format`, `fix` and `compile`.
- `pubspec.yaml` lists dependencies. `pubspec.lock` records the exact versions installed.

| Mode | Command | Gives you | Costs you |
|---|---|---|---|
| JIT (VM) | `dart run`, `flutter run` (debug) | Hot reload, debugging | Slower start-up |
| AOT (native) | `dart compile exe`, `flutter build` | Fast start-up | No hot reload |
| JavaScript | `dart compile js` | Runs in every browser | `int` becomes a JS number |
| WebAssembly | `dart compile wasm` | Faster web code | Needs a modern browser |

> **From the past:** When Dart was announced in 2011, Google planned to put a Dart VM inside Chrome, and developers tried it in a special Chromium build called **Dartium**. In March 2015 the Dart team announced that the VM would not go into Chrome. It would compile Dart to JavaScript instead, so Dart apps run in every browser. The lesson is that a language spreads through portability, which is exactly what Flutter later needed.

> **Common mistake:** Judging speed in a debug build. Debug uses the JIT and extra checks, so profile with `flutter run --profile`.

Full detail: Chapter 18, sections 18.1 and 18.2.

## 42.2 Variables: `var`, `final`, `const` and `late`

- `var` infers the type once. After that it is fixed, so `var x = 1; x = 'a';` does not compile.
- `final` is assigned once, at run time. The object inside can still change (`final l = [1]; l.add(2);`).
- `const` is a compile-time value that is **deeply immutable** and **canonicalised**: equal `const` values are one object.
- `late` promises "set before first read" and makes an initialiser lazy. Top-level and `static` variables are always lazy.
- `dynamic` turns off type checks. `Object?` accepts anything but still makes you check before use.

```dart
void main() {
  final started = DateTime.now();      // run-time value, set once
  const maxKm = 10;                    // compile-time constant
  late final String token = 'abc';     // lazy: runs on first read
  print(identical(const [1, 2], const [1, 2]));  // true: one canonical object
  print('$started $maxKm $token');
}
```

> **Difference:** **`final` vs `const`.** Both stop reassignment. `final` gets its value at run time, and the object may be mutable. `const` must be known at compile time, the whole value is frozen, and identical `const` expressions share one instance. Flutter uses `const` widgets because a canonical instance never needs rebuilding. Use `final` by default and `const` for values fixed when you write the code.

> **Common mistake:** Using `late` to silence the compiler. Reading a `late` variable before it is set throws `LateInitializationError` at run time. Prefer a nullable type or setting the value in the constructor.

Full detail: Chapter 18, section 18.3.

## 42.3 Built-in types and numbers

- `int` is 64-bit on native platforms. On the web it is a JavaScript number, exact only up to 2^53.
- `double` is 64-bit floating point. `num` is the supertype of both. `bool` is only `true` or `false`.
- `/` always returns a `double`. Use `~/` for integer division and `%` for the remainder.
- There is no truthy or falsy: `if (list.length)` does not compile.
- `int.parse` throws on bad input. `int.tryParse` returns `null`.

```dart
void main() {
  print(7 / 2);                      // 3.5 (double)
  print(7 ~/ 2);                     // 3   (int)
  print(0.1 + 0.2);                  // 0.30000000000000004
  const pricePaisa = 125050;         // store money as whole paisa
  print((pricePaisa / 100).toStringAsFixed(2)); // 1250.50
}
```

> **Real-world example:** A payments app like JazzCash or Easypaisa could store every amount as an `int` number of paisa, never as a `double` of rupees. `0.1 + 0.2` is not exactly `0.3` in floating point, so adding thousands of `double` amounts drifts from the real total. Whole numbers add exactly. The app divides by 100 only when it formats the amount for the screen.

> **From the past:** In December 2014 YouTube said the view counter of Psy's video "Gangnam Style" had passed 2,147,483,647, the largest 32-bit signed integer, and that it had moved the counter to a 64-bit integer. Dart's native `int` is already 64-bit, but a Flutter web build turns `int` into a JavaScript number that stops being exact after 2^53. Know the real size of your number types on every platform you ship to.

> **Remember:** `/` always gives a `double`. Use `~/` when you need an `int`.

Full detail: Chapter 18, section 18.4.

## 42.4 Sound null safety

- `String` can never be null. `String?` may be null. The guarantee holds at compile time and at run time.
- `?.` calls a member only if not null. `??` gives a default. `??=` assigns only if null.
- After a null check the analyser **promotes** a local variable to the non-nullable type.
- Promotion works on locals and, since Dart 3.2, private `final` fields. For public fields, copy into a local first.
- `!` says "trust me, this is not null". It throws at run time if you are wrong.

```dart
class Donor {
  Donor(this.name, {this.phone});
  final String name;
  final String? phone;                     // may be missing
}

String contact(Donor d) {
  final phone = d.phone;                   // copy to a local so it can be promoted
  return phone == null ? '${d.name}: no phone' : '${d.name}: ${phone.length} digits';
}

void main() => print('${Donor('Ayesha').phone?.length ?? 0} ${contact(Donor('Ayesha'))}');
```

| Operator | Meaning | Example |
|---|---|---|
| `T?` | Nullable type | `String? phone` |
| `?.` | Null-aware member access | `phone?.length` |
| `??` / `??=` | Default if null / assign if null | `name ?? 'Guest'` |
| `!` | Null assertion (throws if null) | `phone!.length` |
| `?[]` / `...?` | Null-aware index / spread | `list?[0]`, `[...?extras]` |

> **Common mistake:** Fixing every null error with `!`. Each `!` is a possible "Null check operator used on a null value" crash. Handle the null case with `if`, `??` or `?.`, and use `!` only when you can explain why the value cannot be null at that line.

> **From the past:** Dart 2.12, released in March 2021, added **sound null safety** as an opt-in. Packages migrated one by one, and an app became fully sound only when all its dependencies had migrated. Dart 3, released in May 2023, dropped support for code without null safety. A big safety change needs a long, staged migration. It is also why many old tutorials no longer compile.

Full detail: Chapter 18, section 18.5.

## 42.5 Strings, operators, cascades and `switch`

- Single and double quotes are the same. Interpolate with `$name` or `${expression}`.
- `'''` makes multi-line strings, and `r'...'` makes a raw string. Strings are immutable; use `StringBuffer` in loops.
- `is` / `is!` test a type. `as` casts and throws if wrong. `identical(a, b)` checks for the same object.
- A cascade `..` calls several members on one object and returns the object. `?..` does so only if not null.
- In Dart 3 a non-empty `case` does not fall through, so you do not need `break`.
- A **`switch` expression** returns a value: `switch (v) { 1 => 'one', _ => 'many' }`.

```dart
class Request {
  final List<String> groups = [];
  String hospital = '';
}

String label(int units) => switch (units) {
      0 => 'none',
      1 || 2 => 'small',                   // logical-or pattern
      >= 3 && <= 5 => 'medium',            // relational patterns
      _ => 'large',                        // wildcard: everything else
    };

void main() {
  final r = Request()
    ..hospital = 'Mayo Hospital'
    ..groups.addAll(['O-', 'O+']);         // the cascade returns r, not addAll's result
  print('${r.hospital} needs ${r.groups.join(' or ')}');
  print([0, 2, 4, 9].map(label).toList()); // [none, small, medium, large]
}
```

> **Remember:** `'${user.name}'` needs braces because of the dot. `'$user.name'` interpolates `user` and then prints the text `.name`.

Full detail: Chapter 18, sections 18.6, 18.7 and 18.8.

## 42.6 Collections: `List`, `Set` and `Map`

- `List` is ordered with duplicates, `Set` holds unique items, `Map` holds key-value pairs.
- `{}` alone is an empty **Map**. Write `<String>{}` for an empty Set.
- Collection `if`, collection `for`, spread (`...`, `...?`) and null-aware elements (`?item`, Dart 3.8) build collections inline, as in Flutter `children`.
- `map`, `where` and `expand` are **lazy**: nothing runs until you iterate or call `toList()`.
- `map['key']` returns `V?` because the key may be missing.

```dart
void main() {
  final donors = [('Ali', 'O-', 4.0), ('Sara', 'A+', 12.5), ('Bilal', 'O-', 8.2)];
  final showAll = donors.length > 5;                    // false here
  final names = [
    for (final (name, group, km) in donors)
      if (group == 'O-' && km <= 10) name,
    if (showAll) 'Everyone',
  ];
  print(names);                                          // [Ali, Bilal]
  print(donors.map((d) => d.$2).toSet());                // {O-, A+}
  print(donors.fold<double>(0, (sum, d) => sum + d.$3)); // 24.7
}
```

| Method | What it does | Lazy? |
|---|---|---|
| `map(f)` / `where(test)` | Transform / filter | Yes |
| `fold(init, f)` | Combine into one value | No |
| `reduce(f)` | Combine; throws if empty | No |
| `firstWhere(t, orElse:)` | First match; throws without `orElse` | No |

> **Real-world example:** An online store like Daraz could build its cart screen with collection `for` over the cart lines and collection `if` for a "free delivery" banner when the total passes a limit. The total could be a `fold` over the lines in whole paisa. Because `map` is lazy, the code calls `toList()` once and passes that list to the widget.

> **Common mistake:** Reading a lazy `map(...)` result many times. Each read runs the function again, so call `toList()` once. Also, `var s = {};` is a `Map`, not a `Set`.

Full detail: Chapter 18, section 18.9.

## 42.7 Functions

- Functions are objects: store them, pass them, return them. `=>` is shorthand for one expression.
- Four parameter kinds: required positional, optional positional `[ ]`, named `{ }` (optional by default), and `required` named.
- Default values must be compile-time constants.
- A **closure** captures variables from where it was created. `typedef` names a function type.

```dart
typedef Rule = bool Function(int age);

int units(int requested, [int extra = 0]) => requested + extra;
void notify({required String to, String channel = 'push'}) => print('$to by $channel');
Rule minAge(int limit) => (age) => age >= limit;        // returns a closure

void main() {
  print(units(2, 1));              // 3
  notify(to: 'donor_42');          // donor_42 by push
  print(minAge(18)(17));           // false
}
```

> **Remember:** A named parameter with a non-nullable type needs `required` or a default value.

Full detail: Chapter 18, section 18.10.

## 42.8 Classes and constructors

- A **generative** constructor makes a new object. `this.name` in the parameters sets the field directly.
- The **initialiser list** after `:` runs before the body: use it for `final` fields, `assert` and `super(...)`.
- **Named** constructors give extra ways to create an object. **Redirecting** ones call `this(...)`.
- A **`const`** constructor needs all fields `final`. A **factory** may return a cached object, a subtype or parsed JSON.
- **Super parameters** (`super.id`) pass a value straight to the parent constructor.
- Override `==` and `hashCode` together, or equal objects act as different keys in a `Set` or `Map`.

```dart
class Medicine {
  const Medicine(this.name, {this.mg = 0});
  const Medicine.generic(String name) : this(name);        // named + redirecting
  factory Medicine.fromJson(Map<String, dynamic> j) =>
      Medicine(j['name'] as String, mg: j['mg'] as int? ?? 0);
  final String name;
  final int mg;
  Medicine copyWith({String? name, int? mg}) => Medicine(name ?? this.name, mg: mg ?? this.mg);

  @override
  bool operator ==(Object other) => other is Medicine && other.name == name && other.mg == mg;
  @override
  int get hashCode => Object.hash(name, mg);
}

void main() {
  final a = Medicine.fromJson({'name': 'Panadol', 'mg': 500});
  const b = Medicine('Panadol', mg: 500);
  print('${a == b} ${{a, b}.length} ${a.copyWith(mg: 250).mg}');   // true 1 250
}
```

> **Common mistake:** Overriding `==` without `hashCode`. A `Set` then stores two equal objects and a `Map` lookup misses the key.

Full detail: Chapter 18, section 18.11.

## 42.9 Inheritance, interfaces and mixins

- `extends` inherits code from one parent. Mark overrides with `@override` and call `super.method()` when needed.
- An **abstract** class cannot be created and may have unimplemented methods.
- Every class is also an **implicit interface**. `implements` promises every member but inherits no code.
- A **mixin** is reusable code added with `with`. `mixin M on Base` limits who may use it.
- Order: `class A extends B with M1, M2 implements I`. The last mixin wins on a name clash.

```dart
abstract class Device { Device(this.id); final String id; String describe(); }

mixin Lockable {
  bool isLocked = false;
  void lock() => isLocked = true;
}

abstract interface class Trackable { (double, double) get position; }

class Phone extends Device with Lockable implements Trackable {
  Phone(super.id);                         // super parameter
  @override
  (double, double) get position => (31.52, 74.35);
  @override
  String describe() => 'Phone $id locked=$isLocked at $position';
}

void main() => print((Phone('nox_7')..lock()).describe());
```

> **Difference:** **`extends` vs `implements` vs `with`.** `extends` is "is a" and inherits code from one parent. `implements` is "can do" and inherits no code, so you write every member. `with` copies in the code of one or more mixins. A NOX `Phone` extends `Device`, mixes in `Lockable` for remote lock, and implements `Trackable` so the map can show any trackable thing.

> **In one line:** Inherit from one class with `extends`, promise a contract with `implements`, and share behaviour across unrelated classes with `with`.

> **Remember:** `implements` inherits no code. Even a field like `id` must be redeclared in the implementing class.

Full detail: Chapter 18, section 18.12.

## 42.10 Extension methods and extension types

- An **extension** adds methods, getters or operators to an existing type, even `String` or `DateTime`.
- Extensions are chosen by the **static** type, so they do not work on a `dynamic` value.
- An **extension type** (Dart 3.3) wraps a value in a new compile-time type with no run-time cost.
- At run time an extension type is just the wrapped value. It prevents mistakes but is not a security check.

```dart
extension DateChecks on DateTime {
  bool isWithinDays(DateTime other, int days) => difference(other).inDays.abs() < days;
}

extension type DonorId(int value) {}
extension type RequestId(int value) {}

void assign(DonorId donor, RequestId request) => print('${donor.value} -> ${request.value}');

void main() {
  print(DateTime(2026, 12, 1).isWithinDays(DateTime(2026, 10, 1), 90)); // true: cooldown
  assign(DonorId(42), RequestId(9));
  // assign(RequestId(9), DonorId(42));   // compile error: wrong order
}
```

> **Common mistake:** Expecting an extension method to work on a `dynamic` value. Extensions are chosen from the static type, so cast first.

Full detail: Chapter 18, section 18.13.

## 42.11 Enums

- `values`, `name` and `index` come free. `Status.values.byName('active')` parses a string.
- An **enhanced enum** has `final` fields, a `const` constructor and methods, and can implement interfaces.
- A `switch` over an enum must cover every value, so a new value shows every place to update.
- Dot shorthands (Dart 3.10) let you write `.active` when the type is clear from context.

```dart
enum OrderStatus {
  placed('Order placed', canCancel: true),
  cooking('Restaurant is cooking', canCancel: false),
  delivered('Delivered', canCancel: false);

  const OrderStatus(this.label, {required this.canCancel});
  final String label;
  final bool canCancel;
}

void main() {
  final s = OrderStatus.values.byName('cooking');
  final icon = switch (s) {
    OrderStatus.placed => 'receipt',
    OrderStatus.cooking => 'restaurant',
    OrderStatus.delivered => 'check',
  };
  print('${s.label}, cancel? ${s.canCancel}, icon $icon');
}
```

> **Real-world example:** A food delivery app like foodpanda could keep order states as an enhanced enum with a customer label and a `canCancel` flag. The rider app, customer app and support tools share it. When the team adds `pickedUp`, every exhaustive `switch` stops compiling until it handles the new state, so no screen shows a blank status.

> **Remember:** `byName` throws if the string is not a value name. Wrap API input in a `try` or check `values` first.

Full detail: Chapter 18, section 18.14.

## 42.12 Generics

- Generics let one class or function work safely with many types: `List<Donor>`, `Future<int>`.
- Bound a type parameter with `extends`: `T extends num`. Generic methods look like `T first<T>(List<T> xs)`.
- Dart generics are **reified**: type arguments exist at run time, so `x is List<int>` really checks.
- A missing type argument may become `dynamic`. Turn on `strict-raw-types` and `strict-inference` to catch it.

```dart
T maxOf<T extends num>(List<T> items) => items.reduce((a, b) => a > b ? a : b);

void main() {
  print(maxOf([3, 9, 4]));                  // 9
  final List<Object> items = <int>[1, 2];
  print(items is List<int>);                // true: reified at run time
}
```

> **From the past:** Dart 1 had **optional types**. Annotations were checked in a "checked mode" during development but ignored in production, and generic lists let wrong values slip in. Dart 2, released in 2018, made the stricter "strong mode" the only mode, so static types became mandatory and checked. That change made sound null safety possible later. Types are only trustworthy when the language enforces them everywhere.

> **Remember:** Write `<String>[]`, not `[]`, for empty collections, or the element type may become `dynamic`.

Full detail: Chapter 18, section 18.15.

## 42.13 Records and patterns

- A **record** is a fixed, anonymous, immutable group of values: `(int, String)` or `({int total, int ok})`.
- Records have value equality. Read positional fields with `$1`, `$2` and named fields by name.
- **Patterns** destructure values: `final (lat, lng) = point;`.
- `if (json case {'id': int id})` checks a shape and binds variables in one step.
- Use a record for two or three return values. Use a class when the data needs a name or methods.

```dart
({int total, int eligible}) summary(List<int> ages) =>
    (total: ages.length, eligible: ages.where((a) => a >= 18 && a <= 60).length);

void main() {
  final (:total, :eligible) = summary([17, 25, 40, 65]);   // destructure named fields
  print('$eligible of $total eligible');                    // 2 of 4 eligible
  final Object json = {'id': 7, 'name': 'Ali'};
  if (json case {'id': int id, 'name': String name}) print('donor $id is $name');
}
```

| Pattern | Example | Matches |
|---|---|---|
| Constant / wildcard | `'O-'` / `_` | Equal value / anything |
| Variable | `final x` | Anything; binds `x` |
| Relational / logical | `>= 18`, `1 \|\| 2`, `> 0 && < 9` | Comparison / either / both |
| Record / list | `(final a, final b)`, `[first, ...rest]` | That shape |
| Map | `{'id': int id}` | Map with that key and type |
| Object | `Circle(:final r)` | Type, then fields |
| Null-check | `final x?` | Not null; binds non-null |

> **Common mistake:** Using records for domain data that grows. A record has no name, methods or validation, so move it into a class once it needs them.

Full detail: Chapter 18, section 18.16.

## 42.14 Sealed classes and class modifiers

- A `sealed` class is abstract and can be subtyped only inside its own library.
- The compiler knows every subtype, so a `switch` over it must handle all of them.
- This models "one of these cases": loading, success or error; safe, suspicious or scam.
- Other modifiers: `abstract` (cannot create), `interface` (only implement outside), `base` (only extend outside), `final` (neither), `mixin class` (class and mixin).
- Modifiers apply only **outside** the library. Inside the same file anything is allowed.

```dart
sealed class Verdict {}

final class Safe extends Verdict {}
final class Suspicious extends Verdict { Suspicious(this.score); final double score; }
final class Scam extends Verdict { Scam(this.reason); final String reason; }

String message(Verdict v) => switch (v) {
      Safe() => 'Looks safe',
      Suspicious(:final score) when score > 0.7 => 'Very suspicious',
      Suspicious() => 'Be careful',
      Scam(:final reason) => 'Scam: $reason',
    };

void main() => [Safe(), Suspicious(0.8), Scam('fake prize')].map(message).forEach(print);
```

> **Real-world example:** A hospital lab system could model a result as `sealed class LabResult` with `Pending`, `Normal`, `Abnormal` and `Cancelled(reason)`. The doctor's screen uses an exhaustive `switch`, so it cannot forget cancelled tests. When the lab adds `Critical`, the compiler lists every screen that must change before the release builds.

> **In one line:** A `sealed` class is a closed family of types, so the compiler can prove that a `switch` handles every case.

> **Common mistake:** Adding a `default` or `_` arm to a `switch` over a sealed type. It hides new subtypes from the compiler, so list each case instead.

Full detail: Chapter 18, section 18.17.

## 42.15 Exceptions and error handling

- Throw `Exception` subclasses for expected problems such as bad input or network failure.
- An `Error` (`StateError`, `RangeError`, `TypeError`) means a bug. Do not catch it to hide it.
- `try` / `on Type catch (e, stack)` / `finally`. `on` picks by type; `catch` gets the object and stack trace.
- `rethrow` passes the same exception on and keeps the original stack trace.
- When callers must always handle failure, return a sealed `Result` type instead of throwing.

```dart
class ApiException implements Exception {
  ApiException(this.message);
  final String message;
  @override String toString() => 'ApiException: $message';
}

int parseUnits(String raw) {
  try {
    final n = int.parse(raw);
    if (n <= 0) throw ApiException('units must be positive');
    return n;
  } on FormatException {
    throw ApiException('not a number: $raw');
  } finally {
    print('checked "$raw"');                // always runs
  }
}

void main() {
  try {
    parseUnits('x');
  } on ApiException catch (e) {
    print(e);                               // ApiException: not a number: x
  }
}
```

> **Difference:** **`Exception` vs `Error`.** An `Exception` is a problem the program should expect and handle, such as a failed request. An `Error` is a programming mistake, such as an index out of range or a failed `!`. Catch exceptions and show the user a message. Report errors to a crash tool and fix the code.

> **Common mistake:** Writing `catch (e) {}` with an empty body. The failure disappears and the app continues in a broken state nobody can debug. Log the error and stack trace, and catch the narrowest type you can with `on`.

Full detail: Chapter 18, section 18.18.

## 42.16 Futures, `async`/`await` and the event loop

- A `Future<T>` is a value or an error that arrives later. `async` makes a function return a `Future`.
- `await` pauses only that function, not the app. Catch errors of awaited futures with normal `try`/`catch`.
- Run independent futures together with `Future.wait([...])` or, in Dart 3, `(f1, f2).wait` on a record.
- An isolate runs one thing at a time. The **microtask queue** is emptied before the next **event** (timer, I/O, tap).
- Turn on the `unawaited_futures` lint, and mark deliberate fire-and-forget calls with `unawaited(...)`.

```dart
import 'dart:async';

Future<int> donorsNear(String group) async {
  await Future<void>.delayed(const Duration(milliseconds: 100));   // fake network call
  return 12;
}

Future<String> hospitalName() async => 'Services Hospital';

Future<void> main() async {
  final (count, hospital) = await (donorsNear('O-'), hospitalName()).wait; // in parallel
  print('$count donors near $hospital');
  Timer.run(() => print('timer'));          // event queue: runs last
  scheduleMicrotask(() => print('micro'));  // microtask queue: runs first
}
```

> **Common mistake:** Calling `saveDonor(d)` without `await` and then closing the screen. The screen closes before the save finishes, and if the save fails, the error is lost. The `unawaited_futures` lint catches this.

Full detail: Chapter 18, section 18.19.

## 42.17 Streams

- A `Stream<T>` delivers many values over time, then maybe an error and a "done" signal.
- Read it with `listen(...)` or, inside an `async` function, with `await for`.
- **Single-subscription** streams (file reads, HTTP bodies) allow one listener. **Broadcast** streams allow many.
- `StreamController` lets you `add` values. `async*` with `yield` writes a stream as a function.
- Transform with `map`, `where`, `distinct` and `asyncMap`. Cancel subscriptions and close controllers.

```dart
Stream<double> speeds() async* {                 // a generator stream
  for (final s in [40.0, 85.0, 60.0, 95.0]) {
    await Future<void>.delayed(const Duration(milliseconds: 50));
    yield s;
  }
}

Future<void> main() async {
  await for (final a in speeds().where((s) => s > 80).map((s) => 'Over speed: $s')) {
    print(a);                                    // Over speed: 85.0, then 95.0
  }
}
```

> **Difference:** **`Future` vs `Stream`.** A `Future` gives one result once, like a single lab report. A `Stream` keeps giving results, like a heart monitor. Use a `Future` for a request and response, and a `Stream` for GPS points, chat messages, socket events and Firestore snapshots.

> **Real-world example:** A ride-hailing app like Careem or Uber could expose the driver's location as a `Stream` of points from the socket connection. The map listens and moves the car marker, and `distinct` drops repeated points. When the passenger leaves the trip screen, the app cancels the subscription so it stops using data and battery.

> **Common mistake:** Listening to a stream and never cancelling. Keep the `StreamSubscription` and call `cancel()` in `dispose`, or the listener leaks.

Full detail: Chapter 18, section 18.20.

## 42.18 Isolates

- An **isolate** is a Dart worker with its **own memory** and event loop. Isolates share no objects.
- They talk by sending messages through ports, and messages are usually copied.
- `Isolate.run(() => work())` runs one function on a new isolate and returns a `Future` of its result. Flutter's `compute` does the same.
- Use isolates for CPU-heavy work: large JSON, images, encryption, big sorts.

```dart
import 'dart:convert';
import 'dart:isolate';

int countPrize(String json) =>
    (jsonDecode(json) as List).where((m) => (m as String).contains('prize')).length;

Future<void> main() async {
  final big = jsonEncode(List.generate(200000, (i) => i.isEven ? 'You won a prize' : 'hi'));
  print(await Isolate.run(() => countPrize(big)));   // 100000; main isolate stays free
}
```

> **Looking ahead:** The Dart team has published a proposal for shared-memory multithreading, aimed mainly at calling native code from any thread. Expect parallel Dart to become cheaper over the next few years, while "no shared mutable state by default" likely stays the rule for app code. What to learn now: keep heavy work in pure functions that take and return plain data, so they move to any isolate model.

> **Remember:** Isolates share no memory, so send plain data in and plain data out.

Full detail: Chapter 18, section 18.21.

## 42.19 Libraries, imports and packages

- Every Dart file is a **library**. A name starting with `_` is private to its library, not to its class.
- Use `package:` imports inside `lib/`. `show`, `hide` and `as` control what an import brings in.
- Public files go in `lib/`, private code in `lib/src/`. One main file re-exports the API with `export`.
- `part` and `part of` split one library over files, mostly for generated code.
- Add packages with `dart pub add` (or `flutter pub add`). Caret versions like `^2.1.0` allow compatible updates.

```dart
// lib/bloodbridge_rules.dart: the only file users import
export 'src/blood_group.dart';
export 'src/eligibility.dart' show isEligible;   // hide helpers
```

> **Remember:** Privacy is per library (per file), not per class. Two classes in one file can read each other's `_private` fields, and a `part` file shares its main file's privacy.

> **From the past:** In February 2021 the security researcher **Alex Birsan** published an attack he called **dependency confusion**. Many companies used private packages with names that did not exist on the public npm and PyPI registries. He published public packages with those same names and higher version numbers, and the build tools at companies such as Apple, Microsoft and PayPal installed his public copies instead of the private ones. He was paid more than $130,000 in bug bounties. The lesson for pub.dev too: know where each dependency comes from, and point private packages at their own hosted source.

> **Looking ahead:** Dart's native interop keeps growing: `dart:ffi` for C, generators for Java, Kotlin, Objective-C and Swift APIs, and build hooks that let packages compile and bundle native code. Expect more Flutter plugins to call platform APIs directly instead of through platform channels. What to learn now: how `dart:ffi` loads a library, and how a plugin's Dart API is separated from its platform code.

Full detail: Chapter 18, section 18.22.

## 42.20 JSON and code generation

- `jsonDecode` returns `dynamic`. Cast and validate each field before you trust it.
- Flutter has no run-time reflection, so Dart **generates** code before compiling.
- `dart run build_runner build` runs generators once; `watch` regenerates on save.
- `json_serializable` writes `fromJson`/`toJson`. `freezed` writes immutable classes, `copyWith`, `==` and unions.
- Install with `dart pub add json_annotation` and `dart pub add --dev build_runner json_serializable`.

```dart
import 'package:json_annotation/json_annotation.dart';

part 'donor.g.dart';                          // written by build_runner

@JsonSerializable()
class Donor {
  Donor({required this.id, required this.bloodGroup});
  final String id;
  @JsonKey(name: 'blood_group')               // API uses snake_case
  final String bloodGroup;
  factory Donor.fromJson(Map<String, dynamic> json) => _$DonorFromJson(json);
  Map<String, dynamic> toJson() => _$DonorToJson(this);
}
```

> **Looking ahead:** In January 2025 the Dart team stopped its work on **macros**, which would have run code generation inside the compiler, because it could not reach the speed it wanted. It said it would make `build_runner` faster and look for smaller features for data classes instead. Expect `build_runner`, `json_serializable` and `freezed` to stay standard for some years, with faster builds. What to learn now: write one `fromJson` by hand, so you can tell when the generator is not the problem.

> **Common mistake:** Editing a `.g.dart` file by hand. The next `build_runner` run overwrites it, so change the source class instead.

Full detail: Chapter 18, section 18.23.

## 42.21 Testing, analysing and formatting

- Tests live in `test/`, end in `_test.dart` and run with `dart test` or `flutter test`.
- `test`, `group`, `setUp`, `tearDown` and `expect(actual, matcher)` with `equals`, `isA<T>()`, `throwsA(...)`.
- Async tests mark the body `async` and `await` inside it. Pass "now" and other dependencies in as parameters.
- `dart format .`, `dart analyze --fatal-infos` and `dart fix --apply` form the quality gate with `dart test`.
- In `analysis_options.yaml`, turn on `strict-casts`, `strict-inference` and `strict-raw-types`.

```dart
import 'package:test/test.dart';

bool canDonate(DateTime last, DateTime now) => now.difference(last).inDays >= 90;

void main() {
  final now = DateTime(2026, 12, 1);
  test('false inside the 90-day cooldown', () {
    expect(canDonate(DateTime(2026, 10, 1), now), isFalse);
  });
  test('throws on bad input', () {
    expect(() => int.parse('x'), throwsA(isA<FormatException>()));
  });
}
```

> **Remember:** Never call `DateTime.now()` inside a rule you test. Take `now` as a parameter.

Full detail: Chapter 18, sections 18.24 and 18.25 (and 18.26 for a full worked package).

## 42.22 Dart vs TypeScript

| Topic | Dart | TypeScript |
|---|---|---|
| Type safety | Sound: checked at run time too | Unsound: types vanish at run time |
| Typing style | Nominal: the class name matters | Structural: the shape matters |
| Null | One `null`; sound null safety | `null` and `undefined` |
| Conditions | Must be `bool` | Any value is truthy or falsy |
| Generics | Reified | Erased |
| Constants | `final` (once), `const` (deep) | `const` only stops reassignment |
| Privacy | `_name`, per library | `private` / `#name`, per class |
| Equality | `==` calls `operator ==` | `===` compares object references |
| Parallelism | Isolates with separate memory | Workers |
| Unions | Sealed classes and patterns | Union types and narrowing |

> **Difference:** **Nominal vs structural typing.** In TypeScript, any object with an `id: string` fits an interface that needs `id`. In Dart, a class fits a type only if it `extends`, `implements` or mixes it in. Dart needs more explicit declarations, and in return misused classes are caught at compile time.

> **Looking ahead:** Dart adds a few language features each year, such as dot shorthands in Dart 3.10, and proposals such as primary constructors (fields declared in the class header) are discussed in the public language repository. Expect data classes to get shorter. What to learn now: read each stable release's notes and run `dart fix --apply` to move code to the new style.

> **Looking ahead:** The Dart and Flutter team ships an MCP server that lets AI coding assistants run the analyser, apply fixes and search pub.dev (Volume 2, Chapter 8, AI Agents). Expect assistants to check their Dart code with the analyser before showing it to you. What to learn now: keep a strict `analysis_options.yaml` and good tests, because they make AI-written code safe to accept.

> **In one line:** Dart looks like TypeScript, but it is sound, nominal and reified, so its types are real at run time.

> **Remember:** Dart `==` calls `operator ==`, but TypeScript `===` on objects compares references.

Full detail: Chapter 18, section 18.27.

## Dart revision cheat sheet

```dart
var a = 1;  final b = DateTime.now();  const c = 3.14;  late final String d;
String? e;  e?.length;  e ?? 'x';  e ??= 'x';  e!.length;        // ! throws if null
7 / 2;  7 ~/ 2;  7 % 2;  int.tryParse('x');  '${user.name} has $count';
final xs = [1, if (ok) 2, for (final i in ys) i * 2, ...more, ...?maybeMore, ?maybeOne];
final s = <String>{};  final m = <String, int>{};  m['k'];       // V? (key may be missing)
xs.where((x) => x > 1).map((x) => x * 2).toList();               // lazy until toList
int f(int a, [int b = 0]) => a + b;    void g({required String to, int n = 1}) {}
class P { const P(this.x); P.zero() : this(0); final int x; }  // + factory P.fromJson(...)
class A extends B with M implements I {}      class C extends B { C(super.id); }
extension on String { String get shout => toUpperCase(); }    extension type Id(int v) {}
enum Status { active, paused }   final (lat, lng) = (31.5, 74.3);   if (j case {'id': int id}) {}
sealed class R {}  final class Ok extends R {}  final class Err extends R { Err(this.m); final String m; }
final text = switch (r) { Ok() => 'ok', Err(:final m) => m };   try { risky(); } on FormatException catch (e, st) { log(e, st); rethrow; } finally { close(); }
final (x, y) = await (load(), load()).wait;    Stream<int> t() async* { yield 1; }
await for (final v in t()) print(v);           final r2 = await Isolate.run(() => parse(big));
```

| If you need | Use |
|---|---|
| A value set once at run time / fixed at compile time | `final` / `const` |
| A value that may be missing | `T?` with `??`, `?.` or a null check |
| One / many async results | `Future<T>` / `Stream<T>` |
| Heavy CPU work | `Isolate.run` (or `compute` in Flutter) |
| "One of these cases" | `sealed class` and a `switch` expression |
| JSON models | `json_serializable` or `freezed` with `build_runner` |

## Chapter summary

- Dart runs on a JIT VM in development (hot reload) and compiles AOT to native code, and to JavaScript or WebAssembly for the web.
- `var` infers, `final` assigns once, `const` freezes at compile time, and `late` promises a later value.
- `int` is 64-bit on native but a JavaScript number on the web. `/` returns a `double`, `~/` an `int`. Conditions must be `bool`.
- Sound null safety separates `T` from `T?`. Use promotion, `?.`, `??` and `??=`, and treat `!` as a possible crash.
- Collection `if`, `for`, spread and null-aware elements build lists inline. `map` and `where` are lazy.
- Functions take positional, optional positional, named and `required` named parameters, and closures capture scope.
- Classes have generative, named, redirecting, `const` and factory constructors. `extends` inherits, `implements` promises a contract, `with` mixes in code.
- Enhanced enums carry data, generics are reified, records and patterns destructure values, and sealed classes give compiler-checked cases.
- Throw `Exception`s for expected failures; `Error`s mean bugs. `Future` is one async value, `Stream` is many, isolates give parallelism.
- Privacy is per library. `build_runner` replaces reflection. Format, analyse, fix and test on every push.

## Key terms

| Term | Simple meaning |
|---|---|
| JIT / AOT | Compiling while running (hot reload) / before shipping (fast start) |
| `final` / `const` | Assigned once at run time / frozen at compile time and shared |
| `late` | A promise to set a non-nullable value before it is read |
| Sound null safety | A guarantee that non-nullable types never hold null |
| Type promotion | The analyser treating a value as a narrower type after a check |
| Factory constructor | A constructor that may return an existing object or a subtype |
| Mixin | Reusable members added to a class with `with` |
| Extension type | A zero-cost compile-time wrapper around an existing type |
| Reified generics | Type arguments that still exist at run time |
| Record | A fixed, anonymous, immutable group of values |
| Pattern | A shape a value is matched against and destructured with |
| Sealed class | A class whose subtypes are all known, so `switch` can be exhaustive |
| Isolate | A Dart worker with its own memory, talking by messages |
| `build_runner` | The tool that runs Dart code generators |

## Exercises

1. Predict the output of `identical(const [1], const [1])` and `identical([1], [1])`, then run both and explain the difference.
2. Write `String greet(String? name)` that returns `'Hello, guest'` for null or empty names, once with `??` and `?.` only and once with an `if` and promotion.
3. Write a function that turns a rupee string such as `'1,250.50'` into whole paisa as an `int`, or `null` if invalid. Test it with five inputs.
4. Build cart line labels with collection `for` and collection `if`, and compute the total in paisa with `fold`.
5. Write a `Patient` class with a `const` constructor, a factory `fromJson`, `copyWith`, `==` and `hashCode`. Prove with a `Set` that equal patients are stored once.
6. Create a `Trackable` interface and a `Lockable` mixin, and use them in NOX classes `Phone` and `Tablet` that extend `Device`.
7. Model a food delivery order status as an enhanced enum with a label and icon, add a value, and fix every error the exhaustive `switch` shows.
8. Model a payment result as a sealed class with `Paid(txnId)`, `Declined(reason)` and `Pending()`, and write a `switch` expression with a `when` guard for "insufficient funds".
9. Write an `async*` generator of fake GPS points every 200 ms, make it a broadcast stream, attach two listeners and cancel one after three points.
10. Parse a JSON list of 200,000 messages on the main isolate and with `Isolate.run`, and use `Timer.periodic` printing every 16 ms to show which version blocks the event loop.

## Interview questions

> **Interview:** What is sound null safety, and how does it differ from TypeScript's `strictNullChecks`?

Sound null safety means a value of a non-nullable type such as `String` can never be null, at compile time and at run time. You write `String?` to allow null, and the compiler makes you handle that case with a check, `?.`, `??` or `!` before use. Because it is sound, the compiler can also remove null checks from the generated code. TypeScript's `strictNullChecks` gives similar compile-time checks, but TypeScript is unsound by design: an `as` cast, `any` or unchecked JSON can put `null` into a `string` variable with no run-time check. In Dart the only escape hatches are `!` and `late`, and both throw at once when the promise is broken.

> **Interview:** Explain `final`, `const` and `late`.

`final` means a variable is assigned exactly once, at run time, though the object it refers to may still be mutable. `const` means the value is known at compile time, deeply immutable and canonicalised, so equal `const` expressions are one object, which is why `const` widgets let Flutter skip rebuilds. `late` tells the compiler a non-nullable variable will be set before it is read, which suits values set in `initState`. It also makes an initialiser lazy. Reading a `late` variable too early throws `LateInitializationError`.

> **Interview:** Why does type promotion not work on a public field, and how do you fix it?

Promotion needs proof that the value cannot change between the check and the use. A public field can be overridden by a getter in a subclass that returns a different value each time, so `if (d.phone != null) d.phone.length` is rejected. The fix is to copy the field into a local variable and check the local, or to use a pattern such as `if (d.phone case final phone?)`. Since Dart 3.2, private `final` fields can be promoted too, because no other library can override them.

> **Interview:** What kinds of constructors does Dart have, and when do you use a factory?

Generative constructors create a new instance and can use `this.field` parameters, an initialiser list and super parameters. Named constructors add other ways to create an object, and redirecting constructors call `this(...)`. A `const` constructor allows compile-time instances when all fields are `final`. A factory constructor is a function body that must return an instance, so it can return a cached object, choose a subtype or parse input. It is the standard choice for `fromJson`, caches and singletons.

> **Interview:** What is the difference between `extends`, `implements` and `with`?

`extends` makes a subclass that inherits the code of one parent and can override it. `implements` treats another class as an interface, since every Dart class defines one, and the class must write every member itself. `with` applies mixins, which copy reusable members into the class, and the last mixin wins on a name clash. I use `extends` for a true "is a" relationship, `implements` for contracts that tests can fake, and mixins for shared behaviour such as locking or logging.

> **Interview:** How do sealed classes and `switch` expressions work together?

A `sealed` class is abstract and can only be subtyped in its own library, so the compiler knows the full list of subtypes. A `switch` expression over it must cover every subtype or the code does not compile. Object patterns such as `Scam(:final reason)` destructure fields in the same arm, and `when` guards add conditions. This gives a type-checked model for states such as loading, success and error. When someone adds a subtype, the compiler points to every `switch` that needs updating.

> **Interview:** Explain the Dart event loop, microtasks and events.

Each isolate runs one piece of code at a time on one thread. When synchronous code finishes, the loop empties the microtask queue, which holds future callbacks and `scheduleMicrotask` jobs. Then it takes one item from the event queue, such as a timer, an I/O result, a tap or a Flutter frame, and repeats. So `async` code takes turns rather than running in parallel. A long synchronous loop or a flood of microtasks blocks events, and a Flutter app stops drawing frames.

> **Interview:** When would you use an isolate instead of `async`?

`async` and `await` let one isolate wait for slow I/O, such as an HTTP call, without blocking, because the waiting happens outside Dart. They do not make CPU work faster. An isolate is a separate worker with its own memory and event loop, so it can run CPU-heavy work on another core while the main isolate keeps drawing the UI. I use `Isolate.run` or Flutter's `compute` for parsing large JSON, images or encryption. Because isolates share no memory, I keep the function pure and pass plain data.

> **Interview:** What is the difference between a single-subscription stream and a broadcast stream?

A single-subscription stream allows one listener and buffers events until it subscribes, which suits data that must not be lost, such as a file read or an HTTP body. Listening twice throws a `StateError`. A broadcast stream allows many listeners, but each receives only events sent after it subscribed, which suits live updates such as locations or socket messages. Create one with `StreamController.broadcast()` or `asBroadcastStream()`. In both cases, cancel subscriptions and close controllers to avoid leaks.

> **Interview:** Why does Flutter use code generation for JSON instead of reflection?

Flutter release builds are compiled ahead of time, and the compiler removes unused code through tree shaking. Run-time reflection with `dart:mirrors` would force the app to keep information about every class, so Flutter does not support it. Instead `build_runner` runs generators such as `json_serializable` and `freezed` before compilation, and they write normal Dart code for `fromJson`, `toJson`, `copyWith` and equality. The result is fast, type-checked and readable when you debug it. The cost is a build step.
