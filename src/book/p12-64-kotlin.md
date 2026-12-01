# Chapter 64: Kotlin: Android with Jetpack Compose, Ktor and Kotlin Multiplatform

You already build Android apps with Flutter. Under every Flutter app there is a small Android project, and its main file is `MainActivity.kt`. That `.kt` file is Kotlin. When you wrote a platform channel in Chapter 21 to call native code, the native side was Kotlin too. Kotlin is the language Google recommends for Android, the language of Jetpack Compose, and a serious choice for backends with Ktor and Spring Boot. With Kotlin Multiplatform it can also share business logic, and even the whole user interface, between Android, iOS, desktop and the web.

Learning Kotlin gives you three practical things. First, you can open any native Android codebase and understand it, which matters because many companies keep native Android teams. Second, you can write the native parts of your Flutter apps with confidence: background location for NOX, a payment SDK, a home-screen widget. Third, you get a second cross-platform option to compare with Flutter, so you can advise a client honestly instead of by habit.

Kotlin will feel familiar. It has null safety like Dart, type inference like TypeScript, and data classes that look like Python dataclasses. Its biggest new idea for you is **structured concurrency** with coroutines, a cleaner model of async work than `Future` or `Promise`. This chapter goes from your first `main` function to a Compose app that talks to a Ktor server, and ends with a small food delivery tracker built in both.

**What you will learn in this chapter**

- Why JetBrains created Kotlin, and how it became the main language for Android
- Installing the toolchain, running Kotlin from the command line and from Gradle
- Syntax: `val` and `var`, types, `when`, functions, lambdas, collections
- Classes, data classes, sealed classes, objects, interfaces and extension functions
- Null safety, the `?.`, `?:` and `!!` operators, exceptions and `Result`
- Coroutines, `suspend` functions, scopes, dispatchers, cancellation, `Flow` and `StateFlow`
- The Gradle Kotlin DSL, version catalogs, project structure and testing
- Jetpack Compose: composables, state, recomposition, lists and a `ViewModel`
- Ktor: a REST API with routing, JSON, validation, errors and tests
- Kotlin Multiplatform and Compose Multiplatform: `commonMain`, `expect`/`actual`, iOS
- A careful comparison of Kotlin with TypeScript, Python and Dart, and of Compose with Flutter

> **Analogy:** Think of Kotlin as a **modern kitchen built inside an old restaurant**. The restaurant is the Java Virtual Machine, with decades of equipment, suppliers and trained staff (Java libraries). Kotlin did not knock the building down. It added safer knives (null safety), labelled containers (data classes), and a head chef who makes sure no cook leaves a pot on the stove when the shift ends (structured concurrency). The new kitchen can use every old tool, and later it opened branches in other cities (iOS, desktop, web) using the same recipes. We will come back to this restaurant through the chapter.

## 64.1 The problem Kotlin solved and a short history

### Java's pain points

By 2010 Java ran most of the world's server code and all of Android. It was fast and stable, but writing it was slow. A simple class with three fields needed a constructor, getters, setters, `equals`, `hashCode` and `toString`, often 50 lines for one idea. Any reference could be `null`, so `NullPointerException` was the most common crash in Java programs. Lambdas only arrived in Java 8 in 2014, and Android developers were stuck on old Java versions for years after that because Android did not support new Java features right away.

> **The problem it solved:** **JetBrains**, the company behind IntelliJ IDEA, had a large Java codebase and wanted a more productive language that still ran on the JVM and worked with all their existing Java code. Scala was powerful but compiled slowly and was hard to learn. In July 2011 JetBrains announced **Project Kotlin**, named after Kotlin Island near St Petersburg, where much of the team worked. The goals were clear: full Java interoperability, null safety in the type system, less boilerplate, and fast compilation with excellent IDE support. **Kotlin 1.0** was released in February 2016 with a promise of backward compatibility.

### From side project to Android's main language

Android developers adopted Kotlin early because it ran on old Android versions and removed so much boilerplate. Google noticed.

> **From the past:** At **Google I/O in May 2017**, Google announced official support for Kotlin on Android. When the slide appeared on stage, the audience in the amphitheatre cheered loudly, which is rare for a language announcement. Until then Android developers who used Kotlin took a risk: Google might never support it. Official support meant Android Studio, documentation and libraries would treat Kotlin as a first-class language. Two years later, at Google I/O 2019, Google went further and called Android development "Kotlin-first". The lesson: a language wins when it solves real daily pain *and* removes the risk of adopting it. Java interoperability let teams add Kotlin one file at a time, so the risk was low.

| Year | Event |
|---|---|
| 2011 | JetBrains announces Project Kotlin |
| 2016 | Kotlin 1.0 |
| 2017 | Google announces official Android support |
| 2018 | Coroutines become stable in Kotlin 1.3; Ktor 1.0 |
| 2019 | Android becomes "Kotlin-first"; Jetpack Compose announced |
| 2021 | Jetpack Compose 1.0 |
| 2023 | Kotlin Multiplatform declared stable |
| 2024 | Kotlin 2.0 with the new K2 compiler |
| 2025 | Compose Multiplatform for iOS declared stable |
| 2026 | Kotlin 2.4 line; Android Gradle Plugin 9 has Kotlin built in |

### Where Kotlin runs today

Kotlin is one language with several compilers, called **targets**:

- **Kotlin/JVM** compiles to Java bytecode. It runs on Android, on servers (Ktor, Spring Boot) and on desktop.
- **Kotlin/Native** compiles to machine code with LLVM. It runs on iOS, macOS, Linux and Windows without a JVM.
- **Kotlin/JS** compiles to JavaScript.
- **Kotlin/Wasm** compiles to WebAssembly for the browser.

> **Key idea:** Kotlin is not "a better Java" only. It is a language whose common code can compile to the JVM, to native machine code and to the web. On Android it is the default. Elsewhere it is one strong option among several.

> **In one line:** Kotlin is a concise, null-safe language from JetBrains that runs anywhere Java runs, and also on iOS, desktop and the web.

## 64.2 Installing, the toolchain and the first program

### What you install

| Tool | What it is | How to get it |
|---|---|---|
| JDK 17 or newer | Java runtime and tools; Gradle and Kotlin/JVM need it | `sudo apt install openjdk-21-jdk` or SDKMAN |
| `kotlinc` | The command-line Kotlin compiler | SDKMAN: `sdk install kotlin` |
| Gradle | The build tool almost every Kotlin project uses | Comes with each project as the Gradle wrapper |
| IntelliJ IDEA | JetBrains' IDE, best for server and KMP work | jetbrains.com or the Toolbox app |
| Android Studio | Google's IDE built on IntelliJ, for Android | developer.android.com/studio |

On Ubuntu, SDKMAN is the easiest way to manage JDK and Kotlin versions:

```bash
# Install SDKMAN, then a JDK and the Kotlin compiler.
curl -s "https://get.sdkman.io" | bash
source "$HOME/.sdkman/bin/sdkman-init.sh"
sdk install java 21-tem     # Eclipse Temurin JDK 21
sdk install kotlin          # latest stable kotlinc (2.4.x at the time of writing)
kotlinc -version
```

> **Note:** You do not need `kotlinc` for real projects. Gradle downloads the right Kotlin compiler for each project from its build file. `kotlinc` is handy for small experiments and scripts. JetBrains is also building the **Kotlin Toolchain** (formerly Amper), a newer CLI with `kotlin new`, `kotlin build` and `kotlin run` and a simple YAML project file. In late 2026 JetBrains recommends it for new Multiplatform projects, but Gradle is still what you will find in almost every existing codebase, so this chapter uses Gradle.

### Hello, Kotlin

```kotlin
// hello.kt
fun main() {
    val name = "Willaye"            // val: read-only, type String is inferred
    println("Hello, $name!")        // $name is string interpolation, like Dart
    println("Name has ${name.length} letters")  // ${...} for expressions
}
```

```bash
kotlinc hello.kt -include-runtime -d hello.jar   # compile to a runnable JAR
java -jar hello.jar                              # run it on the JVM
kotlinc -script quick.main.kts                   # or run a script file directly
```

A file can hold any number of top-level functions. You do not need a class around `main`, unlike Java. The `-include-runtime` flag bundles the small Kotlin standard library into the JAR.

### Your first Gradle project

Real projects use Gradle. IntelliJ's New Project wizard (Kotlin, Gradle, Kotlin DSL) creates this layout:

```text
hello-kotlin/
├── settings.gradle.kts        project name and list of modules
├── build.gradle.kts           plugins, dependencies, Kotlin settings
├── gradle/
│   ├── libs.versions.toml     version catalog: all versions in one place
│   └── wrapper/               the Gradle wrapper JAR and its settings
├── gradlew, gradlew.bat       scripts that download and run the right Gradle
└── src/
    ├── main/kotlin/Main.kt    application code
    └── test/kotlin/MainTest.kt tests
```

The wizard also writes `build.gradle.kts`, which applies the `kotlin("jvm")` and `application` plugins, lists dependencies from Maven Central and sets `kotlin { jvmToolchain(21) }`. Sections 64.7 and 64.9 show complete build files. You drive everything through the wrapper:

```bash
./gradlew run      # compile and run main
./gradlew test     # run tests
./gradlew build    # compile, test and package
```

> **Common mistake:** Running a system-wide `gradle` command instead of `./gradlew`. Each project pins its own Gradle version in `gradle/wrapper/gradle-wrapper.properties`, and the Android Gradle Plugin needs a specific minimum (AGP 9.5 needs Gradle 9.6). A different global Gradle gives confusing errors. Always use the wrapper, and commit the `gradle/wrapper` folder to Git.

> **Difference:** **`kotlinc` vs Gradle.** `kotlinc` compiles the files you give it, with no dependency management. It is like running `tsc file.ts` by hand. Gradle reads a build script, downloads libraries from Maven Central, compiles only what changed, runs tests and packages the app, much like `npm` plus a build tool together. Use `kotlinc` to try an idea, and Gradle for anything you will keep.

## 64.3 Syntax and types, control flow, functions and collections

### Variables and basic types

```kotlin
val city = "Lahore"        // read-only reference (like Dart final, TS const)
var orders = 0             // mutable
orders += 1

val price: Double = 1499.0 // explicit type when you want it
val qty: Int = 3
val total = price * qty    // Double, inferred
val isPaid: Boolean = false
val initial: Char = 'L'
val big: Long = 9_000_000_000L   // underscores for readability, L for Long
```

Kotlin's basic types are `Int`, `Long`, `Short`, `Byte`, `Double`, `Float`, `Boolean`, `Char` and `String`. There are no primitive and boxed versions for you to choose between, as in Java. The compiler uses fast JVM primitives where it can. Numbers never convert silently: `val x: Long = qty` does not compile, you write `qty.toLong()`.

> **Difference:** **`val` vs `var` vs `const val`.** `val` means the reference cannot be reassigned, but the object may still change: a `val list = mutableListOf(1)` can still grow. `var` can be reassigned. `const val` is a compile-time constant (a primitive or `String` known at compile time), allowed only at the top level or inside an `object`. Prefer `val` everywhere and use `var` only when you must.

Strings use `$name` and `${expr}` templates like Dart, and triple-quoted raw strings `"""..."""` with `.trimIndent()` for multi-line text such as JSON.

### Control flow is made of expressions

In Kotlin, `if`, `when` and `try` are **expressions**: they return a value. That is why Kotlin has no `? :` ternary operator.

```kotlin
val deliveryFee = if (total > 2000) 0 else 150

val label = when (orders) {           // when replaces switch
    0 -> "No orders yet"
    1 -> "One order"
    in 2..9 -> "A few orders"          // ranges
    else -> "Busy day"
}

for (i in 1..3) println(i)            // 1, 2, 3
for (i in 0 until 3) println(i)       // 0, 1, 2
for (i in 10 downTo 0 step 5) println(i)  // 10, 5, 0

var tries = 0
while (tries < 3) tries++
```

`when` without an argument works like an `if`/`else if` chain:

```kotlin
fun riskLevel(amount: Long, newDevice: Boolean): String = when {
    amount > 500_000 && newDevice -> "HIGH"
    amount > 500_000 || newDevice -> "MEDIUM"
    else -> "LOW"
}
```

### Functions

```kotlin
// Block body with explicit return type.
fun subtotal(price: Double, qty: Int): Double {
    return price * qty
}

// Expression body: one expression after =, return type inferred.
fun withTax(amount: Double, rate: Double = 0.17) = amount * (1 + rate)  // default argument

fun main() {
    println(withTax(1000.0))              // uses rate = 0.17
    println(withTax(amount = 1000.0, rate = 0.05))  // named arguments
}
```

Named and default arguments remove most of the method overloading that Java needed. A function that returns nothing returns `Unit`, which you normally leave out. A function that never returns (it always throws) returns `Nothing`.

### Lambdas and higher-order functions

```kotlin
val double: (Int) -> Int = { x -> x * 2 }   // a function type and a lambda
val square = { x: Int -> x * x }

// A higher-order function takes a function as a parameter.
fun retry(times: Int, block: () -> Boolean): Boolean {
    repeat(times) { if (block()) return true }
    return false
}

fun main() {
    println(double(4))                       // 8
    // Trailing lambda: if the last parameter is a function, put it outside ( ).
    val ok = retry(3) { Math.random() > 0.5 }
    // A lambda with one parameter can use the implicit name `it`.
    println(listOf(1, 2, 3).map { it * 10 }) // [10, 20, 30]
}
```

The **trailing lambda** rule is the reason Compose and Ktor code looks like a nested description: `Column { Text("Hi") }` is a function call whose last argument is a lambda.

### Collections

Kotlin separates **read-only** and **mutable** collection interfaces.

```kotlin
val cities = listOf("Lahore", "Karachi", "Islamabad")     // List<String>, read-only
val cart = mutableListOf("kurta")                          // MutableList<String>
cart += "dupatta"

val stock = mapOf("SKU-1" to 12, "SKU-2" to 0)             // `to` builds a Pair
val tags = setOf("sale", "new", "sale")                    // {sale, new}

data class Item(val name: String, val price: Int, val qty: Int)

val items = listOf(Item("Biryani", 650, 2), Item("Raita", 120, 1), Item("Naan", 60, 4))

val total = items.sumOf { it.price * it.qty }              // 1660
val names = items.map { it.name }                          // [Biryani, Raita, Naan]
val cheap = items.filter { it.price < 200 }                // Raita, Naan
val byPrice = items.sortedByDescending { it.price }
val (big, small) = items.partition { it.price > 100 }      // destructuring a Pair
val grouped = items.groupBy { if (it.price > 100) "main" else "side" }
val first = items.firstOrNull { it.qty > 10 }              // null if none
```

These functions create a new list at each step. For long chains over large data, call `asSequence()` first to make the pipeline lazy.

> **Difference:** **`List` vs `MutableList`.** `List` has no `add` or `remove`. It is a read-only *view*, not a deep guarantee: the same object might be a `MutableList` that someone else changes. Return `List` from your functions so callers cannot change your data, and keep the `MutableList` private. For truly unchangeable data across threads, copy into a new list or use the `kotlinx.collections.immutable` library.

> **Tip:** Scope functions make short code clearer: `let` runs a block on a value (often after `?.`), `apply` configures an object and returns it, and `also` adds a side effect such as logging. Use them where they help, not everywhere.

> **In one line:** Kotlin syntax is expression-based, with inferred types, named and default arguments, trailing lambdas and rich read-only collections.

## 64.4 Classes, objects and extension functions

### Classes and constructors

```kotlin
// The primary constructor is part of the class header.
// `val`/`var` parameters become properties automatically.
class Rider(val id: String, var name: String, private var rating: Double = 5.0) {

    init {                                   // runs when an object is created
        require(rating in 0.0..5.0) { "rating must be 0..5" }
    }

    val isTopRated: Boolean                  // computed property with a getter
        get() = rating >= 4.8

    fun rate(stars: Int) {
        rating = (rating * 9 + stars) / 10   // simple moving average
    }
}

fun main() {
    val r = Rider("r1", "Ali")               // no `new` keyword
    r.rate(4)
    println(r.isTopRated)
}
```

Classes are **final by default**: nobody can extend them unless you mark them `open`. This is the opposite of Java and Dart, and it follows the advice "design for inheritance or forbid it" (Chapter 5, Object-Oriented Programming).

```kotlin
open class Account(val id: String) {
    open fun limit(): Long = 50_000
}

class MerchantAccount(id: String) : Account(id) {
    override fun limit(): Long = 1_000_000
}

interface Notifier {
    fun send(to: String, text: String)
    fun sendAll(to: List<String>, text: String) = to.forEach { send(it, text) } // default method
}
```

Visibility modifiers are `public` (the default), `private` (inside the class or file), `protected` (class and subclasses) and `internal` (anywhere in the same Gradle module).

### Data classes

A **data class** is a class whose main job is to hold data. The compiler writes `equals`, `hashCode`, `toString`, `copy` and destructuring for you.

```kotlin
data class Order(
    val id: Long,
    val customer: String,
    val totalPaisa: Long,          // store money as whole paisa, never Double
    val status: String = "PLACED",
)

fun main() {
    val a = Order(1001, "Sara", 166_000)
    val b = a.copy(status = "PAID")          // new object, one field changed
    println(a == b)                          // false: compares fields, not identity
    println(b)                               // Order(id=1001, customer=Sara, ...)
    val (id, customer) = b                   // destructuring by position
}
```

This replaces about 50 lines of Java, and it is the same idea as a Dart class with `freezed`, a Python `@dataclass`, or a TypeScript object type with spread copies.

### Sealed classes and interfaces

A **sealed** type has a fixed, known set of subtypes, all declared in the same module. The compiler knows every case, so a `when` over it needs no `else`, and adding a new case breaks every `when` that forgot to handle it. This is how Kotlin models state and results.

```kotlin
sealed interface PaymentResult {
    data class Success(val txnId: String) : PaymentResult
    data class Declined(val reason: String) : PaymentResult
    data object Timeout : PaymentResult          // a singleton case with no data
}

fun message(r: PaymentResult): String = when (r) {
    is PaymentResult.Success  -> "Paid. Reference ${r.txnId}"   // smart cast: r is Success here
    is PaymentResult.Declined -> "Declined: ${r.reason}"
    PaymentResult.Timeout     -> "Bank did not answer. Please try again."
}   // no else needed: the compiler checks that all cases are covered
```

Since Kotlin 2.2, a branch in `when` may also have a **guard condition**, written with `if` after the type check:

```kotlin
fun advice(r: PaymentResult): String = when (r) {
    is PaymentResult.Declined if r.reason == "INSUFFICIENT_FUNDS" -> "Top up your wallet"
    is PaymentResult.Declined -> "Try another card"
    is PaymentResult.Success, PaymentResult.Timeout -> ""
}
```

> **Difference:** **`enum class` vs `sealed` class.** An `enum class` has a fixed set of *instances*, all with the same shape: `enum class Status { PLACED, PAID, DELIVERED }`. A sealed type has a fixed set of *subclasses*, and each can carry different data: `Success(txnId)` and `Declined(reason)`. Use an enum for simple labels that you store in a database. Use a sealed type for UI state, results and events where each case needs its own fields.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could model every transfer outcome as a sealed interface: `Success`, `Declined`, `NeedsOtp`, `Timeout` and `Blocked`. The screen code is a single `when` over the result. When the fraud team adds a `HeldForReview` case, the compiler points at every screen and notification handler that does not yet handle it, before any user sees a blank screen.

### Objects and companion objects

```kotlin
object AppConfig {                       // a singleton, created lazily on first use
    const val API_URL = "https://api.example.com"
    var debug = false
}

class Money private constructor(val paisa: Long) {
    companion object {                   // like Java static members, but a real object
        fun ofRupees(rupees: Long) = Money(rupees * 100)
    }
    override fun toString() = "Rs %,d.%02d".format(paisa / 100, paisa % 100)
}

fun main() {
    println(Money.ofRupees(1499))        // Rs 1,499.00
}
```

### Extension functions

An **extension function** adds a function to an existing type without changing or extending it. It is called like a member, but it is really a static function that receives the object as its first parameter.

```kotlin
// Add a helper to String, a class you do not own.
fun String.isPakMobile(): Boolean = matches(Regex("""^03\d{9}$"""))

// Extension property.
val Long.rupees: String get() = "Rs ${this / 100}"

// Extension on a generic type with a constraint.
fun <T : Comparable<T>> List<T>.secondLargest(): T? = sortedDescending().getOrNull(1)

fun main() {
    println("03001234567".isPakMobile())   // true
    println(166_000L.rupees)                // Rs 1660
    println(listOf(3, 9, 4).secondLargest())// 4
}
```

Extensions are **resolved statically**, by the declared type of the variable, not the runtime type, and they cannot read `private` members. Android KTX, Ktor and Compose use extensions everywhere: `Modifier.padding(16.dp)` is an extension on `Modifier`, and `16.dp` is an extension property on `Int`.

> **Difference:** **Kotlin extensions vs Dart extensions vs TypeScript prototype patching.** Kotlin and Dart extensions are compile-time features: they are scoped by imports, do not change the class, and are safe. In JavaScript you can assign `String.prototype.isPakMobile = ...`, which changes the real object for every library in the program and can break other code. Kotlin's version gives the same nice syntax without that global risk.

> **Common mistake:** Writing an extension when a member or a plain function would be clearer, or defining dozens of extensions on `String` or `Any` in a shared module. Every file that imports them sees them in autocomplete, and two libraries may add the same name. Keep extensions small, close to where they are used, and on specific types.

Generics work as in TypeScript and Dart (`class Page<T>(val items: List<T>)`) and are erased at runtime like Java's, except in `inline` functions with `reified` type parameters. That is how Ktor can write `call.receive<Order>()` and still know the type.

> **In one line:** Kotlin classes are final by default, data classes remove boilerplate, sealed types model a closed set of cases checked by the compiler, and extension functions add behaviour to types you do not own.

## 64.5 Null safety, errors and the memory model

### Nullable and non-null types

In Kotlin, `String` can never hold `null`. Only `String?` can. The compiler forces you to handle the null case before you use the value. This moves the most common Java crash from runtime to compile time.

> **The problem it solved:** In Java, every reference type silently allows `null`, so any method call can throw `NullPointerException`. Tony Hoare's "billion-dollar mistake" (see Chapter 15) is the root of this. Kotlin built nullability into the type system from version 1.0, years before Dart added sound null safety in 2021, and it was one of the main reasons Android developers moved to Kotlin.

```kotlin
var phone: String = "03001234567"
// phone = null                // does not compile

var email: String? = null      // nullable
// email.length                // does not compile: email might be null

val len1 = email?.length       // safe call: Int? (null if email is null)
val len2 = email?.length ?: 0  // Elvis operator: default when null
val len3 = email!!.length      // not-null assertion: throws if null. Avoid.

if (email != null) {
    println(email.length)      // smart cast: email is String inside this block
}

fun findRider(id: String): String? = null

fun assign(orderId: Long) {
    val rider = findRider("r9") ?: return    // Elvis with return (or throw) for early exit
    println("Order $orderId goes to $rider")  // rider is String here, not String?
}
```

Safe calls chain cleanly: `order?.rider?.phone?.trim()` gives `null` if any link is missing. `?.let { }` runs a block only when the value is not null.

### Platform types from Java

When Kotlin calls Java code, it does not know whether a Java method can return `null`. The result has a **platform type**, shown in the IDE as `String!`. Kotlin lets you treat it as either `String` or `String?`, and you get a crash if you guess wrong. Annotations like `@Nullable` and `@NonNull` (JSpecify, JetBrains or AndroidX) tell Kotlin the truth, and modern Android APIs have them.

> **Common mistake:** Assigning a Java result to a non-null type without checking: `val name: String = javaUser.getName()`. If the Java method returns `null`, Kotlin throws at that line. When the Java API is not annotated, declare the value as `String?` and handle it, or check the library's documentation.

> **Difference:** **Kotlin null safety vs Dart null safety vs TypeScript `strictNullChecks`.** All three use `T?` or `T | null` types, safe calls and a default operator (`?:` in Kotlin, `??` in Dart and TypeScript). Dart's is **sound**: a non-null type can never hold null at runtime. TypeScript's types are erased, so wrong data from JSON can still be `null` at runtime. Kotlin is sound inside Kotlin code, with one gap at the Java boundary (platform types) and in values set by reflection or deserialisers.

### Exceptions

Kotlin has `try`, `catch`, `finally` and `throw` like Java, with two differences: `try` is an expression, and there are **no checked exceptions**, so the compiler never forces you to catch or declare them.

```kotlin
fun parseQty(input: String): Int {
    val n = try { input.toInt() } catch (e: NumberFormatException) { 0 }
    require(n in 1..50) { "Quantity must be 1 to 50" }   // throws IllegalArgumentException
    return n
}

fun loadOrder(id: Long): String {
    check(id > 0) { "id must be positive" }              // throws IllegalStateException
    return error("not implemented")                      // error() throws, returns Nothing
}
```

`require` checks arguments, `check` checks state, and `error` throws with a message. Use them instead of hand-written `if` and `throw`.

### Result and sealed results

For expected failures, such as a declined payment or a network error, returning a value is often clearer than throwing. The standard library has `Result<T>` and `runCatching`:

```kotlin
fun fetchBalance(): Long = throw java.io.IOException("offline")

fun main() {
    val result: Result<Long> = runCatching { fetchBalance() }
    result
        .onSuccess { println("Balance $it") }
        .onFailure { println("Could not load balance: ${it.message}") }
    val balance = result.getOrDefault(0)
}
```

For domain errors, many teams prefer their own sealed type (like `PaymentResult` above), because the error cases are named and checked by `when`.

> **Warning:** `runCatching` catches **every** `Throwable`, including `CancellationException`, which coroutines use to stop work (section 64.6). Wrapping a `suspend` call in `runCatching` can silently swallow a cancellation, so the coroutine keeps running after the screen is gone. Inside coroutines, catch specific exceptions such as `IOException`, or rethrow `CancellationException`.

### Memory model

On the JVM and Android, Kotlin uses the JVM's **garbage collector**: objects live on the heap and are freed when nothing refers to them, the same as in Dart, JavaScript and Java. You do not free memory yourself. The usual leaks come from long-lived objects holding short-lived ones, for example a singleton that keeps a reference to an Android `Activity` after the screen closes.

On iOS, Kotlin/Native has its own tracing garbage collector and shares objects freely between threads.

> **From the past:** Kotlin/Native's first memory model, used until 2022, had strict rules for sharing objects between threads. An object had to be **frozen** (made deeply immutable) before another thread could use it, and touching an unfrozen object from the wrong thread threw an `InvalidMutabilityException`. Developers coming from Android found this confusing, and it made coroutines on iOS awkward. JetBrains built a new memory manager without these rules and made it the default in Kotlin 1.7.20 in 2022, after which `freeze()` was deprecated. The lesson: a safe model that surprises developers slows adoption. The new model matched what JVM developers expected, and it was a turning point for Kotlin Multiplatform.

> **In one line:** In Kotlin, `null` must be declared with `?` and handled before use, exceptions are unchecked, and expected failures are best returned as `Result` or a sealed type.

## 64.6 Concurrency: coroutines and Flow

### Why Android needed something better

An Android app has one **main thread** (also called the UI thread). It draws the screen and handles taps. If you block it for about five seconds, Android shows an "App Not Responding" dialog. So every network call, database query and large file read must run somewhere else, and the result must come back to the main thread to update the screen.

For years Android developers used raw threads, callbacks, `AsyncTask` or RxJava for this. Callbacks nested deeply, errors were easy to lose, and work often kept running after the user left the screen, which wasted battery and caused crashes.

> **From the past:** **`AsyncTask`** was Android's built-in helper for background work from the first versions of the platform. It looked simple, but it caused real problems: an `AsyncTask` declared inside an `Activity` kept a reference to it, so rotating the phone leaked the old screen, and results arrived for screens that no longer existed. Its default behaviour also changed between Android versions, from serial to parallel and back to serial. Google deprecated `AsyncTask` in Android 11 (API level 30) in 2020 and pointed developers to Kotlin coroutines. The lesson: background work must be tied to a **lifetime**, so that it stops when the screen or service that started it goes away. That is exactly what structured concurrency gives you.

> **The problem it solved:** Kotlin **coroutines** let you write asynchronous code that reads like ordinary sequential code, without blocking threads and without callbacks. They shipped as experimental in Kotlin 1.1 in 2017 and became stable in Kotlin 1.3 in October 2018. The language adds only the `suspend` keyword. Everything else (`launch`, `async`, `Flow`, dispatchers) lives in the **kotlinx.coroutines** library, led by Roman Elizarov at JetBrains, which built in **structured concurrency**: every coroutine belongs to a scope, and a scope does not finish until all its children finish.

### suspend functions

A **coroutine** is a piece of work that can pause and resume. A **suspend function** is a function that may pause. When it waits for the network, it releases the thread so the thread can do other work, and later it continues where it stopped, possibly on another thread.

```kotlin
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking

suspend fun fetchEta(orderId: Long): Int {
    delay(500)           // suspends, does not block the thread (unlike Thread.sleep)
    return 12
}

fun main() = runBlocking {          // runBlocking: bridge from normal code to coroutines
    val eta = fetchEta(1001)        // reads like a normal call
    println("Arriving in $eta minutes")
}
```

A suspend function can only be called from another suspend function or from a coroutine. That rule is the same as `await` only working inside an `async` function in Dart and TypeScript, but in Kotlin there is no `await` keyword at the call site: the call simply suspends.

> **Difference:** **Kotlin `suspend` vs Dart/TypeScript `async`/`await`.** In Dart and TypeScript an `async` function returns a `Future` or `Promise` straight away, and the work starts even if nobody awaits it. In Kotlin a `suspend` function returns the real value (`Int`, not `Future<Int>`), and calling it means waiting for it. To run things at the same time, you start them explicitly with `launch` or `async`. Concurrency is opt-in and visible in the code, which prevents the "forgot to await" bug.

### Scopes, launch and async

```kotlin
import kotlinx.coroutines.*

suspend fun loadRestaurant(): String { delay(300); return "Karachi Biryani House" }
suspend fun loadMenu(): List<String> { delay(400); return listOf("Biryani", "Raita") }

fun main() = runBlocking {
    // launch: start work that returns no result. Returns a Job.
    val job = launch {
        repeat(3) { i -> println("tick $i"); delay(100) }
    }

    // async: start work that returns a result. Returns a Deferred<T>.
    val restaurant = async { loadRestaurant() }
    val menu = async { loadMenu() }
    println("${restaurant.await()} has ${menu.await().size} items")  // about 400 ms, not 700

    job.join()     // wait for the launched job
}
```

`coroutineScope { }` creates a child scope inside a suspend function. It waits for all children, and if one child fails, it cancels the others and rethrows the error. This is structured concurrency in practice:

```kotlin
suspend fun loadScreen(): Pair<String, List<String>> = coroutineScope {
    val r = async { loadRestaurant() }
    val m = async { loadMenu() }
    r.await() to m.await()     // if loadMenu throws, loadRestaurant is cancelled too
}
```

> **Analogy:** Back in the restaurant kitchen, the head chef is the **scope**. Each cook started with `launch` or `async` is a **child**. The head chef does not close the kitchen until every cook is done, and if one cook burns the main dish, the head chef stops the others from plating the side dishes for an order that will be cancelled anyway. No cook is ever left working after closing time.

### Dispatchers

A **dispatcher** decides which thread or thread pool a coroutine runs on.

|---|---|---|
| `Dispatchers.Main` | The Android main thread | Updating UI state |
| `Dispatchers.IO` | A large pool for blocking I/O | Blocking file, JDBC database, old blocking SDKs |
| `Dispatchers.Default` | A pool sized to CPU cores | CPU work: parsing big JSON, sorting, image work |

```kotlin
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

suspend fun readLog(path: String): String = withContext(Dispatchers.IO) {
    File(path).readText()      // blocking call, moved off the caller's thread
}
```

A good rule from Google's Android guidance: a suspend function should be **main-safe**. It moves its own blocking work to the right dispatcher with `withContext`, so any caller can call it from the main thread. Libraries such as Ktor client, Retrofit and Room already do this.

### Cancellation and timeouts

Cancellation is **cooperative**. When a scope is cancelled, its coroutines get a `CancellationException` at their next suspension point (`delay`, a network call, `yield`). Long CPU loops should check `isActive` or call `ensureActive()`.

```kotlin
import kotlinx.coroutines.*

fun main() = runBlocking {
    val job = launch(Dispatchers.Default) {
        var n = 0L
        while (isActive) { n++ }          // checks for cancellation each loop
        println("stopped at $n")
    }
    delay(50)
    job.cancelAndJoin()

    val eta = withTimeoutOrNull(1_000) { fetchEta(7) }  // null if it takes over 1 s
    println(eta ?: "ETA unavailable")
}

suspend fun fetchEta(id: Long): Int { delay(200); return 9 }
```

On Android you rarely create scopes yourself. `viewModelScope` is cancelled when a `ViewModel` is cleared, and `lifecycleScope` when an `Activity` or `Fragment` is destroyed. In Ktor, each request handler runs in a coroutine that is cancelled if the client disconnects.

> **Common mistake:** Using `GlobalScope.launch` to "fire and forget" work. A `GlobalScope` coroutine belongs to no lifetime: it keeps running after the user leaves the screen, leaks whatever it captures, and its errors go nowhere useful. Launch in a scope that matches the work's real lifetime (`viewModelScope`, a request scope, or an application scope you create and own), and use WorkManager on Android for work that must survive the app being closed.

### Flow: streams of values

A `suspend` function returns one value. A **Flow** emits many values over time, like a Dart `Stream` or an RxJS `Observable`. A basic `flow { }` is **cold**: it does nothing until someone calls `collect`, and each collector gets its own run.

```kotlin
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.runBlocking

data class Location(val lat: Double, val lng: Double)

fun riderLocations(): Flow<Location> = flow {
    var lat = 31.5204
    repeat(5) {
        delay(1_000)
        lat += 0.001
        emit(Location(lat, 74.3587))     // send one value to the collector
    }
}

fun main() = runBlocking {
    riderLocations()
        .map { "%.4f, %.4f".format(it.lat, it.lng) }   // transform each value
        .onEach { println("rider at $it") }
        .catch { e -> println("tracking failed: ${e.message}") }
        .collect()                                     // start the flow
}
```

### StateFlow and SharedFlow

UI needs a **hot** stream that always has a current value. `StateFlow` holds exactly one value, replays it to new collectors and only emits when the value changes. `SharedFlow` broadcasts events to many collectors and can be configured to replay some or none.

```kotlin
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

class CartStore {
    private val _count = MutableStateFlow(0)        // private, mutable
    val count: StateFlow<Int> = _count.asStateFlow() // public, read-only

    fun add() = _count.update { it + 1 }            // atomic read-modify-write
}
```

> **Difference:** **Cold `Flow` vs hot `StateFlow`/`SharedFlow`.** A cold flow starts from the beginning for each collector and stops when the collector stops, like calling a function again. It suits a database query or a network stream for one screen. A hot flow exists independently of collectors and shares one stream of values among all of them. `StateFlow` suits screen state ("what should the UI show now?"); `SharedFlow` with no replay suits one-off events such as "show a snackbar". You can turn a cold flow hot with `stateIn` or `shareIn`.

> **Real-world example:** A ride-hailing app like **Careem** could expose the driver's position as a `Flow<Location>` from a WebSocket. The trip `ViewModel` turns it into a `StateFlow<TripState>` with `stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), TripState.Loading)`. The map and the ETA banner both collect the same state. When the user puts the app in the background for more than five seconds, the WebSocket collection stops, which saves battery and data, and it restarts when the user comes back.

### Shared mutable state

Coroutines on `Dispatchers.Default` or `IO` run on several threads, so shared mutable data needs protection. Use `MutableStateFlow.update`, atomic types, or a coroutine `Mutex` with `mutex.withLock { }` (the Ktor repository in section 64.9 does this). Never use `synchronized` around code that suspends.

> **Looking ahead:** Expect coroutines to stay the centre of Kotlin concurrency, with more libraries (Ktor, Room, DataStore, Exposed's R2DBC support) offering suspend and Flow APIs everywhere. On the JVM, Java's **virtual threads** (stable since Java 21) also make blocking code cheap. Coroutines and virtual threads are likely to be used together on servers: virtual threads for old blocking libraries, coroutines for structured cancellation and Flow. Learn structured concurrency deeply now; it transfers to Swift's async/await, Java's structured concurrency API and Python's task groups.

> **In one line:** Coroutines are lightweight, cancellable tasks tied to a scope; `suspend` marks code that can pause, dispatchers pick the thread, and `Flow` streams many values over time.

## 64.7 Packages, project structure, Gradle and testing

### Packages and imports

```kotlin
// src/main/kotlin/com/willaye/delivery/order/OrderService.kt
package com.willaye.delivery.order       // usually matches the folder path

import com.willaye.delivery.money.Money  // import a class
import kotlin.math.roundToLong           // import a function
import com.willaye.delivery.rider.Rider as DeliveryRider   // rename on import
```

Unlike Java, the folder path does not have to match the package, but every style guide says it should. One file may hold several classes and top-level functions. Group code by **feature** (`order`, `rider`, `payment`) rather than by layer, the same advice as for NestJS modules in Chapter 23.

### Gradle in one picture

Gradle is the build tool for Android, Ktor, Spring Boot and Kotlin Multiplatform. A Gradle **build** has one root project and one or more **modules** (subprojects). Each module has a build script that applies **plugins**, declares **dependencies** and configures **tasks** such as `compileKotlin`, `test` and `assembleRelease`.

```text
 settings.gradle.kts        which modules exist; where plugins come from
        │
        ├── build.gradle.kts (root)   plugins declared with `apply false`
        │
        ├── app/build.gradle.kts      Android app: com.android.application
        ├── shared/build.gradle.kts   KMP library: applies kotlin multiplatform
        └── server/build.gradle.kts   Ktor server: applies kotlin jvm and ktor
                         │
 gradle/libs.versions.toml   every version and library coordinate, one place
```

> **From the past:** For its first decade Gradle build scripts were written only in **Groovy**, a dynamic JVM language. Groovy scripts were short, but the IDE could not know what `android { ... }` or `compileSdkVersion` meant, so autocomplete was weak and typos only failed when the build ran. In November 2018 Gradle 5.0 shipped **Gradle Kotlin DSL 1.0**, which let you write the same scripts in statically typed Kotlin as `build.gradle.kts`. Adoption was slow at first because Kotlin scripts compiled more slowly, but tooling improved, and in 2023 Android Studio Giraffe made the Kotlin DSL the default for new projects. The lesson: types in configuration files pay off when the configuration is large and shared, which build scripts always become.

> **Difference:** **`build.gradle` (Groovy) vs `build.gradle.kts` (Kotlin DSL).** Both configure the same Gradle model. Groovy uses `implementation 'a:b:1.0'` and `compileSdk 36`. Kotlin uses function calls and assignments: `implementation("a:b:1.0")` and `compileSdk = 36`, with double-quoted strings. The Kotlin DSL gives autocomplete, type errors in the editor and navigation to the source. New projects should use the Kotlin DSL; you will still read Groovy in older Android projects and in many Flutter `android/` folders.

### The version catalog

A **version catalog** keeps all versions and library names in `gradle/libs.versions.toml`. Build scripts then refer to them as typed accessors like `libs.ktor.server.core`. A dash or dot in a name becomes a dot in the accessor.

```toml
# gradle/libs.versions.toml
[versions]
kotlin = "2.4.20"
agp = "9.5.0"
ktor = "3.6.0"
coroutines = "1.11.0"
serialization = "1.12.0"
composeBom = "2026.11.01"
lifecycle = "2.11.1"
activityCompose = "1.13.0"

[libraries]
kotlinx-coroutines-core = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-core", version.ref = "coroutines" }
kotlinx-coroutines-test = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-test", version.ref = "coroutines" }
kotlinx-serialization-json = { module = "org.jetbrains.kotlinx:kotlinx-serialization-json", version.ref = "serialization" }
ktor-server-core = { module = "io.ktor:ktor-server-core", version.ref = "ktor" }
ktor-server-netty = { module = "io.ktor:ktor-server-netty", version.ref = "ktor" }
ktor-server-content-negotiation = { module = "io.ktor:ktor-server-content-negotiation", version.ref = "ktor" }
ktor-server-status-pages = { module = "io.ktor:ktor-server-status-pages", version.ref = "ktor" }
ktor-server-test-host = { module = "io.ktor:ktor-server-test-host", version.ref = "ktor" }
ktor-serialization-kotlinx-json = { module = "io.ktor:ktor-serialization-kotlinx-json", version.ref = "ktor" }
ktor-client-core = { module = "io.ktor:ktor-client-core", version.ref = "ktor" }
ktor-client-okhttp = { module = "io.ktor:ktor-client-okhttp", version.ref = "ktor" }
ktor-client-darwin = { module = "io.ktor:ktor-client-darwin", version.ref = "ktor" }
ktor-client-content-negotiation = { module = "io.ktor:ktor-client-content-negotiation", version.ref = "ktor" }
compose-bom = { module = "androidx.compose:compose-bom", version.ref = "composeBom" }
compose-material3 = { module = "androidx.compose.material3:material3" }
compose-ui-tooling-preview = { module = "androidx.compose.ui:ui-tooling-preview" }
compose-ui-tooling = { module = "androidx.compose.ui:ui-tooling" }
activity-compose = { module = "androidx.activity:activity-compose", version.ref = "activityCompose" }
lifecycle-viewmodel-compose = { module = "androidx.lifecycle:lifecycle-viewmodel-compose", version.ref = "lifecycle" }
lifecycle-runtime-compose = { module = "androidx.lifecycle:lifecycle-runtime-compose", version.ref = "lifecycle" }

[plugins]
kotlin-jvm = { id = "org.jetbrains.kotlin.jvm", version.ref = "kotlin" }
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
kotlin-multiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
android-application = { id = "com.android.application", version.ref = "agp" }
ktor = { id = "io.ktor.plugin", version.ref = "ktor" }
```

Field by field:

- `[versions]` holds version numbers once. Updating Ktor means changing one line.
- `[libraries]` maps an alias to Maven coordinates, `group:artifact`, with a `version.ref`. Compose libraries have no version because the **BOM** (bill of materials) supplies matching versions.
- `[plugins]` lists Gradle plugin ids. The Kotlin **serialization** and **Compose compiler** plugins always use the same version as Kotlin itself.

> **Tip:** The versions above were current in December 2026. Kotlin, Ktor, AGP and the Compose BOM release often. Check kotlinlang.org/docs/releases.html, ktor.io and developer.android.com before starting a project, and let Dependabot or Renovate (Chapter 34) open pull requests for updates instead of upgrading by hand.

Use `implementation` for normal dependencies, `api` in a library to expose a dependency to its users, `testImplementation` for tests only, and `debugImplementation` for Android debug builds only.

### Testing with kotlin.test and coroutines-test

```kotlin
// src/main/kotlin/Pricing.kt
fun deliveryFee(subtotalPaisa: Long, distanceKm: Double): Long {
    require(distanceKm >= 0) { "distance must not be negative" }
    if (subtotalPaisa >= 200_000) return 0               // free over Rs 2,000
    return 9_900 + (distanceKm.coerceAtLeast(0.0) * 1_500).toLong()  // Rs 99 + Rs 15/km
}
```

```kotlin
// src/test/kotlin/PricingTest.kt
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class PricingTest {
    @Test
    fun `free delivery over two thousand rupees`() {      // backtick names allowed in tests
        assertEquals(0L, deliveryFee(250_000, 4.0))
    }

    @Test
    fun `fee grows with distance`() {
        assertEquals(15_900L, deliveryFee(100_000, 4.0))
    }

    @Test
    fun `negative distance is rejected`() {
        assertFailsWith<IllegalArgumentException> { deliveryFee(100_000, -1.0) }
    }
}
```

For suspend code, `runTest` from `kotlinx-coroutines-test` runs the test with **virtual time**: `delay(10_000)` finishes instantly, so tests stay fast and deterministic.

```kotlin
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals

suspend fun slowEta(): Int { delay(10_000); return 7 }

class EtaTest {
    @Test
    fun `eta loads`() = runTest {
        assertEquals(7, slowEta())     // runs in milliseconds, not 10 seconds
    }
}
```

Popular extra tools: **MockK** for mocks written for Kotlin, **Kotest** for richer assertions and test styles, **Turbine** for testing flows, and **ktlint** or **detekt** for formatting and static checks.

> **In one line:** A Kotlin project is a Gradle build of modules, configured in typed `.kts` scripts with versions in a TOML catalog, and tested with `kotlin.test` and `runTest`.

## 64.8 Android with Jetpack Compose

### From XML views to Compose

> **The problem it solved:** Classic Android screens were built from XML layout files plus Kotlin or Java code that found views with `findViewById` and changed them by hand: `textView.text = "..."`, `button.isEnabled = false`. Every screen had two sources of truth, the data and the views, and keeping them in sync caused endless bugs. React (2013) and Flutter (2017) showed a better model: describe the UI as a function of state and let the framework update the screen. Google announced **Jetpack Compose** at I/O 2019 and released Compose 1.0 in July 2021. It is a Kotlin-only toolkit: a Kotlin compiler plugin turns ordinary functions marked `@Composable` into UI.

If you know Flutter, you already know the core idea. A Flutter `Widget` `build` method and a Compose `@Composable` function both describe what the screen should look like for the current state. When state changes, the framework calls them again.

### Creating an Android project

In Android Studio choose **New Project → Empty Activity**. It creates a Compose app with the Kotlin DSL and a version catalog. The key files:

```text
DeliveryApp/
├── settings.gradle.kts
├── build.gradle.kts                 root: plugins with `apply false`
├── gradle/libs.versions.toml
└── app/
    ├── build.gradle.kts             Android app module
    └── src/main/
        ├── AndroidManifest.xml      app id, permissions, launcher activity
        ├── java/com/willaye/delivery/   Kotlin sources (folder is named java)
        │   ├── MainActivity.kt
        │   └── ui/theme/Theme.kt
        └── res/                     icons, strings, colours
```

```kotlin
// app/build.gradle.kts
plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)        // Compose compiler plugin (same version as Kotlin)
    alias(libs.plugins.kotlin.serialization)  // for @Serializable DTOs
    // No org.jetbrains.kotlin.android here: AGP 9 has Kotlin support built in.
}

android {
    namespace = "com.willaye.delivery"        // package for generated R class
    compileSdk = 36                           // the Android API you compile against

    defaultConfig {
        applicationId = "com.willaye.delivery" // the id on Google Play; never change it after release
        minSdk = 26                           // oldest Android version you support
        targetSdk = 36                        // the behaviour level you have tested
        versionCode = 1                       // integer, must increase each upload
        versionName = "1.0.0"                 // shown to users
    }

    buildTypes {
        release {
            isMinifyEnabled = true            // R8 shrinks and obfuscates the release build
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    buildFeatures { compose = true }
}

dependencies {
    implementation(platform(libs.compose.bom))     // BOM picks matching Compose versions
    implementation(libs.compose.material3)
    implementation(libs.compose.ui.tooling.preview)
    debugImplementation(libs.compose.ui.tooling)   // previews and inspector in debug only
    implementation(libs.activity.compose)
    implementation(libs.lifecycle.viewmodel.compose)
    implementation(libs.lifecycle.runtime.compose)
    implementation(libs.ktor.client.core)
    implementation(libs.ktor.client.okhttp)
    implementation(libs.ktor.client.content.negotiation)
    implementation(libs.ktor.serialization.kotlinx.json)
    testImplementation(libs.kotlinx.coroutines.test)
}
```

The `versionCode` and `versionName` fields are the same two numbers you set in Flutter with `version: 1.0.0+1` in `pubspec.yaml` (Chapter 21).

> **Note:** Before AGP 9, every Android module also applied the `org.jetbrains.kotlin.android` plugin. Since AGP 9.0 Kotlin support is built in and that plugin should be removed. Older tutorials and most existing projects still show it, so expect to see both styles.

### Your first composable

```kotlin
// MainActivity.kt
package com.willaye.delivery

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()                         // draw behind system bars
        setContent {                               // the Compose entry point, like runApp
            MaterialTheme {
                Scaffold { padding ->              // padding keeps content clear of bars
                    Greeting("Willaye", Modifier.padding(padding))
                }
            }
        }
    }
}

@Composable
fun Greeting(name: String, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier.fillMaxSize().padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text("Hello, $name", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Button(onClick = { /* handle tap */ }) { Text("Track my order") }
    }
}

@Preview(showBackground = true)      // shown in Android Studio's design pane
@Composable
fun GreetingPreview() = MaterialTheme { Greeting("Preview") }
```

Composables are functions, named with a capital letter, that return `Unit`. They do not return a widget object. They **emit** UI into a tree that Compose keeps. Layout uses `Column`, `Row` and `Box`, the same as Flutter's `Column`, `Row` and `Stack`. Styling, size, padding and click handling all go through a **`Modifier`** chain, and the order matters: `Modifier.padding(16.dp).background(Color.Red)` puts padding outside the red area, the reverse order puts it inside.

> **Difference:** **Compose `Modifier` vs Flutter wrapper widgets.** In Flutter you wrap a widget in `Padding`, `SizedBox`, `GestureDetector` and `DecoratedBox`, which nests deeply. In Compose you chain these as modifiers on one composable: `Modifier.padding(8.dp).size(48.dp).clickable { }`. Both are read in order, outer to inner. Every reusable composable should accept a `modifier: Modifier = Modifier` parameter and apply it to its root, so callers can position it.

### State and recomposition

When a composable reads a **state** object and that state changes, Compose calls the composable again. This is **recomposition**. Compose skips composables whose inputs did not change.

```kotlin
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable

@Composable
fun QuantityPicker() {
    // remember keeps the value across recompositions.
    // rememberSaveable also keeps it across rotation and process death.
    var qty by rememberSaveable { mutableIntStateOf(1) }

    Row {
        Button(onClick = { if (qty > 1) qty-- }) { Text("-") }
        Text("  $qty  ")
        Button(onClick = { qty++ }) { Text("+") }
    }
}
```

The `by` keyword is Kotlin **property delegation**: reading `qty` calls `state.value`, writing it sets `state.value`. You need the imports `androidx.compose.runtime.getValue` and `setValue` (covered by `runtime.*` above).

> **Common mistake:** Creating state without `remember`: `var qty by mutableIntStateOf(1)` directly in a composable. Each recomposition runs the function again and creates a new state set back to 1, so the counter never changes on screen. Always wrap state in `remember` or `rememberSaveable`, or better, keep it in a `ViewModel`.

### State hoisting

A composable that owns its state is hard to reuse and test. **State hoisting** moves state up to the caller: the composable takes the value and an event callback. This is the same as "lifting state up" in React (Chapter 16) and passing `value` and `onChanged` to a Flutter widget.

```kotlin
@Composable
fun QuantityPicker(qty: Int, onQtyChange: (Int) -> Unit, modifier: Modifier = Modifier) {
    Row(modifier) {
        Button(onClick = { onQtyChange((qty - 1).coerceAtLeast(1)) }) { Text("-") }
        Text("  $qty  ")
        Button(onClick = { onQtyChange(qty + 1) }) { Text("+") }
    }
}
```

Data flows **down** as parameters and events flow **up** as lambdas. This pattern is called **unidirectional data flow**.

### Lists

`LazyColumn` builds only the rows that are visible, like Flutter's `ListView.builder`. Give each item a stable key with `items(list, key = { it.id }) { ... }` so rows keep their state when the list changes. The orders screen below uses it.

### ViewModel and screen state

A **ViewModel** holds the state of a screen and survives configuration changes such as rotation. It owns `viewModelScope`, which is cancelled when the screen is closed for good. The recommended pattern is: one immutable UI state class, exposed as a `StateFlow`, and functions for user events.

```kotlin
// OrdersViewModel.kt
package com.willaye.delivery.orders

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.IOException

sealed interface OrdersUiState {
    data object Loading : OrdersUiState
    data class Ready(val orders: List<OrderDto>, val refreshing: Boolean = false) : OrdersUiState
    data class Error(val message: String) : OrdersUiState
}

class OrdersViewModel(private val api: DeliveryApi = DeliveryApi()) : ViewModel() {
    private val _state = MutableStateFlow<OrdersUiState>(OrdersUiState.Loading)
    val state: StateFlow<OrdersUiState> = _state.asStateFlow()

    init { refresh() }

    fun refresh() {
        viewModelScope.launch {                       // cancelled when the ViewModel is cleared
            _state.update { if (it is OrdersUiState.Ready) it.copy(refreshing = true) else it }
            _state.value = try {
                OrdersUiState.Ready(api.orders())     // suspend call; Ktor is main-safe
            } catch (e: IOException) {
                OrdersUiState.Error("No connection. Pull to retry.")
            }
        }
    }
}
```

The screen collects the state in a lifecycle-aware way and renders each case:

```kotlin
// OrdersScreen.kt
package com.willaye.delivery.orders

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel

@Composable
fun OrdersScreen(vm: OrdersViewModel = viewModel()) {
    // Stops collecting when the app goes to the background.
    val state by vm.state.collectAsStateWithLifecycle()

    when (val s = state) {
        OrdersUiState.Loading -> Box(Modifier.fillMaxSize(), Alignment.Center) {
            CircularProgressIndicator()
        }
        is OrdersUiState.Error -> Column(Modifier.padding(16.dp)) {
            Text(s.message)
            Button(onClick = vm::refresh) { Text("Retry") }     // function reference
        }
        is OrdersUiState.Ready -> LazyColumn {
            items(s.orders, key = { it.id }) { order ->
                ListItem(
                    headlineContent = { Text("Order #${order.id}") },
                    supportingContent = { Text(order.status) },
                )
            }
        }
    }
}
```

> **Difference:** **`remember` state vs `ViewModel` state.** `remember` keeps a value as long as the composable stays on screen, and `rememberSaveable` also survives rotation. Use them for small UI-only state: is a dropdown open, the text in a search box. A `ViewModel` survives rotation, can run coroutines that outlive one recomposition, and holds business state loaded from the network or database. A rule of thumb: if losing the value would mean another network call, it belongs in the `ViewModel`.

> **Real-world example:** In **NOX**, the native Android side of the Flutter app needs a foreground service for background GPS. If the team ever writes a small native companion screen, for example a "tracking status" settings page used by support staff, a `TrackingViewModel` could expose `StateFlow<TrackingUiState>` with `Off`, `Starting`, `Active(lastFix)` and `PermissionDenied`. The same sealed state could be shared later with an iOS version through Kotlin Multiplatform (section 64.10).

### Side effects

Composables may run many times, so they must not start network calls directly. Use effect handlers instead: `LaunchedEffect(orderId) { vm.load(orderId) }` starts a coroutine when the composable appears and restarts it if `orderId` changes, `DisposableEffect` adds clean-up code, and `rememberCoroutineScope` gives a scope for click handlers.

### Calling the API with Ktor client

```kotlin
// DeliveryApi.kt
package com.willaye.delivery.orders

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.get
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class OrderDto(val id: Long, val restaurant: String, val status: String, val totalPaisa: Long)

class DeliveryApi(
    private val baseUrl: String = "http://10.0.2.2:8080",   // the host machine, seen from the emulator
    private val client: HttpClient = HttpClient(OkHttp) {
        install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
    },
) {
    suspend fun orders(): List<OrderDto> = client.get("$baseUrl/orders").body()
}
```

Add `<uses-permission android:name="android.permission.INTERNET" />` to `AndroidManifest.xml`. Plain `http` is blocked by default on modern Android, so for local testing add a network security config for `10.0.2.2` only, and use `https` everywhere else.

> **From the past:** In **Android 3.0 Honeycomb** (API level 11, 2011), Google made apps that targeted the new version crash with a **`NetworkOnMainThreadException`** if they opened a network connection on the main thread. Many older apps had done exactly that, and they froze whenever the network was slow. Developers complained, but the rule forced the whole ecosystem to move network work off the UI thread, first with `AsyncTask` and threads, and later with coroutines. The lesson: a platform can turn a performance best practice into a hard rule, and code written against the rule (main-safe suspend functions) never has to think about it again.

> **Looking ahead:** Expect Compose to keep replacing XML views in nearly all new Android code. Google's newer libraries, such as Navigation 3, the Material 3 Expressive components and adaptive layouts for foldables, tablets and Android XR, are designed for Compose first. Learn state hoisting, `ViewModel` with `StateFlow` and the Compose performance tools (stability, the layout inspector, baseline profiles) now, because they are what Android interviews ask about.

> **In one line:** Jetpack Compose builds Android UI from `@Composable` functions that re-run when the state they read changes, with screen state held in a `ViewModel` and exposed as a `StateFlow`.

## 64.9 Ktor: a REST API in Kotlin

> **The problem it solved:** Kotlin on the server first meant using Java frameworks such as Spring, which were built around Java's threads, annotations and reflection. JetBrains wanted a framework written in Kotlin, built on coroutines, light enough to start in under a second, with no annotation magic. **Ktor 1.0** was released in November 2018. **Ktor 3.0** (October 2024) moved its I/O to the new multiplatform `kotlinx-io` library. In late 2026 the current line is **Ktor 3.6**. The same project also provides the Ktor **client** you used on Android above, which runs on every Kotlin target.

Ktor is closer to Express or Fastify than to NestJS. The core is small, and you **install plugins** for JSON, authentication, CORS, logging and errors. Routing is a Kotlin DSL built from trailing lambdas.

### Project setup

Generate a project at **start.ktor.io** or with IntelliJ's Ktor wizard, or write the build yourself:

```kotlin
// server/build.gradle.kts
plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ktor)            // adds run, buildFatJar and Docker image tasks
    application
}

application { mainClass.set("com.willaye.delivery.ApplicationKt") }

dependencies {
    implementation(libs.ktor.server.core)
    implementation(libs.ktor.server.netty)
    implementation(libs.ktor.server.content.negotiation)
    implementation(libs.ktor.server.status.pages)
    implementation(libs.ktor.serialization.kotlinx.json)
    testImplementation(libs.ktor.server.test.host)
    testImplementation(kotlin("test"))
}

kotlin { jvmToolchain(21) }
```

```text
server/
├── build.gradle.kts
└── src/
    ├── main/kotlin/com/willaye/delivery/
    │   ├── Application.kt        main(), plugins, error handling
    │   └── orders/
    │       ├── OrderModels.kt    @Serializable request and response classes
    │       ├── OrderRepository.kt data access (memory here, database later)
    │       └── OrderRoutes.kt    HTTP routes for /orders
    └── test/kotlin/com/willaye/delivery/
        └── OrderRoutesTest.kt
```

### Models and repository

```kotlin
// orders/OrderModels.kt
package com.willaye.delivery.orders

import kotlinx.serialization.Serializable

@Serializable
data class OrderDto(val id: Long, val restaurant: String, val status: String, val totalPaisa: Long)

@Serializable
data class CreateOrderRequest(val restaurant: String, val items: List<LineItem>)

@Serializable
data class LineItem(val name: String, val pricePaisa: Long, val qty: Int)

@Serializable
data class StatusUpdate(val status: String)

val VALID_STATUSES = listOf("PLACED", "PREPARING", "PICKED_UP", "DELIVERED", "CANCELLED")

class ValidationException(message: String) : RuntimeException(message)
```

```kotlin
// orders/OrderRepository.kt
package com.willaye.delivery.orders

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class OrderRepository {
    private val mutex = Mutex()                          // requests run concurrently
    private val orders = linkedMapOf<Long, OrderDto>()
    private var nextId = 1001L

    suspend fun all(): List<OrderDto> = mutex.withLock { orders.values.toList() }

    suspend fun find(id: Long): OrderDto? = mutex.withLock { orders[id] }

    suspend fun create(req: CreateOrderRequest): OrderDto = mutex.withLock {
        val total = req.items.sumOf { it.pricePaisa * it.qty }
        val order = OrderDto(nextId++, req.restaurant, "PLACED", total)
        orders[order.id] = order
        order
    }

    suspend fun updateStatus(id: Long, status: String): OrderDto? = mutex.withLock {
        val current = orders[id] ?: return@withLock null
        current.copy(status = status).also { orders[id] = it }
    }
}
```

### Routes

```kotlin
// orders/OrderRoutes.kt
package com.willaye.delivery.orders

import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.*

fun Route.orderRoutes(repo: OrderRepository) {         // an extension on Route
    route("/orders") {
        get {
            call.respond(repo.all())                    // List<OrderDto> becomes JSON
        }

        get("/{id}") {
            val id = call.parameters["id"]?.toLongOrNull()
                ?: throw ValidationException("id must be a number")
            val order = repo.find(id) ?: return@get call.respond(HttpStatusCode.NotFound)
            call.respond(order)
        }

        post {
            val req = call.receive<CreateOrderRequest>()   // JSON body to a data class
            if (req.restaurant.isBlank()) throw ValidationException("restaurant is required")
            if (req.items.isEmpty()) throw ValidationException("at least one item is required")
            if (req.items.any { it.qty !in 1..50 || it.pricePaisa <= 0 }) {
                throw ValidationException("each item needs qty 1..50 and a positive price")
            }
            call.respond(HttpStatusCode.Created, repo.create(req))
        }

        patch("/{id}/status") {
            val id = call.parameters["id"]?.toLongOrNull()
                ?: throw ValidationException("id must be a number")
            val body = call.receive<StatusUpdate>()
            if (body.status !in VALID_STATUSES) throw ValidationException("unknown status")
            val updated = repo.updateStatus(id, body.status)
                ?: return@patch call.respond(HttpStatusCode.NotFound)
            call.respond(updated)
        }
    }
}
```

### The application module

```kotlin
// Application.kt
package com.willaye.delivery

import com.willaye.delivery.orders.OrderRepository
import com.willaye.delivery.orders.ValidationException
import com.willaye.delivery.orders.orderRoutes
import io.ktor.http.HttpStatusCode
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.*
import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty
import io.ktor.server.plugins.BadRequestException
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import io.ktor.server.plugins.statuspages.StatusPages
import io.ktor.server.response.respond
import io.ktor.server.routing.routing
import kotlinx.serialization.Serializable

@Serializable
data class ErrorBody(val error: String)

fun main() {
    val port = System.getenv("PORT")?.toIntOrNull() ?: 8080
    embeddedServer(Netty, port = port, host = "0.0.0.0", module = Application::module)
        .start(wait = true)
}

fun Application.module(repo: OrderRepository = OrderRepository()) {
    install(ContentNegotiation) { json() }          // kotlinx.serialization JSON

    install(StatusPages) {                          // one place to turn errors into responses
        exception<ValidationException> { call, e ->
            call.respond(HttpStatusCode.BadRequest, ErrorBody(e.message ?: "invalid request"))
        }
        exception<BadRequestException> { call, _ ->  // malformed JSON body
            call.respond(HttpStatusCode.BadRequest, ErrorBody("malformed request body"))
        }
        exception<Throwable> { call, e ->
            call.application.environment.log.error("Unhandled error", e)
            call.respond(HttpStatusCode.InternalServerError, ErrorBody("internal error"))
        }
    }

    routing { orderRoutes(repo) }
}
```

```bash
./gradlew :server:run                       # start on http://localhost:8080
curl -s -X POST localhost:8080/orders -H 'Content-Type: application/json' \
  -d '{"restaurant":"Karachi Biryani House","items":[{"name":"Biryani","pricePaisa":65000,"qty":2}]}'
curl -s localhost:8080/orders
./gradlew :server:buildFatJar               # one runnable JAR in build/libs
```

`Application.module` is an extension function on `Application`, which is why `install` and `routing` can be called without a receiver. Passing the repository as a parameter makes the module easy to test. The JSON never contains internal stack traces: `StatusPages` logs the error and sends a short message, the same rule as NestJS exception filters (Chapter 23).

### Testing the API

```kotlin
// test/kotlin/com/willaye/delivery/OrderRoutesTest.kt
package com.willaye.delivery

import io.ktor.client.request.*
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.server.testing.testApplication
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class OrderRoutesTest {
    @Test
    fun `creating an order returns 201 and the total`() = testApplication {
        application { module() }                     // fresh in-memory repository
        val res = client.post("/orders") {
            contentType(ContentType.Application.Json)
            setBody("""{"restaurant":"Cafe","items":[{"name":"Tea","pricePaisa":15000,"qty":2}]}""")
        }
        assertEquals(HttpStatusCode.Created, res.status)
        assertTrue(res.bodyAsText().contains("\"totalPaisa\":30000"))
    }

}
```

`testApplication` runs the whole module in memory, with no real network port, much like `supertest` with Express (Chapter 22).

For a real database, Ktor projects commonly use **Exposed** (JetBrains' SQL library, 1.0 released in January 2026) or **jOOQ**, with HikariCP for pooling and Flyway for migrations. Authentication uses the `ktor-server-auth` and `ktor-server-auth-jwt` plugins, and real-time features use the `WebSockets` plugin.

> **Difference:** **Ktor vs Spring Boot vs NestJS.** Ktor is small and explicit: you install each plugin yourself, routing is plain Kotlin, and it starts quickly with little memory. Spring Boot (Chapter 63) is a large, convention-based framework with dependency injection, Spring Data, Spring Security and a huge ecosystem; most Kotlin backend jobs at big companies are Spring Boot with Kotlin. NestJS sits between them, with modules and decorators like Spring but in TypeScript. Choose Ktor for small services and when you share code with KMP clients, and Spring Boot for large enterprise systems.

> **Real-world example:** A **hospital** system could run a small Ktor service for lab results. Lab machines post results to `POST /results`; doctors' tablets read `GET /patients/{id}/results`. `StatusPages` maps validation errors to 400 without leaking patient data in error messages, the `auth-jwt` plugin checks that the doctor's token has the right role, and the `@Serializable` result classes live in a shared KMP module, so the Android tablet app and the server can never disagree on the JSON shape.

> **Looking ahead:** Expect Ktor to grow as the backend half of full-stack Kotlin projects, where one Gradle build holds a Ktor server, a shared KMP module and Compose clients. Recent releases added OpenAPI generation and OpenID Connect support, and experimental HTTP/3 in the Netty engine. Spring Boot will likely stay the most common Kotlin backend in large companies, so learn Ktor for its simplicity and keep Spring Boot on your list.

> **In one line:** Ktor is JetBrains' coroutine-based web framework: install plugins, describe routes with a Kotlin DSL, and test the whole app in memory with `testApplication`.

## 64.10 Kotlin Multiplatform and Compose Multiplatform

### Sharing code, not necessarily the UI

> **The problem it solved:** Teams building for Android and iOS wrote the same business logic twice: networking, validation, pricing rules, caching, in Kotlin and again in Swift. The two versions drifted apart and bugs were fixed in one but not the other. Cross-platform UI frameworks like Flutter and React Native solved this by replacing the native UI entirely. JetBrains took a different path with **Kotlin Multiplatform (KMP)**: share the logic you choose, compiled to a real native library on each platform, and keep native UI where you want it. KMP was declared **stable in November 2023** (Kotlin 1.9.20). Google has used it in production, for example in Google Docs, and moved Jetpack libraries such as Room, DataStore, ViewModel and Lifecycle to support multiplatform.

KMP compiles `commonMain` code to the JVM for Android and to a native framework for iOS. Swift sees it as an ordinary Objective-C or Swift framework.

```text
 shared/  (Kotlin Multiplatform module)
 ├── commonMain/   models, Ktor client, repository, pricing, ViewModels
 ├── androidMain/  Android-only code (actual implementations)
 └── iosMain/      iOS-only code, can call Apple frameworks directly
        │                          │
        ▼                          ▼
 androidApp (Compose UI)     iosApp (SwiftUI, or Compose Multiplatform)
   uses shared as an           uses shared as Shared.framework
   Android library             imported from Swift
```

### The shared module's build

```kotlin
// shared/build.gradle.kts
plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.android.kotlin.multiplatform.library)  // com.android.kotlin.multiplatform.library
    alias(libs.plugins.kotlin.serialization)
}

kotlin {
    android {                                  // Android target (AGP 9 KMP library plugin)
        namespace = "com.willaye.delivery.shared"
        compileSdk = 36
        minSdk = 26
    }
    listOf(iosArm64(), iosSimulatorArm64()).forEach { target ->
        target.binaries.framework { baseName = "Shared" }   // produces Shared.framework
    }
    jvm()                                      // so the Ktor server can reuse the models

    sourceSets {
        commonMain.dependencies {
            implementation(libs.kotlinx.coroutines.core)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.ktor.client.core)
            implementation(libs.ktor.client.content.negotiation)
            implementation(libs.ktor.serialization.kotlinx.json)
        }
        androidMain.dependencies { implementation(libs.ktor.client.okhttp) }
        iosMain.dependencies { implementation(libs.ktor.client.darwin) }  // uses NSURLSession
        commonTest.dependencies { implementation(kotlin("test")) }
    }
}
```

Add `android-kotlin-multiplatform-library = { id = "com.android.kotlin.multiplatform.library", version.ref = "agp" }` to the catalog's `[plugins]`. Since AGP 9 an Android **app** module cannot also be a KMP module, so the Android app lives in its own `androidApp` module that depends on `shared`.

### expect and actual

Common code sometimes needs something only the platform has: a device name, secure storage, the current locale. You declare an **`expect`** in `commonMain` and give an **`actual`** in each platform source set. The compiler checks that every target has one.

```kotlin
// commonMain/kotlin/com/willaye/delivery/Platform.kt
package com.willaye.delivery

expect fun platformName(): String

fun userAgent() = "DeliveryApp/1.0 (${platformName()})"
```

```kotlin
// androidMain/kotlin/com/willaye/delivery/Platform.android.kt
package com.willaye.delivery

actual fun platformName(): String = "Android ${android.os.Build.VERSION.RELEASE}"
```

```kotlin
// iosMain/kotlin/com/willaye/delivery/Platform.ios.kt
package com.willaye.delivery

import platform.UIKit.UIDevice

actual fun platformName(): String =
    UIDevice.currentDevice.systemName() + " " + UIDevice.currentDevice.systemVersion
```

Prefer an **interface** in common code with implementations passed in from each app when the platform code is large or needs a `Context`; use `expect`/`actual` for small functions and types.

> **Difference:** **KMP `expect`/`actual` vs Flutter platform channels.** A Flutter platform channel (Chapter 21) sends messages at runtime between Dart and native code. The types are only checked by convention, and every call crosses a bridge. KMP `expect`/`actual` is checked at compile time: the iOS `actual` is real Kotlin compiled for iOS that calls `UIDevice` directly, with no bridge and no message format to keep in sync.

### Calling shared code from Swift

In Xcode you `import Shared` and call Kotlin like any framework. Top-level functions appear on a class named after the file, so `platformName()` from `Platform.ios.kt` is `Platform_iosKt.platformName()`. Kotlin `suspend` functions are exported as Swift `async` functions or completion handlers. Libraries such as **SKIE** and **KMP-NativeCoroutines** make flows and sealed classes nicer to use from Swift, and JetBrains' **Swift export**, still maturing in 2026, aims to expose Kotlin APIs directly as Swift. Chapter 65 covers Swift and SwiftUI.

### Compose Multiplatform

**Compose Multiplatform**, built by JetBrains on top of Google's Jetpack Compose, lets the UI be shared as well. The same `@Composable` functions run on Android, iOS, desktop (JVM) and the web (Kotlin/Wasm). Desktop support came first, and iOS support was declared **stable in Compose Multiplatform 1.8.0 in May 2025**. The current release in December 2026 is 1.13.0.

```kotlin
// composeApp/src/commonMain/kotlin/App.kt
import androidx.compose.material3.*
import androidx.compose.runtime.*

@Composable
fun App() {
    MaterialTheme {
        var count by remember { mutableIntStateOf(0) }
        Button(onClick = { count++ }) { Text("Tapped $count times") }
    }
}
```

```kotlin
// composeApp/src/iosMain/kotlin/MainViewController.kt
import androidx.compose.ui.window.ComposeUIViewController

fun MainViewController() = ComposeUIViewController { App() }   // a UIViewController for Swift
```

On Android the same `App()` goes inside `setContent { App() }`. Start a project with the **KMP wizard** at kmp.jetbrains.com or in IntelliJ IDEA and Android Studio, and choose whether iOS uses shared Compose UI or native SwiftUI.

> **Real-world example:** A **university LMS** could use KMP to share the hard parts across its Android and iOS student apps: the Ktor client for the course API, offline caching of lecture notes, the grade calculation rules and the timetable conflict checker. The Android app uses Jetpack Compose, the iOS app uses SwiftUI, and both call the same `CourseRepository`. When the exam department changes how GPA is rounded, the change is made once in `commonMain`, with one set of tests in `commonTest`.

> **Looking ahead:** Expect more teams to adopt KMP in the "share logic, keep native UI" style first, then move screens to Compose Multiplatform where design allows. Signs already visible: Google's Jetpack libraries supporting KMP, the Android KMP library plugin in AGP 9, Compose Hot Reload, and JetBrains' Kotlin Toolchain for simpler project setup. Learn `commonMain` design (pure Kotlin, no `java.*` imports) and the Ktor client now; they are the skills that move between both styles.

> **In one line:** Kotlin Multiplatform compiles shared Kotlin into native libraries for Android, iOS, desktop and the web, and Compose Multiplatform lets you share the Compose UI too.

## 64.11 Kotlin compared with TypeScript, Python and Dart

### Side by side

The same small task in Kotlin and Dart: a data type, a filter and a sum.

```kotlin
data class Item(val name: String, val price: Int, val qty: Int)
val items = listOf(Item("Tea", 150, 2), Item("Cake", 400, 1))
val total = items.filter { it.qty > 0 }.sumOf { it.price * it.qty }
```

```dart
class Item { final String name; final int price, qty; const Item(this.name, this.price, this.qty); }
final items = [const Item('Tea', 150, 2), const Item('Cake', 400, 1)];
final total = items.where((i) => i.qty > 0).fold(0, (s, i) => s + i.price * i.qty);
```

TypeScript would use an object type with `filter` and `reduce`, and Python a frozen `@dataclass` with `sum(... for i in items if i.qty > 0)`. The table compares the four languages feature by feature.

| Topic | Kotlin | Dart | TypeScript | Python |
|---|---|---|---|---|
| Typing | Static, inferred | Static, inferred, sound | Static at compile time, erased | Dynamic, optional hints |
| Null safety | `T?`, `?.`, `?:` | `T?`, `?.`, `??` (sound) | `T \| null` with strict mode | `Optional[T]`, checked by tools |
| Immutable binding | `val` | `final` | `const` | convention only |
| Data class | `data class` | class + `freezed` or records | object type | `@dataclass` |
| Closed hierarchy | `sealed` | `sealed class` (Dart 3) | union of literal types | `Union` + `match` |
| Async | `suspend`, coroutines | `async`/`await`, `Future` | `async`/`await`, `Promise` | `async`/`await`, asyncio |
| Streams | `Flow` | `Stream` | RxJS, async iterators | async generators |
| Threads | Real threads plus coroutines | Isolates (no shared memory) | Single thread plus workers | Threads with the GIL, processes |
| Runs on | JVM, Android, native, JS, Wasm | Dart VM, native, JS, Wasm | JS engines | CPython |
| Build tool | Gradle | `pub`, `flutter` | npm/pnpm + bundler | pip/uv |

> **Difference:** **Kotlin coroutines vs Dart isolates.** Kotlin coroutines can run on many threads that share memory, so CPU work on `Dispatchers.Default` uses every core, and you protect shared data with `Mutex` or `StateFlow`. Dart code runs on one thread per isolate; isolates do not share memory and talk by messages, so there are no data races but heavy work needs `Isolate.run` and copied data. Kotlin is more flexible, Dart is harder to get wrong.

### Jetpack Compose and Compose Multiplatform vs Flutter

| Question | Compose (Jetpack and Multiplatform) | Flutter |
|---|---|---|
| Language | Kotlin | Dart |
| UI model | Declarative composable functions | Declarative widget classes |
| Rendering on Android | Native Android UI toolkit | Its own engine (Impeller) |
| Rendering on iOS | Compose's own Skia-based rendering | Its own engine (Impeller) |
| Share only logic, native UI elsewhere | Yes, KMP's main strength | Not the usual way |
| Calling platform APIs | Direct, compile-time checked | Platform channels or FFI |
| Hot reload | Live Edit on Android; Compose Hot Reload for desktop and multiplatform | Mature stateful hot reload everywhere |
| Ecosystem in 2026 | Huge on Android; growing for multiplatform | Very large for cross-platform apps |
| Web | Kotlin/Wasm, still young | Mature canvas-based web |

For your own work, Flutter remains a strong default for apps like BloodBridge, where one small team ships the same UI to Android and iOS. Kotlin is the better choice when the app is Android-first or Android-only, when it needs deep platform features (background services, Bluetooth, widgets, wearables), when a company already has native teams, or when you want to share logic but keep SwiftUI on iOS.

> **From the past:** In 2010 **Oracle**, which had bought Sun Microsystems and with it Java, sued **Google**, claiming that Android's re-implementation of the Java API declarations copied Oracle's copyrighted work. The case went through courts for more than ten years. In April 2021 the US Supreme Court ruled 6 to 2 that Google's use of the Java API declarations was fair use. During those years Android's dependence on Java was a legal and strategic risk, and Kotlin, an independent language from JetBrains that runs on Android's runtime, gave Google a modern path that it did not need from Oracle. Google has not said the lawsuit was the reason it chose Kotlin, so treat that as background, not cause. The lesson for engineers: who controls a language and its licence matters when you bet a platform on it.

> **Looking ahead:** Expect the Flutter versus Kotlin question to become "which mix" rather than "which one". Many teams will keep Flutter for shared UI and write more of the native layer in Kotlin, while others adopt KMP for logic and Compose Multiplatform for UI. The language features you already know from Dart (null safety, sealed types, async) map directly to Kotlin, so learning Kotlin now is a small step that makes you useful in both kinds of team.

> **In one line:** Kotlin feels like Dart with real threads, TypeScript's inference and Python's data classes; Compose and Flutter share the same declarative idea but differ in language, rendering and how they reach native APIs.

## 64.12 Putting it all together: a food delivery order tracker

This section joins the pieces into one small system for a food delivery app like **foodpanda**. A customer places an order, the restaurant and rider update its status, and the customer's Android app shows the status live. The Ktor server from section 64.9 is the backend; the Compose app polls it with a `Flow`.

```text
 delivery/                         one Gradle build, three modules
 ├── settings.gradle.kts           include(":server", ":shared", ":androidApp")
 ├── gradle/libs.versions.toml
 ├── shared/                       KMP: OrderDto, pricing rules, DeliveryApi
 ├── server/                       Ktor: /orders routes, StatusPages, tests
 └── androidApp/                   Compose: TrackOrderScreen, ViewModel

 Android app ──HTTP JSON──► Ktor server ──► repository (PostgreSQL later)
      ▲  poll every 5 s with a Flow             ▲
      └──── same @Serializable OrderDto ────────┘  (from :shared)
```

Move `OrderDto`, `VALID_STATUSES` and the request classes from the server's `OrderModels.kt` into `shared/src/commonMain`. Both `server` and `androidApp` then add `implementation(project(":shared"))`, so these classes exist in exactly one place.

### The shared API client

```kotlin
// shared/src/commonMain/kotlin/com/willaye/delivery/DeliveryApi.kt
package com.willaye.delivery

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.get
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flow
import kotlinx.serialization.json.Json

class DeliveryApi(private val baseUrl: String) {
    // No engine given: Ktor uses the engine on the classpath (OkHttp on Android, Darwin on iOS).
    private val client = HttpClient {
        install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
    }

    suspend fun order(id: Long): OrderDto = client.get("$baseUrl/orders/$id").body()

    // A cold flow that polls until the order is finished.
    fun track(id: Long, everyMs: Long = 5_000): Flow<OrderDto> = flow {
        while (true) {
            val o = order(id)
            emit(o)
            if (o.status == "DELIVERED" || o.status == "CANCELLED") break
            delay(everyMs)
        }
    }.distinctUntilChanged()              // emit only when something changed
}
```

### The tracking ViewModel and screen

```kotlin
// androidApp/src/main/java/com/willaye/delivery/track/TrackViewModel.kt
package com.willaye.delivery.track

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.willaye.delivery.DeliveryApi
import com.willaye.delivery.OrderDto
import kotlinx.coroutines.flow.*
import java.io.IOException

sealed interface TrackUi {
    data object Loading : TrackUi
    data class Live(val order: OrderDto, val step: Int) : TrackUi
    data class Failed(val message: String) : TrackUi
}

private val STEPS = listOf("PLACED", "PREPARING", "PICKED_UP", "DELIVERED")

class TrackViewModel(orderId: Long, api: DeliveryApi) : ViewModel() {
    val state: StateFlow<TrackUi> = api.track(orderId)
        .map<OrderDto, TrackUi> { TrackUi.Live(it, STEPS.indexOf(it.status)) }
        .retryWhen { cause, attempt -> cause is IOException && attempt < 3 }  // brief network drops
        .catch { emit(TrackUi.Failed("Could not reach the server")) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),  // pause polling in background
            initialValue = TrackUi.Loading,
        )
}
```

```kotlin
// androidApp/src/main/java/com/willaye/delivery/track/TrackOrderScreen.kt
package com.willaye.delivery.track

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@Composable
fun TrackOrderScreen(vm: TrackViewModel) {
    val ui by vm.state.collectAsStateWithLifecycle()
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        when (val s = ui) {
            TrackUi.Loading -> CircularProgressIndicator()
            is TrackUi.Failed -> Text(s.message, color = MaterialTheme.colorScheme.error)
            is TrackUi.Live -> {
                Text("Order #${s.order.id} from ${s.order.restaurant}",
                    style = MaterialTheme.typography.titleLarge)
                LinearProgressIndicator(
                    progress = { (s.step + 1) / 4f },           // lambda form in Material 3
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(s.order.status.replace('_', ' ').lowercase().replaceFirstChar { it.uppercase() })
                Text("Total Rs ${s.order.totalPaisa / 100}")
            }
        }
    }
}
```

The `ViewModel` takes constructor parameters, so create it with a factory: `viewModel { TrackViewModel(orderId, api) }` using the `viewModel(initializer = ...)` overload from `lifecycle-viewmodel-compose`, or with a DI library such as **Koin** or **Hilt**.

### What makes this design hold up

1. **One model.** `OrderDto` lives in `:shared`, so the server and the app cannot drift apart. A renamed field fails the build, not production.
2. **Lifetimes are explicit.** Polling runs in `viewModelScope` and stops five seconds after the screen leaves the foreground, so the app does not drain battery or mobile data.
3. **States are closed.** `TrackUi` is sealed, so the screen handles loading, live and failure, and the compiler checks it.
4. **Errors are shaped.** The server's `StatusPages` returns short JSON errors; the client retries brief network drops and then shows a clear message.
5. **Each part is testable.** Pricing has unit tests, the routes have `testApplication` tests, and the `ViewModel` can be tested with `runTest` and a fake `DeliveryApi`.

In production you would replace polling with a WebSocket or server-sent events once the order is with a rider (Chapter 25), add FCM push for "your rider has arrived", put the repository on PostgreSQL, and add JWT authentication so customers can only see their own orders.

> **Real-world example:** For **BloodBridge**, the same structure fits a native donor companion app: a shared KMP module with the `BloodRequest` model and the 90-day cooldown rule (`fun canDonate(lastDonation: LocalDate, today: LocalDate)` using `kotlinx-datetime`), a Ktor or existing NestJS backend, and a Compose screen that tracks the status of an urgent request. Putting the cooldown rule in `commonMain` means the Android app, the iOS app and a Ktor admin tool all apply exactly the same eligibility check.

## Kotlin cheat sheet

| Task | Kotlin |
|---|---|
| Read-only / mutable variable | `val x = 1` / `var y = 2` |
| Nullable type, safe call, default | `val s: String? = null; s?.length ?: 0` |
| String template | `"Total: $total, items: ${items.size}"` |
| Expression `if` and `when` | `val fee = if (big) 0 else 150`; `when (x) { 1 -> ...; else -> ... }` |
| Function with default and named args | `fun f(a: Int, b: Int = 2) = a + b`; `f(a = 1)` |
| Lambda and trailing lambda | `list.map { it * 2 }` |
| Data class and copy | `data class P(val x: Int)`; `p.copy(x = 2)` |
| Sealed hierarchy | `sealed interface R { data class Ok(val v: Int) : R; data object Err : R }` |
| Singleton and companion | `object Config`; `companion object { fun create() = ... }` |
| Extension function | `fun String.shout() = uppercase() + "!"` |
| Collections | `listOf`, `mutableListOf`, `mapOf("a" to 1)`, `filter`, `map`, `sumOf`, `groupBy` |
| Preconditions | `require(x > 0)`, `check(ready)`, `error("msg")` |
| Coroutine start | `scope.launch { }`, `async { }.await()`, `coroutineScope { }` |
| Change thread | `withContext(Dispatchers.IO) { }` |
| Flow | `flow { emit(1) }.map { }.collect { }` |
| UI state | `MutableStateFlow(x)`, `.asStateFlow()`, `.update { }`, `stateIn(...)` |
| Compose state | `var v by remember { mutableStateOf("") }` |
| Collect in Compose | `val s by vm.state.collectAsStateWithLifecycle()` |
| Ktor route | `routing { get("/x") { call.respond(data) } }` |
| Gradle | `./gradlew run`, `test`, `build`, `:app:assembleDebug`, `:server:buildFatJar` |
| KMP platform code | `expect fun f(): String` in common, `actual fun f()` per platform |

## Chapter summary

- **Kotlin** was created by JetBrains (announced 2011, 1.0 in 2016) to fix Java's boilerplate and null crashes while keeping full Java interoperability. Google made it official for Android in 2017 and "Kotlin-first" in 2019.
- It compiles to the JVM, native code (iOS, desktop), JavaScript and WebAssembly. Gradle with the Kotlin DSL and a version catalog is the standard build setup.
- The syntax is expression-based: `val`/`var`, inferred types, `if` and `when` as expressions, default and named arguments, trailing lambdas, and read-only collections with rich operators.
- Classes are final by default. **Data classes** generate `equals`, `copy` and `toString`; **sealed** types give closed hierarchies checked by `when`; **objects** are singletons; **extension functions** add behaviour to existing types.
- **Null safety** is in the type system (`T?`, `?.`, `?:`, smart casts), with a gap at Java's platform types. Exceptions are unchecked; expected failures fit `Result` or a sealed type.
- **Coroutines** give structured concurrency: `suspend` functions, scopes, `launch`/`async`, dispatchers, cooperative cancellation. **Flow** streams values; **StateFlow** holds UI state.
- **Jetpack Compose** describes Android UI with `@Composable` functions that recompose when state changes. Hoist state, keep screen state in a `ViewModel` as a `StateFlow`, and collect it with `collectAsStateWithLifecycle`.
- **Ktor** builds coroutine-based HTTP servers and clients: install plugins, write a routing DSL, handle errors with `StatusPages`, and test with `testApplication`.
- **Kotlin Multiplatform** shares code through `commonMain` and `expect`/`actual`; **Compose Multiplatform** can share the UI too, including on iOS since 2025.
- Compared with Dart and Flutter, Kotlin offers real multi-threading, direct native API access and the option to keep native UI; Flutter offers a mature single UI toolkit with excellent hot reload.

## Key terms

| Term | Simple meaning |
|---|---|
| JVM | Java Virtual Machine: runs compiled Java and Kotlin bytecode |
| `val` / `var` | Read-only reference / reassignable variable |
| Smart cast | After a check, the compiler treats a value as the narrower type |
| Nullable type | A type with `?` that may hold `null` |
| Platform type | A Java value whose nullability Kotlin does not know |
| Data class | A class for holding data, with generated `equals`, `copy`, `toString` |
| Sealed type | A class or interface whose subtypes are all known at compile time |
| Extension function | A function added to an existing type without changing it |
| Coroutine | A lightweight task that can suspend and resume |
| `suspend` function | A function that may pause without blocking its thread |
| Structured concurrency | Every coroutine belongs to a scope that waits for and can cancel it |
| Dispatcher | Decides which thread or pool a coroutine runs on |
| Flow | A cold stream of values produced over time |
| StateFlow | A hot stream that always holds one current value |
| Gradle Kotlin DSL | Gradle build scripts written in Kotlin (`.gradle.kts`) |
| Version catalog | `libs.versions.toml`, the list of versions and libraries |
| BOM | Bill of materials: one version that fixes a set of matching library versions |
| Composable | A Kotlin function marked `@Composable` that emits UI |
| Recomposition | Compose re-running composables whose state changed |
| State hoisting | Moving state to the caller and passing value plus event callback |
| ViewModel | An object that holds screen state and survives rotation |
| KMP | Kotlin Multiplatform: sharing Kotlin code across platforms |
| `expect` / `actual` | A common declaration and its per-platform implementation |
| Compose Multiplatform | JetBrains' Compose UI for Android, iOS, desktop and web |

## Exercises

1. Install a JDK and `kotlinc` with SDKMAN. Write a script that reads a list of order totals in paisa from the command line arguments and prints the sum formatted as rupees.
2. Create a Gradle project with the Kotlin DSL and a version catalog. Add `kotlinx-coroutines-core` through the catalog, and run it with `./gradlew run`.
3. Model a cart with a data class `CartLine` and write functions for subtotal, the most expensive line and lines grouped by restaurant, using only collection operators.
4. Write a sealed interface `LoginResult` with `Success(token)`, `WrongPassword(attemptsLeft)`, `Locked(until)` and `NoInternet`. Write a `when` that produces a user message, then add a new case and watch the compiler errors.
5. Write five extension functions useful in your projects, such as `String.isPakMobile()` and `Long.toRupees()`, and unit test each with `kotlin.test`.
6. Take a Java class with getters that may return `null` and call it from Kotlin. Show one crash from a platform type and fix it with a nullable declaration.
7. Write a program that loads a restaurant, its menu and its reviews with three `async` calls inside `coroutineScope`. Make one of them throw and show that the others are cancelled.
8. Write a `Flow<Location>` that emits a fake GPS point every second. Use `map`, `filter` (drop points with poor accuracy) and `distinctUntilChanged`, and test it with `runTest`.
9. Build a Compose screen with a search field and a `LazyColumn` of menu items filtered as the user types. Keep the query in `rememberSaveable` and the items in a `ViewModel`.
10. Build the Ktor orders API from section 64.9. Add `DELETE /orders/{id}` and a rule that a `DELIVERED` order cannot change status, with `testApplication` tests for both.
11. Connect the Compose app to your Ktor server from the emulator using `10.0.2.2`, show loading, error and list states, and handle the server being stopped.
12. Create a KMP project with the wizard. Move a pricing function and its tests into `commonMain`, add an `expect`/`actual` for the platform name, and run the tests for Android and JVM (and iOS if you have a Mac).
13. Write one platform-channel feature from a Flutter app (for example reading the battery level) in Kotlin, then write the same feature in a pure Compose app. Compare the amount of code and where errors are caught.
14. Write a one-page recommendation for a client who wants a food delivery app on Android and iOS: Flutter, native Kotlin plus Swift, or KMP with Compose Multiplatform. Justify it with team size, timeline and platform features.

## Interview questions

> **Interview:** How does Kotlin's null safety work, and where can it still fail?

Kotlin's type system separates non-null types such as `String` from nullable types such as `String?`. You cannot call a method on a nullable value until you handle the null case with a safe call `?.`, the Elvis operator `?:`, an `if` check that smart-casts the value, or the `!!` assertion. This turns most `NullPointerException`s into compile errors. It can still fail in a few places: `!!` on a value that is null, values coming from Java whose nullability is unknown (platform types), `lateinit` properties read before they are set, and objects created by reflection or deserialisers that skip constructors. I avoid `!!`, annotate or wrap Java APIs, and validate data at the network boundary.

> **Interview:** What is the difference between a data class, a regular class and a sealed class?

A regular class is final by default and gives you only what you write, with identity-based `equals`. A data class is for holding values: the compiler generates `equals` and `hashCode` based on the primary constructor properties, a readable `toString`, `copy` and destructuring functions, so two orders with the same fields are equal. A sealed class or interface restricts its subclasses to a known set in the same module, which lets `when` be exhaustive without `else`. They combine well: UI state is often a sealed interface whose cases are data classes and data objects.

> **Interview:** Explain structured concurrency in Kotlin coroutines.

Structured concurrency means every coroutine is started inside a `CoroutineScope` and becomes a child of that scope's job. A scope does not complete until all its children complete. If a child fails, the failure cancels its siblings and propagates to the parent, and if the scope is cancelled, all children are cancelled. This ties background work to a real lifetime: `viewModelScope` ends when the ViewModel is cleared, a Ktor request scope ends when the client disconnects. It prevents leaked work and lost errors, which were common with raw threads, `AsyncTask` and `GlobalScope`. Inside suspend functions I use `coroutineScope` to run parallel work with `async` while keeping these guarantees.

> **Interview:** When would you use `Dispatchers.IO`, `Dispatchers.Default` and `Dispatchers.Main`?

`Dispatchers.Main` is the Android UI thread, used for updating UI and for short work; `viewModelScope` uses it by default. `Dispatchers.IO` is a large, elastic pool for blocking calls such as file access, JDBC queries or old blocking SDKs. `Dispatchers.Default` has about one thread per CPU core and is for CPU-heavy work like parsing a large JSON file or sorting. I make each suspend function main-safe by switching with `withContext` inside it, so callers do not need to know. Libraries that already suspend, such as the Ktor client or Room, do not need an extra `withContext(Dispatchers.IO)`.

> **Interview:** What is the difference between `Flow`, `StateFlow` and `SharedFlow`?

A `Flow` is cold: the code in `flow { }` runs separately for each collector, starting when `collect` is called, and stops when the collector stops. It suits a database query or a stream for one consumer. `StateFlow` is hot and always has exactly one current value; new collectors get the latest value immediately, and it only emits when the value changes, which is ideal for screen state. `SharedFlow` is hot and broadcasts values to all collectors, with configurable replay, which suits one-time events such as navigation or snackbars. I convert cold flows to `StateFlow` with `stateIn` and `SharingStarted.WhileSubscribed` so the upstream stops when no UI is watching.

> **Interview:** What is recomposition in Jetpack Compose, and how do you avoid unnecessary work?

Recomposition is Compose calling composable functions again when state they read has changed, then updating only the affected parts of the UI. Compose can skip a composable if its parameters are stable and equal to last time. To keep it efficient I read state as low in the tree as possible, pass immutable data classes and stable lambdas, give `LazyColumn` items stable keys, use `remember` for expensive calculations and `derivedStateOf` for values that change less often than their inputs, and never do I/O inside a composable; that belongs in a `ViewModel` or a `LaunchedEffect`. The layout inspector's recomposition counts show where too much work happens.

> **Interview:** Where should state live in a Compose app?

UI-only state that is cheap to lose, such as whether a menu is expanded, can live in the composable with `remember`, or `rememberSaveable` if it should survive rotation. Screen and business state belongs in a `ViewModel`, exposed as a read-only `StateFlow` of one immutable UI state object, with functions for user events. Composables receive state as parameters and report events through lambdas, which is state hoisting and unidirectional data flow. Data that outlives a screen, such as the logged-in user or a cart, lives in a repository or data layer shared by ViewModels, often backed by Room or DataStore.

> **Interview:** How does Ktor differ from Spring Boot, and when would you choose it?

Ktor is a lightweight framework from JetBrains built on coroutines. You compose an app by installing only the plugins you need and declaring routes in a Kotlin DSL, without annotation scanning or a large dependency injection container, so it starts fast and is easy to reason about. Spring Boot is a much larger, convention-based framework with dependency injection, Spring Data, Spring Security, Actuator and a big enterprise ecosystem, and it supports Kotlin and coroutines well. I would pick Ktor for small services, real-time services and projects that share models with Kotlin Multiplatform clients, and Spring Boot for large enterprise systems or teams that already know Spring.

> **Interview:** What is Kotlin Multiplatform, and how is it different from Flutter?

Kotlin Multiplatform compiles shared Kotlin code from `commonMain` into a native library for each target: JVM bytecode for Android and servers, a native framework for iOS, and JavaScript or Wasm for the web. Platform-specific needs are handled with `expect`/`actual` or interfaces, checked at compile time, and platform code can call native APIs directly. The common style shares business logic and keeps native UI, with Compose Multiplatform as an option to share UI too. Flutter shares the whole UI and logic in Dart, drawing every pixel with its own engine, and reaches native APIs through platform channels or FFI. KMP suits teams with existing native apps or strong platform needs; Flutter suits a small team that wants one UI everywhere quickly.

> **Interview:** A Flutter app needs reliable background location on Android. How would Kotlin help?

Background location on Android needs a foreground service with a persistent notification, the right location permissions including background location, and careful handling of battery restrictions, which are all native Android APIs. I would write that part in Kotlin inside the Flutter project's `android` module: a foreground service that uses the fused location provider, sends throttled updates to the backend directly so it works even when the Flutter engine is not running, and exposes start, stop and status to Dart through a platform channel or Pigeon. The service would use a coroutine scope tied to its own lifecycle and a `Flow` of locations. This keeps the Flutter UI while using Kotlin where the platform demands it.
