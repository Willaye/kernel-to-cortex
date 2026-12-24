# Chapter 53: Java and Spring Boot

Open the careers page of almost any bank, telecom company, insurance firm or large online store and you will find the words "Java" and "Spring Boot". The core systems that move money between accounts, approve card payments, book airline seats and run hospital back offices are very often written in Java. Many of them have been running for twenty years and are still being extended today. Java is also the language behind tools you have already met in this book: Kafka, Elasticsearch, Cassandra and much of the Hadoop and Spark world all run on the Java Virtual Machine.

You already know how to build an API with NestJS (Chapters 23 and 24) and FastAPI (Chapter 26). Spring Boot solves the same problems: routes, validation, a database layer, authentication, tests and deployment. The ideas map almost one to one. NestJS itself borrowed its decorators, modules and dependency injection from Angular, and Angular took much of that design from the Java world. So learning Spring Boot is less about new ideas and more about learning a new set of names, a stricter type system, and a runtime built for long-running, heavily loaded servers.

Modern Java is also not the verbose language people joke about. Records, sealed types, pattern matching and virtual threads have changed how Java code looks and how it scales. This chapter teaches the modern language first, then the build tools and testing, then Spring Boot with Spring Web, Spring Data JPA, validation and Spring Security, and finally a small but realistic wallet and payments API that runs in Docker.

**What you will learn in this chapter**

- Why Java was created, how the JVM, JDK and bytecode work, and how the six-month release train works
- Installing a JDK, running your first program and using `jshell`
- Java syntax and types, control flow, methods, lambdas, collections, streams and `BigDecimal` for money
- Classes, interfaces, records, enums, sealed types and pattern matching in `switch`
- Exceptions, null handling with `Optional`, the stack, the heap and garbage collection
- Concurrency with platform threads, executors, `CompletableFuture` and virtual threads
- Packages, Maven and Gradle, project layout, and testing with JUnit and Mockito
- Spring Boot 4: dependency injection, configuration, Spring Web, validation, Spring Data JPA, Flyway, Spring Security with JWT, testing and Docker
- How Java and Spring Boot compare with TypeScript and NestJS, Python and FastAPI, and Dart
- A complete wallet transfer API with a double-entry ledger, idempotency keys and locking

> **Analogy:** Picture a large **bank branch**. The building, with its power, lifts and air conditioning, is the **JVM**: it gives every program the same safe place to run, whatever city (operating system) it is in. The **branch manager** is the **Spring container**: she hires every member of staff, decides who works with whom and makes sure each person has the tools they need before the doors open. The **tellers** at the counters are **controllers**: they talk to customers and check their forms. The **back-office officers** are **services**: they apply the bank's rules. The **vault clerks** are **repositories**: they are the only ones allowed to touch the ledger books, which are the **database**. The **security guard** at the door is the **Spring Security filter chain**: nobody reaches a teller without passing him. We will come back to this branch throughout the chapter.

## 53.1 The problem Java solved and a short history

### Write once, run anywhere

> **The problem it solved:** In the early 1990s, a program written in C or C++ had to be compiled separately for every kind of processor and operating system, and it often needed code changes for each one. Memory bugs such as using freed memory or writing past the end of an array caused crashes and security holes. In 1991 a small team at **Sun Microsystems** led by **James Gosling** started the "Green" project to write software for consumer devices such as set-top boxes. Their language was first called **Oak**, then renamed **Java**. Sun released Java publicly in 1995 with the promise "write once, run anywhere". Java source code is compiled to **bytecode**, a portable instruction set, and a **Java Virtual Machine (JVM)** on each platform runs that bytecode. Java also managed memory automatically with a **garbage collector** and checked array bounds, which removed whole classes of C bugs. It took C++-like syntax so that existing programmers would feel at home, and dropped the most dangerous parts, such as pointer arithmetic.

The idea is the same as the one you saw in Chapter 1 for JavaScript and Dart: source code is not run directly by the CPU. It goes through steps.

```text
  Hello.java  (source code you write)
      │
      │  javac  (the Java compiler, ahead of time)
      ▼
  Hello.class (bytecode: portable, same file on every OS)
      │
      │  java   (starts the JVM)
      ▼
  ┌──────────────────────── JVM ─────────────────────────┐
  │  class loader → bytecode verifier → interpreter      │
  │                                   │                  │
  │          hot methods ─────────────▼                  │
  │                         JIT compiler (C1, C2)        │
  │                         → native machine code        │
  │  garbage collector manages the heap all the time     │
  └──────────────────────────────────────────────────────┘
      │
      ▼
  Linux, Windows or macOS on x86-64 or ARM
```

The JVM starts by interpreting bytecode. It watches which methods run often ("hot" methods) and compiles those to fast native machine code with its **just-in-time (JIT) compiler**. This is why a Java server is a little slow for the first few seconds after it starts (it is "warming up") and then very fast. A long-running API server is the perfect case for this design.

### JVM, JRE and JDK

> **Difference:** **JVM vs JRE vs JDK.** The **JVM** is the engine that runs bytecode. The **JRE** (Java Runtime Environment) is the JVM plus the standard library, which is everything needed to *run* Java programs. The **JDK** (Java Development Kit) is the JRE plus the developer tools: `javac`, `jshell`, `jar`, `javadoc`, `jlink` and profilers. As a developer you always install a JDK. In Docker you often run your finished app on a smaller JRE-only image.

The JDK is open source. Its code lives in the **OpenJDK** project, and several vendors build and ship it: **Eclipse Temurin** (from the Adoptium project), **Amazon Corretto**, **Microsoft Build of OpenJDK**, **Azul Zulu**, **Oracle OpenJDK builds** and **Oracle JDK**. They are all built from the same source and pass the same compatibility tests. For learning and for most servers, Temurin is a safe default.

> **Difference:** **OpenJDK vs Oracle JDK.** OpenJDK is the open-source project and the free builds made from it. Oracle JDK is Oracle's own build of the same code, with commercial support, and its licence terms have changed several times over the years. The language and the code you write are identical. Companies pick a vendor based on support contracts and licence terms, not features.

### A short timeline

| Year | Release | What it brought |
|---|---|---|
| 1996 | Java 1.0 | The first official release: applets, AWT, the JVM |
| 2004 | Java 5 | Generics, enums, annotations, the enhanced `for` loop, autoboxing |
| 2006–2007 | OpenJDK | Sun released Java's source code under the GPL |
| 2010 | Oracle buys Sun | Java's steward changes |
| 2014 | Java 8 | Lambdas, streams, `Optional`, the `java.time` date API |
| 2017 | Java 9 | The module system (JPMS), `jshell` |
| 2018 | Java 10, 11 | `var` for local variables; Java 11 becomes an LTS release |
| 2021 | Java 17 (LTS) | Records (final in 16), sealed classes, text blocks |
| 2023 | Java 21 (LTS) | Virtual threads, pattern matching for `switch`, record patterns |
| 2025 | Java 25 (LTS) | Compact source files, scoped values, flexible constructor bodies |
| 2026 | Java 26, 27 | Further previews, G1 and post-quantum TLS updates |

An **LTS** (long-term support) release gets security fixes from vendors for many years. Companies usually run the newest LTS. At the time of writing, Java 25 is the newest LTS, Java 27 (September 2026) is the newest release, and Java 17 is the minimum for Spring Boot 4.

> **From the past:** In September 2017 **Mark Reinhold**, chief architect of the Java platform at Oracle, proposed moving Java from a big release every few years to a new feature release **every six months**. Java 9 had slipped by years because the whole release waited for its largest feature, the module system. Under the new "release train", a feature that is not ready simply catches the next train. Java 10 shipped in March 2018 and the train has run on time every March and September since. A long-term support release was first planned every three years, and from Java 17 onwards that was shortened to every two years (17, 21, 25). Preview features let developers try new syntax for a release or two before it is fixed. The lesson for your own projects is the same one Chapter 34 taught for CI/CD: small, regular releases are less risky than rare, huge ones.

> **From the past:** In 2010 Oracle, which had just bought Sun, sued **Google** for copying the structure of Java's standard library APIs into **Android**. Android apps were written in Java, but Google had written its own implementation of the libraries. The case went back and forth through US courts for about ten years. In April 2021 the **US Supreme Court** ruled in *Google LLC v. Oracle America, Inc.* that Google's copying of the API declarations was **fair use**. Developers widely saw the ruling as protecting the long-standing practice of reimplementing another system's interface, which is how many compatible tools and libraries are built. The long fight is also one reason Google made **Kotlin** a first-class language for Android in 2017 (Chapter 54).

### Where Java is used today

- **Banking, payments and insurance.** Core banking, card switching, fraud scoring and trading systems. Strict typing, mature tooling and long support periods suit systems that must run for decades.
- **Large online stores and marketplaces.** Order, catalogue and inventory services behind high traffic.
- **Data infrastructure.** Kafka, Elasticsearch, OpenSearch, Cassandra, Hadoop, Spark and Flink run on the JVM (Chapters 36 and 37).
- **Android.** Older Android apps and many Android libraries are in Java, although new Android code is mostly Kotlin.
- **Government, telecom and healthcare back offices.**

> **In one line:** Java compiles to portable bytecode that the JVM runs and speeds up with a JIT compiler, which makes it a strong fit for long-running servers that must be fast, safe and maintainable for many years.

## 53.2 Installing, the toolchain and the first program

### Installing a JDK

The easiest way to install and switch between JDK versions on Linux and macOS is **SDKMAN!**, a version manager similar to `nvm` for Node.js.

```bash
# Install SDKMAN (Linux, macOS, WSL)
curl -s "https://get.sdkman.io" | bash
source "$HOME/.sdkman/bin/sdkman-init.sh"

# See the available JDKs, then install the newest Java 25 Temurin build from the list.
# Identifiers look like 25.0.1-tem; copy the exact one shown on your machine.
sdk list java
sdk install java 25.0.1-tem

# Check the installation
java -version
javac -version
```

On Windows, download the Temurin installer from `adoptium.net` or run `winget install EclipseAdoptium.Temurin.25.JDK`. In every case, `java -version` should print a version of 25 or higher. Most tools also read the `JAVA_HOME` environment variable, which must point at the JDK folder. SDKMAN sets it for you.

For an editor, **IntelliJ IDEA** (the free Community edition is enough for this chapter) is the most popular Java IDE. **VS Code** with Microsoft's "Extension Pack for Java" also works well.

### The first program

Classic Java requires every piece of code to live inside a class, and the program starts at a method with an exact signature:

```java
// File: Hello.java  (the file name must match the public class name)
public class Hello {
    // The JVM looks for exactly this method to start the program.
    public static void main(String[] args) {
        String name = args.length > 0 ? args[0] : "Willaye";
        System.out.println("Hello, " + name + "!");
    }
}
```

```bash
javac Hello.java        # compiles to Hello.class (bytecode)
java Hello Ayesha       # runs it: Hello, Ayesha!
java Hello.java Ayesha  # Java 11+: compile in memory and run in one step
```

Since Java 25, small programs can be much shorter. A **compact source file** may contain a plain `main` method with no class around it, and the new `IO` class gives simple console printing and reading:

```java
// File: hello.java  (Java 25+). No class, no static, no String[] args.
void main() {
    String name = IO.readln("Your name: ");
    IO.println("Assalam-o-Alaikum, " + name + "!");
}
```

```bash
java hello.java
```

This style is meant for learning and small scripts. Real projects still use classes and packages, and everything in the rest of this chapter does.

> **Common mistake:** Saving `public class Hello` in a file called `hello.java` or `Main.java` gives the error "class Hello is public, should be declared in a file named Hello.java". Java requires a public top-level class to live in a file with exactly the same name, including capital letters. The fix is to rename the file or the class so they match.

### jshell: the Java REPL

`jshell` lets you try Java one line at a time, like the Node.js or Python prompt.

```bash
jshell
```

```text
jshell> var prices = java.util.List.of(250, 1200, 75)
prices ==> [250, 1200, 75]

jshell> prices.stream().mapToInt(Integer::intValue).sum()
$2 ==> 1525

jshell> /exit
```

> **Try it:** Open `jshell` and type `0.1 + 0.2`. You get `0.30000000000000004`, exactly as in JavaScript, Python and Dart (Chapter 1). Then type `new java.math.BigDecimal("0.1").add(new java.math.BigDecimal("0.2"))` and see `0.3`. Keep this in mind for section 53.3.

> **In one line:** Install a JDK with SDKMAN or the Temurin installer, compile with `javac`, run with `java`, and experiment in `jshell`.

## 53.3 Syntax and types, control flow, methods and collections

### Primitive types and reference types

Java has two kinds of types. **Primitive types** hold a raw value directly. **Reference types** (every class, array, interface and record) hold a reference that points to an object on the heap.

| Primitive | Size | Example | Notes |
|---|---|---|---|
| `byte` | 8 bits | `byte b = 12;` | −128 to 127 |
| `short` | 16 bits | `short s = 300;` | Rarely used |
| `int` | 32 bits | `int count = 42;` | The default whole number, about ±2.1 billion |
| `long` | 64 bits | `long views = 9_000_000_000L;` | Note the `L` suffix |
| `float` | 32 bits | `float f = 1.5f;` | Rarely used |
| `double` | 64 bits | `double ratio = 0.75;` | Binary floating point, like JavaScript `number` |
| `boolean` | 1 bit (logically) | `boolean active = true;` | Only `true` or `false`, never 0 or 1 |
| `char` | 16 bits | `char grade = 'A';` | One UTF-16 code unit, single quotes |

Every primitive has a **wrapper class** that is a real object: `Integer`, `Long`, `Double`, `Boolean`, `Character` and so on. Collections such as `List` can only hold objects, so Java converts automatically between `int` and `Integer`. This automatic conversion is called **autoboxing** (primitive to wrapper) and **unboxing** (wrapper to primitive).

> **Difference:** **`int` vs `Integer`.** `int` is a primitive: it can never be `null`, takes 4 bytes and is very fast. `Integer` is an object: it can be `null`, lives on the heap and is needed wherever a type parameter is used, such as `List<Integer>`. Use primitives for local maths and fields that always have a value. Use wrappers for collections and for database columns that may be `NULL`. Unboxing a `null` `Integer` into an `int` throws a `NullPointerException`.

### Variables, `var` and `final`

```java
int age = 24;                       // explicit type
var city = "Lahore";                // var: the compiler infers String (Java 10+)
final double TAX_RATE = 0.17;       // final: cannot be reassigned
long distanceMetres = 12_500L;      // underscores make big numbers readable
```

`var` only works for local variables with an initial value. The type is still fixed at compile time; `city = 5;` is a compile error. This is the same as `let` with inference in TypeScript or `var` in Dart, and very different from Python, where a name can hold any type.

### Strings and text blocks

Strings are objects of class `String`, and they are **immutable**: every method that seems to change a string returns a new one.

```java
String first = "Syeda";
String full = first + " Willaye";              // concatenation
String upper = full.toUpperCase();             // "SYEDA WILLAYE"; full is unchanged
boolean same = full.equals("Syeda Willaye");   // compare contents with equals, never ==
String msg = "Order %d costs Rs %,.2f".formatted(1001, 2499.5);  // "Order 1001 costs Rs 2,499.50"

// A text block (Java 15+): multi-line strings, handy for SQL and JSON in tests.
String json = """
    {
      "account": "PK-AYESHA-001",
      "amount": "250.00"
    }
    """;
```

> **Common mistake:** Comparing strings or wrapper objects with `==`. In Java, `==` on objects compares **references** (are these the same object in memory?), not contents. `"abc" == "abc"` often happens to be `true` because the compiler reuses literal strings, so the bug hides in tests and appears in production when one string comes from a request. `Integer` has the same trap: `Integer a = 127, b = 127; a == b` is `true` because small values are cached, but with 1000 it is `false`. Always use `a.equals(b)`, or `Objects.equals(a, b)` when either side may be `null`.

### Control flow

`if`, `while`, `do`/`while` and the classic `for` loop look exactly like TypeScript. The enhanced `for` loop walks over any array or collection.

```java
int[] scores = {72, 88, 95, 41};
for (int score : scores) {             // enhanced for: like for...of in TypeScript
    if (score >= 90) {
        System.out.println(score + " distinction");
    } else if (score >= 50) {
        System.out.println(score + " pass");
    } else {
        System.out.println(score + " fail");
    }
}
```

Modern Java has **switch expressions** (Java 14+). They return a value, use arrows instead of `break`, and the compiler checks that every case is covered when you switch over an enum or a sealed type.

```java
enum OrderStatus { PLACED, PAID, SHIPPED, DELIVERED, CANCELLED }

static String label(OrderStatus status) {
    return switch (status) {
        case PLACED, PAID -> "Processing";
        case SHIPPED -> "On the way";
        case DELIVERED -> "Delivered";
        case CANCELLED -> {
            // A block needs yield to return its value.
            String reason = "Cancelled by customer";
            yield reason;
        }
    }; // no default needed: the compiler knows every enum constant is covered
}
```

> **Difference:** **switch statement vs switch expression.** The old `switch` statement with `case X:` and `break` falls through to the next case if you forget `break`, a classic bug from C. The switch expression with `case X ->` never falls through, produces a value, and must be exhaustive. Prefer the arrow form in all new code.

### Methods

A **method** is a function that belongs to a class. Java has no free-standing functions in normal source files, so utility functions are written as `static` methods.

```java
public final class MoneyUtils {
    private MoneyUtils() {}  // private constructor: nobody can create an instance

    // static: called on the class, MoneyUtils.percent(...)
    public static long percent(long amount, int pct) {
        return amount * pct / 100;
    }

    // Overloading: same name, different parameter types. Java has no default parameters,
    // so overloading is how you offer an optional argument.
    public static String format(long paisa) {
        return format(paisa, "PKR");
    }

    public static String format(long paisa, String currency) {
        return "%s %d.%02d".formatted(currency, paisa / 100, paisa % 100);
    }

    // Varargs: any number of long values, received as an array.
    public static long sum(long... amounts) {
        long total = 0;
        for (long a : amounts) total += a;
        return total;
    }
}
```

Java passes every argument **by value**. For an object, the value that is copied is the reference, so a method can change the object's fields but cannot make the caller's variable point at a different object. This is the same rule as in JavaScript, Python and Dart.

### Lambdas and functional interfaces

A **lambda** is a short anonymous function, written `(a, b) -> a + b`. In Java a lambda always implements a **functional interface**: an interface with exactly one abstract method. The standard library has many in `java.util.function`.

| Interface | Method | Shape | TypeScript equivalent |
|---|---|---|---|
| `Function<T, R>` | `R apply(T t)` | takes T, returns R | `(t: T) => R` |
| `Predicate<T>` | `boolean test(T t)` | takes T, returns boolean | `(t: T) => boolean` |
| `Consumer<T>` | `void accept(T t)` | takes T, returns nothing | `(t: T) => void` |
| `Supplier<T>` | `T get()` | takes nothing, returns T | `() => T` |
| `BiFunction<T, U, R>` | `R apply(T t, U u)` | takes two, returns R | `(t: T, u: U) => R` |

```java
import java.util.function.Function;
import java.util.function.Predicate;

Predicate<Integer> isAdult = age -> age >= 18;
Function<String, Integer> length = String::length;   // method reference: same as s -> s.length()

System.out.println(isAdult.test(20));      // true
System.out.println(length.apply("Lahore")); // 6
```

### Collections

The **Collections Framework** in `java.util` gives you lists, sets, maps and queues. You program against the interface (`List`, `Map`) and choose an implementation (`ArrayList`, `HashMap`).

| Interface | Common implementation | Like in TypeScript | Use for |
|---|---|---|---|
| `List<E>` | `ArrayList` | `E[]` | Ordered items, index access |
| `Set<E>` | `HashSet`, `LinkedHashSet`, `TreeSet` | `Set<E>` | Unique items |
| `Map<K, V>` | `HashMap`, `LinkedHashMap`, `TreeMap` | `Map<K, V>` | Key to value lookup |
| `Deque<E>` | `ArrayDeque` | array used as a stack or queue | Stacks and queues |
| `Queue<E>` | `PriorityQueue` | (none built in) | Always take the smallest item next |

```java
import java.util.*;

List<String> cities = new ArrayList<>(List.of("Karachi", "Lahore"));  // mutable copy
cities.add("Quetta");

List<String> fixed = List.of("PKR", "USD");   // immutable: add() throws UnsupportedOperationException

Map<String, Integer> stock = new HashMap<>();
stock.put("Panadol", 120);
stock.merge("Panadol", 30, Integer::sum);     // 150: add to existing value
int brufen = stock.getOrDefault("Brufen", 0); // 0 instead of null

for (Map.Entry<String, Integer> e : stock.entrySet()) {
    System.out.println(e.getKey() + " = " + e.getValue());
}
```

The `<>` after `new ArrayList` is the **diamond operator**: the compiler fills in the type parameter from the left side. Generics in Java work like generics in TypeScript and Dart, with one difference you met in Chapter 18: Java **erases** type parameters at runtime, so a `List<String>` and a `List<Integer>` are the same class when the program runs.

> **Difference:** **`List.of` vs `Arrays.asList` vs `new ArrayList<>()`.** `List.of(...)` creates a fully **immutable** list that also rejects `null` elements. `Arrays.asList(...)` creates a fixed-size list backed by an array: you can `set` items but not `add` or `remove`. `new ArrayList<>(...)` creates a normal growable list. Return `List.of` or `List.copyOf` from methods so callers cannot change your data, and use `ArrayList` when you need to build a list step by step.

### Streams

The **Stream API** (Java 8) processes collections in a pipeline, like `map`, `filter` and `reduce` on JavaScript arrays. A stream is lazy: nothing runs until a **terminal operation** such as `toList()`, `count()` or `collect(...)`.

```java
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Order(String city, String status, long totalPaisa) {}

List<Order> orders = List.of(
    new Order("Lahore", "DELIVERED", 250_000),
    new Order("Karachi", "DELIVERED", 120_000),
    new Order("Lahore", "CANCELLED", 90_000),
    new Order("Lahore", "DELIVERED", 60_000));

// Revenue per city from delivered orders
Map<String, Long> revenue = orders.stream()
    .filter(o -> o.status().equals("DELIVERED"))
    .collect(Collectors.groupingBy(Order::city, Collectors.summingLong(Order::totalPaisa)));
// {Karachi=120000, Lahore=310000}  (HashMap order is not guaranteed)

List<String> bigOrderCities = orders.stream()
    .filter(o -> o.totalPaisa() > 100_000)
    .map(Order::city)
    .distinct()
    .toList();   // Java 16+: an unmodifiable list
```

### Money: `BigDecimal` or whole minor units

> **Warning:** Never store or calculate money in `double` or `float`. Binary floating point cannot represent 0.1 exactly (Chapter 1), so totals drift by fractions of a paisa and reports stop matching the ledger. In Java use `java.math.BigDecimal`, created from a **string**, with an explicit scale and rounding mode, or store whole **minor units** (paisa, cents) in a `long`. In PostgreSQL use `NUMERIC(19,2)` or `BIGINT` minor units.

```java
import java.math.BigDecimal;
import java.math.RoundingMode;

BigDecimal price = new BigDecimal("1499.99");        // from a String: exact
BigDecimal wrong = new BigDecimal(0.1);              // from a double: 0.1000000000000000055511...
BigDecimal qty = BigDecimal.valueOf(3);
BigDecimal subtotal = price.multiply(qty);           // 4499.97
BigDecimal tax = subtotal.multiply(new BigDecimal("0.17"))
                         .setScale(2, RoundingMode.HALF_EVEN);  // 764.99 (banker's rounding)
BigDecimal total = subtotal.add(tax);                // 5264.96

// Compare values with compareTo, not equals: equals also compares the scale.
boolean sameValue = new BigDecimal("2.0").compareTo(new BigDecimal("2.00")) == 0; // true
boolean sameEquals = new BigDecimal("2.0").equals(new BigDecimal("2.00"));          // false
```

> **In one line:** Java is statically typed with primitives and objects, modern syntax such as `var`, text blocks and switch expressions, a rich collections and streams library, and `BigDecimal` for exact money arithmetic.

## 53.4 Classes, interfaces, records, sealed types and pattern matching

Java was designed as an object-oriented language from the start, so the ideas from Chapter 5 (encapsulation, inheritance, polymorphism, interfaces) appear in their most classic form here. Modern Java adds records, sealed types and pattern matching, which make data modelling much shorter and safer.

### Classes, constructors and access modifiers

```java
package pk.example.bank;

import java.math.BigDecimal;
import java.util.Objects;

public class BankAccount {
    // Fields are private: only code inside this class can touch them (encapsulation).
    private final String number;      // final field: set once in the constructor
    private final String owner;
    private BigDecimal balance;

    // Constructor: same name as the class, no return type.
    public BankAccount(String number, String owner, BigDecimal opening) {
        this.number = Objects.requireNonNull(number, "number");
        this.owner = Objects.requireNonNull(owner, "owner");
        if (opening.signum() < 0) {
            throw new IllegalArgumentException("Opening balance cannot be negative");
        }
        this.balance = opening;
    }

    public void deposit(BigDecimal amount) {
        requirePositive(amount);
        balance = balance.add(amount);
    }

    public void withdraw(BigDecimal amount) {
        requirePositive(amount);
        if (balance.compareTo(amount) < 0) {
            throw new IllegalStateException("Insufficient funds in " + number);
        }
        balance = balance.subtract(amount);
    }

    // Getters expose read-only views of the state.
    public String getNumber() { return number; }
    public String getOwner() { return owner; }
    public BigDecimal getBalance() { return balance; }

    private static void requirePositive(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Amount must be positive");
        }
    }
}
```

| Modifier | Visible from | Typical use |
|---|---|---|
| `public` | Everywhere | API of a class |
| `protected` | Same package and subclasses | Hooks for subclasses |
| *(none)* "package-private" | Same package only | Helpers shared inside one feature package |
| `private` | Same class only | Fields and internal helpers |

The **package-private** level has no keyword: you simply leave the modifier out. It is used a lot in Spring projects to keep classes inside one feature package.

### Inheritance, abstract classes and interfaces

A class can **extend** one other class and **implement** many interfaces. Interfaces can have `default` methods with a body (Java 8+), so they can share behaviour too.

```java
import java.math.BigDecimal;

public interface FeePolicy {
    BigDecimal feeFor(BigDecimal amount);

    // default method: implementations get it for free and may override it
    default BigDecimal totalFor(BigDecimal amount) {
        return amount.add(feeFor(amount));
    }
}

public class FlatFee implements FeePolicy {
    @Override  // asks the compiler to check that this really overrides a method
    public BigDecimal feeFor(BigDecimal amount) {
        return new BigDecimal("10.00");
    }
}

public abstract class Notification {
    protected final String recipient;
    protected Notification(String recipient) { this.recipient = recipient; }

    public abstract void send(String text);     // subclasses must implement

    public void sendTwice(String text) {        // shared behaviour with state
        send(text);
        send(text);
    }
}

public class SmsNotification extends Notification {
    public SmsNotification(String phone) { super(phone); }  // call the parent constructor

    @Override
    public void send(String text) {
        System.out.println("SMS to " + recipient + ": " + text);
    }
}
```

> **Difference:** **interface vs abstract class.** An **interface** describes what a type can do. A class can implement many interfaces, and interfaces cannot hold instance state (fields). An **abstract class** is a partly built class: it can hold fields and constructors, but a class can extend only one. Prefer interfaces for contracts between parts of a system, such as `PaymentGateway` or `FeePolicy`. Use an abstract class only when several subclasses truly share state and code. In Spring, almost every dependency is typed as an interface or a concrete class, rarely an abstract class.

### `equals`, `hashCode` and `toString`

Every class inherits `equals`, `hashCode` and `toString` from `java.lang.Object`. The defaults compare and hash by **identity** (the memory reference). If two objects with the same values should count as equal, for example as keys in a `HashMap`, you must override `equals` and `hashCode` together. If `equals` says two objects are equal, their `hashCode` values must be the same, or hash-based collections break. Writing these by hand is boring and easy to get wrong, which leads us to records.

### Records

> **The problem it solved:** For twenty years, a simple data carrier in Java needed private fields, a constructor, getters, `equals`, `hashCode` and `toString`, often 50 lines for three values. Teams used IDE generators or the **Lombok** library, which generates the code with annotations such as `@Data`. **Records**, previewed in Java 14 and final in Java 16 (2021), made immutable data carriers part of the language. The compiler writes the constructor, accessors, `equals`, `hashCode` and `toString` from one line.

```java
import java.math.BigDecimal;
import java.util.Objects;

// One line declares fields, constructor, accessors, equals, hashCode and toString.
public record Money(BigDecimal amount, String currency) {

    // Compact constructor: runs before the fields are assigned. Use it to validate and normalise.
    public Money {
        Objects.requireNonNull(amount, "amount");
        if (currency == null || !currency.matches("[A-Z]{3}")) {
            throw new IllegalArgumentException("Currency must be a 3-letter ISO code");
        }
        amount = amount.setScale(2, java.math.RoundingMode.HALF_EVEN);
    }

    // Records can have extra methods and static factories.
    public static Money pkr(String amount) {
        return new Money(new BigDecimal(amount), "PKR");
    }

    public Money plus(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("Currency mismatch");
        return new Money(amount.add(other.amount), currency);
    }
}
```

```java
Money a = Money.pkr("100.5");
Money b = Money.pkr("100.50");
System.out.println(a);              // Money[amount=100.50, currency=PKR]
System.out.println(a.equals(b));    // true: same component values after normalising
System.out.println(a.amount());     // accessor is amount(), not getAmount()
```

Records are **shallowly immutable**: their fields are `final`. If a component is a mutable list, copy it in the compact constructor with `List.copyOf(items)` to keep the record truly immutable.

> **Difference:** **record vs normal class vs Lombok `@Data`.** A **record** is a final, immutable data carrier with value-based equality, built into the language and understood by Jackson, Spring and pattern matching. A **normal class** can have mutable state, identity and inheritance. Lombok's **`@Data`** generates getters, setters, `equals` and `hashCode` through an annotation processor and produces mutable objects. Use records for DTOs, API requests and responses, events, configuration and value objects such as `Money`. Use classes for things with identity and changing state, such as JPA entities.

### Enums with behaviour

Java enums are full classes. Each constant can have fields and methods.

```java
import java.math.BigDecimal;
import java.math.RoundingMode;

public enum Channel {
    JAZZCASH("JC", new BigDecimal("0.01")),
    EASYPAISA("EP", new BigDecimal("0.0125")),
    CARD("CD", new BigDecimal("0.025"));

    private final String code;
    private final BigDecimal feeRate;

    Channel(String code, BigDecimal feeRate) {   // enum constructors are always private
        this.code = code;
        this.feeRate = feeRate;
    }

    public BigDecimal feeOn(BigDecimal amount) {
        return amount.multiply(feeRate).setScale(2, RoundingMode.HALF_UP);
    }

    public String code() { return code; }
}
```

### Sealed types

A normal interface can be implemented by any class anywhere. A **sealed** interface or class (final in Java 17) lists exactly which types may implement it. The compiler then knows the complete set of cases.

```java
import java.math.BigDecimal;

// Only these three records may implement PaymentResult.
public sealed interface PaymentResult
        permits PaymentResult.Approved, PaymentResult.Declined, PaymentResult.Pending {

    record Approved(String transactionId, BigDecimal amount) implements PaymentResult {}
    record Declined(String reason, boolean retryable) implements PaymentResult {}
    record Pending(String checkUrl) implements PaymentResult {}
}
```

This is the Java version of a TypeScript **discriminated union** such as `type Result = { kind: "approved" } | { kind: "declined" }`, and of Dart 3's `sealed class`. Together, records and sealed interfaces give Java **algebraic data types**: a value is exactly one of a fixed set of shapes, and each shape carries its own data.

### Pattern matching

**Pattern matching for `instanceof`** (Java 16) tests a type and binds a variable in one step:

```java
Object value = "PK-AYESHA-001";
if (value instanceof String s && s.startsWith("PK")) {   // s is already a String here
    System.out.println(s.length());
}
```

**Pattern matching for `switch`** and **record patterns** (both final in Java 21) let a `switch` take apart a sealed hierarchy. Because `PaymentResult` is sealed, the compiler checks that every case is handled, so no `default` is needed. If someone later adds a fourth result type, every `switch` that forgot it stops compiling.

```java
static String message(PaymentResult result) {
    return switch (result) {
        // Record pattern: match the type and pull out its components in one step.
        case PaymentResult.Approved(String id, BigDecimal amount) ->
            "Paid Rs " + amount + " (ref " + id + ")";
        // A guard with "when" adds a condition to a case.
        case PaymentResult.Declined(String reason, boolean retryable) when retryable ->
            "Declined: " + reason + ". Please try again.";
        case PaymentResult.Declined(String reason, boolean retryable) ->
            "Declined: " + reason;
        // _ is an unnamed pattern (Java 22+): we do not need the value.
        case PaymentResult.Pending(_) -> "Waiting for confirmation";
    };
}
```

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** talks to many outside parties: banks, card networks, billers. Each call can succeed, fail for a reason the user can fix (wrong PIN), fail for a reason worth retrying (bank timeout), or end in an unknown state that needs a status check later. Modelling this as a sealed `PaymentResult` with records forces every screen, notification and report to handle all four outcomes. The worst payment bugs come from code that silently treats "unknown" as "failed" and lets the customer pay twice; an exhaustive `switch` makes that mistake a compile error instead of a support ticket.

> **In one line:** Use classes for things with identity and changing state, records for immutable data, sealed interfaces for "one of these shapes", and pattern-matching `switch` to handle every shape safely.

## 53.5 Errors, null handling and the memory model

### Exceptions

Java reports errors with **exceptions**. All of them extend `Throwable`:

```text
                      Throwable
                 ┌────────┴─────────┐
               Error             Exception
       (JVM problems: do      ┌──────┴──────────────────┐
        not catch these)   checked exceptions      RuntimeException
       OutOfMemoryError    IOException             (unchecked)
       StackOverflowError  SQLException            NullPointerException
                           InterruptedException    IllegalArgumentException
                                                   IllegalStateException
```

> **Difference:** **checked vs unchecked exceptions.** A **checked** exception (a subclass of `Exception` but not of `RuntimeException`) must be either caught or declared with `throws` in the method signature, or the code does not compile. `IOException` is the classic example. An **unchecked** exception (a subclass of `RuntimeException`) needs no declaration. Checked exceptions were meant to force callers to think about failure, but in large codebases they spread `throws` clauses everywhere and do not work well with lambdas. Modern Java libraries and Spring use **unchecked** exceptions for business errors, and so should you. TypeScript, Python, Dart and Kotlin have only unchecked exceptions.

```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

// Custom unchecked exception for a business rule
public class InsufficientFundsException extends RuntimeException {
    public InsufficientFundsException(String account) {
        super("Insufficient funds in account " + account);
    }
}

static String readConfig(Path path) {
    try {
        return Files.readString(path);                  // throws IOException (checked)
    } catch (IOException e) {
        // Wrap it with context and keep the original as the cause.
        throw new IllegalStateException("Cannot read config " + path, e);
    } finally {
        System.out.println("Tried to read " + path);    // always runs
    }
}
```

**try-with-resources** closes anything that implements `AutoCloseable` (files, database connections, executors), even when an exception is thrown. It is Java's version of Python's `with` statement.

```java
import java.io.BufferedReader;
import java.nio.file.Files;
import java.nio.file.Path;

try (BufferedReader reader = Files.newBufferedReader(Path.of("statement.csv"))) {
    reader.lines().skip(1).forEach(System.out::println);
}   // reader.close() is called here automatically
```

> **Common mistake:** Catching `Exception` and doing nothing, or only printing it: `catch (Exception e) { e.printStackTrace(); }`. The program carries on in a broken state, the request returns success, and the real error is lost in a log nobody reads. Catch only exceptions you can actually handle. Otherwise let them propagate to one central handler, which in Spring is a `@RestControllerAdvice` (section 53.8) that logs the error and returns a proper error response.

### Null and `Optional`

Any reference variable in Java can be `null`, and calling a method on `null` throws a **`NullPointerException`** (NPE). Tony Hoare, who added null references to ALGOL W in 1965, later called them his "billion-dollar mistake". Since Java 14, NPE messages are helpful and name the exact part of the expression that was null:

```text
Exception in thread "main" java.lang.NullPointerException:
  Cannot invoke "String.length()" because "customer.phone" is null
```

Java does not yet have null safety in the type system like TypeScript's `strictNullChecks`, Dart's `String?` or Kotlin. You protect yourself with four habits:

1. Check arguments early with `Objects.requireNonNull(value, "name")`.
2. Return `Optional<T>` from methods that may have no result, instead of returning `null`.
3. Return empty collections, never `null` collections.
4. Use nullness annotations such as JSpecify's `@Nullable`, which Spring Framework 7 and Spring Boot 4 use across their APIs, so IDEs and tools like NullAway can warn you.

```java
import java.util.Optional;

Optional<String> findPhone(String customerId) {
    // Spring Data repositories return Optional from findById in exactly this way.
    return customerId.equals("c1") ? Optional.of("+92 300 1234567") : Optional.empty();
}

String phone = findPhone("c2")
    .map(String::trim)
    .orElse("no phone on file");          // default value

String required = findPhone("c1")
    .orElseThrow(() -> new IllegalArgumentException("Customer has no phone"));
```

> **Difference:** **`Optional` vs `null` vs `?` types.** `null` says nothing in the type, so the compiler cannot help. `Optional<T>` is a wrapper object that makes "maybe no value" visible in a method's return type and gives you `map`, `orElse` and `orElseThrow`. TypeScript's `string | null` and Dart's `String?` go further: the compiler itself refuses to let you use a value that may be null. Use `Optional` for return values only. Do not use it for fields, method parameters or collections, where it only adds noise.

> **Looking ahead:** **Project Valhalla** is the long-running OpenJDK project to add **value classes**, objects without identity that the JVM can store as compactly as primitives, and it has a proposal for **null-restricted types** such as `String!`. Early-access builds already exist. Expect value classes to arrive as preview features in the next few releases, followed later by nullness markers in the type system. Learn the habits above now; they map directly onto the future syntax.

### The stack, the heap and garbage collection

Chapter 1 explained the stack and the heap. In Java the split is very clear:

- Each thread has its own **stack**. It holds the method calls in progress, their local primitive variables and the *references* to objects.
- All objects live on the shared **heap**. `new BankAccount(...)` always creates an object on the heap.
- The **garbage collector (GC)** finds objects that no live reference can reach any more and frees their memory. You never call `free` or `delete`.

The JVM ships with several collectors. **G1** is the default on servers and balances throughput and pause times. **ZGC** keeps pauses under about a millisecond even for very large heaps, which helps payment and trading APIs with strict latency targets. You choose one with a flag such as `-XX:+UseZGC`, and set the heap size with `-Xmx2g` or, in containers, `-XX:MaxRAMPercentage=75`.

A Java memory leak is not forgotten `free` calls. It is a reference you keep by accident: a `static Map` cache that only grows, or listeners that are never removed. The GC cannot free what you still point to.

### The Java Memory Model in one paragraph

When several threads share data, each CPU core may keep its own cached copy of a value. The **Java Memory Model (JMM)** defines when a write by one thread is guaranteed to be visible to another, through a rule called **happens-before**. Leaving a `synchronized` block, writing a `volatile` field, and starting or joining a thread all create happens-before edges. Without one of these, another thread may see an old value or never see the change at all. In practice you rarely use `volatile` directly. You use the thread-safe tools in `java.util.concurrent`, covered next, which handle this for you.

> **From the past:** In January 2015 security researchers **Chris Frohoff** and **Gabriel Lawrence** showed that Java's built-in **object serialisation** could be abused to run any code on a server. Many servers accepted serialised Java objects over the network, and when the JVM rebuilt those objects it called methods on classes that happened to be on the classpath. Common libraries such as **Apache Commons Collections** contained chains of such classes, called "gadgets". In November 2015 FoxGlove Security published working exploits against WebLogic, WebSphere, JBoss and Jenkins, and patches followed across the industry. The lesson has shaped modern Java: never deserialise untrusted binary data, and exchange plain JSON mapped onto simple records with known fields instead. Spring Boot APIs do exactly that.

> **In one line:** Throw unchecked exceptions for business errors and handle them in one place, keep `null` out of your APIs with `Optional` and early checks, and let the garbage collector manage the heap while you avoid accidental references.

## 53.6 Concurrency: threads, executors and virtual threads

### Why concurrency matters for servers

A web server must handle many requests at the same time. Most of the time a request is **waiting**: for PostgreSQL, for a payment gateway, for Redis. Chapter 22 showed how Node.js handles this with one thread and an event loop, and Chapter 26 showed `async`/`await` in Python. Java traditionally took a different path: **one thread per request**. Each request runs on its own thread from start to finish, using normal blocking calls, and the operating system switches between threads.

That model is simple to write and debug, because the code is plain sequential code and stack traces show the whole request. Its limit was the cost of a thread. A classic Java thread is a **platform thread**, a thin wrapper around an operating system thread. Each one reserves a large stack (often about 1 MB) and is expensive to create and switch. A server could run a few hundred or a few thousand at most.

### Platform threads and executors

```java
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class PlatformThreads {
    public static void main(String[] args) throws Exception {
        Thread t = new Thread(() -> System.out.println("Hello from " + Thread.currentThread()));
        t.start();   // runs the lambda on a new OS thread
        t.join();    // wait for it to finish

        // A pool reuses a fixed number of threads instead of creating one per task.
        try (ExecutorService pool = Executors.newFixedThreadPool(4)) {   // AutoCloseable since Java 19
            Future<Integer> answer = pool.submit(() -> 6 * 7);
            System.out.println(answer.get());   // blocks until the result is ready: 42
        }
    }
}
```

**`CompletableFuture`** (Java 8) composes asynchronous steps in a chain, similar to JavaScript promises:

```java
import java.util.concurrent.CompletableFuture;

CompletableFuture<String> quote = CompletableFuture
    .supplyAsync(() -> 250)                       // runs on a background pool
    .thenApply(fare -> fare * 1.2)                // like .then() on a Promise
    .thenApply(fare -> "Fare: Rs " + Math.round(fare))
    .exceptionally(err -> "Fare unavailable");    // like .catch()

System.out.println(quote.join());                 // Fare: Rs 300
```

Before virtual threads, teams that needed tens of thousands of concurrent connections moved to **reactive** frameworks such as Project Reactor and Spring WebFlux, where code is written as chains of callbacks (`Mono`, `Flux`). It scaled well but was hard to read, test and debug.

### Virtual threads

> **The problem it solved:** Teams had to choose between simple blocking code that could not scale beyond a few thousand threads, and scalable reactive code that was hard to write. **Project Loom**, led at Oracle by **Ron Pressler**, set out to make threads cheap instead. **Virtual threads** were previewed in Java 19 and became final in **Java 21** in September 2023. A virtual thread is a Java object managed by the JVM, not the operating system. When it blocks on I/O, the JVM unmounts it from the real thread it was running on and runs another virtual thread there. Millions of virtual threads can share a handful of OS threads, and the code stays plain and blocking.

```text
  Virtual threads (millions, cheap Java objects)
   v1  v2  v3  v4  v5  v6  v7  ...  v100000
    │   │   │   │   │   │   │
    ▼   ▼   ▼   ▼   ▼   ▼   ▼      mounted only while running CPU work
  ┌──────────┬──────────┬──────────┬──────────┐
  │ carrier 1│ carrier 2│ carrier 3│ carrier 4│   platform threads
  └──────────┴──────────┴──────────┴──────────┘   (about one per CPU core)
        │          │          │          │
        ▼          ▼          ▼          ▼
               operating system threads

  v3 calls the database → JVM unmounts v3, carrier 1 runs v7 meanwhile
  database answers      → v3 is mounted again on any free carrier
```

```java
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

public class VirtualThreadsDemo {
    public static void main(String[] args) {
        Instant start = Instant.now();

        // One new virtual thread per task. close() at the end of try waits for all tasks.
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            IntStream.range(0, 100_000).forEach(i ->
                executor.submit(() -> {
                    Thread.sleep(Duration.ofSeconds(1));   // simulates a 1-second database call
                    return i;
                }));
        }

        // About 1 second in total, not 100,000 seconds, and without 100,000 OS threads.
        System.out.println("Done in " + Duration.between(start, Instant.now()).toMillis() + " ms");
    }
}
```

You can also start one directly with `Thread.ofVirtual().start(runnable)` or `Thread.startVirtualThread(runnable)`. In Spring Boot you switch the whole web server to virtual threads with one property, `spring.threads.virtual.enabled=true` (section 53.8). Every request then runs on its own virtual thread.

> **Difference:** **platform threads vs virtual threads.** A **platform thread** maps one to one onto an OS thread, costs a large stack, and is worth pooling. A **virtual thread** is a lightweight JVM object that borrows an OS thread only while it is running CPU work. Never pool virtual threads; create one per task. Virtual threads make waiting cheap, not computing faster: for CPU-heavy work such as image resizing or hashing, a pool sized to the number of cores is still right.

> **Difference:** **virtual threads vs `async`/`await`.** In TypeScript, Python and Dart, a function that waits must be marked `async`, and every caller must `await` it, so "async-ness" spreads through the whole codebase (the "function colouring" problem). Java's virtual threads give the same scalability with ordinary blocking code: `repository.findById(id)` simply waits, and the JVM does the switching underneath. There is nothing to mark, and existing libraries such as JDBC drivers work unchanged.

> **From the past:** In July 2024 **Netflix** engineers published a blog post titled "Java 21 Virtual Threads – Dude, Where's My Lock?". After moving services to Java 21 and Spring Boot 3 with virtual threads enabled, some instances stopped serving traffic while the JVM stayed up. The cause was **pinning**: in Java 21, a virtual thread that blocked while inside a `synchronized` block could not unmount, so it kept its carrier thread. With only a few carriers, a handful of pinned virtual threads waiting on a lock held by a virtual thread that could not get a carrier was enough to stop all progress. **JEP 491**, delivered in **Java 24**, removed this limit for `synchronized`. The lessons are to adopt new concurrency features with load tests and thread dumps ready, and to run on a recent JDK; on Java 25 and later this form of pinning is gone.

### Shared state: locks and atomic types

Virtual threads do not change the rules for **shared mutable state**. If two threads update one balance at the same time without coordination, one update can be lost. This is a **race condition** (Chapter 1).

```java
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.ReentrantLock;

public class SharedState {
    private long unsafeCounter = 0;                        // plain field: races
    private final AtomicLong safeCounter = new AtomicLong(); // lock-free and thread-safe
    private final ReentrantLock lock = new ReentrantLock();
    private long lockedCounter = 0;
    private final ConcurrentHashMap<String, Long> perCity = new ConcurrentHashMap<>();

    void hit(String city) {
        unsafeCounter++;                                   // read, add, write: not atomic
        safeCounter.incrementAndGet();
        lock.lock();
        try {
            lockedCounter++;                               // only one thread at a time
        } finally {
            lock.unlock();                                 // always unlock in finally
        }
        perCity.merge(city, 1L, Long::sum);                // atomic per key
    }

    public static void main(String[] args) {
        var s = new SharedState();
        try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 100_000; i++) {
                String city = i % 2 == 0 ? "Lahore" : "Karachi";
                ex.submit(() -> s.hit(city));
            }
        }
        // unsafe is usually less than 100000; the others are exactly 100000.
        System.out.printf("unsafe=%d atomic=%d locked=%d map=%s%n",
            s.unsafeCounter, s.safeCounter.get(), s.lockedCounter, s.perCity);
    }
}
```

In a real API, the shared state that matters most (account balances, stock levels, seats) lives in the **database**, not in Java memory. There you protect it with transactions and row locks, as section 53.10 shows. Java locks only protect memory inside one process, and production APIs usually run several instances.

> **Real-world example:** A ride-hailing app like **Careem** or **Uber** must answer "how much will this ride cost?" in well under a second. To build the quote, the pricing service might call a maps service for distance and time, a demand service for surge level, and a promotions service for discounts. With virtual threads, the service can start the three calls at once on three virtual threads, wait for all of them, and combine the results in plain sequential-looking code. Thousands of riders asking for quotes at rush hour create thousands of cheap virtual threads rather than exhausting a pool of 200 platform threads.

> **Looking ahead:** **Structured concurrency** (`StructuredTaskScope`) treats a group of related tasks, such as those three pricing calls, as one unit: if one fails, the others are cancelled, and the parent waits for all of them before it continues. It has been in preview through several releases, including Java 27, and its API changed along the way. **Scoped values** (`ScopedValue`), final in Java 25, are a safer, cheaper replacement for `ThreadLocal` when sharing data such as a request ID with code deeper in the call. Expect structured concurrency to become final within the next few releases and frameworks to adopt it for fan-out calls. Learn virtual threads and `ExecutorService` well now, because structured concurrency builds directly on them.

> **In one line:** Java runs blocking code on threads; virtual threads make threads so cheap that one per request or per task scales to huge numbers, while shared state still needs atomics, locks or database transactions.

## 53.7 Packages, project structure, build tools and testing

### Packages and imports

A **package** groups related classes and gives them a unique name, like a folder path. By convention the name starts with a reversed domain name: `pk.example.wallet`. The folder structure must match the package: the class `pk.example.wallet.account.Account` lives in `src/main/java/pk/example/wallet/account/Account.java`.

```java
package pk.example.wallet.account;          // must be the first statement in the file

import java.math.BigDecimal;                // import one class
import java.util.*;                         // import every class in java.util (use sparingly)
import static java.util.Objects.requireNonNull;  // import a static method

public class Account { /* ... */ }
```

Classes in `java.lang` (`String`, `Integer`, `Math`, `Thread`) are imported automatically. Java 9 also added **modules** (`module-info.java`), which group packages and declare which ones are exported. Libraries and the JDK itself use modules, but most Spring Boot applications do not need them, and you can ignore them until you build a shared library.

### Build tools: Maven and Gradle

A Java project needs a tool to download libraries, compile the code, run tests and package the result into a JAR file. A **JAR** (Java ARchive) is a zip file of compiled classes and resources. The two standard tools are Maven and Gradle. Both download libraries from **Maven Central**, the Java equivalent of the npm registry.

> **The problem it solved:** Early Java projects used **Apache Ant** (2000), where every build was a hand-written XML script, and every developer copied library JAR files into a `lib` folder by hand. Each project's build was different and dependency versions drifted. **Apache Maven** (version 1.0 in 2004, and the much-improved Maven 2 in 2005) introduced **convention over configuration**: one standard folder layout, a standard build lifecycle, and declared dependencies downloaded automatically, including their own dependencies. **Gradle**, created by **Hans Dockter** and first released in 2008 (1.0 in 2012), kept Maven's conventions and repositories but replaced XML with a programmable build script, first in Groovy and later also in Kotlin, and added incremental builds and a build cache for speed. Android adopted Gradle as its build system in 2013.

The standard layout, shared by Maven and Gradle:

```text
bank-core/
├── pom.xml                 # Maven build file (or build.gradle.kts for Gradle)
├── mvnw, mvnw.cmd          # Maven Wrapper scripts: run the right Maven version
├── .mvn/wrapper/           # wrapper settings (which Maven version to download)
├── src/
│   ├── main/
│   │   ├── java/           # production code, one folder per package segment
│   │   │   └── pk/example/bank/BankAccount.java
│   │   └── resources/      # config files, SQL migrations, templates
│   └── test/
│       ├── java/           # test code, same packages as the code under test
│       │   └── pk/example/bank/BankAccountTest.java
│       └── resources/
└── target/                 # Maven build output (Gradle: build/). Never commit.
```

A minimal Maven `pom.xml` (POM means Project Object Model) for a plain Java library with JUnit:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0
                             https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <!-- The coordinates: groupId:artifactId:version identify this project everywhere -->
  <groupId>pk.example</groupId>
  <artifactId>bank-core</artifactId>
  <version>1.0.0-SNAPSHOT</version>   <!-- SNAPSHOT = a work-in-progress version -->

  <properties>
    <maven.compiler.release>25</maven.compiler.release>   <!-- compile for Java 25 -->
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencyManagement>
    <dependencies>
      <!-- A BOM (bill of materials) pins compatible versions of a family of libraries -->
      <dependency>
        <groupId>org.junit</groupId>
        <artifactId>junit-bom</artifactId>
        <version>6.1.3</version>
        <type>pom</type>
        <scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>

  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <scope>test</scope>   <!-- only on the classpath for tests, not in the final JAR -->
    </dependency>
    <dependency>
      <groupId>org.assertj</groupId>
      <artifactId>assertj-core</artifactId>
      <version>3.27.6</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>
```

| POM element | Meaning | npm equivalent |
|---|---|---|
| `groupId` | Organisation or reverse domain | the `@scope` of a package |
| `artifactId` | Project name | `name` |
| `version` | Project version | `version` |
| `properties` | Variables and settings | (none) |
| `dependencies` | Libraries this project needs | `dependencies` and `devDependencies` |
| `scope` | `compile` (default), `test`, `runtime`, `provided` | `devDependencies` is like `test` |
| `dependencyManagement` | Version rules without adding the library | `overrides` (roughly) |
| `build/plugins` | Extra build steps, such as packaging | `scripts` (roughly) |

Maven runs a fixed **lifecycle** of phases. Asking for a phase runs every phase before it too.

```bash
# Generate the wrapper once (needs Maven installed: sdk install maven)
mvn wrapper:wrapper

./mvnw compile          # compile src/main/java into target/classes
./mvnw test             # compile, then run tests in src/test/java
./mvnw package          # compile, test, then build target/bank-core-1.0.0-SNAPSHOT.jar
./mvnw verify           # package plus integration tests and checks
./mvnw install          # put the JAR into your local repository (~/.m2) for other projects
./mvnw dependency:tree  # show every library and where it came from (like npm ls)
./mvnw -q -Dtest=BankAccountTest test   # run one test class quietly
```

The same project with **Gradle** and its Kotlin build language, in `build.gradle.kts`:

```kotlin
plugins {
    java          // adds compile, test and jar tasks
    application   // adds the run task
}

group = "pk.example"
version = "1.0.0-SNAPSHOT"

java {
    // Gradle downloads or finds a JDK 25 for the build, whatever JDK you run Gradle with.
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

repositories { mavenCentral() }

dependencies {
    testImplementation(platform("org.junit:junit-bom:6.1.3"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation("org.assertj:assertj-core:3.27.6")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

application { mainClass = "pk.example.bank.App" }

tasks.test { useJUnitPlatform() }   // run tests with the JUnit Platform
```

```bash
gradle wrapper          # once, creates ./gradlew
./gradlew build         # compile, test and assemble
./gradlew test          # run tests
./gradlew run           # run the application main class
./gradlew dependencies  # dependency tree
```

> **Difference:** **Maven vs Gradle.** **Maven** uses a declarative XML file and a fixed lifecycle. Every Maven project looks the same, which makes it easy to read and very predictable, and it is still the most common choice for Spring Boot back ends in banks and enterprises. **Gradle** uses a Kotlin or Groovy script, is more flexible, and is faster on big multi-module projects thanks to incremental builds and caching. It is the standard for Android and Kotlin projects. Spring Initializr supports both. Pick the one your team already uses; if there is none, Maven is the simpler start for a Spring Boot API.

> **Tip:** Always commit and use the **wrapper** (`mvnw` or `gradlew`). It downloads the exact build tool version the project expects, so your laptop, your teammates and CI all build the same way, the same idea as committing `package-lock.json` (Chapter 8). CI pipelines (Chapter 34) should run `./mvnw -B verify` (`-B` is batch mode, with no coloured progress output).

### Testing with JUnit

> **The problem it solved:** In the late 1990s most Java code was tested by hand or with throwaway `main` methods. **Kent Beck** and **Erich Gamma** wrote **JUnit** around 1997, porting Beck's earlier Smalltalk testing framework, and it gave Java a standard way to write small automatic tests with assertions. JUnit's design was copied so widely that the whole family of tools, including Jest's `expect` style and pytest's ideas, is often called "xUnit". **JUnit 5** (2017) rebuilt the framework as the **JUnit Platform** plus the **Jupiter** programming model, with lambdas, nested tests and parameterised tests. **JUnit 6** (2025) keeps the same Jupiter API, requires Java 17 and is the version used by Spring Boot 4.

Test classes live in `src/test/java` in the same package as the code under test, and their names end in `Test` so that Maven's test runner (the Surefire plugin) picks them up.

```java
package pk.example.bank;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class BankAccountTest {

    private BankAccount account;

    @BeforeEach                         // runs before every test: a fresh account each time
    void setUp() {
        account = new BankAccount("PK-001", "Ayesha", new BigDecimal("1000.00"));
    }

    @Test
    @DisplayName("deposit adds to the balance")
    void depositAddsToBalance() {
        account.deposit(new BigDecimal("250.50"));
        assertThat(account.getBalance()).isEqualByComparingTo("1250.50");   // AssertJ
    }

    @Test
    void withdrawMoreThanBalanceFails() {
        var ex = assertThrows(IllegalStateException.class,
            () -> account.withdraw(new BigDecimal("5000")));
        assertThat(ex).hasMessageContaining("Insufficient funds");
        assertThat(account.getBalance()).isEqualByComparingTo("1000.00");  // unchanged
    }

    @ParameterizedTest(name = "withdraw {0} leaves {1}")    // one test, many inputs
    @CsvSource({ "0.01, 999.99", "500, 500.00", "1000, 0.00" })
    void withdrawLeavesCorrectBalance(String amount, String expected) {
        account.withdraw(new BigDecimal(amount));
        assertThat(account.getBalance()).isEqualByComparingTo(expected);
    }

    @Nested                              // group related tests, like describe() in Jest
    class InvalidAmounts {
        @ParameterizedTest
        @CsvSource({ "0", "-1" })
        void rejectsNonPositive(String amount) {
            assertThrows(IllegalArgumentException.class,
                () -> account.deposit(new BigDecimal(amount)));
        }
    }
}
```

**AssertJ** gives readable, chainable assertions (`assertThat(x).isEqualTo(y)`) and is included in Spring Boot's test starter. **Mockito** creates **mocks**, fake objects that stand in for a dependency so that a unit test checks one class alone. In a plain project add `org.mockito:mockito-core` with `test` scope; Spring Boot's test starter already includes it.


```java
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

interface SmsGateway { void send(String phone, String text); }

record AlertService(SmsGateway sms) {
    void lowBalance(String phone, BigDecimal balance) {
        if (balance.compareTo(new BigDecimal("500")) < 0) {
            sms.send(phone, "Low balance: Rs " + balance);
        }
    }
}

class AlertServiceTest {
    @Test
    void sendsSmsOnlyWhenBalanceIsLow() {
        SmsGateway sms = mock(SmsGateway.class);           // fake implementation
        var service = new AlertService(sms);

        service.lowBalance("+923001234567", new BigDecimal("120.00"));
        service.lowBalance("+923001234567", new BigDecimal("9000.00"));

        verify(sms, times(1)).send(eq("+923001234567"), any());  // exactly one SMS was sent
    }
}
```

> **Common mistake:** Naming a test class `BankAccountSpec` or `CheckBankAccount` and wondering why `./mvnw test` reports "Tests run: 0". By default Maven Surefire only runs classes whose names start with `Test` or end with `Test`, `Tests` or `TestCase`, and the Failsafe plugin runs `*IT` classes as integration tests. Other names are silently skipped. Stick to `SomethingTest` for unit tests and `SomethingIT` for integration tests, and check the test count in the build output.

> **In one line:** Packages organise classes, Maven or Gradle build and test the project from a standard layout with dependencies from Maven Central, and JUnit with AssertJ and Mockito is the standard testing stack.

## 53.8 Spring Boot in depth: a small REST API

### Why Spring exists

> **The problem it solved:** Around 2000, the official way to build a large Java server was **J2EE** with **Enterprise JavaBeans (EJB) 2**. A simple business object needed several interfaces, long XML deployment files and a heavy application server just to run, so even a unit test needed that server. In late 2002 **Rod Johnson** published the book *Expert One-on-One J2EE Design and Development*. It argued that plain Java objects, wired together by a small container, were enough for most applications, and it shipped about 30,000 lines of example framework code. That code became the **Spring Framework**, and version 1.0 was released in March 2004. Spring's core idea is **dependency injection**: objects do not create their own collaborators, the container hands them in. Ten years later Spring itself had grown its own pile of XML and Java configuration, and apps were still packaged as WAR files and copied into an external Tomcat. **Spring Boot 1.0** (April 2014) fixed that with **starters** (one dependency pulls in a tested set of libraries), **auto-configuration** (sensible beans created for you based on what is on the classpath) and an **embedded web server**, so the whole app is one executable JAR started with `java -jar`.

Spring is a family of projects. **Spring Framework** is the core (the container, Spring MVC, transactions). **Spring Boot** sits on top and configures it. **Spring Data**, **Spring Security**, **Spring Cloud**, **Spring Batch** and **Spring AI** are separate projects that Boot knows how to configure.

> **Difference:** **Spring Boot 2 vs 3 vs 4.** **Spring Boot 2** (2018 to 2023) ran on Java 8 or later and used the old `javax.*` package names, such as `javax.persistence.Entity`. **Spring Boot 3** (November 2022) moved to Java 17 as the minimum and to **Jakarta EE**, so every import changed from `javax.*` to `jakarta.*`. That rename is the biggest job in any Boot 2 to 3 upgrade. Boot 3 also added native images with GraalVM, the `ProblemDetail` error format and virtual thread support (3.2). **Spring Boot 4** (November 2025) keeps Java 17 as the minimum but targets Java 25, moves to Spring Framework 7 and Jakarta EE 11, splits auto-configuration into smaller modules with new starter names such as `spring-boot-starter-webmvc`, adds JSpecify null annotations, uses Jackson 3, and removes `@MockBean` in favour of `@MockitoBean`. The code in this section was tested on Spring Boot 4.2. Almost all of it also works on Boot 3.4 or later; the main differences are the starter names in `pom.xml` and the packages of a few test annotations, which are noted where they appear.

### Creating a project

**Spring Initializr** at `start.spring.io` generates a ready project, the same way `nest new` or `create-next-app` does. You can use the website, the "New Project" dialog in IntelliJ, or `curl`:

```bash
curl https://start.spring.io/starter.zip \
  -d type=maven-project -d language=java -d javaVersion=25 \
  -d groupId=pk.example -d artifactId=shop-api -d packageName=pk.example.shop \
  -d dependencies=web,data-jpa,postgresql,validation,security,oauth2-resource-server,flyway,testcontainers,actuator \
  -o shop-api.zip
unzip shop-api.zip -d shop-api && cd shop-api
```

The generated `pom.xml` inherits from `spring-boot-starter-parent`, which pins compatible versions of hundreds of libraries, so most dependencies have no `<version>` at all. Here is the important part:

```xml
<parent>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-parent</artifactId>
  <version>4.2.0</version>
  <relativePath/>
</parent>

<properties>
  <java.version>25</java.version>
</properties>

<dependencies>
  <!-- Spring MVC + embedded Tomcat + Jackson. On Boot 3 this is spring-boot-starter-web -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-webmvc</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
  </dependency>
  <!-- JWT validation. On Boot 3: spring-boot-starter-oauth2-resource-server -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security-oauth2-resource-server</artifactId>
  </dependency>
  <!-- On Boot 3, flyway-core alone was enough; Boot 4 needs this starter -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-flyway</artifactId>
  </dependency>
  <dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-database-postgresql</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
  </dependency>
  <dependency>
    <groupId>org.postgresql</groupId>
    <artifactId>postgresql</artifactId>
    <scope>runtime</scope>
  </dependency>

  <!-- Tests. Boot 4 has one test starter per technology; Boot 3 had spring-boot-starter-test -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-webmvc-test</artifactId>
    <scope>test</scope>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security-test</artifactId>
    <scope>test</scope>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-testcontainers</artifactId>
    <scope>test</scope>
  </dependency>
  <dependency>
    <groupId>org.testcontainers</groupId>
    <artifactId>testcontainers-postgresql</artifactId>
    <scope>test</scope>
  </dependency>
  <!-- Initializr also adds data-jpa-test, flyway-test, validation-test and similar test starters -->
</dependencies>

<build>
  <plugins>
    <!-- Builds the executable "fat" JAR and adds ./mvnw spring-boot:run -->
    <plugin>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-maven-plugin</artifactId>
    </plugin>
    <!-- Runs *IT classes during ./mvnw verify -->
    <plugin>
      <groupId>org.apache.maven.plugins</groupId>
      <artifactId>maven-failsafe-plugin</artifactId>
    </plugin>
  </plugins>
</build>
```

The API we build is the product catalogue of a small online store. It has public reads, admin-only writes, PostgreSQL, validation, clear error responses, JWT login and tests. The finished layout:

```text
shop-api/
├── pom.xml, mvnw, Dockerfile, compose.yaml
└── src/
    ├── main/java/pk/example/shop/
    │   ├── ShopApplication.java        entry point
    │   ├── product/                    one package per feature
    │   │   ├── Product.java            JPA entity (a table row)
    │   │   ├── ProductRepository.java  Spring Data interface
    │   │   ├── ProductDtos.java        request/response records
    │   │   ├── ProductService.java     business rules, transactions
    │   │   └── ProductController.java  HTTP endpoints
    │   ├── common/                     exceptions, error handler
    │   └── security/                   filter chain, JWT, login
    ├── main/resources/
    │   ├── application.yaml
    │   └── db/migration/V1__create_products.sql
    └── test/java/pk/example/shop/
        ├── TestcontainersConfiguration.java
        └── product/ ProductControllerTest, ProductApiIT
```

> **Tip:** Organise a Spring project **by feature** (`product`, `order`, `payment`), not by layer (`controllers`, `services`, `repositories`). Everything about products lives together, classes can stay package-private, and a feature can later move into its own service. This is the same advice Chapter 9 gave for NestJS modules.

### The entry point and dependency injection

```java
package pk.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication   // = @Configuration + @EnableAutoConfiguration + @ComponentScan
public class ShopApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

When `SpringApplication.run` starts, it does three things:

1. **Component scanning.** It looks through `pk.example.shop` and all packages below it for classes marked `@Component` or one of its special forms: `@Service`, `@Repository`, `@Controller`, `@RestController` and `@Configuration`.
2. **Auto-configuration.** It checks what is on the classpath and in your properties. The PostgreSQL driver plus a URL gives you a `DataSource` with a HikariCP connection pool. Spring Data JPA gives you Hibernate and repositories. Spring MVC gives you an embedded Tomcat on port 8080.
3. **Wiring.** It creates one object of each class, called a **bean**, and passes each bean the other beans its constructor asks for. The container that holds the beans is the **application context**.

This is **inversion of control**: your classes do not call `new ProductRepository()`. They declare what they need, and the container supplies it. In the bank branch from the start of the chapter, the branch manager (the container) hires the vault clerk (repository) first, then the back-office officer (service) who needs the clerk, then the teller (controller) who needs the officer.

```java
@Service
public class ProductService {
    private final ProductRepository products;

    // Constructor injection: the only constructor, so no @Autowired is needed.
    public ProductService(ProductRepository products) {
        this.products = products;
    }
}
```

You can also create beans yourself, for classes you did not write, with a `@Bean` method inside a `@Configuration` class. The `SecurityConfig` later in this section does exactly that.

> **Difference:** **Spring vs NestJS dependency injection.** The ideas match one to one. A NestJS `@Injectable()` provider is a Spring `@Service` or `@Component` bean. A NestJS module's `providers` array is replaced by component scanning, so Spring needs no module files. A NestJS custom provider with `useFactory` is a Spring `@Bean` method. Both inject through the constructor. The main difference is that Spring finds beans by **type** using real Java types at runtime, while NestJS needs TypeScript's emitted metadata or an explicit injection token.

> **Common mistake:** Using **field injection**, `@Autowired private ProductRepository products;`. It works, but the field cannot be `final`, the class cannot be created in a plain unit test without Spring or reflection, and a class with twelve injected fields hides how much it depends on. Use constructor injection with `private final` fields. If the constructor grows too long, the class is doing too much and should be split.

### Configuration and profiles

Spring Boot reads settings from `application.yaml` (or `application.properties`), from environment variables and from command-line arguments, with later sources overriding earlier ones. `${NAME:default}` reads an environment variable with an optional default.

```yaml
spring:
  application:
    name: shop-api
  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/shop}
    username: ${DB_USER:shop}
    password: ${DB_PASSWORD}          # from the environment, never committed
  jpa:
    open-in-view: false               # no lazy loading during JSON rendering
    hibernate:
      ddl-auto: validate              # Flyway owns the schema; Hibernate only checks it
  data:
    web:
      pageable:
        max-page-size: 100            # clients cannot ask for a million rows
  threads:
    virtual:
      enabled: true                   # every request runs on a virtual thread

app:
  jwt:
    secret: ${JWT_SECRET}             # at least 32 random bytes
    issuer: shop-api
    ttl: 1h
  admin-password: ${ADMIN_PASSWORD}

management:
  endpoints:
    web:
      exposure:
        include: health
```

A **profile** is a named set of extra settings. A file called `application-test.yaml` is only loaded when the `test` profile is active, for example with `@ActiveProfiles("test")` in a test or `SPRING_PROFILES_ACTIVE=prod` on a server. Spring also binds environment variables by **relaxed binding**: `APP_JWT_SECRET` sets `app.jwt.secret`, and `SPRING_DATASOURCE_URL` sets `spring.datasource.url`.

Instead of reading values one at a time with `@Value("${app.jwt.secret}")`, bind a group of settings into a typed record:

```java
package pk.example.shop.security;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

// Binds app.jwt.* from application.yaml (and environment variables) to a record.
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, String issuer, Duration ttl) {}
```

Spring converts `1h` into a `Duration` for you. The record is registered with `@EnableConfigurationProperties(JwtProperties.class)` on a configuration class, and then any bean can ask for it in its constructor.

> **Warning:** `ddl-auto: create` or `update` lets Hibernate change your production schema on startup from whatever the entity classes say. It never drops old columns safely, cannot rename, and cannot migrate data. Use **Flyway** (or Liquibase) migrations checked into Git, exactly as Chapter 29 recommended for PostgreSQL in production, and set `ddl-auto: validate` so the app refuses to start if the entities and the tables disagree.

### The table and the entity

Flyway runs every file in `src/main/resources/db/migration` whose name starts with `V<number>__`, in order, once, and records each one in its `flyway_schema_history` table.

```sql
-- src/main/resources/db/migration/V1__create_products.sql
CREATE TABLE products (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku         VARCHAR(40)   NOT NULL UNIQUE,
    name        VARCHAR(200)  NOT NULL,
    price       NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    stock       INTEGER       NOT NULL CHECK (stock >= 0),
    category    VARCHAR(60)   NOT NULL,
    version     BIGINT        NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category ON products (category);
```

An **entity** is a class that **JPA** (the Jakarta Persistence API) maps to a table. **Hibernate** is the JPA implementation that Spring Boot uses; it turns entity changes into SQL.

```java
package pk.example.shop.product;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)   // PostgreSQL identity column
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String sku;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stock;

    @Column(nullable = false, length = 60)
    private String category;

    @Version                      // optimistic locking: Hibernate checks and bumps this
    private long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Product() {}        // JPA needs a no-argument constructor

    public Product(String sku, String name, BigDecimal price, int stock, String category) {
        this.sku = sku;
        update(name, price, stock, category);
    }

    public void update(String name, BigDecimal price, int stock, String category) {
        this.name = name;
        this.price = price;
        this.stock = stock;
        this.category = category;
    }

    public Long getId() { return id; }
    public String getSku() { return sku; }
    public String getName() { return name; }
    public BigDecimal getPrice() { return price; }
    public int getStock() { return stock; }
    public String getCategory() { return category; }
}
```

The `@Version` field gives **optimistic locking** (Chapter 28). Every `UPDATE` that Hibernate writes includes `WHERE id = ? AND version = ?` and adds one to the version. If two admins load the same product and both save, the second update matches no row, and Hibernate throws `ObjectOptimisticLockingFailureException` instead of silently overwriting the first change.

> **Difference:** **entity class vs record.** JPA entities must be mutable classes with a no-argument constructor, because Hibernate creates them empty, fills their fields, and tracks changes to them. Records are immutable and have no such constructor, so they **cannot** be entities. Use classes for entities and records for everything that crosses the API boundary (requests and responses). Never return an entity directly as JSON: it leaks internal fields such as `version`, ties your API to your table layout, and can trigger lazy loading outside a transaction.

### Spring Data JPA repositories

> **The problem it solved:** Writing JDBC by hand meant opening connections, preparing statements, looping over result sets and closing everything in `finally` blocks for every query. **Gavin King** started **Hibernate** in 2001 as a simpler alternative to EJB 2 entity beans: you map plain classes to tables and the library writes the SQL. Its ideas were standardised as **JPA 1.0** in 2006. **Spring Data JPA** (2011) removed the last layer of boilerplate: you write only a repository **interface**, and Spring generates the implementation at startup, including queries derived from method names.

```java
package pk.example.shop.product;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

// No class to write: Spring Data creates the implementation at startup.
public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsBySku(String sku);                     // derived from the method name

    Optional<Product> findBySku(String sku);

    Page<Product> findByCategoryIgnoreCase(String category, Pageable pageable);

    @Query("select p from Product p where p.stock < :threshold order by p.stock")
    List<Product> findLowStock(int threshold);           // JPQL: entity and field names
}
```

`JpaRepository<Product, Long>` already gives you `save`, `findById`, `findAll`, `findAll(Pageable)`, `deleteById`, `count` and more. `findByCategoryIgnoreCase` becomes `... WHERE upper(category) = upper(?)` with `LIMIT` and `OFFSET` from the `Pageable`, plus a `count(*)` query for the total. The `@Query` text is **JPQL**, which uses entity and field names (`Product`, `p.stock`) rather than table and column names. Add `nativeQuery = true` to write plain PostgreSQL SQL instead.

> **Difference:** **JPA vs Hibernate vs Spring Data JPA.** **JPA** is a specification: the `jakarta.persistence` annotations and interfaces such as `EntityManager`. **Hibernate** is the library that implements JPA and actually talks to the database. **Spring Data JPA** is a layer on top that generates repositories and plugs JPA into Spring's transactions. Compared with Chapter 31, Spring Data JPA plays the role of Prisma Client, Hibernate is the engine underneath, and Flyway replaces `prisma migrate`.

> **Warning:** The **N+1 query problem** (Chapter 28) is the classic JPA performance bug. If `Order` has a lazy `@OneToMany List<OrderItem> items`, then loading 50 orders and touching `order.getItems()` in a loop runs 1 query for the orders and 50 more for the items. Fix it with a fetch join (`select o from Order o join fetch o.items where ...`) or `@EntityGraph(attributePaths = "items")` on the repository method, and turn on `spring.jpa.show-sql=true` or a SQL log while developing so you can count the queries. Keep `open-in-view: false` so lazy loading cannot quietly happen during JSON rendering.

### Requests, responses and validation

Request and response bodies are records. **Jakarta Bean Validation** annotations on the record components describe the rules, and `@Valid` in the controller makes Spring check them before your code runs. The default implementation is **Hibernate Validator**, added by `spring-boot-starter-validation`.

```java
package pk.example.shop.product;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.domain.Page;

public final class ProductDtos {
    private ProductDtos() {}

    public record CreateProductRequest(
        @NotBlank @Size(max = 40) @Pattern(regexp = "[A-Z0-9-]+",
            message = "use capital letters, digits and dashes") String sku,
        @NotBlank @Size(max = 200) String name,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull @PositiveOrZero Integer stock,
        @NotBlank @Size(max = 60) String category) {}

    public record UpdateProductRequest(
        @NotBlank @Size(max = 200) String name,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull @PositiveOrZero Integer stock,
        @NotBlank @Size(max = 60) String category) {}

    public record ProductResponse(
        Long id, String sku, String name, BigDecimal price, int stock, String category) {

        static ProductResponse from(Product p) {
            return new ProductResponse(p.getId(), p.getSku(), p.getName(),
                p.getPrice(), p.getStock(), p.getCategory());
        }
    }

    // Our own page shape, so the JSON does not depend on Spring Data internals.
    public record PageResponse<T>(List<T> items, int page, int size, long totalItems) {
        static <T> PageResponse<T> of(Page<T> page) {
            return new PageResponse<>(page.getContent(), page.getNumber(),
                page.getSize(), page.getTotalElements());
        }
    }
}
```

`stock` is an `Integer`, not an `int`, on purpose. If the client leaves `stock` out, an `int` would silently become `0`, while an `Integer` stays `null` and `@NotNull` reports it. This is the `int` versus `Integer` difference from section 53.3 doing real work.

| Annotation | Checks | NestJS `class-validator` | Pydantic |
|---|---|---|---|
| `@NotNull` | not null | `@IsDefined()` | required field |
| `@NotBlank` | string not null and not only spaces | `@IsNotEmpty()` | `min_length=1` plus strip |
| `@Size(min, max)` | length of string or collection | `@Length()` | `min_length`, `max_length` |
| `@Min`, `@Max`, `@Positive` | number range | `@Min()`, `@Max()` | `ge`, `le`, `gt` |
| `@DecimalMin`, `@Digits` | decimal range and precision | `@IsDecimal()` | `condecimal(...)` |
| `@Pattern(regexp)` | matches a regular expression | `@Matches()` | `pattern=` |
| `@Email` | looks like an email | `@IsEmail()` | `EmailStr` |
| `@Valid` on a field | validate a nested object too | `@ValidateNested()` | nested model |

### The service and transactions

```java
package pk.example.shop.product;

import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pk.example.shop.common.ConflictException;
import pk.example.shop.common.NotFoundException;
import pk.example.shop.product.ProductDtos.*;

@Service
public class ProductService {

    private final ProductRepository products;

    public ProductService(ProductRepository products) {   // constructor injection
        this.products = products;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> list(String category, Pageable pageable) {
        var page = (category == null)
            ? products.findAll(pageable)
            : products.findByCategoryIgnoreCase(category, pageable);
        return PageResponse.of(page.map(ProductResponse::from));
    }

    @Transactional(readOnly = true)
    public ProductResponse get(long id) {
        return ProductResponse.from(find(id));
    }

    @Transactional
    public ProductResponse create(CreateProductRequest req) {
        if (products.existsBySku(req.sku())) {
            throw new ConflictException("A product with SKU " + req.sku() + " already exists");
        }
        var product = new Product(req.sku(), req.name(), req.price(), req.stock(), req.category());
        return ProductResponse.from(products.save(product));
    }

    @Transactional
    public ProductResponse update(long id, UpdateProductRequest req) {
        Product product = find(id);
        product.update(req.name(), req.price(), req.stock(), req.category());
        // No save() call: Hibernate sees the change and writes an UPDATE at commit.
        return ProductResponse.from(product);
    }

    @Transactional
    public void delete(long id) {
        products.delete(find(id));
    }

    private Product find(long id) {
        return products.findById(id)
            .orElseThrow(() -> new NotFoundException("Product " + id + " not found"));
    }
}
```

`@Transactional` tells Spring to wrap the method in a database transaction: begin before the method, commit after it returns, and **roll back** if it throws an unchecked exception. Inside the transaction, every entity you load is **managed**: Hibernate remembers its original state and, at commit, writes an `UPDATE` for any field that changed. This is called **dirty checking**, and it is why `update` has no `save` call. `readOnly = true` tells Hibernate it can skip dirty checking and lets the driver route the query to a read replica if you have one.

The `existsBySku` check gives a friendly error message, but it is not enough on its own. Two requests with the same SKU at the same moment can both pass the check. The `UNIQUE` constraint in the migration is the real guarantee, and the database rejects the second insert.

> **Common mistake:** Calling a `@Transactional` method from another method **in the same class** and expecting a new transaction, or putting `@Transactional` on a `private` method. Spring adds transactions by wrapping the bean in a **proxy**, an object that stands in front of your bean and starts the transaction before calling it. A call through `this.someMethod()` skips the proxy, so the annotation does nothing. Put `@Transactional` on public methods that are called from **other** beans, usually service methods called by controllers.

### The controller

```java
package pk.example.shop.product;

import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;
import pk.example.shop.product.ProductDtos.*;

@RestController                      // every method returns JSON, not a view
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping                      // GET /api/products?category=phones&page=0&size=20&sort=price,desc
    public PageResponse<ProductResponse> list(
            @RequestParam(required = false) String category,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return service.list(category, pageable);
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<ProductResponse> create(
            @Valid @RequestBody CreateProductRequest request, UriComponentsBuilder uri) {
        ProductResponse created = service.create(request);
        URI location = uri.path("/api/products/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);    // 201 + Location header
    }

    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable long id,
                                  @Valid @RequestBody UpdateProductRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)                        // 204
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
```

| Spring MVC | NestJS | FastAPI |
|---|---|---|
| `@RestController` + `@RequestMapping("/api/products")` | `@Controller('api/products')` | `APIRouter(prefix="/api/products")` |
| `@GetMapping("/{id}")` | `@Get(':id')` | `@router.get("/{id}")` |
| `@PathVariable long id` | `@Param('id', ParseIntPipe) id: number` | `id: int` in the path |
| `@RequestParam String category` | `@Query('category') category: string` | `category: str \| None = None` |
| `@Valid @RequestBody CreateProductRequest r` | `@Body() dto: CreateProductDto` + `ValidationPipe` | `body: CreateProduct` (Pydantic) |
| `ResponseEntity.created(uri).body(x)` | `@HttpCode(201)` + `res.location(...)` | `status_code=201` + `Response` header |
| `@ResponseStatus(HttpStatus.NO_CONTENT)` | `@HttpCode(204)` | `status_code=204` |
| `@RestControllerAdvice` | exception filter | `@app.exception_handler` |

Jackson, the JSON library, turns the returned records into JSON and the request body into records. Because a `BigDecimal` is written as a JSON number such as `38999.00`, clients in JavaScript should treat money fields carefully (Chapter 14); many payment APIs send amounts as strings or as whole minor units for that reason.

### Errors as problem details

**RFC 9457 "Problem Details for HTTP APIs"** defines a standard JSON error shape with `type`, `title`, `status`, `detail` and `instance`, served as `application/problem+json`. Spring's `ProblemDetail` class produces it. A `@RestControllerAdvice` class catches exceptions from every controller in one place.

```java
package pk.example.shop.common;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.*;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

// One place that turns exceptions into RFC 9457 "problem details" JSON.
// The parent class already handles Spring's own errors (bad JSON, 404, 405, ...).
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail notFound(NotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "Not found", ex.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail conflict(ConflictException ex) {
        return problem(HttpStatus.CONFLICT, "Conflict", ex.getMessage());
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail staleUpdate(ObjectOptimisticLockingFailureException ex) {
        return problem(HttpStatus.CONFLICT, "Conflict",
            "The record was changed by someone else. Reload and try again.");
    }

    @ExceptionHandler(AuthenticationException.class)
    ProblemDetail badLogin(AuthenticationException ex) {
        return problem(HttpStatus.UNAUTHORIZED, "Unauthorized", "Wrong username or password");
    }

    @Override   // called for @Valid failures on a @RequestBody
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
            .forEach(e -> errors.putIfAbsent(e.getField(), e.getDefaultMessage()));
        ProblemDetail body = problem(HttpStatus.BAD_REQUEST, "Validation failed",
            "One or more fields are invalid");
        body.setProperty("errors", errors);
        return ResponseEntity.badRequest().body(body);
    }

    private static ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setTitle(title);
        return pd;
    }
}
```

The two exception classes are three lines each:

```java
package pk.example.shop.common;

public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) { super(message); }
}
```

`ConflictException` is the same with a different name. A request with three invalid fields now gets one clear answer:

```json
{
  "title": "Validation failed",
  "status": 400,
  "detail": "One or more fields are invalid",
  "errors": {
    "sku": "use capital letters, digits and dashes",
    "name": "must not be blank",
    "price": "must be greater than or equal to 0.00",
    "stock": "must be greater than or equal to 0"
  }
}
```

There is deliberately no `@ExceptionHandler(Exception.class)` catch-all. Spring Boot already turns unknown exceptions into a 500 response without a stack trace and logs them, and a careless catch-all would also swallow Spring Security's access errors and turn a 403 into a 500.

### Spring Security with JWT

Spring Security works as a chain of **servlet filters** that run before any controller. Each filter does one job: read a token, reject a CORS request, check a role. If a filter rejects the request, the controller never runs, like the security guard at the bank door.

```text
  HTTP request
      │
      ▼
  ┌──────────── Spring Security filter chain ────────────┐
  │ CORS filter                                          │
  │ BearerTokenAuthenticationFilter                      │
  │   reads "Authorization: Bearer eyJ..."               │
  │   JwtDecoder checks signature, expiry, issuer        │
  │   → Authentication with authorities SCOPE_...        │
  │ ExceptionTranslationFilter  → 401 / 403 responses    │
  │ AuthorizationFilter  (authorizeHttpRequests rules)   │
  └──────────────────────────────────────────────────────┘
      │ allowed
      ▼
  DispatcherServlet → @RestController method
```

Our API is an **OAuth 2.0 resource server**: it accepts and checks JWTs. In a large system the tokens come from a separate identity provider such as Keycloak, Auth0, Microsoft Entra ID or the NestJS auth service from Chapter 24. Then the only configuration is the provider's address, `spring.security.oauth2.resourceserver.jwt.issuer-uri`, and Spring downloads its public keys automatically. To keep this example self-contained, the API also issues its own tokens, signed with an HMAC secret (HS256), from a `/auth/token` endpoint.

```java
package pk.example.shop.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableConfigurationProperties(JwtProperties.class)
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
            // Bearer tokens in a header, no cookies: CSRF protection is not needed.
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/auth/token").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                .requestMatchers("/api/products/**").hasAuthority("SCOPE_products:write")
                .anyRequest().authenticated())
            // Read "Authorization: Bearer ..." and validate the JWT on every request.
            .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()));
        return http.build();
    }

    @Bean
    SecretKey jwtKey(JwtProperties props) {
        byte[] bytes = props.secret().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 bytes for HS256");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey key, JwtProperties props) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
            .macAlgorithm(MacAlgorithm.HS256)      // accept only this algorithm
            .build();
        // Checks expiry and "not before" (with 60 s clock skew) and the issuer.
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(props.issuer()));
        return decoder;
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey key) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key));
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();   // bcrypt by default
    }

    // Demo users kept in memory. A real app loads users from its users table.
    @Bean
    UserDetailsService users(PasswordEncoder encoder,
                             @Value("${app.admin-password}") String adminPassword) {
        return new InMemoryUserDetailsManager(
            User.withUsername("admin")
                .password(encoder.encode(adminPassword))
                .authorities("products:write")
                .build());
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService users, PasswordEncoder encoder) {
        var provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }
}
```

Rules in `authorizeHttpRequests` are checked **top to bottom**, and the first match wins, so specific rules go before general ones. By default, Spring turns the space-separated `scope` claim of a JWT into authorities with a `SCOPE_` prefix, so a token with `"scope": "products:write"` passes `hasAuthority("SCOPE_products:write")`. The decoder is pinned to HS256 so that a forged token cannot choose a different algorithm, the flaw class described in Chapter 24.

The login endpoint checks the password and signs a token:

```java
package pk.example.shop.security;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.stream.Collectors;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record TokenRequest(@NotBlank String username, @NotBlank String password) {}
    public record TokenResponse(String accessToken, String tokenType, long expiresIn) {}

    private final AuthenticationManager authManager;
    private final JwtEncoder encoder;
    private final JwtProperties props;

    public AuthController(AuthenticationManager authManager, JwtEncoder encoder, JwtProperties props) {
        this.authManager = authManager;
        this.encoder = encoder;
        this.props = props;
    }

    @PostMapping("/token")
    public TokenResponse token(@Valid @RequestBody TokenRequest req) {
        // Throws BadCredentialsException (an AuthenticationException) if the password is wrong.
        Authentication user = authManager.authenticate(
            UsernamePasswordAuthenticationToken.unauthenticated(req.username(), req.password()));

        String scope = user.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .collect(Collectors.joining(" "));            // "products:write"
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(props.issuer())
            .subject(user.getName())
            .issuedAt(now)
            .expiresAt(now.plus(props.ttl()))
            .claim("scope", scope)                         // becomes SCOPE_products:write
            .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new TokenResponse(token, "Bearer", props.ttl().toSeconds());
    }
}
```

Inside any controller you can read the caller with a `JwtAuthenticationToken auth` parameter (`auth.getName()` is the `sub` claim) or `@AuthenticationPrincipal Jwt jwt`. For rules that depend on the data, such as "only the owner may see this order", check in the service or use method security with `@PreAuthorize` after adding `@EnableMethodSecurity`. Section 53.10 does the check in the service.

> **Common mistake:** Turning off CSRF protection in an app that logs users in with **cookies**. CSRF attacks work because the browser sends cookies automatically to your site, even when the request starts on an attacker's page (Chapter 24). Disabling CSRF is safe here only because the API reads tokens from the `Authorization` header, which a browser never adds by itself. If a browser front end keeps the session in a cookie, keep CSRF protection on, or put a backend-for-frontend in between.

> **From the past:** At the end of March 2022, details of a remote code execution flaw in **Spring Framework** leaked online before a fix was ready. It was nicknamed **Spring4Shell** and tracked as **CVE-2022-22965**. Spring MVC's data binding, which copies form and query parameters onto the properties of a Java object, could be tricked into walking from that object to `class.module.classLoader`. On JDK 9 or later, in an app deployed as a WAR file on Apache Tomcat, attackers used this path to change Tomcat's access log settings and write a JSP web shell onto the server. Spring released Framework 5.3.18 and 5.2.20 on 31 March 2022, with Spring Boot 2.6.6 and 2.5.12 following. Apps packaged as Spring Boot executable JARs were not exposed to the published exploit, but everyone was told to upgrade. The lessons fit this chapter: bind requests only onto small DTOs that contain the fields you expect, as the records above do, and have a process (Dependabot, Renovate, `./mvnw versions:display-dependency-updates`) that lets you ship a framework patch within a day.

### Testing the API

Spring Boot offers two kinds of tests for an API. A **slice test** starts only one layer of the app and is fast. A **full test** starts the whole app against real infrastructure and is slower but proves that everything works together.

| Annotation | Starts | Typical use |
|---|---|---|
| `@WebMvcTest(ProductController.class)` | MVC layer only: controller, advice, filters, Jackson | Routes, validation, status codes, security rules |
| `@DataJpaTest` | JPA only: entities, repositories, a database | Custom queries and mappings |
| `@SpringBootTest` | The whole application context | End-to-end through all layers |
| `@AutoConfigureMockMvc` | Adds `MockMvc` to a `@SpringBootTest` | Calling the full app without a real port |
| `@MockitoBean` | Replaces a bean with a Mockito mock | Isolating the layer under test |
| `@ServiceConnection` | Points Spring at a Testcontainers container | Real PostgreSQL, Redis, Kafka in tests |

**MockMvc** sends fake HTTP requests through the full Spring MVC and Spring Security stack without opening a network port. The slice test below mocks the service and checks the web layer: public reads, 401 and 403, validation and the `Location` header. The `jwt()` helper from `spring-security-test` attaches an already-authenticated JWT, so the test needs no real token.

```java
package pk.example.shop.product;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;   // Boot 3: ...boot.test.autoconfigure.web.servlet
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pk.example.shop.common.NotFoundException;
import pk.example.shop.product.ProductDtos.*;
import pk.example.shop.security.SecurityConfig;

// Starts only the web layer: this controller, the advice and security. No database.
@WebMvcTest(ProductController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
class ProductControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean ProductService service;      // a Mockito mock placed in the Spring context

    private static final String VALID = """
        {"sku":"PHN-001","name":"Infinix Hot 50","price":"38999.00",
         "stock":12,"category":"phones"}
        """;

    @Test
    void anyoneCanReadAProduct() throws Exception {
        when(service.get(1L)).thenReturn(new ProductResponse(
            1L, "PHN-001", "Infinix Hot 50", new BigDecimal("38999.00"), 12, "phones"));

        mvc.perform(get("/api/products/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Infinix Hot 50"))
            .andExpect(jsonPath("$.price").value(38999.00));
    }

    @Test
    void missingProductGivesProblemDetail() throws Exception {
        when(service.get(99L)).thenThrow(new NotFoundException("Product 99 not found"));

        mvc.perform(get("/api/products/99"))
            .andExpect(status().isNotFound())
            .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(jsonPath("$.detail").value("Product 99 not found"));
    }

    @Test
    void creatingWithoutATokenIsRejected() throws Exception {
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(VALID))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void creatingWithTheWrongScopeIsForbidden() throws Exception {
        mvc.perform(post("/api/products").with(jwt())      // default test token: only SCOPE_read
                .contentType(MediaType.APPLICATION_JSON).content(VALID))
            .andExpect(status().isForbidden());
    }

    @Test
    void invalidBodyListsEachBadField() throws Exception {
        mvc.perform(post("/api/products")
                .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_products:write")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"sku":"phn 1","name":"","price":"-5","stock":1,"category":"phones"}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors.sku").exists())
            .andExpect(jsonPath("$.errors.name").exists())
            .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    void validCreateReturns201WithLocation() throws Exception {
        when(service.create(any())).thenReturn(new ProductResponse(
            7L, "PHN-001", "Infinix Hot 50", new BigDecimal("38999.00"), 12, "phones"));

        mvc.perform(post("/api/products")
                .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_products:write")))
                .contentType(MediaType.APPLICATION_JSON).content(VALID))
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", "http://localhost/api/products/7"));
    }
}
```

The test profile supplies safe values for the secrets, in `src/test/resources/application-test.yaml`:

```yaml
spring:
  datasource:
    password: test        # replaced by Testcontainers, but the placeholder must resolve
app:
  jwt:
    secret: test-only-secret-that-is-at-least-32-bytes
  admin-password: test-password
```

> **The problem it solved:** Teams used to run integration tests against an in-memory database such as **H2** because it needed no installation. H2 is not PostgreSQL: it has different SQL, different types and different locking, so tests passed while production failed on a `NUMERIC` rounding rule, a `jsonb` column or a constraint name. **Testcontainers**, started by **Richard North** in 2015, starts real databases and brokers in throwaway Docker containers from inside a JUnit test and removes them afterwards. Spring Boot 3.1 added `@ServiceConnection`, so the app connects to the container with no URL or password in your config.

```java
package pk.example.shop;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;   // Testcontainers 1.x: org.testcontainers.containers

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    @Bean
    @ServiceConnection   // Spring Boot reads the container's URL, user and password itself
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer("postgres:17-alpine");
    }
}
```

The integration test logs in for real, creates a product through the whole stack, hits the `UNIQUE` constraint and reads the product back. Flyway runs the migration against the container first, and `ddl-auto: validate` checks the entity against it.

```java
package pk.example.shop.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import pk.example.shop.TestcontainersConfiguration;

// The whole application, a real PostgreSQL in Docker, Flyway migrations and real JWTs.
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class ProductApiIT {

    @Autowired MockMvc mvc;
    @Autowired ProductRepository repository;

    @Test
    void adminCanCreateAndEveryoneCanRead() throws Exception {
        String login = mvc.perform(post("/auth/token").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"username":"admin","password":"test-password"}
                    """))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(login, "$.accessToken");

        String body = """
            {"sku":"KRT-204","name":"Cotton kurta","price":"2499.50",
             "stock":40,"category":"clothing"}
            """;
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated());

        // The same SKU again is a conflict, enforced in the service and by a UNIQUE index.
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isConflict());

        mvc.perform(get("/api/products").param("category", "CLOTHING"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalItems").value(1))
            .andExpect(jsonPath("$.items[0].sku").value("KRT-204"));

        assertThat(repository.findBySku("KRT-204")).isPresent();
    }

    @Test
    void wrongPasswordGives401() throws Exception {
        mvc.perform(post("/auth/token").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"username":"admin","password":"guess"}
                    """))
            .andExpect(status().isUnauthorized());
    }
}
```

```bash
./mvnw test      # unit and slice tests (*Test): seconds, no Docker needed
./mvnw verify    # plus integration tests (*IT): starts PostgreSQL in Docker
```

```text
[INFO] Tests run: 6, Failures: 0, Errors: 0 -- in ...ProductControllerTest
[INFO] Tests run: 2, Failures: 0, Errors: 0 -- in ...ProductApiIT
[INFO] BUILD SUCCESS
```

Spring caches the application context between test classes that use the same configuration, so ten `@SpringBootTest` classes with identical annotations start Spring and the container only once. Every different combination of `@MockitoBean`, profiles and properties creates a new context, which is the usual reason a test suite becomes slow.

> **Tip:** The generated `TestShopApplication` class in `src/test/java` starts the real app with the Testcontainers configuration. Run `./mvnw spring-boot:test-run` and you have the API on port 8080 with a fresh PostgreSQL container, without installing PostgreSQL or writing a `compose.yaml`.

> **Real-world example:** A **hospital** system has rules where a bug harms real people: one doctor cannot have two appointments in the same slot, and a lab result must never be attached to the wrong patient. A Spring Boot appointments service could guard the slot rule with a PostgreSQL exclusion constraint or a unique index on doctor and start time, and prove it with a Testcontainers test that fires twenty booking requests for the same slot on virtual threads and asserts exactly one succeeds. An H2 test could not prove this, because the constraint and the locking behaviour exist only in real PostgreSQL. Slice tests with `@WebMvcTest` would separately check that a receptionist's token can book appointments but cannot read lab results.

### Running in Docker

A multi-stage `Dockerfile` builds the JAR with a full JDK and runs it on a smaller JRE image as a non-root user, the same pattern as Chapter 33.

```dockerfile
# syntax=docker/dockerfile:1

# Stage 1: build the JAR with a full JDK
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline          # cached until pom.xml changes
COPY src/ src/
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

# Stage 2: run it on a smaller JRE image as a non-root user
FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --uid 10001 spring
COPY --from=build /app/app.jar app.jar
USER spring
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
```

`-XX:MaxRAMPercentage=75` lets the heap use 75% of the container's memory limit, leaving room for thread stacks, the JIT and native memory. Without a memory limit on the container, the JVM sizes itself from the whole host's memory.

```yaml
# compose.yaml
services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_DB: shop
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U shop -d shop"]
      interval: 5s
      retries: 10

  api:
    build: .
    ports:
      - "8080:8080"
    environment:
      DB_URL: jdbc:postgresql://db:5432/shop
      DB_USER: shop
      DB_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      ADMIN_PASSWORD: ${ADMIN_PASSWORD}
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:
```

Put the three secrets in a `.env` file next to `compose.yaml` (and in `.gitignore`), then try the API:

```bash
docker compose up -d --build
curl -s localhost:8080/actuator/health          # {"groups":["liveness","readiness"],"status":"UP"}

TOKEN=$(curl -s -X POST localhost:8080/auth/token -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"'"$ADMIN_PASSWORD"'"}' | jq -r .accessToken)

curl -s -X POST localhost:8080/api/products \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"sku":"PHN-001","name":"Infinix Hot 50","price":"38999.00","stock":12,"category":"phones"}'

curl -s 'localhost:8080/api/products?category=phones&sort=price,desc'
```

Spring Boot can also build an image with no `Dockerfile` at all: `./mvnw spring-boot:build-image` uses Cloud Native Buildpacks to produce an optimised, layered image.

> **Real-world example:** An online store like **Daraz** has a catalogue that millions of shoppers read and a much smaller group of sellers and staff change. A catalogue service built like this one could keep reads public and cacheable, require a `products:write` scope for changes, and use `@Version` so two staff members editing the same listing during a sale do not overwrite each other's price. Pagination limits (`max-page-size`) protect the database from a scraper asking for every product at once, and the `UNIQUE` SKU constraint stops duplicate listings even when a bulk upload sends the same row twice.

> **Looking ahead:** A Spring Boot app takes a few seconds to start and a little longer to reach full speed, because the JVM loads and links thousands of classes and the JIT must warm up. Two paths are reducing this. **GraalVM native images** (supported since Spring Boot 3 with `./mvnw -Pnative native:compile`) compile the app ahead of time into a single native binary that starts in well under a second, at the cost of long builds and limits on reflection. **Project Leyden** in OpenJDK keeps the normal JVM but saves work from a training run into an **AOT cache**: JDK 24 added ahead-of-time class loading and linking, and JDK 25 added easier cache creation and saved method profiles, and Spring Boot documents how to use it. Expect fast-starting Java to become the normal case on serverless platforms and autoscaling clusters over the next few releases.

> **In one line:** Spring Boot wires your beans through constructor injection, maps HTTP to `@RestController` methods, stores data with Spring Data JPA over Flyway-managed PostgreSQL, validates records with Jakarta Validation, reports errors as problem details, secures routes with a JWT filter chain, and is tested with MockMvc slices and Testcontainers.

## 53.9 Java compared with TypeScript, Python and Dart

You already write TypeScript, Python and Dart, so the fastest way to read Java is to map each idea onto one you know.

| Topic | Java | TypeScript | Python | Dart |
|---|---|---|---|---|
| Typing | Static, nominal, checked by `javac` | Static, structural, erased to JS | Dynamic; optional hints checked by mypy | Static, nominal, sound |
| Runs on | JVM (bytecode + JIT) | V8, Bun, Deno (JIT) | CPython interpreter | Dart VM (JIT) or AOT native code |
| Null safety | None in the type system; `Optional`, annotations | `strictNullChecks`: `string \| null` | `Optional[str]` hint only | Sound: `String?` |
| Data class | `record Money(BigDecimal amount, String currency)` | `type` or `interface` | `@dataclass(frozen=True)` | class with `final` fields, `==` override |
| Union of shapes | `sealed interface` + records | discriminated union | `Union` + `match` | `sealed class` + `switch` |
| Generics | Erased at runtime | Erased (types vanish) | Hints only | Reified: kept at runtime |
| Errors | Checked and unchecked exceptions | Unchecked only | Unchecked only | Unchecked only |
| Concurrency | Threads, virtual threads | Event loop, `async`/`await` | `asyncio`, threads, processes | Event loop, `async`/`await`, isolates |
| Package registry | Maven Central | npm | PyPI | pub.dev |
| Build file | `pom.xml` / `build.gradle.kts` | `package.json` | `pyproject.toml` | `pubspec.yaml` |
| Main web framework | Spring Boot | NestJS, Express, Next.js | FastAPI, Django | Dart Frog, Shelf (mostly used for Flutter apps) |
| ORM | Spring Data JPA + Hibernate | Prisma, TypeORM | SQLAlchemy, Django ORM | Drift (on device) |
| Tests | JUnit, AssertJ, Mockito | Jest, Vitest | pytest | `package:test` |

The same small task in all four languages makes the differences concrete: total the delivered orders per city.

```java
import java.util.Map;
import java.util.stream.Collectors;

record Order(String city, String status, long totalPaisa) {}

Map<String, Long> revenue = orders.stream()
    .filter(o -> o.status().equals("DELIVERED"))
    .collect(Collectors.groupingBy(Order::city, Collectors.summingLong(Order::totalPaisa)));
```

```typescript
type Order = { city: string; status: string; totalPaisa: number };

const revenue = new Map<string, number>();
for (const o of orders.filter((o) => o.status === "DELIVERED")) {
  revenue.set(o.city, (revenue.get(o.city) ?? 0) + o.totalPaisa);
}
```

```python
from collections import defaultdict
from dataclasses import dataclass

@dataclass(frozen=True)
class Order:
    city: str
    status: str
    total_paisa: int

revenue: dict[str, int] = defaultdict(int)
for o in orders:
    if o.status == "DELIVERED":
        revenue[o.city] += o.total_paisa
```

```dart
class Order {
  final String city;
  final String status;
  final int totalPaisa;
  const Order(this.city, this.status, this.totalPaisa);
}

final revenue = <String, int>{};
for (final o in orders.where((o) => o.status == 'DELIVERED')) {
  revenue.update(o.city, (v) => v + o.totalPaisa, ifAbsent: () => o.totalPaisa);
}
```

And the same API endpoint, "create a product with validation", side by side:

| Step | Spring Boot | NestJS (Chapter 23) | FastAPI (Chapter 26) |
|---|---|---|---|
| Request shape | `record` with `@NotBlank`, `@Size` | class with `class-validator` decorators | Pydantic `BaseModel` with `Field(...)` |
| Turn on validation | `@Valid` on the parameter | global `ValidationPipe` | automatic |
| Route | `@PostMapping` on a method | `@Post()` on a method | `@app.post(...)` on a function |
| Business logic | `@Service` bean | `@Injectable()` provider | plain function or class, `Depends(...)` |
| Database | Spring Data repository interface | Prisma Client | SQLAlchemy session |
| Transaction | `@Transactional` | `prisma.$transaction(...)` | `with session.begin():` |
| Error format | `ProblemDetail` in `@RestControllerAdvice` | exception filter | `HTTPException`, exception handlers |
| Auth | Spring Security filter chain | Passport guards | `Depends(get_current_user)` |
| API docs | springdoc-openapi (add-on) | `@nestjs/swagger` | built in at `/docs` |

> **Difference:** **Java's static typing vs TypeScript's.** TypeScript checks types at compile time and then **erases** them, so at runtime a request body typed as `CreateProductDto` can still be any JSON, which is why NestJS needs `class-validator` and `class-transformer`. Java types exist at runtime: Jackson builds a real `CreateProductRequest` record, a `String` field can only hold a string, and a missing required constructor parameter cannot be ignored. TypeScript's type system is more expressive (unions, mapped types, literal types), while Java's is simpler but enforced all the way down.

**When to choose Java and Spring Boot:**

- The team or employer already runs Java, which is common in banks, telecoms, insurance and large retailers.
- The service is long-running, under steady heavy load, and must be maintained by many developers for years.
- You need mature libraries for areas such as payments messaging (ISO 8583, ISO 20022), batch processing (Spring Batch), or the Kafka and Elasticsearch ecosystems, which are JVM-first.
- You want strict typing and refactoring tools that work across hundreds of thousands of lines.

**When another choice may fit better:** quick prototypes and small teams that already know TypeScript (NestJS shares types with a Next.js front end), machine learning and data work (Python with FastAPI), very small serverless functions where startup time and memory dominate (Node.js, Go, or Java only with native images), and code that must also run in a Flutter app (Dart).

> **Real-world example:** A food delivery app like **foodpanda** could easily use all four of your languages at once. The order and payment services could be Spring Boot, because they need strict transactions and long-term maintainability. The delivery-time prediction model could be Python with FastAPI, because the data science team trains it in Python (Volume 2). The restaurant dashboard could be Next.js and TypeScript, and the rider and customer apps could be Flutter and Dart. They talk through JSON over HTTP and events on Kafka, described by an OpenAPI or AsyncAPI contract. Knowing how each language models money, nulls and errors is what lets one engineer debug a bug that crosses all four.

> **Looking ahead:** **Spring AI** reached version 1.0 in May 2025. It gives Spring apps a `ChatClient` for LLM providers, embedding models, vector stores including PostgreSQL with pgvector, tool calling and support for the Model Context Protocol. Many companies with Java back ends will add the RAG and agent features from Volume 2, Chapters 7 and 8 inside their existing Spring services rather than through a separate Python service. Expect the ideas from Volume 2 to show up more and more in Java job descriptions, next to Spring Boot itself.

> **In one line:** Java is the strict, runtime-typed cousin of TypeScript, with Spring Boot playing the role of NestJS, Spring Data the role of Prisma, and virtual threads replacing `async`/`await` for scalable waiting.

## 53.10 Putting it all together: a wallet transfer API

### What we are building

A payments or banking app like **JazzCash**, **Easypaisa** or a bank's mobile app has one operation that must never go wrong: moving money from one account to another. This section builds a small wallet API around that operation. It reuses the Spring Boot setup from section 53.8 and adds three ideas from banking systems:

1. **Transfers in one database transaction, with row locks.** The debit, the credit and the ledger lines commit together or not at all, and two transfers from the same account cannot both spend the same rupees.
2. **A double-entry ledger.** Every transfer writes two ledger lines that add up to zero: minus the amount for the sender, plus the amount for the receiver. Money is never created or destroyed by code; it only moves. The sum of all balances is always zero, because customer money starts in the bank's own `SYSTEM` float account, which is allowed to be negative.
3. **Idempotency keys.** A phone on a weak mobile connection sends a transfer, the response is lost, and the app retries. The client sends the same `Idempotency-Key` header with both attempts, and the server moves the money only once, returning the original transfer to the retry.

| Method and path | Who | What it does |
|---|---|---|
| `POST /auth/token` | anyone | Log in, get a JWT (same as section 53.8) |
| `POST /api/accounts` | user | Open an account in PKR or USD |
| `GET /api/accounts` | user | List my accounts |
| `GET /api/accounts/{id}` | owner or admin | One account and its balance |
| `GET /api/accounts/{id}/entries` | owner or admin | The 50 newest ledger lines |
| `POST /api/transfers` | user | Move money; needs an `Idempotency-Key` header |

The project layout follows section 53.8, with `account` and `transfer` feature packages:

```text
wallet-api/src/main/java/pk/example/wallet/
├── WalletApplication.java
├── account/   Account, AccountType, AccountRepository, AccountController
├── transfer/  Transfer, LedgerEntry, repositories, WalletDtos,
│              TransferService, TransferController
├── common/    exceptions and GlobalExceptionHandler (from 53.8)
└── security/  SecurityConfig, AuthController, JwtProperties, WalletAuth
```

### The schema

```sql
-- src/main/resources/db/migration/V1__create_wallet.sql
CREATE TABLE accounts (
    id          UUID PRIMARY KEY,
    owner       VARCHAR(100)  NOT NULL,
    type        VARCHAR(10)   NOT NULL CHECK (type IN ('CUSTOMER', 'SYSTEM')),
    currency    VARCHAR(3)    NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    balance     NUMERIC(19,2) NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    -- The database itself refuses a negative customer balance, whatever the code does.
    CONSTRAINT customer_balance_not_negative CHECK (type = 'SYSTEM' OR balance >= 0)
);
CREATE INDEX idx_accounts_owner ON accounts (owner);

CREATE TABLE transfers (
    id               UUID PRIMARY KEY,
    idempotency_key  VARCHAR(100)  NOT NULL,
    requested_by     VARCHAR(100)  NOT NULL,
    from_account     UUID          NOT NULL REFERENCES accounts (id),
    to_account       UUID          NOT NULL REFERENCES accounts (id),
    amount           NUMERIC(19,2) NOT NULL CHECK (amount > 0),
    note             VARCHAR(140),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT different_accounts CHECK (from_account <> to_account),
    -- One key per user means one transfer, even if two requests race.
    CONSTRAINT uq_transfer_key UNIQUE (requested_by, idempotency_key)
);

CREATE TABLE ledger_entries (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transfer_id  UUID          NOT NULL REFERENCES transfers (id),
    account_id   UUID          NOT NULL REFERENCES accounts (id),
    amount       NUMERIC(19,2) NOT NULL CHECK (amount <> 0),
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX idx_entries_account ON ledger_entries (account_id, id DESC);

-- The bank's float account. Customer money enters the system from here.
INSERT INTO accounts (id, owner, type, currency, balance)
VALUES ('00000000-0000-0000-0000-000000000001', 'system', 'SYSTEM', 'PKR', 0);
```

The rules live in three layers. The Java code checks them first and gives friendly errors. The `CHECK` and `UNIQUE` constraints are the last line of defence if the code has a bug or a request races another. The ledger table is **append-only**: the code never updates or deletes a ledger line, and a mistake is corrected with a new reversing transfer, the way accountants have worked for centuries.

### The entities

```java
package pk.example.wallet.account;

public enum AccountType { CUSTOMER, SYSTEM }
```

```java
package pk.example.wallet.account;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import pk.example.wallet.common.TransferRejectedException;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String owner;                         // the username in the JWT "sub" claim

    @Enumerated(EnumType.STRING)                  // store "CUSTOMER", never the ordinal 0
    @Column(nullable = false, length = 10)
    private AccountType type;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal balance = BigDecimal.ZERO.setScale(2);

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Account() {}

    public Account(String owner, AccountType type, String currency) {
        this.owner = owner;
        this.type = type;
        this.currency = currency;
    }

    public void debit(BigDecimal amount) {
        BigDecimal after = balance.subtract(amount);
        // Only the bank's own SYSTEM account may go below zero.
        if (type == AccountType.CUSTOMER && after.signum() < 0) {
            throw new TransferRejectedException("Insufficient funds");
        }
        balance = after;
    }

    public void credit(BigDecimal amount) {
        balance = balance.add(amount);
    }

    public UUID getId() { return id; }
    public String getOwner() { return owner; }
    public AccountType getType() { return type; }
    public String getCurrency() { return currency; }
    public BigDecimal getBalance() { return balance; }
}
```

```java
package pk.example.wallet.transfer;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "transfers")
public class Transfer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Column(name = "requested_by", nullable = false, length = 100)
    private String requestedBy;

    @Column(name = "from_account", nullable = false)
    private UUID fromAccount;

    @Column(name = "to_account", nullable = false)
    private UUID toAccount;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(length = 140)
    private String note;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Transfer() {}

    public Transfer(String idempotencyKey, String requestedBy, UUID fromAccount,
                    UUID toAccount, BigDecimal amount, String note) {
        this.idempotencyKey = idempotencyKey;
        this.requestedBy = requestedBy;
        this.fromAccount = fromAccount;
        this.toAccount = toAccount;
        this.amount = amount;
        this.note = note;
    }

    // Is a retried request really the same request, or a key reused by mistake?
    public boolean sameRequestAs(UUID from, UUID to, BigDecimal amt, String note) {
        return fromAccount.equals(from) && toAccount.equals(to)
            && amount.compareTo(amt) == 0 && Objects.equals(this.note, note);
    }

    public UUID getId() { return id; }
    public UUID getFromAccount() { return fromAccount; }
    public UUID getToAccount() { return toAccount; }
    public BigDecimal getAmount() { return amount; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
```

```java
package pk.example.wallet.transfer;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

// One line in the ledger. Rows are only ever inserted, never updated or deleted.
@Entity
@Table(name = "ledger_entries")
public class LedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transfer_id", nullable = false)
    private UUID transferId;

    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;          // negative = money out (debit), positive = money in

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected LedgerEntry() {}

    public LedgerEntry(UUID transferId, UUID accountId, BigDecimal amount) {
        this.transferId = transferId;
        this.accountId = accountId;
        this.amount = amount;
    }

    public UUID getTransferId() { return transferId; }
    public BigDecimal getAmount() { return amount; }
    public Instant getCreatedAt() { return createdAt; }
}
```

`Transfer` and `LedgerEntry` store account ids as plain `UUID` columns instead of `@ManyToOne Account` associations. That keeps the entities simple and avoids lazy loading; the service already has the `Account` objects it needs.

### The repositories

```java
package pk.example.wallet.account;

import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    // Row lock: other transactions that want to change this row wait until we commit.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findByIdForUpdate(UUID id);

    List<Account> findByOwnerOrderByCreatedAt(String owner);

    @Query("select coalesce(sum(a.balance), 0) from Account a")
    BigDecimal totalOfAllBalances();               // always 0 in a double-entry ledger
}
```

```java
package pk.example.wallet.transfer;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransferRepository extends JpaRepository<Transfer, UUID> {
    Optional<Transfer> findByRequestedByAndIdempotencyKey(String requestedBy, String key);
}
```

```java
package pk.example.wallet.transfer;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

    List<LedgerEntry> findTop50ByAccountIdOrderByIdDesc(UUID accountId);

    @Query("select coalesce(sum(e.amount), 0) from LedgerEntry e where e.accountId = :accountId")
    BigDecimal sumForAccount(UUID accountId);
}
```

`@Lock(LockModeType.PESSIMISTIC_WRITE)` makes Hibernate add a row lock clause to the `SELECT`, `FOR UPDATE` or the slightly weaker `FOR NO KEY UPDATE` on PostgreSQL, which blocks other writers in the same way (Chapter 29).

> **Difference:** **pessimistic vs optimistic locking for balances.** The product catalogue in section 53.8 used **optimistic** locking with `@Version`: no lock is taken, and a conflicting save fails and must be retried. That suits data that is rarely edited at the same moment. A popular wallet account, such as a merchant receiving hundreds of payments a minute, is changed constantly, so optimistic locking would fail and retry again and again. **Pessimistic** locking with `SELECT ... FOR UPDATE` makes concurrent transfers on the same account queue up and run one after another, each one short. Use optimistic locking for low-contention edits and pessimistic row locks for hot counters such as balances, stock and seats.

### Requests and responses

```java
package pk.example.wallet.transfer;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import pk.example.wallet.account.Account;

public final class WalletDtos {
    private WalletDtos() {}

    public record OpenAccountRequest(@NotNull @Pattern(regexp = "PKR|USD") String currency) {}

    public record TransferRequest(
        @NotNull UUID fromAccount,
        @NotNull UUID toAccount,
        @NotNull @DecimalMin("0.01") @Digits(integer = 15, fraction = 2) BigDecimal amount,
        @Size(max = 140) String note) {}

    public record AccountResponse(UUID id, String owner, String currency, BigDecimal balance) {
        public static AccountResponse from(Account a) {
            return new AccountResponse(a.getId(), a.getOwner(), a.getCurrency(), a.getBalance());
        }
    }

    public record TransferResponse(UUID id, UUID fromAccount, UUID toAccount,
                                   BigDecimal amount, String note, Instant createdAt) {
        public static TransferResponse from(Transfer t) {
            return new TransferResponse(t.getId(), t.getFromAccount(), t.getToAccount(),
                t.getAmount(), t.getNote(), t.getCreatedAt());
        }
    }

    public record EntryResponse(UUID transferId, BigDecimal amount, Instant at) {
        public static EntryResponse from(LedgerEntry e) {
            return new EntryResponse(e.getTransferId(), e.getAmount(), e.getCreatedAt());
        }
    }

    // What the service returns: the transfer, plus whether it was a replay of an old request.
    public record TransferOutcome(TransferResponse transfer, boolean replayed) {}
}
```

`@Digits(integer = 15, fraction = 2)` rejects `0.001` before it reaches the database, where `NUMERIC(19,2)` would otherwise round it silently to `0.00`.

### The transfer service

This is the heart of the chapter. Read the numbered comments in order.

```java
package pk.example.wallet.transfer;

import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pk.example.wallet.account.Account;
import pk.example.wallet.account.AccountRepository;
import pk.example.wallet.common.ForbiddenException;
import pk.example.wallet.common.NotFoundException;
import pk.example.wallet.common.TransferRejectedException;
import pk.example.wallet.transfer.WalletDtos.*;

@Service
public class TransferService {

    private final AccountRepository accounts;
    private final TransferRepository transfers;
    private final LedgerEntryRepository entries;

    public TransferService(AccountRepository accounts, TransferRepository transfers,
                           LedgerEntryRepository entries) {
        this.accounts = accounts;
        this.transfers = transfers;
        this.entries = entries;
    }

    @Transactional   // everything below commits together or not at all
    public TransferOutcome transfer(String user, boolean admin, String key, TransferRequest req) {
        if (req.fromAccount().equals(req.toAccount())) {
            throw new TransferRejectedException("Cannot transfer to the same account");
        }

        // 1. Lock both rows, always in the same order (smaller id first). Two opposite
        //    transfers, A to B and B to A, then queue up instead of deadlocking.
        UUID firstId = req.fromAccount().compareTo(req.toAccount()) < 0
            ? req.fromAccount() : req.toAccount();
        UUID secondId = firstId.equals(req.fromAccount()) ? req.toAccount() : req.fromAccount();
        Account first = lock(firstId);
        Account second = lock(secondId);
        Account from = first.getId().equals(req.fromAccount()) ? first : second;
        Account to = (from == first) ? second : first;

        // 2. Idempotency check, after the locks: a retry of the same request waits for
        //    the first attempt to commit, then finds its transfer here.
        Optional<Transfer> previous = transfers.findByRequestedByAndIdempotencyKey(user, key);
        if (previous.isPresent()) {
            Transfer t = previous.get();
            if (!t.sameRequestAs(req.fromAccount(), req.toAccount(), req.amount(), req.note())) {
                throw new TransferRejectedException(
                    "Idempotency-Key " + key + " was already used for a different transfer");
            }
            return new TransferOutcome(TransferResponse.from(t), true);
        }

        // 3. Business rules.
        if (!admin && !from.getOwner().equals(user)) {
            throw new ForbiddenException("You can only send money from your own accounts");
        }
        if (!from.getCurrency().equals(to.getCurrency())) {
            throw new TransferRejectedException("Both accounts must use the same currency");
        }

        // 4. Move the money and write both sides of the ledger.
        from.debit(req.amount());                 // throws if a customer would go negative
        to.credit(req.amount());
        Transfer transfer = transfers.save(new Transfer(
            key, user, from.getId(), to.getId(), req.amount(), req.note()));
        entries.save(new LedgerEntry(transfer.getId(), from.getId(), req.amount().negate()));
        entries.save(new LedgerEntry(transfer.getId(), to.getId(), req.amount()));

        return new TransferOutcome(TransferResponse.from(transfer), false);
    }

    private Account lock(UUID id) {
        return accounts.findByIdForUpdate(id)
            .orElseThrow(() -> new NotFoundException("Account " + id + " not found"));
    }
}
```

Each step answers a specific failure:

- **Lock order.** If transfer 1 locks A then waits for B, while transfer 2 locks B then waits for A, both wait forever. PostgreSQL detects this **deadlock** and kills one of them after a second, which the user sees as an error. Locking in a fixed order (by id) makes the second transfer wait for the first instead.
- **Idempotency after the locks.** When the original request and its retry arrive almost together, the retry blocks on the row lock. In PostgreSQL's default READ COMMITTED isolation, each new statement sees data committed before it started, so once the first transaction commits and releases the lock, the retry's lookup finds the committed transfer and returns it.
- **Key reuse check.** A client bug that reuses one key for a different payment gets a clear 422 error instead of a silent success that never moved the new amount.
- **The `UNIQUE` constraint as a backstop.** Two requests with the same key but *different* accounts do not share a lock, so both could pass the lookup. The second insert then violates `uq_transfer_key`, the whole transaction rolls back, and the handler answers 409 so the client retries and gets the stored result.
- **Rollback on any exception.** `debit` throws `TransferRejectedException`, an unchecked exception, so Spring rolls back. Nothing is half-written.

Two more exceptions and three handlers join the `GlobalExceptionHandler` from section 53.8:

```java
package pk.example.wallet.common;

// A business rule said no: insufficient funds, currency mismatch, same account, ...
public class TransferRejectedException extends RuntimeException {
    public TransferRejectedException(String message) { super(message); }
}
```

```java
// ForbiddenException has the same shape. Added inside GlobalExceptionHandler,
// with import org.springframework.dao.DataIntegrityViolationException:

    @ExceptionHandler(TransferRejectedException.class)
    ProblemDetail rejected(TransferRejectedException ex) {
        return problem(HttpStatus.UNPROCESSABLE_CONTENT, "Transfer rejected", ex.getMessage());
    }

    @ExceptionHandler(ForbiddenException.class)
    ProblemDetail forbidden(ForbiddenException ex) {
        return problem(HttpStatus.FORBIDDEN, "Forbidden", ex.getMessage());
    }

    // A UNIQUE or CHECK constraint fired, for example two requests racing with one key.
    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail constraint(DataIntegrityViolationException ex) {
        return problem(HttpStatus.CONFLICT, "Conflict",
            "The request conflicts with another one. Retry with the same Idempotency-Key.");
    }
```

`HttpStatus.UNPROCESSABLE_CONTENT` is the Spring Framework 7 name for status 422; on Spring Boot 3 use `UNPROCESSABLE_ENTITY`.

### The controllers

```java
package pk.example.wallet.transfer;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import pk.example.wallet.security.WalletAuth;
import pk.example.wallet.transfer.WalletDtos.*;

@RestController
@RequestMapping("/api/transfers")
public class TransferController {

    private final TransferService service;

    public TransferController(TransferService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<TransferResponse> transfer(
            // The client makes one key per payment (usually a UUID) and resends it on retry.
            @RequestHeader("Idempotency-Key") @Pattern(regexp = "[A-Za-z0-9-]{8,100}") String key,
            @Valid @RequestBody TransferRequest request,
            JwtAuthenticationToken auth) {
        TransferOutcome outcome =
            service.transfer(auth.getName(), WalletAuth.isAdmin(auth), key, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .header("Idempotent-Replayed", String.valueOf(outcome.replayed()))
            .body(outcome.transfer());
    }
}
```

A missing `Idempotency-Key` header gives a 400 from Spring automatically. The `@Pattern` on the header is checked by Spring MVC's built-in **method validation** (Spring Framework 6.1 and later), which also answers 400. The `Idempotent-Replayed` header tells the client whether this response is a replay, which helps support staff and logs, and the body is identical either way.

```java
package pk.example.wallet.security;

import org.springframework.security.core.Authentication;

public final class WalletAuth {
    private WalletAuth() {}

    public static boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("SCOPE_wallet:admin"));
    }
}
```

```java
package pk.example.wallet.account;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import pk.example.wallet.common.NotFoundException;
import pk.example.wallet.security.WalletAuth;
import pk.example.wallet.transfer.LedgerEntryRepository;
import pk.example.wallet.transfer.WalletDtos.*;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountRepository accounts;
    private final LedgerEntryRepository entries;

    public AccountController(AccountRepository accounts, LedgerEntryRepository entries) {
        this.accounts = accounts;
        this.entries = entries;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse open(@Valid @RequestBody OpenAccountRequest req,
                                JwtAuthenticationToken auth) {
        var account = new Account(auth.getName(), AccountType.CUSTOMER, req.currency());
        return AccountResponse.from(accounts.save(account));
    }

    @GetMapping
    public List<AccountResponse> mine(JwtAuthenticationToken auth) {
        return accounts.findByOwnerOrderByCreatedAt(auth.getName()).stream()
            .map(AccountResponse::from).toList();
    }

    @GetMapping("/{id}")
    public AccountResponse one(@PathVariable UUID id, JwtAuthenticationToken auth) {
        return AccountResponse.from(visible(id, auth));
    }

    @GetMapping("/{id}/entries")       // the account statement, newest first
    @Transactional(readOnly = true)
    public List<EntryResponse> statement(@PathVariable UUID id, JwtAuthenticationToken auth) {
        visible(id, auth);
        return entries.findTop50ByAccountIdOrderByIdDesc(id).stream()
            .map(EntryResponse::from).toList();
    }

    // Someone else's account answers 404, not 403, so ids cannot be probed.
    private Account visible(UUID id, JwtAuthenticationToken auth) {
        return accounts.findById(id)
            .filter(a -> a.getOwner().equals(auth.getName()) || WalletAuth.isAdmin(auth))
            .orElseThrow(() -> new NotFoundException("Account " + id + " not found"));
    }
}
```

The ownership checks protect against **IDOR** (insecure direct object reference), number one in the OWASP API Security Top 10 as "Broken Object Level Authorization" (Chapter 24). A valid token proves who the caller is. It does not prove that the account id in the URL belongs to them, so every endpoint that takes an id must check ownership.

### Security changes

`SecurityConfig`, `JwtProperties` and `AuthController` are copied from section 53.8. Only the rule list and the demo users change:

```java
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/auth/token").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/api/**").hasAuthority("SCOPE_wallet:user")
                .anyRequest().authenticated())
```

```java
    // Demo users kept in memory. A real wallet loads users from its users table.
    @Bean
    UserDetailsService users(PasswordEncoder encoder,
                             @Value("${app.demo-password}") String demoPassword) {
        String hash = encoder.encode(demoPassword);
        return new InMemoryUserDetailsManager(
            User.withUsername("ayesha").password(hash).authorities("wallet:user").build(),
            User.withUsername("bilal").password(hash).authorities("wallet:user").build(),
            User.withUsername("admin").password(hash)
                .authorities("wallet:user", "wallet:admin").build());
    }
```

In `application.yaml`, replace `admin-password: ${ADMIN_PASSWORD}` with `demo-password: ${DEMO_PASSWORD}`, and set the issuer to `wallet-api`.

### The flow of a retried transfer

```text
 Phone (weak signal)           wallet-api                    PostgreSQL
   │ POST /api/transfers          │                               │
   │ Idempotency-Key: 7f3c...     │ BEGIN; lock A, lock B ──────► │
   │ ─────────────────────────►   │ no transfer with key 7f3c     │
   │                              │ debit, credit, 3 INSERTs      │
   │      response lost  ✗ ◄──────│ COMMIT ─────────────────────► │
   │                              │                               │
   │ retry, same key 7f3c...      │ BEGIN; lock A, lock B ──────► │
   │ ─────────────────────────►   │ transfer 7f3c exists, same    │
   │                              │ request → return it, no debit │
   │ ◄──── 201, Replayed: true ── │ COMMIT ─────────────────────► │
```

### Testing the money rules

The integration test runs against real PostgreSQL in Testcontainers. It proves the four promises of the API: a retry moves money once, a user cannot spend someone else's money, bad input is refused, and fifty parallel transfers never overspend, deadlock or break the ledger.

```java
package pk.example.wallet.transfer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import pk.example.wallet.TestcontainersConfiguration;
import pk.example.wallet.account.*;
import pk.example.wallet.common.TransferRejectedException;
import pk.example.wallet.transfer.WalletDtos.TransferRequest;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class TransferIT {

    static final UUID FLOAT = UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired LedgerEntryRepository entries;
    @Autowired TransferService service;

    static RequestPostProcessor user(String name) {
        return jwt().jwt(j -> j.subject(name))
            .authorities(new SimpleGrantedAuthority("SCOPE_wallet:user"));
    }

    UUID openFunded(String owner, String amount) {
        UUID id = accounts.save(new Account(owner, AccountType.CUSTOMER, "PKR")).getId();
        service.transfer("admin", true, "fund-" + UUID.randomUUID(),
            new TransferRequest(FLOAT, id, new BigDecimal(amount), "opening deposit"));
        return id;
    }

    static String body(UUID from, UUID to, String amount) {
        return """
            {"fromAccount":"%s","toAccount":"%s","amount":"%s","note":"rent"}
            """.formatted(from, to, amount);
    }

    @Test
    void retryWithTheSameKeyMovesMoneyOnlyOnce() throws Exception {
        UUID ayesha = openFunded("ayesha", "1000.00");
        UUID bilal = accounts.save(new Account("bilal", AccountType.CUSTOMER, "PKR")).getId();
        String key = UUID.randomUUID().toString();

        for (String replayed : new String[] {"false", "true"}) {    // first call, then a retry
            mvc.perform(post("/api/transfers").with(user("ayesha"))
                    .header("Idempotency-Key", key)
                    .contentType(MediaType.APPLICATION_JSON).content(body(ayesha, bilal, "250.00")))
                .andExpect(status().isCreated())
                .andExpect(header().string("Idempotent-Replayed", replayed));
        }
        assertThat(accounts.findById(ayesha).orElseThrow().getBalance()).isEqualByComparingTo("750.00");
        assertThat(accounts.findById(bilal).orElseThrow().getBalance()).isEqualByComparingTo("250.00");

        // Same key, different amount: refused instead of silently returning the old result.
        mvc.perform(post("/api/transfers").with(user("ayesha"))
                .header("Idempotency-Key", key)
                .contentType(MediaType.APPLICATION_JSON).content(body(ayesha, bilal, "999.00")))
            .andExpect(status().isUnprocessableContent());
    }

    @Test
    void cannotSpendSomeoneElsesMoney() throws Exception {
        UUID ayesha = openFunded("ayesha", "500.00");
        UUID bilal = openFunded("bilal", "500.00");

        mvc.perform(post("/api/transfers").with(user("ayesha"))
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body(bilal, ayesha, "100.00")))
            .andExpect(status().isForbidden());

        mvc.perform(get("/api/accounts/{id}", bilal).with(user("ayesha")))
            .andExpect(status().isNotFound());
    }

    @Test
    void missingKeyAndBadAmountAreRejected() throws Exception {
        UUID ayesha = openFunded("ayesha", "100.00");
        UUID bilal = openFunded("bilal", "100.00");

        mvc.perform(post("/api/transfers").with(user("ayesha"))
                .contentType(MediaType.APPLICATION_JSON).content(body(ayesha, bilal, "10.00")))
            .andExpect(status().isBadRequest());
        mvc.perform(post("/api/transfers").with(user("ayesha"))
                .header("Idempotency-Key", "short")
                .contentType(MediaType.APPLICATION_JSON).content(body(ayesha, bilal, "10.00")))
            .andExpect(status().isBadRequest());
        mvc.perform(post("/api/transfers").with(user("ayesha"))
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body(ayesha, bilal, "0.001")))
            .andExpect(status().isBadRequest());
    }

    @Test
    void fiftyParallelTransfersNeverOverspend() throws Exception {
        UUID ayesha = openFunded("ayesha", "1000.00");
        UUID bilal = openFunded("bilal", "0.01");
        var ok = new AtomicInteger();
        var rejected = new AtomicInteger();

        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 50; i++) {
                // Half go A to B and half B to A, to prove the lock order prevents deadlocks.
                boolean forward = i % 2 == 0;
                pool.submit(() -> {
                    try {
                        service.transfer(forward ? "ayesha" : "bilal", false,
                            UUID.randomUUID().toString(),
                            forward ? new TransferRequest(ayesha, bilal, new BigDecimal("30.00"), null)
                                    : new TransferRequest(bilal, ayesha, new BigDecimal("0.01"), null));
                        ok.incrementAndGet();
                    } catch (TransferRejectedException e) {
                        rejected.incrementAndGet();
                    }
                });
            }
        }

        assertThat(ok.get() + rejected.get()).isEqualTo(50);
        BigDecimal a = accounts.findById(ayesha).orElseThrow().getBalance();
        BigDecimal b = accounts.findById(bilal).orElseThrow().getBalance();
        assertThat(a.add(b)).isEqualByComparingTo("1000.01");          // no money created or lost
        assertThat(a.signum()).isGreaterThanOrEqualTo(0);
        assertThat(b.signum()).isGreaterThanOrEqualTo(0);
        assertThat(entries.sumForAccount(ayesha)).isEqualByComparingTo(a); // ledger matches balance
        assertThat(entries.sumForAccount(bilal)).isEqualByComparingTo(b);
        assertThat(accounts.totalOfAllBalances()).isEqualByComparingTo("0"); // double entry
    }
}
```

```text
[INFO] Tests run: 4, Failures: 0, Errors: 0 -- in ...TransferIT
[INFO] BUILD SUCCESS
```

> **Try it:** Remove the lock ordering in `TransferService` (lock `from` first, then `to`) and run `./mvnw verify` a few times. Sooner or later the parallel test fails with a PostgreSQL deadlock error, `40P01`. Then change `findByIdForUpdate` to plain `findById` and watch the "never overspend" assertions break as lost updates appear. Seeing these failures yourself is the best way to remember why both fixes exist.

### Running the wallet

The `Dockerfile` is the one from section 53.8. In `compose.yaml`, rename the database to `wallet` and pass `DEMO_PASSWORD` instead of `ADMIN_PASSWORD`. Then fund Ayesha's account from the float as admin and send money to Bilal:

```bash
docker compose up -d --build
login() { curl -s -X POST localhost:8080/auth/token -H 'Content-Type: application/json' \
  -d '{"username":"'"$1"'","password":"'"$DEMO_PASSWORD"'"}' | jq -r .accessToken; }
ADMIN=$(login admin); AYESHA=$(login ayesha); BILAL=$(login bilal)

A=$(curl -s -X POST localhost:8080/api/accounts -H "Authorization: Bearer $AYESHA" \
  -H 'Content-Type: application/json' -d '{"currency":"PKR"}' | jq -r .id)
B=$(curl -s -X POST localhost:8080/api/accounts -H "Authorization: Bearer $BILAL" \
  -H 'Content-Type: application/json' -d '{"currency":"PKR"}' | jq -r .id)

# Admin funds Ayesha from the float account
curl -s -X POST localhost:8080/api/transfers -H "Authorization: Bearer $ADMIN" \
  -H "Idempotency-Key: $(uuidgen)" -H 'Content-Type: application/json' \
  -d '{"fromAccount":"00000000-0000-0000-0000-000000000001","toAccount":"'"$A"'","amount":"5000.00"}'

# Ayesha pays Bilal; run this twice with the same KEY and check the balance
KEY=$(uuidgen)
curl -s -i -X POST localhost:8080/api/transfers -H "Authorization: Bearer $AYESHA" \
  -H "Idempotency-Key: $KEY" -H 'Content-Type: application/json' \
  -d '{"fromAccount":"'"$A"'","toAccount":"'"$B"'","amount":"1200.00","note":"rent share"}'

curl -s localhost:8080/api/accounts/$A/entries -H "Authorization: Bearer $AYESHA"
```

> **Real-world example:** In a payments app like **JazzCash** or **Easypaisa**, many customers send money from phones on slow or patchy mobile data. A request can reach the server and succeed while the response is lost, and the app, or an impatient user tapping "Send" again, retries. Without idempotency keys, each retry is a new payment and the customer is charged twice. A wallet built like this one could generate the key on the phone when the user confirms the payment, store it with the pending payment, and resend the same key on every retry, so the server returns the original result. The same idea protects card payments, bill payments and payouts to riders and sellers.

> **Warning:** This example is a teaching model, not a licensed banking system. A real one also needs strong customer authentication and device binding, per-user limits and fraud checks before the debit, audit logs of who did what, reconciliation against the bank's own statements, encryption of personal data, and regulatory reporting. Idempotency keys should also expire after a set period (Stripe documents 24 hours for its API), which a scheduled job can handle.

> **Looking ahead:** The next step for this wallet is to tell other services that money moved, for example to send an SMS, update a fraud model or refresh a dashboard. Writing to Kafka inside the transfer transaction has the dual write problem from Chapter 37. **Spring Modulith** (1.0 in 2023) helps here: it keeps a modular monolith's feature packages honest with architecture tests, and its event publication registry stores application events in the database in the same transaction, then delivers them afterwards, which is the outbox pattern. Expect many teams to start with a Spring Modulith "modular monolith" like this one and split out services only where load or team size demands it.

> **In one line:** A safe transfer API locks both accounts in a fixed order inside one transaction, checks the idempotency key after taking the locks, writes a balanced double-entry ledger, and backs every rule with a database constraint.

## Java cheat sheet

| Task | Java |
|---|---|
| Run a single file | `java Hello.java` |
| Variable with inferred type | `var total = 0L;` |
| Constant | `static final int MAX = 100;` |
| String formatting | `"Rs %,.2f".formatted(amount)` |
| Multi-line string | `"""` text block `"""` |
| Compare strings | `a.equals(b)`, `Objects.equals(a, b)` |
| Money | `new BigDecimal("10.50")`, `setScale(2, RoundingMode.HALF_EVEN)`, `compareTo` |
| Immutable list / map | `List.of(1, 2)`, `Map.of("k", 1)` |
| Growable list | `new ArrayList<>()` |
| Default from map | `map.getOrDefault(key, 0)`, `map.merge(key, 1, Integer::sum)` |
| Stream pipeline | `list.stream().filter(...).map(...).toList()` |
| Group and sum | `Collectors.groupingBy(X::k, Collectors.summingLong(X::v))` |
| Lambda / method ref | `x -> x * 2`, `String::length` |
| Data class | `record Point(int x, int y) {}` |
| Validate in a record | compact constructor `Point { if (x < 0) throw ...; }` |
| Closed set of shapes | `sealed interface R permits A, B {}` |
| Pattern switch | `switch (r) { case A(var id) -> ...; case B b -> ...; }` |
| Maybe a value | `Optional.ofNullable(x).map(...).orElse(y)` |
| Clean up resources | `try (var in = Files.newBufferedReader(p)) { ... }` |
| Virtual threads | `try (var ex = Executors.newVirtualThreadPerTaskExecutor()) { ex.submit(...); }` |
| Atomic counter | `new AtomicLong().incrementAndGet()` |
| Build and test | `./mvnw verify`, `./gradlew build` |

| Spring Boot | Meaning |
|---|---|
| `@SpringBootApplication` | Entry point: configuration, auto-configuration, component scan |
| `@Service`, `@Component`, `@Repository` | A bean found by component scanning |
| `@Configuration` + `@Bean` | Create beans for classes you did not write |
| `@ConfigurationProperties(prefix = "app")` | Bind settings into a typed record |
| `@RestController`, `@RequestMapping` | JSON controller and base path |
| `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping` | Routes |
| `@PathVariable`, `@RequestParam`, `@RequestHeader`, `@RequestBody` | Read parts of the request |
| `@Valid` + `@NotBlank`, `@Size`, `@DecimalMin` | Validate the request body |
| `ResponseEntity.created(uri).body(x)` | 201 with a `Location` header |
| `@RestControllerAdvice` + `@ExceptionHandler` + `ProblemDetail` | Central error handling |
| `@Entity`, `@Id`, `@Column`, `@Version` | JPA mapping and optimistic locking |
| `interface X extends JpaRepository<E, ID>` | Generated repository |
| `@Query("select ...")`, `@Lock(PESSIMISTIC_WRITE)` | Custom JPQL, row lock |
| `@Transactional`, `@Transactional(readOnly = true)` | Transaction boundary |
| `SecurityFilterChain` + `oauth2ResourceServer(jwt)` | JWT-protected API |
| `@WebMvcTest`, `@SpringBootTest`, `@MockitoBean` | Slice test, full test, mock bean |
| `@ServiceConnection` on a container bean | Testcontainers database for tests |
| `spring.threads.virtual.enabled=true` | Virtual threads for requests |
| `spring.jpa.open-in-view=false`, `ddl-auto: validate` | Safe JPA defaults |
| `./mvnw spring-boot:run`, `./mvnw spring-boot:build-image` | Run locally, build an image |

## Chapter summary

- Java compiles to **bytecode** that the **JVM** runs and optimises with a **JIT** compiler. Install a **JDK** (Temurin, Corretto and others are all builds of OpenJDK), use the newest **LTS** release, and remember that a new Java version ships every six months.
- Java is statically typed with **primitives** and **reference types**. Compare objects with `equals`, never `==`. Use `BigDecimal` from strings, or whole minor units in a `long`, for money.
- Modern Java models data with **records**, **enums with behaviour**, **sealed interfaces** and **pattern-matching `switch`**, which together give exhaustive, compiler-checked handling of every case.
- Use **unchecked exceptions** for business errors and handle them centrally. Keep `null` out of APIs with `Optional` return values, early checks and nullness annotations. The **garbage collector** manages the heap; leaks come from references you keep by accident.
- **Virtual threads** (Java 21) make blocking code scale to huge numbers of concurrent tasks. Shared state still needs atomics, locks or, for real data, database transactions.
- **Maven** or **Gradle** builds the project from a standard layout with dependencies from **Maven Central**. Commit the wrapper. Test with **JUnit**, **AssertJ** and **Mockito**, naming unit tests `*Test` and integration tests `*IT`.
- **Spring Boot** wires beans through **constructor injection**, configures itself from the classpath and `application.yaml`, and runs as one executable JAR. Spring Boot 3 moved to Java 17 and `jakarta.*`; Spring Boot 4 brings Spring Framework 7, modular starters and Jackson 3.
- A Spring REST API uses `@RestController` routes, record DTOs with **Jakarta Validation**, **Spring Data JPA** repositories over **Flyway**-managed PostgreSQL, `@Transactional` services, `ProblemDetail` errors from a `@RestControllerAdvice`, and **Spring Security** as a JWT resource server.
- Test the web layer with `@WebMvcTest` and **MockMvc**, and the whole app with `@SpringBootTest` and **Testcontainers** against real PostgreSQL. Ship it with a multi-stage Docker image on a JRE base, running as a non-root user.
- Money transfers need one transaction, row locks taken in a fixed order, an **idempotency key** checked after the locks, a **double-entry ledger** and database constraints as the last line of defence.

## Key terms

| Term | Simple meaning |
|---|---|
| JVM | Java Virtual Machine: runs bytecode on any operating system |
| JDK / JRE | Developer kit with compiler and tools / runtime needed only to run apps |
| Bytecode | The portable instruction format that `javac` produces in `.class` files |
| JIT compiler | Turns frequently used bytecode into fast machine code while the app runs |
| LTS | Long-term support release, kept patched for years |
| Autoboxing | Automatic conversion between `int` and `Integer` and similar pairs |
| Record | A compact, immutable data class with generated accessors, `equals` and `hashCode` |
| Sealed interface | An interface that lists exactly which types may implement it |
| Pattern matching | Testing a value's shape and pulling out its parts in one step |
| Checked exception | An exception the compiler forces you to catch or declare |
| `Optional` | A wrapper that shows in the type that a value may be missing |
| Garbage collector | The JVM part that frees objects nothing refers to any more |
| Virtual thread | A cheap JVM-managed thread that frees its OS thread while waiting |
| Pinning | A virtual thread that cannot leave its carrier thread while blocked |
| Maven Central | The main public repository of Java libraries |
| Wrapper (`mvnw`) | A script that downloads and runs the project's exact build tool version |
| Bean | An object created and managed by the Spring container |
| Dependency injection | The container passes a class the objects it needs, usually through the constructor |
| Auto-configuration | Spring Boot creating sensible beans based on the classpath and properties |
| Starter | One dependency that brings a tested set of libraries for a feature |
| Profile | A named group of settings, such as `test` or `prod` |
| JPA / Hibernate | The Java persistence standard / the library that implements it |
| Entity | A class mapped to a database table |
| Dirty checking | Hibernate writing an `UPDATE` for changed fields of a managed entity at commit |
| Proxy | A generated object in front of a bean that adds transactions or security |
| Optimistic locking | Detecting conflicting updates with a version column instead of locks |
| Pessimistic locking | Locking rows with `SELECT ... FOR UPDATE` so others wait |
| ProblemDetail | Spring's class for RFC 9457 JSON error responses |
| Filter chain | The ordered Spring Security filters that run before every controller |
| Resource server | An API that accepts and validates access tokens |
| MockMvc | A tool that sends fake HTTP requests through Spring MVC in tests |
| Testcontainers | A library that runs real databases in Docker for tests |
| Idempotency key | A client-chosen id that makes a retried request take effect only once |
| Double-entry ledger | A record where every movement has equal and opposite lines that sum to zero |
| Deadlock | Two transactions each waiting for a lock the other holds |

## Exercises

1. Install a JDK with SDKMAN or the Temurin installer. Write `Hello.java` in classic form and as a Java 25 compact source file. Run both, then use `javap -c Hello` to look at the bytecode and find the call to `println`.
2. In `jshell`, compute 17% tax on Rs 1,499.99 three times: with `double`, with `BigDecimal` created from a `double`, and with `BigDecimal` created from a string with `HALF_EVEN` rounding. Explain each result.
3. Model a ride-hailing trip state as a sealed interface with records `Requested`, `DriverAssigned(driverId)`, `InProgress(startedAt)`, `Completed(fare)` and `Cancelled(reason)`. Write a pattern-matching `switch` that returns a message for the rider, then add a new state and note where the compiler complains.
4. Write a `Money` record with a compact constructor, `plus`, `minus` and `times(int)` methods and full JUnit tests, including a parameterised test with `@CsvSource`.
5. Using streams, take a list of 20 food delivery orders and produce: total revenue per restaurant, the three busiest hours, and the list of riders with more than five deliveries.
6. Run the virtual threads demo from section 53.6 with 10,000, 100,000 and 1,000,000 tasks. Then rewrite it with `Executors.newFixedThreadPool(200)` and compare the times. Explain the difference.
7. Create the shop API from section 53.8 with Spring Initializr. Add a `GET /api/products/low-stock?threshold=5` endpoint that uses `findLowStock`, protected by the `products:write` scope, with a `@WebMvcTest` for the 401, 403 and 200 cases.
8. Add a `categories` table and a `@ManyToOne Category` to `Product`. Write a list endpoint, turn on SQL logging, show the N+1 problem in the log, and fix it with `join fetch` or `@EntityGraph`.
9. Write a Testcontainers test that loads the same product in two transactions, changes the price in both and saves both. Show that the second save produces a 409 through `ObjectOptimisticLockingFailureException`.
10. Replace the self-issued tokens in the shop API with Keycloak running in Docker: create a realm and client, set `issuer-uri`, and map a Keycloak role to `products:write`.
11. Build the wallet API from section 53.10 and add `GET /api/transfers/{id}` that only the sender, the receiver or an admin may see. Write tests for all three and for a stranger.
12. Add a daily transfer limit of Rs 50,000 per customer to the wallet. Decide where the check must happen so that two parallel transfers cannot both pass it, implement it, and prove it with a parallel test.
13. Add a scheduled job with `@Scheduled` that deletes idempotency records older than 24 hours, or marks them expired. Explain what a client sees if it retries after that period, and how you would document it.
14. Build both APIs with `docker compose up --build`, check memory use with `docker stats`, then try `-XX:+UseZGC` and an AOT cache or a GraalVM native image, and record the startup time and memory for each.

## Interview questions

> **Interview:** What is the difference between the JDK, the JRE and the JVM, and why does Java need a warm-up period?

The JVM is the virtual machine that loads, verifies and runs bytecode and manages memory with a garbage collector. The JRE is the JVM plus the standard class library, which is enough to run applications, and the JDK adds the developer tools such as `javac`, `jshell`, `jar` and `jlink`. The JVM starts by interpreting bytecode and profiles which methods run often, then the JIT compiler turns those hot methods into optimised machine code using what it learned at runtime. So the first seconds or first few thousand requests are slower, and then the service runs at full speed. For long-running servers this is a good trade, and techniques such as AOT caches from Project Leyden or GraalVM native images reduce the warm-up when fast startup matters.

> **Interview:** Why should you not compare strings with `==` in Java, and what is the contract between `equals` and `hashCode`?

For objects, `==` compares references, meaning whether both variables point to the same object, not whether the contents are equal. Literal strings are often shared by the compiler, so `==` can appear to work in tests and then fail for strings built at runtime, such as values from a request. `equals` compares contents, and `Objects.equals` also handles `null`. The contract says that if two objects are equal by `equals`, they must return the same `hashCode`, because `HashMap` and `HashSet` first use the hash to find a bucket and only then call `equals`. Breaking it makes lookups miss entries that are present. Records generate both methods correctly from their components, which is one reason to use them for value objects.

> **Interview:** What are virtual threads, and when do they not help?

Virtual threads are lightweight threads managed by the JVM instead of the operating system. When a virtual thread blocks on I/O, the JVM unmounts it from its carrier platform thread and runs another virtual thread there, so millions can exist and a server can handle huge numbers of concurrent requests with simple blocking code. They do not make CPU-bound work faster, because the number of cores is still the limit, so a pool sized to the cores is still right for hashing or image processing. They also do not remove limits elsewhere: if the database pool has 20 connections, only 20 requests can query at once, and the rest wait. On Java 21, blocking inside `synchronized` could pin the carrier thread, which Java 24 fixed, so I would run a recent JDK and keep thread dumps and load tests ready when adopting them.

> **Interview:** Explain dependency injection in Spring. Why is constructor injection preferred?

Spring's container creates the application's objects, called beans, and passes each one the beans it depends on, instead of each class creating its own collaborators with `new`. Classes then depend on types, often interfaces, and can be tested with fakes or mocks, and configuration such as which payment gateway to use lives in one place. With constructor injection the dependencies are `final` fields set once, the object can never exist half-built, a unit test can call the constructor directly without Spring, and a long constructor clearly shows that a class does too much. Field injection hides dependencies, prevents `final` fields and needs reflection in tests, so I only use constructor injection in new code.

> **Interview:** How does `@Transactional` work, and what are the common traps?

Spring wraps the bean in a proxy. When a caller invokes a `@Transactional` method through the proxy, it opens a transaction, calls the real method, and commits on return or rolls back if an unchecked exception escapes. The first trap is self-invocation: calling another `@Transactional` method on `this` bypasses the proxy, so its settings are ignored, and annotations on private methods have no effect either. The second is that checked exceptions do not trigger a rollback by default, unless you set `rollbackFor`. The third is long transactions that call slow external services while holding locks and database connections. I keep transactions short, put them on public service methods, and do remote calls before or after the transaction, using an outbox for events.

> **Interview:** What is the N+1 query problem in JPA, and how do you fix it?

It happens when you load a list of N entities with one query and then access a lazy association on each, so Hibernate runs one more query per entity, N+1 in total. With 50 orders and their items, that is 51 round trips instead of one or two, and it grows with the data. I find it by logging SQL or counting statements in tests. I fix it with a fetch join in JPQL, an `@EntityGraph` on the repository method, or batch fetching so Hibernate loads the children in `IN` queries. For read-heavy endpoints I often query straight into a DTO projection with only the needed columns. I also keep `open-in-view` disabled so lazy loading cannot happen silently while JSON is written.

> **Interview:** How would you secure a Spring Boot REST API with JWTs?

I would configure it as an OAuth 2.0 resource server with a stateless `SecurityFilterChain`. Ideally the tokens come from a dedicated identity provider and the API only sets `issuer-uri`, so Spring fetches the public keys and validates the signature, expiry and issuer on every request. If the API signs its own tokens, I pin the algorithm, keep the secret or private key outside the code in an environment variable or secret store, and use short expiry times with refresh tokens. Route rules use scopes or roles, specific rules first, and data-level rules such as account ownership are checked in the service for every id, because a valid token does not mean the caller owns that record. CSRF protection can be disabled only because the token travels in the `Authorization` header and not in a cookie.

> **Interview:** How do you make a payment endpoint idempotent?

The client generates a unique key, usually a UUID, for each payment the user intends, and sends it in an `Idempotency-Key` header on the first attempt and every retry. The server stores the key with the result, scoped to the user, under a unique constraint. Inside the payment transaction, after locking the affected accounts, it looks the key up: if it exists with the same request parameters, it returns the stored result without moving money again; if the parameters differ, it rejects the request as a client error. If two requests with the same key race, the unique constraint makes one fail, and that client retries and gets the stored result. Keys expire after a documented period, and replies can mark replays with a header for debugging.

> **Interview:** Two transfers between the same two accounts run at the same time in opposite directions. What can go wrong and how do you prevent it?

Without locks, both transactions can read the same balances and write results that overwrite each other, a lost update that creates or destroys money, or both can pass an insufficient-funds check that only one should pass. With row locks taken in the order the request names the accounts, transfer A to B locks A and waits for B, while B to A locks B and waits for A, which is a deadlock. PostgreSQL then aborts one of them. I prevent both problems by locking the two account rows with `SELECT ... FOR UPDATE` in one fixed order, for example by account id, inside one transaction, doing the checks after the locks, and keeping the transaction short. A `CHECK` constraint on the balance and a test that runs many parallel transfers in both directions give extra confidence.

> **Interview:** Why use Testcontainers instead of H2 for integration tests?

H2 is a different database that only imitates PostgreSQL, so tests against it can pass while production fails on SQL syntax, types such as `jsonb` or `NUMERIC` rounding, constraint behaviour, locking or migration scripts. Testcontainers starts the same PostgreSQL version as production in Docker, Flyway runs the real migrations, and with Spring Boot's `@ServiceConnection` the app connects without extra configuration. The cost is a few seconds of startup and the need for Docker in CI, which I reduce by reusing one container per test run through Spring's context cache. I still keep most tests as fast unit or slice tests and use container tests for repositories, transactions, concurrency and end-to-end flows.
