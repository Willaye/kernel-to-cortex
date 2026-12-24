# Chapter 55: Swift and SwiftUI

Flutter lets you ship one Dart codebase to Android and iOS, and for most of your projects that is the right choice. But every Flutter developer meets Swift sooner or later. A plugin needs a small piece of native iOS code. A client wants a home-screen widget, an Apple Watch app or a Live Activity on the lock screen, which Flutter cannot draw. A company hiring "iOS engineers" expects Swift and SwiftUI, not Dart. And when NOX needs background location on iPhones, the rules that decide whether your app keeps running are written for Swift developers first.

Swift is Apple's main language for iPhone, iPad, Mac, Apple Watch, Apple TV and Vision Pro apps. It is also open source and runs on Linux, Windows, Android and in the browser through WebAssembly, so you can write servers and command-line tools in it too. **SwiftUI** is Apple's modern UI framework. If you know Flutter, SwiftUI will feel familiar very quickly: you describe the screen as a tree of small views, state changes rebuild the parts that depend on it, and the framework works out what to redraw.

This chapter teaches Swift from the first line to the parts that trip up experienced developers: optionals, value types, protocols and generics, automatic reference counting, typed errors, async/await, actors and the strict data-race checking of Swift 6. Then it builds SwiftUI apps with state, navigation, lists, networking and SwiftData storage, tests them, and walks through releasing to the App Store. Throughout, it compares each idea with Dart, TypeScript and Python, so you can reuse what you already know.

**What you will learn in this chapter**

- Why Apple created Swift to replace Objective-C, and how the language grew from 2014 to Swift 6.4
- Installing the toolchain with Xcode on a Mac or Swiftly on Linux, and running your first program
- Swift syntax: `let` and `var`, types, strings, control flow, `switch` with pattern matching, functions, closures and collections
- Structs, classes, enums with associated values, protocols, extensions and generics, including `some` and `any`
- Optionals, error handling with `throws` and typed throws, and memory management with ARC
- Concurrency: `async`/`await`, tasks, task groups, cancellation, actors, `@MainActor`, `Sendable` and Swift 6 strict concurrency
- Swift Package Manager, project structure, Swift Testing and XCTest
- SwiftUI: views and modifiers, `@State`, `@Binding`, `@Observable`, `@Environment`, lists, `NavigationStack`, networking and SwiftData
- A small server API with Vapor, so you see Swift on the backend
- Signing, TestFlight and App Store release
- How Swift and SwiftUI compare with Dart and Flutter, TypeScript and Python
- A complete food delivery order tracker app built end to end

> **Analogy:** Think of a hospital. The **wards** are your values: each patient gets their own copy of a chart, and writing on one chart never changes another. That is a Swift **struct**. The **shared equipment**, like the one MRI machine, is a **class**: many departments hold a reference to the same machine, and the hospital counts how many departments still need it before it is switched off. That is ARC. Each **specialist's office** lets in one patient at a time, so two doctors never edit the same file at once: that is an **actor**. The **front desk** is the main actor, where everything the patient sees happens. And the **reception screen** that updates itself whenever a patient's status changes is SwiftUI. We will come back to this hospital throughout the chapter.

## 55.1 The problem Swift solved and a short history

### Life before Swift: Objective-C

Before 2014, almost every iPhone and Mac app was written in **Objective-C**. Objective-C was created in the early 1980s by Brad Cox and Tom Love. It added Smalltalk-style messages to the C language. NeXT, the company Steve Jobs started after leaving Apple, used it for its operating system, and when Apple bought NeXT in 1997 that system became the base of macOS and later iOS.

Objective-C worked, but it carried all of C with it. A typical line looked like this:

```text
NSString *name = [[NSString alloc] initWithFormat:@"Order %d", orderId];
[label setText:name];
```

Square brackets send messages, `@` marks Objective-C strings, `*` marks pointers, and every class needs a separate header file (`.h`) and implementation file (`.m`). Sending a message to `nil` silently did nothing, which hid bugs. Arrays could hold any object, so the compiler could not tell you that you put a number into a list of names. Memory was managed by hand with `retain` and `release` until 2011.

> **From the past:** At WWDC in June 2011, Apple introduced **Automatic Reference Counting (ARC)** for Objective-C, shipping with Xcode 4.2 and iOS 5. Until then, iOS developers wrote `retain`, `release` and `autorelease` calls by hand to tell the system when an object was still needed. Forget a `release` and the app leaked memory until iOS killed it. Release one time too many and the app crashed later, far from the real bug, which made these crashes very hard to find. ARC moved that work into the compiler: it reads your code and inserts the retain and release calls itself. Apple shipped a migration tool in Xcode to convert old projects. The lesson is that the safest memory rule is one the compiler applies for you. Swift was designed with ARC from its first day, and you will meet it again in section 55.5.

> **The problem it solved:** **Chris Lattner**, who had created the LLVM compiler project as a student and then led Apple's developer tools team, started working on a new language in his spare time in 2010. Apple announced **Swift** at WWDC on 2 June 2014, and Swift 1.0 shipped with Xcode 6 that September. The goals were safety, speed and a modern syntax. Swift made `nil` impossible unless a type says so (optionals), checked array bounds and integer overflow, inferred types, removed header files, and still worked with every existing Objective-C framework so that companies could move one file at a time. It compiles through LLVM to fast native machine code, with no virtual machine and no garbage collector.

### The versions that matter

| Year | Version | What changed |
|---|---|---|
| 2014 | Swift 1.0 | First release with Xcode 6 |
| 2015 | Swift 2 | `guard`, `defer`, `throws`/`try`/`catch`, protocol extensions; open-sourced in December with Linux support |
| 2016 | Swift 3 | API naming rules applied everywhere, many source-breaking renames |
| 2017 | Swift 4 | `Codable` for JSON, better strings |
| 2019 | Swift 5.0 / 5.1 | ABI stability; `some` types, property wrappers and result builders, which made SwiftUI possible |
| 2021 | Swift 5.5 | `async`/`await`, structured concurrency, actors |
| 2023 | Swift 5.9 | Macros, which power `@Observable` and SwiftData |
| 2024 | Swift 6.0 | Swift 6 language mode with complete data-race safety, typed throws, Swift Testing |
| 2025 | Swift 6.2 | "Approachable concurrency": main actor by default option, `@concurrent`, `InlineArray`, `Span` |
| 2026 | Swift 6.3 | Official Swift SDK for Android, `@c` attribute for C interoperability |
| 2026 | Swift 6.4 | Swift Build becomes SwiftPM's default build system, `Subprocess` 1.0, async code in `defer` |

At the time of writing, the current release is **Swift 6.4** (September 2026), shipped with **Xcode 27**. Check swift.org for the latest point release before you start a new project.

> **From the past:** In September 2016 **Swift 3** shipped with a change the community called the "Great Renaming". The Swift evolution proposal SE-0005 changed how thousands of Objective-C APIs appeared in Swift, so `UIColor.redColor()` became `UIColor.red` and `array.appendContentsOf(x)` became `array.append(contentsOf: x)`. Almost every Swift file in the world stopped compiling. Xcode 8 included a migrator and allowed a temporary Swift 2.3 mode, but teams with large apps spent days or weeks on the upgrade, and many third-party libraries lagged behind. The Swift team learned from it: later versions added **language modes**, so a new compiler can still build old code in an older mode, and Swift 6 strict concurrency was made opt-in per module. The lesson for your own APIs is the same: break callers once, deliberately, with a migration path, and not a little in every release.

> **From the past:** On 3 December 2015 Apple published Swift as **open source** under the Apache 2.0 licence, on GitHub. The release included the compiler, the standard library, a new **Swift Package Manager**, and the core libraries, including a port of Foundation, so that Swift programs could run on **Linux** for the first time. Within weeks, community projects started server frameworks: the first commit of **Vapor** was made in early 2016, and Vapor 1.0 followed that September. Opening the language also opened its design. Changes now go through public **Swift Evolution** proposals, numbered SE-0001 onwards, discussed on the Swift Forums. That is why this chapter can cite proposal numbers: anyone can read why a feature exists and what was rejected.

### Where Swift runs today

- **Apple platforms**: iOS, iPadOS, macOS, watchOS, tvOS and visionOS. This is where most Swift jobs are.
- **Servers**: Vapor and Hummingbird are the main web frameworks, built on Apple's SwiftNIO networking library.
- **Linux and Windows**: command-line tools and services.
- **Android**: since Swift 6.3 there is an official Swift SDK for Android, used mainly to share business logic.
- **WebAssembly** and **embedded** chips: younger, but growing every release.

> **Key idea:** Swift is a compiled, statically typed, memory-safe language with value types at its centre. Apple created it to keep the speed of C and the reach of Objective-C's frameworks while making whole classes of crashes (null pointers, buffer overruns, data races) compile errors instead.

> **In one line:** Swift replaced Objective-C with a safer, faster, modern language that still talks to every Apple framework.

## 55.2 Installing the toolchain and the first program

### On a Mac: Xcode

To build apps for iPhone you need a Mac and **Xcode**, Apple's IDE. Install it from the Mac App Store or from developer.apple.com. Xcode contains the Swift compiler, the iOS SDKs, the Simulator, Interface Builder, Instruments for profiling and the tools to sign and upload apps.

```bash
# After installing Xcode, select it and accept the licence once.
sudo xcode-select -s /Applications/Xcode.app
sudo xcodebuild -license accept

# Check what you have.
swift --version
xcodebuild -version

# List the simulators you can run.
xcrun simctl list devices available
```

> **Warning:** You cannot build or sign an iOS app for the App Store on Linux or Windows. Apple's SDKs and signing tools only run on macOS. If you do not own a Mac, you can learn the Swift language on Linux (below), rent a cloud Mac, or use a CI service with macOS runners such as GitHub Actions for builds. For real SwiftUI work, plan to get a Mac.

### On Linux: Swiftly

Your own machine runs Linux, and Swift runs there too. **Swiftly** is the official toolchain manager, similar to `nvm` for Node or `uv` for Python versions. The command below is the one published on swift.org/install:

```bash
# Download and set up swiftly, then install the latest stable Swift.
curl -O https://download.swift.org/swiftly/linux/swiftly-$(uname -m).tar.gz && \
tar zxf swiftly-$(uname -m).tar.gz && \
./swiftly init --quiet-shell-followup && \
. "${SWIFTLY_HOME_DIR:-$HOME/.local/share/swiftly}/env.sh" && \
hash -r

swift --version          # Swift version 6.4.x
swiftly list             # toolchains you have installed
swiftly install latest   # update later
swiftly use 6.4          # switch between versions
```

If you prefer not to install anything, the official Docker image works well for learning:

```bash
docker run --rm -it -v "$PWD":/work -w /work swift:latest bash
```

For an editor, install the official **Swift extension** for VS Code. It is also published on the Open VSX registry, so it works in Cursor, Kiro and other editors built on VS Code. It uses **SourceKit-LSP**, the Swift language server, for completion and errors.

> **Difference:** **Xcode vs VS Code with the Swift extension.** Xcode is the only tool that builds, signs and uploads iOS apps, runs SwiftUI previews and the Simulator, and opens `.xcodeproj` projects. VS Code with the Swift extension works on any operating system for Swift packages: command-line tools, server code and libraries, with debugging and test running. Use Xcode for Apple apps and either one for packages.

### Your first program

A single file can run as a script:

```swift
// hello.swift
let name = "Willaye"
print("Hello, \(name)! Swift is running.")
```

```bash
swift hello.swift              # run it directly, like python hello.py
swiftc hello.swift -o hello    # or compile to a native binary
./hello
```

`\(name)` is **string interpolation**, like `${name}` in TypeScript and Dart. There is no `main` function and no semicolon. In a single script file, top-level code runs from top to bottom.

For anything bigger than one file, create a **package** with Swift Package Manager (SwiftPM), the build tool that ships with Swift:

```bash
mkdir OrderCLI && cd OrderCLI
swift package init --name OrderCLI --type executable
swift run OrderCLI
```

That creates this layout:

```text
OrderCLI/
├── Package.swift          # the manifest: name, targets, dependencies
└── Sources/
    └── OrderCLI/
        └── main.swift     # the program's entry point
```

`swift run` compiles in debug mode and runs the program. `swift build -c release` builds an optimised binary into `.build/release/`. Section 55.7 covers packages in full.

> **Try it:** Install Swift with Swiftly or Docker, then start the **REPL** by typing `swift repl` (on some setups plain `swift` does the same). Type `let x = 0.1 + 0.2` and then `x == 0.3`. Then type `Int.max + 1`. The first shows the same floating-point surprise you saw in Chapter 1. The second does not wrap around: Swift refuses to compile it, and the same overflow at run time stops the program instead of producing a wrong number.

## 55.3 Syntax, types, control flow, functions and collections

### Constants, variables and type inference

```swift
let appName = "foodpanda clone"   // constant: can never be reassigned
var cartCount = 0                 // variable
cartCount += 1

let price: Double = 450           // explicit type annotation
let quantity = 3                  // inferred as Int
let total = price * Double(quantity)   // no automatic Int -> Double conversion
print("Total: Rs \(total)")
```

Swift prefers `let`. The compiler warns you when a `var` is never changed. Like Dart's `final` and TypeScript's `const`, `let` stops reassignment. Unlike them, `let` on a **struct** also makes its contents unchangeable, which you will see in section 55.4.

Swift never converts numbers for you. `price * quantity` with a `Double` and an `Int` is a compile error. This feels strict at first, but it removes a family of silent rounding bugs.

> **Difference:** **`let` vs `var`.** `let` declares a constant that is set once. `var` declares a variable that can change. With value types such as structs and arrays, `let` also freezes the whole value: you cannot append to a `let` array or change a field of a `let` struct. With classes, `let` only freezes the reference, so you can still change the object's properties. Start with `let` and change to `var` only when the compiler tells you that you need it.

### Basic types

| Swift | Meaning | Dart | TypeScript |
|---|---|---|---|
| `Int` | 64-bit integer on modern devices | `int` | `number` |
| `Double` | 64-bit floating point | `double` | `number` |
| `Bool` | `true` or `false` | `bool` | `boolean` |
| `String` | Unicode text, a value type | `String` | `string` |
| `Character` | One user-visible character | none | none |
| `[Int]` | Array of Int | `List<int>` | `number[]` |
| `[String: Int]` | Dictionary | `Map<String, int>` | `Record<string, number>` |
| `Set<String>` | Set | `Set<String>` | `Set<string>` |
| `(Int, String)` | Tuple | Record `(int, String)` | `[number, string]` |
| `Int?` | Optional Int (may be `nil`) | `int?` | `number \| undefined` |

Integer arithmetic **traps** on overflow: `Int.max + 1` at run time stops the program with an error instead of wrapping to a negative number. If you really want wrapping, use the overflow operators `&+`, `&-` and `&*`.

> **From the past:** In February 2016 iPhone users found that setting the date on a 64-bit iPhone, iPad or iPod touch back to **1 January 1970** made the device get stuck on the Apple logo when restarted. A normal restart did not fix it, and many people had to take their phones to Apple. Apple confirmed the problem and fixed it in iOS 9.3. Apple did not publish the exact cause, but 1 January 1970 is "time zero" for Unix clocks, and the widely shared explanation was that a time zone ahead of UTC pushed the stored time below zero, where some system code did not expect it. The lesson is that boundary values in dates and numbers need deliberate handling and tests. In Swift, use `Date` and `Calendar` instead of raw seconds, and let overflow trap loudly rather than produce a silent wrong value.

### Strings

Swift strings are full Unicode. A `Character` is what a reader sees as one letter, even when it is built from several Unicode code points, such as an emoji with a skin tone.

```swift
let greeting = "سلام Willaye 👋🏽"
print(greeting.count)                 // counts visible characters, not bytes
print(greeting.utf8.count)            // the number of UTF-8 bytes
print(greeting.contains("Willaye"), greeting.uppercased())
```

You cannot write `greeting[2]`. Because characters have different byte lengths, Swift makes you walk with a `String.Index`. In practice you use methods like `prefix(_:)`, `dropFirst()`, `split` and `firstIndex(of:)`.

### Control flow

```swift
let deliveryMinutes = 42

if deliveryMinutes < 30 {
    print("Fast")
} else if deliveryMinutes < 60 {
    print("Normal")
} else {
    print("Late")
}

// Ranges: 1...5 includes 5, 1..<5 stops before 5.
for i in 1...3 {
    print("Rider check \(i)")
}

// if and switch can be expressions (Swift 5.9+).
let label = if deliveryMinutes > 45 { "late" } else { "on time" }
print(label)
```

Conditions need no brackets but always need braces. There is no C-style `for (i = 0; i < n; i++)` loop.

### `switch` and pattern matching

`switch` in Swift is far more powerful than in Dart before version 3 or in TypeScript. It must be **exhaustive** (cover every case), it does not fall through, and each case can match ranges, tuples and conditions.

```swift
func describe(minutes: Int, isRaining: Bool) -> String {
    switch (minutes, isRaining) {
    case (0..<20, _):
        return "Very fast"
    case (20..<45, false):
        return "Normal"
    case (20..<45, true):
        return "Normal, raining"
    case let (m, _) where m >= 90:
        return "Very late: \(m) minutes"
    default:
        return "Slow"
    }
}

print(describe(minutes: 30, isRaining: true))   // Normal, raining
```

`_` means "anything", and `case let ... where` binds a value and adds a condition.

### `guard` and early exit

`guard` checks a condition and must leave the current scope if it fails. It keeps the "happy path" unindented.

```swift
func placeOrder(items: [String], balance: Double, total: Double) -> String {
    guard !items.isEmpty else { return "Cart is empty" }
    guard balance >= total else { return "Not enough balance" }
    return "Order placed with \(items.count) items"
}
```

### Functions and argument labels

Swift functions have **argument labels**. A parameter has an external label used by callers and an internal name used inside the body. This makes calls read like sentences.

```swift
// "to" is the label callers write; "recipient" is the name inside.
func send(_ message: String, to recipient: String, retries: Int = 2) -> Bool {
    print("Sending '\(message)' to \(recipient), retries: \(retries)")
    return true
}

send("Your rider is near", to: "+923001234567")
send("Order delivered", to: "+923001234567", retries: 0)
```

Functions can also return tuples such as `(min: Int, max: Int)`, and an `inout` parameter, passed as `&value`, lets a function change the caller's variable.

`_` as the label means "no label". The Swift API Design Guidelines, applied in Swift 3, ask you to name functions so that the call site reads clearly: `send(_:to:)` is the function's full name.

> **Common mistake:** Writing Swift functions like Dart or TypeScript functions, for example `func sendMessage(message: String, recipient: String)`, which forces callers to write `sendMessage(message: "Hi", recipient: "Ali")`. It works, but it repeats words and looks foreign to Swift developers in code review. Use `_` for a first argument that the function name already describes, and use short prepositions for the others: `send("Hi", to: "Ali")`.

### Closures

A **closure** is an unnamed function, like an arrow function in TypeScript. Swift has a short syntax for closures passed as the last argument, called a **trailing closure**.

```swift
let prices = [450, 1200, 300, 800]

let sorted = prices.sorted { a, b in a > b }    // trailing closure
let cheap = prices.filter { $0 < 500 }          // $0 is the first argument
let withTax = prices.map { Double($0) * 1.17 }
let total = prices.reduce(0, +)                 // an operator is a function too

print(sorted, cheap, withTax, total)
```

Closures that are stored and called later are **escaping** and must be marked `@escaping` in the parameter type. You will see why this matters for memory in section 55.5.

### Collections

Arrays, dictionaries and sets are **value types**. Assigning one copies it (cheaply, as you will see), so changing the copy never changes the original.

```swift
var menu = ["Biryani", "Karahi"]
var copy = menu
copy.append("Nihari")
print(menu.count, copy.count)   // 2 3: the original did not change

var stock: [String: Int] = ["Panadol": 40, "Brufen": 0]
stock["Flagyl"] = 12                     // insert
stock["Brufen", default: 0] += 5         // update with a default
if let panadol = stock["Panadol"] {      // lookup returns an optional
    print("Panadol in stock: \(panadol)")
}
// Higher-order functions chain like in Dart and TypeScript.
let inStock = stock.filter { $0.value > 0 }.map(\.key).sorted()
print(inStock)
```

`\.key` is a **key path**, a typed reference to a property. `map(\.key)` is the same as `map { $0.key }`. Key paths appear again in SwiftUI and SwiftData.

> **In one line:** Swift syntax is short and strict: constants by default, no implicit number conversions, exhaustive `switch`, labelled arguments and value-type collections.

## 55.4 Structs, classes, enums, protocols and generics

### Structs: values with behaviour

Most Swift types you write will be **structs**. A struct groups data and methods, like a class, but it is a **value type**: assigning or passing it makes a copy.

```swift
struct MenuItem {
    let id: Int
    var name: String
    var price: Double
    var isAvailable = true            // default value

    // Computed property: calculated each time it is read.
    var priceWithTax: Double { price * 1.17 }

    // Methods that change a struct must be marked mutating.
    mutating func applyDiscount(percent: Double) {
        price -= price * percent / 100
    }
}

// Structs get a memberwise initialiser for free.
var biryani = MenuItem(id: 1, name: "Chicken Biryani", price: 650)
var copy = biryani
copy.applyDiscount(percent: 10)
print(biryani.price, copy.price)    // 650.0 585.0

let fixed = MenuItem(id: 2, name: "Raita", price: 80)
// fixed.price = 70   // error: fixed is a let constant
```

**Copy-on-write** makes this cheap. Arrays, strings and dictionaries share their storage until one copy is changed, and only then is the data really copied. So passing a large array to a function costs almost nothing.

### Classes: shared references

A **class** is a reference type. Two variables can point to the same object, and a change through one is visible through the other. Classes support **inheritance**, `deinit` (code that runs when the object is freed) and identity checks with `===`.

```swift
class RiderSession {
    let riderId: String
    var latitude = 0.0
    var longitude = 0.0

    init(riderId: String) {          // classes need an explicit init
        self.riderId = riderId
    }

    func move(lat: Double, lng: Double) {   // no mutating needed
        latitude = lat
        longitude = lng
    }

    deinit {
        print("Session for \(riderId) freed")
    }
}

let a = RiderSession(riderId: "R-17")
let b = a                      // same object, not a copy
b.move(lat: 24.86, lng: 67.00)
print(a.latitude)              // 24.86
print(a === b)                 // true: same instance
```

Subclasses use `override` for methods they replace. Mark classes `final` unless you plan for subclassing: it documents intent and lets the compiler call methods directly.

> **Difference:** **Struct vs class.** A **struct** is a value: each variable owns its own copy, there is no inheritance, and a `let` struct cannot change at all. It is stored efficiently and is safe to share between threads because nobody else can change your copy. A **class** is a reference: variables share one object, it supports inheritance and `deinit`, and its lifetime is managed by ARC. Apple's guidance is to use structs by default and choose a class when you need shared identity (one live connection, one cache, one view model that several screens watch), inheritance from a framework class, or Objective-C interoperability.

> **Common mistake:** Making every model a class because that is how Java, TypeScript and Dart code usually looks. Then one screen edits an order "copy" and another screen's order changes too, because both held the same reference. In Swift, make data models (orders, products, API responses) structs. Use classes for things with identity and a lifetime, such as a network client or an `@Observable` view model.

### Enums with associated values

Swift enums are much more than named numbers. Each case can carry its own data, called **associated values**. This is the same idea as Dart 3 sealed classes or TypeScript discriminated unions, in one line per case.

```swift
import Foundation   // for Date

enum OrderStatus {
    case placed
    case preparing(restaurant: String)
    case onTheWay(riderName: String, etaMinutes: Int)
    case delivered(at: Date)
    case cancelled(reason: String)
}

func message(for status: OrderStatus) -> String {
    switch status {                     // the compiler checks every case is handled
    case .placed:
        return "We received your order"
    case .preparing(let restaurant):
        return "\(restaurant) is cooking"
    case let .onTheWay(rider, eta):
        return "\(rider) arrives in \(eta) min"
    case .delivered:
        return "Delivered. Enjoy!"
    case .cancelled(let reason):
        return "Cancelled: \(reason)"
    }
}

print(message(for: .onTheWay(riderName: "Ali", etaMinutes: 12)))

// Raw values for simple enums, useful for JSON and databases.
enum PaymentMethod: String, CaseIterable, Codable {
    case cash, card, wallet
}
print(PaymentMethod(rawValue: "wallet") == .wallet)   // true
print(PaymentMethod.allCases.count)                    // 3
```

When you add a new case later, every `switch` that does not handle it fails to compile. That is exactly what you want when a new order status is added to an app with forty screens.

### Protocols

A **protocol** lists the properties and methods a type must have, like an interface in TypeScript or an abstract class used as an interface in Dart. Structs, classes and enums can all **conform** to protocols.

```swift
protocol Payable {
    var amount: Double { get }               // a read-only property requirement
    func receipt() -> String
}

struct CardPayment: Payable {
    let amount: Double
    let last4: String
    func receipt() -> String { "Card ****\(last4): Rs \(amount)" }
}

struct WalletPayment: Payable {
    let amount: Double
    let phone: String
    func receipt() -> String { "Wallet \(phone): Rs \(amount)" }
}

// A protocol extension gives every conforming type a default method.
extension Payable {
    var isLarge: Bool { amount > 50_000 }
}

let payments: [any Payable] = [
    CardPayment(amount: 1200, last4: "4242"),
    WalletPayment(amount: 75_000, phone: "0300-1234567"),
]
for p in payments {
    print(p.receipt(), p.isLarge ? "(needs OTP)" : "")
}
```

The standard library is built from small protocols: `Equatable` (supports `==`), `Hashable` (can be a dictionary key or in a set), `Comparable` (supports `<`), `Codable` (can convert to and from JSON), `Identifiable` (has an `id`, which SwiftUI lists need) and `CustomStringConvertible` (has a `description`). For structs and enums, the compiler writes `Equatable`, `Hashable` and `Codable` for you when all stored properties already conform.

```swift
struct Rider: Hashable, Codable, Identifiable {
    let id: UUID
    let name: String
    let rating: Double
}
```

**Extensions** add methods, computed properties and protocol conformances to any type, even types you did not write, like Dart extension methods:

```swift
extension Double {
    var rupees: String { "Rs " + formatted(.number.precision(.fractionLength(0))) }
}
print(1499.6.rupees)   // Rs 1,500 (the separator depends on the device locale)
```

This style, small protocols plus extensions plus value types, is called **protocol-oriented programming**. Apple presented it at WWDC 2015 as the preferred way to share behaviour in Swift instead of deep class hierarchies.

### Generics

A **generic** function or type works with any type that meets some rules. The rules are written as protocol **constraints**.

```swift
// T can be any type that is Comparable.
func largest<T: Comparable>(_ items: [T]) -> T? {
    guard var best = items.first else { return nil }
    for item in items where item > best { best = item }
    return best
}
print(largest([3, 9, 4]) ?? 0, largest(["kiwi", "apple"]) ?? "")

// A generic type: a small cache for any Hashable key and any value.
struct Cache<Key: Hashable, Value> {
    private var storage: [Key: Value] = [:]
    mutating func set(_ value: Value, for key: Key) { storage[key] = value }
    func get(_ key: Key) -> Value? { storage[key] }
}

var cache = Cache<String, Int>()
cache.set(40, for: "Panadol")
print(cache.get("Panadol") ?? 0)
```

A protocol can also declare an `associatedtype`, a placeholder type that each conforming type fills in. `Collection` uses one for its `Element`.

### `some` and `any`

Swift has two ways to say "a value of some type that conforms to this protocol".

```swift
// some: one specific hidden type, chosen by the function. Fast, no boxing.
func makeDefaultPayment() -> some Payable {
    CardPayment(amount: 0, last4: "0000")
}

// any: a box that can hold a different conforming type each time.
func pick(cash: Bool) -> any Payable {
    cash ? WalletPayment(amount: 500, phone: "0300") : CardPayment(amount: 500, last4: "1111")
}

// some in a parameter is short for a generic parameter.
func printReceipt(_ p: some Payable) { print(p.receipt()) }
printReceipt(makeDefaultPayment())
printReceipt(CardPayment(amount: 99, last4: "9999"))
print(pick(cash: true).receipt())
```

> **Difference:** **`some Protocol` vs `any Protocol`.** `some Payable` is an **opaque type**: the compiler knows the exact type, the caller does not, and it must be the same type every time. It is as fast as using the concrete type, and SwiftUI uses it in `var body: some View`. `any Payable` is an **existential**: a box that can hold any conforming type and can change at run time, so you can put different types in one array. The box costs a little memory and indirection, and you lose access to associated types. Prefer `some`, and use `any` when you really need mixed types together.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could model each payment method (wallet, card, bank transfer, QR) as a struct conforming to a `PaymentMethod` protocol with `validate()` and `authorize(amount:)` requirements, and the result of a payment as an enum such as `.approved(transactionId:)`, `.needsOTP(sessionId:)` or `.declined(reason:)`. When the team adds a new payment method, they add one struct. When they add a new result such as `.underReview`, the compiler lists every screen that must handle it, which is the kind of guarantee you want when money is involved.

> **In one line:** Use structs and enums for data, classes for shared identity, protocols with extensions for shared behaviour, and generics with `some` to stay fast and type-safe.

## 55.5 Optionals, errors and memory

### Optionals in depth

In Swift, a normal type can never be `nil`. A `String` always holds a string. If a value may be missing, its type must say so with `?`: `String?` is an **optional** string. Under the hood, `Optional` is just an enum with two cases, `.some(value)` and `.none`.

```swift
struct Customer {
    let name: String
    let phone: String?        // a customer may not give a phone number
    let address: Address?
}
struct Address {
    let city: String
    let postcode: String?
}

let c = Customer(name: "Sara", phone: nil,
                 address: Address(city: "Lahore", postcode: nil))

// 1. if let: unwrap into a new constant if there is a value.
if let phone = c.phone {
    print("Call \(phone)")
} else {
    print("No phone")
}

// 2. guard let: unwrap or leave early.
func sms(_ customer: Customer) -> String {
    guard let phone = customer.phone else { return "Cannot send SMS" }
    return "SMS sent to \(phone)"
}

// 3. Optional chaining: stops at the first nil and returns an optional.
let postcode = c.address?.postcode        // String?

// 4. Nil-coalescing: a default when the value is nil.
print(postcode ?? "No postcode")

// 5. Force unwrap: crashes if nil. Avoid in app code.
// let p = c.phone!

print(sms(c))
```

Since Swift 5.7 you can write `if let phone { }` when the unwrapped constant keeps the same name, and `c.phone.map { $0.uppercased() }` transforms an optional only when it holds a value.

> **Difference:** **Optional chaining (`?.`) vs force unwrap (`!`).** `c.address?.city` returns `nil` safely if `address` is missing, so the result is an optional you must still handle. `c.address!.city` tells the compiler "I promise it is there" and crashes the app with "Unexpectedly found nil" if you were wrong. Use `?.`, `if let`, `guard let` and `??` in normal code. Use `!` only where a `nil` would be a programmer error you want to catch at once, such as a URL literal you wrote yourself, and even then prefer `guard` with a clear message.

Swift's optionals work the same way as Dart's sound null safety (Chapter 18) and TypeScript's `strictNullChecks` (Chapter 15). The difference is that Swift has had them since 2014, so every Apple framework API is already annotated, and an optional is a real type you can `map`, `switch` on and store in collections.

### Error handling

A function that can fail is marked `throws`. Callers must write `try` in front of the call, so you can always see which lines can fail.

```swift
enum OrderError: Error {
    case emptyCart
    case restaurantClosed(name: String)
    case insufficientBalance(needed: Double)
}

func checkout(items: [String], balance: Double, total: Double,
              restaurantOpen: Bool) throws -> String {
    guard !items.isEmpty else { throw OrderError.emptyCart }
    guard restaurantOpen else { throw OrderError.restaurantClosed(name: "Student Biryani") }
    guard balance >= total else {
        throw OrderError.insufficientBalance(needed: total - balance)
    }
    return "ORD-\(Int.random(in: 1000...9999))"
}

do {
    let id = try checkout(items: ["Biryani"], balance: 300, total: 650, restaurantOpen: true)
    print("Placed \(id)")
} catch OrderError.insufficientBalance(let needed) {
    print("Top up Rs \(needed)")
} catch let error as OrderError {
    print("Order problem: \(error)")
} catch {
    print("Unexpected: \(error)")      // `error` is available automatically
}

// try? turns an error into nil. try! crashes on error.
let maybeId = try? checkout(items: [], balance: 0, total: 0, restaurantOpen: true)
print(maybeId ?? "failed")
```

Swift errors are not exceptions in the Java or JavaScript sense. A thrown error is returned through the normal return path, it is cheap, and it cannot fly past a function that is not marked `throws`. The compiler forces each caller to handle it with `do`/`catch`, convert it with `try?`, or pass it on by being `throws` itself.

**Typed throws**, added in Swift 6 (SE-0413), lets a function promise exactly which error type it throws. Then `catch` already knows the type:

```swift
enum ValidationError: Error {
    case tooShort, missingDigit
}

func validate(password: String) throws(ValidationError) {
    if password.count < 8 { throw .tooShort }
    if !password.contains(where: \.isNumber) { throw .missingDigit }
}

do {
    try validate(password: "secret")
} catch {
    // error is ValidationError here, not any Error.
    switch error {
    case .tooShort: print("Use 8 or more characters")
    case .missingDigit: print("Add a number")
    }
}
```

Use typed throws for small, closed sets of errors inside a module, such as validation. For most public APIs, plain `throws` is still the better choice, because it lets you add new error types later without breaking callers.

`Result<Success, Failure>` is an enum with `.success` and `.failure` cases. It is useful when you need to store an outcome or pass it to a callback. With `async`/`await`, you need it much less often than before.

> **Difference:** **`throws` vs `Result`.** `throws` is the normal way to report failure from a function: the caller writes `try` and the compiler makes sure the error is handled. `Result` is a value that holds either the success or the error, so you can keep it in a property, put it in an array, or send it through an old completion-handler API. Write functions with `throws`, and convert to `Result` only when you need to store the outcome. `Result { try work() }` converts in one line.

`defer { }` runs a block when the current scope exits, however it exits, so it is Swift's version of `finally` for closing files or resetting a loading flag.

### Memory: Automatic Reference Counting

Swift does not have a garbage collector like Dart, Java or JavaScript. Every class instance has a **reference count**: the number of strong references to it. When a new variable or property points to the object, the count goes up. When one goes away, the count goes down. When it reaches zero, the object is freed at once and its `deinit` runs. This is **ARC**. Structs and enums are values, so ARC only affects classes, closures and things that contain them.

ARC is predictable: memory is freed at a known moment, not whenever a collector decides to run, so there are no garbage-collection pauses. The cost is one rule you must follow yourself: ARC cannot free a **reference cycle**.

```swift
final class Restaurant {
    let name: String
    var manager: Manager?
    init(name: String) { self.name = name }
    deinit { print("\(name) freed") }
}

final class Manager {
    let name: String
    // weak: does not keep the restaurant alive, becomes nil when it is freed.
    weak var restaurant: Restaurant?
    init(name: String) { self.name = name }
    deinit { print("\(name) freed") }
}

do {
    let r = Restaurant(name: "Karachi Grill")
    let m = Manager(name: "Bilal")
    r.manager = m
    m.restaurant = r
}   // both deinit messages print. Without weak, neither would.
```

Without `weak`, the restaurant holds the manager and the manager holds the restaurant. When both local variables go away, each object still has a count of one, so neither is ever freed. That is a **memory leak**.

Closures cause the most cycles in real apps. A closure **captures** the variables it uses, strongly by default. If an object stores a closure that uses `self`, the object holds the closure and the closure holds the object.

```swift
final class LocationTracker {
    var onUpdate: ((Double, Double) -> Void)?
    var lastLat = 0.0

    func start() {
        // [weak self] breaks the cycle: the closure does not own the tracker.
        onUpdate = { [weak self] lat, _ in
            guard let self else { return }     // tracker already freed: do nothing
            self.lastLat = lat
        }
    }
    deinit { print("tracker freed") }
}

var tracker: LocationTracker? = LocationTracker()
tracker?.start()
tracker?.onUpdate?(24.9, 67.1)
tracker = nil      // prints "tracker freed"
```

> **Difference:** **`weak` vs `unowned`.** Both stop a reference from increasing the count. A `weak` reference is always optional and becomes `nil` automatically when the object is freed, so it is always safe. An `unowned` reference is not optional and assumes the object will outlive it. If the object is freed first and you use the `unowned` reference, the app crashes. Use `weak` by default. Use `unowned` only when the lifetimes are tied and certain, such as a child object that can never exist without its parent.

> **Common mistake:** Forgetting `[weak self]` in a closure that an object stores, such as a timer callback, a notification observer or a socket event handler. The screen closes, but its view model is never freed, and the socket keeps calling it in the background, which wastes battery and sometimes shows alerts for a screen that is gone. Check for leaks with the **Memory Graph Debugger** in Xcode (the button with three connected circles in the debug bar) or the **Leaks** instrument. A `deinit` with a `print` is the quickest test.

> **Real-world example:** In **NOX**, the iOS side of a Flutter plugin for background location could wrap Apple's `CLLocationManager` in a class that forwards each location to Dart through a method channel. That class stores closures and delegates. If one of those closures captures the class strongly, the location manager is never freed after the user turns tracking off, and the GPS keeps running, which drains the battery and shows the location arrow in the status bar. Using `[weak self]` in each stored closure, and a `deinit` that calls `stopUpdatingLocation()`, makes "tracking off" really mean off.

> **In one line:** Optionals make missing values visible in the type, `throws` makes failure visible at every call, and ARC frees objects as soon as nobody holds them, as long as you break cycles with `weak`.

## 55.6 Concurrency: async/await, tasks, actors and Swift 6

> **The problem it solved:** For years, iOS apps ran background work with **Grand Central Dispatch** (GCD), Apple's C library of dispatch queues released in 2009, and with **completion handlers**: you passed a closure that was called later with the result. Code turned into deeply nested callbacks, it was easy to forget to call the handler on an error path, and it was easy to update the UI from a background thread or to change the same array from two threads at once. Those **data races** caused random crashes that were almost impossible to reproduce. Swift 5.5 in 2021 added `async`/`await`, structured concurrency and actors. Swift 6 in 2024 went further: in the Swift 6 language mode, the compiler proves that your code has no data races, and refuses to build code that might have one.

### async and await

An `async` function can **suspend**: pause while it waits for something, such as a network response, and let the thread do other work. Calling it needs `await`, which marks every point where the function may pause. This is the same model as `async`/`await` in Dart, TypeScript and Python.

```swift
import Foundation

struct Restaurant: Codable, Sendable {
    let id: Int
    let name: String
    let rating: Double
}

// async + throws: may pause, may fail.
func fetchRestaurants() async throws -> [Restaurant] {
    try await Task.sleep(for: .milliseconds(300))      // pretend network delay
    return [Restaurant(id: 1, name: "Savour Foods", rating: 4.6)]
}

func fetchMenuCount(for id: Int) async throws -> Int {
    try await Task.sleep(for: .milliseconds(200))
    return 12 + id
}
```

An executable target can have an `async` entry point. In a package, put this in `Sources/OrderCLI/main.swift`, or use `@main` on a type:

```swift
// main.swift: top-level code may use await directly.
let restaurants = try await fetchRestaurants()
print(restaurants.map(\.name))
```

### Running work in parallel: async let and task groups

`await` one after another runs things in sequence. To run several things at the same time, use `async let` for a fixed number of tasks, or a **task group** for a dynamic number.

```swift
func loadHome() async throws -> (restaurants: [Restaurant], menuItems: Int) {
    // Both start now and run in parallel.
    async let list = fetchRestaurants()
    async let menu = fetchMenuCount(for: 1)
    return try await (list, menu)          // wait for both
}

func totalMenuItems(ids: [Int]) async throws -> Int {
    try await withThrowingTaskGroup(of: Int.self) { group in
        for id in ids {
            group.addTask { try await fetchMenuCount(for: id) }
        }
        var total = 0
        for try await count in group {     // results arrive as each task finishes
            total += count
        }
        return total
    }
}
```

This is **structured concurrency**: child tasks live inside the scope that created them. The function cannot return until every child has finished, and if one child throws, the others are cancelled automatically. Compare `Promise.all` in TypeScript and `Future.wait` in Dart, which do not cancel the others.

### Tasks and cancellation

A `Task` starts asynchronous work from synchronous code, for example from a button tap.

```swift
let task = Task {
    do {
        for i in 1...10 {
            try Task.checkCancellation()          // throws CancellationError if cancelled
            try await Task.sleep(for: .seconds(1)) // sleep also stops early when cancelled
            print("Polling rider location \(i)")
        }
    } catch is CancellationError {
        print("Polling stopped")
    }
}

// Later, for example when the screen closes:
task.cancel()
```

Cancellation in Swift is **cooperative**: `cancel()` sets a flag, and your code must check it with `Task.checkCancellation()` or `Task.isCancelled`. Most system async functions, such as `Task.sleep` and `URLSession` requests, check it for you.

> **Difference:** **`Task { }` vs `Task.detached { }`.** `Task { }` creates a top-level task that inherits the current context: the actor it was started on (for example the main actor), its priority and task-local values. `Task.detached { }` inherits nothing and runs on its own. Use `Task { }` almost always. Reach for `Task.detached` only when you deliberately want to escape the current actor, and in Swift 6.2 and later prefer marking the heavy function `@concurrent` instead.

### Actors

An **actor** is like a class, but it protects its mutable state: only one task at a time can run code inside it. Calls from outside must `await`, because they may have to wait their turn. This removes data races without locks.

```swift
actor RiderLocationStore {
    private var latest: [String: (lat: Double, lng: Double)] = [:]
    private(set) var updateCount = 0

    func update(rider: String, lat: Double, lng: Double) {
        latest[rider] = (lat, lng)          // only one caller at a time gets here
        updateCount += 1
    }

    func location(of rider: String) -> (lat: Double, lng: Double)? {
        latest[rider]
    }
}

let store = RiderLocationStore()

// 1,000 concurrent updates, and the count is always exactly 1,000.
await withTaskGroup(of: Void.self) { group in
    for i in 0..<1_000 {
        group.addTask {
            await store.update(rider: "R-\(i % 10)", lat: 24.8, lng: 67.0)
        }
    }
}
print(await store.updateCount)   // 1000
```

If `RiderLocationStore` were a plain class shared by those tasks, two updates could write to the dictionary at the same time, which corrupts it and can crash the app. Swift 6 would not even compile that code.

> **Analogy:** Back in the hospital, an actor is a specialist's office with one door. Patients (tasks) queue outside and enter one at a time, so the doctor never mixes up two files. Waiting at the door is the `await`. While one patient waits for lab results, the doctor may call in the next patient, so do not assume nothing changed in the office while you were waiting.

That last point has a name: **actor reentrancy**. When code inside an actor reaches an `await`, other calls may run in the actor before it continues. Read the state again after every `await` instead of trusting values you read before it.

### The main actor

All UI work on Apple platforms must happen on the main thread. Swift represents the main thread as a global actor, the **main actor**. Mark a type or function `@MainActor` and the compiler guarantees it only runs there.

```swift
@MainActor
final class OrderViewModel {
    var statusText = "Loading"

    func refresh() async {
        // Runs on the main actor; the await lets other work happen meanwhile.
        let list = (try? await fetchRestaurants()) ?? []
        statusText = "\(list.count) restaurants"    // safe: we are on the main actor
    }
}
```

### Sendable and Swift 6 strict concurrency

A type is **`Sendable`** if it is safe to pass between concurrent tasks. Structs and enums whose properties are all `Sendable` are `Sendable` automatically (inside a module). Actors are always `Sendable`. A normal class with `var` properties is not, because two tasks could change it at once. A `final class` with only `let` properties of `Sendable` types can be declared `Sendable`.

In the **Swift 6 language mode**, the compiler checks every place where a value crosses from one concurrency domain to another (from one actor to another, or into a `Task`). If the value is not `Sendable`, or a non-isolated function touches actor state, it is a compile error, not a warning. This is **complete data-race safety**.

```swift
final class Counter {            // not Sendable: has mutable state
    var value = 0
}

func broken() {
    let counter = Counter()
    Task {
        counter.value += 1       // Swift 6 error: sending 'counter' risks a data race
    }
    counter.value += 1
}
```

The fixes, from best to worst: make it a struct, make it an actor, isolate it to `@MainActor`, protect it with a `Mutex` from the `Synchronization` module and mark it `Sendable`, or, as a last resort, mark it `@unchecked Sendable`, which tells the compiler "trust me".

### Approachable concurrency in Swift 6.2 and later

Many teams found Swift 6 mode hard to adopt: simple app code that never ran anything in parallel produced pages of errors. Swift 6.2 (2025) added options so that code is **single-threaded by default** and you opt in to parallelism:

- **Default actor isolation** (SE-0466): a module can make all its code `@MainActor` unless marked otherwise. New app projects created with Xcode 26 and later turn this on, along with the **Approachable Concurrency** build setting.
- **`nonisolated(nonsending)` by default** (SE-0461): a `nonisolated` async function now runs on the caller's actor instead of jumping to a background thread.
- **`@concurrent`**: marks a function that should really run on the background thread pool.

```swift
import Foundation

struct Report: Sendable {
    let lines: Int
}

// Heavy CPU work: run it off the main actor explicitly.
@concurrent
func buildReport(from data: Data) async -> Report {
    // Imagine parsing a large CSV here.
    Report(lines: data.split(separator: UInt8(ascii: "\n")).count)
}
```

In a Swift package you turn these on in `Package.swift`:

```swift
// Inside a .target or .executableTarget in Package.swift (tools version 6.2 or later)
swiftSettings: [
    .defaultIsolation(MainActor.self),
    .enableUpcomingFeature("NonisolatedNonsendingByDefault"),
]
```

> **Key idea:** In Swift 6, data races are compile errors. Model shared state as actors, keep data as `Sendable` structs, keep UI code on the main actor, and mark only the heavy work `@concurrent`. Then the compiler, not luck, guarantees thread safety.

> **Common mistake:** Silencing Swift 6 errors with `@unchecked Sendable`, `nonisolated(unsafe)` or `@preconcurrency` everywhere until the project builds. The errors disappear, but the data races they described are still there, now hidden. Use those escape hatches only for code you have checked by hand, such as a type protected by a lock, and add a comment saying why it is safe.

### AsyncSequence and AsyncStream

An **AsyncSequence** delivers values over time, and you read it with `for await`. It is Swift's version of a Dart `Stream`. `AsyncStream` lets you turn callbacks, such as location updates or socket events, into one.

```swift
func riderUpdates() -> AsyncStream<String> {
    AsyncStream { continuation in
        let task = Task {
            for minutes in stride(from: 10, through: 0, by: -5) {
                continuation.yield("Arriving in \(minutes) min")
                try? await Task.sleep(for: .milliseconds(200))
            }
            continuation.finish()
        }
        continuation.onTermination = { _ in task.cancel() }   // clean up if the reader stops
    }
}

for await update in riderUpdates() {
    print(update)
}
```

> **Difference:** **Actors vs classes with locks.** A class protected by a lock (`NSLock` or `Mutex`) blocks a thread while another thread holds the lock, and the compiler cannot check that you took the lock everywhere. An actor suspends callers instead of blocking threads, and the compiler forces `await` on every access from outside. Use actors for shared state accessed from async code. A `Mutex` is still right for tiny, very fast critical sections called from synchronous code.

> **Real-world example:** A ride-hailing app like **Careem** could keep the driver's own live location in an actor fed by an `AsyncStream` of GPS points, throttle it to one upload every few seconds in a background task, and publish the latest state to a `@MainActor` view model that the map screen reads. The upload task, the GPS callbacks and the UI never touch the same mutable data directly, so a race between "trip ended" and "send location" cannot corrupt the state. The Swift 6 compiler would reject any shortcut that broke that rule.

> **Looking ahead:** Expect Swift to keep making concurrency easier rather than stricter. Swift 6.2 made single-threaded code the default for new apps, and Swift 6.4 added async calls in `defer` and cancellation shields for cleanup work. It is likely that most new Apple sample code will assume main-actor-by-default projects, and that libraries still in Swift 5 mode will move to Swift 6 mode. Learn `Sendable`, actors and `@concurrent` now, and read compiler concurrency errors carefully instead of silencing them.

> **In one line:** Swift concurrency is `async`/`await` plus structured tasks plus actors, and Swift 6 turns every possible data race into a compile error.

## 55.7 Packages, project structure and testing

### Swift Package Manager

**Swift Package Manager** (SwiftPM) is Swift's build tool and dependency manager, the equivalent of `npm` plus `tsc`, or `pub` plus `dart compile`. It is built into the `swift` command and into Xcode. A package is described by `Package.swift`, which is itself Swift code.

```bash
swift package init --name OrderKit --type library   # a library with tests
swift build                     # debug build into .build/debug
swift build -c release          # optimised build
swift test                      # run all tests
swift run OrderCLI              # build and run an executable target
swift package update            # update dependencies within allowed versions
swift package resolve           # write exact versions to Package.resolved
```

Here is a package with a library, a command-line tool that uses it, and tests:

```text
OrderKit/
├── Package.swift            # manifest
├── Package.resolved         # exact dependency versions (commit it for apps)
├── Sources/
│   ├── OrderKit/            # library target: models, pricing, API client
│   │   ├── Order.swift
│   │   └── Pricing.swift
│   └── OrderCLI/            # executable target
│       └── main.swift
└── Tests/
    └── OrderKitTests/       # test target
        └── PricingTests.swift
```

```swift
// swift-tools-version: 6.2
// The first line is required: it sets the manifest API and the default language mode.
import PackageDescription

let package = Package(
    name: "OrderKit",
    platforms: [.iOS(.v17), .macOS(.v14)],     // minimum OS versions for Apple platforms
    products: [
        .library(name: "OrderKit", targets: ["OrderKit"]),   // what other packages can use
        .executable(name: "OrderCLI", targets: ["OrderCLI"]),
    ],
    dependencies: [
        // "from:" means 1.6.0 up to, but not including, 2.0.0 (semantic versioning).
        .package(url: "https://github.com/apple/swift-argument-parser", from: "1.6.0"),
    ],
    targets: [
        .target(name: "OrderKit"),
        .executableTarget(
            name: "OrderCLI",
            dependencies: [
                "OrderKit",
                .product(name: "ArgumentParser", package: "swift-argument-parser"),
            ]
        ),
        .testTarget(name: "OrderKitTests", dependencies: ["OrderKit"]),
    ]
)
```

Field by field:

- `swift-tools-version`: the minimum SwiftPM version needed. With 6.0 or later, targets compile in the Swift 6 language mode by default. You can set `swiftLanguageModes: [.v5]` on the package to stay in Swift 5 mode while migrating.
- `platforms`: the oldest OS each Apple platform supports. APIs newer than this need `if #available` checks.
- `products`: the libraries and executables that the package offers to the outside world.
- `dependencies`: other packages, fetched from Git URLs. There is no central registry required; the **Swift Package Index** (swiftpackageindex.com) is the community search site.
- `targets`: modules. Each folder under `Sources/` is one module, and `Tests/` folders are test targets.

**Access control** decides what other modules see. The levels are `private` (this declaration and its extensions in the same file), `fileprivate` (this file), `internal` (this module, the default), `package` (all modules in this package), `public` (other modules can use it) and `open` (other modules can also subclass or override it). A library must mark its API `public`, or the app that imports it cannot see anything.

```swift
// Sources/OrderKit/Pricing.swift
public struct LineItem: Sendable, Equatable {
    public let name: String
    public let unitPrice: Double
    public let quantity: Int

    public init(name: String, unitPrice: Double, quantity: Int) {
        self.name = name
        self.unitPrice = unitPrice
        self.quantity = quantity
    }
}

public enum PricingError: Error, Equatable {
    case emptyCart
    case invalidQuantity(String)
}

public enum Pricing {
    public static let deliveryFee = 149.0
    public static let freeDeliveryAbove = 1500.0

    /// Returns the total in rupees, including delivery when it applies.
    public static func total(for items: [LineItem]) throws(PricingError) -> Double {
        guard !items.isEmpty else { throw .emptyCart }
        if let bad = items.first(where: { $0.quantity <= 0 }) {
            throw .invalidQuantity(bad.name)
        }
        let subtotal = items.reduce(0) { $0 + $1.unitPrice * Double($1.quantity) }
        return subtotal >= freeDeliveryAbove ? subtotal : subtotal + deliveryFee
    }
}
```

> **Note:** Before SwiftPM, iOS projects used **CocoaPods** (from 2011) or **Carthage** to add libraries. You will still see a `Podfile` in older apps and in Flutter's `ios/` folder. The CocoaPods team has announced that its central "trunk" repository is becoming read-only, and Flutter has been moving its iOS plugins to SwiftPM. For new Swift code, use SwiftPM.

### Xcode app projects

An iOS app is usually an **Xcode project** (`.xcodeproj`), not a bare package. Xcode keeps targets, build settings, signing and asset catalogues in it. A new SwiftUI app looks like this:

```text
DeliveryTracker/
├── DeliveryTracker.xcodeproj/   # targets, build settings, signing
├── DeliveryTracker/
│   ├── DeliveryTrackerApp.swift # @main entry point and first Scene
│   ├── ContentView.swift        # the first screen
│   ├── Assets.xcassets/         # app icon, colours, images
│   └── Info.plist               # app settings, permission texts
├── DeliveryTrackerTests/        # unit tests
└── DeliveryTrackerUITests/      # UI tests that tap through the app
```

A good habit is to keep the app target thin and put models, networking and business logic in a local Swift package that the app depends on. The package builds and tests fast on any machine, including Linux CI, and can be shared with a widget or Watch app.

> **From the past:** Until March 2019, every Swift app on the App Store carried its own copy of the Swift standard library and runtime inside its bundle, because the compiled form of Swift (its **ABI**, application binary interface) still changed between versions. An app built with Swift 4 could not use libraries compiled by Swift 3, and every app paid several megabytes of download size for libraries the phone already had many copies of. **Swift 5.0**, released in March 2019, declared the ABI stable on Apple platforms, and iOS 12.2 began shipping the Swift runtime as part of the operating system. Apps built for those systems stopped bundling it and became smaller, and Apple could start using Swift in its own system frameworks, which later made SwiftUI possible. Swift 5.1 added **module stability**, so binary frameworks built with one compiler could be used by later compilers. The lesson is that a language is only ready for system libraries when its compiled output stops changing.

### Swift Testing

**Swift Testing** is the modern test framework, open source and included with Swift 6 and Xcode 16 and later. Tests are plain functions marked `@Test`, and checks use the `#expect` and `#require` macros, which print the actual values when they fail.

```swift
// Tests/OrderKitTests/PricingTests.swift
import Testing
@testable import OrderKit      // @testable also gives access to internal declarations

@Suite("Pricing")
struct PricingTests {
    @Test("adds delivery fee below the free-delivery limit")
    func deliveryFeeApplies() throws {
        let items = [LineItem(name: "Biryani", unitPrice: 650, quantity: 1)]
        #expect(try Pricing.total(for: items) == 799)
    }

    @Test("free delivery at or above Rs 1,500")
    func freeDelivery() throws {
        let items = [LineItem(name: "Karahi", unitPrice: 1500, quantity: 1)]
        #expect(try Pricing.total(for: items) == 1500)
    }

    @Test func emptyCartThrows() {
        #expect(throws: PricingError.emptyCart) {
            try Pricing.total(for: [])
        }
    }

    // Parameterised test: runs once per argument, in parallel.
    @Test(arguments: [0, -1, -5])
    func invalidQuantity(quantity: Int) {
        let items = [LineItem(name: "Naan", unitPrice: 40, quantity: quantity)]
        #expect(throws: PricingError.invalidQuantity("Naan")) {
            try Pricing.total(for: items)
        }
    }

    @Test func asyncCodeIsEasyToTest() async throws {
        let first = try #require(await firstRestaurantName())   // stops the test if nil
        #expect(first.hasPrefix("S"))
    }
}

// A tiny async helper so the last test is self-contained.
func firstRestaurantName() async -> String? { "Savour Foods" }
```

Run them with `swift test` or the diamond buttons in Xcode. `swift test --filter Pricing` runs only matching tests. A struct suite gets a fresh instance for each test, so tests cannot leak state into each other through properties.

### XCTest

**XCTest** is the older framework, used since Xcode 5. You will meet it in every existing iOS codebase, and UI tests and performance tests still use it. The first test above, in XCTest, is a method in a subclass: `final class PricingXCTests: XCTestCase` containing `func testDeliveryFeeApplies() throws { XCTAssertEqual(try Pricing.total(for: items), 799) }`.

> **Difference:** **Swift Testing vs XCTest.** Swift Testing uses `@Test` functions in structs, one `#expect` macro that understands normal Swift expressions, `#require` to unwrap or stop, built-in parameterised tests, tags, and parallel execution by default. XCTest uses `XCTestCase` subclasses, method names starting with `test`, and many separate functions such as `XCTAssertEqual` and `XCTAssertNil`. Write new unit tests in Swift Testing. Keep XCTest for UI tests with `XCUIApplication`, performance tests with `measure`, and existing suites. Both can live in the same test target, and since Swift 6.4 each framework's assertions also work inside the other's tests.

> **Tip:** Run iOS tests from the terminal so CI can run them too: `xcodebuild test -scheme DeliveryTracker -destination 'platform=iOS Simulator,name=iPhone 17'`. Use a simulator name from `xcrun simctl list devices available`. Package logic tests can run on a cheap Linux runner with `swift test`, and only the app and UI tests need a macOS runner.

> **In one line:** SwiftPM builds, resolves and tests Swift modules from a `Package.swift` file, and Swift Testing gives you `@Test` and `#expect` for clear, parallel tests.

## 55.8 SwiftUI: building apps

> **The problem it solved:** From 2008 to 2019, iPhone apps were built with **UIKit**, an imperative framework modelled on the Mac's AppKit. You created `UIViewController` and `UIView` objects, laid them out with Auto Layout constraints, often in Interface Builder storyboards, and changed each label by hand whenever the data changed. Keeping the screen in sync with the data was the developer's job, and "the label shows the old value" bugs were everywhere. React (2013) and Flutter (2017) had shown another way: describe the UI as a function of state. At WWDC in June 2019 Apple announced **SwiftUI**, a declarative framework for all its platforms, built on the Swift 5.1 features `some` return types, property wrappers and result builders. It has grown every year since: `NavigationStack` in 2022, the `@Observable` macro and SwiftData in 2023, and the Liquid Glass design system in 2025.

> **Difference:** **SwiftUI vs UIKit.** SwiftUI is declarative: you write what the screen should look like for the current state, and the framework updates it when the state changes. It needs much less code, has live previews, and works on every Apple platform. UIKit is imperative: you create view objects and change them yourself. It is older, still offers the finest control for some complex screens, and powers most existing apps. Start new apps in SwiftUI. You can host UIKit views inside SwiftUI with `UIViewRepresentable`, and SwiftUI screens inside UIKit with `UIHostingController`, so a gradual move is normal.

### The app, the scene and the first view

```swift
// DeliveryTrackerApp.swift
import SwiftUI

@main                                 // the program's entry point
struct DeliveryTrackerApp: App {
    var body: some Scene {
        WindowGroup {                 // one window on iPhone, many on iPad and Mac
            ContentView()
        }
    }
}
```

```swift
// ContentView.swift
import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack(spacing: 12) {                       // vertical stack, like Flutter's Column
            Image(systemName: "bicycle")            // an SF Symbols icon
                .font(.system(size: 48))
                .foregroundStyle(.pink)
            Text("Your order is on the way")
                .font(.title2.bold())
            Text("Arriving in 12 minutes")
                .foregroundStyle(.secondary)
        }
        .padding()
    }
}

#Preview {
    ContentView()
}
```

A **view** is a struct that conforms to `View` and has a `body`. Views are cheap values, created and thrown away often, like Flutter widgets. `#Preview` shows the view live in Xcode's canvas as you type.

**Modifiers** such as `.font`, `.padding` and `.foregroundStyle` return a new view that wraps the old one. Their **order matters**: `.padding().background(.yellow)` colours the padding, while `.background(.yellow).padding()` does not.

### Layout

| SwiftUI | Flutter | What it does |
|---|---|---|
| `VStack` | `Column` | Children top to bottom |
| `HStack` | `Row` | Children left to right |
| `ZStack` | `Stack` | Children on top of each other |
| `Spacer()` | `Spacer()` / `Expanded` | Takes the free space |
| `.padding()` | `Padding` | Space around a view |
| `.frame(maxWidth: .infinity)` | `SizedBox(width: double.infinity)` | Fill the width |
| `ScrollView` | `SingleChildScrollView` | Scrollable content |
| `LazyVStack` / `List` | `ListView.builder` | Long lists, built as they scroll |
| `LazyVGrid` | `GridView` | Grids |

SwiftUI's layout rule is simple: the parent **proposes** a size, the child **chooses** its own size, and the parent **places** the child. Text takes only the space it needs unless you give it a `frame`.

### State: @State and @Binding

`@State` stores a value that belongs to one view. When it changes, SwiftUI recomputes that view's `body`. `@Binding` gives a child view read and write access to state that a parent owns. You create a binding with `$`.

```swift
import SwiftUI

struct QuantityStepper: View {
    @Binding var quantity: Int          // owned by the parent

    var body: some View {
        HStack {
            Button("-") { if quantity > 1 { quantity -= 1 } }
            Text("\(quantity)").frame(minWidth: 32)
            Button("+") { quantity += 1 }
        }
        .buttonStyle(.bordered)
    }
}

struct DishView: View {
    @State private var quantity = 1         // owned here: private by convention
    @State private var note = ""
    let unitPrice = 650.0

    var body: some View {
        Form {
            QuantityStepper(quantity: $quantity)          // pass a binding with $
            TextField("Note for the kitchen", text: $note)
            Text("Total: Rs \(Int(unitPrice) * quantity)")
        }
    }
}
```

> **Difference:** **`@State` vs `@Binding`.** `@State` creates and owns a piece of state inside a view; SwiftUI keeps it alive while the view is on screen. `@Binding` owns nothing: it is a two-way connection to state someone else owns. Use `@State` in the view that is the single source of truth, and pass `$value` down to children that need to change it, like passing a value and an `onChanged` callback together in Flutter.

> **Common mistake:** Making `@State` public or setting it from the outside, for example `DishView(quantity: 5)` with `@State var quantity`. The initial value is used only the first time the view appears, and later values from the parent are ignored, so the screen does not update. If a parent must control the value, use `@Binding` in the child, or pass a plain `let` property for read-only data.

### Observable models

For state shared by several views, or state with logic, use a class marked with the **`@Observable`** macro (Swift 5.9, iOS 17). SwiftUI tracks which properties each view's `body` reads, and redraws only those views when exactly those properties change.

```swift
import SwiftUI
import Observation

@Observable
@MainActor
final class CartModel {
    var items: [String: Int] = [:]          // dish name -> quantity

    var count: Int { items.values.reduce(0, +) }

    func add(_ dish: String) { items[dish, default: 0] += 1 }
    func clear() { items.removeAll() }
}

struct MenuScreen: View {
    @State private var cart = CartModel()   // the screen owns the model

    var body: some View {
        VStack {
            ForEach(["Biryani", "Karahi", "Naan"], id: \.self) { dish in
                Button("Add \(dish)") { cart.add(dish) }
            }
            CartBadge(cart: cart)           // pass the object itself
            CheckoutButton()                // finds the cart in the environment
        }
        .environment(cart)                  // or make it available to all descendants
    }
}

struct CartBadge: View {
    let cart: CartModel                     // reading cart.count subscribes to it
    var body: some View {
        Text("Cart: \(cart.count)")
    }
}

struct CheckoutButton: View {
    @Environment(CartModel.self) private var cart   // read from the environment
    var body: some View {
        Button("Clear cart") { cart.clear() }
    }
}
```

To create bindings to an observable object's properties, for a `TextField` or `Toggle`, mark the property `@Bindable var profile: ProfileModel` in the child view and write `TextField("Name", text: $profile.name)`.

| Wrapper | Owns the data? | Use it for |
|---|---|---|
| `@State` | Yes | Local value state, and owning an `@Observable` object |
| `@Binding` | No | Two-way access to a parent's value |
| `@Bindable` | No | Making bindings to an `@Observable` object's properties |
| `@Environment` | No | Reading shared objects or system values (colour scheme, locale, dismiss) |
| `let` property | No | Read-only input from the parent |

> **Difference:** **`@Observable` vs `ObservableObject`.** `ObservableObject` with `@Published` properties and `@StateObject`/`@ObservedObject` was the model system from 2019 to 2023. It is built on Combine, and any `@Published` change redraws every view that observes the object, even views that never read that property. The `@Observable` macro (iOS 17 and later) tracks property reads per view, needs no `@Published`, and works with plain `@State`, `let` and `@Environment`. Use `@Observable` in new code. You will still see `ObservableObject` in older apps and apps that support iOS 16 or earlier.

> **Analogy:** The reception screen in our hospital shows each patient's status. With `@Observable`, the screen is smart: if only Ward 3's patient changes, only Ward 3's line is redrawn. With the old `ObservableObject`, every change anywhere in the hospital redrew the whole screen.

### Lists and navigation

`List` shows rows that scroll, with built-in styles, swipe actions and pull to refresh. Items must be `Identifiable`, or you pass `id:`. `NavigationStack` (iOS 16 and later) manages a stack of screens, and `navigationDestination(for:)` says which screen to show for which kind of value.

```swift
import SwiftUI

struct Restaurant: Identifiable, Hashable, Codable, Sendable {
    let id: Int
    let name: String
    let cuisine: String
    let rating: Double
}

struct RestaurantListView: View {
    @State private var restaurants = [
        Restaurant(id: 1, name: "Savour Foods", cuisine: "Pulao", rating: 4.6),
        Restaurant(id: 2, name: "Kolachi", cuisine: "BBQ", rating: 4.4),
    ]
    @State private var search = ""

    private var filtered: [Restaurant] {
        search.isEmpty ? restaurants
            : restaurants.filter { $0.name.localizedCaseInsensitiveContains(search) }
    }

    var body: some View {
        NavigationStack {
            List(filtered) { restaurant in
                NavigationLink(value: restaurant) {       // pushes a value, not a view
                    VStack(alignment: .leading) {
                        Text(restaurant.name).font(.headline)
                        Text("\(restaurant.cuisine) · ★ \(restaurant.rating, specifier: "%.1f")")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }
                }
                .swipeActions {
                    Button("Hide", role: .destructive) {
                        restaurants.removeAll { $0.id == restaurant.id }
                    }
                }
            }
            .navigationTitle("Restaurants")
            .searchable(text: $search)
            .navigationDestination(for: Restaurant.self) { restaurant in
                Text("Menu of \(restaurant.name)")
                    .navigationTitle(restaurant.name)
            }
        }
    }
}
```

For deep links and "go back to the start" buttons, bind the stack to a **path** you own: `@State private var path: [Restaurant] = []` and `NavigationStack(path: $path)`. Appending a value pushes a screen, and `path.removeAll()` pops back to the root.

Other navigation tools: `TabView` for bottom tabs, `.sheet(isPresented:)` and `.fullScreenCover` for modal screens, `.alert` and `.confirmationDialog`, and `NavigationSplitView` for two or three columns on iPad and Mac. This is the same job GoRouter does in Flutter (Chapter 20), with paths as typed values instead of URL strings.

> **Difference:** **`NavigationStack` vs the old `NavigationView`.** `NavigationView` (2019) linked each row directly to a destination view, which made programmatic navigation and deep links awkward, and it is deprecated. `NavigationStack` (iOS 16) separates the link (a value) from the destination (`navigationDestination(for:)`), and can be driven by a path array that you can save, restore and change from code. Use `NavigationStack` or `NavigationSplitView` in all new code.

### Networking with URLSession and Codable

`URLSession` is Apple's HTTP client, and it has `async` methods. `Codable` converts JSON to and from your structs. This replaces `Dio` and `json_serializable` from your Flutter projects.

```swift
import Foundation

enum APIError: Error {
    case badStatus(Int)
}

struct DeliveryAPI: Sendable {
    let baseURL: URL
    var session: URLSession = .shared

    private var decoder: JSONDecoder {
        let d = JSONDecoder()
        d.keyDecodingStrategy = .convertFromSnakeCase   // eta_minutes -> etaMinutes
        d.dateDecodingStrategy = .iso8601
        return d
    }

    func restaurants() async throws -> [Restaurant] {
        let url = baseURL.appending(path: "restaurants")
        let (data, response) = try await session.data(from: url)
        guard let http = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        guard (200..<300).contains(http.statusCode) else { throw APIError.badStatus(http.statusCode) }
        return try decoder.decode([Restaurant].self, from: data)
    }

    func placeOrder(_ order: NewOrder, token: String) async throws -> OrderReceipt {
        var request = URLRequest(url: baseURL.appending(path: "orders"))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        let encoder = JSONEncoder()
        encoder.keyEncodingStrategy = .convertToSnakeCase
        request.httpBody = try encoder.encode(order)

        let (data, response) = try await session.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else { throw APIError.badStatus(status) }
        return try decoder.decode(OrderReceipt.self, from: data)
    }
}

struct NewOrder: Codable, Sendable {
    let restaurantId: Int
    let items: [String: Int]
}

struct OrderReceipt: Codable, Sendable {
    let orderId: String
    let etaMinutes: Int
}
```

The view loads data with the `.task` modifier. The task starts when the view appears and is **cancelled automatically** when it disappears, so you never update a screen that is gone.

```swift
import SwiftUI

struct LiveRestaurantsView: View {
    let api: DeliveryAPI
    @State private var restaurants: [Restaurant] = []
    @State private var errorText: String?
    @State private var isLoading = false

    var body: some View {
        List(restaurants) { r in
            Text(r.name)
        }
        .overlay {
            if isLoading && restaurants.isEmpty { ProgressView() }
            else if let errorText { ContentUnavailableView("Could not load", systemImage: "wifi.slash",
                                                           description: Text(errorText)) }
        }
        .task { await load() }               // runs on appear, cancelled on disappear
        .refreshable { await load() }        // pull to refresh
    }

    private func load() async {
        isLoading = true
        defer { isLoading = false }
        do {
            restaurants = try await api.restaurants()
            errorText = nil
        } catch is CancellationError {
            // The view went away: nothing to show.
        } catch {
            errorText = error.localizedDescription
        }
    }
}
```

> **Warning:** iOS blocks plain `http://` requests by default through **App Transport Security** (ATS). Use HTTPS for every server. For local development against `http://localhost`, the Simulator is allowed by an ATS exception for local networking, but never ship an app with `NSAllowsArbitraryLoads` turned on. Also, never put API secrets such as an OpenAI key inside the app: anyone can extract strings from an app bundle. Call your own backend, which holds the key, as Volume 2, Chapter 6 explained.

> **Real-world example:** **ScamShield AI** could ship a native iOS **Share Extension** written in SwiftUI, so a user can share a suspicious SMS or WhatsApp message straight to the app from any other app. The extension would send the text to the existing FastAPI endpoint with `URLSession`, decode the structured verdict JSON with `Codable` into an enum such as `.safe`, `.suspicious(reasons:)` or `.scam(reasons:)`, and show the explanation in Urdu or English. Flutter cannot easily build share extensions, so this is a common reason Flutter teams write a small amount of Swift.

### Storing data with SwiftData

**SwiftData** (iOS 17, WWDC 2023) is Apple's modern persistence framework. You mark a class with `@Model`, and SwiftData stores it in a local database (SQLite under the hood), with optional iCloud sync. It is built on top of **Core Data**, the older framework, which has existed since 2005 on the Mac.

```swift
import SwiftUI
import SwiftData

@Model
final class FavouriteDish {
    @Attribute(.unique) var name: String      // no two favourites with the same name
    var restaurant: String
    var addedAt: Date

    init(name: String, restaurant: String, addedAt: Date = .now) {
        self.name = name
        self.restaurant = restaurant
        self.addedAt = addedAt
    }
}

@main
struct FavouritesApp: App {
    var body: some Scene {
        WindowGroup {
            FavouritesView()
        }
        .modelContainer(for: FavouriteDish.self)   // creates the store and schema
    }
}

struct FavouritesView: View {
    @Environment(\.modelContext) private var context
    // @Query reads from the store and refreshes the view when data changes.
    @Query(sort: \FavouriteDish.addedAt, order: .reverse) private var favourites: [FavouriteDish]

    var body: some View {
        NavigationStack {
            List {
                ForEach(favourites) { dish in
                    VStack(alignment: .leading) {
                        Text(dish.name).font(.headline)
                        Text(dish.restaurant).font(.caption)
                    }
                }
                .onDelete { offsets in
                    for index in offsets { context.delete(favourites[index]) }
                }
            }
            .navigationTitle("Favourites")
            .toolbar {
                Button("Add", systemImage: "plus") {
                    context.insert(FavouriteDish(name: "Dish \(favourites.count + 1)",
                                                 restaurant: "Savour Foods"))
                }
            }
        }
    }
}
```

SwiftData saves changes automatically shortly after you insert or change objects. Call `try context.save()` when you need the write to happen now. To filter, use the `#Predicate` macro, for example `@Query(filter: #Predicate<FavouriteDish> { $0.restaurant == "Kolachi" })`.

> **Difference:** **SwiftData vs Core Data.** Core Data is the mature framework from 2005: you define entities in a visual model file, subclass `NSManagedObject`, and use `NSFetchRequest` and `NSManagedObjectContext`. It is powerful and battle-tested but verbose. SwiftData describes the model in Swift code with `@Model`, queries with `@Query` and `#Predicate`, and fits SwiftUI and Swift concurrency directly, but it needs iOS 17 or later and still has fewer advanced options. Choose SwiftData for new apps that target iOS 17 and later. Keep Core Data where an existing app uses it or you need features SwiftData lacks.

For small settings, use `@AppStorage("key")` in a view, which reads and writes `UserDefaults`. For passwords and tokens, use the **Keychain**, never `UserDefaults`, because `UserDefaults` is a plain file in the app's folder.

> **Real-world example:** A **hospital** app for patients could keep upcoming appointments and the last lab results in SwiftData so they open instantly without signal, mark that store with iOS data protection so it is encrypted while the phone is locked, keep the login token in the Keychain, and show lab results only after Face ID through the `LocalAuthentication` framework. Patient records are sensitive, so the app would store only what the patient needs offline and clear it on sign-out.

### Swift on the server: a small Vapor API

The same language also runs your backend. **Vapor** is the most popular Swift web framework. Vapor 4 is the stable line and supports `async`/`await` handlers; Vapor 5 was in beta in late 2026, as a rewrite without SwiftNIO's `EventLoopFuture` in its public API. This is a minimal Vapor 4 API for the order tracker:

```bash
# Install the Vapor toolbox (macOS: brew install vapor), then:
vapor new DeliveryServer -n     # -n answers "no" to optional extras such as Fluent
cd DeliveryServer
swift run                       # serves on http://127.0.0.1:8080
```

```swift
// Sources/DeliveryServer/routes.swift
import Vapor

struct OrderDTO: Content {                  // Content = Codable for requests and responses
    let id: String
    let restaurantId: Int
    var status: String
    var etaMinutes: Int
}

struct CreateOrder: Content {
    let restaurantId: Int
    let items: [String: Int]
}

actor OrderStore {                          // in-memory store; a real API uses PostgreSQL
    private var orders: [String: OrderDTO] = [:]
    func add(_ order: OrderDTO) { orders[order.id] = order }
    func find(_ id: String) -> OrderDTO? { orders[id] }
}

func routes(_ app: Application) throws {
    let store = OrderStore()

    app.get("health") { _ in "ok" }

    app.post("orders") { req async throws -> OrderDTO in
        let input = try req.content.decode(CreateOrder.self)
        guard !input.items.isEmpty else { throw Abort(.badRequest, reason: "Cart is empty") }
        let order = OrderDTO(id: UUID().uuidString, restaurantId: input.restaurantId,
                             status: "placed", etaMinutes: 35)
        await store.add(order)
        return order
    }

    app.get("orders", ":id") { req async throws -> OrderDTO in
        guard let id = req.parameters.get("id"), let order = await store.find(id) else {
            throw Abort(.notFound)
        }
        return order
    }
}
```

Vapor has its own ORM called **Fluent**, with PostgreSQL support, plus JWT, WebSockets and middleware, much like NestJS. The other main framework, **Hummingbird**, is smaller and modular. Swift on the server makes most sense for teams that already write Swift and want to share models between the app and the API. For your own projects, NestJS and FastAPI remain the practical choice.

> **Looking ahead:** SwiftUI is likely to keep absorbing the places where developers still drop down to UIKit, as it did with rich text editing and web views in the 2025 releases. Expect Apple's new design language, Liquid Glass, and on-device AI through the Foundation Models framework to appear first, and sometimes only, as SwiftUI APIs. If you plan to build native Apple features, learn SwiftUI's layout system, `@Observable` and SwiftData well, and know enough UIKit to read older code.

> **In one line:** SwiftUI describes each screen as a function of state; `@State`, `@Binding` and `@Observable` hold that state, `NavigationStack` moves between screens, `URLSession` with `Codable` talks to your API, and SwiftData stores data locally.

## 55.9 Releasing to the App Store

> **From the past:** On 10 July 2008 Apple opened the **App Store** with about 500 apps, a day before the iPhone 3G went on sale. The first iPhone in 2007 had no third-party apps at all: Steve Jobs had told developers to build web apps for Safari instead. Developers jailbroke their phones to install native apps anyway, which showed the demand, and Apple released the iPhone SDK in March 2008. The store's rules shaped everything that followed: every app is signed with a certificate Apple issued, every app and update is reviewed by Apple before users can download it, and Apple takes a commission on paid apps and digital purchases. Those three facts, signing, review and payment rules, are still what makes iOS release work different from deploying a website.

### The pieces you need

| Piece | What it is |
|---|---|
| **Apple Developer Program** | A paid yearly membership (individual or organisation) needed to ship on the App Store and TestFlight |
| **Bundle ID** | The app's unique reverse-domain name, such as `com.willaye.deliverytracker` |
| **Signing certificate** | Proves the build came from your team (Apple Development or Apple Distribution) |
| **Provisioning profile** | Ties the bundle ID, the certificate, the allowed devices and the capabilities together |
| **Capabilities / entitlements** | Permissions such as push notifications, background location, iCloud or Sign in with Apple |
| **App Store Connect** | The website where you create the app record, upload builds, manage TestFlight and submit for review |
| **Version and build number** | `CFBundleShortVersionString` (1.2.0, shown to users) and `CFBundleVersion` (build 5, must increase for every upload) |

The version pair is the same idea as `version: 1.2.0+5` in Flutter's `pubspec.yaml` (Chapter 21). Xcode calls them **Version** and **Build** in the target's General tab, or `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in build settings.

In Xcode, tick **Automatically manage signing** in the Signing & Capabilities tab and pick your team. Xcode then creates certificates and profiles for you. Teams with CI often use manual signing or `fastlane match` to share one set of certificates.

### Permission strings and privacy

Every sensitive permission needs a **usage description** in `Info.plist`, shown in the system dialog. If it is missing, the app crashes when it asks for the permission, and review rejects vague texts like "We need your location".

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Your location is used to show restaurants near you and to guide your rider.</string>
<key>NSCameraUsageDescription</key>
<string>The camera is used to scan the QR code on your receipt.</string>
<key>NSFaceIDUsageDescription</key>
<string>Face ID protects your saved payment methods.</string>
```

Apple also asks for:

- **Privacy nutrition labels** in App Store Connect: what data you collect, whether it is linked to the user, and whether it is used for tracking.
- A **privacy manifest** (`PrivacyInfo.xcprivacy`) in the app and in each third-party SDK, declaring collected data types and the reasons for using certain APIs, such as `UserDefaults` or file timestamps.
- **App Tracking Transparency**: if you track users across other companies' apps or websites, you must ask with `ATTrackingManager` first.
- **Account deletion** inside the app if users can create an account in it.

### Upload rules and SDK minimums

Apple sets a minimum Xcode and SDK version for uploads. Since 28 April 2026, apps uploaded to App Store Connect must be built with Xcode 26 or later using the iOS 26 SDK. Apple raises this every year, so check the "Upcoming requirements" page on developer.apple.com before each release. The **deployment target**, the oldest iOS your app runs on, is a separate setting: you can build with the newest SDK and still support older iPhones.

### Archive, upload, TestFlight, review

1. Set the scheme's destination to **Any iOS Device (arm64)** and choose **Product > Archive**. Xcode builds a release version and opens the Organizer.
2. Click **Distribute App**, choose **App Store Connect**, and upload. Xcode signs the archive with your distribution certificate.
3. In App Store Connect, the build appears after processing. Add it to **TestFlight**. Internal testers (people on your team) can install it at once. External testers, up to 10,000 people by email or a public link, need a short beta review first.
4. Fill in the store listing: name, subtitle, description, keywords, screenshots for the required device sizes, support URL, privacy policy URL, age rating and pricing.
5. Choose the build and **Submit for Review**. Apple's reviewers check the app against the **App Review Guidelines**. Many reviews finish within a day or two. If rejected, you get a message in Resolution Center, fix the issue, and resubmit.
6. Release manually, automatically, or as a **phased release** over seven days to an increasing share of users who have automatic updates on.

The same steps from a terminal, for CI on a macOS runner:

```bash
# Build a signed archive.
xcodebuild -scheme DeliveryTracker -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath build/DeliveryTracker.xcarchive archive

# Export the .ipa using an ExportOptions.plist that names the App Store method and team.
xcodebuild -exportArchive -archivePath build/DeliveryTracker.xcarchive \
  -exportOptionsPlist ExportOptions.plist -exportPath build/export
```

Upload the `.ipa` with Xcode, with Apple's **Transporter** app, or with **fastlane** (`fastlane pilot upload`), using an App Store Connect API key stored as a CI secret. Many teams also use **Xcode Cloud**, Apple's own CI service, which builds, tests and sends builds to TestFlight without managing certificates on runners.

> **Difference:** **TestFlight vs App Store release.** TestFlight distributes beta builds to testers you invite. Builds expire after 90 days, external testers need only a light beta review, and nothing appears in the public store. An App Store release is public: it passes full App Review, gets a store page, and stays available until you remove it. Ship every build to TestFlight first, test it on real devices, and then submit that same build for review.

> **Common mistake:** Uploading a new build with the same build number as the last one, or bumping only the version. App Store Connect rejects the upload, because `CFBundleVersion` must increase for every upload within a version. Let CI set it automatically, for example from the pipeline run number with `agvtool new-version -all 42` or `CURRENT_PROJECT_VERSION=42` passed to `xcodebuild`.

> **Real-world example:** An online store like **Daraz** shipping a native iOS app would likely release every week or two. A pipeline could run `swift test` for the shared package on Linux, run UI tests on a macOS runner, archive and upload to TestFlight for the internal QA team, and after sign-off submit the same build with a phased release, watching crash reports in Xcode's Organizer and pausing the rollout if a sale-day checkout crash appears. Because a fix needs a new review, risky features would ship behind remote feature flags that can be switched off without a new build.

> **Looking ahead:** App distribution rules are changing by region. In the European Union, the Digital Markets Act led Apple to allow alternative app marketplaces and web distribution under its own terms from 2024, and other countries are considering similar rules. Expect the core workflow (signing, notarisation or review, TestFlight) to stay, while payment and distribution options vary more by country. Read the current App Review Guidelines before you design payments, especially for digital goods, where the rules differ from physical goods such as food or medicine orders.

> **In one line:** An iOS release is sign, archive, upload, TestFlight, review and phased rollout, with increasing build numbers and honest privacy information at every step.

## 55.10 Swift compared with Dart, TypeScript and Python

### The languages side by side

| Feature | Swift | Dart | TypeScript | Python |
|---|---|---|---|---|
| Typing | Static, inferred | Static, inferred | Static, erased at run time | Dynamic, optional hints |
| Runs as | Native code via LLVM | JIT in debug, AOT native in release | JavaScript | Bytecode in an interpreter |
| Null safety | Optionals `T?` since 2014 | Sound null safety since 2.12 | `strictNullChecks` | None (type checkers only) |
| Memory | ARC (reference counting) | Garbage collector | Garbage collector | Reference counting plus a cycle collector |
| Value types | Structs, enums, collections | No user value types (records are immutable) | No | No |
| Sum types | Enums with associated values | Sealed classes, Dart 3 patterns | Discriminated unions | `Enum`, `match` in 3.10+ |
| Interfaces | Protocols with extensions | Abstract classes, mixins | Interfaces, structural | Protocols (typing), ABCs |
| Errors | `throws`, checked at call sites | Exceptions, unchecked | Exceptions, unchecked | Exceptions, unchecked |
| Concurrency | async/await, actors, data-race checks | async/await, isolates | async/await, single thread | asyncio, threads, processes |
| Packages | SwiftPM | pub | npm | pip / uv |
| Main UI framework | SwiftUI | Flutter | React | (none for apps) |

### The same function in four languages

```swift
// Swift
struct Order: Codable { let id: String; let total: Double; let couponCode: String? }

func discounted(_ order: Order) -> Double {
    guard let code = order.couponCode, code == "EID10" else { return order.total }
    return order.total * 0.9
}
```

```dart
// Dart
class Order {
  final String id;
  final double total;
  final String? couponCode;
  const Order(this.id, this.total, this.couponCode);
}

double discounted(Order order) =>
    order.couponCode == 'EID10' ? order.total * 0.9 : order.total;
```

```typescript
// TypeScript
interface Order { id: string; total: number; couponCode?: string }

const discounted = (order: Order): number =>
  order.couponCode === 'EID10' ? order.total * 0.9 : order.total;
```

```python
# Python
from dataclasses import dataclass

@dataclass(frozen=True)
class Order:
    id: str
    total: float
    coupon_code: str | None = None

def discounted(order: Order) -> float:
    return order.total * 0.9 if order.coupon_code == "EID10" else order.total
```

The shapes are nearly identical. The differences are underneath: the Swift struct is copied by value and can be decoded from JSON with no generated code, the Dart class needs `json_serializable` or hand-written `fromJson`, the TypeScript interface disappears at run time so you still need Zod to validate JSON, and the Python dataclass needs Pydantic for the same.

### SwiftUI compared with Flutter

| Idea | SwiftUI | Flutter |
|---|---|---|
| Building block | `struct ... : View` with `body` | `StatelessWidget` / `StatefulWidget` with `build` |
| Local state | `@State` | `State` with `setState` |
| Pass state down to edit | `@Binding` | value plus callback |
| Shared state | `@Observable` class, `@Environment` | Riverpod, Provider, `ChangeNotifier`, `InheritedWidget` |
| Layout | `VStack`, `HStack`, `ZStack`, modifiers | `Column`, `Row`, `Stack`, wrapper widgets |
| Navigation | `NavigationStack`, `navigationDestination` | Navigator 2.0, GoRouter |
| Async loading | `.task { }`, `.refreshable` | `FutureBuilder`, `initState`, Riverpod `AsyncValue` |
| Rendering | Native platform controls | Flutter's own engine (Impeller) draws every pixel |
| Platforms | Apple only | Android, iOS, web, desktop |
| Preview | `#Preview` canvas | Hot reload |
| Local DB | SwiftData | Drift, Isar, sqflite, Hive |

The biggest real difference is the renderer. SwiftUI uses Apple's native controls, so a `Toggle`, a `List` or a navigation bar look and behave exactly like the system, including accessibility, Dynamic Type and every new design change Apple makes, on day one. Flutter draws its own copies of these controls with its engine. That gives you one codebase and pixel-identical screens on Android and iOS, but you wait for the Flutter team to imitate new iOS designs, and some system features (widgets, Live Activities, App Clips, Watch apps, share extensions) still need native code.

> **Difference:** **Swift's null safety vs Dart's null safety.** Both make non-optional types non-nullable, and both have `?`, `?.`, `??` and `!`. In Swift, an optional is a real enum (`Optional<T>`) that you can `switch` on, `map`, nest (`Int??`) and unwrap with `if let` and `guard let`, which binds a new non-optional name. Dart uses **flow analysis** instead: after `if (x != null)`, the same variable is promoted to non-null, but only for local variables, not for fields. In practice, `guard let` in Swift and early `return` with promotion in Dart solve the same problem in slightly different ways.

> **Difference:** **SwiftUI vs Flutter for a new mobile app.** Choose **Flutter** when you need Android and iOS from one team and one codebase, which describes NOX, BloodBridge and ScamShield AI. Choose **SwiftUI** when the product is Apple-only or Apple-first, needs deep system integration (widgets, Watch, Vision Pro, HealthKit, Live Activities, Apple Pay flows), or must feel exactly native from the first day of each new iOS. Many companies mix them: a Flutter app with native Swift for the extensions and plugins Flutter cannot provide.

> **Real-world example:** **BloodBridge** stays a Flutter app, but its iOS version could gain a small SwiftUI **home-screen widget** showing "You can donate again in 23 days", counting down the 90-day cooldown. The widget lives in a separate WidgetKit extension target written in Swift. The Flutter app writes the last donation date into a shared **App Group** container with a plugin, and the widget reads it and asks the system to refresh at midnight. This is a typical amount of Swift in a Flutter team: a few hundred lines that make the iOS app feel native.

> **Looking ahead:** Cross-platform Swift is growing. Swift 6.3 shipped an official Android SDK and Swift 6.4 added Android support in SwiftPM's build system, while Kotlin Multiplatform (Chapter 54) is moving the other way, from Android towards iOS. Expect more teams to share business logic in one native language across both phones while keeping native UI on each. For you, the practical path is to stay with Flutter for full apps and learn enough Swift to write plugins, widgets and extensions.

> **In one line:** Swift feels like a stricter, faster Dart with value types and actors, and SwiftUI feels like Flutter with native controls, Apple-only reach and much deeper system access.

## 55.11 Putting it all together: a food delivery order tracker

You will now build the iOS app for a food delivery service like **foodpanda**: the customer sees a restaurant list, places an order, and then watches its status change from "placed" to "delivered". The app talks to the Vapor API from section 55.8 (or to the same routes in NestJS). It uses a protocol so tests can replace the network, an `@Observable` main-actor view model, structured concurrency for polling, SwiftData for past orders, and Swift Testing.

```text
DeliveryTracker/
├── DeliveryTracker.xcodeproj
├── DeliveryTracker/                    # app target (thin)
│   ├── DeliveryTrackerApp.swift        # @main, model container, environment
│   ├── TrackingView.swift              # the live status screen
│   └── PastOrdersView.swift            # SwiftData history
└── Packages/OrderKit/                  # local package: logic, no UI
    ├── Package.swift
    ├── Sources/OrderKit/
    │   ├── Models.swift                # Codable, Sendable structs and enums
    │   ├── OrderService.swift          # protocol + URLSession implementation
    │   └── TrackingModel.swift         # @Observable view model with polling
    └── Tests/OrderKitTests/
        └── TrackingModelTests.swift
```

### The models

```swift
// Packages/OrderKit/Sources/OrderKit/Models.swift
import Foundation

public enum OrderStatus: String, Codable, Sendable, CaseIterable {
    case placed, preparing, pickedUp = "picked_up", delivered, cancelled

    public var title: String {
        switch self {
        case .placed: "Order placed"
        case .preparing: "Restaurant is preparing your food"
        case .pickedUp: "Rider is on the way"
        case .delivered: "Delivered"
        case .cancelled: "Cancelled"
        }
    }

    public var isFinal: Bool { self == .delivered || self == .cancelled }
}

public struct Order: Codable, Sendable, Identifiable, Equatable {
    public let id: String
    public let restaurantId: Int
    public var status: OrderStatus
    public var etaMinutes: Int

    public init(id: String, restaurantId: Int, status: OrderStatus, etaMinutes: Int) {
        self.id = id
        self.restaurantId = restaurantId
        self.status = status
        self.etaMinutes = etaMinutes
    }
}
```

### The service protocol and the real implementation

```swift
// Packages/OrderKit/Sources/OrderKit/OrderService.swift
import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking   // on Linux, URLSession lives in this separate module
#endif

public protocol OrderService: Sendable {
    func placeOrder(restaurantId: Int, items: [String: Int]) async throws -> Order
    func fetchOrder(id: String) async throws -> Order
}

public struct HTTPOrderService: OrderService {
    let baseURL: URL
    public init(baseURL: URL) { self.baseURL = baseURL }

    private struct CreateOrder: Encodable { let restaurantId: Int; let items: [String: Int] }

    public func placeOrder(restaurantId: Int, items: [String: Int]) async throws -> Order {
        var request = URLRequest(url: baseURL.appending(path: "orders"))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(CreateOrder(restaurantId: restaurantId,
                                                                items: items))
        return try await send(request)
    }

    public func fetchOrder(id: String) async throws -> Order {
        try await send(URLRequest(url: baseURL.appending(path: "orders/\(id)")))
    }

    private func send<T: Decodable>(_ request: URLRequest) async throws -> T {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(T.self, from: data)
    }
}
```

The Vapor `OrderDTO` uses the field names `id`, `restaurantId`, `status` and `etaMinutes`, and the status strings match the enum's raw values, so the default `JSONDecoder` works with no key strategy.

### The view model

```swift
// Packages/OrderKit/Sources/OrderKit/TrackingModel.swift
import Foundation
import Observation

@Observable
@MainActor
public final class TrackingModel {
    public private(set) var order: Order?
    public private(set) var errorText: String?
    public private(set) var isPlacing = false

    private let service: any OrderService
    private let pollInterval: Duration

    public init(service: any OrderService, pollInterval: Duration = .seconds(5)) {
        self.service = service
        self.pollInterval = pollInterval
    }

    public func place(restaurantId: Int, items: [String: Int]) async {
        guard !items.isEmpty else { errorText = "Your cart is empty"; return }
        isPlacing = true
        defer { isPlacing = false }
        do {
            order = try await service.placeOrder(restaurantId: restaurantId, items: items)
            errorText = nil
        } catch {
            errorText = "Could not place the order. Please try again."
        }
    }

    /// Polls until the order is final or the calling task is cancelled.
    public func track() async {
        while let current = order, !current.status.isFinal, !Task.isCancelled {
            do {
                try await Task.sleep(for: pollInterval)
                order = try await service.fetchOrder(id: current.id)
                errorText = nil
            } catch is CancellationError {
                return                                    // the screen went away
            } catch {
                errorText = "Connection lost, retrying"   // keep polling on network errors
            }
        }
    }
}
```

The model is `@MainActor`, so SwiftUI can read it safely, and every property change happens on the main actor. The network calls suspend without blocking the main thread. The service is `Sendable`, so Swift 6 allows the main-actor model to call it. When the screen disappears, the `.task` that runs `track()` is cancelled, `Task.sleep` throws `CancellationError`, and polling stops.

> **Tip:** Polling every five seconds is the simplest thing that works. In production you would push status changes instead, with a WebSocket (Chapter 25) wrapped in an `AsyncStream`, or with push notifications. Because the screen only reads `model.order`, you can swap polling for a stream later without changing any view.

### The screens

```swift
// DeliveryTracker/TrackingView.swift
import SwiftUI
import SwiftData
import OrderKit

struct TrackingView: View {
    @State private var model: TrackingModel
    @Environment(\.modelContext) private var context

    init(service: any OrderService) {
        _model = State(initialValue: TrackingModel(service: service))
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                if let order = model.order {
                    StatusTimeline(current: order.status)
                    if !order.status.isFinal {
                        Text("Arriving in about \(order.etaMinutes) min")
                            .font(.title3.bold())
                    }
                } else {
                    Button {
                        Task { await model.place(restaurantId: 1, items: ["Biryani": 2]) }
                    } label: {
                        Label("Place order", systemImage: "bag")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(model.isPlacing)
                }
                if let error = model.errorText {
                    Text(error).foregroundStyle(.red).font(.footnote)
                }
            }
            .padding()
            .navigationTitle("Your order")
            // Restarts when the order id changes; cancelled when the view disappears.
            .task(id: model.order?.id) { await model.track() }
            .onChange(of: model.order?.status) { _, status in
                if status == .delivered, let order = model.order {
                    context.insert(PastOrder(id: order.id, restaurantId: order.restaurantId))
                }
            }
        }
    }
}

struct StatusTimeline: View {
    let current: OrderStatus
    private let steps: [OrderStatus] = [.placed, .preparing, .pickedUp, .delivered]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(steps, id: \.self) { step in
                let done = (steps.firstIndex(of: step) ?? 0) <= (steps.firstIndex(of: current) ?? -1)
                Label(step.title, systemImage: done ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(done ? .green : .secondary)
            }
        }
        .accessibilityElement(children: .combine)    // VoiceOver reads the timeline as one item
    }
}
```

```swift
// DeliveryTracker/PastOrdersView.swift
import SwiftUI
import SwiftData

@Model
final class PastOrder {
    @Attribute(.unique) var id: String
    var restaurantId: Int
    var deliveredAt: Date

    init(id: String, restaurantId: Int, deliveredAt: Date = .now) {
        self.id = id
        self.restaurantId = restaurantId
        self.deliveredAt = deliveredAt
    }
}

struct PastOrdersView: View {
    @Query(sort: \PastOrder.deliveredAt, order: .reverse) private var orders: [PastOrder]

    var body: some View {
        List(orders) { order in
            VStack(alignment: .leading) {
                Text("Order \(String(order.id.prefix(8)))")
                Text(order.deliveredAt, style: .date).font(.caption)
            }
        }
        .overlay {
            if orders.isEmpty { ContentUnavailableView("No past orders", systemImage: "clock") }
        }
    }
}
```

```swift
// DeliveryTracker/DeliveryTrackerApp.swift
import SwiftUI
import SwiftData
import OrderKit

@main
struct DeliveryTrackerApp: App {
    // Use your HTTPS API in production; localhost works in the Simulator during development.
    private let service = HTTPOrderService(baseURL: URL(string: "http://localhost:8080")!)

    var body: some Scene {
        WindowGroup {
            TabView {
                Tab("Track", systemImage: "bicycle") { TrackingView(service: service) }
                Tab("History", systemImage: "clock") { NavigationStack { PastOrdersView() } }
            }
        }
        .modelContainer(for: PastOrder.self)
    }
}
```

The force unwrap on `URL(string:)` is acceptable here because the string is a constant written by you, so a failure is a programmer error that shows up on the first launch.

### Testing the view model without a network

Because the model depends on the `OrderService` protocol, a test can pass a fake that returns scripted statuses. An actor keeps the fake safe under Swift 6.

```swift
// Packages/OrderKit/Tests/OrderKitTests/TrackingModelTests.swift
import Testing
@testable import OrderKit

actor ScriptedService: OrderService {
    private var statuses: [OrderStatus]
    init(statuses: [OrderStatus]) { self.statuses = statuses }

    func placeOrder(restaurantId: Int, items: [String: Int]) async throws -> Order {
        Order(id: "T1", restaurantId: restaurantId, status: .placed, etaMinutes: 30)
    }

    func fetchOrder(id: String) async throws -> Order {
        let next = statuses.isEmpty ? .delivered : statuses.removeFirst()
        return Order(id: id, restaurantId: 1, status: next, etaMinutes: 10)
    }
}

@MainActor
struct TrackingModelTests {
    @Test func emptyCartShowsError() async {
        let model = TrackingModel(service: ScriptedService(statuses: []))
        await model.place(restaurantId: 1, items: [:])
        #expect(model.order == nil)
        #expect(model.errorText == "Your cart is empty")
    }

    @Test func trackingStopsWhenDelivered() async {
        let service = ScriptedService(statuses: [.preparing, .pickedUp, .delivered])
        let model = TrackingModel(service: service, pollInterval: .milliseconds(1))
        await model.place(restaurantId: 1, items: ["Biryani": 1])
        #expect(model.order?.status == .placed)

        await model.track()                 // returns once the status is final
        #expect(model.order?.status == .delivered)
    }
}
```

Run `swift test` inside `Packages/OrderKit` on any machine with Swift, or press Command-U in Xcode. The tests take milliseconds because the poll interval is injected.

### How the pieces connect

1. `DeliveryTrackerApp` creates the `HTTPOrderService`, the SwiftData container and the tabs.
2. `TrackingView` owns a `TrackingModel` in `@State`. The button calls `place`, which `POST`s to `/orders` on the Vapor (or NestJS) API.
3. When `order` gets an id, `.task(id:)` starts `track()`, which `GET`s `/orders/:id` every five seconds and updates `order` on the main actor.
4. SwiftUI redraws only `StatusTimeline` and the ETA text, because those are the views that read `order`.
5. When the status becomes `.delivered`, polling ends and the view saves a `PastOrder` with SwiftData, which `PastOrdersView` shows through `@Query`.
6. In CI, `swift test` runs the package tests on Linux, and a macOS job builds the app, runs UI tests and uploads to TestFlight.

> **Real-world example:** A food delivery app like **foodpanda** could extend this design with a **Live Activity**, the lock-screen and Dynamic Island card that shows "Rider is 4 minutes away" without opening the app. Live Activities are built with ActivityKit and SwiftUI and can be updated by push notifications from the server. The same `OrderStatus` enum and `Order` struct from `OrderKit` would be shared by the app and the Live Activity extension, so the status names and the decoding logic exist in exactly one place.

> **Looking ahead:** Apple's Foundation Models framework, introduced in 2025, gives apps access to an on-device language model from Swift. Expect delivery and shopping apps to use features like this for private, offline tasks such as summarising reviews or turning "the usual from Kolachi, but less spicy" into a cart, while heavy AI work stays on servers like your FastAPI backend. Learning Swift concurrency and `@Generable`-style structured output types now will make those APIs easy to adopt.

## Swift and SwiftUI cheat sheet

| Task | Swift |
|---|---|
| Constant / variable | `let x = 1` / `var y = 2` |
| Optional and default | `let n: Int? = nil`; `n ?? 0` |
| Unwrap | `if let n { }`, `guard let n else { return }` |
| String interpolation | `"Total: \(total)"` |
| Closed / half-open range | `1...5` / `0..<count` |
| Array, dictionary, set | `[1, 2]`, `["a": 1]`, `Set([1, 2])` |
| Map, filter, reduce | `xs.map { $0 * 2 }`, `xs.filter { $0 > 1 }`, `xs.reduce(0, +)` |
| Function with labels | `func send(_ msg: String, to user: String)` |
| Struct / class / enum | `struct A { }`, `final class B { }`, `enum C { case x(Int) }` |
| Protocol and extension | `protocol P { func f() }`, `extension P { func g() { } }` |
| Generic with constraint | `func max<T: Comparable>(_ xs: [T]) -> T?` |
| Opaque / existential | `some View` / `any Payable` |
| Throw and catch | `throw E.bad`; `do { try f() } catch { }` |
| Typed throws | `func f() throws(MyError)` |
| Weak capture | `{ [weak self] in guard let self else { return } }` |
| Async call | `let x = try await load()` |
| Parallel children | `async let a = f()`; `withTaskGroup(of:)` |
| Start a task | `Task { await work() }`; `task.cancel()` |
| Actor | `actor Store { var items: [Item] = [] }` |
| Main actor | `@MainActor final class ViewModel { }` |
| Background work | `@concurrent func heavy() async -> R` |
| Package commands | `swift build`, `swift run`, `swift test`, `swift package update` |
| Test | `@Test func t() { #expect(a == b) }` |
| View | `struct V: View { var body: some View { Text("Hi") } }` |
| Local / passed state | `@State private var n = 0` / `@Binding var n: Int` |
| Shared model | `@Observable final class M { }`, `.environment(m)`, `@Environment(M.self)` |
| Bindings to a model | `@Bindable var m: M`; `$m.name` |
| Navigation | `NavigationStack(path: $path)`, `.navigationDestination(for: T.self)` |
| Load on appear | `.task { await load() }`, `.refreshable { }` |
| SwiftData | `@Model`, `.modelContainer(for:)`, `@Query`, `context.insert(x)` |
| Archive for release | `xcodebuild ... archive`, then upload to App Store Connect |

## Chapter summary

- Apple announced **Swift** in 2014 to replace Objective-C with a safe, fast, modern language that still uses every Apple framework. It became open source in 2015 and runs on Linux, Windows, Android and WebAssembly. The current release is Swift 6.4 with Xcode 27.
- Install with **Xcode** on a Mac for apps, or **Swiftly** or Docker on Linux for the language, packages and servers.
- Swift syntax prefers `let`, infers types, never converts numbers silently, traps on overflow, has exhaustive `switch` with pattern matching, labelled arguments, trailing closures and value-type collections.
- **Structs** and **enums** are values and should be your default; **classes** are shared references for things with identity. Enums with associated values model states. **Protocols** with extensions and **generics** share behaviour; `some` is fast and fixed, `any` is a flexible box.
- **Optionals** make missing values part of the type. `throws`/`try` make failure visible, and **typed throws** names the exact error. **ARC** frees objects as soon as no strong reference remains, so break cycles with `weak` and `[weak self]`.
- **Concurrency** uses `async`/`await`, `async let`, task groups, cooperative cancellation, **actors** for shared state and `@MainActor` for UI. Swift 6 mode turns data races into compile errors; Swift 6.2's approachable concurrency makes code main-actor by default with `@concurrent` for background work.
- **SwiftPM** builds packages from `Package.swift`. Keep logic in a local package. Test with **Swift Testing** (`@Test`, `#expect`, `#require`), and keep XCTest for UI and older tests.
- **SwiftUI** builds screens as structs with `body`. `@State`, `@Binding`, `@Observable`, `@Bindable` and `@Environment` hold state; `List` and `NavigationStack` handle lists and navigation; `.task` with `URLSession` and `Codable` loads data; **SwiftData** stores models locally. **Vapor** brings Swift to the server.
- Releasing needs a developer account, signing, increasing build numbers, privacy strings and manifests, TestFlight, App Review and ideally a phased rollout.
- Compared with Dart and Flutter, Swift adds value types, ARC and compile-time data-race safety, and SwiftUI gives native controls and deep system access but only on Apple platforms.

## Key terms

| Term | Simple meaning |
|---|---|
| Swift | Apple's compiled, statically typed, memory-safe language |
| Xcode | Apple's IDE for building, signing and uploading apps |
| Swiftly | The official tool to install and switch Swift toolchains |
| Optional | A type that may hold a value or `nil`, written `T?` |
| Optional binding | Unwrapping with `if let` or `guard let` |
| Value type | A type that is copied on assignment, such as a struct or enum |
| Reference type | A type whose variables share one instance, such as a class |
| Copy-on-write | Sharing storage until one copy changes, then copying |
| Associated value | Data carried by one case of an enum |
| Protocol | A list of requirements a type promises to meet |
| Protocol extension | Default methods added to every type that conforms |
| Generic | Code that works for any type meeting given constraints |
| Opaque type (`some`) | A hidden but fixed concrete type |
| Existential (`any`) | A box that can hold any type conforming to a protocol |
| Typed throws | A function declaring the exact error type it can throw |
| ARC | Automatic Reference Counting: freeing objects when no strong reference remains |
| Reference cycle | Objects holding each other strongly so ARC never frees them |
| `weak` / `unowned` | References that do not keep an object alive |
| Structured concurrency | Child tasks that must finish before their parent scope ends |
| Actor | A type that lets only one task at a time touch its state |
| Main actor | The global actor for the main thread, where UI runs |
| `Sendable` | A type safe to pass between concurrent tasks |
| Data race | Two threads touching the same memory at once, at least one writing |
| SwiftPM | Swift Package Manager: Swift's build and dependency tool |
| Swift Testing | The modern test framework with `@Test` and `#expect` |
| SwiftUI | Apple's declarative UI framework |
| Modifier | A method that wraps a view to change how it looks or behaves |
| `@State` / `@Binding` | State a view owns / a two-way link to someone else's state |
| `@Observable` | A macro that makes a class's property changes trackable by views |
| SwiftData | Apple's model-based local persistence framework, built on Core Data |
| Provisioning profile | A file linking an app ID, certificate, devices and capabilities |
| TestFlight | Apple's beta testing service |
| App Review | Apple's check of every app and update before release |

## Exercises

1. Install Swift with Swiftly or the Docker image. Write a script that prints your name, the result of `0.1 + 0.2`, and the number of characters and UTF-8 bytes in a string containing Urdu text and an emoji.
2. Write a function `describe(minutes:isRaining:)` that uses a `switch` on a tuple with ranges, `where` clauses and `_`. Add a case and watch the compiler complain when the `switch` is no longer exhaustive.
3. Create a `MenuItem` struct and a `RiderSession` class. Show in code that changing a copy of the struct does not affect the original, while changing a second reference to the class does.
4. Model a payment result as an enum with associated values (`approved`, `needsOTP`, `declined`). Write a function that turns it into a user message, then add a new case and fix every compile error.
5. Define a `Payable` protocol with a protocol extension, two conforming structs, and a generic function constrained to `some Payable`. Then store both kinds in an `[any Payable]` array and explain in a comment why that needs `any`.
6. Write a `validate(password:)` function with typed throws and a `do`/`catch` that switches over the error cases without a `default`.
7. Build two classes that reference each other and add `deinit` prints. Show the leak, then fix it with `weak`. Repeat with a stored closure and `[weak self]`.
8. Write an actor that counts page views. Hit it 10,000 times from a task group and print the final count. Then try the same with a plain class in Swift 6 mode and record the compiler error.
9. Create a SwiftPM package with a library, an executable and a test target. Write the `Pricing.total(for:)` function from section 55.7 and at least five Swift Testing tests, including a parameterised one.
10. On a Mac, build a SwiftUI screen with a `List` of restaurants, `.searchable`, swipe-to-hide and a `NavigationStack` that pushes a detail screen. Add a "Back to start" button that clears the path.
11. Add a `DeliveryAPI` to that app that loads restaurants from a JSON endpoint (your NestJS API or the Vapor server) with `.task` and `.refreshable`, and shows a `ContentUnavailableView` when it fails.
12. Add SwiftData favourites with `@Model`, `@Query` and swipe-to-delete. Kill and relaunch the app to prove the data persists.
13. Build the full order tracker from section 55.11, run the Vapor server locally, and write one more test that checks the error text when the network fails.
14. Archive the app and upload it to TestFlight (if you have a developer account), or write a step-by-step release checklist for it, including build numbers, privacy strings, privacy labels and a phased release plan.

## Interview questions

> **Interview:** What is the difference between a struct and a class in Swift, and how do you choose?

A struct is a value type: assigning or passing it makes an independent copy, though copy-on-write makes the copying of collections cheap. A struct has no inheritance, its mutating methods must be marked `mutating`, and a `let` struct cannot change at all. A class is a reference type: variables share one instance, it supports inheritance and `deinit`, it has identity that you can compare with `===`, and its lifetime is managed by ARC. I use structs by default, especially for models and API data, because values are easier to reason about and safe to share between concurrent tasks. I choose a class when I need shared identity and a lifetime, such as a network client or an `@Observable` view model, or when a framework requires subclassing.

> **Interview:** How do optionals work, and what are the safe ways to unwrap them?

An optional `T?` is an enum with two cases, `.some(T)` and `.none`, and a non-optional type can never be `nil`, so missing values are visible in the type system. The safe ways to unwrap are `if let` and `guard let`, which bind a non-optional constant when there is a value; optional chaining with `?.`, which returns `nil` if any link is missing; the nil-coalescing operator `??` for a default; and `map` or `flatMap` to transform only when a value is present. Force unwrapping with `!` crashes on `nil`, so I use it only where `nil` would be a programmer error, such as a constant URL.

> **Interview:** Explain ARC and how retain cycles happen and are fixed.

ARC, automatic reference counting, keeps a count of strong references to each class instance. The compiler inserts the increments and decrements, and when the count reaches zero the object is freed immediately and its `deinit` runs, so memory use is predictable and there are no garbage-collection pauses. A retain cycle happens when objects hold strong references to each other, directly or through a closure that captures `self`, so their counts never reach zero and they leak. I fix it by making one side `weak`, which becomes `nil` when the object goes away, or `unowned` when the lifetimes are tied and certain, and by using `[weak self]` in stored or escaping closures. I check with `deinit` logs and Xcode's Memory Graph Debugger.

> **Interview:** What is the difference between `some` and `any`?

`some Protocol` is an opaque type. The function or property returns or accepts one specific concrete type that conforms to the protocol, the compiler knows what it is, and the caller does not, so it is as fast as using the concrete type and keeps associated types working. SwiftUI's `var body: some View` relies on this. `any Protocol` is an existential: a box that can hold any conforming type, different at different times, which lets you build heterogeneous arrays. It costs some indirection and memory and limits what you can do with associated types. I default to `some` and use `any` only when I need mixed types in one place.

> **Interview:** What is an actor, and what problem does it solve?

An actor is a reference type that protects its mutable state by allowing only one task at a time to run its isolated code. Code outside the actor must call it with `await`, because it may have to wait its turn, and the compiler enforces this. It solves data races, where two threads change the same memory at once, without manual locks and without blocking threads. One subtlety is reentrancy: when an actor method awaits, other calls can run on the actor before it resumes, so state must be re-checked after each `await`. `@MainActor` is a global actor that represents the main thread, which is where UI code must run.

> **Interview:** What changed with Swift 6 strict concurrency, and how would you migrate an app?

In the Swift 6 language mode the compiler checks complete data-race safety: values passed between concurrency domains must be `Sendable`, and actor-isolated state can only be accessed in ways the compiler can prove safe. What were warnings in Swift 5 mode become errors. I would migrate one module at a time: first enable complete concurrency checking as warnings in Swift 5 mode, fix them by turning shared mutable classes into actors or main-actor types and models into `Sendable` structs, mark UI code `@MainActor`, and only then switch the module to Swift 6 mode. For app targets I would also use Swift 6.2's default main-actor isolation and approachable concurrency, and mark heavy work `@concurrent`. I would avoid blanket `@unchecked Sendable`, using it only for types I have verified, such as ones protected by a `Mutex`.

> **Interview:** Explain `@State`, `@Binding` and `@Observable` in SwiftUI.

`@State` is storage owned by one view. SwiftUI keeps it alive while the view is on screen and recomputes the view's body when it changes. `@Binding` owns nothing; it is a two-way reference to state owned by another view, created with `$value`, so a child can read and change its parent's value. `@Observable` is a macro for classes holding shared state or logic. SwiftUI tracks which properties each view reads and redraws only those views when exactly those properties change. I keep an `@Observable` model in `@State` in the view that owns it, pass it down as a plain property or through `.environment`, and use `@Bindable` when a child needs bindings to its properties.

> **Interview:** How does `.task` differ from starting a `Task` in `onAppear`?

The `.task` modifier starts an async task when the view appears and cancels it automatically when the view disappears. With `.task(id:)` it also cancels and restarts the task when the id changes. A `Task` started in `onAppear` is not tied to the view, so it keeps running after the user leaves, can update state for a screen that is gone, and must be stored and cancelled by hand. I use `.task` for loading and for long-running loops such as polling, and rely on cooperative cancellation in the async code it calls.

> **Interview:** How would you release an iOS app and keep releases safe?

I would make sure the bundle ID, signing and capabilities are set up, the version and an increasing build number are set by CI, every permission has a clear usage description, and the privacy manifest and App Store privacy labels are accurate. CI would run tests, archive with `xcodebuild`, and upload to App Store Connect with an API key, through fastlane or Xcode Cloud. The build goes to TestFlight for internal testing, then to external testers if needed, and then the same build is submitted for App Review. I would use a phased release, watch crash reports and metrics, and keep risky features behind remote flags, because a fix needs a new review and cannot be rolled back instantly like a web deploy.

> **Interview:** You know Flutter. When would you recommend SwiftUI instead, and how would you combine them?

I would recommend Flutter when one team must ship Android and iOS from one codebase with the same UI, which is most startup apps. I would recommend SwiftUI when the product is Apple-only or Apple-first, needs the native look and behaviour of each new iOS release immediately, or depends heavily on system features such as widgets, Live Activities, Apple Watch, HealthKit or share extensions. Often the best answer is both: a Flutter app for the main screens, with Swift for plugins, platform channels and extension targets. I would share data between them through App Groups or method channels and keep the Swift parts small and well tested.
