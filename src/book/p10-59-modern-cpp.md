# Chapter 59: Modern C++: C++20/23, CMake, Qt and Game Engines

You may never write a C++ web backend. Yet a lot of the software you use every day runs on C++. The V8 engine that runs your NestJS code is written in C++. So are the Flutter engine that draws your BloodBridge screens, the Chrome browser, most of PostgreSQL's neighbours in the database world (MySQL, MongoDB, ClickHouse), and the core of PyTorch that trains the models in Volume 2. When you run a model on your laptop with Ollama or LM Studio, the code doing the maths is very often **llama.cpp**, a C++ project. Big game engines such as Unreal Engine are written in C++, and so are the trading systems of banks, the firmware of cars and the software in medical scanners.

C++ is used in these places for three reasons. It compiles to native machine code with no virtual machine in between. It gives you exact control over memory: where every object lives, when it is created and when it is destroyed. And it can express high-level ideas (classes, generic code, algorithms) without paying a runtime cost for them. The price is responsibility. C++ does not stop you from reading freed memory or racing two threads on the same variable. When that happens, the program has **undefined behaviour**: the standard says nothing about what happens next, so the program may crash, print rubbish or seem to work until a customer finds the bug.

This chapter teaches **modern C++**, meaning C++11 and later, with a focus on C++20 and C++23. Modern C++ looks very different from the C++ of old textbooks. You will rarely write `new` or `delete`. You will use value types, smart pointers, containers, ranges and `std::expected`, and the compiler will check much of your work. You will also learn the toolchain around the language (compilers, CMake, package managers, sanitizers and tests), the Qt framework for desktop and embedded apps, how Unreal Engine uses C++, and where C++ sits inside the AI tools you already use.

**What you will learn in this chapter**

- Why C++ was created, how the standard is made, and what each version from C++11 to C++23 added
- How source code becomes a program: preprocessing, compiling, linking, headers and translation units
- Installing GCC, Clang or MSVC and building projects with CMake and Ninja
- Types, `auto`, `const` and `constexpr`, functions, lambdas, `std::string_view` and `std::format`
- Value semantics, references and pointers, the stack and the heap
- Classes, RAII, destructors, `std::unique_ptr`, `std::shared_ptr` and the rule of zero
- Move semantics: lvalues and rvalues, `std::move`, move constructors and why `noexcept` matters
- Templates and C++20 concepts
- STL containers and algorithms, and C++20 ranges and views
- Error handling with exceptions, `std::optional`, `std::variant` and C++23 `std::expected`
- Threads, `std::jthread`, mutexes, atomics and data races
- C++20 modules and their real status in compilers and CMake
- AddressSanitizer, UndefinedBehaviorSanitizer and ThreadSanitizer
- Testing with GoogleTest and Catch2, and packages with vcpkg and Conan
- Qt: widgets, QML, signals and slots, and a small desktop app
- A small REST API in C++, Unreal Engine and other game engines
- Where C++ is used in AI: PyTorch, ONNX Runtime, llama.cpp and Python bindings
- How C++ compares with TypeScript, Python and Dart
- A complete ride-hailing fare and driver-matching service with CMake, tests and Docker

> **Analogy:** Think of memory as rooms in a building. TypeScript, Python and Dart are like staying in a **hotel**. You ask for a room, use it, and walk away; housekeeping (the garbage collector) notices later that nobody is using it and cleans it. You never think about keys. C++ is like **managing your own building**. You decide which rooms exist and who holds each key, and nobody cleans up after you. If you forget to empty a room, it stays full forever (a memory leak). If you hand someone a key to a room that has already been given to another tenant, they walk in on a stranger (a dangling pointer). Modern C++ gives you a building manager's rule that fixes most of this: **every room has exactly one responsible owner, and when the owner leaves, the room is emptied automatically.** That rule is called RAII, and we will return to this building throughout the chapter.

## 59.1 The problem C++ solved and a short history

### Why C was not enough

In the 1970s the C language, created by Dennis Ritchie at Bell Labs, became the language for writing operating systems. C is small and close to the hardware. A C `struct` is just bytes in memory, and a C function call is just a jump. That made Unix portable and fast. But C has no way to group data with the functions that act on it, no way to make sure a resource is released, and no way to write one generic container that works for any type. Large C programs end up with long chains of `if (error) goto cleanup;` and many copies of the same list code for different types.

> **The problem it solved:** In 1979 **Bjarne Stroustrup**, a Danish computer scientist working at Bell Labs, wanted to write simulations of distributed systems. He had used **Simula**, a language with classes that made such programs easy to design but ran too slowly. C ran fast but had no classes. He started a project called **"C with Classes"** that added classes to C while keeping C's speed and its ability to talk directly to hardware. In 1983 it was renamed **C++** (`++` is C's increment operator, so the name means "one more than C"). His book *The C++ Programming Language* came out in 1985 with the first commercial compiler, **Cfront**, which translated C++ into C. His design rule, often called the **zero-overhead principle**, still guides the language: what you do not use, you do not pay for, and what you do use, you could not write more efficiently by hand.

### The standard and its versions

C++ is not owned by a company. It is defined by an international standard from **ISO**, written by a committee called **WG21**, where compiler makers, companies and individual experts vote on proposals. Compilers then implement the standard. Since C++11 the committee has shipped a new version every three years.

| Version | Key additions you will use |
|---|---|
| C++98 | First ISO standard: classes, templates, exceptions, the STL containers and algorithms |
| C++03 | Bug-fix release of C++98 |
| C++11 | The big modernisation: `auto`, range-`for`, lambdas, move semantics, `nullptr`, `std::unique_ptr` and `std::shared_ptr`, `std::thread`, `std::unordered_map`, `constexpr`, `override`, variadic templates |
| C++14 | `std::make_unique`, generic lambdas, small fixes |
| C++17 | `std::optional`, `std::variant`, `std::string_view`, `std::filesystem`, structured bindings, `if constexpr`, guaranteed copy elision, parallel algorithms |
| C++20 | Concepts, ranges, coroutines, modules, `std::format`, `std::span`, `std::jthread`, the `<=>` operator, `consteval`, designated initialisers, calendar and time zones in `<chrono>` |
| C++23 | `std::expected`, `std::print`, `std::ranges::to`, `std::views::zip` and `enumerate`, `std::mdspan`, `std::flat_map`, `std::generator`, `import std;`, "deducing this" |

A newer standard does not mean every compiler supports all of it on day one. Large features such as modules took years to reach working compilers. The site **cppreference.com** keeps a "compiler support" table for every feature, and you should check it before relying on something new.

> **Key idea:** "Modern C++" means writing C++11 and later in the style the new features allow: values instead of raw pointers, owners instead of manual `delete`, algorithms instead of hand-written loops, and compile-time checks instead of runtime surprises. Most C++ problems you hear about come from code written in the older style.

### Where C++ is used today

| Field | Examples | Why C++ |
|---|---|---|
| Browsers and runtimes | Chrome, V8, Firefox (C++ and Rust), Node.js core, the Flutter engine | Speed and control over memory |
| Databases and infrastructure | MySQL, MongoDB, ClickHouse, ScyllaDB, Envoy proxy | Predictable latency, no garbage-collection pauses |
| Games | Unreal Engine, Godot's engine, the engine core of Unity | Frame-time budgets of a few milliseconds |
| AI | PyTorch core, TensorFlow core, ONNX Runtime, llama.cpp, whisper.cpp | Fast maths on CPUs and GPUs, called from Python |
| Finance | Low-latency trading, pricing engines | Microseconds matter |
| Embedded and automotive | Car systems, robots, medical devices | Small binaries, direct hardware access |
| Desktop apps | Qt apps, Adobe tools, Microsoft Office (large parts) | Native performance on many platforms |

> **Difference:** **C vs C++.** C is a small procedural language: functions, structs and pointers, with manual memory management through `malloc` and `free`. C++ began as C with classes and is almost a superset of C, but modern C++ adds destructors, templates, a large standard library and automatic resource management. Linux and many embedded systems use C. When you see C code inside a C++ project, it is usually because an older library or an operating-system API is written in C. Do not write C-style C++: use `std::string` instead of `char*` and containers instead of `malloc`.

> **Looking ahead:** C++26 is the next version on the three-year schedule. The committee has voted in **static reflection** (code that can inspect types, members and enums at compile time, which could replace many code generators such as Qt's moc and Unreal's header tool over time), **contracts** (preconditions and postconditions written in function declarations) and `std::execution` for asynchronous work. Expect compilers to roll these out gradually over several years, as happened with C++20. For now, master C++20 and C++23, and follow the compiler support tables on cppreference.com.

> **In one line:** C++ is C with zero-cost abstractions, standardised by ISO every three years, and modern C++ means C++11 and later written with owners, values and compile-time checks.

## 59.2 Installing the toolchain and the first program

### Compilers

A **compiler** turns your source code into machine code for one kind of CPU and operating system. Three compilers matter:

| Compiler | Made by | Main platforms | Command |
|---|---|---|---|
| **GCC** (GNU Compiler Collection) | GNU project | Linux, also Windows via MinGW | `g++` |
| **Clang** (part of LLVM) | LLVM project, with Apple, Google and others | macOS (default), Linux, Windows | `clang++` |
| **MSVC** (Microsoft Visual C++) | Microsoft | Windows | `cl` |

Each compiler comes with a **standard library implementation**: GCC uses **libstdc++**, Clang uses libc++ on macOS and often libstdc++ on Linux, and MSVC uses Microsoft's **STL**. Support for the newest features differs between these libraries, not only between compilers.

Install the tools:

```bash
# Ubuntu or Debian: GCC, make, CMake, Ninja, Clang tools and the debugger
sudo apt update
sudo apt install build-essential cmake ninja-build clang clang-tidy clang-format gdb

# macOS: Apple Clang comes with the Command Line Tools; add CMake and Ninja with Homebrew
xcode-select --install
brew install cmake ninja llvm

# Windows: install "Visual Studio Build Tools" (or Visual Studio Community) with the
# "Desktop development with C++" workload. It includes MSVC, CMake and Ninja.

# Check what you have
g++ --version
clang++ --version
cmake --version
```

For an editor, VS Code with the **clangd** extension (or Microsoft's C/C++ extension) and the **CMake Tools** extension works well. **CLion** from JetBrains and **Visual Studio** on Windows are full C++ IDEs. Qt has its own IDE, **Qt Creator**.

### Hello, world

```cpp
// hello.cpp
#include <iostream>   // brings in std::cout
#include <string>

int main() {
    std::string name = "Willaye";
    std::cout << "Hello, " << name << "!\n";
    return 0;  // 0 means success to the operating system; main may omit this line
}
```

```bash
# Compile with C++23, all common warnings, and optimisation
g++ -std=c++23 -Wall -Wextra -Wpedantic -O2 hello.cpp -o hello
./hello
# Hello, Willaye!
```

Each flag has a job:

- `-std=c++23` chooses the language version. Without it you get the compiler's default, which is often older. Use `-std=c++20` if your compiler is older.
- `-Wall -Wextra -Wpedantic` turn on most warnings. In C++ a warning is often a real bug, so treat warnings seriously. Add `-Werror` in CI to make them fail the build.
- `-O2` turns on optimisation. Use `-O0 -g` while debugging: no optimisation and full debug information.
- `-o hello` names the output file.

`#include <iostream>` copies the declarations of the standard input/output library into your file. `std::` is the **namespace** of the standard library, a prefix that keeps its names apart from yours. `std::cout` is the standard output stream and `<<` sends values to it.

C++23 adds `std::print` in the `<print>` header, which is shorter and faster than streams. It needs a recent standard library (GCC 14 or later, recent Clang with libc++, or recent MSVC):

```cpp
// hello_print.cpp   g++ -std=c++23 hello_print.cpp   (GCC 14+)
#include <print>

int main() {
    std::println("Hello, {}! You have {} new alerts.", "Willaye", 3);
}
```

The `{}` placeholders come from `std::format` (C++20), which works like Python's `str.format`. It is type-safe: the compiler checks the format string against the arguments.

### How a build works: from source to program

A C++ program is built in four steps. Seeing them once makes most build errors easy to read.

```text
 greet.hpp   greet.cpp          main.cpp
     │           │                  │
     └─────┬─────┘                  │  1. PREPROCESS: copy #include files in,
           │                        │     expand macros  (g++ -E)
           ▼                        ▼
   translation unit 1       translation unit 2
           │                        │  2. COMPILE: C++ to assembly  (g++ -S)
           │                        │  3. ASSEMBLE: assembly to machine code
           ▼                        ▼
       greet.o                   main.o       object files  (g++ -c)
           │                        │
           └──────────┬─────────────┘
                      ▼               4. LINK: join object files and libraries,
                   program               connect each call to its definition
```

A **translation unit** is one `.cpp` file after the preprocessor has pasted in all of its headers. The compiler compiles each translation unit on its own and knows nothing about the others. That is why C++ splits code into two kinds of file:

- A **header** (`.hpp` or `.h`) holds **declarations**: "a function called `greet` exists, takes a `std::string_view` and returns a `std::string`". Other files include it.
- A **source file** (`.cpp`) holds **definitions**: the actual body of `greet`. It is compiled once.

```cpp
// greet.hpp
#pragma once              // include this file only once per translation unit
#include <string>
#include <string_view>

std::string greet(std::string_view name);   // declaration only
```

```cpp
// greet.cpp
#include "greet.hpp"      // quotes: look in the project first

std::string greet(std::string_view name) {  // definition
    return "Assalam o Alaikum, " + std::string(name);
}
```

```cpp
// main.cpp
#include <iostream>
#include "greet.hpp"

int main() {
    std::cout << greet("Ayesha") << '\n';
}
```

```bash
g++ -std=c++23 -c greet.cpp -o greet.o   # compile only
g++ -std=c++23 -c main.cpp  -o main.o
g++ greet.o main.o -o app                # link
./app
```

If you change only `main.cpp`, only `main.o` needs rebuilding. This is how large C++ projects avoid recompiling everything, and it is what build tools automate.

The linker enforces the **one definition rule (ODR)**: every function and global variable used by the program must be defined exactly once across all translation units (inline functions and templates may be defined in several, as long as every definition is identical). Define a normal function in a header that two `.cpp` files include, and the linker sees two definitions.

> **Difference:** **Compiler errors vs linker errors.** A compiler error points at a file and line: a typo, a type mismatch, a missing `#include`. A linker error happens after every file compiled, and usually says `undefined reference to 'greet(std::basic_string_view...)'` (GCC/Clang) or `unresolved external symbol` (MSVC). It means something was declared but its definition was never given to the linker: you forgot to compile or link a `.cpp` file, forgot to link a library, or the declaration and definition differ slightly (for example `const` on one and not the other). Compiler errors are about one file; linker errors are about how the files and libraries fit together.

> **Common mistake:** Putting `using namespace std;` in a header file. Every file that includes the header now has all of `std` dumped into its global names, which causes confusing clashes (your `count` or `distance` against `std::count` or `std::distance`). Write `std::` in headers. Inside a single `.cpp` file, or inside a function, a narrow `using std::string;` is fine.

> **Try it:** Run `g++ -std=c++23 -E main.cpp | wc -l` on the file above. The preprocessed translation unit is tens of thousands of lines, because `<iostream>` and `<string>` pull in large parts of the standard library. This is the reason C++ builds are slow, and the reason C++20 added modules (section 59.13).

### Debug and release builds

| Build | Flags (GCC/Clang) | Use |
|---|---|---|
| Debug | `-O0 -g` | Stepping through code in a debugger (`gdb`, `lldb`, VS Code) |
| Release | `-O2` or `-O3`, often `-DNDEBUG` | Production; `NDEBUG` turns off `assert` checks |
| RelWithDebInfo | `-O2 -g` | Production speed with readable crash stacks |
| Sanitizer | `-O1 -g -fsanitize=address,undefined` | Tests and CI, to catch memory bugs (section 59.11) |

> **In one line:** The preprocessor pastes headers in, the compiler turns each `.cpp` into an object file on its own, and the linker joins them, so a missing definition is a linker error and not a compiler error.

## 59.3 CMake: the build system generator

Typing `g++` commands works for three files. A real project has hundreds of files, libraries, tests, several compilers and three operating systems. C++ has no single official build tool like `npm` or `cargo`, but one tool has become the common standard: **CMake**.

> **The problem it solved:** Before CMake, each platform had its own build system: Makefiles on Unix, Visual Studio project files on Windows, Xcode projects on macOS. A cross-platform C++ library had to maintain all of them by hand, and they drifted apart. Around 2000 the company **Kitware** created CMake for the **Insight Toolkit (ITK)**, a medical image-processing library funded by the US National Library of Medicine, which had to build on many platforms. CMake let the developers describe the project once and **generate** the native build files for each platform. Over the next two decades most open-source C++ projects moved to it, and IDEs such as Visual Studio, CLion, Qt Creator and VS Code now open CMake projects directly.

### Generator, not builder

CMake does not compile anything itself. It reads `CMakeLists.txt` and **generates** files for a real build tool: Ninja, Make, Visual Studio or Xcode. That build tool then calls the compiler.

```text
 CMakeLists.txt ──► cmake (configure) ──► build.ninja / Makefile / .sln
                                                 │
                                                 ▼
                                   ninja / make / MSBuild (build)
                                                 │
                                                 ▼
                                    compiler + linker ──► app, libs
```

> **Difference:** **CMake vs Make vs Ninja.** **Make** (1976) reads a `Makefile` of rules ("to build `main.o`, run this command when `main.cpp` changes") and runs them. **Ninja** does the same job with a simpler file format designed to be generated by tools, and it starts builds faster, which is why it is the usual choice today. **CMake** sits one level above both: it describes targets and dependencies in a platform-neutral way and writes the Makefile or `build.ninja` for you. You write CMake; you rarely touch the generated files.

### A first CMakeLists.txt

This project has a library and an app that uses it:

```text
greeter/
├── CMakeLists.txt        the build description
├── CMakePresets.json     named configurations (debug, release)
├── include/
│   └── greeter/
│       └── greet.hpp     public header of the library
├── src/
│   ├── greet.cpp         library code
│   └── main.cpp          the app
└── tests/
    └── greet_test.cpp    unit tests (section 59.13)
```

```cmake
# CMakeLists.txt
cmake_minimum_required(VERSION 3.25)       # oldest CMake that may build this project
project(greeter VERSION 1.0 LANGUAGES CXX)  # name, version, and that we use C++

# Use C++23 everywhere, fail if the compiler cannot, and do not use GNU extensions.
set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# A library target built from greet.cpp
add_library(greeter_lib src/greet.cpp)
# Anyone who links greeter_lib also gets include/ on their include path.
target_include_directories(greeter_lib PUBLIC include)
# Warnings for this target only
if(MSVC)
  target_compile_options(greeter_lib PRIVATE /W4)
else()
  target_compile_options(greeter_lib PRIVATE -Wall -Wextra -Wpedantic)
endif()

# The program, linked against the library
add_executable(greeter src/main.cpp)
target_link_libraries(greeter PRIVATE greeter_lib)
```

Configure, build and run:

```bash
# Configure: read CMakeLists.txt, generate Ninja files into build/
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release

# Build: run Ninja through CMake (works with any generator)
cmake --build build

# Run
./build/greeter

# Run the tests registered with CTest (section 59.13)
ctest --test-dir build --output-on-failure
```

`-S` is the source folder and `-B` the build folder. Keeping builds in a separate folder (an **out-of-source build**) means you can delete `build/` at any time and start fresh. Add `build/` to `.gitignore`.

### Modern CMake: targets and their properties

Old CMake scripts set global variables such as `CMAKE_CXX_FLAGS` and `include_directories(...)`, which then applied to everything. **Modern CMake** (3.x style) attaches settings to **targets**, and each setting has a **scope keyword**:

| Keyword | Used when building this target | Passed to targets that link it |
|---|---|---|
| `PRIVATE` | Yes | No |
| `INTERFACE` | No | Yes |
| `PUBLIC` | Yes | Yes |

`target_include_directories(greeter_lib PUBLIC include)` means "`greeter_lib` needs `include/`, and so does anyone who uses it, because its public headers live there". `target_link_libraries(greeter PRIVATE greeter_lib)` means the app uses the library internally. Getting these keywords right keeps dependencies from leaking everywhere.

> **Difference:** **`PUBLIC` vs `PRIVATE` vs `INTERFACE` in CMake.** Ask one question: does the user of my target need this too? If your public header includes `<nlohmann/json.hpp>`, users need the JSON library, so link it `PUBLIC`. If only your `.cpp` files use it, link it `PRIVATE`. A header-only library has nothing to compile itself, so it is declared with `add_library(name INTERFACE)` and all its settings are `INTERFACE`.

### Presets: named configurations

Typing the same `-D` options every time is error-prone. `CMakePresets.json`, checked into Git, gives them names:

```json
{
  "version": 6,
  "configurePresets": [
    {
      "name": "debug",
      "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/debug",
      "cacheVariables": {
        "CMAKE_BUILD_TYPE": "Debug",
        "CMAKE_EXPORT_COMPILE_COMMANDS": "ON"
      }
    },
    {
      "name": "release",
      "inherits": "debug",
      "binaryDir": "${sourceDir}/build/release",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Release" }
    }
  ],
  "buildPresets": [
    { "name": "debug", "configurePreset": "debug" },
    { "name": "release", "configurePreset": "release" }
  ],
  "testPresets": [
    { "name": "debug", "configurePreset": "debug", "output": { "outputOnFailure": true } }
  ]
}
```

```bash
cmake --preset debug          # configure
cmake --build --preset debug  # build
ctest --preset debug          # test
```

`CMAKE_EXPORT_COMPILE_COMMANDS` writes `compile_commands.json`, a list of the exact compiler command for every file. Editor tools such as **clangd** and **clang-tidy** read it to understand your code, so turn it on.

> **Common mistake:** Adding `-std=c++20` or `-I` flags by hand to `CMAKE_CXX_FLAGS`. These flags then reach every target, including third-party code, and they do not work with MSVC, which uses different flag syntax. Use `set(CMAKE_CXX_STANDARD 23)` or `target_compile_features(app PRIVATE cxx_std_23)` for the standard, and `target_include_directories` for paths. CMake then writes the right flag for each compiler.

> **In one line:** CMake describes targets once and generates native build files for Ninja, Make or Visual Studio, and modern CMake puts every setting on a target with a `PUBLIC`, `PRIVATE` or `INTERFACE` scope.

## 59.4 Syntax, types, control flow and functions

### Variables and basic types

C++ is **statically typed**: every variable has a type fixed at compile time, like TypeScript with `strict` on, except that the types are real and checked by the compiler that produces the machine code.

```cpp
// types.cpp
#include <cstdint>    // fixed-width integers such as std::int64_t
#include <iostream>
#include <string>

int main() {
    int count = 3;                 // at least 16 bits; 32 on all common platforms
    std::int64_t paisa = 150'000;  // exactly 64 bits; ' is a digit separator (C++14)
    double rating = 4.7;           // 64-bit floating point
    bool in_stock = true;
    char grade = 'A';              // one byte
    std::string city = "Lahore";   // owning, growable text

    auto total = paisa * count;    // auto: the compiler infers std::int64_t
    const double tax_rate = 0.17;  // const: cannot change after initialisation

    int narrow{7};                 // brace initialisation
    // int bad{4.7};               // compile error: braces refuse narrowing 4.7 to int

    std::cout << city << ": " << total << " paisa, rating " << rating
              << ", grade " << grade << ", in stock " << std::boolalpha << in_stock
              << ", tax " << tax_rate << ", n " << narrow << '\n';
}
```

| C++ type | Size on common platforms | Like in TypeScript / Dart / Python |
|---|---|---|
| `int` | 32 bits | `number` (but integer only) / `int` / `int` (Python ints never overflow) |
| `std::int64_t` | 64 bits | `bigint`-like range / `int` / `int` |
| `std::size_t` | 64 bits on 64-bit systems, unsigned | Used for sizes and indexes |
| `double` | 64 bits | `number` / `double` / `float` |
| `bool` | 1 byte | `boolean` / `bool` / `bool` |
| `char` | 1 byte | No direct equivalent; one byte of text |
| `std::string` | Owns its bytes | `string` / `String` / `str` |

> **Warning:** Integer overflow behaves differently by type. **Unsigned** integers wrap around by definition: `0u - 1` is the largest unsigned value. **Signed** integer overflow, such as adding 1 to the largest `int`, is **undefined behaviour**: the optimiser is allowed to assume it never happens, and code that relies on it can be removed. For money, use `std::int64_t` in the smallest unit (paisa or cents) and check limits; never use `double` for money (Chapter 1 explains why).

### const, constexpr and consteval

```cpp
// compile_time.cpp
#include <array>
#include <iostream>

constexpr int square(int x) { return x * x; }     // may run at compile time
consteval int cube(int x) { return x * x * x; }   // C++20: must run at compile time

int main() {
    constexpr int side = square(12);              // computed by the compiler
    std::array<int, square(3)> grid{};            // array size must be a constant: 9
    static_assert(cube(3) == 27);                 // checked during compilation

    int n = 0;
    std::cin >> n;
    std::cout << side << ' ' << grid.size() << ' ' << square(n) << '\n';  // run-time call
    // cube(n);  // error: n is not known at compile time
}
```

> **Difference:** **`const` vs `constexpr` vs `consteval`.** `const` means "this variable will not change after it is set", and the value may be known only at run time, such as a value read from a file. `constexpr` on a variable means "this value is known at compile time"; on a function it means "this function can be run at compile time when its arguments are constants, and at run time otherwise". `consteval` (C++20) means "this function must run at compile time; calling it with run-time values is an error". Use `const` by default for anything that does not change, `constexpr` for real constants and small pure helpers.

### Strings, string_view and format

```cpp
// strings.cpp
#include <format>        // C++20
#include <iostream>
#include <string>
#include <string_view>

// string_view: a cheap, read-only view of characters owned by someone else.
bool is_pk_mobile(std::string_view phone) {
    return phone.size() == 11 && phone.starts_with("03");   // starts_with is C++20
}

int main() {
    std::string name = "Ayesha";
    name += " Khan";                                  // strings grow as needed
    std::string upper_first = name.substr(0, 6);      // copy of part of the string

    std::cout << std::format("{} has {} characters\n", name, name.size());
    std::cout << std::format("Price: Rs {:.2f}\n", 1499.5);   // two decimals
    std::cout << std::format("{:>8}|{:<8}|\n", "right", "left");
    std::cout << upper_first << ' ' << std::boolalpha << is_pk_mobile("03001234567") << '\n';
}
```

> **Difference:** **`std::string` vs `std::string_view` vs `const char*`.** `std::string` **owns** its characters on the heap (or inside itself for short strings) and frees them when it is destroyed. `std::string_view` (C++17) is just a pointer and a length that **looks at** characters owned by something else; it is cheap to pass and never allocates. `const char*` is the C-style pointer to a zero-terminated array, which you need only for C APIs. Take `std::string_view` as a function parameter when you only read text, store `std::string` in classes, and never return a `string_view` that points into a local `std::string`, because that string dies when the function returns.

### Control flow

Most control flow looks like TypeScript. A few C++ forms are worth knowing:

```cpp
// control.cpp
#include <iostream>
#include <map>
#include <string>
#include <vector>

enum class OrderStatus { Placed, Cooking, OnTheWay, Delivered };   // scoped enum

std::string label(OrderStatus s) {
    switch (s) {   // with -Wall, the compiler warns if you forget a case
        case OrderStatus::Placed:   return "Placed";
        case OrderStatus::Cooking:  return "Cooking";
        case OrderStatus::OnTheWay: return "On the way";
        case OrderStatus::Delivered: return "Delivered";
    }
    return "Unknown";
}

int main() {
    std::vector<int> prices{450, 1200, 300};
    for (int p : prices) std::cout << p << ' ';          // range-based for
    std::cout << '\n';

    std::map<std::string, int> stock{{"panadol", 40}, {"brufen", 0}};
    for (const auto& [medicine, qty] : stock) {          // structured bindings (C++17)
        std::cout << medicine << " = " << qty << '\n';
    }

    // if with an initialiser (C++17): it lives only inside the if/else
    if (auto it = stock.find("brufen"); it != stock.end() && it->second == 0) {
        std::cout << it->first << " is out of stock\n";
    }

    std::cout << label(OrderStatus::OnTheWay) << '\n';

    int tries = 0;
    while (tries < 3) ++tries;
    std::cout << "tries: " << tries << '\n';
}
```

`enum class` is a **scoped enumeration**: you must write `OrderStatus::Cooking`, and it does not turn into an `int` by accident. Prefer it to the old plain `enum`.

### Functions, parameters and lambdas

How you pass an argument is a decision in C++, not an accident:

```cpp
// functions.cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

// By value: the function gets its own copy. Good for small types like int or double.
int add_tax(int paisa, int percent = 17) {              // default argument
    return paisa + paisa * percent / 100;
}

// By const reference: no copy, read-only. Good for big types like vectors or strings.
double average(const std::vector<int>& values) {
    if (values.empty()) return 0.0;
    long long sum = 0;
    for (int v : values) sum += v;
    return static_cast<double>(sum) / static_cast<double>(values.size());
}

// By non-const reference: the function changes the caller's object.
void apply_discount(std::vector<int>& prices, int percent) {
    for (int& p : prices) p -= p * percent / 100;
}

// Overloading: same name, different parameter types.
std::string describe(int n) { return "int " + std::to_string(n); }
std::string describe(const std::string& s) { return "text " + s; }

// [[nodiscard]]: warn if the caller ignores the result.
[[nodiscard]] bool reserve_seat(int seat) { return seat > 0; }

int main() {
    std::vector<int> prices{1000, 2500, 400};
    apply_discount(prices, 10);
    std::cout << add_tax(1000) << ' ' << average(prices) << '\n';
    std::cout << describe(5) << ", " << describe(std::string("five")) << '\n';
    if (!reserve_seat(3)) std::cout << "failed\n";

    // Lambdas: [captures](parameters) { body }
    int limit = 1000;
    auto cheap = [limit](int p) { return p < limit; };    // captures limit by copy
    auto n = std::count_if(prices.begin(), prices.end(), cheap);
    std::cout << n << " cheap item(s)\n";

    int calls = 0;
    auto counter = [&calls]() { ++calls; };               // captures calls by reference
    counter();
    counter();
    std::cout << "calls: " << calls << '\n';
}
```

| Parameter form | Copies? | Can change caller's object? | Use for |
|---|---|---|---|
| `T x` | Yes | No | Small types (`int`, `double`, `std::string_view`), or when you need your own copy |
| `const T& x` | No | No | Large types you only read |
| `T& x` | No | Yes | "Out" parameters you mean to change |
| `T&& x` | No | Takes over its contents | Move-only sinks (section 59.7) |

> **Common mistake:** Capturing by reference in a lambda that outlives the variable. `[&]` captures every used local variable by reference. If the lambda is stored and called later (in a thread, a callback or a Qt signal), the locals may already be destroyed and the lambda reads freed stack memory. TypeScript closures keep their variables alive; C++ lambdas do not. For lambdas that outlive the current scope, capture by value (`[=]` or `[limit]`) or capture a smart pointer.

> **In one line:** C++ types are fixed at compile time, `auto` lets the compiler fill them in, and you choose for each parameter whether it is copied, read through a `const&`, or changed through a `&`.

## 59.5 Value semantics, references and pointers

### Values by default

In TypeScript, Dart and Python, a variable that holds an object really holds a **reference** to it. Assigning it to another variable gives you two names for the same object. In C++, objects are **values** by default. Assigning one to another makes an independent copy.

```cpp
// values.cpp
#include <iostream>
#include <string>
#include <vector>

struct Cart {
    std::string owner;
    std::vector<int> item_prices;
};

int main() {
    Cart a{"Sara", {500, 700}};
    Cart b = a;                  // a full, independent copy
    b.item_prices.push_back(900);

    std::cout << a.item_prices.size() << ' ' << b.item_prices.size() << '\n';  // 2 3
}
```

The same code in TypeScript (`const b = a; b.itemPrices.push(900)`) changes `a` too. Value semantics make C++ code easier to reason about, because nothing else can change your copy behind your back, and the compiler can keep values in registers or on the stack.

### The stack and the heap

Chapter 1 introduced the **stack** and the **heap**. In C++ you choose between them yourself.

- A local variable such as `Cart a` lives on the **stack**. It is created when its line runs and destroyed automatically at the closing `}` of its scope. Stack memory is very fast.
- Memory from the **heap** has a lifetime that you control. Containers like `std::vector` and `std::string` keep a small object on the stack that owns a block on the heap, and they free it in their destructor.

```text
 stack (function main)               heap
 ┌────────────────────────┐          ┌───────────────────────┐
 │ Cart a                 │          │ "Sara" (short strings │
 │   owner ───────────────┼─ ─ ─ ─ ─►│  often stay inline)   │
 │   item_prices          │          ├───────────────────────┤
 │     data ──────────────┼─────────►│ 500 │ 700 │           │
 │     size = 2, cap = 2  │          └───────────────────────┘
 └────────────────────────┘
   destroyed at }  ──► vector's destructor frees its heap block
```

### References

A **reference** is another name for an existing object. It must be bound when it is created and can never be re-bound or be null.

```cpp
int stock = 10;
int& ref = stock;     // ref is another name for stock
ref -= 3;             // stock is now 7
const int& view = stock;  // read-only name
```

### Pointers

A **pointer** holds the memory address of an object. It can be null (`nullptr`), can be changed to point somewhere else, and must be **dereferenced** with `*` (or `->` for members) to reach the object.

```cpp
// pointers.cpp
#include <iostream>

struct Rider { int id; double lat; double lon; };

void move_north(Rider* r) {        // a pointer may be null, so check it
    if (r == nullptr) return;
    r->lat += 0.001;               // -> is (*r).lat
}

int main() {
    Rider r{7, 24.86, 67.00};
    Rider* p = &r;                 // & here means "address of"
    move_north(p);
    move_north(nullptr);           // safe: the function checks
    std::cout << p->id << ' ' << (*p).lat << '\n';
}
```

> **Difference:** **References vs pointers.** A reference (`T&`) always refers to a valid object, cannot be null and cannot be re-pointed, so it is the default way to give a function access to an object it does not own. A pointer (`T*`) can be null and can change, so use it when "no object" is a valid answer or when you need to re-point it, for example in a linked data structure. In modern C++, a raw pointer **never owns** memory: ownership is expressed with containers and smart pointers (section 59.6). A raw `T*` just means "I can see this object, someone else owns it".

> **Warning:** A **dangling** reference or pointer refers to an object that has already been destroyed. Reading through it is undefined behaviour, and it is the most common source of security holes in C and C++ programs. The classic case is returning a reference to a local variable: `const std::string& name() { std::string s = "x"; return s; }`. The compiler warns about this simple case, but not about every case. Return by value instead; the compiler makes this cheap (section 59.7).

> **In one line:** C++ objects are values that copy on assignment, live on the stack unless something owns heap memory for them, and are reached through references (never null) or non-owning raw pointers (maybe null).

## 59.6 Classes, RAII and smart pointers

### Classes, constructors and destructors

`struct` and `class` are the same thing in C++, except that members of a `struct` are public by default and members of a `class` are private by default. By convention, `struct` is used for plain data and `class` for types that protect an invariant.

```cpp
// account.cpp
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>

class Wallet {
public:
    // Constructor with a member initialiser list (runs before the body)
    Wallet(std::string owner, std::int64_t balance_paisa)
        : owner_(std::move(owner)), balance_(balance_paisa) {
        if (balance_ < 0) throw std::invalid_argument("negative opening balance");
    }

    void deposit(std::int64_t paisa) {
        if (paisa <= 0) throw std::invalid_argument("deposit must be positive");
        balance_ += paisa;
    }

    bool withdraw(std::int64_t paisa) {
        if (paisa <= 0 || paisa > balance_) return false;
        balance_ -= paisa;
        return true;
    }

    // const member function: promises not to change the object
    std::int64_t balance() const { return balance_; }
    const std::string& owner() const { return owner_; }

    // Comparison operators generated by the compiler (C++20)
    bool operator==(const Wallet&) const = default;

private:
    std::string owner_;        // trailing _ marks members, a common convention
    std::int64_t balance_{0};  // the invariant: never negative
};

int main() {
    Wallet w{"Bilal", 50'000};
    w.deposit(20'000);
    std::cout << w.owner() << ' ' << w.withdraw(100'000) << ' ' << w.balance() << '\n';
}
```

A **destructor**, written `~Wallet()`, runs automatically when an object's lifetime ends: at the end of its scope for a local, when its owner is destroyed for a member, or when a container removes it. Destructors run in the reverse order of construction. This is the most important feature in C++.

### RAII: resources tied to lifetimes

**RAII** stands for *Resource Acquisition Is Initialisation*, a clumsy name for a simple rule: **acquire a resource in a constructor and release it in the destructor**. Because destructors always run when a scope ends, whether by `return`, by reaching `}` or by an exception, the resource can never leak. This is the "one owner, emptied automatically when the owner leaves" rule from the building analogy.

```cpp
// raii.cpp
#include <cstdio>
#include <iostream>
#include <stdexcept>
#include <string>

// Wraps a C FILE* so it is always closed.
class File {
public:
    File(const std::string& path, const char* mode) : f_(std::fopen(path.c_str(), mode)) {
        if (!f_) throw std::runtime_error("cannot open " + path);
    }
    ~File() { std::fclose(f_); }              // always runs

    File(const File&) = delete;               // copying would close the file twice
    File& operator=(const File&) = delete;

    void write(const std::string& line) { std::fputs(line.c_str(), f_); }

private:
    std::FILE* f_;
};

int main() {
    try {
        File log("audit.log", "a");
        log.write("login ok\n");
        throw std::runtime_error("something failed");   // log is still closed
    } catch (const std::exception& e) {
        std::cout << "error: " << e.what() << '\n';
    }
}
```

The standard library is built on RAII: `std::vector` frees memory, `std::ifstream` closes files, `std::lock_guard` unlocks mutexes, `std::jthread` joins threads. Compare this with TypeScript's `try/finally` or Python's `with`: in C++ the cleanup belongs to the type, so users cannot forget it.

> **Difference:** **Destructors vs garbage collection vs `finally`/`with`.** A garbage collector (TypeScript, Dart, Python, Java) frees **memory** at some later time it chooses, and does nothing reliable for files, sockets or locks, which is why those languages need `finally`, `with` or `using`. A C++ destructor runs at an exact, known point, the end of the owner's scope, and it handles **any** resource, not only memory. The cost is that you must think about ownership; the gain is predictable timing and no collector pauses.

### Smart pointers

Sometimes an object must live on the heap: it is large, its type is chosen at run time (polymorphism), or its lifetime does not match one scope. Old C++ used `new` and `delete` for this, and every missed `delete` was a leak. Modern C++ uses **smart pointers** from `<memory>`, which are RAII owners of heap objects.

```cpp
// smart.cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Notifier {
    virtual ~Notifier() = default;                 // virtual destructor: needed for bases
    virtual void send(const std::string& msg) = 0; // pure virtual: an interface
};

struct SmsNotifier final : Notifier {
    void send(const std::string& msg) override { std::cout << "SMS: " << msg << '\n'; }
};

struct PushNotifier final : Notifier {
    void send(const std::string& msg) override { std::cout << "Push: " << msg << '\n'; }
};

struct Session { std::string user; };

int main() {
    // unique_ptr: exactly one owner. Freed when the owner goes away.
    std::vector<std::unique_ptr<Notifier>> channels;
    channels.push_back(std::make_unique<SmsNotifier>());
    channels.push_back(std::make_unique<PushNotifier>());
    for (const auto& c : channels) c->send("Your blood request was accepted");

    std::unique_ptr<Notifier> moved = std::move(channels[0]);   // ownership moves
    std::cout << std::boolalpha << (channels[0] == nullptr) << '\n';  // true

    // shared_ptr: shared ownership with a reference count.
    auto session = std::make_shared<Session>(Session{"donor-42"});
    std::shared_ptr<Session> other = session;                   // count is now 2
    std::cout << session.use_count() << '\n';

    // weak_ptr: observes without owning; must be locked before use.
    std::weak_ptr<Session> watcher = session;
    session.reset();
    other.reset();                                              // count 0: freed
    std::cout << (watcher.lock() ? "alive" : "gone") << '\n';
}
```

| Smart pointer | Owners | Cost | Use for |
|---|---|---|---|
| `std::unique_ptr<T>` | One, can be moved | Same as a raw pointer | The default for any heap object |
| `std::shared_ptr<T>` | Many, counted | A control block and atomic count updates | Truly shared lifetime, such as a cache entry used by several threads |
| `std::weak_ptr<T>` | None, observes a `shared_ptr` | Small | Breaking cycles, caches that should not keep objects alive |

> **Difference:** **`unique_ptr` vs `shared_ptr`.** `unique_ptr` says "I am the only owner"; it cannot be copied, only moved, and it costs nothing extra over a raw pointer. `shared_ptr` says "whoever is last frees it"; copies increase a reference count that is updated atomically so it is safe across threads, which costs time. Start with `unique_ptr` and switch to `shared_ptr` only when you can name two owners whose lifetimes you cannot order. Two `shared_ptr`s pointing at each other never reach zero and leak, so one side of such a cycle should be a `weak_ptr`.

> **Common mistake:** Forgetting the `virtual` destructor in a base class. If `Notifier` had no virtual destructor, destroying a `SmsNotifier` through a `std::unique_ptr<Notifier>` would call only `Notifier`'s destructor, which is undefined behaviour and leaks whatever the derived class owns. Any class meant to be used through a base pointer needs `virtual ~Base() = default;`.

### The rule of zero, three and five

A class can define five **special member functions** that control copying, moving and destruction: the destructor, copy constructor, copy assignment, move constructor and move assignment. The guidelines are:

- **Rule of zero:** if your members are all RAII types (`std::string`, `std::vector`, `std::unique_ptr`), write none of the five. The compiler-generated versions do the right thing. This is the normal case, as in `Wallet` above.
- **Rule of five:** if you write a destructor because the class owns a raw resource (like `File`), you must also decide about the other four: delete them or define them.

> **From the past:** C++98 shipped one smart pointer, **`std::auto_ptr`**. To make it the only owner, its *copy* operations secretly moved ownership: after `auto_ptr<T> b = a;`, the pointer `a` became null. Code that looked like a copy silently emptied the source, and putting `auto_ptr` into standard containers or passing it to algorithms that copy elements was a recipe for crashes. The language had no way to say "move" until C++11 added move semantics and `std::unique_ptr`, which can be moved but refuses to be copied. C++11 **deprecated** `auto_ptr` and C++17 **removed** it from the standard. The lesson: an operation should do what its syntax says, and the type system should refuse the dangerous version.

> **Real-world example:** A **hospital** system that controls lab machines through a vendor's C library could wrap every device handle in a small RAII class, just like `File`. The constructor opens the connection, the destructor closes it, and copying is deleted. If a test-result parser throws halfway through, the connection is still closed, so the machine is not left locked for the next patient. Patient records held by the program are `std::string`s and `std::vector`s, which free themselves.

> **In one line:** RAII ties every resource to an owner's lifetime, so cleanup runs automatically at the end of a scope, and `std::unique_ptr` is the default owner for anything on the heap.

## 59.7 Move semantics

### Copying is sometimes waste

Copying a `std::vector` of a million GPS points copies a million points. Often the source is about to be thrown away anyway, for example a temporary returned from a function. **Move semantics** (C++11) let the new object **steal** the source's heap buffer instead: copy three pointers, set the source's pointers to empty, done.

```text
 copy:  src [ptr]──► 1,000,000 points
        dst [ptr]──► a new copy of 1,000,000 points   (slow, more memory)

 move:  src [null]
        dst [ptr]──► the same 1,000,000 points        (three pointers copied)
```

### lvalues, rvalues and std::move

An **lvalue** is an expression with a name and an address you can take, like a variable `route`. An **rvalue** is a temporary that is about to disappear, like the result of `make_route()` or `a + b`. An **rvalue reference** `T&&` binds only to rvalues, so a function taking `T&&` knows it may steal from its argument.

`std::move(x)` does not move anything. It is a cast that says "treat `x` as an rvalue; I promise I no longer need its value". The actual move happens in the move constructor or move assignment of the type that receives it.

```cpp
// move.cpp
#include <iostream>
#include <string>
#include <utility>
#include <vector>

struct Route {
    std::string rider;
    std::vector<double> points;

    Route(std::string r, std::vector<double> p) : rider(std::move(r)), points(std::move(p)) {}

    Route(const Route& other) : rider(other.rider), points(other.points) {
        std::cout << "copy\n";
    }
    Route(Route&& other) noexcept
        : rider(std::move(other.rider)), points(std::move(other.points)) {
        std::cout << "move\n";
    }
};

Route make_route() {
    return Route{"rider-9", std::vector<double>(1'000'000, 0.0)};  // no copy, no move
}

int main() {
    Route a = make_route();       // guaranteed copy elision (C++17): prints nothing
    Route b = a;                  // copy: a is still needed
    Route c = std::move(a);       // move: we promise not to use a's value again

    std::vector<Route> routes;
    routes.reserve(2);
    routes.push_back(std::move(b));          // move into the vector
    routes.emplace_back("rider-3", std::vector<double>{1.0, 2.0});  // built in place
    std::cout << c.points.size() << ' ' << routes.size() << '\n';
}
```

The program prints `copy`, `move`, `move` and then `1000000 2`. The rule-of-zero version of `Route`, with no hand-written copy or move constructor, would do the same moves silently; the printouts are only there to show you what happens.

Three details matter in practice:

- **Copy elision.** Since C++17, returning a temporary of the same type (`return Route{...};`) is guaranteed not to copy or move; the object is built directly in the caller's variable. Returning a named local (`Route r; ...; return r;`) is usually elided too (named return value optimisation), and if not, it is moved automatically. So return by value, and never write `return std::move(local);`, which can block the optimisation.
- **`noexcept` on moves.** When a `std::vector` grows, it moves its elements into the new buffer only if the move constructor is `noexcept`; otherwise it copies them, so that an exception halfway through cannot lose data. A move constructor without `noexcept` can make vector growth much slower. Compiler-generated moves are `noexcept` when the members' moves are.
- **`emplace_back`** builds the element inside the vector from constructor arguments, avoiding even a move.

> **Common mistake:** Using an object after moving from it. After `Route c = std::move(a);`, the standard library guarantees that `a.points` is in a **valid but unspecified state**: you may destroy it or assign a new value to it, but you must not rely on its contents. It may well be empty, or not. Reading `a.points.size()` and expecting zero is a bug that tools such as clang-tidy's `bugprone-use-after-move` check can find.

> **Difference:** **Copy vs move.** A copy leaves the source untouched and gives the destination its own duplicate of every resource, so its cost grows with the size of the data. A move transfers the resources from source to destination in constant time and leaves the source valid but with unspecified contents. Use a copy when both objects are still needed; use a move (implicitly for temporaries, `std::move` for named objects) when the source is finished.

> **In one line:** Move semantics let an object take over the heap buffers of a temporary or a `std::move`d value in constant time, and `std::move` is only a cast that permits it.

## 59.8 Templates and concepts

### Templates

A **template** is code with a type (or value) left as a parameter. The compiler stamps out a separate, fully typed copy for each type you use, which is called **instantiation**. This is how `std::vector<int>` and `std::vector<std::string>` come from one definition, and why they run as fast as hand-written code for each type.

```cpp
// templates.cpp
#include <iostream>
#include <string>
#include <vector>

template <typename T>
T largest(const std::vector<T>& items) {     // works for any T that supports <
    T best = items.at(0);
    for (const T& x : items) if (best < x) best = x;
    return best;
}

template <typename T, std::size_t N>
struct RingBuffer {                          // a class template with a value parameter
    T data[N]{};
    std::size_t next = 0;
    void push(const T& v) { data[next++ % N] = v; }
};

int main() {
    std::cout << largest(std::vector<int>{3, 9, 4}) << '\n';            // T = int
    std::cout << largest(std::vector<std::string>{"b", "c", "a"}) << '\n';  // T = std::string

    RingBuffer<double, 3> last_speeds;       // keeps the last 3 GPS speeds
    for (double s : {10.0, 20.0, 30.0, 40.0}) last_speeds.push(s);
    std::cout << last_speeds.data[0] << '\n';  // 40: the oldest value was overwritten
}
```

Template code must be visible wherever it is used, so templates usually live entirely in headers. TypeScript generics are erased after type checking and Java generics share one compiled body; C++ templates generate real code per type. That gives speed and also long compile times and, before C++20, very long error messages.

### Concepts (C++20)

Before C++20, calling `largest` with a type that has no `<` produced pages of errors from deep inside the template. A **concept** is a named compile-time requirement on a type. It turns those pages into one clear message at the call site, and it documents what the template needs.

```cpp
// concepts.cpp
#include <concepts>
#include <iostream>
#include <string>

// A custom concept: T must have .price() returning something convertible to long long.
template <typename T>
concept Priced = requires(const T& item) {
    { item.price() } -> std::convertible_to<long long>;
};

struct Medicine { long long price() const { return 12'000; } };
struct Note { std::string text; };

// Three equivalent ways to use a concept:
template <Priced T>
long long with_tax(const T& item) { return item.price() * 117 / 100; }

template <typename T>
    requires std::integral<T>
T half(T n) { return n / 2; }

auto twice(std::floating_point auto x) { return x * 2; }   // abbreviated template

int main() {
    std::cout << with_tax(Medicine{}) << ' ' << half(9) << ' ' << twice(1.25) << '\n';
    // with_tax(Note{"hi"});  // error: 'Note' does not satisfy 'Priced'
    // half(2.5);             // error: 'double' does not satisfy 'std::integral'
}
```

The standard library provides many concepts in `<concepts>`, `<iterator>` and `<ranges>`: `std::integral`, `std::floating_point`, `std::same_as`, `std::convertible_to`, `std::totally_ordered`, `std::invocable`, `std::ranges::range` and more.

> **Difference:** **C++ templates vs TypeScript generics.** TypeScript generics exist only during type checking and are erased, so one JavaScript function serves every type, and constraints such as `T extends { price(): number }` are checked structurally. C++ templates generate separate machine code for each type, so there is no runtime cost and the code can depend on the type's size or operations, but binaries and compile times grow. C++20 concepts play the role of TypeScript's `extends` constraints, checked at compile time against what the type can actually do.

> **From the past:** C++98 included a feature called **exported templates** (`export template`), meant to let you put template bodies in `.cpp` files like normal functions. It turned out to be very hard to implement. Only one compiler front end, from the **Edison Design Group (EDG)**, ever shipped it, after years of work, and its engineers reported that it gave users little benefit. Other compiler makers never implemented it, and **C++11 removed it** from the standard. The committee learned to ask for working implementations before standardising big features, and that lesson shaped how modules were designed for C++20 two decades later.

> **In one line:** Templates generate type-specific code at compile time, and C++20 concepts state what a template needs from its types so that mistakes produce short, readable errors.

## 59.9 STL containers, algorithms and ranges

> **The problem it solved:** In the 1980s and early 1990s, **Alexander Stepanov** worked on **generic programming**: writing algorithms once, independent of the container they work on, without losing speed. With **Meng Lee** at Hewlett-Packard he built the **Standard Template Library (STL)**, where containers expose **iterators** and algorithms work on any pair of iterators. The C++ committee accepted it into the draft standard in 1994, and it became the core of the C++98 library. That is why `std::sort` works on a `std::vector`, a `std::array`, a `std::deque` or a plain array.

### Containers

| Container | What it is | Lookup | Insert | Notes |
|---|---|---|---|---|
| `std::vector<T>` | Dynamic array, contiguous | O(1) by index | O(1) amortised at the end | **The default choice.** Cache-friendly |
| `std::array<T, N>` | Fixed-size array | O(1) | Not resizable | Size known at compile time, no heap |
| `std::string` | Characters, contiguous | O(1) | O(1) amortised at the end | Small strings are often stored inline |
| `std::deque<T>` | Double-ended queue | O(1) | O(1) at both ends | Good for queues |
| `std::unordered_map<K, V>` | Hash table | O(1) average | O(1) average | Like JS `Map`, Python `dict`; no order |
| `std::map<K, V>` | Sorted map, usually a red-black tree | O(log n) | O(log n) | Ordered iteration, range queries |
| `std::set<T>` / `std::unordered_set<T>` | Unique keys | O(log n) / O(1) average | Same | Membership tests |
| `std::flat_map<K, V>` (C++23) | Sorted map stored in vectors | O(log n) | O(n) | Fast lookups and iteration for read-heavy maps |
| `std::span<T>` (C++20) | Non-owning view of contiguous elements | O(1) | None | Pass "any array of T" to a function |

Chapter 6 (Data Structures) explains the structures behind these. The STL guarantees the complexity of each operation, not the implementation.

```cpp
// containers.cpp
#include <iostream>
#include <map>
#include <span>
#include <string>
#include <unordered_map>
#include <vector>

double total(std::span<const double> amounts) {   // accepts vector, array, C array
    double sum = 0;
    for (double a : amounts) sum += a;
    return sum;
}

int main() {
    std::vector<double> basket{499.0, 1250.0, 99.5};
    basket.push_back(300.0);
    std::cout << total(basket) << '\n';

    std::unordered_map<std::string, int> stock{{"rice", 12}, {"sugar", 0}};
    stock["flour"] = 5;                           // [] inserts if missing
    if (stock.contains("rice")) std::cout << "rice: " << stock.at("rice") << '\n';  // C++20

    std::map<int, std::string> by_time{{930, "Math"}, {800, "English"}, {1100, "Lab"}};
    for (const auto& [time, subject] : by_time) std::cout << time << ' ' << subject << '\n';

    std::erase_if(stock, [](const auto& kv) { return kv.second == 0; });  // C++20
    std::cout << stock.size() << " items in stock\n";
}
```

> **Common mistake:** Keeping an iterator, pointer or reference into a `std::vector` while adding to it. When `push_back` needs more capacity, the vector allocates a new buffer, moves the elements and frees the old one, so every earlier pointer, reference and iterator now dangles. The same happens with `erase` for elements after the erased one. Store indexes instead, call `reserve` first if you know the final size, or use a container whose references stay valid, such as `std::deque` for insertions at the ends.

### Algorithms

`<algorithm>` and `<numeric>` hold more than a hundred algorithms. Using them instead of raw loops makes intent clear and leaves less room for off-by-one errors.

```cpp
// algorithms.cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

struct Order { std::string city; long long paisa; bool delivered; };

int main() {
    std::vector<Order> orders{
        {"Karachi", 85'000, true}, {"Lahore", 42'000, false},
        {"Karachi", 15'000, true}, {"Islamabad", 120'000, true}};

    std::sort(orders.begin(), orders.end(),
              [](const Order& a, const Order& b) { return a.paisa > b.paisa; });

    auto it = std::find_if(orders.begin(), orders.end(),
                           [](const Order& o) { return !o.delivered; });
    if (it != orders.end()) std::cout << "first pending: " << it->city << '\n';

    long long revenue = std::accumulate(orders.begin(), orders.end(), 0LL,
        [](long long sum, const Order& o) { return o.delivered ? sum + o.paisa : sum; });
    auto karachi = std::count_if(orders.begin(), orders.end(),
                                 [](const Order& o) { return o.city == "Karachi"; });
    std::cout << revenue << " paisa, " << karachi << " Karachi orders\n";
}
```

### Ranges and views (C++20 and C++23)

Classic algorithms take a pair of iterators, which is noisy and makes it easy to pass iterators from two different containers. **Ranges** (C++20) let you pass the container itself, and **views** are lazy, composable adaptors that you chain with `|`, much like `.filter().map()` in TypeScript but without creating intermediate arrays.

```cpp
// ranges.cpp
#include <algorithm>
#include <iostream>
#include <ranges>
#include <string>
#include <vector>

struct Donor { std::string name; char blood; double km; bool eligible; };

int main() {
    std::vector<Donor> donors{
        {"Ali", 'O', 3.2, true}, {"Hina", 'A', 1.1, true},
        {"Omar", 'O', 8.9, false}, {"Zara", 'O', 0.7, true}, {"Saad", 'O', 9.5, true}};

    std::ranges::sort(donors, {}, &Donor::km);        // sort by a member: a "projection"

    auto nearby_o = donors
        | std::views::filter([](const Donor& d) { return d.blood == 'O' && d.eligible; })
        | std::views::filter([](const Donor& d) { return d.km <= 10.0; })
        | std::views::transform(&Donor::name)
        | std::views::take(2);                        // nothing has run yet: views are lazy

    for (const std::string& name : nearby_o) std::cout << name << '\n';   // Zara, Ali

    for (int i : std::views::iota(1, 4)) std::cout << i << ' ';          // 1 2 3
    std::cout << '\n';
}
```

C++23 adds `std::ranges::to`, which collects a view into a container (`auto names = view | std::ranges::to<std::vector>();`), and more views such as `std::views::zip`, `std::views::enumerate`, `std::views::chunk` and `std::views::slide`. They need GCC 14, a recent Clang with libc++, or a recent MSVC.

> **Difference:** **Eager algorithms vs lazy views.** `std::ranges::sort(v)` runs immediately and changes `v`. A view such as `v | std::views::filter(f)` does no work when you create it: it only stores the source and the function, and computes each element when you iterate. A view does not own its elements, so a view over a local vector must not outlive that vector. Use views for pipelines that you consume once, and collect into a container with `std::ranges::to` when you need to keep the result.

> **Real-world example:** A food delivery app like **foodpanda** could run its rider-assignment step in a C++ service. For each new order it would filter riders who are online and not carrying two orders, compute distance to the restaurant, take the five nearest with `std::ranges::partial_sort`, and score them. With a `std::vector` of rider structs and views, the whole step runs over a few thousand riders in well under a millisecond, with no allocation for the intermediate stages.

> **In one line:** Use `std::vector` and `std::unordered_map` by default, standard algorithms instead of hand-written loops, and C++20 views for lazy, chainable pipelines over containers.

## 59.10 Errors: exceptions, optional, variant and expected

### Exceptions

C++ has `throw`, `try` and `catch`, as TypeScript and Dart do. You can throw any type, but you should throw types derived from `std::exception`, such as `std::runtime_error`, `std::invalid_argument` or `std::out_of_range`, and catch by `const&`.

```cpp
// exceptions.cpp
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

int parse_quantity(const std::string& text) {
    int q = std::stoi(text);                 // throws std::invalid_argument for "abc"
    if (q <= 0) throw std::out_of_range("quantity must be positive");
    return q;
}

int main() {
    for (const std::string input : {"3", "abc", "-1"}) {
        try {
            int q = parse_quantity(input);   // call first, so nothing prints if it throws
            std::cout << "ok: " << q << '\n';
        } catch (const std::out_of_range& e) {      // most specific first
            std::cout << "range: " << e.what() << '\n';
        } catch (const std::exception& e) {
            std::cout << "error: " << e.what() << '\n';
        }
    }
}
```

When an exception is thrown, C++ **unwinds the stack**: it destroys every local object between the `throw` and the matching `catch`, running their destructors. That is why RAII and exceptions work together. Mark functions that cannot throw with `noexcept`; if one does throw, the program calls `std::terminate` and stops.

Many teams, especially in games and embedded systems, turn exceptions off with `-fno-exceptions` because of code size or real-time limits. Unreal Engine code normally does not use C++ exceptions. Those projects report errors through return values instead, which modern C++ supports well.

### std::optional: maybe a value

`std::optional<T>` (C++17) holds either a `T` or nothing (`std::nullopt`). It is the C++ version of `T | undefined` in TypeScript, `T?` in Dart and `Optional[T]` in Python.

```cpp
// optional.cpp
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>

std::optional<std::string> find_phone(const std::unordered_map<int, std::string>& phones,
                                      int user_id) {
    if (auto it = phones.find(user_id); it != phones.end()) return it->second;
    return std::nullopt;
}

int main() {
    const std::unordered_map<int, std::string> phones{{1, "03001234567"}};

    if (auto p = find_phone(phones, 1)) std::cout << "call " << *p << '\n';
    std::cout << find_phone(phones, 2).value_or("no phone") << '\n';

    // C++23 monadic operations: transform runs only if a value is present.
    auto masked = find_phone(phones, 1).transform([](const std::string& s) {
        return s.substr(0, 4) + "*******";
    });
    std::cout << masked.value_or("-") << '\n';
}
```

`*p` and `p->` do **not** check: using them on an empty optional is undefined behaviour. `p.value()` checks and throws `std::bad_optional_access`. Check with `if (p)` first, or use `value_or`.

### std::variant: one of several types

`std::variant<A, B, C>` (C++17) holds exactly one value of one of the listed types. It is a type-safe tagged union, like a TypeScript discriminated union or a Dart sealed class. `std::visit` calls the right function for whichever type it holds.

```cpp
// variant.cpp
#include <iostream>
#include <string>
#include <variant>
#include <vector>

struct Cash {};
struct Card { std::string last4; };
struct Wallet { std::string provider; std::string phone; };

using Payment = std::variant<Cash, Card, Wallet>;

// Helper that builds one callable from several lambdas (a common C++17 idiom)
template <typename... Fs> struct overloaded : Fs... { using Fs::operator()...; };

std::string describe(const Payment& p) {
    return std::visit(overloaded{
        [](const Cash&) { return std::string("cash on delivery"); },
        [](const Card& c) { return "card ending " + c.last4; },
        [](const Wallet& w) { return w.provider + " " + w.phone; },
    }, p);                        // forgetting a type here is a compile error
}

int main() {
    std::vector<Payment> payments{Cash{}, Card{"4242"}, Wallet{"JazzCash", "0300..."}};
    for (const auto& p : payments) std::cout << describe(p) << '\n';
    std::cout << std::holds_alternative<Card>(payments[1]) << '\n';   // 1
}
```

### std::expected: a value or an error (C++23)

`std::expected<T, E>` holds either the successful `T` or an error `E`. It is like Rust's `Result` or a TypeScript function returning `{ ok: true, value } | { ok: false, error }`. Unlike exceptions, the possible failure is visible in the function's type, and nothing unwinds the stack.

```cpp
// expected.cpp   needs C++23 (GCC 12+, Clang 16+ with libc++ or libstdc++, MSVC 2022)
#include <charconv>
#include <expected>
#include <iostream>
#include <string>
#include <string_view>

enum class ParseError { Empty, NotANumber, OutOfRange };

std::expected<int, ParseError> parse_age(std::string_view text) {
    if (text.empty()) return std::unexpected(ParseError::Empty);
    int value{};
    auto [ptr, ec] = std::from_chars(text.data(), text.data() + text.size(), value);
    if (ec != std::errc{} || ptr != text.data() + text.size())
        return std::unexpected(ParseError::NotANumber);
    if (value < 18 || value > 65) return std::unexpected(ParseError::OutOfRange);
    return value;
}

std::expected<std::string, ParseError> donor_label(std::string_view text) {
    // and_then / transform chain steps and pass errors through untouched (C++23)
    return parse_age(text).transform([](int age) { return "eligible donor, age " +
                                                          std::to_string(age); });
}

int main() {
    for (std::string_view in : {"27", "", "abc", "12"}) {
        auto r = donor_label(in);
        if (r) std::cout << *r << '\n';
        else   std::cout << "error code " << static_cast<int>(r.error()) << '\n';
    }
}
```

| Tool | Use when | Like |
|---|---|---|
| Exception | Rare, truly exceptional failures far from where they can be handled; constructors that cannot finish | `throw` in TS, Dart, Python |
| `std::optional<T>` | "No result" is normal and needs no explanation | `T \| undefined`, `T?`, `Optional[T]` |
| `std::expected<T, E>` | Failure is normal and the caller needs to know why | Rust `Result<T, E>`, a result union in TS |
| `std::variant<A, B>` | A value is one of several real alternatives, not an error | Discriminated union, Dart sealed class |

> **Difference:** **`std::optional` vs `std::expected`.** Both hold a value or "not a value". `optional` says nothing about why: a missing cache entry or an unknown user id. `expected` carries an error value of your chosen type, such as an enum, a `std::string` or a struct, so the caller can show a message or decide to retry. Use `optional` for lookups, `expected` for parsing, validation and I/O whose failures the caller must handle.

> **In one line:** Throw exceptions for rare failures, return `std::optional` for "maybe nothing", `std::expected` for "a value or a reason", and `std::variant` for "one of these types".

## 59.11 Undefined behaviour and sanitizers

**Undefined behaviour (UB)** is any operation the standard gives no meaning to. The compiler is allowed to assume UB never happens and optimise on that basis, so a UB bug can behave differently between Debug and Release builds, or between compilers. The common ones:

| Undefined behaviour | Example |
|---|---|
| Use after free, dangling reference | A pointer into a vector after `push_back` |
| Out-of-bounds access | `v[10]` on a vector of size 3 (`v.at(10)` checks and throws) |
| Signed integer overflow | `INT_MAX + 1` |
| Reading an uninitialised variable | `int x; std::cout << x;` |
| Data race | Two threads touch the same variable, at least one writes, no synchronisation |
| Null pointer dereference | `*p` when `p == nullptr` |
| Empty `optional` with `*` | `*std::optional<int>{}` |

**Sanitizers** are compiler features that add checks to your program at build time, then report the first bad operation with a full stack trace. They come with GCC and Clang, and MSVC supports AddressSanitizer.

```cpp
// ub.cpp: three bugs that may seem to "work" without sanitizers
#include <climits>
#include <iostream>
#include <vector>

int main(int argc, char**) {
    std::vector<int> v{1, 2, 3};
    int* first = &v[0];
    v.push_back(4);                 // may reallocate: first now dangles
    std::cout << *first << '\n';    // heap-use-after-free

    int big = INT_MAX - 1 + argc;   // INT_MAX when run with no arguments
    std::cout << big + 1 << '\n';   // signed overflow: undefined behaviour

    int arr[3] = {1, 2, 3};
    std::cout << arr[argc + 2] << '\n';  // index 3: out of bounds
}
```

```bash
g++ -std=c++23 -g -O1 -fsanitize=address,undefined -fno-omit-frame-pointer ub.cpp -o ub
./ub
# ==161482==ERROR: AddressSanitizer: heap-use-after-free on address 0x5020...
# READ of size 4 at 0x502000000010 thread T0
#     #0 0x5aeeffbc27cf in main /tmp/ub.cpp:10
# ... freed by thread T0 here: ... std::vector<int>::push_back ...
```

| Sanitizer | Flag | Finds | Slowdown (rough) |
|---|---|---|---|
| AddressSanitizer (ASan) | `-fsanitize=address` | Use after free, buffer overflows, leaks (LeakSanitizer is included on Linux) | About 2x |
| UndefinedBehaviorSanitizer (UBSan) | `-fsanitize=undefined` | Signed overflow, bad shifts, misaligned access, null dereference | Small |
| ThreadSanitizer (TSan) | `-fsanitize=thread` | Data races | 5x to 15x; cannot be combined with ASan |
| MemorySanitizer (MSan) | `-fsanitize=memory` (Clang only) | Reads of uninitialised memory | About 3x |

> **From the past:** In 2012 **Konstantin Serebryany**, **Derek Bruening**, **Alexander Potapenko** and **Dmitry Vyukov** of Google published *AddressSanitizer: A Fast Address Sanity Checker* at the USENIX Annual Technical Conference. Older tools such as Valgrind could find memory errors but slowed programs so much that few teams ran them on large test suites. ASan was fast enough to run on every test of the **Chromium** browser, and the paper reported hundreds of previously unknown bugs found in Chromium. ASan was added to Clang and GCC, and Google's fuzzing services later ran it at huge scale on open-source projects. The lesson: a check that is cheap enough to run all the time finds far more bugs than a better check nobody runs.

> **Tip:** Make a CMake preset or CI job that builds your tests with `-fsanitize=address,undefined` and runs them on every pull request, and a second job with `-fsanitize=thread` if the code uses threads. Add **clang-tidy** (static analysis) and compile with `-Wall -Wextra -Werror`. Together they catch most UB before it reaches production.

> **Looking ahead:** In November 2022 the US **NSA** published guidance that named C and C++ as memory-unsafe and encouraged memory-safe languages such as Rust, Go, C#, Java and Swift, and later US government reports repeated the message. Bjarne Stroustrup and the C++ committee responded with work on **safety profiles** (compiler-enforced subsets of C++ that ban unsafe patterns) and a **hardened standard library** mode that adds bounds checks to `operator[]` and similar functions. Expect hardened library modes and stricter compiler defaults to become normal in production builds over the next few years, and expect more new security-critical code to be written in Rust (Chapter 58) next to existing C++. Learn to write C++ that passes sanitizers and clang-tidy cleanly; that skill is what employers will check.

> **In one line:** Undefined behaviour has no defined result, so build your tests with ASan, UBSan and TSan, which turn silent memory and threading bugs into clear reports with stack traces.

## 59.12 Concurrency: threads, jthread, mutexes and atomics

Since C++11, the standard has its own memory model and thread library. The main pieces:

- `std::thread` starts a real operating-system thread. You must call `join()` (wait for it) or `detach()` before it is destroyed, or the program calls `std::terminate`.
- `std::jthread` (C++20) **joins automatically** in its destructor (RAII again), and supports **cooperative cancellation** through a `std::stop_token`.
- `std::mutex` with `std::lock_guard`, `std::unique_lock` or `std::scoped_lock` protects shared data. `std::shared_mutex` allows many readers or one writer.
- `std::atomic<T>` gives lock-free, race-free operations on simple values such as counters and flags.
- `std::condition_variable` lets a thread sleep until another signals it. C++20 adds `std::latch`, `std::barrier` and `std::counting_semaphore`.
- `std::async` and `std::future` run a function and collect its result later.

```cpp
// threads.cpp   g++ -std=c++23 -pthread threads.cpp
#include <atomic>
#include <chrono>
#include <iostream>
#include <mutex>
#include <stop_token>
#include <string>
#include <thread>
#include <vector>

int main() {
    std::atomic<int> processed{0};      // safe to increment from many threads
    std::mutex log_mutex;
    std::vector<std::string> log;       // NOT thread-safe: guarded by log_mutex

    {
        std::vector<std::jthread> workers;
        for (int w = 0; w < 4; ++w) {
            workers.emplace_back([&, w] {
                for (int i = 0; i < 1000; ++i) ++processed;
                std::lock_guard lock(log_mutex);    // unlocks at the end of the scope
                log.push_back("worker " + std::to_string(w) + " done");
            });
        }
    }   // every jthread joins here, so the counts below are final

    std::cout << processed << " orders, " << log.size() << " log lines\n";  // 4000, 4

    // A background task that stops when asked.
    std::jthread heartbeat([](std::stop_token st) {
        while (!st.stop_requested()) {
            std::cout << "ping\n";
            std::this_thread::sleep_for(std::chrono::milliseconds(100));
        }
    });
    std::this_thread::sleep_for(std::chrono::milliseconds(350));
    heartbeat.request_stop();           // the destructor would also do this, then join
}
```

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could score each transaction for fraud in a C++ service before approving it. A pool of `std::jthread` workers would take transactions from a queue guarded by a mutex and a `std::condition_variable`, read shared, read-mostly rule tables under a `std::shared_mutex`, and count approvals and blocks in `std::atomic` counters for metrics. When the service shuts down, `request_stop()` tells every worker to finish its current transaction, and the `jthread` destructors join them, so no payment is half-processed.

> **Difference:** **`std::thread` vs `std::jthread`.** A `std::thread` that is still joinable when it is destroyed calls `std::terminate`, so an early `return` or an exception between creating and joining it crashes the program. A `std::jthread` requests a stop and then joins in its destructor, so it follows RAII like everything else. `jthread` also passes a `std::stop_token` to your function if it accepts one, giving you a standard way to cancel. Prefer `std::jthread` in new code.

> **Difference:** **C++ threads vs the event loop in Node.js and Dart.** Node.js and Dart run your code on one thread with an event loop, and Dart isolates do not share memory, so ordinary variables can never be raced. Python threads share memory but, with the usual build, the GIL lets only one run Python code at a time. C++ threads run truly in parallel on all cores and share all memory. That gives real speed-ups for CPU work, and it also means every shared variable needs a mutex or an atomic, because a **data race is undefined behaviour**, not just a wrong answer.

C++20 also added **coroutines**: functions that can suspend with `co_await`, `co_yield` or `co_return` and resume later, the same idea as `async`/`await` in TypeScript. C++20 provides only the language machinery, not ready-to-use task types, so in practice you use a library such as **Boost.Asio** or a framework's own types. C++23 adds `std::generator` for lazy sequences with `co_yield`.

> **Looking ahead:** C++26 is expected to include **`std::execution`** (often called "senders and receivers"), a standard model for describing asynchronous work and where it runs: thread pools, GPUs or event loops. Expect networking and task libraries to move towards it over the next few years. For now, learn `std::jthread`, mutexes, atomics and one async library (Boost.Asio is the most widely used), and understand the memory model well enough to explain a data race.

> **In one line:** C++ threads share memory and run truly in parallel, so guard shared data with mutexes or atomics, and prefer `std::jthread`, which joins and supports cancellation automatically.

## 59.13 Modules, packages, project structure and testing

### Modules: what is standard and what works

Headers are pasted into every file that includes them, which makes builds slow and lets macros leak between libraries. C++20 **modules** replace this. A module is compiled once into a binary interface, and `import` reads that interface instead of re-reading text. Macros do not leak out of a module.

```cpp
// math.cppm  (module interface file; MSVC often uses the .ixx extension)
export module ride.math;          // declares the module's name

export double km_to_miles(double km) { return km * 0.621371; }

double helper() { return 1.0; }   // not exported: invisible to importers
```

```cpp
// main.cpp
#include <iostream>
import ride.math;

int main() { std::cout << km_to_miles(10) << '\n'; }
```

```cmake
cmake_minimum_required(VERSION 3.28)   # first release with C++20 named-module support
project(mods LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
add_executable(app main.cpp)
target_sources(app PRIVATE FILE_SET CXX_MODULES FILES math.cppm)
```

The honest status at the time of writing:

- **Named modules** like `ride.math` work in recent MSVC, Clang and GCC (GCC 14 and later), with CMake 3.28 or newer and the **Ninja** or Visual Studio generators. CMake's Makefile generators do not support them.
- **`import std;`** is standard in C++23. MSVC supports it, Clang supports it with libc++, and GCC 15 added it. CMake support for `import std` is still marked experimental.
- **Header units** (`import <vector>;`) are standard but poorly supported by build systems.
- Many libraries still ship only headers, so real projects mix `#include` and `import`.

> **Looking ahead:** Expect modules to become the normal way to write new C++ libraries over the next few years, as CMake's `import std` support leaves its experimental phase and package managers learn to ship module interfaces. Until then, write normal headers for anything you publish, and try modules in an application you control so you understand the build model.

### Package managers: vcpkg and Conan

C++ has no npm. Two package managers are widely used. Both download or build libraries for your compiler and plug into CMake through a **toolchain file** that CMake reads before configuring.

**vcpkg** (Microsoft, open source) uses a manifest file, `vcpkg.json`, much like `package.json`:

```bash
git clone https://github.com/microsoft/vcpkg.git ~/vcpkg
~/vcpkg/bootstrap-vcpkg.sh            # bootstrap-vcpkg.bat on Windows
export VCPKG_ROOT=~/vcpkg

vcpkg new --application               # creates vcpkg.json and vcpkg-configuration.json
vcpkg add port nlohmann-json cpp-httplib gtest

cmake -S . -B build -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake
cmake --build build                    # vcpkg installs the ports during configure
```

```json
{
  "dependencies": ["cpp-httplib", "gtest", "nlohmann-json"]
}
```

In `CMakeLists.txt` you then use the normal `find_package` calls, such as `find_package(nlohmann_json CONFIG REQUIRED)`, and link the imported target, here `nlohmann_json::nlohmann_json`. vcpkg prints the right lines for each package after installing it. `vcpkg-configuration.json` pins the version of the package registry (the **baseline**), so every developer gets the same versions, the same job a lock file does in npm.

**Conan** (open source, backed by JFrog) is written in Python and can store prebuilt binaries for many compiler settings on your own server:

```text
# conanfile.txt
[requires]
nlohmann_json/3.11.3

[generators]
CMakeDeps
CMakeToolchain
```

```bash
pip install conan
conan profile detect --force                         # describe your compiler once
conan install . --output-folder=build --build=missing
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE=build/conan_toolchain.cmake
cmake --build build
```

> **Difference:** **vcpkg vs Conan.** vcpkg builds packages from source for your exact settings by default, keeps everything in one curated registry, and needs no extra language runtime; it is the simplest choice, especially with Visual Studio. Conan models binaries for many combinations of compiler, version and options, can be scripted in Python (`conanfile.py`), and suits companies that host their own package servers and want to avoid rebuilding. Both produce CMake targets, so your `CMakeLists.txt` hardly changes. CMake's built-in `FetchContent`, which downloads a dependency's source and builds it as part of your project, is a third option for one or two small dependencies.

### Testing with GoogleTest

**GoogleTest** is the most widely used C++ test framework. With CMake you can fetch it at configure time:

```cmake
# tests/CMakeLists.txt content, included from the main file with add_subdirectory(tests)
include(FetchContent)
FetchContent_Declare(
  googletest
  URL https://github.com/google/googletest/archive/refs/tags/v1.15.2.zip
)
FetchContent_MakeAvailable(googletest)

enable_testing()
add_executable(greeter_tests greet_test.cpp)
target_link_libraries(greeter_tests PRIVATE greeter_lib GTest::gtest_main)

include(GoogleTest)
gtest_discover_tests(greeter_tests)   # registers each TEST with CTest
```

```cpp
// tests/greet_test.cpp
#include <gtest/gtest.h>
#include "greeter/greet.hpp"

TEST(Greet, AddsTheName) {
    EXPECT_EQ(greet("Ayesha"), "Assalam o Alaikum, Ayesha");
}

TEST(Greet, WorksWithAnEmptyName) {
    EXPECT_FALSE(greet("").empty());
}
```

`EXPECT_*` records a failure and continues the test; `ASSERT_*` stops the test at once, which you use when the following lines would crash (for example, before indexing into a result). `ctest --test-dir build --output-on-failure` runs every test. **GoogleMock**, part of the same project, creates mock objects for interfaces.

**Catch2** (version 3) is a popular alternative with natural-language test names and one main macro, `REQUIRE`:

```cpp
// tests/greet_catch_test.cpp   link with Catch2::Catch2WithMain
#include <catch2/catch_test_macros.hpp>
#include "greeter/greet.hpp"

TEST_CASE("greet adds the name") {
    REQUIRE(greet("Ayesha") == "Assalam o Alaikum, Ayesha");
}
```

> **Common mistake:** Testing only the Release build. Many UB bugs show up only under certain optimisation levels, and asserts are removed by `NDEBUG`. Run the test suite at least twice in CI: once in a Debug build with sanitizers, and once in the Release configuration you ship.

> **In one line:** Use CMake with vcpkg or Conan for dependencies, GoogleTest or Catch2 for tests run through CTest, and treat C++20 modules as ready for your own apps but still uneven across tools.

## 59.14 Qt: desktop and embedded apps

> **The problem it solved:** In the early 1990s, writing a graphical app for Windows, macOS and the many Unix systems meant writing it several times against very different APIs. In Norway, **Haavard Nord** and **Eirik Chambe-Eng** founded **Trolltech** and released **Qt** publicly in 1995: one C++ framework that draws native-looking interfaces on every platform from one code base. Qt grew into a full application framework with networking, databases, threads, JSON, multimedia and its own declarative UI language. After Trolltech it was owned by Nokia and then by the company now called **The Qt Company**. Qt 6 came out in 2020.

### What Qt gives you

| Part | What it is | Like in your stack |
|---|---|---|
| **Qt Widgets** | Classic desktop controls: windows, buttons, tables, dialogs | Material widgets in Flutter |
| **Qt Quick / QML** | Declarative UI language with JavaScript expressions, GPU-drawn, good for touch screens and animations | Flutter widgets or React JSX |
| **Signals and slots** | Type-safe events: an object **emits** a signal, connected **slots** (functions or lambdas) run | `EventEmitter` in Node, `Stream` listeners in Dart |
| **The object tree** | Every `QObject` can have a parent that deletes its children | Flutter's widget tree owning children |
| **Modules** | Qt Network, Qt SQL, Qt Multimedia, Qt Positioning, and more | npm packages |
| **Tools** | Qt Creator IDE, Qt Designer for drag-and-drop forms, `moc` | VS Code, Flutter DevTools |

Qt is used for desktop tools (the KDE desktop, the VLC media player's interface, many engineering and medical tools), and heavily in **embedded** screens: car dashboards, factory panels, medical devices and smart appliances. Install it with the Qt Online Installer from qt.io, or on Ubuntu with `sudo apt install qt6-base-dev`.

### A small Qt Widgets app

A stock-check window for a pharmacy app like Pillpoint:

```cpp
// main.cpp  (Qt 6 Widgets)
#include <QApplication>
#include <QLabel>
#include <QLineEdit>
#include <QPushButton>
#include <QString>
#include <QVBoxLayout>
#include <QWidget>

int main(int argc, char* argv[]) {
    QApplication app(argc, argv);             // one per program: runs the event loop

    QWidget window;
    window.setWindowTitle("Pillpoint stock check");

    auto* input = new QLineEdit;              // the layout below gives it a parent
    input->setPlaceholderText("Medicine name");
    auto* button = new QPushButton("Check");
    auto* result = new QLabel("Type a medicine and press Check");

    auto* layout = new QVBoxLayout(&window);  // window owns the layout and its widgets
    layout->addWidget(input);
    layout->addWidget(button);
    layout->addWidget(result);

    // When the button emits clicked(), run this lambda. &window ties the connection's
    // lifetime to the window: if the window is destroyed, the connection is removed.
    QObject::connect(button, &QPushButton::clicked, &window, [input, result] {
        const QString name = input->text().trimmed();
        result->setText(name.isEmpty() ? QString("Please type a name")
                                       : name + ": 12 in stock");
    });

    window.resize(360, 160);
    window.show();
    return app.exec();                        // runs until the last window closes
}
```

```cmake
# CMakeLists.txt
cmake_minimum_required(VERSION 3.21)
project(stockcheck LANGUAGES CXX)

find_package(Qt6 REQUIRED COMPONENTS Widgets)
qt_standard_project_setup()          # C++17 or later, AUTOMOC and other Qt defaults

qt_add_executable(stockcheck main.cpp)
target_link_libraries(stockcheck PRIVATE Qt6::Widgets)
```

```bash
# Point CMake at your Qt install if it is not a system package
cmake -S . -B build -G Ninja -DCMAKE_PREFIX_PATH=$HOME/Qt/6.8.0/gcc_64
cmake --build build && ./build/stockcheck
```

The `new` calls without `delete` look wrong after section 59.6, but they follow Qt's **object tree**: adding a widget to a layout makes the window its parent, and a `QObject` deletes its children in its destructor. The window lives on the stack, so when `main` ends it is destroyed, and it destroys its children. Ownership is still clear; it is just expressed through parents.

Your own classes can declare signals. The `Q_OBJECT` macro and the **meta-object compiler (moc)**, a Qt tool that CMake's AUTOMOC runs for you, generate the code that makes signals, slots and run-time type information work:

```cpp
// stock_watcher.hpp
#pragma once
#include <QObject>

class StockWatcher : public QObject {
    Q_OBJECT                                   // processed by moc
public:
    using QObject::QObject;
    void setCount(int n) {
        if (n == count_) return;
        count_ = n;
        emit countChanged(n);                  // every connected slot runs
    }
signals:
    void countChanged(int newCount);           // moc writes the body
private:
    int count_ = 0;
};
```

> **Difference:** **Qt Widgets vs Qt Quick (QML).** Widgets are C++ objects that look like the operating system's own controls, best for dense desktop tools with tables, menus and forms. Qt Quick describes the UI declaratively in QML, draws it with the GPU and suits fluid, animated, touch-first interfaces, such as a car dashboard or a kiosk, with the logic in C++ classes exposed to QML. If you know Flutter, Qt Quick will feel familiar.

> **From the past:** When **Matthias Ettrich** started the **KDE** desktop for Linux in 1996, he built it on Qt, which was then free to use for open-source software but was not itself under an open-source licence. Many free-software developers worried that a company controlled the base of their desktop, and in 1997 **Miguel de Icaza** and **Federico Mena** started **GNOME** on the GTK toolkit instead. In 1998 KDE and Trolltech set up the **KDE Free Qt Foundation**, an agreement that keeps Qt available as free software for KDE, and in 2000 Trolltech released the Linux version of Qt under the GPL. In 2009, under Nokia, Qt was also offered under the more permissive LGPL. The lesson: the licence of a framework is a technical decision, because it decides who can build on it, and today Linux still has two major desktops partly because of it.

> **Warning:** Check Qt's licence before you ship. Most Qt modules are available under the LGPL v3 (which, roughly, lets you use Qt in closed-source apps if users can replace the Qt libraries, usually by linking dynamically), some only under the GPL, and all under a paid commercial licence. App store rules and static linking can make the LGPL hard to follow. For client work, read the licence of every module you use and ask whether the client needs a commercial licence.

> **In one line:** Qt is a cross-platform C++ application framework with Widgets for classic desktops, QML for fluid GPU-drawn interfaces, signals and slots for events, and parent-child ownership for its objects.

## 59.15 Unreal Engine and game engines

### The game loop

A game is a loop that runs 30 to 240 times per second: read input, update the world, draw a frame. At 60 frames per second each frame has 16.7 milliseconds, and a single 30 ms garbage-collection pause causes a visible stutter. This is why engines are written in C++. Physics usually runs at a **fixed time step**, so it behaves the same on fast and slow machines, while drawing runs as often as the screen allows.

```cpp
// game_loop.cpp   a fixed-timestep loop, the core of every engine
#include <chrono>
#include <iostream>
#include <thread>

struct Ball { double y = 10.0, vy = 0.0; };

void update(Ball& b, double dt) {                // physics in fixed steps
    b.vy -= 9.81 * dt;
    b.y += b.vy * dt;
    if (b.y < 0) { b.y = 0; b.vy = -b.vy * 0.7; } // bounce, losing some energy
}

int main() {
    using clock = std::chrono::steady_clock;      // never jumps like wall-clock time
    constexpr double dt = 1.0 / 60.0;
    Ball ball;
    double accumulator = 0.0;
    auto previous = clock::now();

    for (int frame = 0; frame < 120; ++frame) {   // a real game loops until quit
        const auto now = clock::now();
        accumulator += std::chrono::duration<double>(now - previous).count();
        previous = now;

        while (accumulator >= dt) {               // catch up if the frame was slow
            update(ball, dt);
            accumulator -= dt;
        }
        if (frame % 20 == 0) std::cout << "frame " << frame << " y=" << ball.y << '\n';
        std::this_thread::sleep_for(std::chrono::milliseconds(16));   // stands in for drawing
    }
}
```

Engines also store data in a cache-friendly way. Many use an **entity component system (ECS)**: each entity is an id, and each kind of component (position, velocity, health) is stored in its own contiguous array, so a system such as "move everything" walks one tight array. This is the `std::vector`-first advice of section 59.9 taken to its limit.

### Unreal Engine

**Unreal Engine**, made by **Epic Games**, is a C++ engine used for many large console and PC games, and also for film and TV virtual production, architecture visualisation and car configurators. Unreal Engine 5 (full release 2022) added **Nanite** (very detailed geometry) and **Lumen** (dynamic global lighting). Gameplay is written in C++ and in **Blueprints**, a visual scripting system; teams usually write core systems in C++ and let designers build on them in Blueprints.

Unreal C++ is standard C++ plus Epic's own framework and macros:

```cpp
// Spinner.h: an actor that rotates every frame (builds only inside an Unreal project)
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Spinner.generated.h"      // written by the Unreal Header Tool; must be last

UCLASS()
class MYGAME_API ASpinner : public AActor {
    GENERATED_BODY()
public:
    ASpinner();
    virtual void Tick(float DeltaTime) override;

protected:
    UPROPERTY(EditAnywhere, Category = "Spin")   // editable in the editor's Details panel
    float DegreesPerSecond = 90.f;
};
```

```cpp
// Spinner.cpp
#include "Spinner.h"

ASpinner::ASpinner() { PrimaryActorTick.bCanEverTick = true; }   // call Tick every frame

void ASpinner::Tick(float DeltaTime) {
    Super::Tick(DeltaTime);
    AddActorLocalRotation(FRotator(0.f, DegreesPerSecond * DeltaTime, 0.f));
}
```

What is different from the C++ in this chapter:

- **Reflection macros.** `UCLASS`, `UPROPERTY` and `UFUNCTION` mark code for the **Unreal Header Tool**, which generates reflection data so the editor, Blueprints, saving and networking can see your classes.
- **Garbage collection for `UObject`s.** Unreal objects are created with `NewObject` or `SpawnActor` and freed by Unreal's own collector, which only sees pointers that are marked `UPROPERTY` (or held in Unreal's object pointer types). A raw pointer to a `UObject` that is not marked can dangle after collection.
- **Its own library.** `FString`, `TArray`, `TMap` and `TSharedPtr` instead of `std::string`, `std::vector`, `std::unordered_map` and `std::shared_ptr`, chosen for consoles and for engine-wide memory tracking.
- **Its own build system.** The **Unreal Build Tool**, configured with C# files (`*.Build.cs`), not CMake. Prefixes mark types: `A` for actors, `U` for other objects, `F` for plain structs, `T` for templates.

> **From the past:** For most of its history Unreal Engine was licensed to studios through private deals that could cost a lot. In March 2014 Epic released **Unreal Engine 4** to everyone for a subscription of 19 US dollars a month plus a 5% royalty on game revenue, and subscribers got the full C++ **source code** through GitHub. In March 2015 Epic dropped the subscription and made the engine free to download, keeping only the royalty. Small teams and students suddenly had the same engine and source as large studios, and could read and fix engine code instead of waiting for the vendor. The lesson: access to source changes who can learn a technology, and it is one reason Unreal C++ skills are now common in job adverts.

> **Difference:** **Unreal vs Unity vs Godot.** All three engines have C++ cores. **Unreal** exposes C++ directly for gameplay, plus Blueprints, and targets high-end graphics. **Unity** writes game code in **C#** (Chapter 56) on top of its C++ engine, and is very common for mobile games. **Godot** is fully open source under the MIT licence; gameplay is usually written in its Python-like **GDScript** or in C#, and C++ is used for engine modules or **GDExtension** plug-ins. Choose Unreal for high-end 3D and C++ careers, Unity for mobile and a large asset store, and Godot for open source and small teams.

> **Looking ahead:** Epic introduced a new programming language, **Verse**, for its Unreal Editor for Fortnite tools in 2023, and has talked about using it more widely across Unreal. At the same time the core of every major engine is still C++, and the C++ needed for engines (cache-friendly data, threads, SIMD, custom allocators) is the same C++ needed for AI inference. Expect C++ to stay the language of engine internals, with scripting languages growing on top. If you want to work in games, learn modern C++ well and then learn one engine's own style, because engine C++ has its own rules.

> **In one line:** Game engines are C++ because a frame has only a few milliseconds, and Unreal adds reflection macros, its own garbage collector, containers and build tool on top of standard C++.

## 59.16 Where C++ is used in AI

When you call `model(x)` in PyTorch or chat with a local model in Ollama, Python or Go is only the front door. The heavy work runs in C++ and in GPU code launched from C++.

| Project | Role of C++ |
|---|---|
| **PyTorch** | The tensor library **ATen**, the autograd engine and the operator dispatcher are C++; GPU kernels are CUDA C++. Python calls them through bindings. **LibTorch** is the C++ distribution for using PyTorch without Python |
| **TensorFlow** | Core runtime and kernels in C++; Python is the main front end |
| **ONNX Runtime** | Microsoft's C++ inference engine for models exported in the ONNX format, with C, C++, C#, Python and Java APIs |
| **llama.cpp** and **ggml** | C and C++ inference for LLMs on CPUs and GPUs, with quantised models in the **GGUF** file format |
| **whisper.cpp** | Speech-to-text with OpenAI's Whisper models, by the same author as llama.cpp |
| **TensorRT**, **TensorRT-LLM** | NVIDIA's C++ inference optimisers for its GPUs |
| **OpenCV** | Computer vision library written in C++, with Python bindings (Volume 2, Chapter 11) |
| **FAISS** | Meta's vector-search library in C++ with Python bindings (Volume 2, Chapter 7) |

LibTorch lets you load and run models from C++, for example inside a game engine or a C++ service:

```cpp
// torch_hello.cpp   link with LibTorch: find_package(Torch REQUIRED) in CMake
#include <iostream>
#include <torch/torch.h>

int main() {
    torch::Tensor x = torch::rand({2, 3});         // like torch.rand(2, 3) in Python
    torch::Tensor w = torch::ones({3, 1});
    std::cout << torch::matmul(x, w) << '\n';      // a 2 x 1 result
}
```

> **From the past:** In March 2023, soon after Meta's **LLaMA** model weights became available to researchers and then spread widely online, **Georgi Gerganov**, a Bulgarian developer who had already written whisper.cpp, published **llama.cpp**: an implementation of LLaMA inference in plain C and C++ with no Python and no required GPU. Using 4-bit quantisation, it ran the 7-billion-parameter model on an ordinary MacBook. Within weeks thousands of developers were contributing, and the project grew to support many model families, GPU back ends and the **GGUF** file format. Tools such as Ollama and LM Studio have used it as their engine. The lesson: careful systems programming (memory layout, quantisation, SIMD) can move a technology from data centres onto laptops and phones.

Try it:

```bash
git clone https://github.com/ggml-org/llama.cpp
cd llama.cpp
cmake -B build -DCMAKE_BUILD_TYPE=Release      # add -DGGML_CUDA=ON for NVIDIA GPUs
cmake --build build -j

# Download a small GGUF model from Hugging Face first, then:
./build/bin/llama-cli -m models/your-model.gguf -p "Explain RAII in one sentence."
./build/bin/llama-server -m models/your-model.gguf --port 8080
# llama-server offers an OpenAI-compatible API at http://localhost:8080/v1/chat/completions
```

### Calling C++ from Python with pybind11

The usual way to speed up a slow Python function is to write it in C++ and expose it with **pybind11** (or its newer, smaller sibling **nanobind**). This is how many AI libraries connect their C++ cores to Python.

```cpp
// fastsim.cpp: cosine similarity for a Python service
#include <cmath>
#include <stdexcept>
#include <vector>

#include <pybind11/pybind11.h>
#include <pybind11/stl.h>     // converts Python lists to std::vector automatically

double cosine(const std::vector<double>& a, const std::vector<double>& b) {
    if (a.size() != b.size() || a.empty())
        throw std::invalid_argument("vectors must be non-empty and the same length");
    double dot = 0, na = 0, nb = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    return dot / (std::sqrt(na) * std::sqrt(nb));
}

PYBIND11_MODULE(fastsim, m) {                    // the Python module name
    m.doc() = "Fast similarity functions written in C++";
    m.def("cosine", &cosine, pybind11::arg("a"), pybind11::arg("b"));
}
```

```cmake
cmake_minimum_required(VERSION 3.15)
project(fastsim LANGUAGES CXX)
find_package(Python COMPONENTS Interpreter Development.Module REQUIRED)
find_package(pybind11 CONFIG REQUIRED)    # pip install pybind11, then pass
                                          # -Dpybind11_DIR=$(python -m pybind11 --cmakedir)
pybind11_add_module(fastsim fastsim.cpp)
```

```python
import fastsim

print(fastsim.cosine([1.0, 2.0, 3.0], [1.0, 2.0, 2.5]))
fastsim.cosine([1.0], [])        # raises ValueError: pybind11 maps std::invalid_argument
```

> **Real-world example:** For **ScamShield AI**, a small open-weight model could run on a cheap server with `llama-server`, which speaks the same chat-completions API as OpenAI. The FastAPI backend from Chapter 26 would only change its base URL, sending Urdu and English messages that are not urgent to the local model and saving API costs, while keeping the OpenAI API for hard cases. The C++ part needs no code from you, only the CMake build, a GGUF model and a systemd service.

> **Note:** Do not rewrite Python code in C++ before profiling. NumPy, pandas and PyTorch already run their inner loops in C or C++. Move code to C++ only when a profiler shows a pure-Python loop is the bottleneck, and even then try vectorising with NumPy first (Volume 2, Chapter 2).

> **Looking ahead:** Running models on laptops, phones and small servers is growing quickly, and the engines that do it (llama.cpp, ONNX Runtime, ExecuTorch from the PyTorch project, and vendor runtimes) are C and C++. Expect demand for engineers who can read C++ inference code, write a custom kernel or build these engines for unusual hardware. You do not need to start there: learn to build and run llama.cpp from source, read its CMake options, and write one pybind11 extension.

> **In one line:** Python is the front door of AI, but PyTorch, TensorFlow, ONNX Runtime and llama.cpp do their work in C++, and pybind11 connects the two.

## 59.17 C++ compared with TypeScript, Python and Dart

| Topic | C++ | TypeScript | Python | Dart |
|---|---|---|---|---|
| Runs as | Native machine code | JavaScript on V8 or another engine | Bytecode in an interpreter | Native AOT code (Flutter release) or JIT |
| Types | Static, checked by the compiler | Static, erased at run time | Dynamic, optional hints | Static, sound |
| Memory | RAII, owners and smart pointers, no GC | GC | Reference counting plus GC | GC |
| Objects assigned | Copied (values) | Shared references | Shared references | Shared references |
| Null | Raw pointers can be null; `std::optional` | `null`/`undefined`, strict null checks | `None` | Sound null safety |
| Errors | Exceptions, `std::expected` | Exceptions | Exceptions | Exceptions |
| Generics | Templates and concepts, code per type | Erased generics | Duck typing and hints | Reified generics |
| Concurrency | Real threads sharing memory | Event loop, workers | Threads with GIL, asyncio, processes | Event loop, isolates |
| Build | CMake plus a compiler | `tsc`, bundlers | None needed | `dart compile`, `flutter build` |
| Packages | vcpkg, Conan | npm | pip, uv | pub |
| Undefined behaviour | Yes, many kinds | Almost none | None | None |

> **Difference:** **Undefined behaviour vs runtime errors.** In TypeScript, Python and Dart, reading past the end of an array gives `undefined`, an `IndexError` or a `RangeError`: the language defines what happens. In C++, `v[10]` on a three-element vector is undefined behaviour: no check, no exception, just whatever memory is there. That speed is the reason C++ exists and also the reason you must use `at()`, sanitizers and careful ownership. Write C++ assuming nothing will catch you.

> **Tip:** Write a C++ function for the same small task you solved in TypeScript, Python and Dart, for example the Haversine distance from Chapter 7, and compare the code. The logic is almost identical. What changes is that C++ makes you decide copying, ownership and integer sizes explicitly, which is exactly the skill this chapter builds.

## 59.18 Putting it all together: a ride-hailing fare and matching service

A ride-hailing app like **Careem** or **Uber** has two hot paths that run thousands of times a second: "which drivers are nearest to this rider?" and "what will this trip cost?". Most of such an app can be NestJS and PostgreSQL. This small service shows how a team could move these two hot paths into one C++ process that keeps driver positions in memory. It uses almost everything in this chapter: CMake targets, value types, `std::optional`, `std::expected`, a `std::shared_mutex`, ranges, RAII locks, a third-party HTTP library from vcpkg, GoogleTest, sanitizers and Docker.

> **Real-world example:** In a ride-hailing app like **Careem**, the NestJS backend could stay the source of truth for riders, trips and payments, while drivers' apps send GPS updates every few seconds to this C++ service. When a rider asks for a car, NestJS calls `GET /drivers/nearby` and `GET /fares/quote`, then stores the chosen driver and price in PostgreSQL. If the C++ service restarts, it loses nothing important: driver positions refill within seconds from the next GPS updates.

### Project layout

```text
ride/
├── CMakeLists.txt         targets: ride_core (library), ride_api, ride_tests
├── vcpkg.json             dependencies: cpp-httplib, nlohmann-json, gtest
├── vcpkg-configuration.json   pinned registry baseline (made by vcpkg new)
├── Dockerfile
├── include/ride/ride.hpp  public types and functions
├── src/
│   ├── ride.cpp           distance, fares and the driver store
│   └── main.cpp           HTTP routes
└── tests/ride_test.cpp    GoogleTest unit tests
```

### Dependencies and build

```json
{
  "name": "ride-api",
  "version": "1.0.0",
  "dependencies": ["cpp-httplib", "gtest", "nlohmann-json"]
}
```

```cmake
cmake_minimum_required(VERSION 3.25)
project(ride VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(RIDE_SANITIZE "Build with AddressSanitizer and UBSan" OFF)
if(RIDE_SANITIZE AND NOT MSVC)
  add_compile_options(-fsanitize=address,undefined -fno-omit-frame-pointer)
  add_link_options(-fsanitize=address,undefined)
endif()

find_package(httplib CONFIG REQUIRED)        # provided by vcpkg
find_package(nlohmann_json CONFIG REQUIRED)

# Core logic as a library, so the app and the tests share it
add_library(ride_core src/ride.cpp)
target_include_directories(ride_core PUBLIC include)
if(NOT MSVC)
  target_compile_options(ride_core PRIVATE -Wall -Wextra -Wpedantic)
endif()

add_executable(ride_api src/main.cpp)
target_link_libraries(ride_api PRIVATE ride_core httplib::httplib nlohmann_json::nlohmann_json)

include(CTest)                                # adds BUILD_TESTING (ON by default)
if(BUILD_TESTING)
  find_package(GTest CONFIG REQUIRED)
  add_executable(ride_tests tests/ride_test.cpp)
  target_link_libraries(ride_tests PRIVATE ride_core GTest::gtest_main)
  include(GoogleTest)
  gtest_discover_tests(ride_tests)
endif()
```

### The core: types and declarations

```cpp
// include/ride/ride.hpp
#pragma once
#include <cstdint>
#include <expected>
#include <optional>
#include <shared_mutex>
#include <string>
#include <string_view>
#include <unordered_map>
#include <vector>

namespace ride {

struct Location { double lat{}; double lon{}; };
double haversine_km(Location a, Location b) noexcept;
bool is_valid(Location p) noexcept;

enum class Vehicle { Bike, Car, CarAc };
enum class FareError { NegativeDistance, TooFar, BadSurge };
struct FareQuote { std::int64_t total_paisa{}; double distance_km{}; };

std::optional<Vehicle> parse_vehicle(std::string_view name) noexcept;
std::string_view message(FareError e) noexcept;
// surge_percent: 100 = normal price, 150 = 1.5 times. Allowed: 100 to 300.
std::expected<FareQuote, FareError> quote(Vehicle v, double km, int surge_percent = 100);

struct NearbyDriver { std::string id; double distance_km{}; };

// Latest position of each online driver. Safe to use from many threads.
class DriverStore {
public:
    void upsert(const std::string& id, Location where);
    std::vector<NearbyDriver> nearest(Location from, std::size_t k, double radius_km) const;
private:
    mutable std::shared_mutex mutex_;                     // many readers or one writer
    std::unordered_map<std::string, Location> drivers_;
};

}  // namespace ride
```

Every type here is a value type that follows the rule of zero. Money is `std::int64_t` paisa. The fare function returns `std::expected`, so a too-long trip is an ordinary result the caller must look at, not an exception. `DriverStore` hides its map and its lock, so callers cannot forget to lock.

### The core: implementation

```cpp
// src/ride.cpp
#include "ride/ride.hpp"

#include <algorithm>
#include <cmath>
#include <mutex>
#include <numbers>

namespace ride {

double haversine_km(Location a, Location b) noexcept {
    constexpr double r_km = 6371.0, rad = std::numbers::pi / 180.0;
    const double dlat = (b.lat - a.lat) * rad, dlon = (b.lon - a.lon) * rad;
    const double h = std::pow(std::sin(dlat / 2), 2) +
                     std::cos(a.lat * rad) * std::cos(b.lat * rad) * std::pow(std::sin(dlon / 2), 2);
    return 2 * r_km * std::asin(std::sqrt(h));
}

bool is_valid(Location p) noexcept {
    return p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180;
}

namespace {
struct Rule { std::int64_t base, per_km, minimum; };   // all in paisa

constexpr Rule rule_for(Vehicle v) {
    switch (v) {
        case Vehicle::Bike:  return {5'000, 2'500, 10'000};
        case Vehicle::Car:   return {12'000, 5'500, 25'000};
        case Vehicle::CarAc: return {15'000, 7'000, 30'000};
    }
    return {0, 0, 0};
}
}  // namespace

std::optional<Vehicle> parse_vehicle(std::string_view name) noexcept {
    if (name == "bike") return Vehicle::Bike;
    if (name == "car") return Vehicle::Car;
    if (name == "car_ac") return Vehicle::CarAc;
    return std::nullopt;
}

std::string_view message(FareError e) noexcept {
    switch (e) {
        case FareError::NegativeDistance: return "distance must not be negative";
        case FareError::TooFar:           return "trip is longer than 150 km";
        case FareError::BadSurge:         return "surge must be 100 to 300";
    }
    return "unknown error";
}

std::expected<FareQuote, FareError> quote(Vehicle v, double km, int surge_percent) {
    if (km < 0) return std::unexpected(FareError::NegativeDistance);
    if (km > 150) return std::unexpected(FareError::TooFar);
    if (surge_percent < 100 || surge_percent > 300) return std::unexpected(FareError::BadSurge);

    const Rule r = rule_for(v);
    const auto metres = static_cast<std::int64_t>(std::llround(km * 1000));
    const std::int64_t total = (r.base + r.per_km * metres / 1000) * surge_percent / 100;
    return FareQuote{std::max(total, r.minimum), km};
}

void DriverStore::upsert(const std::string& id, Location where) {
    std::unique_lock lock(mutex_);                       // exclusive: we write
    drivers_.insert_or_assign(id, where);
}

std::vector<NearbyDriver> DriverStore::nearest(Location from, std::size_t k,
                                               double radius_km) const {
    std::vector<NearbyDriver> found;
    {
        std::shared_lock lock(mutex_);                   // shared: readers run together
        for (const auto& [id, where] : drivers_)
            if (double d = haversine_km(from, where); d <= radius_km) found.push_back({id, d});
    }                                                    // unlock before sorting
    const auto n = std::min(k, found.size());
    std::ranges::partial_sort(found, found.begin() + static_cast<std::ptrdiff_t>(n), {},
                              &NearbyDriver::distance_km);
    found.resize(n);
    return found;
}

}  // namespace ride
```

The `{ ... }` block inside `nearest` limits the shared lock to the loop. The lock's destructor releases it at the closing brace (RAII), so sorting happens without holding the lock and GPS writers are not blocked. `std::ranges::partial_sort` with the projection `&NearbyDriver::distance_km` sorts only the first `k` elements, which is cheaper than sorting all of them.

### HTTP routes

**cpp-httplib** is a small, header-only HTTP library. It runs each request handler on a thread from its pool, which is why `DriverStore` must be thread-safe.

```cpp
// src/main.cpp
#include <charconv>
#include <cstdlib>
#include <iostream>
#include <optional>
#include <string>

#include <httplib.h>
#include <nlohmann/json.hpp>

#include "ride/ride.hpp"

using json = nlohmann::json;

static std::optional<double> number_param(const httplib::Request& req, const std::string& key) {
    if (!req.has_param(key)) return std::nullopt;
    const std::string s = req.get_param_value(key);
    double v{};
    auto [end, ec] = std::from_chars(s.data(), s.data() + s.size(), v);
    if (ec != std::errc{} || end != s.data() + s.size()) return std::nullopt;
    return v;
}

static void reply(httplib::Response& res, int status, const json& body) {
    res.status = status;
    res.set_content(body.dump(), "application/json");
}

int main() {
    ride::DriverStore store;
    httplib::Server app;                       // runs handlers on a thread pool

    // POST /drivers/d42/location   {"lat": 24.86, "lon": 67.00}
    app.Post(R"(/drivers/([\w-]+)/location)", [&store](const auto& req, auto& res) {
        const json body = json::parse(req.body, nullptr, false);   // false: no exceptions
        if (body.is_discarded() || !body.contains("lat") || !body.contains("lon") ||
            !body["lat"].is_number() || !body["lon"].is_number())
            return reply(res, 400, {{"error", "expected numeric lat and lon"}});
        const ride::Location where{body["lat"].get<double>(), body["lon"].get<double>()};
        if (!ride::is_valid(where)) return reply(res, 400, {{"error", "out of range"}});
        store.upsert(req.matches[1], where);
        reply(res, 200, {{"ok", true}});
    });

    // GET /drivers/nearby?lat=24.86&lon=67.0&k=5
    app.Get("/drivers/nearby", [&store](const auto& req, auto& res) {
        const auto lat = number_param(req, "lat"), lon = number_param(req, "lon");
        const double k = number_param(req, "k").value_or(5);
        if (!lat || !lon || !ride::is_valid({*lat, *lon}) || k < 1 || k > 50)
            return reply(res, 400, {{"error", "need valid lat, lon and k from 1 to 50"}});
        json list = json::array();
        for (const auto& d : store.nearest({*lat, *lon}, static_cast<std::size_t>(k), 5.0))
            list.push_back({{"id", d.id}, {"distance_km", d.distance_km}});
        reply(res, 200, {{"drivers", list}});
    });

    // GET /fares/quote?vehicle=car&km=12.5&surge=120
    app.Get("/fares/quote", [](const auto& req, auto& res) {
        const auto vehicle = ride::parse_vehicle(req.get_param_value("vehicle"));
        const auto km = number_param(req, "km");
        const double surge = number_param(req, "surge").value_or(100);
        if (!vehicle || !km || surge < 0 || surge > 1000)  // range check before the int cast
            return reply(res, 400, {{"error", "need vehicle, km and a sane surge"}});
        const auto q = ride::quote(*vehicle, *km, static_cast<int>(surge));
        if (!q) return reply(res, 422, {{"error", ride::message(q.error())}});
        reply(res, 200, {{"total_paisa", q->total_paisa}, {"distance_km", q->distance_km}});
    });

    app.Get("/health", [](const auto&, auto& res) { res.set_content("ok", "text/plain"); });

    const char* env_port = std::getenv("PORT");
    const int port = env_port ? std::atoi(env_port) : 8080;
    std::cout << "ride-api on port " << port << std::endl;
    app.listen("0.0.0.0", port);
}
```

The handlers check every input at the trust boundary (Chapter 9): JSON is parsed without exceptions, numbers are parsed with `std::from_chars`, which rejects text such as `12abc`, coordinates are range-checked, and `k` and `surge` are checked **before** they are cast to integer types, because converting an out-of-range `double` to an integer is undefined behaviour.

### Tests

```cpp
// tests/ride_test.cpp
#include <gtest/gtest.h>

#include "ride/ride.hpp"

using namespace ride;

TEST(Geo, KarachiToLahoreIsAbout1030Km) {
    EXPECT_NEAR(haversine_km({24.8607, 67.0011}, {31.5204, 74.3587}), 1030.0, 15.0);
}

TEST(Fare, ShortTripPaysTheMinimumAndSurgeMultiplies) {
    EXPECT_EQ(quote(Vehicle::Car, 0.5)->total_paisa, 25'000);         // Rs 250 minimum
    EXPECT_EQ(quote(Vehicle::Bike, 10.0, 150)->total_paisa,
              quote(Vehicle::Bike, 10.0)->total_paisa * 3 / 2);
}

TEST(Fare, RejectsBadInput) {
    EXPECT_EQ(quote(Vehicle::Car, -1.0).error(), FareError::NegativeDistance);
    EXPECT_EQ(quote(Vehicle::Car, 500.0).error(), FareError::TooFar);
    EXPECT_EQ(quote(Vehicle::Car, 5.0, 50).error(), FareError::BadSurge);
    EXPECT_FALSE(parse_vehicle("boat").has_value());
}

TEST(DriverStore, ReturnsNearestFirstWithinRadius) {
    DriverStore store;
    store.upsert("far", {24.95, 67.10});
    store.upsert("near", {24.861, 67.001});
    store.upsert("lahore", {31.52, 74.35});
    const auto found = store.nearest({24.86, 67.00}, 5, 20.0);
    ASSERT_EQ(found.size(), 2u);
    EXPECT_EQ(found[0].id, "near");
    EXPECT_EQ(found[1].id, "far");
}
```

### Build, test and run

```bash
export VCPKG_ROOT=~/vcpkg
cmake -S . -B build/debug -G Ninja -DCMAKE_BUILD_TYPE=Debug -DRIDE_SANITIZE=ON \
  -DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake
cmake --build build/debug
ctest --test-dir build/debug --output-on-failure      # 4 tests, run under ASan and UBSan

PORT=8080 ./build/debug/ride_api &
curl -X POST localhost:8080/drivers/d-42/location -d '{"lat":24.8607,"lon":67.0011}'
# {"ok":true}
curl "localhost:8080/drivers/nearby?lat=24.86&lon=67.0"
# {"drivers":[{"distance_km":0.1355548290605177,"id":"d-42"}]}
curl "localhost:8080/fares/quote?vehicle=car&km=12.5&surge=120"
# {"distance_km":12.5,"total_paisa":96900}
curl "localhost:8080/fares/quote?vehicle=car&km=200"
# {"error":"trip is longer than 150 km"}
```

### Docker

A multi-stage build (Chapter 33) compiles in a large image and ships only the binary:

```dockerfile
FROM ubuntu:24.04 AS build
RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential cmake ninja-build git curl zip unzip tar pkg-config ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN git clone https://github.com/microsoft/vcpkg /opt/vcpkg && /opt/vcpkg/bootstrap-vcpkg.sh
WORKDIR /src
COPY . .
RUN cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF \
      -DCMAKE_TOOLCHAIN_FILE=/opt/vcpkg/scripts/buildsystems/vcpkg.cmake \
    && cmake --build build --target ride_api

FROM ubuntu:24.04
RUN useradd --system --no-create-home app
COPY --from=build /src/build/ride_api /usr/local/bin/ride_api
USER app
EXPOSE 8080
CMD ["ride_api"]
```

The final image holds the operating system's base libraries and one binary of a few megabytes, with no compiler and no source code. In a real system you would add structured logging, metrics, a load test with many concurrent GPS writers, and a TSan build in CI.

> **Common mistake:** Locking a mutex in one handler and calling a slow operation, such as a database query or an HTTP call, while holding it. Every other thread waiting for that mutex stalls, and the service's latency becomes the slowest call times the number of waiting requests. Hold locks only around the memory they protect, copy what you need out, then release the lock, as `nearest` does.

## Modern C++ cheat sheet

| Task | Command or code |
|---|---|
| Compile one file | `g++ -std=c++23 -Wall -Wextra -O2 main.cpp -o app` |
| Debug build with sanitizers | `g++ -std=c++23 -g -O1 -fsanitize=address,undefined main.cpp` |
| Configure, build, test | `cmake -S . -B build -G Ninja` then `cmake --build build` then `ctest --test-dir build` |
| Use vcpkg | `-DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake` |
| Use Conan | `conan install . --output-folder=build --build=missing` |
| Library target | `add_library(core src/a.cpp)` and `target_include_directories(core PUBLIC include)` |
| Link | `target_link_libraries(app PRIVATE core fmt::fmt)` |

```cpp
// Values, references, ownership
auto v = std::vector<int>{1, 2, 3};          // value: copies on assignment
const auto& r = v;                           // read-only alias, no copy
auto p = std::make_unique<Widget>();         // single owner on the heap
auto s = std::make_shared<Cache>();          // shared owner, reference counted
auto w = std::move(v);                       // v is now valid but unspecified

// Parameters
void read(const std::string& s);             // big and read-only
void read_text(std::string_view s);          // any text, read-only
void change(std::vector<int>& v);            // caller's object is modified
void take(std::unique_ptr<Job> j);           // takes ownership

// Errors
std::optional<User> find(int id);            // maybe nothing
std::expected<Order, Error> place(Cart c);   // value or reason (C++23)
std::variant<Cash, Card> pay;                // one of several types

// Generic code
template <std::integral T> T half(T n) { return n / 2; }

// Algorithms and ranges
std::ranges::sort(items, {}, &Item::price);
auto names = items | std::views::filter(is_ok) | std::views::transform(&Item::name);

// Threads
std::jthread t([](std::stop_token st) { while (!st.stop_requested()) work(); });
std::scoped_lock lock(mutex);                // unlocks at the end of the scope
std::atomic<int> count{0};
```

## Chapter summary

- C++ was created by Bjarne Stroustrup from 1979 as "C with Classes" and is standardised by ISO every three years. Modern C++ means C++11 and later written with values, owners and compile-time checks.
- A build has four steps: preprocess, compile each translation unit, assemble and link. Headers hold declarations, `.cpp` files hold definitions, and missing definitions are linker errors.
- CMake generates build files for Ninja, Make or Visual Studio. Modern CMake attaches settings to targets with `PUBLIC`, `PRIVATE` and `INTERFACE`, and presets give configurations names.
- Objects are values that copy on assignment. References are never-null aliases, raw pointers are nullable and never own, and dangling references are undefined behaviour.
- RAII ties every resource to an owner's lifetime. Destructors run at the end of a scope, so files, locks and memory are always released. Use `std::unique_ptr` by default and `std::shared_ptr` only for real shared ownership, and follow the rule of zero.
- Move semantics transfer resources in constant time. `std::move` is only a cast, moved-from objects are valid but unspecified, and move constructors should be `noexcept`.
- Templates generate code per type at compile time. C++20 concepts state their requirements and give short errors.
- Use `std::vector` and `std::unordered_map` by default, standard algorithms instead of raw loops, and lazy C++20 views for pipelines. Watch for iterator invalidation.
- Handle errors with exceptions for rare failures, `std::optional` for "maybe nothing", C++23 `std::expected` for "value or reason" and `std::variant` for alternatives.
- Undefined behaviour has no defined result. ASan, UBSan and TSan find it in tests, and clang-tidy and warnings find more.
- Threads share memory and run in parallel. Data races are undefined behaviour. Use mutexes, atomics and `std::jthread`, which joins and supports cancellation.
- C++20 modules work in recent compilers with CMake 3.28 and Ninja, but support is still uneven. vcpkg and Conan supply packages, and GoogleTest or Catch2 run under CTest.
- Qt offers Widgets, QML, signals and slots for desktop and embedded apps. Unreal Engine adds reflection macros, garbage-collected `UObject`s and its own build tool on top of C++.
- PyTorch, TensorFlow, ONNX Runtime and llama.cpp do their work in C++, and pybind11 exposes C++ functions to Python.

## Key terms

| Term | Simple meaning |
|---|---|
| Translation unit | One `.cpp` file after all its headers have been pasted in |
| Header | A file of declarations that other files include |
| Linker | The tool that joins object files and connects each call to its definition |
| One definition rule (ODR) | Each function or variable may be defined only once in the program |
| CMake | A tool that describes a project once and generates native build files |
| Target | A library or executable in CMake, with its own settings |
| Toolchain file | A CMake file that sets the compiler and package paths, used by vcpkg and Conan |
| Value semantics | Assignment copies the object instead of sharing it |
| Reference | Another name for an existing object, never null |
| Raw pointer | A memory address that may be null and, in modern C++, never owns |
| Dangling | Referring to an object that has already been destroyed |
| RAII | Acquire a resource in a constructor, release it in the destructor |
| `std::unique_ptr` | A smart pointer with exactly one owner |
| `std::shared_ptr` | A smart pointer with shared ownership through a reference count |
| Rule of zero | Let RAII members handle copying, moving and destruction for you |
| Move semantics | Transferring a resource from one object to another instead of copying it |
| rvalue | A temporary value that is about to disappear |
| Copy elision | The compiler builds a returned object directly in its destination |
| Template | Code with type parameters, instantiated per type at compile time |
| Concept | A named compile-time requirement on a template's types |
| Iterator | An object that points into a container and can move to the next element |
| View | A lazy, non-owning range adaptor such as `std::views::filter` |
| `std::expected` | A C++23 type holding either a value or an error |
| Undefined behaviour | An operation the standard gives no meaning to |
| Sanitizer | A compiler option that adds run-time checks for memory, UB or races |
| Data race | Unsynchronised access to the same memory from two threads, one writing |
| `std::jthread` | A C++20 thread that joins automatically and supports stop requests |
| Module | A C++20 unit of code imported as a compiled interface instead of a pasted header |
| Signals and slots | Qt's event system: emitted signals call connected functions |
| moc | Qt's meta-object compiler that generates signal and reflection code |
| GGUF | The model file format used by llama.cpp |
| pybind11 | A library for exposing C++ functions and classes to Python |

## Exercises

1. Install GCC or Clang and CMake. Compile `hello.cpp` with and without `-std=c++23 -Wall -Wextra`, and with `-E`, `-S` and `-c`. Write one sentence about each output.
2. Split a small program into `greet.hpp`, `greet.cpp` and `main.cpp`. Cause a linker error on purpose by not linking `greet.cpp`, then cause an ODR error by defining a non-inline function in the header. Explain both messages.
3. Turn the project from exercise 2 into a CMake project with a library target, an executable and a `CMakePresets.json` with debug and release presets.
4. Write a `Wallet` class whose balance can never go negative. Add `deposit` and `withdraw`, mark read-only functions `const`, and write the rule-of-zero version with no special member functions.
5. Write an RAII class `ScopedTimer` that prints how long a scope took when it is destroyed. Use it in a function that sometimes throws, and show the time is still printed.
6. Add printing copy and move constructors to a struct holding a `std::vector`. Predict, then check, what prints for return by value, `std::move`, `push_back` and `emplace_back`. Remove `noexcept` from the move constructor and watch what `std::vector` does when it grows.
7. Write a function template `sum_prices` constrained by a concept that requires a `.price()` member. Call it with a valid and an invalid type and compare the error with an unconstrained template.
8. Given a `std::vector` of school results (student, course, marks), use ranges to list the names of the top five students in one course with marks above 50, without writing a raw loop.
9. Write `parse_order(std::string_view)` that returns `std::expected<Order, ParseError>` for lines like `"rice,2,45000"`. Test valid lines, missing fields and bad numbers.
10. Write the three bugs from section 59.11 and run them with and without `-fsanitize=address,undefined`. Then write a data race on a plain `int` from two `std::jthread`s, catch it with `-fsanitize=thread`, and fix it with `std::atomic`.
11. Add GoogleTest through vcpkg or `FetchContent` to your CMake project and write tests for exercises 4 and 9. Run them with `ctest`.
12. Build the Qt stock-check app. Then replace the fake "12 in stock" with a `StockWatcher` object whose `countChanged` signal updates the label.
13. Build the ride-hailing service from section 59.18, run its tests under sanitizers, and write a small load test that sends 1,000 GPS updates from several threads while querying `/drivers/nearby`. Build it again with `-fsanitize=thread` and confirm there are no races.
14. Build llama.cpp from source, run a small GGUF model with `llama-server`, and call it from Python with the OpenAI SDK by changing the base URL. Then write a pybind11 module with one function and import it from Python.

## Interview questions

> **Interview:** What is RAII and why is it central to C++?

RAII means a resource is acquired in an object's constructor and released in its destructor. Because C++ runs destructors at a known point, when the owning object goes out of scope, whether by a normal return or by an exception unwinding the stack, the resource can never be forgotten. It applies to any resource, not only memory: files, sockets, database connections, mutex locks and threads. The standard library is built on it with `std::vector`, `std::string`, `std::unique_ptr`, `std::lock_guard` and `std::jthread`. In practice it means modern C++ code almost never calls `delete` or unlocks by hand, and most classes need no destructor at all because their members already clean up, which is the rule of zero.

> **Interview:** Explain the difference between `std::unique_ptr`, `std::shared_ptr` and `std::weak_ptr`.

`std::unique_ptr` has a single owner. It cannot be copied, only moved, and costs the same as a raw pointer, so it is the default for heap objects such as polymorphic types. `std::shared_ptr` allows several owners and frees the object when the last one goes away, using a reference count in a control block that is updated atomically, which costs time and memory. `std::weak_ptr` observes an object owned by `shared_ptr`s without keeping it alive; you call `lock()` to get a temporary `shared_ptr` if it still exists. I use `unique_ptr` by default, `shared_ptr` only when ownership is truly shared and lifetimes cannot be ordered, and `weak_ptr` to break reference cycles or for caches.

> **Interview:** What does `std::move` do, and what state is an object in after it has been moved from?

`std::move` does not move anything. It is a cast to an rvalue reference, which allows overload resolution to choose a move constructor or move assignment instead of a copy. The move operation itself is defined by the type, and usually steals heap buffers in constant time. After a move, standard library objects are in a valid but unspecified state: you can destroy them or assign a new value, but you must not rely on their contents. Move constructors should be `noexcept`, because `std::vector` only moves elements when growing if the move cannot throw. I also avoid `return std::move(local);`, because it can prevent copy elision.

> **Interview:** What is undefined behaviour? Give examples and say how you find it.

Undefined behaviour is an operation the C++ standard gives no meaning to, so the compiler may assume it never happens, and the program may crash, give wrong results or appear to work until optimisation settings change. Examples are reading through a dangling pointer, indexing out of bounds with `[]`, signed integer overflow, reading an uninitialised variable, dereferencing null and data races between threads. To find it I compile with high warning levels, run clang-tidy, and build and run the test suite with AddressSanitizer and UndefinedBehaviorSanitizer, plus a separate ThreadSanitizer build for concurrent code. In code I prefer `at()` in non-hot paths, value types, and smart pointers to reduce the chances in the first place.

> **Interview:** How do templates differ from generics in TypeScript or Java, and what do concepts add?

C++ templates are instantiated at compile time: the compiler generates separate code for each set of type arguments, so there is no runtime cost and the code can use the type's real size and operations. TypeScript generics are erased after type checking and Java generics share one compiled body with type erasure. The downside of templates is longer compile times, larger binaries and, historically, very long error messages from deep inside the template. C++20 concepts let you state requirements such as `std::integral` or "has a `price()` member returning a number" on template parameters. They are checked at the call site, so errors are short and clear, and they document the interface of generic code.

> **Interview:** What changed in C++20 and C++23 that you use day to day?

From C++20 I use concepts for generic code, ranges and views for readable pipelines, `std::format` for type-safe formatting, `std::span` for passing contiguous data, `std::jthread` with stop tokens, `contains` on maps and `starts_with` on strings, `std::erase_if`, designated initialisers and the defaulted `<=>` and `==` operators. From C++23 I use `std::expected` for error handling, the monadic operations on `std::optional`, `std::print`, and `std::ranges::to` to collect views. I check the compiler support tables before relying on newer library features, because standard libraries such as libstdc++, libc++ and Microsoft's STL add them at different times. Modules are standard in C++20, but I would only adopt them where the compilers and CMake versions in use support them well.

> **Interview:** How would you structure and build a cross-platform C++ project?

I would use CMake with a top-level `CMakeLists.txt`, the core logic in a library target with public headers under `include/` and sources under `src/`, thin executables that link the library, and tests in a `tests/` folder linked to the same library. All settings would be on targets with the right `PUBLIC` or `PRIVATE` scope, the standard set with `CMAKE_CXX_STANDARD`, and `CMakePresets.json` for debug, release and sanitizer builds with Ninja. Dependencies would come from vcpkg with a manifest and a pinned baseline, or Conan if the company hosts binaries. CI would build on Linux, Windows and macOS, run CTest with GoogleTest, run an ASan and UBSan job and a clang-tidy job, and treat warnings as errors.

> **Interview:** Why is C++ still used for AI when most AI developers write Python?

Python is the interface, but the expensive work is matrix maths on CPUs and GPUs, which must be as fast as the hardware allows. PyTorch's tensor library ATen, its autograd engine and operator dispatch are in C++, with GPU kernels in CUDA C++, and Python calls into them through bindings. Inference engines such as ONNX Runtime, TensorRT and llama.cpp are C or C++ because they need control over memory layout, quantised data types, SIMD instructions and threads, and must run without Python on servers, phones and laptops. As an AI engineer, I would use C++ through Python most of the time, but being able to build llama.cpp, read a custom operator or write a pybind11 extension helps when performance or deployment requires it.

> **Interview:** When would you choose C++ for a new backend service, and when would you not?

I would choose C++ when the service has a hot path with strict latency or throughput needs that a garbage-collected runtime struggles with, such as matching thousands of drivers per second in memory, market data processing, or model inference, or when it must reuse existing C++ libraries. Even then I would keep it small and focused, with the rest of the system in a language like TypeScript or Go. For a normal CRUD API with authentication and a database, I would not choose C++, because development is slower, the ecosystem for web services is smaller and memory-safety bugs carry security risk. For new low-level code where safety matters most, I would also consider Rust.
