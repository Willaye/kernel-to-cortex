# Chapter 18: Dart

Every Flutter app you build, including NOX, BloodBridge and ScamShield AI, is written in Dart. Flutter widgets are Dart classes. Your state, your API calls, your JSON models, your tests and your build scripts are all Dart. When a Flutter screen crashes with "Null check operator used on a null value", the problem is a Dart problem, not a Flutter problem. Developers who learn Flutter without learning Dart properly spend their days copying widget code they do not fully understand.

Dart is also a pleasant language in its own right. It has sound null safety, so a whole class of crashes cannot happen if the code compiles. It has records, patterns and sealed classes, so you can model "loading, success or error" in a way the compiler checks for you. It compiles to fast native machine code for phones and desktops, to JavaScript and WebAssembly for the web, and it runs in a virtual machine with hot reload while you develop. You already know TypeScript from Part II, and you will find that most Dart ideas have a TypeScript cousin. The differences are where the bugs hide, so this chapter points them out one by one.

We start with installing the SDK and printing one line, then cover every part of the language you need for professional Flutter work: variables, null safety, collections, functions, classes and every kind of constructor, mixins, extensions, enums, generics, records and patterns, sealed classes, exceptions, Futures, Streams and isolates, packages, code generation and testing. We finish by building a small but complete BloodBridge eligibility package with tests.

**What you will learn in this chapter**

- Where Dart came from, what problems it was designed to solve, and how it runs (JIT and AOT)
- Installing the SDK, `dart create`, `dart run`, `dart compile` and the project structure
- Variables: `var`, `final`, `const` and `late`, and the built-in types
- Sound null safety in depth: `?`, `!`, `??`, `??=`, `?.`, `late` and type promotion
- Strings, operators and cascades
- Collections: `List`, `Set`, `Map`, collection `if` and `for`, spread and null-aware elements
- Functions: positional, optional, named and `required` parameters, closures and typedefs
- Classes and every kind of constructor: generative, named, factory, `const`, redirecting, initialiser lists
- `extends`, `implements` and `with`; abstract classes, interfaces and mixins
- Extension methods, extension types and enhanced enums
- Generics, records and patterns (Dart 3)
- Sealed classes, exhaustive `switch` and class modifiers (`base`, `interface`, `final`, `sealed`)
- Exceptions and error handling
- Asynchronous Dart: `Future`, `async`/`await`, the event loop, `Stream`, `StreamController`, `async*` and `yield`
- Isolates and `Isolate.run` for heavy work
- Libraries, packages, `part`/`part of`, and pub
- Code generation with `build_runner`, `json_serializable` and `freezed`
- Testing with `package:test`, `dart analyze`, `dart format` and `dart fix`
- A full Dart vs TypeScript comparison

> **Analogy:** Throughout this chapter, think of Dart code as **a hospital's blood bank paperwork**. Every form (class) has fields, and each field is marked "required" or "may be left blank" (null safety). Some forms are printed once and never changed (`const`), some are filled in once and then sealed (`final`). A form can be stamped with a list of approved categories (enums), and the clerk must handle every category before the form is accepted (exhaustive `switch`). Slow work, such as waiting for a lab result, gets a receipt you collect later (a `Future`), and a monitor that keeps printing new readings is a stream of results (a `Stream`).

## 18.1 The problem Dart solved

> **The problem it solved:** In 2011, web applications were growing into large programs, but JavaScript at that time had no classes, no modules, no static types and many surprising behaviours. Google engineers Lars Bak and Kasper Lund, who had worked on the V8 JavaScript engine, announced Dart at the GOTO conference in Aarhus in 2011 as a structured, class-based language for building large apps, with a fast virtual machine and good tooling. Dart 1.0 was released in 2013. The plan of putting a Dart VM inside Chrome was dropped, and for some years Dart was used mainly inside Google. Flutter changed that. Flutter chose Dart because Dart could do two things at once: run in a VM with very fast **hot reload** during development, and compile **ahead of time** to native ARM code for fast app start-up in production. Dart 2 (2018) made the type system strong and mandatory. Sound null safety arrived in Dart 2.12 (2021), and Dart 3 (2023) made null safety compulsory and added records, patterns and class modifiers.

Dart's design goals, in the words its team uses, are to be **approachable**, **productive** and **portable**:

- **Approachable.** The syntax looks like Java, C#, JavaScript and TypeScript. If you know TypeScript, you can read Dart on the first day.
- **Productive.** Hot reload, a strong analyser, a built-in formatter, a package manager (pub) and a test framework all come with the SDK.
- **Portable.** The same Dart code compiles to native code for Android, iOS, Windows, macOS and Linux, and to JavaScript or WebAssembly for browsers.

### How Dart runs: JIT and AOT

Dart has two ways of turning your code into something the CPU can run. Recall from Chapter 1 (How a Computer Works) that a CPU only understands machine code.

```text
                     your .dart files
                            │
          ┌─────────────────┴──────────────────┐
          │                                    │
   Development (JIT)                    Production (AOT)
   dart run / flutter run               dart compile exe / flutter build
          │                                    │
   Dart VM compiles code             compiler turns the whole program
   while it runs ("just in time")    into machine code before it ships
          │                                    │
   + hot reload in under a second    + fast start-up, small and predictable
   + rich debugging                  + no compiler shipped inside the app
   - slower start-up                 - no hot reload
```

For the web there is a third path: `dart compile js` produces JavaScript, and `dart compile wasm` produces WebAssembly. Flutter web uses these.

> **Difference:** **JIT vs AOT compilation.** **JIT** (just-in-time) compiles code while the program is running. It allows hot reload and fast edit-run cycles, so it is used in development. **AOT** (ahead-of-time) compiles the whole program to machine code before it is shipped. It gives fast, predictable start-up and is used for release builds. A Flutter debug build is JIT; a Flutter release APK or IPA is AOT. This is why a debug build feels slower than the release build: never judge your app's performance in debug mode.

> **In one line:** Dart is a typed, class-based language that runs in a VM with hot reload while you develop and compiles to native or web code when you ship.

> **Looking ahead:** Dart already compiles to JavaScript for the web, and the Dart team has added a second web compiler that produces WebAssembly. Flutter web apps can already be built this way, and they usually start faster and run heavy code more smoothly than the JavaScript build. Expect WebAssembly to become the normal way to ship Dart on the web as more browsers support the garbage-collection features it needs. Expect plain Dart web packages to move away from old browser libraries toward newer ones that work with both compilers. What to learn now: understand that the same Dart code can target the VM, native machine code, JavaScript and WebAssembly, and avoid platform-specific imports in shared code.

## 18.2 Installing the SDK and your first project

### Getting the SDK

The Flutter SDK includes the Dart SDK, so if you installed Flutter you already have `dart`. You can also install Dart on its own.

```bash
dart --version                    # e.g. "Dart SDK version: 3.x.x (stable)"
which dart                        # where the dart program lives

# Dart on its own (Ubuntu), if you do not have Flutter:
sudo apt-get update && sudo apt-get install apt-transport-https
# then follow the "Install the Dart SDK" page on dart.dev for the repository setup

# macOS with Homebrew:
brew tap dart-lang/dart && brew install dart
```

> **Tip:** Use the Dart that comes with Flutter for Flutter work. Two different Dart SDKs on your `PATH` (Chapter 3, The Terminal and Linux) cause confusing version errors. `which dart` and `flutter --version` tell you which one runs. For projects that need different Flutter versions, use **fvm** (Flutter Version Management).

### `dart create`

```bash
dart create bloodbridge_rules            # a console application (the default template)
cd bloodbridge_rules
dart run                                 # runs bin/bloodbridge_rules.dart
dart create -t package donor_models      # a reusable library package
dart create -t server-shelf my_api       # a small HTTP server using package:shelf
dart create --help                       # list all templates
```

Package names use `lower_snake_case`. Dart rejects names with dashes, so `bloodbridge-rules` is not allowed.

### The project structure

```text
bloodbridge_rules/
├── bin/
│   └── bloodbridge_rules.dart   entry point: contains main()
├── lib/
│   └── bloodbridge_rules.dart   your library code (importable by others)
├── test/
│   └── bloodbridge_rules_test.dart   tests run by `dart test`
├── analysis_options.yaml        lint rules for the analyser
├── pubspec.yaml                 name, SDK version, dependencies
├── pubspec.lock                 exact resolved versions (generated)
├── .dart_tool/                  cache and generated config (never edit, never commit)
├── .gitignore
├── CHANGELOG.md
└── README.md
```

| Folder or file | Purpose |
|---|---|
| `bin/` | Executable entry points. Each file with a `main()` can be run with `dart run bin/<file>.dart`. |
| `lib/` | The package's code. Other packages import from here with `package:bloodbridge_rules/...`. Files in `lib/src/` are private by convention. |
| `test/` | Test files ending in `_test.dart`. |
| `pubspec.yaml` | The package description, the Dart version range and dependencies. The equivalent of `package.json`. |
| `pubspec.lock` | Exact versions chosen by pub. Commit it for apps; for library packages it is usually not committed. |
| `analysis_options.yaml` | Which lint rules the analyser checks. |
| `.dart_tool/` | Generated by tools. Like `node_modules` plus caches. |

### `pubspec.yaml` field by field

```yaml
name: bloodbridge_rules            # package name, lower_snake_case
description: Donor eligibility rules for BloodBridge.
version: 1.0.0                     # semantic version of THIS package
publish_to: none                   # never publish this private package to pub.dev by mistake

environment:
  sdk: ^3.9.0                      # which Dart SDK versions this code supports

dependencies:                      # needed when the code runs
  http: ^1.2.0
  collection: ^1.18.0

dev_dependencies:                  # needed only for development and tests
  lints: ^6.0.0
  test: ^1.25.0
```

The `^` caret means "this version or any later version with the same major number" (Chapter 8, Anatomy of a Project, explains semantic versioning). `^1.2.0` allows `1.9.3` but not `2.0.0`. The exact numbers above are examples; `dart pub add` always writes the current version for you.

```bash
dart pub add http                 # add a dependency (writes the latest compatible version)
dart pub add --dev test           # add a dev dependency
dart pub get                      # install everything listed in pubspec.yaml
dart pub upgrade                  # move to newer versions within the allowed ranges
dart pub outdated                 # show which packages have newer versions
dart pub deps                     # show the dependency tree
```

> **Difference:** **`pubspec.yaml` vs `pubspec.lock`.** `pubspec.yaml` says which versions you **accept** (`^1.2.0`). `pubspec.lock` records the exact versions pub **chose** (`1.2.2`), including every indirect dependency. It is the Dart equivalent of `package.json` vs `package-lock.json`. Commit the lock file for Flutter apps so every developer and the CI build get identical packages.

### Your first program

```dart
// bin/bloodbridge_rules.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart' as rules;

// Every Dart program starts at a top-level function called main.
void main(List<String> arguments) {
  print('Hello from BloodBridge!');
  print('Arguments: $arguments');           // dart run -- O+ 25
  print('Can donate: ${rules.canDonate(age: 25, weightKg: 60)}');
}
```

```dart
// lib/bloodbridge_rules.dart
bool canDonate({required int age, required double weightKg}) {
  return age >= 18 && age <= 65 && weightKg >= 50;
}
```

```bash
dart run                                   # run bin/<package_name>.dart
dart run -- O+ 25                          # pass arguments after --
dart run bin/bloodbridge_rules.dart        # run a specific file
dart compile exe bin/bloodbridge_rules.dart -o build/rules   # native executable (AOT)
./build/rules                              # runs without the Dart SDK installed
```

> **Try it:** Run `time dart run` and then `time ./build/rules` after compiling. The AOT executable starts noticeably faster because nothing is compiled at start-up.

> **In one line:** `dart create` makes a project, `pubspec.yaml` lists its dependencies, `dart run` runs it in the VM, and `dart compile exe` turns it into a native program.

## 18.3 Variables: `var`, `final`, `const` and `late`

A **variable** is a named box that holds a reference to a value. In Dart, **everything is an object**, including numbers, booleans, functions and `null`. A variable always stores a reference to an object.

```dart
void main() {
  var city = 'Lahore';        // type inferred as String; can be reassigned
  city = 'Karachi';           // OK
  // city = 42;               // compile error: a String variable cannot hold an int

  String bloodGroup = 'O+';   // explicit type annotation
  final donorId = 1024;       // set once at run time; cannot be reassigned
  const maxRadiusKm = 10;     // a compile-time constant

  print('$city $bloodGroup $donorId $maxRadiusKm');
}
```

| Keyword | Reassign? | When is the value known? | Typical use |
|---|---|---|---|
| `var` | Yes | Run time | A local variable that changes, such as a loop counter |
| explicit type (`int x`) | Yes | Run time | When the type is not obvious from the value |
| `final` | No | Run time, once | Most local variables and class fields |
| `const` | No | **Compile time** | Fixed values: radius limits, colours, padding, whole widget trees |
| `late` | Depends | Later, before first use | Fields initialised after construction, lazy values |

> **Difference:** **`final` vs `const`.** A `final` variable is assigned **once**, and the value can be calculated while the program runs: `final now = DateTime.now();` is fine. A `const` variable must be known **when the code is compiled**: `const now = DateTime.now();` is an error. `const` values are also **canonicalised**: two identical `const` objects are the same single object in memory. In Flutter this matters: `const Text('Hello')` is created once and Flutter can skip rebuilding it (Chapter 19, Flutter Fundamentals).

```dart
void main() {
  final now = DateTime.now();          // OK: known at run time
  // const later = DateTime.now();     // error: not a constant expression

  const a = [1, 2, 3];
  const b = [1, 2, 3];
  print(identical(a, b));              // true: one shared object

  final list = [1, 2, 3];
  list.add(4);                         // OK: final protects the VARIABLE, not the object
  // a.add(4);                         // run-time error: a const list cannot be changed
}
```

> **Common mistake:** Thinking `final` makes an object immutable. `final list = [1, 2];` stops you from writing `list = [...]`, but `list.add(3)` still works. If you need a list that can never change, use `const [1, 2]`, `List.unmodifiable(...)`, or a model class with only `final` fields. TypeScript's `const` has exactly the same behaviour, so this mistake travels between languages.

### Top-level and static variables are lazy

A variable declared outside any function (a **top-level** variable) or a `static` field is initialised **the first time it is read**, not when the program starts.

```dart
final config = loadConfig();   // runs only when `config` is first used

String loadConfig() {
  print('Loading config...');
  return 'production';
}

void main() {
  print('Start');
  print(config);               // "Loading config..." is printed here, after "Start"
}
```

### `dynamic`, `Object` and `Object?`

```dart
void main() {
  dynamic anything = 'text';
  anything = 42;               // allowed: dynamic switches off static checking
  // anything.fly();           // compiles! crashes at run time with NoSuchMethodError

  Object something = 'text';
  something = 42;              // allowed: every non-null value is an Object
  // something.isEven;         // compile error: Object has no isEven
  if (something is int) {
    print(something.isEven);   // OK: promoted to int inside the if
  }
}
```

> **Difference:** **`dynamic` vs `Object?` (and TypeScript's `any` vs `unknown`).** `dynamic` tells the analyser "do not check anything", exactly like `any` in TypeScript. `Object?` means "any value, including null, but prove its type before using it", exactly like `unknown`. Prefer `Object?` (or a real type). You will meet `dynamic` mostly in decoded JSON: `jsonDecode` returns `dynamic`, and you should convert it to typed models straight away (section 18.23).

### `late`

`late` means "I promise this will have a value before anyone reads it". It has two uses.

```dart
class DonorScreenState {
  late final String userId;          // 1. assigned later, exactly once

  void init(String id) {
    userId = id;                     // first assignment: OK
    // userId = 'other';             // second assignment: run-time error
  }
}

// 2. Lazy initialisation: the expensive call runs only if `report` is read.
class Dashboard {
  late final String report = _buildExpensiveReport();
  String _buildExpensiveReport() => 'big report';
}

void main() {
  final s = DonorScreenState();
  // print(s.userId);                // LateInitializationError: not assigned yet
  s.init('u_17');
  print(s.userId);
}
```

> **Warning:** `late` moves a check from compile time to run time. If you read a `late` variable before assigning it, the app crashes with `LateInitializationError`. Use it only when you are sure of the order, for example a field set in Flutter's `initState` (Chapter 19). When in doubt, use a nullable type (`String?`) and handle the null.

> **In one line:** Use `final` by default, `const` for values known at compile time, `var` only when the value changes, and `late` only when you can guarantee assignment before use.

## 18.4 Built-in types

| Type | What it holds | Example |
|---|---|---|
| `int` | Whole numbers (64-bit on native; JavaScript numbers on the web) | `42`, `-7`, `0xFF`, `1_000_000` |
| `double` | 64-bit floating-point numbers | `3.14`, `1e6`, `double.infinity` |
| `num` | Either `int` or `double` (the supertype of both) | `num x = 5; x = 5.5;` |
| `String` | A sequence of UTF-16 code units | `'O+'`, `"Lahore"` |
| `bool` | `true` or `false` | `isEligible = true` |
| `List<T>` | Ordered, indexable collection | `[1, 2, 3]` |
| `Set<T>` | Unordered collection of unique values | `{'A+', 'O-'}` |
| `Map<K, V>` | Key–value pairs | `{'name': 'Ali'}` |
| `Record` | Fixed group of values (Dart 3) | `(lat: 31.5, lng: 74.3)` |
| `Runes` | Unicode code points of a string | `'🩸'.runes` |
| `Symbol` | An identifier name as a value (rare) | `#donorId` |
| `Null` | The type of `null` only | `null` |
| `void` | "No useful value" (return type) | `void main()` |
| `Never` | An expression that never finishes (always throws) | `Never fail() => throw ...;` |

```dart
void main() {
  int units = 3;
  double litres = units * 0.45;          // int * double = double
  num anyNumber = 10;                    // can later hold 10.5
  const population = 241_000_000;        // digit separators (Dart 3.6+) for readability

  // Integer division and remainder
  print(7 ~/ 2);                         // 3   (~/ = integer division)
  print(7 / 2);                          // 3.5 (/ always returns double)
  print(7 % 2);                          // 1

  // Converting between types: always explicit
  final age = int.parse('25');           // throws FormatException on bad input
  final maybeAge = int.tryParse('abc');  // null instead of throwing
  final weight = double.parse('60.5');
  final text = 42.toString();
  final rounded = 3.7.round();           // 4 (an int)
  final asDouble = 3.toDouble();         // 3.0
  print('$litres $anyNumber $population $age $maybeAge $weight $text $rounded $asDouble');
}
```

> **Common mistake:** Expecting automatic conversion like JavaScript. In Dart, `'5' + 5` is a compile error, and `if (1)` is an error because conditions must be `bool`. There is no "truthy" or "falsy": `if (list)` does not compile; write `if (list.isNotEmpty)`. This strictness feels annoying for a week and then removes a whole category of bugs (compare Chapter 14, JavaScript in Depth, on coercion).

> **Difference:** **Dart `int` on mobile vs on the web.** On Android and iOS, `int` is a true 64-bit integer. When Dart is compiled to JavaScript, `int` becomes a JavaScript number, which is only exact up to 2^53. Large database IDs (`BIGINT`) can lose precision on Flutter web. Send very large IDs from your NestJS API as strings to be safe on every platform.

> **From the past:** In 2015 the US Federal Aviation Administration ordered airlines to restart the electrical systems of **Boeing 787** aircraft regularly. Boeing had found that if the generator control units stayed powered for 248 days without a break, a software counter inside them would overflow. All of them could then switch into a safe mode at the same time, and the aircraft could lose its main electrical power, even in flight. 248 days is about how long a signed 32-bit counter that ticks 100 times a second takes to pass its largest value. The order was a stopgap until a software fix was ready. The lesson for you: every integer type has a limit, so work out the largest value a counter can reach over the real lifetime of the system. In Dart an `int` is 64-bit on native platforms, but on the web it is a JavaScript number that stays exact only up to about 9 quadrillion, so very large IDs should travel as strings.

## 18.5 Sound null safety in depth

> **The problem it solved:** Tony Hoare, who introduced null references in 1965, later called them his "billion-dollar mistake", because so many crashes come from using a value that turned out to be missing. Before Dart 2.12, any variable could be `null`, and a Flutter app could crash anywhere with "NoSuchMethodError: The method 'x' was called on null". **Sound null safety** makes "can this be null?" part of the type. The compiler refuses code that might use a missing value. "Sound" means the guarantee is complete: if the type says non-null, it really is never null at run time, so the compiler can also generate faster code.

### Nullable and non-nullable types

By default, a type **cannot** hold `null`. Add `?` to allow it.

```dart
void main() {
  String name = 'Ayesha';
  // name = null;                  // compile error: String cannot be null

  String? phone;                   // nullable; starts as null
  print(phone);                    // null
  // print(phone.length);          // compile error: phone might be null
  phone = '0300-1234567';
  print(phone.length);             // OK: the analyser knows it is non-null now
}
```

```text
               Object?                 ← top: any value, including null
              /       \
        Object         Null            ← Null has exactly one value: null
       /   |   \          \
  String  int  Donor ...   \
     |     |     |          \
  String? = String ∪ Null    (every nullable type is "T or Null")
```

### The null-aware operators

| Operator | Name | Meaning | Example |
|---|---|---|---|
| `T?` | Nullable type | This may be null | `String? phone;` |
| `?.` | Null-aware access | Call only if not null, else give null | `phone?.length` |
| `??` | If-null | Use the right side if the left is null | `phone ?? 'No phone'` |
| `??=` | If-null assignment | Assign only if currently null | `city ??= 'Lahore';` |
| `!` | Null assertion ("bang") | "I am sure this is not null"; throws if it is | `phone!.length` |
| `?..` | Null-aware cascade | Cascade only if not null | `controller?..clear()` |
| `?[]` | Null-aware index | Index only if not null | `list?[0]` |
| `...?` | Null-aware spread | Spread only if not null | `[...?extra]` |

```dart
class Donor {
  final String name;
  final String? phone;            // a donor may not share a phone number
  final DateTime? lastDonation;   // null if they never donated
  Donor(this.name, {this.phone, this.lastDonation});
}

void main() {
  final d = Donor('Bilal');

  print(d.phone?.length);                  // null, no crash
  print(d.phone ?? 'Hidden');              // Hidden
  final days = d.lastDonation == null
      ? null
      : DateTime.now().difference(d.lastDonation!).inDays;
  print(days ?? 'Never donated');

  String? note;
  note ??= 'First-time donor';             // assigns because note was null
  note ??= 'Ignored';                      // does nothing: note already has a value
  print(note);
}
```

### Type promotion: let the analyser do the work

When you check a local variable for null, Dart **promotes** it to the non-nullable type inside that branch. You do not need `!`.

```dart
int phoneLength(String? phone) {
  if (phone == null) return 0;   // early return
  return phone.length;           // promoted: phone is String here
}

String describe(Object value) {
  if (value is String) return 'Text of length ${value.length}';   // promoted to String
  if (value is int && value > 0) return 'Positive number';
  return 'Something else';
}
```

Promotion works on **local variables and parameters**, and since Dart 3.2 also on **private final fields**. It does not work on public fields or getters, because another piece of code could change them, or a getter could return a different value each time.

```dart
class Request {
  final String? note;        // public field: no promotion
  final String? _secret;     // private final field: promotion works (Dart 3.2+)
  Request(this.note, this._secret);

  void show() {
    if (note != null) {
      // print(note.length);   // error: public field `note` cannot be promoted
      final n = note;          // copy to a local variable ...
      if (n != null) print(n.length);   // ... and the local promotes
    }
    if (_secret != null) print(_secret.length);   // OK
  }
}
```

> **Tip:** The cleanest way to unwrap a nullable field is a pattern (section 18.16): `if (note case final n?) print(n.length);`. It checks and binds in one step.

### The bang operator `!`

```dart
void main() {
  final Map<String, int> stock = {'Panadol': 40};
  final int count = stock['Panadol']!;   // map lookups return int?, we "know" it exists
  print(count);

  // final x = stock['Brufen']!;         // throws: Null check operator used on a null value
}
```

> **Common mistake:** Silencing every analyser error with `!`. Each `!` is a promise that can crash the app with "Null check operator used on a null value", which is one of the most common Flutter crash reports in production. Use `!` only when you can explain why the value cannot be null. Otherwise use `??` for a default, `?.` to skip, an `if` check to promote, or change the type to non-nullable.

### `required` and null safety in parameters

```dart
// Named parameters are optional by default, so they must be nullable,
// have a default, or be marked `required`.
void sendAlert({
  required String deviceId,       // must be passed
  String message = 'Alert',       // optional, with a default
  int? priority,                  // optional, may be null
}) {
  print('$deviceId: $message (priority: ${priority ?? 'normal'})');
}

void main() {
  sendAlert(deviceId: 'NOX-77');
  sendAlert(deviceId: 'NOX-77', message: 'Device moved', priority: 1);
}
```

> **Real-world example:** In **NOX**, a device's last known location is `LatLng? lastLocation`, because a new device has not reported yet. The map screen writes `if (device.lastLocation case final loc?) ...` to show a marker only when a location exists, and shows "Waiting for first GPS fix" otherwise. Before null safety, the same code crashed the map for every brand-new device.

> **Difference:** **Dart null safety vs TypeScript `strictNullChecks`.** Both make `null` part of the type (`String?` vs `string | null`). TypeScript's checks are **unsound**: `any`, type assertions and wrong `.d.ts` files can let a `null` slip through, and at run time JavaScript does not check anything. Dart's are **sound**: the run time also enforces the types, so a non-nullable `String` is never null. TypeScript also has two "missing" values (`null` and `undefined`); Dart has only `null`.

> **In one line:** In Dart a type is non-null unless you add `?`, and the compiler forces you to handle null with `?.`, `??`, checks or patterns before you use the value.

## 18.6 Strings

Dart strings can use single or double quotes. The Dart style guide prefers **single quotes**, and `dart format` plus the default lints keep your code consistent.

```dart
void main() {
  const name = 'Hina';
  const group = "B+";                          // double quotes also work
  final units = 2;

  // Interpolation: $name for a simple name, ${expression} for anything else
  print('$name has blood group $group');
  print('She donated ${units * 450} ml');
  print('Name in capitals: ${name.toUpperCase()}');

  // Multi-line strings use triple quotes
  const sms = '''
Urgent: $group needed at Mayo Hospital.
Reply YES to help.
''';
  print(sms);

  // Raw strings: backslashes are not escapes (useful for regular expressions)
  final pattern = RegExp(r'^03\d{2}-\d{7}$');
  print(pattern.hasMatch('0300-1234567'));     // true

  // Adjacent string literals are joined automatically
  const long = 'BloodBridge connects donors '
      'with patients within 10 km.';
  print(long);
}
```

### Common string methods

```dart
void main() {
  const s = '  Ali Raza  ';
  print(s.trim());                       // 'Ali Raza'
  print(s.contains('Ali'));              // true
  print('O+,A-,B+'.split(','));          // [O+, A-, B+]
  print('donor'.padLeft(8, '*'));        // ***donor
  print('Pillpoint'.substring(0, 4));    // Pill
  print('Pillpoint'.startsWith('Pill')); // true
  print('a-b-c'.replaceAll('-', '/'));   // a/b/c
  print('lahore'.isEmpty);               // false
  print(''.isNotEmpty);                  // false

  // Building strings in a loop: use a StringBuffer, not +=
  final buffer = StringBuffer();
  for (final g in ['A+', 'B+', 'O+']) {
    buffer.write(g);
    buffer.write(' ');
  }
  print(buffer.toString().trim());
}
```

> **Note:** A Dart `String` is a sequence of UTF-16 code units, like JavaScript. Most Urdu letters are one code unit, but emoji such as 🩸 take two, so `'🩸'.length` is 2. When you count what a user sees as "characters" (for an SMS length limit in ScamShield AI, for example), use the `characters` package: `'🩸'.characters.length` is 1. Flutter re-exports it.

> **Difference:** **`'$x'` vs `x.toString()` vs `'' + x`.** Interpolation calls `toString()` for you and is the idiomatic way to build text. `'' + x` does not compile if `x` is not a `String`, because Dart never converts types automatically. Write `'Total: $total'`, never `'Total: ' + total.toString()`.

> **From the past:** In May 2015 iPhone users found that one short text message could crash their phones. The message mixed English with a particular sequence of Arabic characters, and when iOS tried to draw it in a notification, the text-rendering code failed and the Messages app or the whole home screen restarted. People nicknamed it "Effective Power" after the first words of the text, and Apple fixed it in a software update. The bug came from the hard work of laying out scripts that join letters and change shape. The lesson for you: text is not a simple list of letters. A Dart `String` is a sequence of UTF-16 code units, so one emoji or accented letter can be two or more units, and code that cuts or reverses strings by index can break user text. Use the `characters` package when you need what a user sees as one character.

## 18.7 Operators and cascades

Most operators are the same as in TypeScript. The table lists the ones that differ or are new.

| Operator | Meaning | Example |
|---|---|---|
| `~/` | Integer division | `7 ~/ 2` is `3` |
| `==` | Equality, calls the `==` method (can be overridden) | `a == b` |
| `identical(a, b)` | Same object in memory | `identical(c1, c2)` |
| `is` / `is!` | Type test | `if (x is String)` |
| `as` | Type cast; throws if wrong | `(json['age'] as int)` |
| `??` / `??=` | If null / assign if null | `name ?? 'Guest'` |
| `?.` | Null-aware access | `user?.email` |
| `..` | Cascade: several operations on the same object | see below |
| `?..` | Null-aware cascade | `maybePaint?..color = c` |
| `...` / `...?` | Spread / null-aware spread | `[...a, ...?b]` |
| `condition ? a : b` | Conditional expression | `age >= 18 ? 'Adult' : 'Minor'` |

> **Difference:** **Dart `==` vs JavaScript `===`.** JavaScript has two equality operators because `==` performs type coercion. Dart has only `==`, and it never converts types: `1 == '1'` is simply `false`. For objects, `==` calls the class's `operator ==`, which by default compares identity, like `===`. Model classes override `==` and `hashCode` (or use `freezed`/`equatable`) so two donors with the same ID compare equal.

### Cascades

A **cascade** (`..`) lets you perform a sequence of operations on one object without repeating its name. The whole expression returns the **original object**, not the result of the last call.

```dart
class SmsMessage {
  String to = '';
  String body = '';
  final List<String> tags = [];
  void send() => print('Sending "$body" to $to $tags');
}

void main() {
  // Without cascades
  final m1 = SmsMessage();
  m1.to = '0300-1234567';
  m1.body = 'Thank you for donating!';
  m1.tags.add('thanks');
  m1.send();

  // With cascades: the same thing as one expression
  SmsMessage()
    ..to = '0300-7654321'
    ..body = 'Your request was accepted'
    ..tags.add('request')
    ..send();

  final buffer = StringBuffer()
    ..write('O+')
    ..write(', ')
    ..write('A-');
  print(buffer);                // O+, A-  (buffer is the StringBuffer, not void)
}
```

> **Tip:** You will see cascades all over Flutter code, for example `Paint()..color = Colors.red..strokeWidth = 4` in a custom painter, and `controller..text = 'x'..selection = ...`. Read `..` as "and also, on the same object".

## 18.8 Control flow

```dart
void main() {
  const age = 22;
  const weightKg = 48.0;

  // if / else if / else: conditions must be bool
  if (age < 18) {
    print('Too young');
  } else if (weightKg < 50) {
    print('Weight below 50 kg');
  } else {
    print('Eligible');
  }

  // for, for-in, while, do-while
  for (var i = 1; i <= 3; i++) {
    print('Reminder $i');
  }
  for (final group in ['A+', 'O-']) {
    print(group);
  }
  var attempts = 0;
  while (attempts < 3) {
    attempts++;
  }
  do {
    attempts--;
  } while (attempts > 0);

  // break and continue, with an optional label for nested loops
  outer:
  for (final row in [[1, 2], [3, 4]]) {
    for (final n in row) {
      if (n == 3) break outer;
      if (n.isEven) continue;
      print(n);                 // 1
    }
  }

  // assert: checked only in debug mode (dart run --enable-asserts, flutter debug builds)
  assert(age >= 0, 'Age cannot be negative');
}
```

### `switch` statements and expressions

Dart 3 `switch` does **not** fall through, so you do not need `break` after each case. It can also be used as an **expression** that produces a value.

```dart
String urgencyLabel(int level) {
  // switch EXPRESSION: each case is `pattern => value`; `_` matches anything
  return switch (level) {
    1 => 'Critical',
    2 || 3 => 'High',          // || combines patterns
    >= 4 && <= 6 => 'Normal',  // relational patterns
    _ => 'Low',
  };
}

void main() {
  print(urgencyLabel(1));      // Critical
  print(urgencyLabel(5));      // Normal

  const group = 'O-';
  switch (group) {             // switch STATEMENT
    case 'O-':
      print('Universal donor');
    case 'AB+':
      print('Universal recipient');
    default:
      print('Regular group');
  }
}
```

Section 18.16 shows the full power of patterns inside `switch`, and section 18.17 shows how the compiler checks that a `switch` covers every case.

> **Difference:** **`switch` statement vs `switch` expression.** A switch **statement** runs blocks of code and returns nothing, like an `if` chain. A switch **expression** produces a value, so you can assign it or return it directly; every case is `pattern => expression` and cases are separated by commas. Prefer the expression when each case just computes a value. It is shorter, and the compiler insists that it handles every possible input.

## 18.9 Collections: List, Set and Map

### List

A `List<T>` is an ordered, zero-indexed collection, like a TypeScript array.

```dart
void main() {
  final groups = <String>['A+', 'B+', 'O+'];   // type argument written explicitly
  final empty = <int>[];                       // an empty list must say its type
  final fixed = List.filled(3, 0);             // [0, 0, 0]
  final generated = List.generate(5, (i) => i * i);   // [0, 1, 4, 9, 16]

  groups.add('AB-');
  groups.addAll(['O-', 'A-']);
  groups.insert(0, 'B-');
  groups.remove('AB-');
  groups.removeAt(0);
  print(groups[0]);               // index access
  print(groups.first);            // first element (throws StateError if empty)
  print(groups.last);
  print(groups.length);
  print(groups.indexOf('O+'));    // -1 if missing
  print(groups.contains('O-'));
  print(groups.sublist(1, 3));
  groups.sort();                  // sorts in place
  print(groups.reversed.toList());
  print('$empty $fixed $generated');
}
```

> **Common mistake:** Calling `.first` or `.single` on a list that can be empty, or reading `list[5]` on a three-item list. These throw a `StateError` or `RangeError` at run time. Use `list.firstOrNull` (from Dart's core library since Dart 3, and from `package:collection` for older code), check `isNotEmpty`, or use `elementAtOrNull(i)`.

### Set

A `Set<T>` holds unique values with fast membership checks (a hash set, Chapter 6, Data Structures).

```dart
void main() {
  final compatibleWithAPos = <String>{'A+', 'A-', 'O+', 'O-'};
  final available = {'O-', 'B+', 'A+'};
  final emptySet = <String>{};     // {} alone would be an empty Map, not a Set!

  print(compatibleWithAPos.contains('B+'));               // false
  print(available.intersection(compatibleWithAPos));      // {O-, A+}
  print(available.union({'AB+'}));
  print(available.difference(compatibleWithAPos));        // {B+}
  emptySet.add('O+');
  emptySet.add('O+');                                     // ignored: already present
  print(emptySet.length);                                 // 1
}
```

### Map

A `Map<K, V>` stores key–value pairs, like a TypeScript `Map` or a plain object used as a dictionary.

```dart
void main() {
  final stock = <String, int>{
    'Panadol': 40,
    'Brufen': 0,
  };

  stock['Augmentin'] = 12;                  // add or replace
  stock.update('Panadol', (n) => n - 1);    // change an existing value
  stock.putIfAbsent('Flagyl', () => 5);     // add only if missing
  print(stock['Brufen']);                   // 0
  print(stock['Unknown']);                  // null: lookups return V?
  print(stock.containsKey('Flagyl'));
  stock.remove('Brufen');

  for (final entry in stock.entries) {
    print('${entry.key}: ${entry.value}');
  }
  // Destructuring each entry with a pattern (section 18.16)
  for (final MapEntry(:key, :value) in stock.entries) {
    print('$key -> $value');
  }
  print(stock.keys.toList());
  print(stock.values.fold(0, (sum, n) => sum + n));   // total units
}
```

> **Remember:** `stock['x']` returns `int?`, not `int`, because the key may be missing. That is why you often see `stock['x'] ?? 0` in Dart code.

### Collection `if`, collection `for`, spread and null-aware elements

Dart lets you use `if`, `for` and spreads **inside** collection literals. This is one of the most used features in Flutter, because widget children are lists.

```dart
void main() {
  const isAdmin = true;
  const extraGroups = ['AB+', 'AB-'];
  const List<String>? maybeMore = null;
  const String? highlighted = null;

  final menu = [
    'Home',
    'Search donors',
    if (isAdmin) 'Admin panel',              // collection if
    if (!isAdmin) 'Become a donor' else 'Manage donors',
    for (final g in extraGroups) 'Group $g', // collection for
    ...extraGroups,                          // spread
    ...?maybeMore,                           // null-aware spread: nothing if null
    ?highlighted,                            // null-aware element (Dart 3.8+): skipped if null
  ];
  print(menu);

  final headers = {
    'Content-Type': 'application/json',
    if (isAdmin) 'X-Role': 'admin',          // works in maps too
  };
  print(headers);
}
```

```dart
// The same idea in a Flutter widget tree (Chapter 19)
// Column(
//   children: [
//     const Text('Donor profile'),
//     if (donor.phone != null) Text(donor.phone!),
//     for (final d in donor.donations) DonationTile(d),
//   ],
// )
```

### Iterables and the functional methods

`List`, `Set`, `map.keys` and many others are **iterables**. Methods such as `map` and `where` are **lazy**: they return an `Iterable` that does nothing until you loop over it or call `toList()`.

```dart
class Donor {
  final String name;
  final String group;
  final double distanceKm;
  const Donor(this.name, this.group, this.distanceKm);
}

void main() {
  const donors = [
    Donor('Ali', 'O+', 3.2),
    Donor('Sara', 'A-', 12.5),
    Donor('Usman', 'O+', 7.9),
  ];

  final nearbyNames = donors
      .where((d) => d.distanceKm <= 10)      // filter
      .map((d) => d.name)                    // transform
      .toList();                             // run the lazy chain now
  print(nearbyNames);                        // [Ali, Usman]

  print(donors.any((d) => d.group == 'A-'));            // true
  print(donors.every((d) => d.distanceKm < 20));        // true
  final total = donors.fold<double>(0, (sum, d) => sum + d.distanceKm);
  print(total.toStringAsFixed(1));                      // 23.6
  print(donors.firstWhere((d) => d.group == 'O+').name);
  print(donors.where((d) => d.group == 'B+').firstOrNull);   // null
  print(donors.map((d) => d.distanceKm).reduce((a, b) => a < b ? a : b));   // 3.2
  print(donors.expand((d) => [d.name, d.group]).toList());  // flatMap
  print(donors.take(2).length);
  final sorted = [...donors]..sort((a, b) => a.distanceKm.compareTo(b.distanceKm));
  print(sorted.map((d) => d.name));          // (Ali, Usman, Sara)
}
```

| TypeScript | Dart |
|---|---|
| `filter` | `where` |
| `map` | `map` (lazy, add `.toList()`) |
| `find` | `firstWhere` / `where(...).firstOrNull` |
| `some` / `every` | `any` / `every` |
| `reduce(fn, init)` | `fold(init, fn)` |
| `reduce(fn)` | `reduce(fn)` |
| `flatMap` | `expand` |
| `slice(0, n)` | `take(n)` / `sublist(0, n)` |
| `includes` | `contains` |
| `[...a].sort(...)` | `[...a]..sort(...)` (sort returns `void`) |

> **Common mistake:** Forgetting that `map` and `where` are lazy and that `sort` returns `void`. `final names = donors.map((d) => d.name);` is an `Iterable`, and the mapping function runs again every time you iterate it. Assigning it to a `List<String>` field fails to compile. Add `.toList()`. And `final s = list.sort();` gives you `void`; sort in place or use the cascade `[...list]..sort()`.

> **Difference:** **`List` vs `Set` vs `Map` vs `Iterable`.** A `List` keeps order and allows duplicates, with fast access by index. A `Set` keeps only unique values with fast `contains`. A `Map` looks up values by key. An `Iterable` is the general idea of "something you can loop over", often lazy, without index access. Use `List` for ordered data such as search results, `Set` for membership such as compatible blood groups, and `Map` for lookups by ID.

> **In one line:** Dart collections are typed, support `if`, `for` and spreads inside literals, and their functional methods are lazy until you call `toList()`.

## 18.10 Functions

Functions in Dart are objects of type `Function`. You can store them in variables, pass them to other functions and return them.

### Declaring functions

```dart
// A full function with a block body
int unitsToMl(int units) {
  return units * 450;
}

// Arrow syntax for a single expression: `=> expr` means `{ return expr; }`
int mlToUnits(int ml) => ml ~/ 450;

// A function that returns nothing
void logEvent(String name) => print('[event] $name');

void main() {
  print(unitsToMl(2));       // 900
  print(mlToUnits(1000));    // 2
  logEvent('donor_signup');
}
```

> **Difference:** **Dart `=>` vs TypeScript arrow functions.** In TypeScript, `=>` creates a new kind of function with lexical `this`. In Dart, `=>` is only a **short body** for one expression; it can be used for top-level functions, methods, getters and anonymous functions alike, and `this` always works the same way. An arrow body must be an expression, so `=> if (...) ...` is not allowed; use a conditional expression or a block body.

### The four kinds of parameters

| Kind | Syntax | Passed as | Required? |
|---|---|---|---|
| Required positional | `f(int a)` | `f(1)` | Yes |
| Optional positional | `f([int a = 0])` | `f()` or `f(1)` | No |
| Named (optional) | `f({int a = 0})` or `f({int? a})` | `f(a: 1)` | No |
| Named, required | `f({required int a})` | `f(a: 1)` | Yes |

```dart
// Required positional + optional positional
String greet(String name, [String? title]) =>
    title == null ? 'Hello, $name' : 'Hello, $title $name';

// Named parameters: the caller writes the names, so the order does not matter
List<String> searchDonors({
  required String bloodGroup,     // must be given
  required double lat,
  required double lng,
  double radiusKm = 10,           // default value (must be a compile-time constant)
  int limit = 20,
  bool onlyAvailable = true,
}) {
  return ['$bloodGroup within $radiusKm km of ($lat, $lng), limit $limit, '
      'available only: $onlyAvailable'];
}

void main() {
  print(greet('Ayesha'));
  print(greet('Ayesha', 'Dr.'));
  print(searchDonors(bloodGroup: 'O-', lat: 31.52, lng: 74.35));
  print(searchDonors(lng: 74.35, lat: 31.52, bloodGroup: 'A+', radiusKm: 5));
}
```

> **Tip:** Use **named parameters** whenever a function has more than two parameters or any `bool` parameter. `search('O-', 31.5, 74.3, 10, 20, true)` is unreadable; `search(bloodGroup: 'O-', ..., onlyAvailable: true)` explains itself. This is why every Flutter widget constructor uses named parameters: `Text('Hi', style: ..., maxLines: 2)`.

### Anonymous functions, closures and higher-order functions

```dart
// A higher-order function: it RETURNS a function
bool Function(int) olderThan(int minAge) {
  // The returned function "closes over" minAge and remembers it
  return (int age) => age > minAge;
}

// A higher-order function that TAKES a function
void retry(int times, void Function(int attempt) action) {
  for (var i = 1; i <= times; i++) {
    action(i);
  }
}

void main() {
  final isAdult = olderThan(17);
  print(isAdult(20));                           // true

  retry(3, (attempt) => print('Attempt $attempt'));

  // A counter: the closure keeps its own private `count`
  int Function() makeCounter() {
    var count = 0;
    return () => ++count;
  }
  final next = makeCounter();
  next();
  print(next());                                // 2

  // Tear-offs: pass an existing function or method without calling it
  final names = ['ali', 'sara'];
  names.map((n) => n.toUpperCase()).forEach(print);   // print is torn off
  final parse = int.parse;                            // tear-off of a static method
  print(['1', '2'].map(parse).toList());              // [1, 2]
}
```

### Function types and `typedef`

```dart
// A typedef gives a function type a readable name
typedef Validator = String? Function(String? value);
typedef Json = Map<String, dynamic>;              // typedefs work for any type

String? requiredField(String? value) =>
    (value == null || value.trim().isEmpty) ? 'This field is required' : null;

String? validPhone(String? value) =>
    RegExp(r'^03\d{9}$').hasMatch(value ?? '') ? null : 'Enter a valid phone number';

// Combine several validators into one, as Flutter form fields need
Validator all(List<Validator> validators) => (value) {
      for (final v in validators) {
        final error = v(value);
        if (error != null) return error;
      }
      return null;
    };

void main() {
  final phoneValidator = all([requiredField, validPhone]);
  print(phoneValidator(''));             // This field is required
  print(phoneValidator('12345'));        // Enter a valid phone number
  print(phoneValidator('03001234567'));  // null (valid)
  final Json body = {'group': 'O+'};
  print(body);
}
```

You will use exactly this `String? Function(String?)` shape for `TextFormField(validator: ...)` in Chapter 19.

> **In one line:** Dart functions are values with four kinds of parameters, and named `required` parameters are the default style for anything with more than two inputs.

## 18.11 Classes and constructors

A **class** is a blueprint for objects: it defines fields (data) and methods (behaviour). Chapter 5 (Object-Oriented Programming and Design Patterns) covers the ideas; this section covers Dart's syntax, which is richer than TypeScript's, especially for constructors.

### Fields, methods, getters and setters

```dart
class BloodRequest {
  // Fields
  final String id;
  final String bloodGroup;
  int unitsNeeded;
  int _unitsReceived = 0;           // `_` makes it private to this library (file)

  // Generative constructor using "initialising formals" (this.x)
  BloodRequest(this.id, this.bloodGroup, this.unitsNeeded);

  // Getter: computed like a field, no parentheses when used
  int get unitsReceived => _unitsReceived;
  bool get isFulfilled => _unitsReceived >= unitsNeeded;
  double get progress => unitsNeeded == 0 ? 1 : _unitsReceived / unitsNeeded;

  // Setter with validation
  set unitsReceived(int value) {
    if (value < 0) throw ArgumentError.value(value, 'unitsReceived', 'cannot be negative');
    _unitsReceived = value;
  }

  // Method
  void recordDonation() => _unitsReceived++;

  // Every class inherits toString from Object; override it for readable logs
  @override
  String toString() => 'BloodRequest($id, $bloodGroup, $_unitsReceived/$unitsNeeded)';
}

void main() {
  final r = BloodRequest('req_1', 'B+', 3);
  r.recordDonation();
  r.unitsReceived = 2;                // calls the setter
  print(r.progress.toStringAsFixed(2));   // 0.67
  print(r.isFulfilled);               // false
  print(r);                           // BloodRequest(req_1, B+, 2/3)
}
```

> **Difference:** **Dart `_private` vs TypeScript `private`.** TypeScript has `public`, `private` and `protected` keywords that apply per class. Dart has **no access keywords**. A name starting with `_` is private to its **library**, which normally means its file. Code in the same file can see `_unitsReceived`, even from another class; code in another file cannot. There is no `protected`; the `@protected` annotation from `package:meta` only produces an analyser warning.

### Generative constructors and initialising formals

```dart
class Point {
  final double lat;
  final double lng;

  // `this.lat` assigns the parameter straight to the field
  Point(this.lat, this.lng);
}

class Donor {
  final String name;
  final String bloodGroup;
  final String? phone;

  // Named parameters with initialising formals: the most common Flutter style
  Donor({required this.name, required this.bloodGroup, this.phone});
}

void main() {
  final p = Point(31.5204, 74.3587);
  final d = Donor(name: 'Zara', bloodGroup: 'AB+');
  print('${p.lat} ${d.name}');
}
```

If a class declares no constructor, Dart gives it a default one with no parameters. Note the `new` keyword is optional and is never written in modern Dart.

### Initialiser lists and assertions

An **initialiser list** runs before the constructor body. It goes after a colon and can set `final` fields from computed values, check conditions with `assert`, and call the parent constructor.

```dart
class Location {
  final double lat;
  final double lng;
  final String label;

  Location(double lat, double lng, {String? label})
      : assert(lat >= -90 && lat <= 90, 'lat out of range'),
        assert(lng >= -180 && lng <= 180, 'lng out of range'),
        lat = double.parse(lat.toStringAsFixed(6)),    // round to 6 decimal places
        lng = double.parse(lng.toStringAsFixed(6)),
        label = label ?? 'Unnamed';
}

void main() {
  final l = Location(31.52041234, 74.35871234);
  print('${l.lat}, ${l.lng}, ${l.label}');     // 31.520412, 74.358712, Unnamed
}
```

### Named constructors

A class can have several constructors with different names. Dart has no constructor overloading, so named constructors replace it.

```dart
class Coordinates {
  final double lat;
  final double lng;

  Coordinates(this.lat, this.lng);

  Coordinates.lahore() : lat = 31.5204, lng = 74.3587;    // a fixed point
  Coordinates.origin() : this(0, 0);                       // redirecting constructor

  // Build from a "31.52,74.35" string
  Coordinates.parse(String text)
      : lat = double.parse(text.split(',')[0]),
        lng = double.parse(text.split(',')[1]);
}

void main() {
  print(Coordinates.lahore().lat);
  print(Coordinates.parse('24.86,67.00').lng);
  print(Coordinates.origin().lat);
}
```

A **redirecting constructor** (`: this(...)`) has no body; it just forwards to another constructor of the same class.

### `const` constructors

If every field is `final` and the constructor is marked `const`, you can create **compile-time constant** objects. Identical `const` objects share memory.

```dart
class BloodGroup {
  final String code;
  final bool rhPositive;
  const BloodGroup(this.code, this.rhPositive);

  static const oNegative = BloodGroup('O-', false);   // a constant instance
}

void main() {
  const a = BloodGroup('O-', false);
  const b = BloodGroup('O-', false);
  print(identical(a, b));                      // true: canonicalised
  print(identical(a, BloodGroup.oNegative));   // true
  final c = BloodGroup('O-', false);           // no const: a NEW object
  print(identical(a, c));                      // false
}
```

> **Real-world example:** Every built-in Flutter widget that can be constant has a `const` constructor: `const SizedBox(height: 16)`, `const EdgeInsets.all(8)`, `const Text('BloodBridge')`. When you write `const`, Flutter reuses the same object on every rebuild and can skip work. The default Flutter lints (`prefer_const_constructors`) remind you to add it, and `dart fix --apply` adds it automatically.

### Factory constructors

A **factory constructor** does not have to create a new instance. It can return a cached object, a subtype, or an object built from parsed data. It has a body with `return`, and it cannot use `this`.

```dart
class Donor {
  final int id;
  final String name;
  final String bloodGroup;
  final DateTime? lastDonation;

  const Donor({
    required this.id,
    required this.name,
    required this.bloodGroup,
    this.lastDonation,
  });

  // The classic use: building a model from decoded JSON
  factory Donor.fromJson(Map<String, dynamic> json) {
    return Donor(
      id: json['id'] as int,
      name: json['name'] as String,
      bloodGroup: json['bloodGroup'] as String,
      lastDonation: json['lastDonation'] == null
          ? null
          : DateTime.parse(json['lastDonation'] as String),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'bloodGroup': bloodGroup,
        'lastDonation': lastDonation?.toIso8601String(),
      };
}

// A factory that returns a cached instance (a simple singleton)
class ApiClient {
  static final ApiClient _instance = ApiClient._internal();   // private named constructor
  factory ApiClient() => _instance;
  ApiClient._internal();
}

void main() {
  final d = Donor.fromJson({'id': 7, 'name': 'Hamza', 'bloodGroup': 'O+', 'lastDonation': null});
  print(d.toJson());
  print(identical(ApiClient(), ApiClient()));    // true
}
```

> **Difference:** **generative vs factory constructor.** A **generative** constructor always creates a new instance of exactly this class and can use initialising formals and initialiser lists. A **factory** constructor is a normal function body that must `return` an instance; it may return an existing object, a subclass, or `null`-free parsed data, and it has no access to `this`. Use generative constructors by default and factories for `fromJson`, caching, and choosing a subtype.

### Super parameters

When a subclass passes parameters straight to its parent, `super.x` saves you from repeating them.

```dart
class Person {
  final String name;
  Person({required this.name});
}

class Volunteer extends Person {
  final int hours;
  // super.name forwards `name` to Person's constructor
  Volunteer({required super.name, this.hours = 0});
}
```

Flutter uses this everywhere: `const DonorCard({super.key, required this.donor});` forwards `key` to the `Widget` base class.

### Static members, equality and `copyWith`

```dart
class DonorProfile {
  static const minWeightKg = 50;           // belongs to the class, not each object
  static int created = 0;

  final String id;
  final String city;
  final bool available;

  DonorProfile({required this.id, required this.city, this.available = true}) {
    created++;
  }

  static bool isValidCity(String city) => city.trim().isNotEmpty;

  // copyWith: make a changed COPY instead of mutating (immutability, Chapter 5)
  DonorProfile copyWith({String? city, bool? available}) => DonorProfile(
        id: id,
        city: city ?? this.city,
        available: available ?? this.available,
      );

  // Value equality: two profiles with the same data are equal
  @override
  bool operator ==(Object other) =>
      other is DonorProfile &&
      other.id == id &&
      other.city == city &&
      other.available == available;

  @override
  int get hashCode => Object.hash(id, city, available);
}

void main() {
  final a = DonorProfile(id: 'd1', city: 'Lahore');
  final b = a.copyWith(available: false);
  print(a == b);                                  // false
  print(a == a.copyWith());                       // true: same values
  print({a, a.copyWith()}.length);                // 1: equal objects collapse in a Set
  print(DonorProfile.created);                    // 4 (a, b and two copies)
}
```

> **Common mistake:** Overriding `==` without overriding `hashCode`. Sets and maps use `hashCode` first, so two "equal" objects with different hash codes are both stored, and `set.contains` gives wrong answers. Always override both together, use `Object.hash(...)`, or let `freezed` or `equatable` generate them.

> **In one line:** Dart constructors come in several shapes: generative with `this.x`, named, `const`, factory and redirecting, plus initialiser lists that run before the body.

## 18.12 Inheritance, interfaces and mixins

Dart gives you three ways to reuse or share behaviour between classes, and each has its own keyword.

```text
class Ambulance extends Vehicle with Trackable, Lockable implements Reportable
                │                 │                     │
                │                 │                     └─ promise: I provide these members
                │                 └─ copy in these mixins' code
                └─ inherit from ONE parent class
```

### `extends`: inheritance

```dart
class Device {
  final String id;
  Device(this.id);

  String status() => 'Device $id is online';
}

class Phone extends Device {
  final String owner;
  Phone(super.id, this.owner);

  @override                              // replaces the parent's method
  String status() => '${super.status()} (owner: $owner)';   // super calls the parent
}

void main() {
  Device d = Phone('NOX-12', 'Hassan');  // a Phone IS a Device
  print(d.status());                     // uses Phone's version: polymorphism
}
```

A class can `extends` only one class. Every class ultimately extends `Object`.

### Abstract classes

An **abstract class** cannot be instantiated. It can declare methods without bodies that subclasses must implement.

```dart
abstract class NotificationChannel {
  Future<void> send(String userId, String message);   // abstract: no body

  // A concrete method shared by every subclass
  Future<void> sendMany(List<String> userIds, String message) async {
    for (final id in userIds) {
      await send(id, message);
    }
  }
}

class PushChannel extends NotificationChannel {
  @override
  Future<void> send(String userId, String message) async =>
      print('FCM push to $userId: $message');
}

class SmsChannel extends NotificationChannel {
  @override
  Future<void> send(String userId, String message) async => print('SMS to $userId: $message');
}

Future<void> main() async {
  final List<NotificationChannel> channels = [PushChannel(), SmsChannel()];
  for (final c in channels) {
    await c.sendMany(['u1', 'u2'], 'O- needed urgently');
  }
}
```

### `implements`: implicit interfaces

Dart has no `interface` keyword in the TypeScript sense. Instead, **every class defines an implicit interface**: the set of its public members. Any class can `implements` any other class, which means "I promise to provide all those members myself". Nothing is inherited.

```dart
abstract class DonorRepository {
  Future<List<String>> nearby(String bloodGroup, double radiusKm);
}

// The real implementation calls the NestJS API (Chapter 20 uses Dio for this)
class ApiDonorRepository implements DonorRepository {
  @override
  Future<List<String>> nearby(String bloodGroup, double radiusKm) async {
    return ['from API'];
  }
}

// A fake for tests implements the same interface
class FakeDonorRepository implements DonorRepository {
  @override
  Future<List<String>> nearby(String bloodGroup, double radiusKm) async => ['Ali', 'Sara'];
}
```

> **Difference:** **`extends` vs `implements`.** `extends` **inherits** the parent's code: you get its fields and method bodies for free and may override some. You can extend only one class. `implements` **inherits nothing**: you promise to write every member of the interface yourself, and you can implement many interfaces. Use `extends` to share code in a true "is-a" relationship; use `implements` (usually against an abstract class) to define a contract, such as a repository with a real and a fake version.

### Mixins: `with`

A **mixin** is a bundle of fields and methods that can be added to many unrelated classes without inheritance. It solves the problem "several classes need the same ability, but they have different parents".

```dart
mixin Trackable {
  final List<String> _history = [];

  void moveTo(double lat, double lng) {
    _history.add('$lat,$lng');
    onMoved(lat, lng);                   // a hook the class may customise
  }

  void onMoved(double lat, double lng) {}
  List<String> get history => List.unmodifiable(_history);
}

mixin Lockable {
  bool _locked = false;
  bool get isLocked => _locked;
  void lock() => _locked = true;
  void unlock() => _locked = false;
}

// `on Device` restricts this mixin to subclasses of Device,
// so it can safely use Device's members such as `id`
mixin Alerting on Device {
  void raiseAlert(String reason) => print('ALERT from $id: $reason');
}

class Device {
  final String id;
  Device(this.id);
}

class TrackedPhone extends Device with Trackable, Lockable, Alerting {
  TrackedPhone(super.id);

  @override
  void onMoved(double lat, double lng) {
    if (isLocked) raiseAlert('moved while locked to $lat,$lng');
  }
}

void main() {
  final phone = TrackedPhone('NOX-88')..lock();
  phone.moveTo(31.52, 74.35);            // ALERT from NOX-88: moved while locked ...
  print(phone.history);
}
```

When several mixins define the same method, the **last one listed wins** (mixins are applied from left to right, each on top of the previous one). This ordering is called **linearisation**.

You can also declare a `mixin class`, which can be used both as a normal class (with `extends` or instantiation) and as a mixin (with `with`).

> **Real-world example:** In Flutter you meet mixins on your first animated screen: `class _PulseState extends State<Pulse> with SingleTickerProviderStateMixin`. The mixin adds the ability to create an animation ticker to your `State` class without changing its parent. In **NOX**, the device model mixes in `Trackable` and `Lockable` so both phones and tablets get GPS history and remote lock/unlock without a deep class hierarchy.

> **Difference:** **mixin vs abstract class vs interface.** A **mixin** adds reusable **code** to many classes, and a class can use several (`with A, B`). An **abstract class** is a parent that shares code and leaves some methods for subclasses, and a class can extend only one. An **interface** (any class used with `implements`) is a pure **contract** with no shared code. Ask: "do I want to share code across unrelated classes?" (mixin), "is this a family of related types with a common base?" (abstract class), or "do I just need a contract I can fake in tests?" (interface).

> **Common mistake:** Building deep inheritance chains such as `Widget → BaseScreen → AuthScreen → DonorScreen → DonorDetailScreen`. A change in the middle breaks everything below it. Prefer **composition**: small classes that hold other objects, plus mixins for shared abilities (Chapter 5 explains composition over inheritance). Flutter itself is built this way: you compose widgets rather than subclassing them.

> **In one line:** `extends` inherits code from one parent, `implements` promises to fulfil a contract, and `with` mixes reusable code into many classes.

## 18.13 Extension methods and extension types

### Extension methods

An **extension** adds methods, getters and operators to an existing type, even one you do not own, such as `String`, `DateTime` or a Flutter class. The original class is not changed; the extension is resolved at compile time from the static type.

```dart
extension BloodGroupString on String {
  bool get isValidBloodGroup =>
      const {'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'}.contains(this);

  String get capitalised => isEmpty ? this : this[0].toUpperCase() + substring(1);
}

extension DonationDates on DateTime {
  static const cooldownDays = 90;      // BloodBridge's 90-day rule

  DateTime get nextEligibleDate => add(const Duration(days: cooldownDays));
  bool get isInCooldown => DateTime.now().isBefore(nextEligibleDate);
}

extension SafeList<T> on List<T> {
  T? at(int index) => (index >= 0 && index < length) ? this[index] : null;
}

void main() {
  print('O-'.isValidBloodGroup);                  // true
  print('karachi'.capitalised);                   // Karachi
  final last = DateTime(2026, 9, 1);
  print(last.nextEligibleDate);                   // 2026-11-30 00:00:00.000
  print([1, 2, 3].at(10));                        // null instead of RangeError
}
```

To use an extension in another file, import the file where it is declared. Extensions do not work on `dynamic` values, because the compiler needs to know the static type.

> **Real-world example:** Flutter projects commonly add `extension ContextX on BuildContext { ThemeData get theme => Theme.of(this); }` so widgets can write `context.theme.colorScheme.primary`. In **BloodBridge**, the 90-day cooldown lives in one `DateTime` extension used by the profile screen, the request matcher and the reminder notification, so the rule is defined once.

> **Difference:** **extension method vs subclass vs utility function.** A **subclass** creates a new type, and only objects created from it get the new methods. A **utility function** (`isValidBloodGroup(s)`) works on any value but reads backwards. An **extension** makes the new method appear on every value of the existing type (`s.isValidBloodGroup`) without creating a new type, and cannot add fields or override existing members. Use extensions for small conveniences on types you do not own.

### Extension types

An **extension type** (Dart 3.3) wraps an existing type in a new compile-time type with **zero run-time cost**. At run time it is just the underlying value; at compile time it is a different type, so you cannot mix it up by accident.

```dart
extension type DonorId(String value) {
  // You can add members, and even validation in a named constructor
  DonorId.parse(String raw) : value = raw.trim() {
    if (!value.startsWith('d_')) throw FormatException('Not a donor id: $raw');
  }
}

extension type RequestId(String value) {}

void assignDonor(DonorId donor, RequestId request) =>
    print('Assign ${donor.value} to ${request.value}');

void main() {
  final donor = DonorId.parse(' d_42 ');
  final request = RequestId('r_9');
  assignDonor(donor, request);
  // assignDonor(request, donor);     // compile error: arguments in the wrong order
}
```

> **Note:** Extension types are a compile-time feature only. At run time, `donor is String` is `true`, and a cast can get around them. Use them to prevent mistakes, not as a security boundary. They are also how Dart's modern JavaScript interop (`dart:js_interop`) models JavaScript objects.

## 18.14 Enums

### Simple enums

An **enum** is a type with a fixed set of named values.

```dart
enum Urgency { low, normal, high, critical }

void main() {
  const u = Urgency.high;
  print(u);                       // Urgency.high
  print(u.name);                  // high
  print(u.index);                 // 2
  print(Urgency.values);          // all values in order
  print(Urgency.values.byName('critical'));   // parse from a string (throws if unknown)
  print(u.index > Urgency.normal.index);      // compare by position
}
```

### Enhanced enums

Since Dart 2.17, enums can have fields, constructors, methods and can implement interfaces. They are **enhanced enums**.

```dart
enum BloodGroup {
  aPos('A+'),
  aNeg('A-'),
  bPos('B+'),
  bNeg('B-'),
  abPos('AB+'),
  abNeg('AB-'),
  oPos('O+'),
  oNeg('O-');                      // a semicolon ends the value list

  const BloodGroup(this.label);    // enum constructors must be const
  final String label;

  bool get isRhNegative => label.endsWith('-');

  // Which groups can this group RECEIVE red cells from?
  Set<BloodGroup> get canReceiveFrom => switch (this) {
        oNeg => {oNeg},
        oPos => {oPos, oNeg},
        aNeg => {aNeg, oNeg},
        aPos => {aPos, aNeg, oPos, oNeg},
        bNeg => {bNeg, oNeg},
        bPos => {bPos, bNeg, oPos, oNeg},
        abNeg => {abNeg, aNeg, bNeg, oNeg},
        abPos => BloodGroup.values.toSet(),     // universal recipient
      };

  static BloodGroup fromLabel(String label) =>
      values.firstWhere((g) => g.label == label,
          orElse: () => throw FormatException('Unknown blood group: $label'));
}

void main() {
  final patient = BloodGroup.fromLabel('B+');
  print(patient.canReceiveFrom.map((g) => g.label));   // (B+, B-, O+, O-)
  print(BloodGroup.oNeg.isRhNegative);                 // true
}
```

Notice the `switch` inside `canReceiveFrom` has no `_` default. Because the switch covers every enum value, the compiler knows it is **exhaustive**. If you add a new enum value later, every such switch becomes a compile error until you handle it. That is exactly what you want.

> **Tip:** Since Dart 3.10, **dot shorthands** let you leave out the type name when the type is known from context: `BloodGroup g = .oNeg;` or `switch (g) { .oNeg => ... }`. Flutter code uses this too: `mainAxisAlignment: .center`. If your project's SDK constraint is older, write the full `BloodGroup.oNeg`.

> **Difference:** **Dart enums vs TypeScript enums and union literals.** TypeScript enums are objects at run time with some odd behaviours (numeric enums allow any number), which is why many TypeScript developers prefer `'low' | 'high'` literal unions (Chapter 15, TypeScript). Dart enums are real, closed types: you cannot create a new value at run time, they can carry data and methods, and `switch` on them is checked for exhaustiveness. Use Dart enums freely.

> **Common mistake:** Storing an enum's `index` in the database or sending it to the API. If someone reorders or inserts a value, every stored number now means something else. Store and send the **name** or a stable label (`'O-'`), and parse it back with `values.byName` or a `fromLabel` method.

## 18.15 Generics

**Generics** let you write a class or function once and use it with many types, while keeping full type checking. `List<String>` is a generic class with the type argument `String`.

```dart
// A generic result wrapper for API calls
class ApiResponse<T> {
  final T? data;
  final String? error;
  const ApiResponse.success(T this.data) : error = null;
  const ApiResponse.failure(String this.error) : data = null;

  bool get isSuccess => error == null;
}

// A generic function: T is inferred from the argument
T firstOrDefault<T>(List<T> items, T fallback) => items.isEmpty ? fallback : items.first;

// A bounded type parameter: T must be a num (int or double)
T maxOf<T extends num>(List<T> values) => values.reduce((a, b) => a > b ? a : b);

// A generic repository interface (used with Riverpod in Chapter 20)
abstract class Repository<T, Id> {
  Future<T?> findById(Id id);
  Future<List<T>> findAll();
  Future<void> save(T item);
}

void main() {
  const ok = ApiResponse.success(42);
  const fail = ApiResponse<int>.failure('Network error');
  print('${ok.data} ${fail.error} ${fail.isSuccess}');

  print(firstOrDefault(<String>[], 'none'));   // none
  print(maxOf([3, 9, 4]));                     // 9
  print(maxOf([2.5, 1.5]));                    // 2.5
  // maxOf(['a', 'b']);                        // compile error: String is not a num
}
```

### Generics are reified

In Dart, type arguments are kept at **run time** (they are **reified**). In TypeScript they are erased when compiled to JavaScript.

```dart
void main() {
  final names = <String>['a'];
  print(names is List<String>);   // true
  print(names is List<int>);      // false: Dart knows the element type at run time

  final List<Object> objects = names;   // allowed (lists are covariant) ...
  // objects.add(1);                    // ... but this throws a TypeError at run time
}
```

> **Difference:** **Dart reified generics vs TypeScript erased generics.** In TypeScript, `List<string>` exists only while compiling; at run time an array is just an array and you cannot check `x instanceof Array<string>`. In Dart, the type argument travels with the object, so `x is List<String>` works and a wrongly typed `add` fails immediately at run time. This is why `jsonDecode` gives you `List<dynamic>`, and `as List<String>` on it throws: you must convert with `.cast<String>()` or `List<String>.from(...)`, or better, map each element to a model.

```dart
import 'dart:convert';

void main() {
  final decoded = jsonDecode('["O+", "A-"]') as List<dynamic>;
  // final bad = decoded as List<String>;      // TypeError at run time
  final groups = decoded.cast<String>();       // a typed view, checked on access
  final safe = List<String>.from(decoded);     // a new typed list, checked now
  print('$groups $safe');
}
```

> **In one line:** Generics give you reusable, type-safe code, and in Dart the type arguments really exist at run time.

> **From the past:** When Java added generics in Java 5 in 2004, its designers had to keep old compiled code working on the same virtual machine. They chose **type erasure**: the compiler checks `List<String>`, then removes the type argument, so at run time every list is just a `List`. This kept old code compatible, but it means Java cannot check `x instanceof List<String>` and cannot create a `new T()` inside a generic class. Later languages learned from this. C# kept its type arguments at run time, and Dart did the same with reified generics. The lesson for you: a language design choice made for compatibility can limit programmers for decades. In Dart you can rely on `is List<int>` working, which is something many Java developers have to unlearn.

## 18.16 Records and patterns

Dart 3 added two features that work together: **records**, for grouping values without writing a class, and **patterns**, for checking the shape of a value and pulling it apart in one step.

### Records

A **record** is an anonymous, immutable, fixed-size group of values. It can have positional fields, named fields, or both.

```dart
// Return two values from a function without a class
(double, double) midpoint(double lat1, double lng1, double lat2, double lng2) =>
    ((lat1 + lat2) / 2, (lng1 + lng2) / 2);

// Named fields make the meaning clear
({int matched, int notified}) notifyDonors(List<String> ids) =>
    (matched: ids.length, notified: ids.length - 1);

void main() {
  final mid = midpoint(31.5, 74.3, 31.6, 74.4);
  print(mid.$1);                         // positional fields: $1, $2, ...
  print(mid.$2);

  final result = notifyDonors(['a', 'b', 'c']);
  print(result.matched);                 // named fields by name
  print(result);                         // (matched: 3, notified: 2)

  // Records have value equality built in
  print((1, 'a') == (1, 'a'));           // true

  // A record type annotation
  ({double lat, double lng}) home = (lat: 31.52, lng: 74.35);
  print(home.lat);
}
```

> **Difference:** **record vs class vs Map.** A **record** is perfect for a small, short-lived group of values, such as a function returning two things; it has value equality and type checking but no methods and no name. A **class** is for a concept your app talks about (a `Donor`), with methods, validation, `fromJson` and documentation. A **`Map<String, dynamic>`** is for data whose shape you do not know at compile time, such as raw JSON, and loses type safety. When a record starts appearing in many files, turn it into a class.

### Destructuring with patterns

A **pattern** describes the shape of a value. When a value matches, the pattern can **bind** parts of it to new variables.

```dart
void main() {
  // Destructure a record
  final (lat, lng) = (31.52, 74.35);
  print('$lat $lng');

  // Named fields: `:lat` is short for `lat: lat`
  final (:matched, :notified) = (matched: 5, notified: 4);
  print('$matched $notified');

  // Swap two variables without a temporary
  var a = 1, b = 2;
  (a, b) = (b, a);
  print('$a $b');                        // 2 1

  // Destructure a list; `...` collects the rest; `_` ignores a value
  final [first, _, ...rest] = ['O+', 'A+', 'B+', 'AB+'];
  print('$first $rest');                 // O+ [B+, AB+]

  // Destructure a map
  final {'name': name, 'group': group} = {'name': 'Iqra', 'group': 'O-'};
  print('$name $group');
}
```

### Patterns in `switch` and `if-case`

This is where patterns pay for themselves: **validating JSON**, handling several shapes of data, and branching on types.

```dart
String describe(Object? value) => switch (value) {
      null => 'nothing',
      int n when n < 0 => 'negative number',   // `when` adds a guard condition
      int() || double() => 'a number',        // object patterns check the type
      String(isEmpty: true) => 'empty text',   // check a getter's value
      String s => 'text "$s"',
      [] => 'empty list',
      [final only] => 'one item: $only',
      [_, _, ...] => 'a list of two or more',
      (double lat, double lng) => 'a point at $lat,$lng',
      {'error': String message} => 'error: $message',
      _ => 'something else',
    };

void main() {
  for (final v in [null, -3, 4.5, '', 'hi', [], [7], [1, 2, 3], (31.5, 74.3), {'error': 'x'}]) {
    print(describe(v));
  }
}
```

The `if-case` form tests one pattern and binds variables only inside the `if`:

```dart
import 'dart:convert';

class Donor {
  final String name;
  final String bloodGroup;
  final double? distanceKm;
  Donor(this.name, this.bloodGroup, this.distanceKm);
}

// Validate and parse untrusted JSON in one readable step
Donor? parseDonor(String body) {
  final json = jsonDecode(body);
  if (json case {
    'name': String name,
    'bloodGroup': String group,
    'distanceKm': num? distance,      // nullable: missing or null are both fine
  }) {
    return Donor(name, group, distance?.toDouble());
  }
  return null;                        // shape did not match
}

void main() {
  print(parseDonor('{"name":"Ali","bloodGroup":"O+","distanceKm":4}')?.name);   // Ali
  print(parseDonor('{"name":42}'));                                             // null

  final String? phone = '0300-1234567';
  if (phone case final p?) {          // `p?` is a null-check pattern: matches if not null
    print('Calling $p');
  }
}
```

> **Note:** A map pattern matches if the listed keys exist with matching values; extra keys are allowed. When a key is missing, the pattern fails, unless the value pattern accepts `null` (as `num? distance` does above), because a missing key reads as `null`.

### The kinds of patterns

| Pattern | Example | Matches when |
|---|---|---|
| Constant | `'O-'`, `42`, `null` | The value equals the constant |
| Variable | `final name`, `String s` | Always (with a type test if a type is given); binds the value |
| Wildcard | `_` | Always; binds nothing |
| Relational | `>= 18`, `< 0` | The comparison is true |
| Logical or / and | `1 \|\| 2`, `> 0 && < 10` | Either / both sub-patterns match |
| Null-check | `final p?` | The value is not null (binds the non-null value) |
| Null-assert | `final p!` | Not null, otherwise throws |
| Cast | `final n as int` | Always; casts (throws if wrong) |
| Record | `(final a, final b)`, `(:lat, :lng)` | A record with the same shape |
| List | `[a, b]`, `[first, ...rest]` | A list with matching length and elements |
| Map | `{'id': int id}` | A map with those keys and matching values |
| Object | `Donor(name: final n)`, `String(isEmpty: true)` | The value has that type and those getter values |
| Parenthesised | `(1 \|\| 2) && != 3` | Groups patterns |

> **In one line:** Records group values without a class, and patterns check a value's shape and pull out its parts in a single step.

> **Looking ahead:** Since Dart 3 added records and patterns, the language has kept receiving small features that cut boilerplate, such as shorter ways to name enum values and constructors when the type is already known. Expect this direction to continue, with more features that let the compiler work out what you mean from the surrounding type. Expect code generation to be needed for fewer simple cases as the language itself grows. Older Dart code will still compile, so you will read both styles for years. What to learn now: get fluent with records, patterns and `switch` expressions, because new features build on them.

## 18.17 Sealed classes, exhaustive switch and class modifiers

### Sealed classes

A **sealed class** declares a closed family of subtypes. All direct subtypes must be in the **same library** (file), so the compiler knows the complete list. A `switch` over a sealed type is then checked for **exhaustiveness**: forget a case and the code does not compile.

```dart
// The classic use: the state of an asynchronous screen
sealed class DonorSearchState {}

class SearchIdle extends DonorSearchState {}

class SearchLoading extends DonorSearchState {}

class SearchSuccess extends DonorSearchState {
  final List<String> donors;
  SearchSuccess(this.donors);
}

class SearchFailure extends DonorSearchState {
  final String message;
  final bool canRetry;
  SearchFailure(this.message, {this.canRetry = true});
}

String render(DonorSearchState state) => switch (state) {
      SearchIdle() => 'Enter a blood group to search',
      SearchLoading() => 'Searching within 10 km...',
      SearchSuccess(donors: []) => 'No donors nearby yet',
      SearchSuccess(:final donors) => 'Found ${donors.length} donors',
      SearchFailure(:final message, canRetry: true) => '$message. Tap to retry.',
      SearchFailure(:final message) => message,
    };   // no `_` needed: the compiler knows these are all the cases

void main() {
  for (final s in [SearchIdle(), SearchLoading(), SearchSuccess(['Ali']),
                   SearchSuccess([]), SearchFailure('Offline')]) {
    print(render(s));
  }
}
```

If you add `class SearchRateLimited extends DonorSearchState {}` and forget to update `render`, the analyser reports: *"The type 'DonorSearchState' is not exhaustively matched by the switch cases since it doesn't match 'SearchRateLimited()'."* The mistake is caught before the app runs.

> **Real-world example:** In **ScamShield AI**, the FastAPI endpoint returns a verdict, and the Flutter app models it as `sealed class Verdict` with `Safe`, `Suspicious(reasons)`, `Scam(reasons, confidence)` and `AnalysisFailed(error)`. The result screen is a single `switch` expression. When a new `NeedsMoreContext` verdict was added, the compiler pointed at every screen that had to handle it.

> **Difference:** **sealed class vs abstract class vs enum.** An **enum** is a fixed set of **values**, each a single constant with the same fields. A **sealed class** is a fixed set of **types**, and each subtype can carry different data (`SearchSuccess` has donors, `SearchFailure` has a message). An **abstract class** is an open set of types: anyone, in any file, can add a subtype, so the compiler cannot check a `switch` for completeness. Use an enum for simple choices, a sealed class for "one of these shapes", and an abstract class for an extensible base.

> **Difference:** **Dart sealed classes vs TypeScript discriminated unions.** They solve the same problem (Chapter 15, TypeScript). In TypeScript, you write `type State = { kind: 'loading' } | { kind: 'success'; donors: Donor[] }` and switch on the `kind` string, with exhaustiveness checked via `never`. In Dart, each case is a real class, the type itself is the discriminator, and exhaustiveness is checked automatically, both in `switch` expressions and statements.

### Class modifiers

Dart 3 added **class modifiers** that control how a class may be used **outside its own library**. Inside the same library, there are no restrictions.

| Modifier | Can be constructed? | Can be extended outside? | Can be implemented outside? | Typical use |
|---|---|---|---|---|
| (none) | Yes | Yes | Yes | Normal classes |
| `abstract` | No | Yes | Yes | Base classes with unimplemented methods |
| `base` | Yes | Yes (subclasses must be `base`, `final` or `sealed`) | **No** | You want to guarantee your code always runs in every subtype |
| `interface` | Yes | **No** | Yes | A pure contract others implement |
| `final` | Yes | **No** | **No** | A closed class nobody can subtype |
| `sealed` | No (it is abstract) | **No** | **No** | A closed family of subtypes; exhaustive switch |
| `mixin` | No | - | Yes | Reusable code added with `with` |
| `mixin class` | Yes | Yes | Yes | Usable as a class and as a mixin |

They can be combined: `abstract interface class Repository` is a pure interface that cannot be instantiated or extended outside its library, which is the closest thing to a TypeScript `interface`.

```dart
// lib/src/repositories.dart
abstract interface class DonorRepository {     // a contract only
  Future<List<String>> nearby(String group);
}

final class DonorService {                     // nobody may subclass or fake this...
  final DonorRepository repo;                  // ...but its dependency is an interface,
  DonorService(this.repo);                     // so tests pass a fake repository
}

base class AuditedEntity {                     // subtypes must also be base/final/sealed
  final DateTime createdAt = DateTime.now();
}
```

> **Tip:** In app code you rarely need modifiers other than `sealed`, `abstract` and `abstract interface`. `base`, `final` and `interface` matter most when you publish a package and want to change it later without breaking other people's code.

> **In one line:** A `sealed` class is a closed family of types that the compiler can check in a `switch`, and the other class modifiers control who may extend or implement a class outside its library.

## 18.18 Exceptions and error handling

Dart separates two kinds of problems:

- An **`Exception`** is a problem you expect and should handle: the network is down, the JSON is invalid, the user typed letters in a phone field.
- An **`Error`** is a bug in the program: a `null` check failed, an index was out of range, an argument was invalid. You should fix the code, not catch it.

```dart
import 'dart:io';

// A custom exception for your domain
class DonorNotEligibleException implements Exception {
  final String reason;
  final DateTime? eligibleFrom;
  const DonorNotEligibleException(this.reason, {this.eligibleFrom});

  @override
  String toString() => 'DonorNotEligibleException: $reason';
}

void checkEligibility({required int age, required DateTime? lastDonation}) {
  if (age < 18) throw const DonorNotEligibleException('Must be at least 18');
  if (lastDonation != null) {
    final next = lastDonation.add(const Duration(days: 90));
    if (DateTime.now().isBefore(next)) {
      throw DonorNotEligibleException('In 90-day cooldown', eligibleFrom: next);
    }
  }
}

void main() {
  try {
    checkEligibility(age: 25, lastDonation: DateTime.now().subtract(const Duration(days: 30)));
  } on DonorNotEligibleException catch (e) {        // catch a specific type
    print('Not eligible: ${e.reason}, from ${e.eligibleFrom}');
  } on SocketException {                             // `on` without catch: type only
    print('No internet connection');
  } catch (e, stackTrace) {                          // anything else, with the stack trace
    print('Unexpected: $e\n$stackTrace');
    rethrow;                                         // pass it on unchanged
  } finally {
    print('Always runs: close dialogs, stop spinners');
  }
}
```

| Keyword | Meaning |
|---|---|
| `throw x` | Raise an exception. Any non-null object can be thrown, but throw `Exception` or `Error` subtypes. |
| `try { }` | Run code that might throw |
| `on Type` | Handle only that type |
| `catch (e)` / `catch (e, s)` | Bind the exception (and the `StackTrace`) |
| `rethrow` | Re-throw the current exception, keeping its original stack trace |
| `finally { }` | Run whether or not an exception happened |

### Common built-in exceptions and errors

| Type | Kind | When you see it |
|---|---|---|
| `FormatException` | Exception | `int.parse('abc')`, `jsonDecode('{bad')` |
| `SocketException` | Exception (`dart:io`) | No internet, server unreachable |
| `TimeoutException` | Exception (`dart:async`) | A `Future.timeout` expired |
| `TypeError` | Error | A failed cast: `json['age'] as int` when it is a string |
| `RangeError` | Error | `list[10]` on a short list |
| `StateError` | Error | `[].first`, or "Bad state: Stream has already been listened to" |
| `ArgumentError` | Error | You passed an invalid argument |
| `LateInitializationError` | Error | Reading a `late` variable before assigning it |
| `UnimplementedError` | Error | `throw UnimplementedError()` in a stub |

> **Difference:** **`Exception` vs `Error`.** An `Exception` describes a situation the program should **expect and recover from**, so catch it and show the user a message or retry. An `Error` describes a **programming mistake**; catching it hides the bug, so let it crash in development, report it to Crashlytics in production (Chapter 21), and fix the code. As a rule, never write `on Error catch` in app code.

> **Common mistake:** An empty `catch (e) {}` that swallows every failure. The screen shows nothing, the logs show nothing, and you spend hours guessing. At minimum, log the error and stack trace. Better, catch only the specific exceptions you can handle and turn them into a user-facing state (such as `SearchFailure` from section 18.17).

### Results instead of exceptions

Some teams prefer returning a value that is either a success or a failure, so the caller **must** handle both. Dart's sealed classes make this easy.

```dart
sealed class Result<T> {
  const Result();
}

final class Ok<T> extends Result<T> {
  final T value;
  const Ok(this.value);
}

final class Err<T> extends Result<T> {
  final String message;
  const Err(this.message);
}

Result<int> parseAge(String input) {
  final age = int.tryParse(input);
  if (age == null) return const Err('Age must be a number');
  if (age < 18) return const Err('Must be at least 18');
  return Ok(age);
}

void main() {
  for (final input in ['25', 'abc', '16']) {
    final message = switch (parseAge(input)) {
      Ok(:final value) => 'Age accepted: $value',
      Err(:final message) => 'Error: $message',
    };
    print(message);
  }
}
```

> **In one line:** Throw and catch `Exception`s for problems you expect, let `Error`s expose bugs, and consider sealed `Result` types when callers must handle failure.

## 18.19 Asynchronous Dart: Futures and `async`/`await`

Most interesting work in an app is **slow**: calling the NestJS API, reading a file, waiting for GPS, querying a local database. If the app stopped and waited for each of these, the screen would freeze. Dart, like JavaScript, runs your code on a **single thread** with an **event loop**, and slow operations hand back a placeholder for a value that will arrive later.

> **Analogy:** Returning to the blood bank: when you send a sample to the lab, the clerk gives you a **receipt** (a `Future`) and immediately serves the next person. When the result is ready, your name is called and you collect it. Nobody stands frozen at the counter. `await` means "I will wait for my receipt to be called before I continue *this* task", while the clerk keeps serving everyone else.

### What a `Future` is

A **`Future<T>`** represents a value of type `T` (or an error) that will be available at some point. A future is either **uncompleted**, or **completed with a value**, or **completed with an error**.

```dart
Future<String> fetchDonorName(int id) {
  // Simulate a network call that takes one second
  return Future.delayed(const Duration(seconds: 1), () => 'Donor #$id');
}

void main() {
  print('1. Start');
  fetchDonorName(7).then((name) => print('3. Got $name'));   // register a callback
  print('2. This prints before the name arrives');
}
```

### `async` and `await`

`async` marks a function that returns a `Future`; inside it, `await` pauses **that function** until a future completes, without blocking the thread.

```dart
import 'dart:async';

Future<String> fetchDonorName(int id) async {
  await Future.delayed(const Duration(milliseconds: 500));
  if (id <= 0) throw ArgumentError('Invalid id');
  return 'Donor #$id';                       // wrapped in a Future automatically
}

Future<int> fetchUnitsInStock(String group) async {
  await Future.delayed(const Duration(milliseconds: 300));
  return 12;
}

Future<void> main() async {
  // Sequential: the second call starts after the first finishes (about 0.8 s)
  final name = await fetchDonorName(7);
  final units = await fetchUnitsInStock('O+');
  print('$name, $units units');

  // Parallel: start both, then wait for both (about 0.5 s)
  final (n, u) = await (fetchDonorName(8), fetchUnitsInStock('A-')).wait;   // records + wait
  print('$n, $u units');

  final names = await Future.wait([fetchDonorName(1), fetchDonorName(2)]);   // a list
  print(names);

  // Errors: a rejected future throws at the await, so normal try/catch works
  try {
    await fetchDonorName(0);
  } on ArgumentError catch (e) {
    print('Failed: ${e.message}');
  }

  // Timeouts: never wait forever for the network
  try {
    final slow = Future.delayed(const Duration(seconds: 5), () => 'late');
    print(await slow.timeout(const Duration(seconds: 1)));
  } on TimeoutException {
    print('Request timed out');
  }
}
```

> **Difference:** **sequential `await` vs `Future.wait`.** Two `await`s in a row run one after the other: total time is the **sum**. Starting both futures first and then waiting for them together (`Future.wait([...])` or `(a, b).wait` with records) runs them at the same time: total time is the **longest one**. When a screen needs the donor's profile and their donation history, and neither depends on the other, load them together.

> **Difference:** **Dart `Future` vs JavaScript `Promise`.** They are the same idea with different names (Chapter 4, Programming Fundamentals). `then` and `catchError` match `then` and `catch`; `Future.wait` matches `Promise.all`; `Future.any` matches `Promise.any`; `Future.value(x)` matches `Promise.resolve(x)`. A Dart `async` function returns `Future<T>`, a TypeScript one returns `Promise<T>`. One difference: an unhandled error in a Dart future is reported to the current **zone** (Flutter sends it to `PlatformDispatcher.instance.onError`), not to an `unhandledrejection` event.

> **Common mistake:** Forgetting `await`. `saveDonor(d); Navigator.pop(context);` closes the screen before the save finishes, and if the save fails nobody hears about it. The `unawaited_futures` lint (enabled in many lint sets, and easy to add in `analysis_options.yaml`) warns you. When you really want "fire and forget", wrap it in `unawaited(...)` from `dart:async` so the intent is visible.

### The event loop: microtasks and events

Dart's event loop has **two queues**. Recall the JavaScript event loop from Chapter 14 (JavaScript in Depth); Dart works the same way.

```text
           ┌──────────────────────────────┐
           │  run main() to the end        │
           └──────────────┬───────────────┘
                          ▼
     ┌─────────── is the MICROTASK queue empty? ◄──────────┐
     │ no                          │ yes                    │
     ▼                             ▼                        │
 run ONE microtask         is the EVENT queue empty?        │
 (scheduleMicrotask,         │ no               │ yes       │
  completed futures'         ▼                  ▼           │
  then callbacks)      run ONE event      wait for I/O,     │
     │                 (timer, I/O,       timers, taps      │
     │                  tap, frame)            │            │
     └─────────────────────┴───────────────────┴────────────┘
```

- The **microtask queue** holds very short jobs scheduled by the Dart code itself, such as continuations after a completed future. It is always emptied first.
- The **event queue** holds work from outside: timers, I/O results, user taps, and in Flutter, frame callbacks.

```dart
import 'dart:async';

void main() {
  print('1 main start');
  Timer.run(() => print('5 event: timer'));                 // event queue
  Future(() => print('6 event: Future()'));                 // event queue
  scheduleMicrotask(() => print('3 microtask'));            // microtask queue
  Future.microtask(() => print('4 microtask via Future'));  // microtask queue
  print('2 main end');
}
// Output order: 1, 2, 3, 4, 5, 6
```

> **Key idea:** Dart is single-threaded per isolate. `async` code does not run in parallel; it **takes turns**. While one piece of synchronous code runs, nothing else can: not a tap, not a frame. A long synchronous loop (parsing a 20 MB JSON file, resizing an image) freezes a Flutter app no matter how many `async` keywords surround it. For that, you need an isolate (section 18.21).

### `Completer`: turning callbacks into futures

Some older APIs report results through callbacks. A **`Completer`** lets you create a future and complete it yourself.

```dart
import 'dart:async';

// A pretend callback-based SDK
void legacyGetLocation(void Function(double, double) onSuccess, void Function(String) onError) {
  Timer(const Duration(milliseconds: 200), () => onSuccess(31.52, 74.35));
}

Future<(double, double)> getLocation() {
  final completer = Completer<(double, double)>();
  legacyGetLocation(
    (lat, lng) => completer.complete((lat, lng)),
    (message) => completer.completeError(Exception(message)),
  );
  return completer.future;
}

Future<void> main() async {
  final (lat, lng) = await getLocation();
  print('At $lat, $lng');
}
```

> **In one line:** A `Future` is a receipt for a value that arrives later, `await` pauses only the current function, and the single-threaded event loop runs microtasks before events.

## 18.20 Streams

A `Future` gives you **one** value later. A **`Stream<T>`** gives you **many** values over time, followed by an optional "done" signal. Location updates, Socket.IO messages, a download's progress, Firebase auth state changes and button taps are all streams.

> **Analogy:** If a `Future` is one lab result, a `Stream` is the heart-rate monitor next to the bed: it keeps producing readings until someone switches it off, and anyone watching the screen sees each new reading as it arrives.

### Listening to a stream

```dart
import 'dart:async';

Future<void> main() async {
  // A stream that emits 0, 1, 2, ... every 300 ms, stopping after 5 values
  final ticks = Stream.periodic(const Duration(milliseconds: 300), (i) => i).take(5);

  // Option 1: await for — reads like a loop; waits until the stream is done
  await for (final t in ticks) {
    print('tick $t');
  }

  // Option 2: listen — returns a subscription you can pause or cancel
  final sub = Stream.periodic(const Duration(milliseconds: 100), (i) => i).listen(
    (value) => print('value $value'),
    onError: (Object e) => print('error $e'),
    onDone: () => print('done'),
    cancelOnError: false,
  );
  await Future.delayed(const Duration(milliseconds: 350));
  await sub.cancel();             // ALWAYS cancel subscriptions you no longer need
  print('cancelled');
}
```

### Transforming streams

Streams have the same functional methods as iterables, but they work on values as they arrive.

```dart
Future<void> main() async {
  final readings = Stream.fromIterable([12.0, 55.5, 7.2, 88.1, 91.0]);   // speeds in km/h

  final alerts = readings
      .where((speed) => speed > 80)                 // keep only overspeeding
      .map((speed) => 'Overspeed: ${speed.toStringAsFixed(0)} km/h')
      .distinct();                                  // skip repeated identical values

  await alerts.forEach(print);

  final total = await Stream.fromIterable([1, 2, 3]).fold<int>(0, (a, b) => a + b);
  print(total);                                     // 6
  print(await Stream.fromIterable(['a', 'b']).toList());
  print(await Stream.fromIterable([5, 6]).first);
}
```

### Single-subscription vs broadcast streams

```dart
import 'dart:async';

void main() {
  final single = Stream.fromIterable([1, 2, 3]);
  single.listen(print);
  // single.listen(print);       // StateError: Stream has already been listened to

  final broadcast = Stream.fromIterable([1, 2, 3]).asBroadcastStream();
  broadcast.listen((v) => print('A got $v'));
  broadcast.listen((v) => print('B got $v'));
}
```

> **Difference:** **single-subscription vs broadcast stream.** A **single-subscription** stream allows exactly **one** listener and buffers events until it starts listening, like a file being read or an HTTP response body: the data must not be lost. A **broadcast** stream allows **many** listeners, and each one only sees events emitted **after** it subscribed, like a radio station. Use broadcast for app-wide events (connection status, socket messages) that several screens watch.

### `StreamController`: making your own stream

A **`StreamController`** gives you a sink to add events into and a stream to listen to.

```dart
import 'dart:async';

class LocationTracker {
  // .broadcast() so both the map and the status bar can listen
  final _controller = StreamController<({double lat, double lng})>.broadcast();

  Stream<({double lat, double lng})> get locations => _controller.stream;  // read side

  void report(double lat, double lng) {
    if (_controller.isClosed) return;
    _controller.add((lat: lat, lng: lng));          // write side
  }

  void fail(Object error) => _controller.addError(error);

  Future<void> dispose() => _controller.close();     // sends "done" to listeners
}

Future<void> main() async {
  final tracker = LocationTracker();
  final sub = tracker.locations.listen(
    (p) => print('Map: move marker to ${p.lat}, ${p.lng}'),
    onError: (Object e) => print('Map: $e'),
  );

  tracker.report(31.52, 74.35);
  tracker.report(31.53, 74.36);
  tracker.fail(Exception('GPS signal lost'));
  await Future.delayed(Duration.zero);               // let events be delivered
  await sub.cancel();
  await tracker.dispose();
}
```

### Generator functions: `async*` and `yield`

A **generator** produces values lazily. A synchronous generator (`sync*`) returns an `Iterable`; an asynchronous generator (`async*`) returns a `Stream`.

```dart
// sync*: an Iterable, computed on demand
Iterable<DateTime> reminderDates(DateTime lastDonation) sync* {
  var next = lastDonation.add(const Duration(days: 90));
  for (var i = 0; i < 3; i++) {
    yield next;                                    // hand out one value, then pause
    next = next.add(const Duration(days: 90));
  }
}

// async*: a Stream; can await inside
Stream<int> countdown(int from) async* {
  for (var i = from; i >= 0; i--) {
    await Future.delayed(const Duration(milliseconds: 200));
    yield i;
  }
}

// yield* forwards every value of another stream
Stream<String> pollRequestStatus(String id) async* {
  yield 'pending';
  await Future.delayed(const Duration(milliseconds: 200));
  yield* Stream.fromIterable(['matched', 'donor on the way', 'completed']);
}

Future<void> main() async {
  print(reminderDates(DateTime(2026, 1, 1)).toList());
  await for (final n in countdown(3)) {
    print('Retrying in $n...');
  }
  await pollRequestStatus('r_1').forEach(print);
}
```

> **Real-world example:** In **NOX**, the Flutter app combines three streams: the `geolocator` position stream (Chapter 21), the Socket.IO connection status, and incoming lock/unlock commands from the server (Chapter 25). A small service exposes `Stream<DeviceStatus>` built with an `async*` generator, and the UI listens through Riverpod's `StreamProvider` (Chapter 20). Every subscription is cancelled in `dispose`, so the GPS does not keep running after the user leaves the screen.

> **Common mistake:** Never cancelling subscriptions or closing controllers. The listener keeps running after the screen is gone, calls `setState` on a disposed widget ("setState() called after dispose()"), drains the battery, and leaks memory. Keep each `StreamSubscription` in a field and call `cancel()` in `dispose()`; close every `StreamController` you create.

> **Difference:** **`Future` vs `Stream` vs `Iterable`.** An **`Iterable`** gives many values **now**, synchronously, when you pull them. A **`Future`** gives **one** value **later**. A **`Stream`** gives **many** values **later**, pushed to you as they happen. Their generator keywords follow the same pattern: `sync*` for `Iterable`, `async` for `Future`, `async*` for `Stream`.

> **In one line:** A `Stream` delivers many values over time; listen with `await for` or `listen`, build one with a `StreamController` or `async*`, and always cancel what you subscribe to.

## 18.21 Isolates: real parallelism

An **isolate** is Dart's unit of concurrency: an independent worker with **its own memory** and its own event loop. Isolates do not share variables. They communicate only by sending **messages**. Because memory is never shared, there are no locks and no data races.

```text
      Main isolate                         Worker isolate
  (UI, event loop, frames)              (own memory, own loop)
 ┌────────────────────────┐            ┌────────────────────────┐
 │ Flutter builds frames  │  message   │ parse 20 MB JSON       │
 │ handles taps           │ ─────────► │ compress an image      │
 │ stays at 60/120 fps    │ ◄───────── │ score 50,000 donors    │
 └────────────────────────┘   result   └────────────────────────┘
```

### `Isolate.run`: the easy way

`Isolate.run` (Dart 2.19+) starts an isolate, runs one function in it, returns the result as a `Future`, and shuts the isolate down.

```dart
import 'dart:convert';
import 'dart:isolate';

// Must be a top-level or static function, or a closure that captures only sendable values
List<Map<String, dynamic>> parseDonors(String body) =>
    (jsonDecode(body) as List).cast<Map<String, dynamic>>();

Future<void> main() async {
  final body = jsonEncode(List.generate(200000, (i) => {'id': i, 'group': 'O+'}));

  final watch = Stopwatch()..start();
  final donors = await Isolate.run(() => parseDonors(body));   // heavy work off the main isolate
  print('Parsed ${donors.length} donors in ${watch.elapsedMilliseconds} ms');
}
```

In Flutter, `compute(parseDonors, body)` from `package:flutter/foundation.dart` does the same thing, and on the web (where real isolates are not available) it runs the function on the main thread instead.

### Long-lived isolates with ports

For a worker that keeps running and receives many jobs, you use `Isolate.spawn` with a `ReceivePort` and `SendPort`.

```dart
import 'dart:isolate';

// The worker: receives numbers, sends back their squares
void worker(SendPort mainSendPort) {
  final inbox = ReceivePort();
  mainSendPort.send(inbox.sendPort);           // 1. tell main how to reach us
  inbox.listen((message) {
    if (message == null) {                     // null = shut down
      inbox.close();
      return;
    }
    mainSendPort.send((message as int) * message);
  });
}

Future<void> main() async {
  final fromWorker = ReceivePort();
  await Isolate.spawn(worker, fromWorker.sendPort);

  final messages = fromWorker.asBroadcastStream();
  final toWorker = await messages.first as SendPort;   // 2. receive the worker's port

  for (final n in [2, 3, 4]) {
    toWorker.send(n);
    print(await messages.first);               // 4, 9, 16
  }
  toWorker.send(null);
  fromWorker.close();
}
```

> **Difference:** **`async` vs isolate.** `async`/`await` is **concurrency on one thread**: the work takes turns, which is perfect for waiting on I/O such as HTTP calls, because waiting costs no CPU. An **isolate** is **parallelism**: the work runs at the same time on another CPU core, which you need for heavy **computation** such as parsing huge JSON, encrypting files or image processing. Making a CPU-heavy function `async` does not stop it freezing the UI; moving it to an isolate does.

> **Difference:** **Dart isolates vs threads in other languages.** Threads in Java or C# share memory, so two threads can change the same object at once, which needs locks and causes race conditions. Dart isolates share nothing; data is copied (or moved, for some types) between them in messages. The closest equivalent in JavaScript is a Web Worker, and in Node.js `worker_threads` (Chapter 22, Node.js and Express).

> **Tip:** Do not reach for isolates first. Starting one costs a few milliseconds, and copying a large message costs time too. Profile first with Flutter DevTools (Chapter 19): if a frame takes longer than 16 ms because of your own Dart computation, move that computation to `Isolate.run`.

> **In one line:** Isolates are independent workers with separate memory that talk through messages, and `Isolate.run` is the simple way to move heavy computation off the UI.

> **From the past:** The idea behind isolates is older than Dart. In 1986 Joe Armstrong and colleagues at the Swedish telecom company **Ericsson** began work on **Erlang**, a language for telephone switches that had to keep running for years. Erlang runs many small processes that share no memory and talk only by sending messages. If one process crashes, it cannot corrupt another one's data. This design made Erlang famous for reliable systems. Dart isolates follow the same rule: no shared memory, only messages. The lesson for you: sharing memory between threads is the source of most concurrency bugs, and a design that forbids it removes whole families of problems, at the cost of copying data between workers.

> **Looking ahead:** Phones now have many CPU cores, and isolates that copy every message can be slow for very large data. The Dart team has published proposals for letting isolates share some memory in controlled ways, mainly to make it easier to call native libraries that use their own threads. Expect any such feature to arrive carefully and to stay an advanced tool, because it brings back some of the risks that isolates were designed to avoid. Expect `Isolate.run` to remain the everyday way to move work off the main isolate. What to learn now: learn to measure when work is heavy enough to need an isolate, and design your data so it is cheap to send.

## 18.22 Libraries, imports and packages

### Every file is a library

In Dart, every `.dart` file is a **library**. Privacy (`_name`) works at library level. You import other libraries with `import`.

```dart
import 'dart:math';                              // core library from the SDK
import 'dart:convert' show jsonDecode, jsonEncode; // import only some names
import 'dart:io' hide File;                       // import everything except File
import 'package:http/http.dart' as http;          // a package, with a prefix
import 'package:bloodbridge_rules/src/rules.dart';  // your own package's file
import '../models/donor.dart';                    // a relative import inside lib/

Future<void> main() async {
  print(sqrt(16));
  final res = await http.get(Uri.parse('https://example.com'));
  print(res.statusCode);
}
```

| Import form | Meaning |
|---|---|
| `import 'dart:async';` | An SDK core library (`dart:core` is imported automatically) |
| `import 'package:name/file.dart';` | A file in `lib/` of package `name` (yours or a dependency) |
| `import 'relative/path.dart';` | A file relative to this one |
| `... as p` | Prefix: use `p.get(...)`; avoids name clashes |
| `... show a, b` / `... hide c` | Import only some names / all but some names |
| `import ... deferred as x` | Load later with `await x.loadLibrary()` (web code splitting) |

> **Common mistake:** Importing the same file in two ways, once as `package:bloodbridge/models/donor.dart` and once as `../models/donor.dart` from a file in `bin/` or `test/`. Dart may treat these as two different libraries, so a `Donor` from one is not a `Donor` from the other, and you get puzzling errors such as "A value of type 'Donor' can't be assigned to a variable of type 'Donor'". Inside `lib/`, be consistent; from `test/` and `bin/`, always use `package:` imports.

### Public API: `lib/` and `lib/src/`

```text
lib/
├── bloodbridge_rules.dart     the public entry point: exports what users may use
└── src/                       implementation details (private by convention)
    ├── eligibility.dart
    ├── compatibility.dart
    └── models/
        └── donor.dart
```

```dart
// lib/bloodbridge_rules.dart
library;                       // optional: marks this file as the library's main file

export 'src/eligibility.dart';                 // re-export: users import ONE file
export 'src/compatibility.dart' show canReceive;
export 'src/models/donor.dart';
```

Users then write `import 'package:bloodbridge_rules/bloodbridge_rules.dart';` and get everything you exported, without knowing your folder layout. This is the Dart version of an `index.ts` barrel file.

### `part` and `part of`

`part` splits **one library** across several files. All parts share the same privacy scope, so `_private` names are visible across them. Today, `part` is used almost only for **generated code**.

```dart
// lib/src/models/donor.dart
import 'package:json_annotation/json_annotation.dart';

part 'donor.g.dart';     // the generated file becomes part of THIS library
```

```dart
// lib/src/models/donor.g.dart (generated, never edited by hand)
part of 'donor.dart';

// ... generated _$DonorFromJson and _$DonorToJson functions
```

> **Difference:** **`import` vs `export` vs `part`.** `import` makes another library's public names available **in this file**. `export` re-publishes another library's names **to anyone who imports this file**. `part` makes another file a **piece of this same library**, sharing private names. Use `import` everywhere, `export` in your package's entry file, and `part` only for generated code.

### Packages and pub.dev

A **package** is a directory with a `pubspec.yaml`. Packages are published on **pub.dev**, Dart's package registry (the npm of Dart).

```bash
dart pub add dio                  # add a dependency from pub.dev
dart pub add --dev build_runner   # add a dev dependency
dart pub remove dio               # remove a dependency
dart pub global activate fvm      # install a command-line tool globally
```

Dependencies can also come from Git or a local path, which is useful for sharing models between apps.

```yaml
dependencies:
  bloodbridge_rules:
    path: ../bloodbridge_rules           # a local package (for example in a monorepo)
  nox_protocol:
    git:
      url: git@github.com:willaye/nox-protocol.git
      ref: v1.2.0                         # a tag, branch or commit
```

> **Tip:** On pub.dev, check a package's **likes**, **pub points** (a quality score), **popularity**, whether it is from a **verified publisher**, which platforms it supports, and when it was last updated before you add it. A package abandoned years ago can block your Flutter upgrades later.

> **Real-world example:** **BloodBridge** has a Flutter app and an admin tool, both of which need the same donor eligibility rules and blood compatibility table. Instead of copying the code, the rules live in a pure Dart package `bloodbridge_rules` with no Flutter dependency, imported by both through `path:`. Because it is pure Dart, its tests run with plain `dart test` in seconds. Section 18.26 builds this package.

> **In one line:** Every Dart file is a library, packages are folders with a `pubspec.yaml`, `export` defines your public API, and `part` is mainly for generated code.

## 18.23 JSON and code generation: `build_runner`, `json_serializable` and `freezed`

Your Flutter apps spend much of their time turning JSON from the NestJS API into Dart objects and back. Section 18.11 wrote a `Donor.fromJson` factory by hand. That works for one class with four fields. It does not work for forty classes with fifteen fields each, where one typo in a key name (`'blood_group'` vs `'bloodGroup'`) gives you a `null` at run time and a crash on a user's phone.

> **The problem it solved:** Dart does not let a program inspect its own classes at run time in Flutter apps. The `dart:mirrors` reflection library exists for the VM, but Flutter disables it because reflection prevents the compiler from removing unused code ("tree shaking"), which would make apps much larger. So Dart cannot do what Java's Jackson or C#'s System.Text.Json do, reading field names at run time. The Dart answer is **code generation**: a tool reads your source code before compilation and writes the boring code (fromJson, toJson, `==`, `hashCode`, `copyWith`) into extra files. The Dart team also worked on "macros", a compile-time feature meant to replace much of this, but in 2025 they announced they had stopped that work. Code generation with `build_runner` remains the standard approach.

### Manual JSON first, so you know what is being generated

`dart:convert` gives you `jsonDecode` (text to Dart values) and `jsonEncode` (Dart values to text). Decoded JSON is made of `Map<String, dynamic>`, `List<dynamic>`, `String`, `num`, `bool` and `null`.

```dart
import 'dart:convert';

void main() {
  const body = '{"id": 7, "full_name": "Hamza", "weight_kg": 68.5, "tags": ["new"]}';

  final json = jsonDecode(body) as Map<String, dynamic>;   // dynamic -> a typed map
  final id = json['id'] as int;                             // cast every field yourself
  final name = json['full_name'] as String;
  final weight = (json['weight_kg'] as num).toDouble();     // JSON may send 68 or 68.5
  final tags = (json['tags'] as List<dynamic>).cast<String>();

  print('$id $name $weight $tags');                         // 7 Hamza 68.5 [new]
  print(jsonEncode({'id': id, 'ok': true}));                // {"id":7,"ok":true}
}
```

> **Common mistake:** Writing `json['weight_kg'] as double`. JSON has only one number type, so the API may send `68` for a whole number, which Dart decodes as an `int`, and `as double` throws "type 'int' is not a subtype of type 'double'". Cast to `num` and call `.toDouble()`. Generated code does this for you, which is one reason to use it.

### `build_runner`: the engine

`build_runner` is the tool that runs code generators. Each generator (a **builder**) looks for annotations such as `@JsonSerializable()` in your files and writes output files next to them.

```text
 lib/src/models/donor.dart          you write this
   @JsonSerializable()
   part 'donor.g.dart';
          │
          ▼
 dart run build_runner build        reads annotations,
          │                         runs every builder
          ▼
 lib/src/models/donor.g.dart        generated: _$DonorFromJson,
                                    _$DonorToJson  (part of donor.dart)
```

```bash
dart pub add json_annotation              # annotations: needed at run time
dart pub add --dev build_runner json_serializable   # generators: development only

dart run build_runner build               # generate once
dart run build_runner watch               # regenerate every time you save
dart run build_runner build --only-check  # CI: fail if generated files are out of date
dart run build_runner clean               # delete the build cache if things get stuck
```

In a Flutter project the commands are the same, run from the app's root folder. Older `build_runner` versions needed the flag `--delete-conflicting-outputs` to overwrite existing generated files, and you will still see it in many tutorials and scripts. Current versions handle conflicting outputs automatically, so you only need the flag if your project is pinned to an old version.

> **Difference:** **`dependencies` vs `dev_dependencies` for code generation.** The **annotation** packages (`json_annotation`, `freezed_annotation`) go in `dependencies` because your compiled app refers to them. The **generator** packages (`build_runner`, `json_serializable`, `freezed`) go in `dev_dependencies` because they run only on your machine and in CI, and are never shipped inside the app.

### `json_serializable`

```dart
// lib/src/models/donor.dart
import 'package:json_annotation/json_annotation.dart';

part 'donor.g.dart';                       // must match this file's name exactly

enum BloodGroup {
  @JsonValue('A+') aPos,                   // the JSON value for each enum case
  @JsonValue('O-') oNeg,
}

@JsonSerializable(fieldRename: FieldRename.snake)   // fullName <-> "full_name"
class Donor {
  final int id;
  final String fullName;
  final BloodGroup bloodGroup;
  final DateTime? lastDonation;              // ISO 8601 string in JSON, or null

  @JsonKey(name: 'distance_km', defaultValue: 0)   // custom key and a fallback
  final double distanceKm;

  @JsonKey(includeToJson: false)             // read it, but never send it back
  final String? internalNote;

  const Donor({
    required this.id,
    required this.fullName,
    required this.bloodGroup,
    this.lastDonation,
    required this.distanceKm,
    this.internalNote,
  });

  // These two lines connect your class to the generated functions.
  factory Donor.fromJson(Map<String, dynamic> json) => _$DonorFromJson(json);
  Map<String, dynamic> toJson() => _$DonorToJson(this);
}
```

After `dart run build_runner build`, `donor.g.dart` contains code like this (shortened):

```dart
// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'donor.dart';

Donor _$DonorFromJson(Map<String, dynamic> json) => Donor(
  id: (json['id'] as num).toInt(),
  fullName: json['full_name'] as String,
  bloodGroup: $enumDecode(_$BloodGroupEnumMap, json['blood_group']),
  lastDonation: json['last_donation'] == null
      ? null
      : DateTime.parse(json['last_donation'] as String),
  distanceKm: (json['distance_km'] as num?)?.toDouble() ?? 0,
  internalNote: json['internal_note'] as String?,
);
```

It is the same code you would write by hand, without the typos. Because the functions start with `_$`, they are private to the library, which is why the file must be a `part` of `donor.dart` (section 18.22).

The `@JsonKey` options you will use most:

| Option | What it does |
|---|---|
| `name: 'api_key'` | Use a different JSON key for this field |
| `defaultValue: x` | Use `x` when the key is missing or null |
| `includeFromJson: false` / `includeToJson: false` | Skip the field when reading / writing |
| `fromJson: f, toJson: g` | Custom conversion functions for one field |
| `unknownEnumValue: X` | Use enum value `X` for values the app does not know yet |
| `required: true` | Throw if the key is missing |

Class-level options go in `@JsonSerializable(...)`: `fieldRename`, `explicitToJson: true` (call `toJson` on nested objects, which you almost always want), `includeIfNull: false` (leave null fields out) and `createToJson: false`. To set them once for the whole project, use a `build.yaml` file in the package root:

```yaml
# build.yaml
targets:
  $default:
    builders:
      json_serializable:
        options:
          field_rename: snake       # every class maps camelCase <-> snake_case
          explicit_to_json: true    # nested objects are converted properly
```

> **Real-world example:** In **NOX**, the server occasionally adds a new alert type, such as `geofence_exit`, before every phone has updated the app. With a plain enum, old app versions throw on the unknown value and the whole alerts list fails to load. Marking the field `@JsonKey(unknownEnumValue: AlertType.unknown)` makes old apps show a generic "Alert" row instead of crashing.

### `freezed`: immutable data classes and unions

`json_serializable` handles JSON only. A good model class also needs `==` and `hashCode` (so state management can tell when data really changed), a readable `toString`, and `copyWith` to make changed copies of immutable objects. Writing these by hand is long and easy to get wrong (section 18.11). The `freezed` package generates all of them.

```bash
dart pub add freezed_annotation json_annotation
dart pub add --dev build_runner freezed json_serializable
```

```dart
// lib/src/models/device.dart  (NOX)
import 'package:freezed_annotation/freezed_annotation.dart';

part 'device.freezed.dart';   // ==, hashCode, toString, copyWith
part 'device.g.dart';         // fromJson / toJson (freezed uses json_serializable)

@freezed
abstract class Device with _$Device {        // `abstract` (or `sealed`) is required
  const factory Device({
    required String id,
    required String name,
    @Default(false) bool locked,             // default value
    double? lastLat,
    double? lastLng,
  }) = _Device;                              // the generated implementation class

  factory Device.fromJson(Map<String, dynamic> json) => _$DeviceFromJson(json);
}

void main() {
  const gate = Device(id: 'n1', name: 'Gate phone');
  final locked = gate.copyWith(locked: true);     // a new object; gate is unchanged

  print(gate);              // Device(id: n1, name: Gate phone, locked: false, ...)
  print(locked.locked);     // true
  print(gate == const Device(id: 'n1', name: 'Gate phone'));   // true: value equality
  print(locked.toJson());   // {id: n1, name: Gate phone, locked: true, ...}
}
```

`freezed` can also generate **union types**: one sealed class with several named constructors, each becoming a subclass. This is section 18.17's sealed classes with far less typing.

```dart
// lib/src/models/device_event.dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'device_event.freezed.dart';

@freezed
sealed class DeviceEvent with _$DeviceEvent {
  const factory DeviceEvent.moved({required double lat, required double lng}) = Moved;
  const factory DeviceEvent.locked({required String by}) = Locked;
  const factory DeviceEvent.offline() = Offline;
}

// A normal Dart 3 exhaustive switch works on the generated subclasses.
String describe(DeviceEvent e) => switch (e) {
  Moved(:final lat, :final lng) => 'Moved to $lat, $lng',
  Locked(:final by) => 'Locked remotely by $by',
  Offline() => 'Device went offline',
};
```

> **Note:** Older `freezed` code (before version 3) used generated methods such as `event.when(moved: ..., locked: ...)` and `event.map(...)`, and did not need the `abstract` or `sealed` keyword. Current `freezed` removed `when` and `map` in favour of Dart 3's own `switch` and patterns. If you copy an older example and get "Missing concrete implementations" errors, add `abstract` or `sealed` before `class`.

> **Difference:** **`json_serializable` vs `freezed` vs writing it by hand.** Hand-written code has no build step and suits a handful of small classes. `json_serializable` generates **only** `fromJson`/`toJson` and leaves your class a normal class. `freezed` generates **everything** for immutable models (equality, `copyWith`, `toString`, unions) and uses `json_serializable` underneath for JSON. Most professional Flutter teams use `freezed` for state and API models, and plain `json_serializable` when they want simpler generated code.

> **Difference:** **`freezed` vs `equatable`.** `equatable` is a small package with no code generation: you extend `Equatable` and list the fields in a `props` getter, and it implements `==` and `hashCode` from that list. It does not give you `copyWith`, JSON or unions, and if you forget to add a new field to `props`, equality silently ignores it. `freezed` costs a build step but covers every field automatically.

### Should generated files be committed?

Teams disagree, and both choices work.

| | Commit `*.g.dart` / `*.freezed.dart` | Do not commit (add to `.gitignore`) |
|---|---|---|
| Fresh clone | Builds immediately | Must run `build_runner build` first |
| Pull requests | Show generated diffs (noisy) | Show only your real changes |
| CI | Use `--only-check` to catch stale files | Must run the generator before tests |
| Risk | Someone forgets to regenerate | Someone forgets the step and the build fails |

For Flutter apps, many teams commit generated files so that anyone can run the app straight after cloning. Whichever you choose, be consistent and make CI enforce it.

> **Common mistake:** Changing a model and forgetting to rerun the generator. The app then fails with "The method '_$DonorFromJson' isn't defined" or, worse, compiles with old JSON code. Keep `dart run build_runner watch` running in a terminal while you work on models, exactly like `tsc --watch` in TypeScript.

> **Warning:** Never edit a generated file by hand. The next `build_runner build` overwrites it without asking, and your change disappears. If the generated code is wrong, change the annotations, a `build.yaml` option or a custom `fromJson`/`toJson` converter.

> **In one line:** Dart has no run-time reflection in Flutter, so `build_runner` generates JSON and data-class code ahead of time: `json_serializable` for `fromJson`/`toJson`, `freezed` for full immutable models and unions.

> **Looking ahead:** After stopping work on macros, the Dart team said it would put effort into making `build_runner` faster and smoother to use, and into smaller language features that remove some of the reasons people generate code. Expect generation to become quicker and less noticeable in daily work rather than to disappear. Expect `json_serializable` and `freezed` to stay standard in Flutter projects for the next few years. What to learn now: understand what the generated files contain, keep annotations simple, and make running the generator part of your build and CI steps.

## 18.24 Testing with `package:test`

A test is a small program that runs your code and checks the result. Dart's standard testing library is `package:test`, which `dart create` already adds as a dev dependency. Flutter's `flutter_test` (Chapter 21) is built on top of it, so everything in this section also works in Flutter unit tests.

> **The problem it solved:** Without automated tests, the only way to know that the 90-day donation cooldown still works after a change is to open the app, create a donor, fake a donation date and look at the screen. Nobody does that for every change, so rules break silently. A test suite checks hundreds of such cases in a few seconds, every time you save or push.

> **Analogy:** Back to the blood bank paperwork. A test is a **practice form** filled in with known answers. You pass it through the clerk (your function) and check that the stamp on the way out is the one you expected. If a new clerk starts (you refactor the code), you push the same practice forms through again.

### Your first test

Test files live in `test/` and must end in `_test.dart`. Each file has a `main()` that declares tests.

```dart
// test/age_test.dart
import 'package:test/test.dart';

int ageOn(DateTime dob, DateTime today) {
  final age = today.year - dob.year;
  final hadBirthday = today.month > dob.month ||
      (today.month == dob.month && today.day >= dob.day);
  return hadBirthday ? age : age - 1;
}

void main() {
  test('age goes up on the birthday, not the day before', () {
    final dob = DateTime(2008, 11, 8);
    expect(ageOn(dob, DateTime(2026, 11, 7)), 17);   // expect(actual, expected)
    expect(ageOn(dob, DateTime(2026, 11, 8)), 18);
  });
}
```

```bash
dart test                               # run every *_test.dart in test/
dart test test/age_test.dart            # one file
dart test --name "birthday"             # only tests whose name contains "birthday"
dart test --reporter expanded           # one line per test (good for CI logs)
dart test --coverage-path=coverage/lcov.info   # write an lcov coverage report
```

`expect(actual, matcher)` compares a value with a **matcher**. A plain value means "equals". For lists and maps, equality is checked element by element, so `expect([1, 2], [1, 2])` passes even though they are different objects.

### Matchers you will use every day

| Matcher | Passes when |
|---|---|
| `equals(x)` or just `x` | the value equals `x` (deep equality for collections) |
| `isTrue`, `isFalse`, `isNull`, `isNotNull` | the obvious |
| `isA<T>()` | the value is of type `T` |
| `isA<T>().having((t) => t.f, 'f', x)` | it is a `T` and its field `f` matches `x` |
| `hasLength(n)`, `isEmpty`, `isNotEmpty` | length checks |
| `contains(x)` | a list, string or map (by key) contains `x` |
| `containsAll([...])`, `unorderedEquals([...])` | same items in any order |
| `startsWith('a')`, `endsWith('z')`, `matches(RegExp(...))` | string checks |
| `greaterThan(n)`, `lessThanOrEqualTo(n)`, `closeTo(x, delta)` | number checks (`closeTo` for doubles) |
| `throwsA(isA<E>())`, `throwsFormatException`, `throwsArgumentError` | the function or future throws |
| `completion(x)` | a future completes with `x` |
| `emits(x)`, `emitsInOrder([...])`, `emitsDone`, `emitsError(m)` | stream checks |

Matchers nest, so `contains(startsWith('Must be'))` means "a list containing a string that starts with 'Must be'".

> **Common mistake:** Writing `expect(parse('x'), throwsFormatException)`. Dart calls `parse('x')` **before** `expect` runs, so the exception escapes and the test fails with an error instead of passing. Pass a **function** that `expect` can call: `expect(() => parse('x'), throwsFormatException)`.

> **Common mistake:** Comparing doubles with exact equality, such as `expect(distance, 3.3)`. Floating-point maths gives `3.2999999` and the test fails for no real reason. Use `closeTo(3.3, 0.01)`.

### Groups, `setUp` and `tearDown`

`group` gathers related tests under a shared name. `setUp` runs before **each** test in its group, and `tearDown` after each one, so every test starts from a clean state. `setUpAll` and `tearDownAll` run once for the whole group, for expensive things such as starting a test server.

### Testing async code, fakes and streams

Mark the test body `async` and `await` the result. To test code that calls an API, give it a **fake**: a small class that implements the same interface and returns fixed data. This is why section 18.12 recommended writing repositories against an abstract interface.

```dart
// test/donor_service_test.dart
import 'package:test/test.dart';

abstract interface class DonorApi {
  Future<List<String>> fetchNames();
}

class DonorService {
  DonorService(this._api);
  final DonorApi _api;
  List<String>? _cache;

  // First call hits the API; later calls reuse the cached list.
  Future<List<String>> names() async => _cache ??= await _api.fetchNames();
}

class OfflineException implements Exception {}

// The fake: same interface, no network, records how often it was called.
class FakeDonorApi implements DonorApi {
  FakeDonorApi({this.fail = false});
  final bool fail;
  int calls = 0;

  @override
  Future<List<String>> fetchNames() async {
    calls++;
    if (fail) throw OfflineException();
    return ['Ayesha', 'Bilal'];
  }
}

Stream<int> countdown(int from) async* {
  for (var i = from; i >= 0; i--) {
    yield i;
  }
}

void main() {
  group('DonorService', () {
    late FakeDonorApi api;        // late: assigned in setUp before each test
    late DonorService service;

    setUp(() {
      api = FakeDonorApi();
      service = DonorService(api);
    });

    test('returns names from the API', () async {
      expect(await service.names(), ['Ayesha', 'Bilal']);
    });

    test('caches the result: the API is called once', () async {
      await service.names();
      await service.names();
      expect(api.calls, 1);
    });

    test('lets API errors reach the caller', () async {
      final failing = DonorService(FakeDonorApi(fail: true));
      await expectLater(failing.names(), throwsA(isA<OfflineException>()));
    });
  });

  test('countdown emits 3, 2, 1, 0 and then closes', () async {
    await expectLater(countdown(3), emitsInOrder([3, 2, 1, 0, emitsDone]));
  });

  test(
    'finishes quickly',
    () async {
      final v = await Future.delayed(const Duration(milliseconds: 10), () => 42);
      expect(v, 42);
    },
    timeout: const Timeout(Duration(seconds: 1)),   // default is 30 seconds
  );

  test('talks to the real staging API', () {}, tags: 'slow', skip: 'needs network');
}
```

> **Difference:** **`expect` vs `expectLater`.** `expect` returns nothing, so with an async matcher such as `throwsA` on a future or `emitsInOrder` on a stream, the test cannot wait for the check to finish in a visible way. `expectLater` returns a `Future` that completes when the matcher is done, so you can `await` it and be sure the check ran before the next line. Use `await expectLater(...)` for futures and streams.

> **Difference:** **Fake vs mock.** A **fake** is a real, simple implementation you write yourself (`FakeDonorApi` above). A **mock** is generated by a library such as `mocktail` or `mockito`, and you program it per test: "when `fetchNames()` is called, return this; then verify it was called once". Fakes are easier to read and reuse; mocks are handy when an interface has many methods and you care about exactly how they were called. Many Dart teams start with fakes and add `mocktail` only when needed.

> **Tip:** Never call `DateTime.now()` deep inside business rules. Pass "now" in as a parameter (or inject a clock), so a test can say "today is 7 November 2026" and check the 90-day cooldown exactly. Section 18.26 does this.

> **Difference:** **`dart test` vs `flutter test`.** `dart test` runs tests for pure Dart packages in the Dart VM. `flutter test` runs tests for Flutter projects, adding the Flutter engine so widget tests can build and pump widgets. A pure Dart package such as `bloodbridge_rules` uses `dart test` and runs in a second or two; anything that imports `package:flutter` needs `flutter test`.

> **In one line:** Tests live in `test/*_test.dart`, use `test`, `group`, `setUp` and `expect` with matchers, await futures and streams with `expectLater`, and swap real APIs for fakes.

## 18.25 Analyse, format and fix: `dart analyze`, `dart format` and `dart fix`

The Dart SDK ships its own static analyser, formatter and automatic fixer. You do not install ESLint and Prettier separately as you do in TypeScript (Chapter 8, Anatomy of a Project). The same analyser powers the red and blue squiggles in VS Code and Android Studio, so the terminal and the editor always agree.

### `dart analyze`

`dart analyze` checks every file for **errors** (the code will not compile), **warnings** (probably a bug, such as dead code or an unused import) and **infos** (style and lint suggestions).

```bash
dart analyze                     # analyse the current package
dart analyze --fatal-infos       # exit with an error even for info-level lints (strict CI)
dart analyze --no-fatal-warnings # do not fail on warnings (rarely what you want)
flutter analyze                  # the Flutter equivalent, same analyser underneath
```

Example output:

```text
Analyzing bloodbridge_rules...

  error - lib/src/eligibility.dart:27:30 - Expected to find ';'.
   info - bin/match.dart:6:36 - Angle brackets will be interpreted as HTML.
          - unintended_html_in_doc_comment

2 issues found.
```

Each line shows the severity, `file:line:column`, the message and the **diagnostic code** (`unintended_html_in_doc_comment`), which you can search for in the Dart documentation.

### `analysis_options.yaml` field by field

This file in the package root configures the analyser.

```yaml
# analysis_options.yaml
include: package:lints/recommended.yaml   # start from a shared rule set

analyzer:
  exclude:
    - "**/*.g.dart"            # do not lint generated code
    - "**/*.freezed.dart"
  language:
    strict-casts: true         # no silent casts from dynamic (catches JSON bugs)
    strict-inference: true     # error when the analyser has to guess `dynamic`
    strict-raw-types: true     # `List` alone means List<dynamic>: make you write the type
  errors:
    todo: ignore               # hide TODO comments from the report
    unused_import: error       # upgrade a warning to an error

linter:
  rules:                       # extra lint rules on top of the included set
    - prefer_final_locals
    - unawaited_futures
    - always_declare_return_types

formatter:
  page_width: 100              # line length used by `dart format` (default 80)
```

| Field | Meaning |
|---|---|
| `include` | Inherit a rule set from a package. Later fields add to or override it. |
| `analyzer.exclude` | Glob patterns of files the analyser skips. |
| `analyzer.language` | Stricter type checks. All three are recommended for new projects. |
| `analyzer.errors` | Change the severity of a diagnostic (`ignore`, `info`, `warning`, `error`). |
| `linter.rules` | Turn individual lint rules on (a list) or on and off (a map of `rule: true/false`). |
| `formatter.page_width` | The line length for `dart format`. |

The common rule sets:

| Package | Use it for |
|---|---|
| `lints/core.yaml` | The minimum: rules for clear bugs. Used by pub.dev scoring. |
| `lints/recommended.yaml` | `core` plus common style rules. Default for `dart create`. |
| `flutter_lints` | `recommended` plus Flutter rules. Default for `flutter create`. |
| `very_good_analysis` | A much stricter community set, popular in professional Flutter teams. |

To silence one lint in one place, add a comment with the diagnostic code. Always say why.

```dart
// ignore: avoid_print
print('debug only');                // ignores the lint on the next line

// ignore_for_file: avoid_print     // ignores it for the whole file (use rarely)
```

> **Difference:** **`strict-casts` vs `avoid_dynamic_calls`.** `strict-casts` is a **language** setting that turns implicit casts from `dynamic` into errors: `String name = json['name'];` must become `json['name'] as String`. `avoid_dynamic_calls` is a **lint rule** that warns when you call a method on a `dynamic` value, such as `json['tags'].length`. Together they make decoded JSON safe to work with.

### `dart format`

`dart format` rewrites your code in the one official Dart style. There are almost no options, on purpose: every Dart project in the world looks the same, and code review never argues about spaces.

```bash
dart format .                                        # format every file in place
dart format lib/src/eligibility.dart                 # one file
dart format --output=none --set-exit-if-changed .    # CI: change nothing, fail if unformatted
```

Since Dart 3.7, the formatter uses the "tall" style. It decides line breaks itself and adds or removes trailing commas to match. In older Dart versions, you added a trailing comma yourself to force a widget's arguments onto separate lines; with the new style, that habit no longer controls the layout by default. If your team prefers the old behaviour, Dart 3.8 added the option `trailing_commas: preserve` under `formatter:` in `analysis_options.yaml`, which keeps a line split wherever you wrote a trailing comma. The style depends on the SDK version in your `pubspec.yaml` `environment`, so upgrading the SDK constraint can reformat many files at once. Do that in a separate commit.

> **Tip:** Turn on "format on save" in your editor (`"editor.formatOnSave": true` for Dart files in VS Code). Then you never run the formatter by hand, and the CI check never fails.

### `dart fix`

Many diagnostics come with an automatic fix: removing an unused import, adding `const`, replacing a deprecated API with its new name. `dart fix` applies them across the whole project.

```bash
dart fix --dry-run                       # list what would change, change nothing
dart fix --apply                         # apply every available fix
dart fix --apply --code=prefer_const_constructors   # only one kind of fix
```

After a Flutter or package upgrade that deprecates APIs, `dart fix --apply` often migrates most of your code for you, because package authors can ship fix rules with their package.

### The quality gate for every push

```bash
dart pub get
dart format --output=none --set-exit-if-changed .
dart analyze --fatal-infos
dart test
```

These four commands are the whole CI pipeline for a pure Dart package. Chapter 34 (CI/CD with GitHub Actions) runs the Flutter version of them on every pull request.

> **Difference:** **Dart tooling vs TypeScript tooling.** In TypeScript you assemble `tsc` (types), ESLint (lints), Prettier (formatting) and Vitest or Jest (tests), each with its own config file. Dart has one SDK command for each job, `dart analyze`, `dart format`, `dart fix` and `dart test`, and one config file for the analyser and formatter, `analysis_options.yaml`. Fewer choices, fewer config files and fewer version conflicts.

> **Common mistake:** Fixing analyser warnings by sprinkling `// ignore:` comments everywhere, or by switching the rule off for the whole project. The warnings usually point at real problems, such as an unawaited future that will lose an error. Fix the code; ignore a rule only for a specific, explained reason.

> **In one line:** `dart analyze` finds problems using the rules in `analysis_options.yaml`, `dart format` enforces the one Dart style, `dart fix` repairs what it can automatically, and the four-command quality gate runs on every push.

> **From the past:** When Google released the **Go** language in 2009, it shipped with **gofmt**, a tool that rewrites every Go file into one official layout. Before that, teams in most languages argued about tabs, spaces and where braces go, and code reviews filled up with style comments. Because gofmt had no settings to argue about, Go programmers simply ran it and moved on, and other languages copied the idea. Dart followed with its own formatter, written by Bob Nystrom on the Dart team, which also has almost no options. The lesson for you: a formatter that everyone runs removes a whole category of debate and makes diffs smaller. Let `dart format` decide layout and spend review time on logic.

## 18.26 Putting it all together: the `bloodbridge_rules` package

This section builds the pure Dart package promised in section 18.22. It holds BloodBridge's medical rules: blood group compatibility, donor eligibility (age 18 to 65, at least 50 kg, 90 days since the last donation) and matching donors within 10 km of a hospital. The Flutter app, the admin tool and a command-line script all import it. It uses almost every idea in this chapter: enhanced enums, null safety, collection `if` and `for`, records, patterns, sealed classes, exhaustive `switch`, async file I/O, code generation, tests and the quality gate.

> **Real-world example:** Putting medical rules in their own package is a real design decision, not a classroom exercise. If the cooldown rule lived inside a Flutter widget, you could only test it by running the app, and the admin tool would need its own copy that could drift out of sync. In a pure Dart package, the rule exists once, has its own tests, and every app gets the same answer. The NestJS backend still enforces the rules on the server (never trust the client), but the app can show "You can donate again on 18 January" without a network call.

### Step 1: create the package

```bash
dart create -t package bloodbridge_rules   # -t package: a library, not a console app
cd bloodbridge_rules
dart pub add json_annotation
dart pub add --dev build_runner json_serializable
mkdir -p lib/src/models bin
```

The finished structure:

```text
bloodbridge_rules/
├── bin/
│   └── match.dart                 command-line tool: reads donors.json
├── lib/
│   ├── bloodbridge_rules.dart     public entry point: export lines only
│   └── src/
│       ├── compatibility.dart     BloodGroup enum + canReceive()
│       ├── eligibility.dart       sealed Eligibility + checkEligibility()
│       ├── matching.dart          distance + findMatches()
│       └── models/
│           ├── donor.dart         Donor model with @JsonSerializable
│           └── donor.g.dart       generated by build_runner
├── test/
│   ├── helpers.dart               makeDonor() test-data builder
│   ├── compatibility_test.dart
│   ├── eligibility_test.dart
│   └── matching_test.dart
├── analysis_options.yaml          strict analyser settings
├── donors.json                    sample data for bin/match.dart
└── pubspec.yaml
```

### Step 2: blood groups and compatibility

```dart
// lib/src/compatibility.dart
import 'package:json_annotation/json_annotation.dart';

/// The eight ABO/Rh blood groups. JSON uses the label, never the index.
enum BloodGroup {
  @JsonValue('A+')
  aPos('A+'),
  @JsonValue('A-')
  aNeg('A-'),
  @JsonValue('B+')
  bPos('B+'),
  @JsonValue('B-')
  bNeg('B-'),
  @JsonValue('AB+')
  abPos('AB+'),
  @JsonValue('AB-')
  abNeg('AB-'),
  @JsonValue('O+')
  oPos('O+'),
  @JsonValue('O-')
  oNeg('O-');

  const BloodGroup(this.label);
  final String label;

  bool get isRhPositive => label.endsWith('+');
  String get abo => label.substring(0, label.length - 1); // 'AB+' -> 'AB'

  static BloodGroup fromLabel(String label) => values.firstWhere(
    (g) => g.label == label,
    orElse: () => throw FormatException('Unknown blood group: $label'),
  );
}

/// Red-cell compatibility: can [patient] safely receive blood from [donor]?
bool canReceive({required BloodGroup patient, required BloodGroup donor}) {
  // Rh-positive blood must never go to an Rh-negative patient.
  if (donor.isRhPositive && !patient.isRhPositive) {
    return false;
  }
  return switch ((patient.abo, donor.abo)) {
    (_, 'O') => true, // O has no A or B antigens: anyone can receive it
    ('AB', _) => true, // AB patients accept A, B, AB and O
    (final p, final d) => p == d, // otherwise the ABO group must match
  };
}
```

Section 18.14 wrote the compatibility rules as a table inside the enum. Here the rule is computed from two facts (the Rh sign and the ABO letters), and a `switch` on a **record** of two strings handles the ABO part. Both are correct; the computed version is shorter. Checking all 64 patient and donor pairs against the section 18.14 table gives identical answers, and the tests in step 6 lock in the important cases.

### Step 3: the model, with generated JSON

```dart
// lib/src/models/donor.dart
import 'package:json_annotation/json_annotation.dart';

import '../compatibility.dart';

part 'donor.g.dart';

@JsonSerializable(fieldRename: FieldRename.snake)
class Donor {
  final int id;
  final String fullName;
  final BloodGroup bloodGroup;
  final DateTime dateOfBirth;
  final double weightKg;
  final double lat;
  final double lng;
  final DateTime? lastDonation; // null: never donated

  const Donor({
    required this.id,
    required this.fullName,
    required this.bloodGroup,
    required this.dateOfBirth,
    required this.weightKg,
    required this.lat,
    required this.lng,
    this.lastDonation,
  });

  factory Donor.fromJson(Map<String, dynamic> json) => _$DonorFromJson(json);
  Map<String, dynamic> toJson() => _$DonorToJson(this);
}
```

```bash
dart run build_runner build      # writes lib/src/models/donor.g.dart
```

The JSON field names match the NestJS API, which uses snake_case columns from PostgreSQL (Chapter 31, Prisma ORM, shows how `@map` produces them).

### Step 4: eligibility as a sealed result

```dart
// lib/src/eligibility.dart
import 'models/donor.dart';

/// BloodBridge rule: a donor must wait 90 days between donations.
const donationCooldown = Duration(days: 90);

/// The three possible answers. `sealed` makes every switch on it exhaustive.
sealed class Eligibility {
  const Eligibility();
}

final class Eligible extends Eligibility {
  const Eligible();
}

final class CoolingDown extends Eligibility {
  const CoolingDown(this.until);
  final DateTime until; // the first day the donor may give again
}

final class NotEligible extends Eligibility {
  const NotEligible(this.reasons);
  final List<String> reasons;
}

/// Full years between [dateOfBirth] and [today].
int ageOn(DateTime dateOfBirth, DateTime today) {
  final age = today.year - dateOfBirth.year;
  final hadBirthday =
      today.month > dateOfBirth.month ||
      (today.month == dateOfBirth.month && today.day >= dateOfBirth.day);
  return hadBirthday ? age : age - 1;
}

/// [now] is a parameter, not DateTime.now(), so tests can control "today".
Eligibility checkEligibility(Donor donor, {required DateTime now}) {
  final age = ageOn(donor.dateOfBirth, now);
  final reasons = [
    if (age < 18) 'Must be at least 18 (is $age)',
    if (age > 65) 'Must be 65 or younger (is $age)',
    if (donor.weightKg < 50) 'Must weigh at least 50 kg',
  ];
  if (reasons.isNotEmpty) return NotEligible(reasons);

  if (donor.lastDonation case final last?) {
    final until = last.add(donationCooldown);
    if (now.isBefore(until)) return CoolingDown(until);
  }
  return const Eligible();
}
```

Look at what each language feature is doing. Collection `if` builds the list of reasons without a single `add` call. The `if-case` with `final last?` is a null-check pattern: it runs the block only when `lastDonation` is not null, and `last` has the non-nullable type `DateTime` inside. The sealed class means a Flutter screen that switches on the result must handle all three cases, or it will not compile.

### Step 5: matching donors by distance

```dart
// lib/src/matching.dart
import 'dart:math';

import 'compatibility.dart';
import 'eligibility.dart';
import 'models/donor.dart';

/// A record type: a donor plus how far away they are.
typedef DonorMatch = ({Donor donor, double distanceKm});

/// Great-circle distance between two points on Earth, in kilometres.
double haversineKm(double lat1, double lng1, double lat2, double lng2) {
  const earthRadiusKm = 6371.0;
  double rad(double deg) => deg * pi / 180;
  final dLat = rad(lat2 - lat1);
  final dLng = rad(lng2 - lng1);
  final a =
      pow(sin(dLat / 2), 2) +
      cos(rad(lat1)) * cos(rad(lat2)) * pow(sin(dLng / 2), 2);
  return 2 * earthRadiusKm * asin(sqrt(a));
}

/// Eligible, compatible donors within [radiusKm] of the hospital, nearest first.
List<DonorMatch> findMatches({
  required BloodGroup patient,
  required double lat,
  required double lng,
  required Iterable<Donor> donors,
  required DateTime now,
  double radiusKm = 10,
}) {
  final matches = <DonorMatch>[
    for (final d in donors)
      if (canReceive(patient: patient, donor: d.bloodGroup) &&
          checkEligibility(d, now: now) is Eligible)
        (donor: d, distanceKm: haversineKm(lat, lng, d.lat, d.lng)),
  ];
  return matches.where((m) => m.distanceKm <= radiusKm).toList()
    ..sort((a, b) => a.distanceKm.compareTo(b.distanceKm));
}
```

The **haversine formula** gives the distance between two latitude/longitude points along the Earth's surface. The cascade `..sort(...)` sorts the list and still returns the list itself (section 18.7).

> **Note:** In production, BloodBridge does the 10 km search in PostgreSQL with PostGIS (Chapter 29, PostgreSQL in Production), because the database can use a spatial index over thousands of donors. The Dart version is still useful in the app for re-sorting a small cached list after the user moves, and for working offline.

Finally, the public entry point exports exactly what users of the package may use:

```dart
// lib/bloodbridge_rules.dart
/// Donor eligibility and matching rules shared by the BloodBridge apps.
library;

export 'src/compatibility.dart';
export 'src/eligibility.dart';
export 'src/matching.dart';
export 'src/models/donor.dart';
```

### Step 6: the tests

A small builder function creates a valid donor, so each test changes only the one field it is about.

```dart
// test/helpers.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart';

/// Builds a valid donor; each test overrides only what it cares about.
Donor makeDonor({
  int id = 1,
  BloodGroup group = BloodGroup.oNeg,
  DateTime? dateOfBirth,
  double weightKg = 70,
  double lat = 31.5204, // Lahore
  double lng = 74.3587,
  DateTime? lastDonation,
}) => Donor(
  id: id,
  fullName: 'Donor $id',
  bloodGroup: group,
  dateOfBirth: dateOfBirth ?? DateTime(1998, 5, 20),
  weightKg: weightKg,
  lat: lat,
  lng: lng,
  lastDonation: lastDonation,
);
```

```dart
// test/compatibility_test.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart';
import 'package:test/test.dart';

void main() {
  group('canReceive', () {
    test('O- is the universal donor', () {
      for (final patient in BloodGroup.values) {
        expect(canReceive(patient: patient, donor: BloodGroup.oNeg), isTrue);
      }
    });

    test('AB+ is the universal recipient', () {
      for (final donor in BloodGroup.values) {
        expect(canReceive(patient: BloodGroup.abPos, donor: donor), isTrue);
      }
    });

    test('Rh- patients never receive Rh+ blood', () {
      expect(
        canReceive(patient: BloodGroup.aNeg, donor: BloodGroup.aPos),
        isFalse,
      );
    });

    test('A cannot receive B', () {
      expect(
        canReceive(patient: BloodGroup.aPos, donor: BloodGroup.bPos),
        isFalse,
      );
    });
  });

  group('BloodGroup.fromLabel', () {
    test('parses a label', () {
      expect(BloodGroup.fromLabel('AB-'), BloodGroup.abNeg);
    });

    test('throws on an unknown label', () {
      expect(() => BloodGroup.fromLabel('C+'), throwsFormatException);
    });
  });
}
```

```dart
// test/eligibility_test.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final today = DateTime(2026, 11, 7); // a fixed "today" makes tests repeatable

  test('a healthy adult who never donated is eligible', () {
    expect(checkEligibility(makeDonor(), now: today), isA<Eligible>());
  });

  test('donated 30 days ago: cooling down until day 90', () {
    final last = today.subtract(const Duration(days: 30));
    final result = checkEligibility(makeDonor(lastDonation: last), now: today);

    expect(
      result,
      isA<CoolingDown>().having(
        (c) => c.until,
        'until',
        last.add(const Duration(days: 90)),
      ),
    );
  });

  test('exactly 90 days later the donor is eligible again', () {
    final last = today.subtract(const Duration(days: 90));
    expect(
      checkEligibility(makeDonor(lastDonation: last), now: today),
      isA<Eligible>(),
    );
  });

  test('collects every reason, not just the first', () {
    final donor = makeDonor(dateOfBirth: DateTime(2010, 1, 1), weightKg: 45);
    final result = checkEligibility(donor, now: today) as NotEligible;

    expect(result.reasons, hasLength(2));
    expect(result.reasons, contains(startsWith('Must be at least 18')));
  });

  test('age changes on the birthday, not before', () {
    final dob = DateTime(2008, 11, 8);
    expect(ageOn(dob, today), 17); // the birthday is tomorrow
    expect(ageOn(dob, DateTime(2026, 11, 8)), 18);
  });
}
```

```dart
// test/matching_test.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final today = DateTime(2026, 11, 7);
  const hospitalLat = 31.5204, hospitalLng = 74.3587;

  late List<Donor> donors;

  setUp(() {
    donors = [
      makeDonor(id: 1, group: BloodGroup.oNeg, lat: 31.55), // ~3 km
      makeDonor(id: 2, group: BloodGroup.aPos, lat: 31.53), // ~1 km
      makeDonor(id: 3, group: BloodGroup.bPos, lat: 31.53), // incompatible
      makeDonor(id: 4, group: BloodGroup.oPos, lat: 31.80), // ~31 km
      makeDonor(
        id: 5,
        group: BloodGroup.oPos,
        lastDonation: today.subtract(const Duration(days: 10)),
      ), // cooling down
    ];
  });

  test('returns compatible, eligible donors in range, nearest first', () {
    final matches = findMatches(
      patient: BloodGroup.aPos,
      lat: hospitalLat,
      lng: hospitalLng,
      donors: donors,
      now: today,
    );

    expect(matches.map((m) => m.donor.id), [2, 1]);
    expect(matches.first.distanceKm, closeTo(1.0, 0.2));
  });

  test('a wider radius includes far donors', () {
    final matches = findMatches(
      patient: BloodGroup.aPos,
      lat: hospitalLat,
      lng: hospitalLng,
      donors: donors,
      now: today,
      radiusKm: 50,
    );
    expect(matches.map((m) => m.donor.id), [2, 1, 4]);
  });

  test('JSON round trip keeps the blood group label', () {
    final json = donors.first.toJson();
    expect(json['blood_group'], 'O-');
    expect(Donor.fromJson(json).bloodGroup, BloodGroup.oNeg);
  });
}
```

### Step 7: a command-line tool

```dart
// bin/match.dart
import 'dart:convert';
import 'dart:io';

import 'package:bloodbridge_rules/bloodbridge_rules.dart';

// Usage: dart run bin/match.dart A+ donors.json
Future<void> main(List<String> args) async {
  if (args case [final groupLabel, final path]) {
    final patient = BloodGroup.fromLabel(groupLabel);
    final text = await File(path).readAsString(); // async file I/O
    final list = (jsonDecode(text) as List<dynamic>)
        .cast<Map<String, dynamic>>()
        .map(Donor.fromJson) // a tear-off: same as (j) => Donor.fromJson(j)
        .toList();

    final now = DateTime.now();
    for (final donor in list) {
      final status = switch (checkEligibility(donor, now: now)) {
        Eligible() => 'eligible',
        CoolingDown(:final until) =>
          'cooling down until ${until.toIso8601String().substring(0, 10)}',
        NotEligible(:final reasons) => 'not eligible: ${reasons.join('; ')}',
      };
      print(
        '${donor.fullName.padRight(12)} ${donor.bloodGroup.label.padRight(4)}'
        '$status',
      );
    }

    final matches = findMatches(
      patient: patient,
      lat: 31.5204,
      lng: 74.3587,
      donors: list,
      now: now,
    );
    print('\n${matches.length} match(es) for patient group ${patient.label}:');
    for (final (:donor, :distanceKm) in matches) {
      print('  ${donor.fullName} (${distanceKm.toStringAsFixed(1)} km)');
    }
  } else {
    stderr.writeln('Usage: dart run bin/match.dart <group> <donors.json>');
    exitCode = 64; // the conventional "usage error" exit code
  }
}
```

```json
[
  {"id": 1, "full_name": "Ayesha Khan", "blood_group": "O-",
   "date_of_birth": "1999-03-14", "weight_kg": 58, "lat": 31.55, "lng": 74.36,
   "last_donation": null},
  {"id": 2, "full_name": "Bilal Ahmed", "blood_group": "A+",
   "date_of_birth": "1995-08-02", "weight_kg": 72, "lat": 31.53, "lng": 74.35,
   "last_donation": "2026-10-20"},
  {"id": 3, "full_name": "Hamza Ali", "blood_group": "A+",
   "date_of_birth": "2010-01-01", "weight_kg": 48, "lat": 31.52, "lng": 74.36,
   "last_donation": null}
]
```

The list pattern `[final groupLabel, final path]` checks that there are exactly two arguments and names them in one step. The `for (final (:donor, :distanceKm) in matches)` loop destructures each record. Note `"weight_kg": 58` is a JSON integer; the generated code's `(json['weight_kg'] as num).toDouble()` handles it.

### Step 8: run the quality gate

```bash
dart run build_runner build
dart format --output=none --set-exit-if-changed .
dart analyze --fatal-infos
dart test
dart run bin/match.dart A+ donors.json
```

Output when run on 7 November 2026 (the long line is wrapped here to fit the page):

```text
Formatted 11 files (0 changed) in 0.08 seconds.
Analyzing bloodbridge_rules...
No issues found!
00:00 +14: All tests passed!
Ayesha Khan  O-  eligible
Bilal Ahmed  A+  cooling down until 2027-01-18
Hamza Ali    A+  not eligible: Must be at least 18 (is 16); Must weigh at least
50 kg

1 match(es) for patient group A+:
  Ayesha Khan (3.3 km)
```

### Step 9: use it from the Flutter app

```yaml
# bloodbridge_app/pubspec.yaml
dependencies:
  flutter:
    sdk: flutter
  bloodbridge_rules:
    path: ../bloodbridge_rules     # the local package next to the app
```

```dart
// bloodbridge_app/lib/features/profile/eligibility_banner.dart
import 'package:bloodbridge_rules/bloodbridge_rules.dart';
import 'package:flutter/material.dart';

class EligibilityBanner extends StatelessWidget {
  const EligibilityBanner({super.key, required this.donor});
  final Donor donor;

  @override
  Widget build(BuildContext context) {
    final text = switch (checkEligibility(donor, now: DateTime.now())) {
      Eligible() => 'You can donate today.',
      CoolingDown(:final until) =>
        'You can donate again on ${until.day}/${until.month}/${until.year}.',
      NotEligible(:final reasons) => reasons.join('\n'),
    };
    return Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(text)));
  }
}
```

If you later add a fourth case to `Eligibility`, for example `NeedsDoctorApproval`, this widget, the admin tool and `bin/match.dart` all stop compiling until each one handles it. Chapter 19 (Flutter Fundamentals) explains the widget code; the important point here is that the rules are plain Dart that Flutter simply calls.

> **In one line:** A pure Dart package with sealed results, generated JSON, fixed-clock tests and a four-command quality gate gives every BloodBridge app one tested copy of the medical rules.

## 18.27 Dart vs TypeScript

You write TypeScript for NestJS and Next.js and Dart for Flutter, often on the same day. The two languages look alike, which is exactly why mixing them up causes bugs. This table puts them side by side.

| Topic | Dart | TypeScript |
|---|---|---|
| Types at run time | Kept (reified). `is List<int>` works. | Erased. Types vanish after compiling to JavaScript. |
| Soundness | Sound: if it compiles, a `String` is really a `String` | Not sound by design: `as`, `any` and some casts can lie |
| Null safety | Sound null safety, always on (`String` vs `String?`) | `strictNullChecks` option (on with `strict: true`) |
| Null and undefined | Only `null` | Both `null` and `undefined` |
| Escape hatch type | `dynamic` (unchecked), `Object?` (checked) | `any` (unchecked), `unknown` (checked) |
| Constants | `final` (set once), `const` (compile-time constant, deeply immutable) | `const` (binding cannot change; the object can) |
| Numbers | `int` and `double` (both `num`) | One `number` type, plus `bigint` |
| Equality | `==` only, calls `operator ==`, no type coercion | `===` (strict) and `==` (with coercion) |
| String interpolation | `'Hi $name, ${a + b}'` | `` `Hi ${name}, ${a + b}` `` |
| Typing style | Nominal: types match by declared name | Structural: types match by shape |
| Interfaces | Every class is an implicit interface; `implements` | `interface` and `type` declarations |
| Code reuse | `extends`, `implements`, `with` (mixins), extension methods | `extends`, `implements`; no built-in mixins |
| Union types | Sealed class hierarchies, enums, nullable `T?` | Union types `A \| B`, literal unions |
| Exhaustive checks | `switch` on sealed classes and enums is checked | Possible with `never` tricks, not automatic |
| Records and tuples | Records `(int, String)`, `({int id})` | Tuple types `[number, string]`, object types |
| Pattern matching | `switch` and `if-case` with destructuring | Destructuring only; no `switch` patterns |
| Constructors | Named, factory, `const`, redirecting, initialiser lists | One `constructor` per class |
| Privacy | `_name` is private to the library (file) | `private`, `protected`, `#field` |
| Enums | Real closed types with fields and methods | Numeric or string enums, often replaced by unions |
| Async | `Future<T>`, `async`/`await`, `Stream<T>`, `async*` | `Promise<T>`, `async`/`await`, async iterators |
| Parallelism | Isolates (no shared memory) | Web Workers, Node `worker_threads` |
| JSON | `jsonDecode` gives `dynamic`; models via code generation | `JSON.parse` gives `any`; validate with Zod |
| Package manager | `dart pub` and pub.dev, `pubspec.yaml` | npm/pnpm and npmjs.com, `package.json` |
| Compile targets | Native (ARM, x64), JavaScript, WebAssembly, VM | JavaScript only |
| Tooling | `dart analyze`, `dart format`, `dart fix`, `dart test` | `tsc`, ESLint, Prettier, Vitest/Jest |

> **Difference:** **Nominal vs structural typing.** In TypeScript, any object with `{ id: number; name: string }` is accepted where a `Donor` type is expected, even if it was never declared as a `Donor`. In Dart, a value is a `Donor` only if its class is `Donor` or extends, implements or mixes in `Donor`. A Dart class with the same fields but a different name is a different type. This is why Dart needs `fromJson`: a decoded map is never "accidentally" a `Donor`.

> **Difference:** **Dart `const` vs TypeScript `const`.** TypeScript's `const list = [1, 2]` only stops you reassigning `list`; `list.push(3)` still works. Dart's `final list = [1, 2]` is the same idea. Dart's `const list = [1, 2]` goes further: the list is created at compile time and is **deeply immutable**, so `list.add(3)` throws. When you translate TypeScript `const` into Dart, you almost always mean `final`.

> **Difference:** **Run-time types: Dart generics vs TypeScript generics.** In TypeScript, `Array<number>` and `Array<string>` are the same thing at run time, so you cannot check `if (x instanceof Array<number>)`. Dart keeps the type argument, so `x is List<int>` really checks it, and a `List<int>` refuses to store a `String` even through a `dynamic` reference.

> **Common mistake:** Carrying the TypeScript habit of "if it type-checks, the JSON is right" into Dart, or the reverse. In TypeScript, `const d = (await res.json()) as Donor` compiles but checks nothing, which is why Chapter 15 recommends Zod. In Dart, `json['age'] as int` really is checked, and throws at run time if the API sent `"25"`. Validate at the boundary in both languages: Zod in TypeScript, typed `fromJson` (generated or hand-written) in Dart.

> **Real-world example:** In **ScamShield AI**, the FastAPI server returns a verdict object, the Next.js admin dashboard reads it in TypeScript and the Flutter app reads it in Dart. The team keeps one description of the JSON shape (the OpenAPI schema FastAPI generates) and writes or generates a Zod schema for the dashboard and a `freezed` model for the app from it. When a field changes, both sides fail loudly in development instead of showing wrong data to users.

> **In one line:** Dart and TypeScript share syntax and async style, but Dart is sound, nominal and keeps types at run time, while TypeScript is structural and erases types, so validate JSON at the boundary in both.

> **Looking ahead:** AI coding assistants already write a lot of Dart and TypeScript, and the Dart team has released a server that lets such assistants run the analyser, the formatter and tests directly. Expect strongly typed languages with good tooling, like Dart and TypeScript, to work especially well with AI tools, because the analyser catches many wrong suggestions before you run them. Expect the assistant to do more of the typing and you to do more of the reviewing. What to learn now: read Dart fluently, keep `dart analyze` clean, and write tests, because those are how you check code you did not type yourself.

## Dart cheat sheet

```bash
dart create my_app                        # console app
dart create -t package my_pkg             # library package
dart run                                  # run bin/<name>.dart
dart compile exe bin/main.dart -o app     # native executable
dart pub add pkg / dart pub add --dev pkg # add dependency / dev dependency
dart pub get / upgrade / outdated         # install / update / check versions
dart run build_runner build               # run code generators once
dart run build_runner watch               # regenerate on save
dart format .                             # format code
dart analyze --fatal-infos                # static analysis, strict
dart fix --apply                          # apply automatic fixes
dart test                                 # run tests
```

```dart
// Variables
var a = 1;            final b = DateTime.now();   const c = 3.14;
late final String d;  String? e;                  dynamic f;  Object? g;

// Null safety
e ?? 'default';       e?.length;     e!.length;    e ??= 'set if null';

// Collections
final list = [1, 2, if (ok) 3, for (final x in xs) x * 2, ...more, ?maybe];
final set = {'A+', 'O-'};             final map = {'id': 1, 'name': 'Ali'};

// Functions
int add(int a, [int b = 0]) => a + b;                      // optional positional
void send({required String to, String body = ''}) {}       // named parameters

// Classes
class Donor {
  Donor(this.name, {this.phone});                          // generative
  Donor.anonymous() : this('Anonymous');                   // named + redirecting
  factory Donor.fromJson(Map<String, dynamic> j) => Donor(j['name'] as String);
  final String name;
  final String? phone;
}
class A extends B with M implements I {}

// Records, patterns, sealed classes
(int, String) pair = (1, 'a');        ({int id, String name}) r = (id: 1, name: 'a');
final (id, label) = pair;
sealed class Shape {}
final class Circle extends Shape { Circle(this.r); final double r; }
final area = switch (shape) { Circle(:final r) => 3.14 * r * r };

// Async
Future<int> load() async { await Future.delayed(const Duration(seconds: 1)); return 1; }
Stream<int> ticks() async* { yield 1; yield 2; }
await for (final t in ticks()) { print(t); }
final result = await Isolate.run(() => heavyWork());
```

## Chapter summary

- Dart was created at Google to give large apps a fast, structured language. It runs in a VM with a JIT compiler (hot reload in development) and compiles AOT to native code, JavaScript and WebAssembly.
- `dart create`, `dart run`, `dart compile` and `dart pub` manage projects; `pubspec.yaml` declares dependencies and `pubspec.lock` records exact versions.
- `var` infers a type, `final` assigns once, `const` creates compile-time, deeply immutable values, and `late` promises a value before first use.
- Sound null safety separates `String` from `String?`. The operators `?.`, `??`, `??=` and `!`, plus type promotion, let you handle null safely. `!` is a promise that crashes if broken.
- Collections support collection `if`, collection `for`, spread and null-aware elements, which is how Flutter builds widget lists.
- Functions take positional, optional positional and named parameters; `required` makes named parameters mandatory. Functions are values, so closures and callbacks are everywhere.
- Classes have generative, named, factory, `const` and redirecting constructors, initialiser lists and super parameters. Override `==` and `hashCode` together, or generate them.
- `extends` inherits implementation, `implements` promises an interface (every class is one), and `with` mixes in reusable behaviour. Extension methods add methods to existing types.
- Enhanced enums carry fields and methods; generics are reified, so type arguments exist at run time.
- Dart 3 records, patterns, sealed classes and class modifiers let you model "one of these cases" with exhaustive `switch` checked by the compiler.
- Throw `Exception`s for expected problems, let `Error`s reveal bugs, and consider sealed `Result` types when callers must handle failure.
- `Future` and `async`/`await` handle single async results on one thread; `Stream` handles many; `StreamController` and `async*` create streams. Isolates give real parallelism, and `Isolate.run` is the easy way to use them.
- Every file is a library; `lib/src/` is private by convention; `export` defines the public API; `part` is used mainly for generated code.
- Flutter has no run-time reflection, so `build_runner` generates code: `json_serializable` for JSON and `freezed` for immutable models, `copyWith`, equality and unions.
- `package:test` provides `test`, `group`, `setUp` and matchers; pass "now" as a parameter and use fakes so tests are fast and repeatable.
- `dart format`, `dart analyze`, `dart fix` and `dart test` form the quality gate, configured by `analysis_options.yaml`.
- Dart differs from TypeScript in soundness, nominal typing, run-time generics, `const` and constructors. Those differences are where cross-language bugs come from.

## Key terms

| Term | Simple meaning |
|---|---|
| Dart SDK | The tools and libraries for running and building Dart code |
| JIT compilation | Compiling while the program runs; gives hot reload in development |
| AOT compilation | Compiling to machine code before running; gives fast release apps |
| `pubspec.yaml` | The file that names a package and lists its dependencies |
| pub.dev | The public registry of Dart and Flutter packages |
| `final` | A variable that can be assigned only once |
| `const` | A value fixed at compile time and deeply immutable |
| `late` | A promise that a non-nullable variable will be set before it is read |
| Sound null safety | A guarantee that a non-nullable type can never hold null |
| Type promotion | The analyser treating a variable as a narrower type after a check |
| Null assertion (`!`) | Telling the compiler "this is not null"; crashes if wrong |
| Cascade (`..`) | Calling several members on the same object in one expression |
| Collection `if` / `for` | Adding list, set or map elements conditionally or in a loop |
| Named parameter | A parameter passed by name in `{}`; optional unless `required` |
| Initialiser list | Code after `:` in a constructor that runs before the body |
| Factory constructor | A constructor that can return a cached or different object |
| Mixin | A reusable set of members added to a class with `with` |
| Extension method | A method added to an existing type without changing it |
| Enhanced enum | An enum with fields, constructors and methods |
| Reified generics | Generic type arguments that still exist at run time |
| Record | A fixed-size, anonymous, immutable group of values |
| Pattern | A shape that a value is matched against and destructured with |
| Sealed class | A class whose subtypes are all known, enabling exhaustive `switch` |
| Class modifier | `base`, `interface`, `final`, `sealed`, `mixin`: rules for how a class can be used |
| `Future` | A value that will be available later |
| `Stream` | A sequence of values delivered over time |
| Event loop | The loop that runs microtasks and events one at a time on an isolate |
| Isolate | An independent Dart worker with its own memory, communicating by messages |
| Library | A Dart file and its parts; the unit of privacy |
| `part` / `part of` | Splitting one library across several files, mainly for generated code |
| Code generation | Tools writing source code for you before compilation |
| `build_runner` | The tool that runs Dart code generators |
| `json_serializable` | A generator for `fromJson` and `toJson` code |
| `freezed` | A generator for immutable data classes, `copyWith`, equality and unions |
| Matcher | An object that describes what a test expects, such as `isA<T>()` |
| Fake | A simple hand-written stand-in for a real dependency in tests |
| Lint | A rule that flags suspicious or badly styled code |
| `analysis_options.yaml` | The file that configures the analyser, lints and formatter |

## Exercises

1. Create a console app with `dart create`, change `bin/` to print your name and today's date, then compile it with `dart compile exe` and compare the start-up time of `dart run` with the native executable.
2. Write a function `String greet(String? name)` that returns `'Hello, guest'` when `name` is null or empty, using only `??` and `?.` (no `if`). Then rewrite it with type promotion and an `if`, and explain which is clearer.
3. Given a list of donor maps, use collection `for`, collection `if` and `where`/`map` to build a list of names of `O-` donors under 10 km away. Write it once with loops and once with the functional methods.
4. Write a `Medicine` class for Pillpoint with a `const` constructor, a named constructor `Medicine.generic(String name)`, a factory `Medicine.fromJson`, and correct `==` and `hashCode`. Prove with `Set` that two equal medicines are stored once.
5. Create a `Lockable` mixin with `lock()`, `unlock()` and an `isLocked` getter, and use it in two NOX classes, `Phone` and `Tablet`. Explain why a mixin fits better here than inheritance.
6. Write an extension method `String.toTitleCase()` and an extension type `DonorId` that wraps an `int`. Show that a plain `int` cannot be passed where a `DonorId` is required.
7. Model a ScamShield AI verdict as a sealed class with `Safe`, `Suspicious(double score)` and `Scam(String reason)`. Write a `switch` expression that returns a message for each case, then add a fourth case and observe the compile error.
8. Write a function that returns a record `({int total, int eligible})` for a list of donors, and destructure it at the call site.
9. Write `Future<String> fetchWithRetry(Future<String> Function() call, {int attempts = 3})` that retries on exception with a growing delay. Test it with a fake that fails twice and then succeeds.
10. Create a `StreamController<double>` that emits simulated GPS speeds for a NOX device, use `where` and `map` to turn speeds above 80 km/h into alert strings, and listen to the result. Then rewrite the source as an `async*` generator.
11. Parse a 50 MB JSON file (generate one with a script) on the main isolate and with `Isolate.run`, and measure the difference in how long the main isolate is blocked.
12. Convert the `Medicine` class from exercise 4 to `freezed` with `fromJson`. Run `build_runner`, use `copyWith`, and write a test that checks a JSON round trip.
13. Extend `bloodbridge_rules` from section 18.26 with a rule that donors with a recent tattoo (within 6 months) are not eligible. Add the field to `Donor`, regenerate, add at least three tests, and keep the quality gate green.
14. Set up `analysis_options.yaml` with `strict-casts`, `strict-inference`, `strict-raw-types` and `very_good_analysis` on an existing Dart or Flutter project. Run `dart fix --apply`, then fix the remaining issues by hand and write down the three most useful problems the analyser found.

## Interview questions

> **Interview:** What is sound null safety in Dart, and how is it different from TypeScript's `strictNullChecks`?

Sound null safety means the type system guarantees that a variable of a non-nullable type such as `String` can never contain null, at compile time and at run time. You must write `String?` to allow null, and the compiler forces you to handle the null case before using the value, through checks with type promotion, `?.`, `??` or the `!` assertion. Because it is sound, the compiler can also remove null checks from the generated code. TypeScript's `strictNullChecks` gives similar compile-time checks, but TypeScript is deliberately unsound: an `as` cast, an `any` value or untyped JSON can put `null` or `undefined` into a variable typed as `string`, and nothing checks it at run time. In Dart, the only ways to break the guarantee are explicit: `!` and `late`, both of which throw immediately if the promise is broken.

> **Interview:** Explain the difference between `final` and `const` in Dart.

Both mean the variable cannot be reassigned. A `final` variable is assigned once, at run time, so `final now = DateTime.now();` is fine, and the object it points to can still be mutable, so `final list = [1]; list.add(2);` works. A `const` value must be known at compile time, is deeply immutable, and is canonicalised: two identical `const` expressions are the same object in memory. That is why Flutter developers write `const` widgets: Flutter can skip rebuilding them because the instance never changes. Use `final` by default and `const` for values that are truly fixed when the code is written.

> **Interview:** What are the different kinds of constructors in Dart, and when would you use a factory constructor?

Dart has generative constructors (the normal kind, often using `this.field` initialising formals), named constructors such as `Donor.fromJson` to give a class several clearly named ways to be created, `const` constructors for compile-time constant instances, redirecting constructors that forward to another constructor with `: this(...)`, and factory constructors. A generative constructor always creates a new instance of exactly that class. A factory constructor is a normal function body that must return an instance, so it can return a cached object, a subclass, or an object built after validating or converting input. Typical uses are `fromJson` methods, singletons and caches, and returning a different implementation depending on a parameter. Initialiser lists and `assert`s let generative constructors set final fields and check arguments before the body runs.

> **Interview:** What is the difference between `extends`, `implements` and `with`?

`extends` creates a subclass that inherits the parent's fields and method implementations, and a class can extend only one class. `implements` treats another class as an interface: you get none of its code and must implement every member yourself, but you can implement many interfaces. In Dart, every class implicitly defines an interface, so any class can be implemented, which is very useful for fakes in tests. `with` applies mixins, which copy a set of members into your class; you can use several, and they are applied in order, so later mixins override earlier ones. A good rule is: `extends` for a true "is a" relationship, `implements` for a contract, and `with` for reusable behaviour shared across unrelated classes.

> **Interview:** What are sealed classes and why are they useful in a Flutter app?

A sealed class is an abstract class whose direct subtypes must all be declared in the same library. Because the compiler knows the complete list of subtypes, a `switch` over a sealed type is checked for exhaustiveness: if a case is missing, the code does not compile. In a Flutter app, this fits UI state perfectly. A screen state can be `Loading`, `Loaded(data)` or `Failed(error)`, and the widget's `switch` must handle all three. When someone adds a new state later, every place that switches on it becomes a compile error until it is handled, so you never ship a screen that silently shows nothing for the new case. Combined with patterns, you can also destructure each case's fields directly in the `switch`.

> **Interview:** How does asynchronous code work in Dart? Does `async` make code run in parallel?

Each isolate runs one thread with an event loop. A `Future` represents a value that will be available later, and `await` pauses the current function until it completes, letting the event loop run other work in the meantime, such as handling taps or painting frames. Before each event, the loop drains the microtask queue, which is where future completions are scheduled. None of this is parallel: it is concurrency on one thread, which is ideal for I/O such as HTTP requests or database calls, because waiting costs no CPU. A CPU-heavy function marked `async` still blocks the isolate while it computes. For real parallelism you use isolates, which have their own memory and communicate by messages, and `Isolate.run` is the simplest way to run one computation on another core and get the result back as a `Future`.

> **Interview:** What is the difference between a `Future` and a `Stream`, and between single-subscription and broadcast streams?

A `Future` delivers one result or one error, once. A `Stream` delivers zero or more values over time, then optionally an error and a done signal, so it models things like Socket.IO messages, GPS updates or a list of search results that updates as you type. A single-subscription stream allows only one listener and buffers events until someone listens, which suits a file being read or an HTTP response body. A broadcast stream allows many listeners but does not buffer, so a listener only receives events emitted after it subscribed, which suits app-wide events such as "connection status changed". You create custom streams with a `StreamController` (or `StreamController.broadcast`) or with an `async*` generator, and you must cancel subscriptions and close controllers to avoid leaks.

> **Interview:** Why does Flutter use code generation for JSON instead of reflection, and what do `json_serializable` and `freezed` give you?

Flutter disables `dart:mirrors`, Dart's run-time reflection library, because reflection prevents tree shaking: the compiler could no longer prove which code is unused and remove it, so apps would be much larger and slower to start. Instead, `build_runner` runs generators before compilation that write plain Dart code into `.g.dart` and `.freezed.dart` part files. `json_serializable` generates `fromJson` and `toJson` with correct casts, key renaming, defaults and enum mapping. `freezed` generates immutable data classes with value equality, `hashCode`, `toString`, `copyWith` and sealed union types, and uses `json_serializable` for JSON. The trade-off is a build step that must be rerun when models change, which teams handle with `build_runner watch` during development and a check in CI.

> **Interview:** How would you structure and test business logic so it can be shared between a Flutter app and other Dart tools?

I would put the logic in a pure Dart package with no Flutter dependency, with the implementation in `lib/src/` and a single entry file that exports the public API. Rules return typed results, ideally sealed classes, rather than strings or booleans, so callers must handle each outcome. Anything that varies, such as the current time or an API client, is passed in as a parameter or through an interface, which makes the logic deterministic. Tests use `package:test` with a fixed date, small builder functions for test data and hand-written fakes for interfaces, and the package runs `dart format --set-exit-if-changed`, `dart analyze --fatal-infos` and `dart test` in CI. The Flutter app and other tools then depend on it through a `path:` or Git dependency, so there is exactly one tested copy of the rules.
