# Chapter 68: Rust: Ownership, Tokio, Axum and Tauri

Every language you have used so far has a garbage collector. TypeScript in Node.js, Python and Dart all clean up memory for you while the program runs. That is comfortable, but it has a cost: the collector pauses your program from time to time, it uses extra memory, and it cannot stop two threads from changing the same data at the same moment. Languages without a collector, such as C and C++, are fast and predictable, but they trust the programmer to free every byte at exactly the right time. When that trust fails you get crashes, corrupted data and security holes. For decades, engineers had to choose between "safe but heavier" and "fast but dangerous".

Rust removes that choice. It has no garbage collector, yet the compiler proves before the program runs that memory is freed exactly once, that no reference outlives the data it points to, and that two threads never race on the same value. It does this with a small set of rules called **ownership** and **borrowing**. The rules feel strict for the first few weeks. After that, many developers find they write fewer bugs in Rust than in any other language, because whole families of mistakes simply do not compile.

In real work you will meet Rust in a few places: fast backend services and proxies, command-line tools, desktop apps built with **Tauri**, browser code compiled to **WebAssembly**, and the fast core of Python libraries such as Polars, Ruff, uv and pydantic-core. This chapter teaches Rust from your first `cargo new` to a production-style REST API with **Axum**, **SQLx** and PostgreSQL. It finishes with a wallet transfer service that cannot overdraw an account even under heavy parallel load.

**What you will learn in this chapter**

- Why Rust was created, who built it and what problem it solves
- Installing Rust with rustup, using Cargo, and the shape of a Rust project
- Variables, types, functions, control flow, strings and collections
- Ownership, moves, borrowing, slices and lifetimes: Rust's memory model
- Structs, enums, `match`, traits and generics
- Errors without exceptions: `Option`, `Result`, the `?` operator, thiserror and anyhow
- Smart pointers: `Box`, `Rc`, `RefCell`, `Arc`, `Mutex` and `RwLock`
- Threads, channels and the `Send` and `Sync` traits that prevent data races
- Async Rust with Tokio: tasks, channels, `join!`, `select!`, timeouts and `JoinSet`
- Modules, crates, workspaces, features and testing
- JSON with serde
- A REST API with Axum, SQLx and PostgreSQL, with migrations, error handling and tests
- Tauri desktop and mobile apps, Rust inside Python with PyO3, and Rust in the browser with WebAssembly
- How Rust compares with TypeScript, Python and Dart

> **Analogy:** Think of a value in Rust as a **car with one set of keys**. Whoever holds the keys is the **owner**. You can **give the keys away** (a move), and then you no longer have a car. You can let several friends **look at the car** at the same time (shared borrows), or you can let exactly **one friend drive it** (a mutable borrow), but never both at once, because nobody wants a passenger inspecting the engine while someone else drives. Every loan must end before the car is **scrapped**, and the car is scrapped automatically the moment its owner leaves (drop). Later in the chapter an office will share one car between many employees: that is `Arc`, and the locked key box that only one person can open at a time is `Mutex`. We will come back to this car many times.

## 68.1 The problem Rust solved and a short history

### Memory bugs and data races

A program stores data in memory. Some of that memory is on the **stack**, which is fast and is cleaned up automatically when a function returns. Larger or growing data, such as a list of orders, lives on the **heap**, and someone must decide when to give it back. There are three classic ways to do this:

| Approach | Languages | Strength | Weakness |
|---|---|---|---|
| Manual `malloc` / `free` | C, older C++ | Full control, no pauses | Use-after-free, double free, leaks, buffer overflows |
| Garbage collector | Java, Go, JavaScript, Python, Dart | Easy and safe | Pauses, extra memory, data races still possible |
| Ownership checked at compile time | Rust | Safe and no collector | Learning curve, longer compile times |

A **use-after-free** bug happens when code keeps a pointer to memory that has already been freed and then reads or writes through it. A **data race** happens when two threads access the same memory at the same time, at least one of them writes, and nothing orders the accesses. Both bugs are silent: the program may run fine for months and then corrupt data or hand an attacker control of the process.

> **The problem it solved:** In 2006 **Graydon Hoare**, a programmer at Mozilla, started Rust as a personal project. He has said that one trigger was the lift in his apartment building, which kept crashing because of software bugs. Mozilla began sponsoring the language in 2009 and announced it in 2010, because it needed a way to write a faster, parallel browser engine without the memory bugs that filled its C++ code. The research browser engine **Servo** was written in Rust to test the idea. After years of redesign, **Rust 1.0** was released on 15 May 2015 with a promise of stability: code that compiles on Rust 1.0 should keep compiling on later 1.x versions. In 2021 the independent **Rust Foundation** was formed, with members including AWS, Google, Huawei, Microsoft and Mozilla, to look after the project.

### What Rust gives you

- **Memory safety without a garbage collector.** The compiler's **borrow checker** enforces ownership rules, so safe Rust has no use-after-free, no double free and no dangling references.
- **Fearless concurrency.** The type system marks which values may move between threads. Code with a data race does not compile.
- **Zero-cost abstractions.** Iterators, generics and closures compile down to the same machine code you would write by hand.
- **No null, no exceptions.** Missing values use `Option`, and failures use `Result`. The compiler makes you handle both.
- **One official toolchain.** `rustup` installs the compiler, **Cargo** builds, tests and publishes, `rustfmt` formats, and **Clippy** lints.

### Editions and releases

A new stable Rust version comes out every six weeks. At the end of 2026 the stable compiler is version 1.100. Rust also has **editions**: 2015, 2018, 2021 and 2024. An edition is a set of small language changes that a crate opts into in `Cargo.toml`. Crates on different editions still work together, so the ecosystem never splits. New projects today use **edition 2024**, which became stable with Rust 1.85 in February 2025.

> **Note:** "Crate" is the Rust word for a package or a compiled unit of code. Packages are published on **crates.io**, the Rust equivalent of npm or PyPI.

> **From the past:** In November 2017 Mozilla shipped **Firefox Quantum** (Firefox 57). One of its biggest changes was **Stylo**, a new CSS style engine written in Rust and taken from the Servo project. Stylo works out the styles of a page on all CPU cores in parallel. Mozilla engineers had found parallel styling too risky to build in the old C++ code, because one missed lock could cause a crash or a security bug that only appeared on some machines. In Rust, the compiler rejected any code that shared data between threads unsafely, so the team could parallelise with confidence. Pages styled faster on multi-core machines. The lesson: compile-time safety is not only about fewer crashes. It lets a team attempt designs that would be too dangerous otherwise.

> **In one line:** Rust gives you the speed and control of C++ with compile-time guarantees against memory bugs and data races.

## 68.2 Installing Rust, the toolchain and the first program

### Installing with rustup

**rustup** is the official installer and version manager. It installs `rustc` (the compiler), `cargo` (the build tool and package manager), the standard library, `rustfmt` and `clippy`.

```bash
# Linux and macOS. On Windows, download rustup-init.exe from rustup.rs.
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Load Cargo's bin directory into the current shell (new shells do this automatically).
source "$HOME/.cargo/env"

rustc --version        # e.g. rustc 1.100.1
cargo --version
rustup update          # upgrade to the newest stable release later
rustup component add rust-analyzer clippy rustfmt
```

On Linux you also need a C linker. On Ubuntu, `sudo apt install build-essential` provides it. For your editor, install the **rust-analyzer** extension in VS Code. It gives you type hints, go-to-definition and inline errors as you type.

### Your first project

```bash
cargo new hello-rust      # creates a binary (application) project
cd hello-rust
cargo run                 # compiles and runs in debug mode
```

Cargo creates this layout:

```text
hello-rust/
├── Cargo.toml      the manifest: name, version, edition, dependencies
├── Cargo.lock      exact versions of every dependency (created on build)
├── .gitignore      ignores target/
├── src/
│   └── main.rs     the entry point of a binary crate
└── target/         build output (debug/ and release/), never commit it
```

`src/main.rs` contains:

```rust
fn main() {
    println!("Hello, world!");
}
```

`fn main()` is where the program starts. `println!` ends with `!` because it is a **macro**, code that writes code at compile time. Macros can take a variable number of arguments and check the format string at compile time, which a normal function cannot do.

### Cargo.toml field by field

```toml
[package]
name = "hello-rust"        # crate name; the binary will be called hello-rust
version = "0.1.0"          # semantic version of your package
edition = "2024"           # language edition for this crate
rust-version = "1.85"      # optional: minimum compiler version you support

[dependencies]
# added by `cargo add`, e.g. serde = { version = "1", features = ["derive"] }

[dev-dependencies]
# only used by tests, examples and benchmarks

[profile.release]
lto = true                 # link-time optimisation: smaller, faster binary
codegen-units = 1          # slower build, better optimisation
strip = true               # remove debug symbols from the release binary
```

A version such as `"1"` or `"0.8"` means "any compatible version": Cargo follows semantic versioning, so `"1"` allows 1.x but never 2.0, and `"0.8"` allows 0.8.x but not 0.9. **Cargo.lock** records the exact versions chosen. Commit it for applications so every build uses the same code, just like `package-lock.json`.

### The commands you will use every day

| Command | What it does |
|---|---|
| `cargo new name` / `cargo new --lib name` | Create a binary or library project |
| `cargo add serde --features derive` | Add a dependency to `Cargo.toml` |
| `cargo check` | Type-check without producing a binary (fastest feedback) |
| `cargo build` / `cargo build --release` | Debug build in `target/debug`, optimised build in `target/release` |
| `cargo run -- arg1` | Build and run, passing arguments after `--` |
| `cargo test` | Run unit, integration and documentation tests |
| `cargo fmt` | Format all code with rustfmt |
| `cargo clippy` | Run the linter, which catches hundreds of common mistakes |
| `cargo doc --open` | Build HTML documentation for your crate and its dependencies |
| `cargo update` | Update `Cargo.lock` to the newest compatible versions |
| `cargo install ripgrep` | Install a Rust command-line tool from crates.io |

> **Difference:** **Debug build vs release build.** `cargo build` compiles quickly with no optimisation and keeps checks such as integer overflow panics, which is right while you develop. `cargo build --release` takes longer, optimises heavily and can be ten or more times faster at run time. Never benchmark or deploy a debug build.

> **Tip:** Run `cargo check` while you write code and `cargo clippy` before every commit. Put `cargo fmt --check` and `cargo clippy -- -D warnings` in CI (Chapter 34, CI/CD with GitHub Actions) so the team never argues about style.

> **In one line:** rustup installs the toolchain, and Cargo creates, builds, tests, formats, lints and publishes every Rust project in the same way.

## 68.3 Syntax and types, control flow, functions and collections

### Variables, mutability and shadowing

```rust
fn main() {
    let city = "Lahore";        // immutable by default; type &str is inferred
    let mut orders = 0;         // `mut` allows the value to change
    orders += 3;

    let orders = orders * 2;    // shadowing: a NEW variable that reuses the name
    const MAX_RIDERS: u32 = 500; // constants need a type and are always immutable

    println!("{city}: {orders} orders, max {} riders", MAX_RIDERS);
}
```

Variables are **immutable by default**. You must write `mut` to change one. This makes it obvious which values move during a function. **Shadowing** with a second `let` creates a new variable, which is handy when converting a value, for example from a `String` read from input to a parsed number.

### Scalar and compound types

| Type | Meaning | Example |
|---|---|---|
| `i8`, `i16`, `i32`, `i64`, `i128` | Signed integers | `let t: i32 = -40;` |
| `u8`, `u16`, `u32`, `u64`, `u128` | Unsigned integers (no negatives) | `let age: u8 = 21;` |
| `isize`, `usize` | Pointer-sized integers; `usize` is used for indexes and lengths | `v.len()` returns `usize` |
| `f32`, `f64` | Floating-point numbers | `let lat = 31.5204_f64;` |
| `bool` | `true` or `false` | `let open = true;` |
| `char` | One Unicode scalar value, 4 bytes | `let c = 'ق';` |
| `(T, U)` | Tuple | `let p = (31.52, 74.35);` |
| `[T; N]` | Fixed-size array | `let days = [0u32; 7];` |
| `&[T]` | Slice: a view into part of an array or vector | `&days[1..3]` |

Rust never converts between number types silently. `let total: i64 = small_i32;` is an error. You write `i64::from(small_i32)` or `small_i32 as i64`. This stops whole classes of bugs, such as a 32-bit counter that overflows after two billion orders.

> **Warning:** In a debug build, integer overflow **panics** (stops the thread with an error). In a release build it wraps around silently, so `255u8 + 1` becomes `0`. For money and counters, use the explicit methods: `checked_add` returns `None` on overflow, `saturating_add` stops at the maximum, and `wrapping_add` wraps on purpose.

### Functions and expressions

```rust
// Parameters always need types. `-> u64` is the return type.
fn delivery_fee(distance_km: f64, is_peak: bool) -> u64 {
    let base = 80.0 + distance_km * 25.0;
    let fee = if is_peak { base * 1.5 } else { base }; // `if` is an expression
    fee.round() as u64 // no semicolon: this value is returned
}

fn main() {
    println!("fee: Rs {}", delivery_fee(4.2, true));
}
```

Almost everything in Rust is an **expression** that produces a value: `if`, `match` and blocks `{ ... }`. The last expression in a function body, written without a semicolon, is the return value. Adding a semicolon turns it into a statement whose value is `()`, the empty "unit" type, which is a common beginner error.

### Control flow

```rust
fn main() {
    // `loop` runs until `break`, and `break` can return a value.
    let mut attempts = 0;
    let code = loop {
        attempts += 1;
        if attempts == 3 { break 200; }
    };

    // `for` over an inclusive range and over a collection with indexes.
    for floor in 1..=3 { print!("{floor} "); }
    for (i, item) in ["naan", "daal", "lassi"].iter().enumerate() {
        println!("{i}: {item}");
    }

    // `while` and a labelled break that leaves two loops at once.
    let mut stock = 3;
    while stock > 0 { stock -= 1; }
    'search: for row in 0..10 {
        for col in 0..10 {
            if row * col == 42 { println!("found {row},{col}"); break 'search; }
        }
    }
    println!("code {code} after {attempts} attempts, stock {stock}");
}
```

### Strings

Rust has two main string types, and the difference matters everywhere.

```rust
fn shout(text: &str) -> String {
    text.to_uppercase() // returns a new, owned String
}

fn main() {
    let greeting: &str = "salaam";            // borrowed, fixed text (often in the binary)
    let mut name = String::from("Willaye");   // owned, growable, on the heap
    name.push_str(" Haider");

    let line = format!("{greeting}, {name}!"); // format! builds a new String
    println!("{}", shout(&line));              // &String coerces to &str

    let urdu = "سلام";
    println!("{} bytes, {} chars", urdu.len(), urdu.chars().count()); // 8 bytes, 4 chars
}
```

Strings in Rust are always valid **UTF-8**. `len()` counts bytes, not letters, and you cannot index a string with `name[0]`, because one Urdu letter takes two bytes and the result could cut a letter in half. Use `.chars()` to walk through characters.

> **Difference:** **`String` vs `&str`.** A `String` owns its text on the heap and can grow, like a `StringBuilder`. A `&str` is a borrowed view of text owned by someone else: a string literal, part of a `String`, or a whole `String`. Function parameters should usually take `&str`, because callers can pass either kind. Return a `String` when the function creates new text.

### Collections and iterators

```rust
use std::collections::{HashMap, HashSet};

fn main() {
    // Vec<T>: a growable array on the heap.
    let mut prices: Vec<u32> = vec![1200, 450, 3000, 800];
    prices.push(650);
    prices.sort();

    // Iterators are lazy. Nothing runs until a consumer like sum() or collect().
    let total: u32 = prices.iter().sum();
    let with_tax: Vec<u32> = prices.iter().map(|p| p * 117 / 100).collect();
    let expensive: Vec<&u32> = prices.iter().filter(|p| **p > 1000).collect();
    println!("{total} {with_tax:?} {expensive:?}");

    // HashMap<K, V>: count how often each medicine is searched.
    let mut searches: HashMap<String, u32> = HashMap::new();
    for term in ["panadol", "brufen", "panadol", "augmentin"] {
        *searches.entry(term.to_string()).or_insert(0) += 1;
    }
    if let Some(count) = searches.get("panadol") {
        println!("panadol searched {count} times");
    }

    // HashSet<T>: unique values.
    let cities: HashSet<&str> = ["Lahore", "Karachi", "Lahore"].into_iter().collect();
    println!("{} unique cities", cities.len()); // 2
}
```

`|p| p * 117 / 100` is a **closure**, an anonymous function like an arrow function in TypeScript. `{:?}` prints a value with its **Debug** format, which most standard types support. The `entry` API looks up a key once and inserts a default if it is missing, which avoids a second lookup.

> **Real-world example:** **Pillpoint**, the pharmacy stock search app, logs every search term. A small Rust tool could read a day's log file of millions of lines, count terms with a `HashMap`, and print the top 50 missing medicines in well under a second. The same job in a Python script might take much longer, and the Rust tool ships as one binary with no runtime to install on the server.

> **In one line:** Rust syntax looks like a mix of TypeScript and C, but variables are immutable by default, types never convert silently, and almost everything is an expression.

## 68.4 Ownership, borrowing and lifetimes: the memory model

This is the section that makes Rust different. Read it slowly, type every example, and read the compiler errors carefully. Rust's error messages are among the best of any language and usually tell you the fix.

> **The problem it solved:** C programmers free memory by hand and often get it wrong. Garbage-collected languages fix that, but the collector runs while your program runs and still allows data races between threads. Rust's designers took ideas from research languages and from good C++ practice, where an object's lifetime is tied to a scope (a pattern called RAII, "resource acquisition is initialisation"), and made the compiler enforce them. The result is that cleanup is decided at compile time, and it happens at a predictable moment with no collector at all.

### The three ownership rules

1. Each value has exactly one **owner**, a variable.
2. There can only be one owner at a time.
3. When the owner goes out of scope, the value is **dropped**: its memory and other resources are released.

```rust
fn main() {
    {
        let order_id = String::from("ORD-1001"); // order_id owns the heap text
        println!("{order_id}");
    } // scope ends: order_id is dropped and its heap memory is freed here
}
```

A `String` is three numbers on the stack (a pointer, a length and a capacity) that point to bytes on the heap:

```text
 stack (order_id)                 heap
 ┌──────────┬──────────┐          ┌───┬───┬───┬───┬───┬───┬───┬───┐
 │ ptr      │ ─────────┼────────► │ O │ R │ D │ - │ 1 │ 0 │ 0 │ 1 │
 │ len  = 8 │          │          └───┴───┴───┴───┴───┴───┴───┴───┘
 │ cap  = 8 │          │
 └──────────┴──────────┘
```

### Moves

Assigning a heap value to another variable, or passing it to a function, **moves** ownership. The old variable can no longer be used.

```rust
fn archive(order: String) {
    println!("archiving {order}");
} // `order` is dropped here

fn main() {
    let a = String::from("ORD-1001");
    let b = a;            // ownership moves from a to b; no copy of the heap bytes
    // println!("{a}");   // error[E0382]: borrow of moved value: `a`
    archive(b);           // ownership moves into the function
    // println!("{b}");   // also an error: b was moved into archive()
}
```

If both `a` and `b` owned the same bytes, both would try to free them at the end of `main`, a **double free**. Rust prevents that by making `a` invalid after the move. In car terms, you handed over the keys.

Small fixed-size types such as integers, floats, `bool`, `char` and tuples of them implement the **`Copy`** trait. They are copied instead of moved, because copying a few bytes on the stack is cheap and there is no heap memory to free twice.

```rust
fn main() {
    let x = 42;
    let y = x;               // i32 is Copy: x is still valid
    let s1 = String::from("kurta");
    let s2 = s1.clone();     // explicit deep copy of the heap data
    println!("{x} {y} {s1} {s2}");
}
```

> **Difference:** **Move vs Copy vs Clone.** A **move** transfers ownership and invalidates the old variable; it is the default for types that own heap memory, such as `String` and `Vec`. A **Copy** is an automatic bit-for-bit copy for small stack-only types such as `i32` and `bool`. A **Clone** is an explicit, possibly expensive duplicate that you ask for with `.clone()`. Seeing `.clone()` in a code review should make you ask "is this copy really needed?".

### Borrowing with references

Moving everything into functions would be tiring. Usually you **borrow** a value with a **reference**. A reference lets code use a value without taking ownership.

```rust
fn total_length(items: &[String]) -> usize {   // &: shared (read-only) borrow
    items.iter().map(|s| s.len()).sum()
}

fn add_item(items: &mut Vec<String>, item: &str) { // &mut: mutable (exclusive) borrow
    items.push(item.to_string());
}

fn main() {
    let mut cart = vec![String::from("kurta")];
    add_item(&mut cart, "dupatta");
    println!("{} chars in {:?}", total_length(&cart), cart); // cart is still ours
}
```

The **borrowing rules** are the heart of Rust:

1. At any moment you may have **either** any number of shared references `&T`, **or** exactly one mutable reference `&mut T`, but not both.
2. A reference must never outlive the value it points to.

The first rule is the "many people may look at the car, or one person may drive it" rule. It sounds strict, but it is exactly the rule that prevents a data race, and it also prevents a subtle single-threaded bug:

```rust
fn main() {
    let mut riders = vec![String::from("Ali")];
    let first = &riders[0];             // shared borrow of riders
    riders.push(String::from("Sara"));  // needs a mutable borrow
    println!("{first}");                // the shared borrow is still used here
}
```

```text
error[E0502]: cannot borrow `riders` as mutable because it is also
              borrowed as immutable
  |     let first = &riders[0];
  |                  ------ immutable borrow occurs here
  |     riders.push(String::from("Sara"));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
  |     println!("{first}");
  |                -------  immutable borrow later used here
```

Why does Rust care? `push` may need more space, so the vector may move all its elements to a new, bigger heap block and free the old one. `first` would then point at freed memory. In C++ this is a real, common bug called iterator invalidation. In Rust it does not compile. The fix is to finish using `first` before the push, or to clone the name.

The compiler is smart about where a borrow ends. Since Rust 2018, a borrow lasts only until its **last use**, not until the end of the block. This is called **non-lexical lifetimes**. If you move `println!("{first}")` above the `push`, the code compiles.

> **Difference:** **`&T` vs `&mut T`.** A shared reference `&T` lets many parts of the code read the value at the same time, and none of them may change it. A mutable reference `&mut T` gives one part of the code exclusive access to read and write. Think of `&T` as "many readers" and `&mut T` as "one writer". If you are used to Dart or TypeScript, where any reference can change an object, this is the biggest mental shift.

### Slices

A **slice** is a reference to a continuous part of a collection. `&str` is a string slice, and `&[T]` is a slice of a vector or array.

```rust
fn first_word(text: &str) -> &str {
    match text.find(' ') {
        Some(i) => &text[..i], // a view into the original text, no copy
        None => text,
    }
}

fn main() {
    let address = String::from("Gulberg III, Lahore");
    let speeds = [42.0, 55.5, 61.2, 38.9];
    let last_three: &[f64] = &speeds[1..];          // a slice of an array
    println!("{} {:?}", first_word(&address), last_three);
}
```

Prefer `&str` over `&String` and `&[T]` over `&Vec<T>` in parameters. They accept more kinds of input and say "I only need to read this".

### Lifetimes

A **lifetime** is the stretch of code during which a reference is valid. Most of the time the compiler works lifetimes out by itself. You only write them when a function returns a reference and the compiler cannot tell which input it came from.

```rust
// 'a is a lifetime parameter. It says: the returned reference lives
// no longer than the shorter of the two inputs.
fn longer<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}

fn main() {
    let city = String::from("Rawalpindi");
    let result;
    {
        let other = String::from("Multan");
        result = longer(&city, &other);
        println!("{result}"); // fine: both strings are alive here
    }
    // println!("{result}"); // error: `other` does not live long enough
}
```

Lifetime annotations do not change how long anything lives. They describe relationships so the compiler can check them. In car terms, they prove that every loan ends before the car is scrapped.

Structs that hold references also need a lifetime parameter, written `struct Excerpt<'a> { body: &'a str }`, which says the struct cannot outlive the text it borrows.

The special lifetime `'static` means "valid for the whole program". String literals are `&'static str`, because they are stored inside the binary.

> **Common mistake:** Trying to return a reference to a value created inside the function, such as `fn make() -> &str { let s = String::from("x"); &s }`. The `String` is dropped when the function returns, so the reference would dangle, and Rust refuses to compile it. Beginners then add lifetime annotations hoping to fix it, which never works. The fix is to return the owned value: `fn make() -> String`.

### Drop and RAII

When a value is dropped, Rust calls its **`Drop`** implementation if it has one. Files, sockets, database connections and lock guards all release their resource in `Drop`, so you cannot forget to close them.

```rust
struct DbConnection { name: String }

impl Drop for DbConnection {
    fn drop(&mut self) { println!("closing connection {}", self.name); }
}

fn main() {
    let _main = DbConnection { name: "primary".into() };
    {
        let _report = DbConnection { name: "reporting".into() };
    } // prints "closing connection reporting"
    println!("end of main");
} // prints "closing connection primary"
```

> **Key idea:** Ownership decides *when* memory and resources are freed, borrowing decides *who may use them* until then, and lifetimes prove that no reference outlives its owner. All three are checked at compile time and cost nothing at run time.

> **From the past:** In December 2022 Google's Android security team published a report on memory safety in **Android 13**. Memory-safety bugs had fallen from 76 percent of Android's vulnerabilities in 2019 to 35 percent in 2022. Google had not rewritten its old C and C++ code. Instead, most *new* native code was now written in memory-safe languages, and about a fifth of the new native code in Android 13 was Rust. Google also reported that no memory-safety vulnerabilities had been found in Android's Rust code up to that point. The lesson: most bugs live in new and recently changed code, so writing new components in a safer language pays off quickly, even when the old code stays as it is.

> **Common mistake:** Sprinkling `.clone()` everywhere to make borrow-checker errors go away. The code compiles, but it copies data on every call and hides a design problem. First ask whether the function could take `&T` instead of `T`, whether a borrow could end earlier, or whether the data should be shared with `Rc` or `Arc` (section 68.7). Clone only when you really need two independent copies.

> **In one line:** Every value has one owner, you may lend it to many readers or one writer, and the compiler proves every loan ends before the value is dropped.

## 68.5 Structs, enums, match, traits and generics

Rust has no classes and no inheritance. It models data with **structs** and **enums**, adds behaviour with `impl` blocks, and shares behaviour between types with **traits**. If you know Dart's abstract classes or TypeScript interfaces, traits will feel familiar.

### Structs and methods

```rust
#[derive(Debug, Clone, PartialEq)]       // ask the compiler to write these traits
struct Donor {
    name: String,
    blood_group: String,
    last_donation_day: u32,               // days since some fixed date
}

impl Donor {
    // Associated function (no self): used as a constructor, Donor::new(...)
    fn new(name: &str, blood_group: &str, last_donation_day: u32) -> Self {
        Self { name: name.to_string(), blood_group: blood_group.to_string(), last_donation_day }
    }

    // &self: read-only method
    fn can_donate(&self, today: u32) -> bool {
        today.saturating_sub(self.last_donation_day) >= 90
    }

    // &mut self: method that changes the struct
    fn record_donation(&mut self, today: u32) {
        self.last_donation_day = today;
    }

    // self: consumes the struct (takes ownership)
    fn into_name(self) -> String {
        self.name
    }
}

fn main() {
    let mut donor = Donor::new("Hamza", "O-", 10);
    println!("{:?} can donate: {}", donor, donor.can_donate(120));
    donor.record_donation(120);
    println!("can donate tomorrow: {}", donor.can_donate(121));
    let name = donor.into_name(); // donor cannot be used after this line
    println!("{name}");
}
```

The three kinds of `self` match the three ownership choices you already know: borrow to read, borrow to write, or take ownership.

> **Real-world example:** **BloodBridge** enforces a 90-day cooldown between donations. Putting `can_donate` on the `Donor` struct means every part of the code uses the same rule. Using `saturating_sub` instead of plain subtraction means a bad record with a future date gives zero days instead of an overflow panic.

A **tuple struct** has unnamed fields, and a one-field tuple struct is called a **newtype**: `struct Paisa(i64);` and `struct WalletId(i64);` are both an `i64` inside, but the compiler will not let you pass a `WalletId` where a `Paisa` is expected, so you cannot swap two arguments by mistake. You read the inner value with `.0`.

### Enums that carry data

Rust enums are much more powerful than enums in TypeScript or older Dart. Each variant can hold different data. They are called **algebraic data types** or **tagged unions**.

```rust
#[derive(Debug)]
enum OrderStatus {
    Placed,
    Accepted { rider_id: u32, eta_minutes: u16 },
    PickedUp { rider_id: u32 },
    Delivered,
    Cancelled(String), // the reason
}

impl OrderStatus {
    fn customer_message(&self) -> String {
        match self {
            OrderStatus::Placed => "Restaurant is confirming your order".to_string(),
            OrderStatus::Accepted { eta_minutes, .. } => format!("Rider assigned, about {eta_minutes} min"),
            OrderStatus::PickedUp { rider_id } => format!("Rider {rider_id} is on the way"),
            OrderStatus::Delivered => "Enjoy your meal!".to_string(),
            OrderStatus::Cancelled(reason) => format!("Cancelled: {reason}"),
        }
    }

    fn can_cancel(&self) -> bool {
        matches!(self, OrderStatus::Placed | OrderStatus::Accepted { .. })
    }
}

fn main() {
    let status = OrderStatus::Accepted { rider_id: 42, eta_minutes: 18 };
    println!("{} (cancel allowed: {})", status.customer_message(), status.can_cancel());
}
```

`match` must be **exhaustive**: if you add a new variant such as `Refunded` later, every `match` that does not handle it stops compiling. The compiler then shows you every place in the code that needs updating. `..` ignores the remaining fields.

> **Real-world example:** A food delivery app like **foodpanda** could model each order's lifecycle with an enum like `OrderStatus`. An "accepted" order without a rider then cannot exist, because the `Accepted` variant always carries a `rider_id`. With a TypeScript object of optional fields, nothing stops `status: "accepted", riderId: undefined` from reaching the database.

### Pattern matching shortcuts

```rust
fn rider_of(status: &OrderStatus) -> Option<u32> {
    // let-else: bind the pattern or leave the function early
    let OrderStatus::Accepted { rider_id, .. } = status else {
        return None;
    };
    Some(*rider_id)
}

fn speed_label(minutes: u32) -> &'static str {
    match minutes {
        0..=15 => "fast",          // ranges
        16..=40 => "normal",
        m if m > 120 => "lost?",   // a guard
        _ => "late",               // anything left
    }
}
```

`if let Some(id) = rider_of(&status) { ... }` handles one pattern and ignores the rest.

### Traits: shared behaviour

A **trait** lists methods that a type promises to provide. It can also give default implementations.

```rust
trait Notifier {
    fn channel(&self) -> &str;
    fn send(&self, to: &str, message: &str) -> Result<(), String>;

    // A default method that uses the required ones.
    fn send_all(&self, recipients: &[&str], message: &str) -> usize {
        recipients.iter().filter(|to| self.send(to, message).is_ok()).count()
    }
}

struct Sms { sender_id: String }
struct Push;

impl Notifier for Sms {
    fn channel(&self) -> &str { "sms" }
    fn send(&self, to: &str, message: &str) -> Result<(), String> {
        if !to.starts_with("03") { return Err(format!("bad number {to}")); }
        println!("[{}] SMS to {to}: {message}", self.sender_id);
        Ok(())
    }
}

impl Notifier for Push {
    fn channel(&self) -> &str { "push" }
    fn send(&self, to: &str, message: &str) -> Result<(), String> {
        println!("push to device {to}: {message}");
        Ok(())
    }
}

// Static dispatch: the compiler makes a separate copy for each N it is used with.
fn alert_donors<N: Notifier>(n: &N, donors: &[&str]) -> usize {
    n.send_all(donors, "O- blood needed at Jinnah Hospital")
}

fn main() {
    let sms = Sms { sender_id: "BLOODBR".into() };
    println!("sent {}", alert_donors(&sms, &["03001234567", "12345"]));

    // Dynamic dispatch: different types behind one trait, chosen at run time.
    let channels: Vec<Box<dyn Notifier>> = vec![Box::new(sms), Box::new(Push)];
    for c in &channels {
        println!("{} -> {:?}", c.channel(), c.send("03009876543", "test"));
    }
}
```

`N: Notifier` is a **trait bound**: "any type N that implements Notifier". The same bound can be written `fn alert_donors(n: &impl Notifier, ...)`, or with a `where` clause when the bounds get long. A `Box<dyn Notifier>` is a **trait object**: a pointer to some value plus a table of its methods, resolved at run time.

> **Difference:** **Generics (`impl Trait`) vs trait objects (`dyn Trait`).** With generics, the compiler generates specialised code for each concrete type, a process called **monomorphisation**. Calls are as fast as normal function calls and can be inlined, but the binary grows a little for each type. With `dyn Trait`, there is one copy of the code and each call goes through a pointer lookup at run time. Use generics by default. Use `dyn Trait` when you need a list of different types together, such as a `Vec` of notifiers, or plugins chosen at run time.

### Standard traits you will implement or derive

| Trait | What it gives | Usually |
|---|---|---|
| `Debug` | `{:?}` printing for developers | `#[derive(Debug)]` |
| `Clone`, `Copy` | `.clone()`, implicit copies | derive |
| `PartialEq`, `Eq` | `==` and `!=` | derive |
| `PartialOrd`, `Ord` | `<`, `>`, sorting | derive |
| `Hash` | Use as a `HashMap` key | derive |
| `Default` | `Type::default()` starting value | derive or write |
| `Display` | `{}` printing for users | write by hand |
| `From` / `Into` | Conversions between types | write by hand |
| `Iterator` | Use in `for` loops and with `map`, `filter` | write `next()` |
| `Drop` | Cleanup code | write by hand |

```rust
use std::fmt;

struct Paisa(i64);

impl fmt::Display for Paisa {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "Rs {}.{:02}", self.0 / 100, self.0 % 100)
    }
}

impl From<u32> for Paisa {
    fn from(rupees: u32) -> Self { Paisa(i64::from(rupees) * 100) }
}

fn main() {
    let price: Paisa = 3_499_u32.into(); // uses From<u32> through Into
    println!("{price}");              // Rs 3499.00
}
```

Generic types work the same way: `struct Page<T> { items: Vec<T>, page: u32 }` holds a page of any item type, and the standard library's `Vec<T>`, `Option<T>`, `Result<T, E>` and `HashMap<K, V>` are ordinary generic types written in Rust.

> **Difference:** **Rust traits vs TypeScript interfaces vs Dart abstract classes.** A TypeScript interface is checked by shape only and disappears at run time. A Dart abstract class can hold fields and is used with `implements` or `extends`. A Rust trait holds only behaviour, never fields, and you can implement your own trait for types you did not write, including `i32` or `String`. There is no inheritance: shared code goes in default methods or in generic functions.

> **In one line:** Structs hold data, enums hold one of several shapes of data, `match` handles every shape, and traits share behaviour without inheritance.

## 68.6 Errors and null safety: Option, Result and the ? operator

Rust has no `null` and no exceptions. A value that may be missing has type `Option<T>`, and an operation that may fail returns `Result<T, E>`. Both are plain enums from the standard library:

```rust
enum Option<T> { Some(T), None }
enum Result<T, E> { Ok(T), Err(E) }
```

> **The problem it solved:** In 2009 **Tony Hoare**, who added null references to the ALGOL W language in 1965, called them his "billion-dollar mistake", because of the crashes they had caused since. Exceptions have a related problem: a function's signature does not say what it can throw, so callers forget to handle failures. Rust borrowed the idea of option and result types from functional languages such as ML and Haskell. A function that can fail says so in its return type, and the compiler warns you if you ignore a `Result`.

### Option

```rust
fn find_rider(riders: &[(&str, bool)], name: &str) -> Option<usize> {
    riders.iter().position(|(n, _)| *n == name)
}

fn discount_percent(code: Option<&str>) -> u32 {
    code.map(|c| c.to_uppercase())     // Option<&str> -> Option<String>
        .filter(|c| c.starts_with("EID"))
        .map(|_| 20)
        .unwrap_or(0)                   // value to use if None
}

fn main() {
    let riders = [("Ali", true), ("Sara", false)];
    match find_rider(&riders, "Sara") {
        Some(i) => println!("Sara is rider #{i}, online: {}", riders[i].1),
        None => println!("no such rider"),
    }
    println!("{}% {}%", discount_percent(Some("eid2026")), discount_percent(None));
}
```

You cannot use an `Option<usize>` as a `usize` by accident. The compiler forces you to say what happens when the value is missing, which is exactly what Dart's null safety and TypeScript's `strictNullChecks` try to do, but with no escape hatch such as `!` that skips the check silently.

### Result and the ? operator

```rust
fn parse_quantity(input: &str) -> Result<u32, String> {
    let n: u32 = input.trim().parse().map_err(|e| format!("not a number: {e}"))?;
    if n == 0 { return Err("quantity must be at least 1".into()); }
    Ok(n)
}

fn main() {
    for raw in ["3", "zero", "0"] {
        match parse_quantity(raw) {
            Ok(n) => println!("ordering {n}"),
            Err(msg) => eprintln!("rejected {raw:?}: {msg}"),
        }
    }
}
```

The **`?` operator** means: "if this is `Ok(v)`, give me `v`; if it is `Err(e)`, return `Err(e)` from the current function now, converting `e` with `From` if needed." It replaces the pyramid of `if err != nil` checks you see in Go and the `try`/`catch` blocks of TypeScript. `?` also works on `Option` inside functions that return `Option`.

### Panics: for bugs, not for expected failures

A **panic** stops the current thread, unwinds its stack and prints a message. Call `panic!` or methods such as `unwrap()` and `expect()` only when a failure means a bug in your program, never for things that can go wrong in normal use, such as bad user input, a missing file or a network error.

```rust
fn main() {
    let v = vec![1, 2, 3];
    let config = std::env::var("APP_ENV").unwrap_or_else(|_| "development".into());
    let first = v.first().expect("vector built above is never empty"); // a documented assumption
    println!("{config} {first}");
    // let x = v[10]; // index out of bounds: this would panic
}
```

> **Difference:** **`unwrap()` vs `expect()` vs `?`.** `unwrap()` panics with a generic message if the value is `None` or `Err`. `expect("why this cannot fail")` panics too, but with your message, which documents the assumption and makes the crash log useful. `?` does not panic at all; it hands the error to the caller. In application code, use `?` for anything that can really fail, and keep `expect` for situations that would mean a bug. Tests and quick examples may use `unwrap()` freely.

> **From the past:** On 18 November 2025 **Cloudflare** had one of its largest outages, and many well-known websites returned errors for about three hours. A change to database permissions made a query return duplicate rows, so a configuration file used by its bot-detection feature roughly doubled in size. The new proxy, written in Rust, had a fixed limit on the number of features it would load. When the file exceeded that limit the code returned an error, and the caller handled that error with `.unwrap()`, so the proxy threads panicked across Cloudflare's network. Rust's memory safety had nothing to do with the failure. The lesson: `unwrap()` on input you do not control is a crash waiting to happen. Handle the error, fall back to the last good configuration, and treat configuration files as untrusted input.

### Custom error types with thiserror

For libraries and service layers, define an error enum so callers can match on what went wrong. The **thiserror** crate writes the boilerplate.

```bash
cargo add thiserror anyhow
```

```rust
use thiserror::Error;

#[derive(Debug, Error)]
enum ConfigError {
    #[error("missing environment variable {0}")]
    Missing(&'static str),
    #[error("PORT must be a whole number from 1 to 65535")]
    BadPort(#[from] std::num::ParseIntError), // lets ? convert ParseIntError
}

fn read_port() -> Result<u16, ConfigError> {
    let raw = std::env::var("PORT").map_err(|_| ConfigError::Missing("PORT"))?;
    let port: u16 = raw.trim().parse()?; // ParseIntError becomes ConfigError::BadPort
    Ok(port)
}

fn main() {
    match read_port() {
        Ok(port) => println!("listening on {port}"),
        Err(ConfigError::Missing(name)) => eprintln!("please set {name}"),
        Err(e) => eprintln!("config error: {e}"),
    }
}
```

`#[error("...")]` writes the `Display` text, and `#[from]` writes a `From` conversion so `?` can turn the inner error into your enum.

For applications, where you mostly want to log an error and stop, **anyhow** gives one flexible error type that can hold any error. Write `fn main() -> anyhow::Result<()>`, and add context with `use anyhow::Context;` and `fs::read_to_string(path).with_context(|| format!("reading {path}"))?`. If the file is missing, the program exits with `Error: reading settings.toml` followed by `Caused by: No such file or directory`.

> **Difference:** **thiserror vs anyhow.** thiserror helps you *define* specific error enums that callers can match on; use it in libraries and in domain or service code where different errors need different handling, such as 404 vs 409 in an API. anyhow gives one catch-all `anyhow::Error` with context messages; use it in `main`, scripts, CLIs and the outer layers of an app where you only report the error. Many projects use both.

> **In one line:** `Option` replaces null, `Result` replaces exceptions, `?` passes errors up cleanly, and panics are reserved for bugs.

## 68.7 Smart pointers and interior mutability

A **smart pointer** is a struct that acts like a reference but adds extra behaviour, such as owning heap memory or counting owners. `String` and `Vec` are already smart pointers. These are the others you will use most.

| Type | Owners | Threads | Use it for |
|---|---|---|---|
| `Box<T>` | One | Yes if `T` allows | Put a value on the heap; recursive types; trait objects |
| `Rc<T>` | Many (counted) | No, single thread | Shared read-only data in one thread, such as a tree or graph |
| `Arc<T>` | Many (atomic count) | Yes | Shared data across threads or async tasks |
| `RefCell<T>` | One, borrow checked at run time | No | Mutating data behind an `Rc` |
| `Mutex<T>` | One lock holder at a time | Yes | Mutating shared data across threads |
| `RwLock<T>` | Many readers or one writer | Yes | Shared data that is read often and written rarely |
| `Weak<T>` | None (does not keep the value alive) | With `Rc` or `Arc` | Back-pointers, caches, breaking reference cycles |

### Box

```rust
// A recursive type needs a known size, so the children go on the heap.
enum Expr {
    Num(f64),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
}

fn eval(e: &Expr) -> f64 {
    match e {
        Expr::Num(n) => *n,
        Expr::Add(a, b) => eval(a) + eval(b),
        Expr::Mul(a, b) => eval(a) * eval(b),
    }
}

fn main() {
    // (2 + 3) * 4, as a price rule: (base + packing) * quantity
    let rule = Expr::Mul(
        Box::new(Expr::Add(Box::new(Expr::Num(2.0)), Box::new(Expr::Num(3.0)))),
        Box::new(Expr::Num(4.0)),
    );
    println!("{}", eval(&rule)); // 20
}
```

Without `Box`, an `Expr` would contain an `Expr` that contains an `Expr`, forever, so the compiler could not know its size.

### Rc and RefCell

```rust
use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
struct Cart {
    items: Vec<String>,
}

fn main() {
    // One cart shared by two parts of a single-threaded UI.
    let cart = Rc::new(RefCell::new(Cart { items: vec![] }));
    let product_page = Rc::clone(&cart);   // increases the count; no deep copy
    let checkout = Rc::clone(&cart);

    product_page.borrow_mut().items.push("kurta".into());
    checkout.borrow_mut().items.push("dupatta".into());

    println!("{:?}, owners: {}", cart.borrow().items, Rc::strong_count(&cart)); // 3 owners
}
```

`Rc::clone` only increases a counter. When the last `Rc` is dropped, the cart is freed. `RefCell` moves the borrowing rules from compile time to run time: `borrow()` gives a shared borrow and `borrow_mut()` a mutable one, and breaking the "many readers or one writer" rule **panics** instead of failing to compile. This pattern is called **interior mutability**.

> **Difference:** **`Box` vs `Rc` vs `Arc`.** `Box<T>` has exactly one owner and simply puts the value on the heap. `Rc<T>` lets several owners in **one thread** share a value, using a cheap ordinary counter. `Arc<T>` ("atomically reference counted") does the same across **threads**, using an atomic counter that is slightly slower. The compiler will not let you send an `Rc` to another thread, so you cannot pick the wrong one by accident.

> **Warning:** Two `Rc` values that point at each other never reach a count of zero, so they leak. Use `Weak` for back-pointers, such as a child pointing to its parent, and call `upgrade()` to get an `Rc` when you need it.

> **In one line:** `Box` puts one value on the heap, `Rc` and `Arc` share ownership by counting, and `RefCell`, `Mutex` and `RwLock` allow controlled mutation of shared data.

## 68.8 Concurrency with threads: Send, Sync and fearless concurrency

### Spawning threads and sharing state

`std::thread::spawn` takes a closure and runs it on a new operating-system thread, and `join()` waits for it to finish. The closure must own everything it uses, so you write `move ||`: a thread might outlive the function that started it, so it cannot borrow that function's local variables. To share data, wrap it in `Arc` and `Mutex`:

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let orders_processed = Arc::new(Mutex::new(0u64));
    let mut handles = vec![];

    for _ in 0..8 {
        let counter = Arc::clone(&orders_processed);
        handles.push(thread::spawn(move || {
            for _ in 0..1_000 {
                let mut n = counter.lock().unwrap(); // wait for the lock
                *n += 1;
            } // the MutexGuard `n` is dropped here, which releases the lock
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("total: {}", *orders_processed.lock().unwrap()); // always 8000
}
```

This is the office car from our analogy. `Arc` lets every employee share the same car, and `Mutex` is the key box: `lock()` waits until nobody else holds the key and returns a **guard**. The data inside a `Mutex` can only be reached through the guard, and dropping the guard releases the lock. You cannot forget to unlock, and you cannot touch the data without locking.

If a thread panics while holding the lock, the mutex becomes **poisoned** and later `lock()` calls return an error. That is why `lock()` returns a `Result`, and `unwrap()` here means "if another thread crashed mid-update, stop too".

> **Difference:** **`Mutex` vs `RwLock`.** A `Mutex` allows one user at a time, whether they read or write. An `RwLock` allows many readers at once or a single writer, so it helps when reads are far more common than writes, such as a table of delivery zones loaded at start-up and refreshed once an hour. For short critical sections, a `Mutex` is often just as fast and simpler.

### Channels

Instead of sharing memory, threads can send messages over a **channel**. The standard library's `mpsc` channel allows multiple producers and a single consumer.

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for rider in 1..=3 {
        let tx = tx.clone(); // each producer gets its own sender
        thread::spawn(move || {
            tx.send(format!("rider {rider} reached checkpoint")).unwrap();
        });
    }
    drop(tx); // drop the original sender so the loop below can end

    for msg in rx { // ends when every sender has been dropped
        println!("{msg}");
    }
}
```

`std::thread::scope` is a variant whose threads may borrow local variables, because Rust guarantees they all finish before the scope ends. For data-parallel loops, the **rayon** crate turns `.iter()` into `.par_iter()` and spreads the work over all CPU cores with almost no code changes.

### Send and Sync

Two marker traits make all of this safe. The compiler implements them automatically for types whose parts allow it.

- **`Send`**: a value of this type can be **moved** to another thread. `String`, `Vec<T>` and `Arc<T>` are `Send`. `Rc<T>` is not, because two threads updating its plain counter at once would corrupt it.
- **`Sync`**: a value of this type can be **shared by reference** between threads. `Mutex<T>` is `Sync`; `RefCell<T>` and `Cell<T>` are not.

`thread::spawn` requires its closure to be `Send`. Try to send an `Rc` and the program does not compile:

```text
error[E0277]: `Rc<Vec<i32>>` cannot be sent between threads safely
   |
   |     thread::spawn(move || {
   |     ------------- ^------
   |     |             |
   |     |             within this `{closure}`
   |     required by a bound introduced by this call
   = help: within the closure, the trait `Send` is not implemented
           for `Rc<Vec<i32>>`
```

> **The problem it solved:** Data races are among the hardest bugs to find, because they depend on timing and may appear once in a million runs on a customer's machine. Most languages leave them to discipline and code review. Rust's designers realised that ownership and borrowing already contain the rule needed to stop them: "many readers or one writer". `Send` and `Sync` extend that rule across threads, so a data race in safe Rust is a compile error rather than a production incident.

> **Key idea:** Rust prevents **data races**, but not every concurrency bug. You can still create a **deadlock**, where two threads each wait for a lock the other holds, or a logic race, such as two requests both reading a balance before either writes it. Lock in a consistent order, keep critical sections short, and let the database enforce business rules with transactions and row locks (section 68.16).

> **In one line:** `Send` and `Sync` turn "many readers or one writer" into a rule the compiler checks across threads, so safe Rust code cannot contain a data race.

## 68.9 Async Rust with Tokio

Threads are fine for a few dozen parallel jobs. A web server that holds ten thousand open connections, most of them idle and waiting for the network, needs something lighter. That is **asynchronous** programming.

> **The problem it solved:** Around 1999 engineers described the "C10K problem": how to serve ten thousand clients at once on one machine. One thread per connection uses megabytes of memory each and wastes time switching between threads. Node.js answered with a single-threaded event loop. Rust stabilised `async`/`await` syntax in **Rust 1.39** in November 2019, but deliberately shipped no runtime in the standard library, so developers could choose one for servers, embedded devices or browsers. **Tokio**, started by Carl Lerche, became the standard runtime for network services, and reached version 1.0 in December 2020 with a promise of long-term stability.

### Futures and the runtime

An `async fn` returns a **future**: a value that represents work which will finish later. Futures in Rust are **lazy**. Nothing happens until something `.await`s them or a runtime runs them. The **runtime** (Tokio) keeps a pool of worker threads, polls futures that are ready to make progress, and parks those waiting for a socket or a timer.

```text
 Tokio runtime (one worker thread per CPU core by default)
 ┌─────────────────────────────────────────────────────────┐
 │ worker 1: task A ──await socket──► (parked)  task C ... │
 │ worker 2: task B ──await timer───► (parked)  task D ... │
 │                                                         │
 │ I/O driver: epoll / kqueue / IOCP wakes tasks           │
 │ when their socket or timer is ready                     │
 └─────────────────────────────────────────────────────────┘
 Thousands of tasks share a handful of OS threads.
```

```bash
cargo new tokio-demo && cd tokio-demo
cargo add tokio --features full
```

```rust
use std::time::Duration;
use tokio::time::sleep;

async fn fetch_price(sku: &str) -> u32 {
    sleep(Duration::from_millis(300)).await; // pretend to call another service
    if sku == "KRT-1" { 3_499 } else { 999 }
}

async fn fetch_stock(sku: &str) -> u32 {
    sleep(Duration::from_millis(200)).await;
    if sku == "KRT-1" { 12 } else { 0 }
}

#[tokio::main] // starts the runtime and runs main as the first task
async fn main() {
    // join! runs both futures concurrently: about 300 ms in total, not 500 ms.
    let (price, stock) = tokio::join!(fetch_price("KRT-1"), fetch_stock("KRT-1"));
    println!("price {price}, stock {stock}");

    // select! waits for whichever finishes first and cancels the other.
    tokio::select! {
        p = fetch_price("SHL-9") => println!("live price {p}"),
        _ = sleep(Duration::from_millis(100)) => println!("too slow, using cached price"),
    }
}
```

### Tasks, channels and timeouts

`tokio::spawn` starts a **task**, a lightweight unit of work managed by Tokio. You can create hundreds of thousands of them.

```rust
use std::time::Duration;
use tokio::sync::mpsc;
use tokio::time::{sleep, timeout};

#[derive(Debug)]
struct Ping {
    device_id: u32,
    lat: f64,
    lng: f64,
}

#[tokio::main]
async fn main() {
    // A bounded channel: senders wait when 1,000 messages are queued (back-pressure).
    let (tx, mut rx) = mpsc::channel::<Ping>(1_000);

    for device_id in 1..=3 {
        let tx = tx.clone();
        tokio::spawn(async move {
            for step in 0..3 {
                let ping = Ping { device_id, lat: 31.52 + step as f64 * 0.001, lng: 74.35 };
                if tx.send(ping).await.is_err() {
                    return; // the receiver has gone away
                }
                sleep(Duration::from_millis(200 * u64::from(device_id))).await;
            }
        });
    }
    drop(tx); // only the tasks hold senders now

    // Stop if every sender is gone (None) or no ping arrives for 2 seconds (Err).
    while let Ok(Some(ping)) = timeout(Duration::from_secs(2), rx.recv()).await {
        println!("{ping:?}");
    }
    println!("all devices finished or went quiet");
}
```

> **Real-world example:** **NOX**, the live monitoring app, receives a GPS point from every device every few seconds. A Rust ingestion service could accept each WebSocket connection as a Tokio task, push points into a bounded `mpsc` channel, and have one writer task batch them into PostgreSQL every second. The bounded channel gives **back-pressure**: if the database slows down, senders wait instead of filling memory until the server crashes.

`tokio::task::JoinSet` runs a group of tasks and returns each result as it finishes: call `set.spawn(fut)` in a loop, then `while let Some(res) = set.join_next().await { ... }`. Section 68.16 uses it to fire 20 transfers at once.

> **Real-world example:** A ride-hailing app like **Careem** has to show a rider quotes within a fraction of a second. A Rust pricing service could use `tokio::join!` to ask the surge service, the map service and the promotions service at the same time, wrap the whole thing in `tokio::time::timeout`, and fall back to a cached surge value if one service is slow. The customer waits for the slowest healthy service, not for the sum of all of them.

### Blocking work in async code

Async tasks share a few threads, so a task must never **block** its thread, or every other task scheduled there stops too. Send CPU-heavy or blocking work to Tokio's separate blocking pool:

```rust
fn hash_password(password: &str) -> String {
    format!("hashed:{}", password.len()) // stands in for slow work such as argon2
}

#[tokio::main]
async fn main() {
    let hash = tokio::task::spawn_blocking(|| hash_password("s3cret!"))
        .await
        .expect("hashing task panicked");
    println!("{hash}");
}
```

> **Difference:** **`std::sync::Mutex` vs `tokio::sync::Mutex`.** The standard mutex is faster and is the right choice when you lock, change a value and unlock without any `.await` in between. Tokio's mutex is async: waiting for it parks the task instead of blocking the thread, and its guard may be held across an `.await`. Most code should use the standard mutex with short critical sections, and use Tokio's only when the lock must stay held while awaiting I/O.

> **Common mistake:** Calling blocking code inside an async function: `std::thread::sleep`, synchronous file or database drivers, or a long CPU loop such as image resizing. Every other task on that worker thread freezes, and under load the whole server stops answering. Use `tokio::time::sleep`, async libraries such as SQLx and reqwest, and `tokio::task::spawn_blocking` for CPU-heavy work.

> **Common mistake:** Holding a `std::sync::MutexGuard` across an `.await`. The future then stops being `Send`, so `tokio::spawn` refuses it with a long error about `MutexGuard` not being `Send`. Even when it compiles, as on a single-threaded runtime, it can deadlock. Copy what you need out of the lock in a small block `{ let x = m.lock().unwrap().clone(); }`, then await.

> **Difference:** **OS thread vs Tokio task.** An OS thread has its own stack of a few megabytes and is scheduled by the operating system; a few thousand is a practical limit. A Tokio task is a future of a few hundred bytes to a few kilobytes, scheduled by Tokio; a million of them is fine. Use threads, or `spawn_blocking`, for CPU-bound work, and tasks for I/O-bound work such as HTTP requests and database queries.

> **Looking ahead:** Async Rust is still getting easier. `async fn` inside traits became stable in Rust 1.75 (December 2023) and async closures in Rust 1.85 (February 2025). The project is working on making async traits usable as trait objects and on better ways to cancel and clean up tasks. Expect fewer helper crates and simpler error messages over the next few releases. Learn the core ideas now, futures, `Send`, `.await` and cancellation by dropping a future, because they will stay the same while the syntax gets friendlier.

> **In one line:** Async Rust lets thousands of lightweight Tokio tasks share a few threads, as long as no task blocks the thread it runs on.

## 68.10 Modules, crates, workspaces and testing

### Packages, crates and modules

- A **package** is a folder with a `Cargo.toml`. It can contain one library crate (`src/lib.rs`) and any number of binary crates (`src/main.rs`, `src/bin/*.rs`).
- A **crate** is one unit of compilation: a library or an executable.
- A **module** is a namespace inside a crate, declared with `mod`. Items are **private by default**; `pub` makes them public, and `pub(crate)` makes them visible only inside the crate.

```text
catalog-api/
├── Cargo.toml
├── migrations/                    SQL migrations run by SQLx
│   └── 20261201090000_create_products.sql
├── src/
│   ├── main.rs                    binary: reads config, starts the server
│   ├── lib.rs                     library: AppState, app(), declares modules
│   ├── error.rs                   mod error  -> crate::error
│   └── products.rs                mod products -> crate::products
└── tests/
    └── products_api.rs            integration tests use the library crate
```

```rust
// src/lib.rs
pub mod error;      // loads src/error.rs
pub mod products;   // loads src/products.rs (or src/products/mod.rs)

// in another file of the same crate:
// use crate::error::AppError;     // path from the crate root
// use super::helpers;             // path from the parent module
```

Putting the real code in `lib.rs` and keeping `main.rs` tiny is a common pattern: integration tests in `tests/` can only use a library crate.

### Workspaces and features

A **workspace** groups several packages that share one `Cargo.lock` and one `target/` folder, like a monorepo with npm workspaces. The root `Cargo.toml` has a `[workspace]` table with `members = ["api", "worker", "shared"]`, and a `[workspace.dependencies]` table so every member uses the same version of shared crates.

**Features** are optional parts of a crate that you switch on in `Cargo.toml`, such as `tokio = { version = "1", features = ["full"] }`. They keep compile times and binaries small. Features are additive: if any crate in the build turns a feature on, everyone gets it.

### Testing

Rust has testing built in. **Unit tests** live in the same file as the code, in a module compiled only for tests:

```rust
pub fn delivery_fee(distance_km: f64) -> u64 {
    if distance_km < 0.0 {
        panic!("distance cannot be negative");
    }
    (80.0 + distance_km * 25.0).round() as u64
}

#[cfg(test)]           // compiled only by `cargo test`
mod tests {
    use super::*;      // bring the parent module's items into scope

    #[test]
    fn short_trip_has_base_fee() {
        assert_eq!(delivery_fee(0.0), 80);
    }

    #[test]
    fn fee_grows_with_distance() {
        assert!(delivery_fee(10.0) > delivery_fee(2.0), "longer trips must cost more");
    }

    #[test]
    #[should_panic(expected = "negative")]
    fn negative_distance_panics() {
        delivery_fee(-1.0);
    }
}
```

**Integration tests** go in `tests/*.rs` and use only your crate's public API. **Documentation tests** are code examples inside `///` doc comments, and `cargo test` compiles and runs them, so your documentation can never go stale. For async code, mark tests with `#[tokio::test]`.

```bash
cargo test                       # all tests
cargo test fee_                  # only tests whose name contains "fee_"
cargo test -- --nocapture        # show println! output
cargo install cargo-nextest && cargo nextest run   # a faster, clearer test runner
```

> **Tip:** Add `cargo audit` (checks dependencies against the RustSec advisory database) and `cargo deny` (checks licences and banned crates) to CI. They do for Rust what `npm audit` does for Node.js (Chapter 25, Authentication and Security).

> **Difference:** **Package vs crate vs module.** A package is what `Cargo.toml` describes and what you publish to crates.io. A crate is one library or binary that `rustc` compiles in one go. A module is a folder-like namespace inside a crate. One package can hold a library crate and several binary crates, each made of many modules.

> **In one line:** Cargo packages contain crates, crates contain private-by-default modules, and `cargo test` runs unit, integration and documentation tests with no extra tools.

## 68.11 JSON with serde

> **The problem it solved:** Every service turns structs into JSON and back. In many languages this uses reflection at run time, which is slow and finds mistakes late. **serde** (from "serialize/deserialize"), created by Erick Tryzelaar and David Tolnay, uses derive macros to generate the conversion code at compile time. It is format-independent: the same derives work with JSON, TOML, YAML, MessagePack and others. Today almost every Rust crate that touches data supports serde.

```bash
cargo add serde --features derive
cargo add serde_json
```

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, PartialEq)]
enum BloodGroup {
    #[serde(rename = "A+")] APos,
    #[serde(rename = "B+")] BPos,
    #[serde(rename = "O-")] ONeg,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]          // full_name <-> "fullName" for the Flutter app
struct Donor {
    full_name: String,
    blood_group: BloodGroup,
    #[serde(skip_serializing_if = "Option::is_none")]
    last_donation: Option<String>,          // missing in JSON -> None
    #[serde(default)]
    available: bool,                        // missing in JSON -> false
}

// Internally tagged enum: {"type":"location_update","device_id":7,...}
#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum SocketEvent {
    LocationUpdate { device_id: u32, lat: f64, lng: f64 },
    Alert { device_id: u32, reason: String },
}

fn main() -> Result<(), serde_json::Error> {
    let body = r#"{ "fullName": "Ayesha Khan", "bloodGroup": "O-" }"#;
    let donor: Donor = serde_json::from_str(body)?;
    println!("{donor:?}");
    println!("{}", serde_json::to_string_pretty(&donor)?);

    let event = SocketEvent::Alert { device_id: 7, reason: "geofence exit".into() };
    println!("{}", serde_json::to_string(&event)?);
    let parsed: SocketEvent = serde_json::from_str(
        r#"{"type":"location_update","device_id":7,"lat":31.5,"lng":74.3}"#,
    )?;
    println!("{parsed:?}");
    Ok(())
}
```

A wrong type, such as `"bloodGroup": "Z+"` or `"available": "yes"`, gives an `Err` that names the field, line and column. `r#"..."#` is a **raw string**, so the quotes inside need no escaping.

> **Warning:** serde checks **shape and types**, not business rules. It will happily accept a negative price or an empty name. Validate after deserialising, by hand or with a crate such as `validator`, exactly as you would add Zod refinements after parsing in TypeScript (Chapter 15, TypeScript).

> **In one line:** `#[derive(Serialize, Deserialize)]` generates fast, type-checked JSON conversion at compile time, and attributes such as `rename_all` match any naming style.

## 68.12 A REST API with Axum, SQLx and PostgreSQL

> **The problem it solved:** Early Rust web frameworks each invented their own way to write middleware, so a timeout or logging layer written for one could not be used in another. In July 2021 the Tokio team released **Axum**, built on **Tower**, a library of reusable `Service` and `Layer` building blocks, and on **hyper**, Rust's HTTP implementation. Any Tower middleware works with Axum. For databases, **SQLx** took a different path from big ORMs: you write plain SQL, and its optional `query!` macros connect to a development database at compile time to check that your SQL and Rust types agree.

We will build a product catalogue API for an online store. It has the same shape as the NestJS and FastAPI services in Chapters 23 and 26.

### Setting up

```bash
cargo new catalog-api && cd catalog-api
# add the dependencies listed below with `cargo add` or by editing Cargo.toml
cargo install sqlx-cli            # the `sqlx` command for databases and migrations
docker run -d --name catalog-db -p 5432:5432 \
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=catalog postgres:17
echo 'DATABASE_URL=postgres://postgres:dev@localhost:5432/catalog' > .env
sqlx migrate add create_products  # creates migrations/<timestamp>_create_products.sql
```

The `Cargo.toml` dependencies (versions as of late 2026):

```toml
[dependencies]
anyhow = "1"
axum = "0.8"                       # routing, extractors, responses
chrono = { version = "0.4", features = ["serde"] }
dotenvy = "0.15"                   # loads .env in development
serde = { version = "1", features = ["derive"] }
serde_json = "1"
sqlx = { version = "0.9", features = ["runtime-tokio", "tls-rustls", "postgres",
                                     "uuid", "chrono", "macros", "migrate"] }
thiserror = "2"
tokio = { version = "1", features = ["full"] }
tower-http = { version = "0.7", features = ["trace"] }   # HTTP middleware
tracing = "0.1"                    # structured logging macros
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
uuid = { version = "1", features = ["v4", "serde"] }

[dev-dependencies]
tower = { version = "0.5", features = ["util"] }          # .oneshot() in tests
```

The migration file:

```sql
-- migrations/20261201090000_create_products.sql
CREATE TABLE products (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku         TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    price_paisa BIGINT NOT NULL CHECK (price_paisa > 0),
    stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX products_created_at_idx ON products (created_at DESC);
```

Each SQL type maps to a Rust type: `UUID` to `uuid::Uuid`, `TEXT` to `String`, `BIGINT` to `i64`, `INTEGER` to `i32` and `TIMESTAMPTZ` to `chrono::DateTime<Utc>`. Money is stored in paisa as a whole number, never as a float (Chapter 27, Database Design).

### The error type

```rust
// src/error.rs
use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("not found")]
    NotFound,
    #[error("{0}")]
    BadRequest(String),
    #[error("{0}")]
    Conflict(String),
    #[error(transparent)]
    Database(#[from] sqlx::Error), // lets `?` turn any sqlx::Error into AppError
}

// Axum calls this to turn an error into an HTTP response.
impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let status = match &self {
            AppError::NotFound => StatusCode::NOT_FOUND,
            AppError::BadRequest(_) => StatusCode::BAD_REQUEST,
            AppError::Conflict(_) => StatusCode::CONFLICT,
            AppError::Database(e) => {
                tracing::error!(error = %e, "database error"); // log the detail
                StatusCode::INTERNAL_SERVER_ERROR
            }
        };
        let message = match &self {
            AppError::Database(_) => "internal server error".to_string(), // hide internals
            other => other.to_string(),
        };
        (status, Json(json!({ "error": message }))).into_response()
    }
}

// Turn a unique-constraint violation into a 409 instead of a 500.
pub fn conflict_on_unique(e: sqlx::Error, message: &str) -> AppError {
    if let sqlx::Error::Database(db) = &e {
        if db.is_unique_violation() {
            return AppError::Conflict(message.to_string());
        }
    }
    AppError::Database(e)
}
```

### Handlers and routes

```rust
// src/products.rs
use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::StatusCode,
    routing::get,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{AppState, error::{AppError, conflict_on_unique}};

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Product {
    pub id: Uuid,
    pub sku: String,
    pub name: String,
    pub price_paisa: i64,
    pub stock: i32,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct NewProduct {
    pub sku: String,
    pub name: String,
    pub price_paisa: i64,
    #[serde(default)]
    pub stock: i32,
}

#[derive(Debug, Deserialize)]
pub struct ListParams {
    pub q: Option<String>,   // ?q=kurta
    pub limit: Option<i64>,  // ?limit=20
}

#[derive(Debug, Deserialize)]
pub struct StockChange {
    pub delta: i32,          // +5 restock, -1 sale
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/products", get(list).post(create))
        .route("/products/{id}", get(get_one).patch(adjust_stock))
}

async fn list(
    State(state): State<AppState>,
    Query(params): Query<ListParams>,
) -> Result<Json<Vec<Product>>, AppError> {
    let limit = params.limit.unwrap_or(20).clamp(1, 100);
    let pattern = format!("%{}%", params.q.unwrap_or_default());
    let products = sqlx::query_as::<_, Product>(
        "SELECT id, sku, name, price_paisa, stock, created_at FROM products
         WHERE name ILIKE $1 ORDER BY created_at DESC LIMIT $2",
    )
    .bind(pattern) // always bind values; never format! user input into SQL
    .bind(limit)
    .fetch_all(&state.db)
    .await?;
    Ok(Json(products))
}

async fn get_one(
    State(state): State<AppState>,
    Path(id): Path<Uuid>, // a malformed id is rejected with 400 before this runs
) -> Result<Json<Product>, AppError> {
    sqlx::query_as::<_, Product>(
        "SELECT id, sku, name, price_paisa, stock, created_at FROM products WHERE id = $1",
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await?
    .map(Json)
    .ok_or(AppError::NotFound)
}

async fn create(
    State(state): State<AppState>,
    Json(input): Json<NewProduct>, // the body extractor must come last
) -> Result<(StatusCode, Json<Product>), AppError> {
    let name = input.name.trim().to_string();
    if name.is_empty() || input.sku.trim().is_empty() {
        return Err(AppError::BadRequest("sku and name are required".into()));
    }
    if input.price_paisa <= 0 || input.stock < 0 {
        return Err(AppError::BadRequest("price must be positive and stock not negative".into()));
    }
    let product = sqlx::query_as::<_, Product>(
        "INSERT INTO products (sku, name, price_paisa, stock) VALUES ($1, $2, $3, $4)
         RETURNING id, sku, name, price_paisa, stock, created_at",
    )
    .bind(input.sku.trim().to_string())
    .bind(name)
    .bind(input.price_paisa)
    .bind(input.stock)
    .fetch_one(&state.db)
    .await
    .map_err(|e| conflict_on_unique(e, "a product with this SKU already exists"))?;
    Ok((StatusCode::CREATED, Json(product)))
}

async fn adjust_stock(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(change): Json<StockChange>,
) -> Result<Json<Product>, AppError> {
    // One atomic statement: the WHERE clause refuses to take stock below zero.
    sqlx::query_as::<_, Product>(
        "UPDATE products SET stock = stock + $1
         WHERE id = $2 AND stock + $1 >= 0
         RETURNING id, sku, name, price_paisa, stock, created_at",
    )
    .bind(change.delta)
    .bind(id)
    .fetch_optional(&state.db)
    .await?
    .map(Json)
    .ok_or(AppError::Conflict("unknown product or not enough stock".into()))
}

```

An **extractor** is a handler parameter that pulls something out of the request: `State` for shared app data, `Path` for URL segments, `Query` for the query string and `Json` for the body. If extraction fails, for example a bad UUID or invalid JSON, Axum replies with a 400 or 422 and your handler never runs. Anything that implements `IntoResponse`, such as a `Json`, a `StatusCode`, a tuple of both, or your `AppError`, can be returned. Path parameters use the `{id}` syntax since Axum 0.8.

> **Common mistake:** Building SQL with `format!`, for example `format!("SELECT * FROM products WHERE name = '{q}'")`. A user who types `' OR 1=1 --` can then read or change any row, which is SQL injection (Chapter 25, Authentication and Security). Always use `$1`, `$2` placeholders and `.bind(value)`. SQLx 0.9 adds a speed bump: its query functions accept only string literals, and any other string must be wrapped in `AssertSqlSafe(...)`, which stands out in code review.

### Wiring it together

```rust
// src/lib.rs
pub mod error;
pub mod products;

use axum::{Router, routing::get};
use sqlx::PgPool;
use tower_http::trace::TraceLayer;

#[derive(Clone)] // Axum clones the state for each request; PgPool is a cheap handle
pub struct AppState {
    pub db: PgPool,
}

pub fn app(state: AppState) -> Router {
    Router::new()
        .route("/health", get(|| async { "ok" }))
        .merge(products::router())
        .layer(TraceLayer::new_for_http()) // logs every request and response
        .with_state(state)
}
```

```rust
// src/main.rs
use std::time::Duration;

use catalog_api::{AppState, app};
use sqlx::postgres::PgPoolOptions;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok(); // load .env if present; real servers use real env vars
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("info,tower_http=debug")),
        )
        .init();

    let database_url = std::env::var("DATABASE_URL")?;
    let db = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(3))
        .connect(&database_url)
        .await?;
    sqlx::migrate!().run(&db).await?; // embeds ./migrations at compile time

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await?;
    tracing::info!("listening on {}", listener.local_addr()?);
    axum::serve(listener, app(AppState { db }))
        .with_graceful_shutdown(async {
            tokio::signal::ctrl_c().await.expect("failed to listen for Ctrl+C");
        })
        .await?;
    Ok(())
}
```

```bash
cargo run
curl -s -X POST localhost:3000/products -H 'content-type: application/json' \
  -d '{"sku":"KRT-001","name":"Cotton kurta","price_paisa":349900,"stock":5}'
curl -s 'localhost:3000/products?q=kurta&limit=10'
curl -s -X PATCH localhost:3000/products/<id> -H 'content-type: application/json' \
  -d '{"delta":-1}'
```

Replace `<id>` with the `id` returned by the POST. Graceful shutdown means that on Ctrl+C or a stop signal the server stops accepting new connections and lets in-flight requests finish, which matters during rolling deployments (Chapter 35, Deployment and Cloud).

> **Real-world example:** An online store like **Daraz** sees huge spikes during sales. A catalogue service like this one, written in Rust, typically uses tens of megabytes of memory and has no garbage-collector pauses, so tail latency stays steady under load and fewer servers are needed. The atomic `UPDATE ... WHERE stock + $1 >= 0` is the important line: two shoppers buying the last kurta at the same moment cannot both succeed, because PostgreSQL applies the two updates one after the other.

### Compile-time checked queries

The functions `query_as::<_, T>()` check your SQL only at run time. SQLx also has **macros**, such as `sqlx::query_as!(Product, "SELECT ... WHERE id = $1", id)`, that connect to the database named in `DATABASE_URL` while compiling. If you misspell a column or a type does not match a field, `cargo build` fails. For CI and Docker builds without a database, run `cargo sqlx prepare`, commit the generated `.sqlx/` folder, and build with `SQLX_OFFLINE=true`.

> **Difference:** **`sqlx::query_as()` vs `sqlx::query_as!()`.** The function version builds the query at run time: no database is needed to compile, but a typo shows up only when the code runs. The macro version asks PostgreSQL to describe the query during compilation and checks every column name, type and nullability against your Rust types. Teams usually use the macros and commit the `.sqlx` metadata so builds work offline.

### Testing and shipping

`#[sqlx::test]` creates a fresh database for each test, runs your migrations and passes in a pool, and `tower::ServiceExt::oneshot` sends a single request straight to the `Router` without opening a port, so API tests run fast and in parallel. Section 68.16 shows a full `#[sqlx::test]` example. For deployment, a two-stage Dockerfile builds with the `rust:1-bookworm` image and copies the one release binary into `debian:bookworm-slim`, giving an image of a few tens of megabytes (Chapter 33, Docker). Use the same Debian release in both stages so the binary finds the C library version it was built with.

> **Looking ahead:** Axum is still below version 1.0, and a 0.9 release is being planned. Each minor release has brought small breaking changes, such as the move from `/:id` to `/{id}` paths in 0.8. Expect the core ideas, Tower layers, extractors and `IntoResponse`, to stay. Pin your versions in `Cargo.toml`, read the changelog before upgrading, and keep handler logic in plain functions that are easy to move.

> **In one line:** Axum maps routes to async handlers whose extractors parse the request, SQLx runs parameterised SQL on a connection pool, and errors become HTTP responses through `IntoResponse`.

## 68.13 Desktop and mobile apps with Tauri

> **The problem it solved:** Electron lets web developers build desktop apps, but every app ships its own copy of Chromium and Node.js, so even a small app is often well over 100 MB and uses a lot of memory. **Tauri** keeps the web frontend (React, Next.js in static export mode, Svelte, Vue) but uses the **web view already built into the operating system** (WebView2 on Windows, WKWebView on macOS and iOS, WebKitGTK on Linux, the Android WebView on Android) and replaces Node.js with a Rust backend. Tauri 1.0 came out in June 2022. **Tauri 2.0**, released in October 2024, added iOS and Android support and a permission system for what the frontend may call.

```bash
npm create tauri-app@latest     # choose a name, npm, and React + TypeScript
cd my-app && npm install
npm run tauri dev               # opens a native window with hot reload
npm run tauri build             # installers: .msi/.exe, .dmg/.app, .deb/.AppImage
npm run tauri android init      # mobile targets need the Android SDK / Xcode
```

```text
my-app/
├── src/                     React frontend (same as any Vite app)
├── src-tauri/
│   ├── Cargo.toml           Rust dependencies, including tauri
│   ├── tauri.conf.json      app name, window size, bundle id, build commands
│   ├── capabilities/
│   │   └── default.json     which commands and plugins each window may use
│   └── src/
│       ├── main.rs          desktop entry point; calls my_app_lib::run()
│       └── lib.rs           commands and the app builder (shared with mobile)
└── package.json
```

A **command** is a Rust function the frontend can call:

```rust
// src-tauri/src/lib.rs
#[derive(serde::Serialize)]
struct Visit {
    patient_id: u32,
    summary: String,
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Assalam-o-Alaikum, {name}!")
}

#[tauri::command]
async fn todays_visits(clinic: String) -> Result<Vec<Visit>, String> {
    if clinic.is_empty() {
        return Err("clinic is required".into()); // becomes a rejected Promise in JS
    }
    Ok(vec![Visit { patient_id: 1042, summary: format!("follow-up at {clinic}") }])
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![greet, todays_visits])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

```tsx
// src/App.tsx
import { invoke } from '@tauri-apps/api/core';

type Visit = { patient_id: number; summary: string };

export async function loadDashboard(): Promise<Visit[]> {
  const message = await invoke<string>('greet', { name: 'Willaye' });
  console.log(message);
  return invoke<Visit[]>('todays_visits', { clinic: 'OPD-2' });
}
```

Arguments are passed as a JSON object, and serde converts them to Rust types. The frontend can only call commands you register, and plugins such as file system or HTTP access must be allowed in a capability file, which keeps a compromised web page from reading the whole disk.

> **Real-world example:** A **hospital** reception desk could run a Tauri app that keeps working during internet outages. The React screens show appointments, while Rust commands store records in an encrypted local SQLite database and sync with the central server when the connection returns. The installer is a few megabytes, it starts quickly on old reception PCs, and patient data never passes through a browser tab or a third-party service.

> **Difference:** **Tauri vs Electron.** Electron bundles Chromium and Node.js, so every user gets the same rendering engine and you write the backend in JavaScript, at the cost of large installers and high memory use. Tauri uses the operating system's web view and a Rust backend, so apps are much smaller and lighter, but you must test on each platform's web view and write backend logic in Rust. Chapter 61 compares them with React Native and Expo.

> **Looking ahead:** Tauri's mobile support is still young compared with Flutter or React Native, so expect its plugins and mobile tooling to improve quickly over the next few releases. Pure-Rust UI toolkits such as Dioxus, Slint and egui are also growing for apps that want no web view at all. For now, a sensible split is Flutter for mobile-first products and Tauri when you want a small desktop app that reuses your React or Next.js skills.

> **In one line:** Tauri wraps your web frontend in the system web view and lets it call Rust commands, giving small, fast desktop and mobile apps.

## 68.14 Rust inside Python and in the browser

### Python extensions with PyO3 and maturin

**PyO3** lets you write Python modules in Rust, and **maturin** builds and publishes them as normal wheels. Polars and pydantic-core use it for speed, and the `cryptography` package uses Rust for memory safety in its parsing code.

```bash
python -m venv .venv && source .venv/bin/activate
pip install maturin
maturin new --bindings pyo3 scam_text && cd scam_text
```

```toml
# Cargo.toml (generated by maturin, trimmed)
[lib]
name = "scam_text"
crate-type = ["cdylib"]      # a shared library Python can import

[dependencies]
pyo3 = { version = "0.30", features = ["extension-module"] }
```

```rust
// src/lib.rs
use pyo3::prelude::*;

/// Lower-case, strip punctuation and squeeze spaces. Works for Urdu and English.
#[pyfunction]
fn normalize(text: &str) -> String {
    text.chars()
        .map(|c| if c.is_alphanumeric() { c.to_lowercase().next().unwrap_or(c) } else { ' ' })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Count suspicious phrases in many messages; the GIL is released while Rust works.
#[pyfunction]
fn count_flags(py: Python<'_>, messages: Vec<String>, phrases: Vec<String>) -> Vec<usize> {
    py.detach(|| {
        messages
            .iter()
            .map(|m| {
                let m = normalize(m);
                phrases.iter().filter(|p| m.contains(p.as_str())).count()
            })
            .collect()
    })
}

#[pymodule]
mod scam_text {
    #[pymodule_export]
    use super::{count_flags, normalize};
}
```

```bash
maturin develop --release        # build and install into the active virtualenv
python -c "import scam_text; print(scam_text.normalize('Aap ka ACCOUNT block!!'))"
```

> **Real-world example:** **ScamShield AI** runs on FastAPI and calls the OpenAI API, but before that it cleans and pre-screens every incoming message. Moving `normalize` and a keyword pre-filter into a PyO3 module keeps the FastAPI code unchanged (`import scam_text`) while making the hot loop many times faster, and `py.detach` lets other Python threads run while Rust works. Only messages that pass the cheap filter need the expensive model call.

> **Note:** PyO3 renames things between versions. Releasing the GIL was `allow_threads` in older versions and is `detach` in recent ones. Check the PyO3 guide for the version in your `Cargo.toml` before copying examples from older blog posts.

> **From the past:** In February 2021 the Python package **`cryptography`**, a dependency of a huge share of Python projects, released version 3.4 with parts of its code written in Rust. Users who installed pre-built wheels noticed nothing. But anyone building from source now needed a Rust compiler, and builds broke on Alpine Linux images, some CI systems and less common CPU architectures that Rust did not support. After a heated discussion, the maintainers kept Rust and improved their wheels and documentation. The lesson: a Rust extension makes Python faster and safer, but you must publish pre-built wheels for every platform your users need. maturin and the `cibuildwheel` tool exist for exactly this.

### WebAssembly in the browser

**WebAssembly** (WASM) is a compact binary format that browsers run at near-native speed. Rust compiles to it with **wasm-bindgen**, which generates the JavaScript glue, and **wasm-pack**, which packages the result for npm.

```rust
// src/lib.rs  (Cargo.toml: crate-type = ["cdylib"], wasm-bindgen = "0.2")
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn grade(marks: u32, total: u32) -> String {
    let pct = if total == 0 { 0 } else { marks * 100 / total };
    let letter = match pct { 85.. => "A", 70..=84 => "B", 55..=69 => "C", _ => "F" };
    letter.to_string()
}
```

Build it with `cargo install wasm-pack` and `wasm-pack build --target web`, which creates a `pkg/` folder with the `.wasm` file, JavaScript glue and TypeScript types. In the frontend, `import init, { grade } from './pkg/grades.js'`, call `await init()` once, then `grade(78, 100)` returns `"B"`.

Use WASM for heavy work in the browser, such as image processing, PDF generation, maps or offline calculations, not for ordinary UI, where plain TypeScript is simpler.

> **Real-world example:** A **school LMS** could compile the exact grading and GPA rules from its Rust backend to WebAssembly, so the teacher's results screen shows final grades instantly while marks are typed, and the server later applies the same compiled rules when saving. One rule implementation runs in both places, so the screen and the official result can never disagree.

> **Looking ahead:** Expect more Python and JavaScript tooling to be rewritten in Rust, following Ruff, uv, Polars, Rolldown, Turbopack and Biome. For you this means faster tools without learning Rust. Learning it, though, lets you fix and extend them. On the WebAssembly side, the **component model** and WASI preview 3 (Rust 1.100 promoted the `wasm32-wasip3` target to tier 2) aim to let WASM modules written in different languages run together on servers and at the edge. That is worth following if you build plugins or serverless functions.

> **In one line:** PyO3 turns Rust functions into a normal Python module, and wasm-bindgen turns them into a JavaScript module that runs in the browser.

## 68.15 Rust compared with TypeScript, Python and Dart

| Topic | Rust | TypeScript (Node.js) | Python | Dart |
|---|---|---|---|---|
| Typing | Static, strict, inferred | Static at build time, erased at run time | Dynamic, optional hints | Static, sound |
| Memory | Ownership, no GC | Garbage collected | Ref counting + GC | Garbage collected |
| Missing values | `Option<T>` | `T \| undefined` | `None` | `T?` (null safety) |
| Errors | `Result<T, E>` and `?` | Exceptions, `try`/`catch` | Exceptions | Exceptions |
| Concurrency | Threads + async (Tokio), checked by `Send`/`Sync` | One event loop, workers | GIL (free-threaded builds are new), asyncio | Isolates, async/await |
| Packages | Cargo, crates.io | npm | pip/uv, PyPI | pub, pub.dev |
| Output | Native binary | JavaScript for Node or browser | Interpreted bytecode | Native, JS or WASM |
| Speed | C-level | Fast JIT | Slowest of the four | Fast AOT |
| Learning curve | Steep for the first weeks | Gentle | Gentlest | Gentle |

The same task, reading and validating a port number, in all four languages:

```typescript
const port = Number(process.env.PORT ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('bad PORT');
```

```python
port = int(os.environ.get("PORT", "3000"))  # raises ValueError on bad input
```

```dart
final port = int.tryParse(Platform.environment['PORT'] ?? '3000') ?? 3000;
```

```rust
let port: u16 = std::env::var("PORT").unwrap_or_else(|_| "3000".into()).parse()?;
```

In Rust, the type `u16` alone rejects anything outside 0 to 65535, and the `?` makes the failure part of the function's signature instead of a surprise exception.

> **From the past:** In December 2022 **Linux 6.1** became the first release of the Linux kernel with support for writing kernel code in Rust, after years of work by the Rust for Linux project led by Miguel Ojeda. The kernel had been written almost entirely in C for about thirty years. The Rust for Linux developers argued that memory bugs in drivers were a steady source of security fixes, and Linus Torvalds agreed to merge the support as an experiment. The first release contained only the basic infrastructure, and drivers written in Rust arrived in later versions. The lesson: Rust is not only for new start-ups. Some of the most conservative C projects in the world now accept it for new code where safety matters most.

> **Difference:** **When to choose Rust over TypeScript or Python.** Choose TypeScript or Python for most CRUD APIs, admin panels and prototypes: you will ship faster and hire more easily. Choose Rust when you need low and steady latency, small memory use, heavy CPU work, high connection counts, safe parallelism, a single-binary CLI, a Tauri app, or a fast core for a Python or JavaScript library. Many teams write the product in TypeScript or Python and only the hot path in Rust.

> **In one line:** Rust trades a steeper start for compile-time guarantees, no garbage collector and C-level speed, so use it where those properties pay for themselves.

## 68.16 Putting it all together: a wallet transfer service

A payments app like **JazzCash** or **Easypaisa** moves money between wallets millions of times a day. The rules are simple to state and easy to get wrong: a wallet must never go below zero, a transfer must move money out of one wallet and into the other completely or not at all, and if the phone app retries a request after a network timeout, the money must not move twice. We will build this as a small Axum service, reusing the project setup and dependencies from section 68.12, and prove the rules with a test that fires 20 transfers at once.

```text
 Flutter app ──POST /transfers──► Axum handler ──► transfer() service
   (sends an idempotency key)                         │ one DB transaction
                                                      ▼
                         PostgreSQL: lock both wallet rows FOR UPDATE,
                         check balance, debit, credit, insert transfer row,
                         COMMIT (or ROLLBACK on any error or early return)
```

```sql
-- migrations/20261201100000_wallets.sql
CREATE TABLE wallets (
    id      BIGSERIAL PRIMARY KEY,
    phone   TEXT NOT NULL UNIQUE,
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0)   -- last line of defence
);

CREATE TABLE transfers (
    id              BIGSERIAL PRIMARY KEY,
    idempotency_key UUID NOT NULL UNIQUE,                    -- one row per client request
    from_wallet     BIGINT NOT NULL REFERENCES wallets (id),
    to_wallet       BIGINT NOT NULL REFERENCES wallets (id),
    amount          BIGINT NOT NULL CHECK (amount > 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

```rust
// src/transfer.rs
use axum::{Json, http::StatusCode, response::{IntoResponse, Response}};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct TransferRequest {
    pub idempotency_key: Uuid, // generated by the app once per "Send" tap
    pub from: i64,
    pub to: i64,
    pub amount: i64,           // paisa
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Receipt {
    pub id: i64,
    pub from_wallet: i64,
    pub to_wallet: i64,
    pub amount: i64,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, thiserror::Error)]
pub enum TransferError {
    #[error("amount must be positive")]
    InvalidAmount,
    #[error("cannot transfer to the same wallet")]
    SameWallet,
    #[error("wallet {0} not found")]
    WalletNotFound(i64),
    #[error("insufficient balance")]
    InsufficientFunds,
    #[error(transparent)]
    Database(#[from] sqlx::Error),
}

impl IntoResponse for TransferError {
    fn into_response(self) -> Response {
        let status = match &self {
            Self::InvalidAmount | Self::SameWallet => StatusCode::BAD_REQUEST,
            Self::WalletNotFound(_) => StatusCode::NOT_FOUND,
            Self::InsufficientFunds => StatusCode::UNPROCESSABLE_ENTITY,
            Self::Database(e) => {
                tracing::error!(error = %e, "transfer failed");
                StatusCode::INTERNAL_SERVER_ERROR
            }
        };
        let message = if status.is_server_error() { "internal error".into() } else { self.to_string() };
        (status, Json(json!({ "error": message }))).into_response()
    }
}

pub async fn transfer(db: &PgPool, req: TransferRequest) -> Result<Receipt, TransferError> {
    if req.amount <= 0 { return Err(TransferError::InvalidAmount); }
    if req.from == req.to { return Err(TransferError::SameWallet); }

    let mut tx = db.begin().await?; // dropped without commit() => automatic ROLLBACK

    // 1. Idempotency: a retry with the same key returns the original receipt.
    let existing = sqlx::query_as::<_, Receipt>(
        "SELECT id, from_wallet, to_wallet, amount, created_at
         FROM transfers WHERE idempotency_key = $1",
    )
    .bind(req.idempotency_key)
    .fetch_optional(&mut *tx)
    .await?;
    if let Some(receipt) = existing {
        return Ok(receipt);
    }

    // 2. Lock both wallets, always in id order, so two opposite transfers cannot deadlock.
    let rows = sqlx::query_as::<_, (i64, i64)>(
        "SELECT id, balance FROM wallets WHERE id = ANY($1) ORDER BY id FOR UPDATE",
    )
    .bind(vec![req.from, req.to])
    .fetch_all(&mut *tx)
    .await?;
    let balance_of = |id: i64| rows.iter().find(|(wid, _)| *wid == id).map(|(_, b)| *b);
    let from_balance = balance_of(req.from).ok_or(TransferError::WalletNotFound(req.from))?;
    balance_of(req.to).ok_or(TransferError::WalletNotFound(req.to))?;

    // 3. Business rule, checked while we hold the row locks.
    if from_balance < req.amount {
        return Err(TransferError::InsufficientFunds);
    }

    // 4. Debit, credit and record, all in the same transaction.
    sqlx::query("UPDATE wallets SET balance = balance - $1 WHERE id = $2")
        .bind(req.amount).bind(req.from).execute(&mut *tx).await?;
    sqlx::query("UPDATE wallets SET balance = balance + $1 WHERE id = $2")
        .bind(req.amount).bind(req.to).execute(&mut *tx).await?;
    let receipt = sqlx::query_as::<_, Receipt>(
        "INSERT INTO transfers (idempotency_key, from_wallet, to_wallet, amount)
         VALUES ($1, $2, $3, $4)
         RETURNING id, from_wallet, to_wallet, amount, created_at",
    )
    .bind(req.idempotency_key).bind(req.from).bind(req.to).bind(req.amount)
    .fetch_one(&mut *tx)
    .await?;

    tx.commit().await?;
    tracing::info!(transfer_id = receipt.id, amount = receipt.amount, "transfer committed");
    Ok(receipt)
}
```

`src/lib.rs` declares `pub mod transfer;`, holds the same `AppState` as section 68.12, and registers one route, `Router::new().route("/transfers", post(post_transfer))`. The handler `post_transfer` takes `State(state)` and `Json(req): Json<TransferRequest>`, calls `transfer::transfer(&state.db, req).await?`, and returns `(StatusCode::CREATED, Json(receipt))`; because `TransferError` implements `IntoResponse`, its return type can be `Result<(StatusCode, Json<Receipt>), TransferError>`. `src/main.rs` is the same as in section 68.12, with `wallet_service` in place of `catalog_api`. Now the test that matters most:

```rust
// tests/concurrency.rs
use sqlx::PgPool;
use tokio::task::JoinSet;
use uuid::Uuid;
use wallet_service::transfer::{TransferError, TransferRequest, transfer};

#[sqlx::test]
async fn twenty_parallel_transfers_never_overdraw(db: PgPool) -> sqlx::Result<()> {
    sqlx::query("INSERT INTO wallets (id, phone, balance) VALUES (1, '03001111111', 1000), (2, '03002222222', 0)")
        .execute(&db)
        .await?;

    let mut set = JoinSet::new();
    for _ in 0..20 {
        let db = db.clone(); // PgPool is an Arc inside: cloning is cheap
        set.spawn(async move {
            let req = TransferRequest { idempotency_key: Uuid::new_v4(), from: 1, to: 2, amount: 100 };
            transfer(&db, req).await
        });
    }

    let (mut ok, mut refused) = (0, 0);
    while let Some(joined) = set.join_next().await {
        match joined.expect("task panicked") {
            Ok(_) => ok += 1,
            Err(TransferError::InsufficientFunds) => refused += 1,
            Err(e) => panic!("unexpected error: {e}"),
        }
    }
    assert_eq!((ok, refused), (10, 10)); // exactly Rs 10 worth of transfers fit

    let balances: Vec<i64> = sqlx::query_scalar("SELECT balance FROM wallets ORDER BY id")
        .fetch_all(&db)
        .await?;
    assert_eq!(balances, vec![0, 1000]); // no money created or lost
    Ok(())
}

```

How each piece of the chapter shows up here:

- **Ownership and RAII.** `tx` owns the database transaction. Every early `return Err(...)` drops it, and dropping an uncommitted SQLx transaction rolls it back. You cannot forget a rollback on an error path.
- **Enums and `match`.** `TransferError` lists every outcome. The test matches on `InsufficientFunds` specifically, and the compiler would flag the `IntoResponse` match if someone added a new variant and forgot to map its status code.
- **`Result` and `?`.** Database errors convert into `TransferError::Database` through `#[from]`, so the happy path reads top to bottom with no nested error handling.
- **Async and `Send`.** `JoinSet` runs 20 transfers at once on Tokio's worker threads. They compile only because every value they capture is `Send`.
- **The database still enforces the rules.** `FOR UPDATE` makes concurrent transfers from the same wallet wait in line, the fixed lock order avoids deadlocks, and the `CHECK (balance >= 0)` and `UNIQUE (idempotency_key)` constraints catch any bug in the Rust code. If two retries with the same key arrive at the same instant, one fails on the unique constraint, and a production version would map that error to a 409 that tells the app to retry and receive the stored receipt.

> **Real-world example:** The same pattern, an idempotency key from the client, row locks in a fixed order, and a single transaction, also fits **BloodBridge** when two hospitals try to reserve the same donor at the same moment, and **NOX** when two operators send lock and unlock commands to the same device. The domain changes; the safety rules do not.

> **Looking ahead:** Governments and large companies are pushing hard for memory-safe languages in critical software. Since 2022 the US government's security agencies have published guidance urging a move away from C and C++ for new code, and Google, Microsoft and AWS now write new low-level components in Rust. Expect more job adverts in payments, security, cloud infrastructure and embedded systems to list Rust, often alongside Go. The best preparation is one real project like this service: an API with a database, tests, and Docker, which you can explain line by line in an interview.

## Rust cheat sheet

| Task | Code |
|---|---|
| New project | `cargo new app`, `cargo new --lib core` |
| Add a crate | `cargo add serde --features derive` |
| Check, lint, format, test | `cargo check`, `cargo clippy`, `cargo fmt`, `cargo test` |
| Immutable / mutable | `let x = 5;` / `let mut x = 5;` |
| Borrow to read / write | `fn f(v: &[T])` / `fn g(v: &mut Vec<T>)` |
| Owned vs borrowed text | `String` / `&str` |
| Struct with methods | `struct S { a: i32 } impl S { fn get(&self) -> i32 { self.a } }` |
| Enum with data | `enum E { A, B(i32), C { x: f64 } }` |
| Exhaustive match | `match e { E::A => .., E::B(n) => .., E::C { x } => .. }` |
| One pattern | `if let Some(v) = opt { .. }`, `let Some(v) = opt else { return };` |
| Trait + generic | `trait T { fn f(&self); } fn run<X: T>(x: &X)` |
| Trait object | `Vec<Box<dyn T>>` |
| Missing value | `Option<T>`: `Some(v)` / `None`, `.unwrap_or(d)`, `.ok_or(err)?` |
| Failure | `Result<T, E>`: `Ok(v)` / `Err(e)`, `?` to propagate |
| Error enums | `#[derive(thiserror::Error)]`, app-level `anyhow::Result<T>` |
| Heap / shared / threads | `Box<T>`, `Rc<RefCell<T>>`, `Arc<Mutex<T>>` |
| Thread | `std::thread::spawn(move \|\| ..)`, `thread::scope` |
| Async main | `#[tokio::main] async fn main()` |
| Concurrency in async | `tokio::spawn`, `join!`, `select!`, `JoinSet`, `timeout` |
| Blocking work in async | `tokio::task::spawn_blocking(\|\| ..)` |
| JSON | `#[derive(Serialize, Deserialize)]`, `serde_json::from_str` |
| Axum route | `Router::new().route("/items/{id}", get(h)).with_state(s)` |
| SQLx query | `sqlx::query_as::<_, T>("..$1").bind(v).fetch_all(&pool).await?` |
| Transaction | `let mut tx = pool.begin().await?; ... .execute(&mut *tx) ...; tx.commit().await?;` |
| Test | `#[test]`, `#[tokio::test]`, `#[sqlx::test]`, `assert_eq!` |
| Tauri command | `#[tauri::command] fn f(x: String) -> Result<T, String>` |
| Python module | `#[pyfunction]` + `#[pymodule] mod m { #[pymodule_export] use super::f; }` |

## Chapter summary

- Rust gives C-level speed with no garbage collector, and its compiler rules out use-after-free, double frees, dangling references and data races in safe code. It began as Graydon Hoare's project at Mozilla, reached 1.0 in May 2015 and is now looked after by the Rust Foundation. New code uses edition 2024.
- rustup installs the toolchain. Cargo creates, builds, tests, formats (`cargo fmt`), lints (`cargo clippy`) and publishes crates from crates.io. `Cargo.toml` lists dependencies and features, and `Cargo.lock` pins exact versions.
- Variables are immutable unless marked `mut`, numbers never convert silently, almost everything is an expression, `String` owns text while `&str` borrows it, and `Vec`, `HashMap` and lazy iterators cover most collection work.
- **Ownership**: every value has one owner and is dropped when the owner goes out of scope. Assigning moves heap values, `Copy` types are copied, and `.clone()` makes explicit deep copies.
- **Borrowing**: any number of `&T` or exactly one `&mut T` at a time, and no reference may outlive its value. Lifetimes describe these relationships so the compiler can check them. `Drop` releases resources automatically (RAII).
- Structs hold data, enums hold one of several shapes of data, and exhaustive `match`, `if let` and `let else` handle every shape. Traits share behaviour without inheritance, generics give fast static dispatch, and `dyn Trait` gives run-time dispatch.
- `Option<T>` replaces null and `Result<T, E>` replaces exceptions. `?` propagates errors, panics are for bugs, thiserror defines error enums for libraries and services, and anyhow adds context in applications.
- `Box` puts a value on the heap, `Rc` and `Arc` count shared owners, and `RefCell`, `Mutex` and `RwLock` give controlled mutation. `Send` and `Sync` make data races a compile error, though deadlocks and logic races remain your job.
- Tokio runs lightweight async tasks on a few threads. Use `spawn`, `join!`, `select!`, `timeout`, bounded channels and `JoinSet`, never block a worker thread, and use `spawn_blocking` for CPU work.
- serde derives fast JSON conversion. Axum maps routes to async handlers with extractors and `IntoResponse`, SQLx runs parameterised SQL with pools, transactions, migrations and optional compile-time checks, and `#[sqlx::test]` gives each test a fresh database.
- Tauri builds small desktop and mobile apps from a web frontend plus Rust commands. PyO3 and maturin turn Rust into Python modules, and wasm-bindgen turns it into browser modules.
- Choose Rust where speed, steady latency, low memory, safe parallelism or a single binary pay for its steeper learning curve, and let the database enforce money and stock rules with transactions and constraints.

## Key terms

| Term | Simple meaning |
|---|---|
| rustup | The installer and version manager for the Rust toolchain |
| Cargo | Rust's build tool and package manager |
| Crate | One compiled library or binary; also a package on crates.io |
| Edition | An opt-in set of language changes (2015, 2018, 2021, 2024) |
| Ownership | The rule that each value has exactly one owning variable |
| Move | Transferring ownership; the old variable can no longer be used |
| `Copy` / `Clone` | Automatic cheap copy / explicit, possibly expensive duplicate |
| Borrow | Using a value through a reference without taking ownership |
| Borrow checker | The part of the compiler that enforces the borrowing rules |
| Lifetime | The span of code during which a reference is valid |
| Drop / RAII | Automatic cleanup when a value's owner goes out of scope |
| Enum (tagged union) | A type whose value is one of several variants, each with its own data |
| Trait | A set of methods a type promises to provide |
| Monomorphisation | Generating specialised code for each concrete type used with a generic |
| Trait object | A `dyn Trait` value whose methods are found at run time |
| `Option<T>` | `Some(value)` or `None`; Rust's replacement for null |
| `Result<T, E>` | `Ok(value)` or `Err(error)`; Rust's replacement for exceptions |
| `?` operator | Returns early with the error, converting it with `From` if needed |
| Interior mutability | Changing data behind a shared reference, checked at run time (`RefCell`, `Mutex`) |
| `Send` / `Sync` | Safe to move to another thread / safe to share by reference between threads |
| Future | A value representing work that will finish later; lazy until awaited |
| Tokio | The most widely used async runtime for Rust network services |
| Back-pressure | Making producers wait when a bounded queue is full |
| Extractor | An Axum handler parameter that parses part of the request |
| `IntoResponse` | The Axum trait that turns a return value into an HTTP response |
| Idempotency key | A client-generated id that makes a retried request take effect only once |
| Tauri command | A Rust function the web frontend of a Tauri app can call |
| PyO3 / maturin | Library / build tool for writing Python extension modules in Rust |
| WebAssembly | A portable binary format that browsers and other hosts run at near-native speed |

## Exercises

1. Install Rust with rustup, create a project with `cargo new`, and run `cargo run`, `cargo build --release`, `cargo fmt` and `cargo clippy`. Compare the size and speed of the debug and release binaries for a loop that sums the numbers 1 to 100 million.
2. Write `fn word_counts(text: &str) -> HashMap<String, usize>` that lower-cases words and ignores punctuation. Test it on an English and a Roman Urdu sentence, and print the five most common words.
3. Trigger each of these compiler errors on purpose, read the message, then fix it: use after move (E0382), mutable borrow while a shared borrow is alive (E0502), and returning a reference to a local variable. Write one sentence per error explaining what bug it prevented.
4. Model a ride with an enum `RideState { Requested, DriverAssigned { driver_id: u32 }, InProgress { km: f64 }, Completed { fare: u64 }, Cancelled(String) }`. Write a `next` function that only allows valid transitions and returns `Result<RideState, String>`.
5. Define a trait `PaymentMethod` with `fn pay(&self, paisa: i64) -> Result<String, PayError>` and implement it for `Card`, `Wallet` and `CashOnDelivery`. Store them in a `Vec<Box<dyn PaymentMethod>>` and process an order with each. Use thiserror for `PayError`.
6. Write a CLI with anyhow that reads a CSV of orders, skips invalid lines with a warning, and prints total revenue per city. Add unit tests for the parsing function, including bad input.
7. Use 4 threads with `Arc<Mutex<HashMap<String, u32>>>` to count words in four files. Then rewrite it with `mpsc` channels, where each thread sends its own `HashMap` and the main thread merges them. Which design is simpler?
8. Write a Tokio program that "checks" 50 pharmacy branches concurrently with a `JoinSet`, gives each check a 500 ms `timeout`, and reports how many answered, timed out or failed. Use a random sleep to simulate slow branches.
9. Build the catalogue API from section 68.12. Add `GET /products/low-stock?below=5`, validate input, and write two `#[sqlx::test]` tests that use `oneshot`, one for success and one for a 409 on a duplicate SKU.
10. Convert two of the catalogue queries to `sqlx::query_as!`, run `cargo sqlx prepare`, and build with `SQLX_OFFLINE=true`. Then rename a column in a new migration and observe the compile error.
11. Build the wallet service from section 68.16 and run the concurrency test 20 times in a row. Then remove `FOR UPDATE`, run it again, and explain what the `CHECK (balance >= 0)` constraint does to the failed transfers.
12. Create a Tauri 2 app with a React frontend and a Rust command that lists files in a folder the user picks, returning `Result<Vec<String>, String>`. Build an installer and compare its size with a minimal Electron app.
13. Write a PyO3 module with a `normalize` function for ScamShield messages, install it with `maturin develop --release`, and benchmark it against a pure Python version on 100,000 messages with `timeit`.

## Interview questions

> **Interview:** What problem does Rust's ownership system solve, and how is it different from garbage collection?

Ownership solves memory safety without run-time cost. Each value has exactly one owner, and when that owner goes out of scope the compiler inserts the code that frees the value, so memory is released at a known point and exactly once. Borrowing rules then ensure that references never outlive their values and that you have either many readers or one writer at a time. A garbage collector reaches the same safety goal at run time by tracing which objects are still reachable, which costs CPU, extra memory and occasional pauses, and it does nothing to stop data races. Rust does the checking at compile time, so there are no pauses, memory use is predictable, and the same rules also prevent data races between threads. The cost is a steeper learning curve and occasional fights with the borrow checker.

> **Interview:** Explain the borrowing rules and give a bug they prevent even in single-threaded code.

At any moment a value can have any number of shared references `&T` or exactly one mutable reference `&mut T`, and every reference must be valid for as long as it is used. A classic single-threaded bug they prevent is holding a reference to an element of a vector and then pushing to the vector. The push can reallocate the buffer and free the old one, leaving the reference pointing at freed memory. In C++ this is iterator invalidation and is undefined behaviour. In Rust, the push needs a mutable borrow while a shared borrow is still alive, so the code does not compile, and the fix is to finish using the reference first or to copy the value out.

> **Interview:** When would you use `Box`, `Rc`, `Arc`, `RefCell` and `Mutex`?

`Box<T>` puts a single owned value on the heap, which is needed for recursive types such as trees and for trait objects like `Box<dyn Notifier>`. `Rc<T>` gives shared ownership inside one thread through a reference count, for example nodes of a graph in a UI. `Arc<T>` is the thread-safe version with an atomic count, used to share state between threads or Tokio tasks, such as a connection pool or configuration. `RefCell<T>` allows mutation through a shared reference with borrow rules checked at run time, usually as `Rc<RefCell<T>>` in single-threaded code. `Mutex<T>`, or `RwLock<T>` for read-heavy data, is the multi-threaded equivalent, usually as `Arc<Mutex<T>>`. I would reach for these only after plain ownership and borrowing do not fit.

> **Interview:** What are `Send` and `Sync`, and why can't you send an `Rc` to another thread?

`Send` is a marker trait meaning a value can be moved to another thread, and `Sync` means a value can be shared by reference between threads; formally `T` is `Sync` if `&T` is `Send`. The compiler implements them automatically based on a type's fields, and APIs such as `thread::spawn` and `tokio::spawn` require their closures or futures to be `Send`. `Rc` updates its reference count with ordinary, non-atomic operations, so two threads cloning or dropping it at the same time could corrupt the count and cause a double free or a leak. Therefore `Rc` is neither `Send` nor `Sync`, and the compiler rejects sending it. `Arc` uses atomic operations and is `Send` and `Sync` when its contents are.

> **Interview:** How does error handling in Rust differ from exceptions, and when is it acceptable to panic?

Rust has no exceptions. Recoverable failures are values of type `Result<T, E>`, so a function's signature says it can fail, and the `?` operator returns the error to the caller with an automatic `From` conversion. Missing values use `Option<T>` instead of null. This makes error paths visible and checked by the compiler, and the compiler warns if you ignore a `Result`. Panics are for bugs and broken invariants, such as an index that should always be in range, or for start-up failures where continuing makes no sense. In request handling and anything driven by external input I avoid `unwrap()` and use `?` with typed errors, because, as Cloudflare's November 2025 outage showed, an `unwrap()` on unexpected input can take a whole service down.

> **Interview:** How does async work in Rust, and what is the most common mistake in async code?

An `async fn` compiles into a state machine that implements `Future`. Futures are lazy: nothing happens until they are awaited or spawned on a runtime such as Tokio, which polls them on a small pool of worker threads and parks them while they wait on sockets or timers. This lets one process handle tens of thousands of concurrent connections with little memory. The most common mistake is blocking a worker thread, with `std::thread::sleep`, a synchronous driver or heavy CPU work, which freezes every task on that thread. Another is holding a standard `MutexGuard` across an `.await`. The fixes are async libraries, `tokio::time::sleep`, `spawn_blocking` for CPU work, and keeping lock sections short and free of awaits.

> **Interview:** Walk me through how you would structure a REST API in Axum with PostgreSQL.

I would put the router and state in `lib.rs` so integration tests can use them, with a small `main.rs` that reads configuration, sets up tracing, creates a `PgPool` with sensible limits and timeouts, runs `sqlx::migrate!()` and calls `axum::serve` with graceful shutdown. Handlers live in modules per resource and take extractors such as `State`, `Path`, `Query` and `Json`, validate input after deserialisation, and call SQLx with bound parameters, never formatted strings. A single `AppError` enum built with thiserror implements `IntoResponse`, mapping not found, bad request and conflict to proper status codes while logging database errors and hiding their details. For correctness I would use transactions and constraints in the database, and for safety the `query!` macros with committed `.sqlx` metadata. Tests use `#[sqlx::test]` with `oneshot` against the router, and the service ships as a single binary in a slim Docker image.

> **Interview:** In the wallet service, how do you stop double spending and duplicate transfers?

Each transfer runs in one database transaction. Inside it I lock both wallet rows with `SELECT ... FOR UPDATE`, always in id order so two opposite transfers cannot deadlock, then check the balance, debit, credit and insert a transfer record before committing. Concurrent transfers from the same wallet queue on the row lock, so each sees the balance left by the previous one, and a `CHECK (balance >= 0)` constraint is a last line of defence. Duplicates are handled with an idempotency key generated by the client for each user action and stored with a unique constraint: a retry finds the existing transfer and returns its receipt instead of moving money again. In Rust, any early return drops the transaction and rolls it back automatically, and I test the whole thing with many parallel transfers using a `JoinSet`.

> **Interview:** When would you choose Rust instead of Node.js, Python or Go for a service?

For most CRUD services and prototypes I would pick Node.js, Python or Go, because teams ship faster and hiring is easier. I would choose Rust when the service has strict latency or memory budgets, such as a proxy, a real-time location ingester or a trading or payments core, when it does heavy CPU work like parsing, compression or media processing, or when correctness under concurrency is critical. Rust also fits shared libraries that must be called from Python or JavaScript, Tauri desktop apps, WebAssembly modules and command-line tools shipped as a single binary. Compared with Go, Rust has no garbage collector and stronger compile-time guarantees, at the cost of a steeper learning curve and slower compiles, so the decision depends on whether those guarantees are worth the extra time for this particular system.
