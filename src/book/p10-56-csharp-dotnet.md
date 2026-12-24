# Chapter 56: C# and .NET: ASP.NET Core, Entity Framework Core, Blazor, MAUI and Unity

Open the job adverts for backend developers in banks, hospitals, insurance companies, airlines and government offices, and you will see one stack again and again: **C#** with **.NET**, **ASP.NET Core** for APIs, **Entity Framework Core** for the database and SQL Server or PostgreSQL behind it. Open the job adverts for game developers and you see C# again, this time inside **Unity**. C# is one of the few languages that is used for business backends, web front ends, mobile and desktop apps and games, with one compiler, one package manager and one set of tools.

For you, C# is easier to learn than it looks. Anders Hejlsberg, who led the design of C#, later led the design of TypeScript (Chapter 15). The two languages share many ideas: classes with access modifiers, generics in angle brackets, `async` and `await`, lambdas with `=>`, and a type system that catches mistakes before the code runs. ASP.NET Core also feels familiar if you know NestJS (Chapters 23 and 24): both have controllers, a dependency injection container, middleware, validation and guards. Entity Framework Core plays the role that Prisma plays in your projects (Chapter 31).

This chapter takes you from installing the .NET SDK to building a tested API with PostgreSQL. You will learn modern C# (records, nullable reference types, LINQ, `async`/`await`, pattern matching and the new union types), the `dotnet` command-line tool, testing with xUnit, ASP.NET Core with minimal APIs and controllers, dependency injection, EF Core migrations and queries, Blazor for web UIs, .NET MAUI for mobile and desktop, and an overview of Unity. The examples target **.NET 11**, the current release, which came out in November 2026. Where a feature needs .NET 11, the text says so. The rest also works on **.NET 10**, the long-term support release.

**What you will learn in this chapter**

- Why C# and .NET were created, and how .NET Framework, Mono, .NET Core and today's .NET relate
- How .NET runs code: C# compiler, IL, the CLR, the JIT, Native AOT and the garbage collector
- Installing the SDK, the `dotnet` CLI, project files, top-level programs and file-based apps
- C# syntax: types, control flow, methods, lambdas, collections, collection expressions and LINQ
- Classes, properties, primary constructors, records, structs, interfaces, generics and extension members
- Pattern matching, switch expressions, and C# 15 union types and closed hierarchies
- Exceptions, nullable reference types, `IDisposable`, `using` and the garbage collector
- Concurrency with `Task`, `async`/`await`, cancellation, `Parallel.ForEachAsync` and channels
- NuGet packages, solutions, project structure and unit tests with xUnit v3
- ASP.NET Core: the middleware pipeline, minimal APIs, controllers, validation, OpenAPI, configuration and DI lifetimes
- Entity Framework Core with PostgreSQL: DbContext, migrations, LINQ queries, tracking, transactions and concurrency
- Blazor render modes and components, .NET MAUI with MVVM, and Unity scripts with `MonoBehaviour`
- How C# compares with TypeScript, Python and Dart, and how ASP.NET Core maps to NestJS
- A complete hospital appointment API with EF Core, PostgreSQL, integration tests and Docker

> **Analogy:** Think of .NET as a **franchise of shops**. Every shop is trained at the same **school** (the C# language), gets its goods from the same **supply chain** (NuGet packages), and follows the same **head-office rulebook** (the runtime and the base class library). But the shops have different formats. **ASP.NET Core** is the wholesale counter that serves other businesses over the phone (an API). **Blazor** is the shop window that customers walk past (a web UI). **.NET MAUI** is the delivery van that goes to customers' homes (mobile and desktop apps). **Unity** is the amusement arcade run under a separate licence (games). A worker trained in one format can move to another, because the school, the rulebook and the supply chain are the same. We will come back to this franchise during the chapter.

## 56.1 The problem C# and .NET solved

### Windows development before .NET

In the late 1990s, Windows programmers had several ways to build software, and none of them was pleasant for large business apps. **C++** with the Win32 API was fast but made memory bugs, crashes and security holes easy. **Visual Basic 6** was quick for forms but weak for large programs. **COM** let components from different languages talk to each other, but installing a new version of a shared library often broke other programs, a problem nicknamed **"DLL hell"**. At the same time, **Java** had shown that a language running on a virtual machine, with garbage collection and a big standard library, made business software much safer to write.

> **The problem it solved:** Microsoft had its own Java implementation, Visual J++, but Sun Microsystems sued in 1997, arguing that Microsoft had changed Java in incompatible ways. The case was settled in 2001. Meanwhile Microsoft built its own managed platform. A team led by **Anders Hejlsberg**, the creator of Turbo Pascal and Delphi, designed a new language called **C#**, and Microsoft announced it with the **.NET Framework** in 2000. Version 1.0 shipped in early 2002. .NET gave Windows developers a virtual machine with garbage collection, a large class library, and one type system that several languages (C#, Visual Basic .NET and later F#) could share. Programs could not corrupt memory by accident, components carried their version numbers, and ASP.NET brought the same platform to web servers.

### From Windows-only to cross-platform

The .NET Framework only ran on Windows. In 2004 **Miguel de Icaza** and his team released **Mono**, an open-source implementation of .NET for Linux and macOS. Mono later became the base for **Xamarin** (C# apps for iOS and Android) and for the scripting in **Unity**.

Microsoft then rebuilt .NET from scratch as **.NET Core**: open source, cross-platform, fast, and installed per app instead of once per machine. .NET Core 1.0 shipped in 2016. In 2020 Microsoft merged the lines and dropped the word "Core": **.NET 5** was the next version of .NET Core and the future of the whole platform. The old .NET Framework 4.8 is still supported on Windows, but it receives only fixes. Every new project uses modern .NET.

> **From the past:** On 12 November 2014, at its Connect() developer event, Microsoft announced that it would open-source the .NET server stack, publish it on GitHub under the MIT licence, and support it on Linux and macOS. For a company that had treated Linux as a competitor, this was a big change of direction. It worked: within a few years, most .NET contributions came through public pull requests, ASP.NET Core became one of the fastest web frameworks in independent benchmarks, and .NET apps started running in Linux containers in every cloud. The lesson is that a platform grows when people can read its source, run it anywhere and send fixes, not only when it has good features.

### Release rhythm: LTS and STS

A new major .NET version ships every November. Even-numbered versions are **Long Term Support (LTS)** releases, supported for three years. Odd-numbered versions are **Standard Term Support (STS)** releases, supported for two years. Both get the same quality and the same monthly security patches. Only the support length differs.

> **Difference:** **LTS vs STS.** An LTS release (.NET 8, .NET 10) is supported for three years, so a hospital or bank that upgrades slowly can stay on it longer. An STS release (.NET 9, .NET 11) is supported for two years and gets the newest features first. Choose LTS for systems that a team will touch rarely, and either one for actively developed apps that upgrade every year. In both cases, install the monthly patch releases.

### How .NET runs your code

C# is not compiled straight to machine code. The C# compiler, called **Roslyn**, turns your source into **IL** (Intermediate Language), a CPU-independent bytecode, and stores it in an **assembly** (a `.dll` file) with **metadata** that describes every type. When the program starts, the **CLR** (Common Language Runtime) loads the assembly, and its **JIT** (just-in-time) compiler turns each method into machine code the first time it is called. The CLR also runs the **garbage collector**, checks types, and handles exceptions and threads.

```text
  Program.cs  ──►  Roslyn (C# compiler)  ──►  MyApp.dll  (IL + metadata)
                                                  │
                         dotnet MyApp.dll         ▼
                ┌─────────────────────────────────────────────┐
                │ CLR: loader, JIT, garbage collector,        │
                │      type safety, exceptions, thread pool   │
                ├─────────────────────────────────────────────┤
                │ Base class library: collections, I/O, HTTP, │
                │ JSON, LINQ, threading, crypto ...           │
                └─────────────────────────────────────────────┘
                                   │
                          machine code on x64 or ARM64
```

Modern .NET's JIT uses **tiered compilation**: it first compiles a method quickly with few optimisations, counts how often it runs, and recompiles hot methods with full optimisations, using what it learned at run time. This is why a .NET service gets faster in its first seconds of traffic.

**Native AOT** (ahead-of-time compilation) is the other option. `dotnet publish -p:PublishAot=true` compiles the whole app to one native executable with no JIT. It starts in milliseconds and uses less memory, which suits serverless functions, command-line tools and small containers. The price is that code which loads types dynamically at run time (heavy reflection) does not work, so some libraries are not compatible.

> **Difference:** **JIT vs Native AOT.** With the JIT, the app ships as IL and is compiled on the machine where it runs. Start-up is slower, but the JIT can optimise for the real CPU and real traffic, and every library works. With Native AOT, compilation happens at publish time. Start-up is very fast and the file is self-contained, but dynamic code is limited and each target OS and CPU needs its own build. Use the JIT by default for web APIs, and Native AOT for CLI tools, functions and apps where start-up time matters.

> **In one line:** C# compiles to IL, and the .NET runtime turns IL into fast machine code, manages memory and gives you a huge standard library on Windows, Linux and macOS.

## 56.2 Installing .NET and your first program

### SDK and runtime

There are two things you can install:

- The **SDK** (software development kit) contains the compilers, the `dotnet` CLI, project templates and the runtimes. Developers install the SDK.
- A **runtime** only runs apps that are already built. Servers and containers install a runtime. There are three: the .NET runtime (console apps), the ASP.NET Core runtime (web apps) and, on Windows, the Desktop runtime.

On Ubuntu, the simplest way to get the current SDK in your home folder is Microsoft's install script:

```bash
# Download and run the official install script for the .NET 11 SDK.
curl -sSL https://dot.net/v1/dotnet-install.sh -o dotnet-install.sh
chmod +x dotnet-install.sh
./dotnet-install.sh --channel 11.0

# Put dotnet on your PATH (add these two lines to ~/.bashrc).
export DOTNET_ROOT="$HOME/.dotnet"
export PATH="$PATH:$DOTNET_ROOT:$DOTNET_ROOT/tools"

dotnet --info          # SDK version, runtimes, OS and architecture
dotnet --list-sdks     # every SDK installed side by side
```

Ubuntu also packages the LTS release directly, for example `sudo apt install dotnet-sdk-10.0`. On Windows and macOS, use the installer from `dotnet.microsoft.com`. Several SDKs and runtimes can live side by side, and each project chooses which one it targets.

For an editor, use **Visual Studio Code** with Microsoft's **C# Dev Kit** extension, or **JetBrains Rider**, which is free for non-commercial use. **Visual Studio** (Windows) is the full IDE that many companies use.

### Your first program

```bash
dotnet new console -o HelloClinic   # create a project from the console template
cd HelloClinic
dotnet run                          # restore, build and run in one step
```

The template creates two files. `Program.cs` holds one line:

```csharp
Console.WriteLine("Hello, World!");
```

There is no class and no `Main` method. This is a **top-level program**: the compiler wraps the statements in a hidden `Main` method, and `args` holds the command-line arguments. Older code shows the full form, `static void Main(string[] args)` inside a `Program` class, which still works. Pass arguments with `dotnet run -- Ayesha`: everything after `--` goes to your program.

### The project file

The second file is `HelloClinic.csproj`, an XML file read by **MSBuild**, the build engine of .NET. It plays the role of `package.json` and `tsconfig.json` together.

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net11.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

</Project>
```

Field by field:

- `Sdk="Microsoft.NET.Sdk"` chooses the project type. Web projects use `Microsoft.NET.Sdk.Web`, which adds ASP.NET Core.
- `OutputType` is `Exe` for a program you run and `Library` (the default) for a `.dll` used by other projects.
- `TargetFramework` is the **target framework moniker** (TFM): which .NET version the code is built for. Change it to `net10.0` to target the LTS release.
- `ImplicitUsings` adds common `using` lines (`System`, `System.Linq`, `System.Collections.Generic`, `System.Threading.Tasks` and others) to every file, so you do not repeat them.
- `Nullable` turns on **nullable reference types** (section 56.5). Keep it on in every project.

Every `.cs` file inside the project folder is compiled automatically. You do not list files. When you add packages, they appear as `PackageReference` lines in this file.

### The dotnet CLI

The `dotnet` command does everything: create, restore, build, run, test, publish and manage packages and tools.

| Command | What it does | Closest Node.js equivalent |
|---|---|---|
| `dotnet new webapi -o Api` | Create a project from a template | `nest new api` |
| `dotnet build` | Compile to `bin/Debug/net11.0/` | `tsc` |
| `dotnet run` | Build and run | `npm run start` |
| `dotnet watch` | Run and reload on file changes | `nodemon`, `nest start --watch` |
| `dotnet test` | Build and run test projects | `npm test` |
| `dotnet add package X` | Add a NuGet package | `npm install X` |
| `dotnet publish -c Release` | Build an optimised, deployable output | `npm run build` |
| `dotnet format` | Format code and apply style fixes | `prettier`, `eslint --fix` |

### File-based apps

Since .NET 10 you can run a single `.cs` file with no project at all, which is handy for scripts and learning. A `#:package` line pulls in a NuGet package:

```csharp
#!/usr/bin/env dotnet
#:package Humanizer@2.*
// hello.cs: run with `dotnet run hello.cs`, or make it executable and run ./hello.cs
using Humanizer;

var lastVisit = DateTime.UtcNow.AddDays(-3);
Console.WriteLine($"Last visit: {lastVisit.Humanize()}");   // "Last visit: 3 days ago"
```

When the script grows, `dotnet project convert hello.cs` turns it into a normal project.

> **In one line:** Install the SDK, create projects with `dotnet new`, and use `dotnet run`, `dotnet test` and `dotnet publish` for the whole life of the project.

## 56.3 Syntax, types, control flow, functions and collections

### Variables and built-in types

C# is **statically typed**: every variable has a type that the compiler knows. You can write the type, or let the compiler infer it with `var`. Unlike JavaScript's `var`, C#'s `var` still gives a fixed type; it only saves typing.

```csharp
int beds = 120;                 // 32-bit whole number
long patientCount = 4_500_000;  // 64-bit whole number; _ separates digits
double temperature = 37.2;      // 64-bit binary floating point
decimal fee = 1500.50m;         // 128-bit decimal: use for money; note the m suffix
bool isOpen = true;
char ward = 'B';
string name = "Ayesha";         // immutable UTF-16 text
var city = "Lahore";            // inferred as string
const int MaxSlotsPerDay = 32;  // compile-time constant

// String interpolation and formatting.
Console.WriteLine($"{name} pays Rs {fee:N2} in {city}");   // "Rs 1,500.50"

// Raw string literals: no escaping, keeps the layout. Good for JSON and SQL.
string json = """
    { "name": "Ayesha", "ward": "B" }
    """;
```

> **Difference:** **`decimal` vs `double`.** A `double` stores numbers in binary, so `0.1 + 0.2` is `0.30000000000000004`. That is fine for physics, GPS and machine learning, and `double` is fast. A `decimal` stores numbers in base 10 with up to 28 or 29 significant digits, so `0.1m + 0.2m` is exactly `0.3m`. It is slower, but it is the correct type for money, fees, balances and prices. Use `decimal` in C#, and `numeric` in PostgreSQL, for every amount of money.

### Value types and reference types

This is the most important idea in the C# type system. A **value type** (`int`, `double`, `decimal`, `bool`, `DateTime`, every `struct` and `enum`) holds its data directly. Assigning it copies the data. A **reference type** (every `class`, `string`, arrays, `record` classes, delegates) lives on the managed **heap**, and a variable holds a reference to it. Assigning it copies the reference, so two variables can point to the same object.

```csharp
int a = 5;
int b = a;      // copies the value
b = 10;         // a is still 5

int[] first = [1, 2, 3];
int[] second = first;   // copies the reference, not the array
second[0] = 99;         // first[0] is now 99 too
```

TypeScript and Dart only have references for objects. C# lets you choose, which is why it can be very fast for numeric and game code: an array of a million `struct` points is one block of memory with no separate objects for the garbage collector to track.

### Control flow

The usual statements look like TypeScript:

```csharp
int age = 67;

if (age >= 65)
    Console.WriteLine("Senior patient: priority queue");
else if (age < 12)
    Console.WriteLine("Paediatric ward");
else
    Console.WriteLine("General ward");

foreach (var w in new[] { "A", "B", "C" }) Console.Write(w);   // for, while and do work as in TS

// A switch expression returns a value. _ is the "anything else" case.
string Triage(int score) => score switch
{
    >= 8 => "red",
    >= 5 => "yellow",
    >= 0 => "green",
    _ => throw new ArgumentOutOfRangeException(nameof(score)),
};
Console.WriteLine(Triage(6));                          // yellow
```

The switch expression is the modern way to choose a value from several cases. Section 56.4 shows the patterns it can match.

### Methods, parameters and lambdas

```csharp
// A static method with a default parameter value.
static decimal ConsultationFee(decimal baseFee, bool isFollowUp = false)
    => isFollowUp ? baseFee * 0.5m : baseFee;

Console.WriteLine(ConsultationFee(2000m));                   // 2000
Console.WriteLine(ConsultationFee(2000m, isFollowUp: true)); // 1000, named argument

// out parameters return extra values. TryParse never throws.
if (int.TryParse("42", out int bedNumber))
    Console.WriteLine(bedNumber + 1);                        // 43

// Tuples group values without a class.
static (int Min, int Max) MinMax(int[] values) => (values.Min(), values.Max());
var (min, max) = MinMax([4, 9, 1]);
Console.WriteLine($"{min}..{max}");                          // 1..9

// Lambdas and the built-in delegate types Func and Action.
Func<int, int, int> add = (x, y) => x + y;      // takes two ints, returns an int
Action<string> log = message => Console.WriteLine($"[log] {message}");
log($"2 + 3 = {add(2, 3)}");

```

A **delegate** is a type-safe reference to a method, similar to a function type in TypeScript. `Func<T1, T2, TResult>` returns a value, `Action<T>` returns nothing, and `Predicate<T>` returns a `bool`. Events and LINQ are built on delegates.

### Collections

The main collection types live in `System.Collections.Generic`. A **generic** type takes a type parameter in angle brackets, like `List<string>` or `Dictionary<int, Patient>`, exactly like TypeScript generics.

| Type | What it is | TypeScript / Dart equivalent |
|---|---|---|
| `T[]` | Fixed-size array | Fixed-length array |
| `List<T>` | Growable list | `Array` / `List` |
| `Dictionary<TKey, TValue>` | Hash map | `Map` |
| `HashSet<T>` | Set of unique values | `Set` |
| `Queue<T>`, `Stack<T>` | First-in-first-out, last-in-first-out | Arrays used as queues |
| `PriorityQueue<TElement, TPriority>` | Min-heap by priority | None built in |
| `IReadOnlyList<T>` | A read-only view of a list | `readonly T[]` |

**Collection expressions** (C# 12) give one syntax with square brackets for all of them, and `..` spreads another collection in:

```csharp
List<string> wards = ["A", "B"];
string[] more = [.. wards, "ICU"];                    // ["A", "B", "ICU"]

Dictionary<string, int> beds = new()
{
    ["A"] = 30,
    ["ICU"] = 8,
};
beds["B"] = 25;                                       // add or replace
if (beds.TryGetValue("ICU", out var icuBeds))
    Console.WriteLine($"ICU has {icuBeds} beds");

// C# 15 (.NET 11): pass constructor arguments with with(...).
HashSet<string> doctors = [with(StringComparer.OrdinalIgnoreCase), "Dr Khan", "DR KHAN"];
Console.WriteLine(doctors.Count);                     // 1

```

> **Common mistake:** Reading a missing key with `dict[key]`. In TypeScript, `map.get(key)` returns `undefined`. In C#, the indexer throws `KeyNotFoundException`. Use `TryGetValue` when the key may be missing, or `GetValueOrDefault(key)`, and keep the indexer for keys you know exist.

### LINQ: queries over any collection

> **The problem it solved:** Before 2007, filtering, sorting and grouping data in C# meant writing `foreach` loops by hand, and querying a database meant SQL strings that the compiler could not check. **LINQ** (Language Integrated Query), led by Anders Hejlsberg's team and shipped with C# 3.0 and .NET Framework 3.5 in 2007, added query operators that work on any sequence: in-memory lists, XML, and through providers like Entity Framework, databases. To make it possible, C# gained lambdas, extension methods, anonymous types and `var` in the same release.

LINQ methods work on `IEnumerable<T>`, the interface every collection implements. They look like JavaScript's array methods with different names:

| LINQ | JavaScript | Python |
|---|---|---|
| `Where` | `filter` | list comprehension with `if` |
| `Select` | `map` | comprehension / `map` |
| `OrderBy`, `ThenBy` | `sort` | `sorted(key=...)` |
| `GroupBy` | `Object.groupBy` | `itertools.groupby` |
| `Any`, `All` | `some`, `every` | `any`, `all` |
| `First`, `FirstOrDefault` | `find` | `next(...)` |
| `Sum`, `Average`, `Count` | `reduce` | `sum`, `len` |
| `Take`, `Skip` | `slice` | slicing |
| `ToList`, `ToArray`, `ToDictionary` | (arrays are already eager) | `list`, `dict` |

```csharp
var orders = new List<Order>
{
    new(1, "Lahore", 1200m, "delivered"),
    new(2, "Karachi", 800m, "cancelled"),
    new(3, "Lahore", 2500m, "delivered"),
    new(4, "Islamabad", 1500m, "delivered"),
};

// Method syntax: revenue per city for delivered orders, biggest first.
var revenue = orders
    .Where(o => o.Status == "delivered")
    .GroupBy(o => o.City)
    .Select(g => new { City = g.Key, Total = g.Sum(o => o.Amount), Count = g.Count() })
    .OrderByDescending(x => x.Total)
    .ToList();

foreach (var row in revenue)
    Console.WriteLine($"{row.City}: Rs {row.Total} from {row.Count} orders");


record Order(int Id, string City, decimal Amount, string Status);
```

`new { City = ..., Total = ... }` creates an **anonymous type**: a small read-only class with those properties, which the compiler names for you. LINQ also has an SQL-like **query syntax** (`from o in orders where ... select o`), which the compiler turns into the same method calls; most teams prefer method syntax.

### Deferred execution

Most LINQ operators do not run when you call them. They build a recipe, and the work happens when you **enumerate** the result with `foreach`, `ToList`, `Count` or `First`. This is called **deferred execution**.

```csharp
var numbers = new List<int> { 1, 2, 3 };
var doubled = numbers.Select(n => n * 2);   // nothing has run yet

numbers.Add(4);
Console.WriteLine(string.Join(",", doubled)); // 2,4,6,8: it saw the 4 added later
```

> **Common mistake:** Enumerating the same LINQ query many times. Each `foreach`, `Count()` or `Any()` on an un-materialised query runs the whole pipeline again, and with Entity Framework each one is a new database round trip. If you use a result more than once, call `.ToList()` once and reuse the list.

> **Difference:** **`IEnumerable<T>` vs `IQueryable<T>`.** `IEnumerable<T>` runs LINQ in memory: the lambdas are compiled C# code, called on each item. `IQueryable<T>` (used by EF Core) keeps the lambdas as **expression trees**, data structures that describe the code, so a provider can translate them into SQL. The same `Where(p => p.Age > 60)` filters in memory on a list, but becomes `WHERE age > 60` on a database query. Calling `.AsEnumerable()` or `.ToList()` too early switches from SQL to memory and can pull a whole table into your server.

> **In one line:** LINQ gives every collection and every database the same typed query operators, and nothing runs until you enumerate the result.

## 56.4 Classes, records, structs, interfaces and pattern matching

### Classes and properties

The examples in this section are written as top-level programs. C# requires the statements to come first in such a file and the type declarations after them, so each example shows the usage at the top.

A **class** is a reference type with fields, properties, methods and constructors. A **property** looks like a field from outside but runs code (a getter and a setter) inside. In C# you almost never expose public fields; you expose properties.

```csharp
var p = new Patient { Id = 1, FullName = "Ayesha Malik", Phone = "0300 123 4567" };
Console.WriteLine($"{p.FullName} {p.Phone}");   // Ayesha Malik 03001234567

public class Patient
{
    // Auto-property: the compiler creates a hidden field.
    public int Id { get; init; }                 // init: set only while creating the object

    // required: the caller must set it in the object initialiser.
    public required string FullName { get; init; }

    // The field keyword (C# 14) refers to the compiler's hidden backing field.
    public string Phone
    {
        get;
        set => field = value.Replace(" ", "");   // normalise on every assignment
    } = "";

    public DateOnly DateOfBirth { get; init; }

    // A computed, read-only property (simplified: ignores the birthday month).
    public int Age => DateTime.Today.Year - DateOfBirth.Year;
}
```

Access modifiers work like TypeScript's, plus one more: `public` (anyone), `private` (this class only, the default for members), `protected` (this class and subclasses), and `internal` (any code in the same assembly, the default for top-level types). `internal` is how a library hides helpers from its users.

### Constructors and primary constructors

A classic constructor is written like `public InvoiceService(ITaxCalculator tax) => _tax = tax;` with a private field. C# 12 added a shorter form:

```csharp
// A primary constructor (C# 12): parameters after the class name are in scope
// in the whole class body. This is the common style for services with DI.
public class InvoiceService(ITaxCalculator tax)
{
    public decimal Total(decimal amount) => amount + tax.TaxOn(amount);
}

public interface ITaxCalculator { decimal TaxOn(decimal amount); }
```

Primary constructor parameters are not fields and not properties. They are captured variables, and they are not `readonly`, so do not assign to them.

### Records: data with value equality

> **The problem it solved:** Most of the types in a business app are just data: a patient summary, an order line, an API request, an event. Before C# 9 (2020), writing such a type properly meant a constructor, properties, `Equals`, `GetHashCode`, `ToString` and a way to copy with changes, often 40 lines for five fields. **Records** generate all of that from one line, in the same spirit as Kotlin data classes and Python dataclasses.

```csharp
var a = new Money(500m, "PKR");
var b = new Money(500m, "PKR");
Console.WriteLine(a == b);           // True: compares values, not references
Console.WriteLine(a);                // Money { Amount = 500, Currency = PKR }

var c = a with { Amount = 750m };    // a copy with one property changed; a is unchanged
var (amount, currency) = c;          // deconstruction

// A positional record: constructor, init-only properties, value equality,
// ToString, deconstruction and with-expressions are all generated.
public record Money(decimal Amount, string Currency);

// A record can have extra members and validation.
public record OrderLine(string Sku, int Quantity, decimal UnitPrice)
{
    public decimal LineTotal => Quantity * UnitPrice;
}
```

> **Difference:** **`class` vs `record` vs `struct` vs `record struct`.** A `class` is a reference type with **reference equality**: two objects are equal only if they are the same object. Use it for things with identity and behaviour, such as services and EF Core entities. A `record` (record class) is a reference type with **value equality** and easy copying: use it for DTOs, messages, events and results. A `struct` is a value type, copied on assignment, with no heap allocation: use it for small values (about 16 bytes or less) like coordinates or a `Money` type in hot code. A `record struct` is a struct with generated equality and `ToString`. Make structs `readonly` so copies cannot surprise you.

### Interfaces, inheritance and generics

An **interface** is a contract, as in TypeScript, but C# checks it by name (**nominal typing**): a class satisfies an interface only if it declares `: IInterface`. Having the right methods is not enough, unlike TypeScript's structural typing.

```csharp
// A generic method with a constraint: T must implement IComparable<T>.
static T Largest<T>(IEnumerable<T> items) where T : IComparable<T>
{
    using var e = items.GetEnumerator();
    if (!e.MoveNext()) throw new InvalidOperationException("Empty sequence");
    T best = e.Current;
    while (e.MoveNext())
        if (e.Current.CompareTo(best) > 0) best = e.Current;
    return best;
}
Console.WriteLine(Largest(new[] { 3, 17, 5 }));   // 17

public interface INotifier
{
    Task SendAsync(string to, string message, CancellationToken ct = default);
}

public sealed class SmsNotifier : INotifier
{
    public Task SendAsync(string to, string message, CancellationToken ct = default)
    {
        Console.WriteLine($"SMS to {to}: {message}");
        return Task.CompletedTask;
    }
}

```

`sealed` stops further inheritance. Many teams seal classes by default and unseal them only when inheritance is planned. Methods are not virtual unless marked `virtual` or `abstract`; a subclass changes them with `override`. Unlike Java, C# generics keep their type information at run time, so a `List<int>` really stores `int` values without boxing them into objects.

### Extension members

An **extension method** adds a method to an existing type without changing it. LINQ is a set of extension methods on `IEnumerable<T>`. C# 14 added **extension blocks**, which can also add properties.

```csharp
public static class TextExtensions
{
    // Classic extension method: the first parameter has "this".
    public static string Initials(this string fullName) =>
        string.Concat(fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                              .Select(part => char.ToUpperInvariant(part[0])));

    // C# 14 extension block: members inside apply to the receiver "s".
    extension(string s)
    {
        public bool IsBlank => string.IsNullOrWhiteSpace(s);
    }
}

Console.WriteLine("ayesha malik".Initials());   // AM
Console.WriteLine("   ".IsBlank);               // True
```

### Pattern matching

**Pattern matching** tests a value against a shape and pulls data out of it in one step. It works in `is` expressions, `switch` statements and switch expressions.

```csharp
object input = 42;
if (input is int n and > 0)                      // type pattern + relational pattern
    Console.WriteLine($"positive int {n}");

// Property patterns look inside objects. Patterns are checked top to bottom.
static decimal DeliveryFee(Customer c, decimal orderTotal) => (c, orderTotal) switch
{
    ({ IsPremium: true }, _) => 0m,
    (_, >= 3000m) => 0m,
    ({ Address.City: "Lahore" or "Karachi" or "Islamabad" }, _) => 99m,
    ({ Address.Country: "Pakistan" }, _) => 199m,
    _ => 999m,
};

// List patterns (C# 11) match arrays and lists by position. .. matches the rest.
static string Describe(int[] readings) => readings switch
{
    [] => "no readings",
    [var only] => $"one reading: {only}",
    [var first, .., var last] when last > first => "rising",
    [_, .., _] => "falling or flat",
};
Console.WriteLine(Describe([98, 99, 101]));      // rising

public record Address(string City, string Country);
public record Customer(string Name, Address Address, bool IsPremium);
```

The compiler checks switch expressions for **exhaustiveness**: if some input could match no arm, it warns you. That check becomes much more useful with the next feature.

### Union types and closed hierarchies (C# 15)

For years C# developers asked for **discriminated unions**, the feature TypeScript gives you with `type Result = Ok | NotFound`. C# 15, which ships with .NET 11, adds **union types**: a value that is exactly one of a fixed set of **case types**.

```csharp
// .NET 11 / C# 15
static BookingResult Book(int doctorId, DateTimeOffset at) =>
    doctorId == 7 ? new Booked(1001, at) : new DoctorNotFound(doctorId);   // implicit conversion

// No default arm is needed: the compiler knows all three cases.
string message = Book(7, DateTimeOffset.UtcNow) switch
{
    Booked b => $"Booked #{b.AppointmentId}",
    SlotTaken t => $"{t.StartsAt:t} is already taken",
    DoctorNotFound d => $"No doctor {d.DoctorId}",
};
Console.WriteLine(message);

public sealed record Booked(int AppointmentId, DateTimeOffset StartsAt);
public sealed record SlotTaken(DateTimeOffset StartsAt);
public sealed record DoctorNotFound(int DoctorId);
public union BookingResult(Booked, SlotTaken, DoctorNotFound);
```

If someone later adds a fourth case, every switch that does not handle it gets a compiler warning. A **closed hierarchy** gives the same check for a class hierarchy you own: a `closed` class can only be derived from inside its own assembly, so the compiler knows every direct subclass.

For example, `public closed record PaymentState;` followed by `public record Paid(decimal Amount) : PaymentState;` and similar records makes a switch over `PaymentState` exhaustive without a `_` arm.

> **Difference:** **Union vs closed hierarchy vs plain base class.** A `union` combines types that already exist and need not be related, such as two records from different modules. A `closed` hierarchy is a family you design yourself, with shared members in the base type. A plain abstract base class can be extended by anyone, so the compiler can never prove a switch is complete and you need a `_` arm. Prefer unions or closed hierarchies for results and states, so that a forgotten case is a compiler warning rather than a production bug.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could model a transfer's outcome as a union of `Completed`, `InsufficientFunds`, `LimitExceeded`, `FlaggedForReview` and `ReceiverNotFound`. The API layer switches over the union to choose the HTTP status and message, and the mobile app's notification code switches over it to choose the text. When the fraud team adds a `RequiresOtp` case, the compiler lists every switch that must handle it, so no screen silently shows "unknown error" to a customer whose money is waiting.

> **In one line:** Use classes for things with identity, records for data, small structs for hot values, and pattern matching with unions to handle every case the compiler can check.

## 56.5 Errors, null safety and memory

### Exceptions

C# reports errors with **exceptions**. They work like `throw` and `try`/`catch` in TypeScript, with typed catch blocks and **exception filters**.

```csharp
using System.Net;

static async Task<string> FetchRatesAsync(HttpClient http)
{
    try
    {
        return await http.GetStringAsync("https://example.com/rates");
    }
    catch (HttpRequestException ex) when (ex.StatusCode == HttpStatusCode.NotFound)
    {
        return "{}";                 // a filter: catch only 404, let other errors pass
    }
    catch (TaskCanceledException)
    {
        throw new TimeoutException("Rates service did not answer in time");
    }
    finally
    {
        Console.WriteLine("rates call finished");   // always runs
    }
}

// A custom exception type carries extra data for the handler.
public class InsufficientFundsException(decimal balance, decimal requested)
    : Exception($"Balance {balance} is less than {requested}")
{
    public decimal Balance { get; } = balance;
    public decimal Requested { get; } = requested;
}
```

Guidelines that professionals follow:

- Throw exceptions for **exceptional** situations: a bug, a broken dependency, invalid arguments. Use `ArgumentNullException.ThrowIfNull(x)` and `ArgumentOutOfRangeException.ThrowIfNegative(n)` at the top of public methods.
- For **expected** outcomes such as "slot already booked" or "wrong PIN", return a result value (a union, a record, or a `bool` with `out`), because exceptions are slow and hide the control flow.
- Rethrow with `throw;`, never `throw ex;`. The second form resets the stack trace and hides where the error happened.
- Catch only what you can handle. In ASP.NET Core, a global exception handler (section 56.8) turns unexpected exceptions into a clean 500 response.

> **Common mistake:** Writing `catch (Exception) { }` to "make the error go away". The program continues in a broken state, the log shows nothing, and the bug appears hours later somewhere else. If you must catch everything at a boundary (a background job loop, for example), log the exception with its stack trace and decide clearly whether to retry, skip or stop.

### Nullable reference types

> **The problem it solved:** For most of C#'s life, any reference variable could hold `null`, and `NullReferenceException` was the most common crash in .NET apps. C# 8.0, released in 2019, added **nullable reference types**: when the feature is on, `string` means "never null" and `string?` means "may be null", and the compiler warns whenever you might use a null value. New project templates have switched it on since .NET 6.

```csharp
string name = "Ayesha";      // non-nullable: the compiler warns if you assign null
string? middleName = null;   // nullable: allowed to be null

// Warning CS8602 if you write middleName.Length, because it may be null.
int length = middleName?.Length ?? 0;   // ?. stops at null; ?? gives a fallback
middleName ??= "-";                     // assign only if currently null

static string Greeting(Patient? patient)
{
    if (patient is null) return "Hello, guest";
    return $"Hello, {patient.FullName}";   // the compiler knows patient is not null here
}

// The null-forgiving operator ! silences the warning. Use it only when you are sure.
string config = Environment.GetEnvironmentVariable("HOME")!;
```

Nullable value types use the same `?` but mean something different: `int?` is short for `Nullable<int>`, a real wrapper struct with `HasValue` and `Value`. It is how you model an optional number, such as a nullable `discharged_at` column in the database.

> **Difference:** **`string?` vs `int?`.** `string?` is only an annotation for the compiler. At run time it is the same `string` type, and nothing stops a null arriving from old code or bad JSON, so you still validate input at boundaries. `int?` is a different type at run time (`Nullable<int>`), which the runtime itself understands. Both use `?.`, `??` and `is null` in the same way.

> **Warning:** Nullable reference types are warnings, not errors, by default. A team that ignores 300 warnings has no null safety at all. Add `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>` (or at least `<WarningsAsErrors>nullable</WarningsAsErrors>`) to your project file, so a possible null dereference fails the build.

> **Difference:** **C# nullability vs Dart null safety vs TypeScript `strictNullChecks`.** All three use a `?` suffix and flow analysis, and all three narrow a variable after an `is null` or `!= null` check. Dart's null safety is **sound**: the runtime guarantees that a non-nullable variable is never null. TypeScript and C# are not sound: their checks exist only at compile time, so values from JSON, reflection or older libraries can still be null. C# has the extra split between nullable reference types (annotations) and nullable value types (a real `Nullable<T>`).

### Memory: the garbage collector and IDisposable

.NET manages memory with a **generational garbage collector** (GC). New objects go into **generation 0**. Most die young (a request's temporary strings, for example) and are collected cheaply. Objects that survive move to generation 1 and then generation 2, which is collected rarely. Very large objects (85,000 bytes or more) go to the **large object heap**. You never free memory yourself.

The GC frees memory, but not other resources: open files, database connections, sockets. Types that hold such resources implement **`IDisposable`** (or `IAsyncDisposable`) with a `Dispose` method. The `using` statement calls it for you, even when an exception happens:

```csharp
using System.Text;

// using declaration: disposed at the end of the enclosing block or method.
using var file = File.CreateText("report.txt");
file.WriteLine("Daily admissions: 42");

// await using for async disposal, for example a database connection or stream.
await using var stream = new FileStream("audit.log", FileMode.Append);
await stream.WriteAsync(Encoding.UTF8.GetBytes("login ok\n"));
```

> **Difference:** **Garbage collection vs `Dispose`.** The garbage collector reclaims **memory** some time after an object becomes unreachable; you cannot predict when. `Dispose` releases **other resources** (file handles, connections, locks) right now, at a point you control. Forgetting `using` on a connection does not leak memory for long, but it can exhaust the connection pool in minutes under load.

For very fast code, .NET offers **`Span<T>`** and **`Memory<T>`**: views over part of an array, string or native memory, with no copying. Kestrel and the JSON serializer use them internally; business code rarely needs them.

> **In one line:** Use exceptions for the unexpected and results for the expected, keep nullable reference types on with warnings as errors, and wrap every disposable resource in `using`.

## 56.6 Concurrency: tasks, async/await and channels

### Threads, the thread pool and Task

A .NET process can run many **threads** at once, on all CPU cores. Creating a thread is expensive, so .NET keeps a **thread pool**: a set of worker threads that run short pieces of work and are reused. You rarely create threads yourself. Instead you work with **`Task`** and **`Task<T>`**, objects that represent work that will finish later, like a JavaScript `Promise` or a Dart `Future`.

The big difference from Node.js is that .NET is **multi-threaded**. Node.js runs your JavaScript on one thread and uses the event loop for I/O. ASP.NET Core runs requests on many thread-pool threads at the same time, so two requests can execute your C# code truly in parallel on two cores. This gives more throughput for CPU work, and it also means shared data needs protection.

### async and await

> **The problem it solved:** Before 2012, asynchronous .NET code used callbacks and patterns such as `BeginRead`/`EndRead`, which were hard to read and harder to get right. C# 5.0, released in 2012, introduced the `async` and `await` keywords: the compiler rewrites an `async` method into a state machine that pauses at each `await` without blocking the thread, and resumes when the awaited task finishes. The idea spread to many other languages, including JavaScript (2017), Python and Dart, which is why your TypeScript and Dart code looks so similar.

```csharp
using System.Diagnostics;

var http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
var sw = Stopwatch.StartNew();

// Start three requests at once, then wait for all of them: like Promise.all.
Task<string> doctors = http.GetStringAsync("https://example.com/doctors");
Task<string> wards = http.GetStringAsync("https://example.com/wards");
Task<string> news = http.GetStringAsync("https://example.com/news");
string[] results = await Task.WhenAll(doctors, wards, news);

Console.WriteLine($"{results.Length} responses in {sw.ElapsedMilliseconds} ms");

// An async method returns Task or Task<T>. By convention its name ends in Async.
static async Task<int> CountLinesAsync(string path, CancellationToken ct)
{
    string text = await File.ReadAllTextAsync(path, ct);
    return text.Split('\n').Length;
}
```

| C# | TypeScript | Dart | Python |
|---|---|---|---|
| `Task<T>` | `Promise<T>` | `Future<T>` | coroutine / `asyncio.Task` |
| `await Task.WhenAll(a, b)` | `await Promise.all([a, b])` | `await Future.wait([a, b])` | `await asyncio.gather(a, b)` |
| `await Task.WhenAny(a, b)` | `await Promise.race([a, b])` | `Future.any` | `asyncio.wait(..., FIRST_COMPLETED)` |
| `IAsyncEnumerable<T>` + `await foreach` | `AsyncIterable` + `for await` | `Stream<T>` + `await for` | async generator + `async for` |
| `CancellationToken` | `AbortSignal` | (none built in) | task cancellation |

### Cancellation

A **`CancellationToken`** lets the caller say "stop, I no longer need this". ASP.NET Core gives every request a token that is cancelled when the client disconnects. Pass it down to every async call: database queries, HTTP calls and file reads all accept one.

To add a time limit yourself, create `new CancellationTokenSource(TimeSpan.FromSeconds(2))` and pass its `Token`. When the time is up, the awaited operation throws `OperationCanceledException`, which you catch at the level that can decide what to do.

### The mistakes that break async code

> **Common mistake:** Blocking on async code with `.Result` or `.Wait()`. It blocks a thread-pool thread while it waits, and under load the pool runs out of threads, so requests queue up and the server looks frozen even though the CPU is idle. This is called **thread-pool starvation**. In old ASP.NET and in UI apps it can also deadlock. The rule is "async all the way": if you call an async method, make your own method `async` and `await` it.

> **Common mistake:** Writing `async void` methods. An `async void` method cannot be awaited, so the caller cannot know when it finishes, and an exception inside it crashes the whole process. Return `Task` instead. The only exception is UI event handlers, such as a button click in MAUI, where the framework requires `void`.

Library code often adds `.ConfigureAwait(false)` to awaits. It tells the runtime that the rest of the method does not need to resume on the original context (such as a UI thread). ASP.NET Core has no such context, so in application code you can leave it out.

### Protecting shared data

When several threads touch the same data, you need **synchronisation**. Use, in order of preference:

1. Avoid sharing: give each request its own objects. This is why services that hold request data are "scoped" (section 56.8).
2. Use thread-safe types: `ConcurrentDictionary<TKey, TValue>`, `Interlocked.Increment(ref counter)`.
3. Use a lock for a small critical section: `lock (_gate) { ... }`, where `_gate` is a `System.Threading.Lock` (added in C# 13).

```csharp
using System.Collections.Concurrent;

var visits = new ConcurrentDictionary<string, int>();
int total = 0;

await Parallel.ForEachAsync(Enumerable.Range(1, 1000), async (i, ct) =>
{
    string ward = i % 2 == 0 ? "A" : "B";
    visits.AddOrUpdate(ward, 1, (_, old) => old + 1);    // atomic per key
    Interlocked.Increment(ref total);                      // atomic counter
    await Task.Yield();
});

Console.WriteLine($"A={visits["A"]} B={visits["B"]} total={total}");   // A=500 B=500 total=1000

```

> **Warning:** A C# `lock` only protects data inside **one process**. When the API runs as three containers behind a load balancer, three locks exist and none of them sees the others. For money and stock, the real protection must be in the database: a transaction with `SELECT ... FOR UPDATE`, a unique constraint, or optimistic concurrency (section 56.9).

### Channels: producer and consumer queues

A **`Channel<T>`** is an async, thread-safe queue in memory. Producers write items and consumers read them with `await`, which is the cleanest way to hand work from API requests to a background worker.

```csharp
using System.Threading.Channels;

// A bounded channel: writers wait when 100 items are queued, which protects memory.
var channel = Channel.CreateBounded<string>(new BoundedChannelOptions(100)
{
    FullMode = BoundedChannelFullMode.Wait,
});

var consumer = Task.Run(async () =>
{
    await foreach (var sms in channel.Reader.ReadAllAsync())
        Console.WriteLine($"Sending: {sms}");
});

for (int i = 1; i <= 3; i++)
    await channel.Writer.WriteAsync($"Your rider is {i} km away");

channel.Writer.Complete();   // no more items; ReadAllAsync ends after the last one
await consumer;
```

> **Real-world example:** A food delivery app like **foodpanda** could run a .NET service that receives rider GPS updates over SignalR, ASP.NET Core's real-time library and the counterpart of Socket.IO (Chapter 25). Each update is written to a bounded channel. One background worker reads the channel, batches points for a second and saves them to the database in one insert, while another pushes the latest position to the customer's tracking screen. If the database slows down, the bounded channel fills up and the hub starts dropping old points for the same rider instead of letting memory grow until the server crashes.

> **In one line:** In .NET, `Task` plus `async`/`await` handles waiting, the thread pool handles parallel work, and shared state needs concurrent types, locks or, across servers, the database.

## 56.7 Projects, NuGet, solutions and testing with xUnit

### NuGet packages

**NuGet** is the package manager of .NET, and `nuget.org` is its public registry, like npm and `npmjs.com`. Packages are added with the CLI and recorded in the project file:

```bash
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL   # latest stable version
dotnet list package --outdated                             # what can be updated
dotnet list package --vulnerable                           # known security advisories
dotnet remove package Some.Package
```

```xml
<ItemGroup>
  <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="11.0.0" />
</ItemGroup>
```

There is no `node_modules` folder in your project. Packages are downloaded once into a global cache in `~/.nuget/packages` and shared by every project. A `packages.lock.json` file, like `package-lock.json`, is optional; enable it with `<RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>` for repeatable CI builds.

> **From the past:** In August 2023 the maintainer of **Moq**, the most popular mocking library for .NET tests, released version 4.20.0 with a new dependency called **SponsorLink**. During builds, SponsorLink read the developer's Git email address, hashed it and checked it against an online service to see whether the developer sponsored the project, and it printed messages to those who did not. Developers and companies were alarmed that a test library was collecting data from their machines without asking, and some security teams banned the package. The feature was removed within days. The lesson is about the supply chain: any package can change in a minor version, so pin versions, review dependency updates, and treat build-time code from packages as code that runs with your permissions.

### Solutions and project structure

A real app has several projects: the API, a class library for the domain, and test projects. A **solution** groups them so you can build and test them together. Since .NET 10, `dotnet new sln` creates the newer XML-based `.slnx` format.

```bash
mkdir Clinic && cd Clinic
dotnet new sln -n Clinic
dotnet new webapi -o src/Clinic.Api
dotnet new classlib -o src/Clinic.Domain
dotnet new install xunit.v3.templates          # once per machine
dotnet new xunit3 -o tests/Clinic.Tests

dotnet sln add src/Clinic.Api src/Clinic.Domain tests/Clinic.Tests
dotnet add src/Clinic.Api reference src/Clinic.Domain      # project-to-project reference
dotnet add tests/Clinic.Tests reference src/Clinic.Api src/Clinic.Domain

dotnet build      # builds every project in the solution
dotnet test       # runs every test project
```

```text
Clinic/
├── Clinic.slnx                 the solution: list of projects
├── Directory.Build.props       settings shared by all projects (optional)
├── global.json                 pins the SDK version and test runner
├── src/
│   ├── Clinic.Api/             ASP.NET Core web project (Microsoft.NET.Sdk.Web)
│   │   ├── Program.cs          services, middleware and endpoints
│   │   ├── appsettings.json    configuration
│   │   ├── Properties/
│   │   │   └── launchSettings.json   local URLs for dotnet run
│   │   └── Clinic.Api.csproj
│   └── Clinic.Domain/          class library: domain rules, no web code
│       └── Clinic.Domain.csproj
└── tests/
    └── Clinic.Tests/           xUnit v3 test project
        └── Clinic.Tests.csproj
```

`Directory.Build.props` is an MSBuild file that every project below it imports automatically. It is the place for shared settings:

```xml
<Project>
  <PropertyGroup>
    <TargetFramework>net11.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
  </PropertyGroup>
</Project>
```

`AnalysisLevel` turns on the built-in **Roslyn analyzers**, which find bugs and style problems at compile time, the job ESLint does for TypeScript.

> **Difference:** **Project vs solution vs assembly.** A **project** (`.csproj`) is the unit you build; it produces one **assembly** (`.dll` or executable). A **solution** (`.slnx` or `.sln`) is only a list of projects for tools and IDEs; it produces nothing itself. A project references another project with `ProjectReference` and a package with `PackageReference`. Compare it to an npm workspace: the solution is the workspace root, and each project is a package.

### Unit tests with xUnit v3

**xUnit.net** is the most used test framework in modern .NET, and ASP.NET Core's own tests use it. Version 3 test projects are small executables that you can run with `dotnet test` or `dotnet run`. A **`[Fact]`** is a test with no parameters. A **`[Theory]`** runs once per data row.

Suppose the domain library has a fee calculator for a hospital:

```csharp
// src/Clinic.Domain/FeeCalculator.cs
namespace Clinic.Domain;

public enum PatientCategory { Standard, Senior, Staff }

public static class FeeCalculator
{
    public static decimal ConsultationFee(decimal baseFee, PatientCategory category, bool followUp)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(baseFee);
        decimal fee = category switch
        {
            PatientCategory.Senior => baseFee * 0.7m,    // 30% off for seniors
            PatientCategory.Staff => 0m,
            _ => baseFee,
        };
        return followUp ? decimal.Round(fee * 0.5m, 2) : fee;
    }
}
```

```csharp
// tests/Clinic.Tests/FeeCalculatorTests.cs
using Clinic.Domain;

namespace Clinic.Tests;

public class FeeCalculatorTests
{
    // decimal values cannot appear in attributes, so the rows live in a TheoryData property.
    public static TheoryData<decimal, PatientCategory, bool, decimal> FeeCases => new()
    {
        { 2000m, PatientCategory.Standard, false, 2000m },
        { 2000m, PatientCategory.Staff, false, 0m },
        { 2000m, PatientCategory.Senior, false, 1400m },
        { 2000m, PatientCategory.Senior, true, 700m },
        { 1999m, PatientCategory.Standard, true, 999.5m },
    };

    [Theory]
    [MemberData(nameof(FeeCases))]
    public void Fee_depends_on_category_and_follow_up(
        decimal baseFee, PatientCategory category, bool followUp, decimal expected)
    {
        Assert.Equal(expected, FeeCalculator.ConsultationFee(baseFee, category, followUp));
    }

    [Fact]
    public void Negative_base_fee_is_rejected()
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => FeeCalculator.ConsultationFee(-1m, PatientCategory.Standard, false));
    }
}
```

`[InlineData(1, "a")]` is the short way to give a theory its rows, but attribute arguments must be compile-time constants of a few simple types, and `decimal` is not one of them. `TheoryData` with `[MemberData]` gives typed rows of any type. Run them with `dotnet test`, and add `--filter "FullyQualifiedName~FeeCalculator"` to run only matching tests.

xUnit creates a **new instance of the test class for every test**, so fields are fresh each time and tests cannot leak state into each other. Put shared setup in the constructor, and cleanup in `Dispose`. For expensive setup shared by all tests in a class, such as a database container, use a **class fixture** (`IClassFixture<T>`), which section 56.14 shows.

For **test doubles**, the simplest option is a small hand-written fake class that implements the interface. Libraries such as **NSubstitute** and Moq generate fakes for you. Chapter 38 (Software Testing from A to Z) explains when to use mocks, stubs and fakes.

> **Difference:** **xUnit vs NUnit vs MSTest.** All three are mature and run with `dotnet test`. **xUnit** uses `[Fact]` and `[Theory]`, a new class instance per test, and constructor/`Dispose` instead of setup attributes; it is the default choice in most new open-source and ASP.NET Core projects. **NUnit** uses `[Test]`, `[TestCase]` and `[SetUp]` and is common in older enterprise code and in Unity's test framework. **MSTest** is Microsoft's own framework with `[TestMethod]`, and it has been modernised in recent versions. Learn xUnit first; the others take an hour to pick up.

> **In one line:** NuGet supplies packages, a solution groups projects, `Directory.Build.props` shares settings, and xUnit tests run with `dotnet test`.

## 56.8 ASP.NET Core: minimal APIs, controllers and dependency injection

> **The problem it solved:** Microsoft's first web framework for .NET, **ASP.NET Web Forms** (2002), tried to make web pages feel like Windows forms, with server-side controls and hidden "view state". It hid HTTP from developers, which made pages heavy and hard to test. **ASP.NET MVC** (2009) and **Web API** (2012) gave back control over URLs and HTTP, but they were still tied to Windows and the IIS web server. **ASP.NET Core** 1.0, released in 2016 alongside .NET Core, was a rewrite: cross-platform, open source, modular, with its own fast web server called **Kestrel**, built-in dependency injection and a middleware pipeline. In 2021, .NET 6 added **minimal APIs**, which let you write an endpoint in one line, in a style close to Express (Chapter 22).

### How a request flows

**Kestrel** is the HTTP server inside every ASP.NET Core app. It accepts connections, parses HTTP/1.1, HTTP/2 and HTTP/3, and hands each request to the **middleware pipeline**: an ordered chain of components, each of which can act on the request, call the next one, and act on the response on the way back. This is the same idea as Express middleware and the NestJS request lifecycle.

```text
 client ──► Nginx / load balancer (TLS) ──► Kestrel
                                              │
       ┌──────────────────────────────────────▼───────┐
       │ UseExceptionHandler  catches errors below    │
       │ UseHttpsRedirection                          │
       │ UseCors                                      │
       │ UseAuthentication    who are you?            │
       │ UseAuthorization     are you allowed?        │
       │ (your custom middleware)                     │
       │ Endpoint: minimal API handler or controller  │
       └──────────────────────────────────────▲───────┘
                                              │ response travels back up
```

Order matters: a middleware only sees what happens after it. The exception handler goes first so it catches errors from everything else, and authentication must run before authorisation.

### A first minimal API

```bash
dotnet new webapi -o BloodBridge.Api     # minimal API template with OpenAPI
cd BloodBridge.Api
dotnet watch                             # runs and reloads on every save
```

The console prints the local URL (from `Properties/launchSettings.json`), for example `http://localhost:5080`. Replace `Program.cs` with this donor API for BloodBridge, still using memory instead of a database:

```csharp
// Program.cs
using System.Collections.Concurrent;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);   // config, logging and DI container

// 1. Register services in the DI container.
builder.Services.AddOpenApi();             // OpenAPI document at /openapi/v1.json
builder.Services.AddValidation();          // DataAnnotations validation for minimal APIs
builder.Services.AddProblemDetails();      // RFC 9457 error bodies
builder.Services.AddSingleton<IDonorRepository, InMemoryDonorRepository>();

var app = builder.Build();

// 2. Build the middleware pipeline.
app.UseExceptionHandler();                 // unhandled exception -> 500 problem details
app.UseStatusCodePages();                  // empty 404/405 -> problem details
if (app.Environment.IsDevelopment())
    app.MapOpenApi();

// 3. Map endpoints. A group shares a prefix and metadata.
var donors = app.MapGroup("/api/donors").WithTags("Donors");

// GET /api/donors?bloodGroup=O-   Query parameters bind by name.
donors.MapGet("/", (string? bloodGroup, IDonorRepository repo) =>
    TypedResults.Ok(repo.List(bloodGroup)));

// GET /api/donors/5   Route constraint :int rejects /api/donors/abc with 404.
donors.MapGet("/{id:int}", Results<Ok<Donor>, NotFound> (int id, IDonorRepository repo) =>
    repo.Find(id) is { } donor ? TypedResults.Ok(donor) : TypedResults.NotFound());

// POST /api/donors   The JSON body binds to the record and is validated first.
donors.MapPost("/", (CreateDonorRequest request, IDonorRepository repo) =>
{
    Donor donor = repo.Add(request);
    return TypedResults.Created($"/api/donors/{donor.Id}", donor);
});

app.Run();

// ---- types ----
public record CreateDonorRequest(
    [Required, StringLength(100)] string Name,
    [Required, RegularExpression("^(A|B|AB|O)[+-]$")] string BloodGroup,
    [Range(-90, 90)] double Latitude,
    [Range(-180, 180)] double Longitude);

public record Donor(int Id, string Name, string BloodGroup, double Latitude, double Longitude);

public interface IDonorRepository
{
    IReadOnlyList<Donor> List(string? bloodGroup);
    Donor? Find(int id);
    Donor Add(CreateDonorRequest request);
}

// Registered as a singleton, so many requests use it at once: it must be thread-safe.
public sealed class InMemoryDonorRepository : IDonorRepository
{
    private readonly ConcurrentDictionary<int, Donor> _donors = new();
    private int _nextId;

    public IReadOnlyList<Donor> List(string? bloodGroup) =>
        _donors.Values
               .Where(d => bloodGroup is null || d.BloodGroup == bloodGroup)
               .OrderBy(d => d.Id)
               .ToList();

    public Donor? Find(int id) => _donors.GetValueOrDefault(id);

    public Donor Add(CreateDonorRequest r)
    {
        var donor = new Donor(Interlocked.Increment(ref _nextId), r.Name, r.BloodGroup,
                              r.Latitude, r.Longitude);
        _donors[donor.Id] = donor;
        return donor;
    }
}
```

> **Try it:** POST a donor with `curl` to `/api/donors`, then POST one with `"bloodGroup": "Z+"`. The second request never reaches your handler: validation returns 400 with a problem-details body that lists the error for `BloodGroup`.

How the handler gets its arguments is called **parameter binding**. ASP.NET Core looks at each parameter: route values (`id`), query strings (`bloodGroup`), the JSON body (a complex type such as `CreateDonorRequest` on a POST), services from the DI container (`IDonorRepository`), and special types such as `HttpContext` and `CancellationToken`. You can be explicit with `[FromRoute]`, `[FromQuery]`, `[FromBody]`, `[FromHeader]` and `[FromServices]`. JSON uses **System.Text.Json** with camelCase names by default, so the C# property `BloodGroup` appears as `bloodGroup`, matching what your Flutter and Next.js clients expect.

`TypedResults` returns strongly typed results. Declaring `Results<Ok<Donor>, NotFound>` as the return type tells both the compiler and the OpenAPI generator exactly which responses the endpoint can produce.

> **Tip:** ASP.NET Core generates the OpenAPI document but no longer ships a UI for it. Add the `Scalar.AspNetCore` package and call `app.MapScalarApiReference()` in development to get an interactive page, or import `/openapi/v1.json` into Postman, Bruno or a client code generator for your Flutter app.

### Dependency injection and lifetimes

ASP.NET Core has a **dependency injection (DI) container** built in, like NestJS. You register services on `builder.Services` and ask for them in constructors or handler parameters. Every registration has a **lifetime**:

| Lifetime | Registration | One instance per | Typical use |
|---|---|---|---|
| Singleton | `AddSingleton<I, T>()` | Whole application | Caches, configuration, `HttpClient` handlers, thread-safe clients |
| Scoped | `AddScoped<I, T>()` | HTTP request | `DbContext`, unit of work, current-user service |
| Transient | `AddTransient<I, T>()` | Every time it is requested | Small, stateless helpers |

```csharp
builder.Services.AddScoped<IAppointmentService, AppointmentService>();
builder.Services.AddSingleton(TimeProvider.System);         // testable clock (section 56.14)

// Typed HttpClient: the factory pools connections and handles DNS changes.
builder.Services.AddHttpClient<ISmsGateway, SmsGateway>(client =>
{
    client.BaseAddress = new Uri("https://sms.example.com/");
    client.Timeout = TimeSpan.FromSeconds(5);
});
// SmsGateway takes HttpClient in its constructor and receives a configured instance.
```

> **Common mistake:** Injecting a scoped service into a singleton. The singleton is created once and keeps the scoped object it received forever, so a `DbContext` meant for one request is now shared by all requests on many threads. This **captive dependency** causes random "a second operation was started on this context" errors and stale data. In development, ASP.NET Core validates scopes and throws at start-up when it finds this. If a singleton really needs a scoped service, inject `IServiceScopeFactory` and create a scope for each unit of work.

> **Common mistake:** Writing `new HttpClient()` inside every request. Each instance opens its own connections, and disposing it leaves sockets in the `TIME_WAIT` state, so under load the server can run out of ports. Creating one static client forever has the opposite problem: it never notices DNS changes. Use `AddHttpClient` (typed or named clients) and let `IHttpClientFactory` manage the handlers.

> **Difference:** **ASP.NET Core DI vs NestJS DI.** Both build a container at start-up and inject by constructor, and both have singleton, request-scoped and transient lifetimes. NestJS registers providers inside modules with decorators and resolves them by class or token. ASP.NET Core registers everything in one service collection in `Program.cs`, resolves by interface type, and needs no decorators. NestJS's default scope is singleton and request scope is rare; in ASP.NET Core, scoped services such as `DbContext` are everyday tools.

### Configuration and the options pattern

`WebApplication.CreateBuilder` loads configuration from several sources. Later sources override earlier ones:

1. `appsettings.json`
2. `appsettings.{Environment}.json`, for example `appsettings.Development.json`
3. **User secrets** (development only, stored outside the project folder)
4. Environment variables
5. Command-line arguments

The environment name comes from the `ASPNETCORE_ENVIRONMENT` variable (`Development`, `Staging`, `Production`). Nested keys use `:` in code and `__` (two underscores) in environment variables, so `ConnectionStrings:Clinic` is set in Docker as `ConnectionStrings__Clinic`.

```json
{
  "Logging": { "LogLevel": { "Default": "Information", "Microsoft.AspNetCore": "Warning" } },
  "ConnectionStrings": { "Clinic": "Host=localhost;Database=clinic;Username=clinic" },
  "Sms": { "SenderId": "CLINIC", "MaxPerMinute": 60 }
}
```

```bash
# Keep secrets out of appsettings.json and out of Git.
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Clinic" \
  "Host=localhost;Database=clinic;Username=clinic;Password=dev-only-password"
```

The **options pattern** binds a section to a typed class and validates it at start-up, so a missing setting fails the deployment instead of the first request at 2 a.m.:

```csharp
builder.Services.AddOptions<SmsOptions>()
    .BindConfiguration("Sms")
    .ValidateDataAnnotations()
    .ValidateOnStart();

// Inject IOptions<SmsOptions> and read .Value.
public sealed class SmsOptions
{
    [Required] public string SenderId { get; set; } = "";
    [Range(1, 1000)] public int MaxPerMinute { get; set; }
}
```

### Custom middleware and authentication

Inline middleware is a lambda: `app.Use(async (context, next) => { /* before */ await next(context); /* after */ });`. For JWT authentication (Chapter 24), add the `Microsoft.AspNetCore.Authentication.JwtBearer` package, call `builder.Services.AddAuthentication().AddJwtBearer()` (it reads the issuer and audience from the `Authentication:Schemes:Bearer` configuration section), define policies such as `AddAuthorizationBuilder().AddPolicy("doctor", p => p.RequireRole("doctor"))`, and protect endpoints with `.RequireAuthorization("doctor")`.

> **From the past:** In October 2025 Microsoft patched **CVE-2025-55315**, an HTTP request smuggling flaw in Kestrel, and gave it a CVSS score of 9.9 out of 10, the highest it had ever given an ASP.NET Core vulnerability. Kestrel parsed some malformed chunked request bodies differently from certain proxies in front of it. An attacker could hide a second request inside the first, so the proxy saw one request while Kestrel processed two, which could bypass security checks that the proxy or the app applied to the outer request. The fix came as an update to the ASP.NET Core runtime and packages. The lesson for .NET teams is practical: apps that run on a shared runtime are fixed by updating that runtime on the server, but self-contained apps and container images are only fixed when you rebuild and redeploy them, so your CI must rebuild images on every monthly patch.

### Controllers

Minimal APIs are the default in new templates, but many companies use **controllers**, the MVC style, especially in large codebases. A controller is a class whose public methods are endpoints, configured with attributes, very much like a NestJS controller with decorators. Create a controller-based project with `dotnet new webapi --use-controllers`, or add them to an existing app:

```csharp
// Program.cs
builder.Services.AddControllers();
// ...
app.MapControllers();
```

```csharp
// Controllers/DonorsController.cs
using Microsoft.AspNetCore.Mvc;

[ApiController]                       // automatic 400 on invalid models, binding rules
[Route("api/[controller]")]           // [controller] becomes "donors"
public sealed class DonorsController(IDonorRepository repo) : ControllerBase
{
    [HttpGet]
    public IReadOnlyList<Donor> List([FromQuery] string? bloodGroup) => repo.List(bloodGroup);

    [HttpGet("{id:int}")]
    public ActionResult<Donor> Get(int id)
    {
        Donor? donor = repo.Find(id);
        if (donor is null) return NotFound();
        return donor;                 // implicit conversion to ActionResult<Donor> (200 OK)
    }

    [HttpPost]
    public ActionResult<Donor> Create(CreateDonorRequest request)
    {
        Donor donor = repo.Add(request);
        return CreatedAtAction(nameof(Get), new { id = donor.Id }, donor);
    }
}
```

> **Difference:** **Minimal APIs vs controllers.** Minimal APIs map each endpoint with a lambda or method in code, have less ceremony, start faster, support Native AOT, and group routes with `MapGroup`. Controllers put endpoints into classes with attributes, support **filters** (code that runs before and after actions, like NestJS interceptors) and model binding conventions that large teams know well. Both share the same pipeline, DI, routing, authentication and OpenAPI. Choose minimal APIs for new services, and follow the existing style in an existing codebase.

| NestJS | ASP.NET Core |
|---|---|
| `main.ts` with `NestFactory.create` | `Program.cs` with `WebApplication.CreateBuilder` |
| Module with `providers` | `builder.Services.Add...` registrations |
| `@Controller('donors')`, `@Get(':id')` | `[Route("api/[controller]")]`, `[HttpGet("{id}")]` or `MapGet` |
| DTO with class-validator | Record with DataAnnotations, `AddValidation()` |
| `ValidationPipe`, `ParseIntPipe` | Model validation, route constraints like `{id:int}` |
| Guard | Authorization policy, `RequireAuthorization` |
| Interceptor | Endpoint filter, action filter or middleware |
| Exception filter | `UseExceptionHandler`, `IExceptionHandler`, ProblemDetails |
| `@nestjs/config` | Configuration providers and the options pattern |
| `@nestjs/swagger` | `AddOpenApi()` and `MapOpenApi()` |
| Socket.IO gateway | SignalR hub |
| Prisma | Entity Framework Core |

> **Real-world example:** An online store like **Daraz** could split its backend so that a .NET catalogue service exposes minimal API endpoints for product pages and search, while an order service built with controllers owns checkout. Both would use the same `Directory.Build.props`, the same authentication policy (`RequireAuthorization("seller")` on product editing), and typed `HttpClient`s with timeouts to call the payment gateway. Validation on request records would reject a negative quantity before any business code runs, and ProblemDetails would give the mobile app one error format to show.

> **In one line:** ASP.NET Core runs every request through an ordered middleware pipeline to an endpoint, and its built-in DI container supplies each endpoint with singleton, scoped or transient services.

## 56.9 Entity Framework Core with PostgreSQL

> **The problem it solved:** Early .NET code talked to databases through **ADO.NET**: open a connection, build a command with an SQL string, read rows one column at a time, and copy them into objects by hand. Microsoft shipped **LINQ to SQL** in 2007 and the first **Entity Framework** in 2008 so that developers could query with LINQ and get objects back. The early versions were heavy and Windows-only. **Entity Framework Core**, a rewrite released in 2016 with .NET Core, is lighter, cross-platform and supports many databases through **providers**. For PostgreSQL, the provider is built by the **Npgsql** project on top of its ADO.NET driver. EF Core is to .NET what Prisma is to your NestJS projects (Chapter 31): typed models, migrations and queries without hand-written SQL for the common cases.

### Setting up

Start PostgreSQL in Docker (Chapter 33) and add the packages to the API project:

```bash
docker run -d --name bb-postgres -p 5432:5432 \
  -e POSTGRES_USER=bb -e POSTGRES_PASSWORD=bb-dev-password -e POSTGRES_DB=bloodbridge \
  postgres:17

dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL   # the provider
dotnet add package Microsoft.EntityFrameworkCore.Design    # needed by the migration tool
dotnet tool install --global dotnet-ef                     # the `dotnet ef` command

dotnet user-secrets set "ConnectionStrings:BloodBridge" \
  "Host=localhost;Port=5432;Database=bloodbridge;Username=bb;Password=bb-dev-password"
```

The Npgsql connection string uses `Key=Value;` pairs. The most used keys are `Host`, `Port`, `Database`, `Username`, `Password`, `SSL Mode` (set `Require` for managed databases) and `Maximum Pool Size`. Connection pooling is on by default.

### Entities and the DbContext

An **entity** is a class that maps to a table. A **`DbContext`** is your session with the database: it exposes a **`DbSet<T>`** for each table, tracks changes to loaded entities, and saves them in one transaction. It is the counterpart of `PrismaClient`.

```csharp
// Data/Entities.cs
namespace BloodBridge.Api.Data;

public class Donor
{
    public int Id { get; set; }                                  // primary key by convention
    public required string Name { get; set; }
    public required string BloodGroup { get; set; }
    public required string Phone { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime? LastDonatedAt { get; set; }                 // nullable column
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<Donation> Donations { get; set; } = [];          // navigation: one-to-many
    public uint Version { get; set; }                            // concurrency token (xmin)
}

public class Donation
{
    public int Id { get; set; }
    public int DonorId { get; set; }                             // foreign key by convention
    public Donor Donor { get; set; } = null!;                    // navigation to the parent
    public required string Hospital { get; set; }
    public DateTime DonatedAt { get; set; }
}
```

```csharp
// Data/BloodBridgeDb.cs
using Microsoft.EntityFrameworkCore;

namespace BloodBridge.Api.Data;

public class BloodBridgeDb(DbContextOptions<BloodBridgeDb> options) : DbContext(options)
{
    public DbSet<Donor> Donors => Set<Donor>();
    public DbSet<Donation> Donations => Set<Donation>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Donor>(e =>
        {
            e.ToTable("donors", t => t.HasCheckConstraint("ck_donors_blood_group",
                "\"BloodGroup\" IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')"));
            e.Property(d => d.Name).HasMaxLength(100);
            e.Property(d => d.BloodGroup).HasMaxLength(3);
            e.Property(d => d.Phone).HasMaxLength(20);
            e.HasIndex(d => d.Phone).IsUnique();                  // one account per phone
            e.HasIndex(d => new { d.BloodGroup, d.LastDonatedAt });
            e.Property(d => d.Version).IsRowVersion();            // maps to PostgreSQL's xmin
        });

        model.Entity<Donation>(e =>
        {
            e.ToTable("donations");
            e.HasOne(d => d.Donor)
             .WithMany(d => d.Donations)
             .HasForeignKey(d => d.DonorId)
             .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
```

EF Core works by **conventions** first: a property named `Id` is the primary key, `DonorId` next to a `Donor` navigation is the foreign key, `string?` and `int?` become nullable columns, and non-nullable reference types become `NOT NULL`. The **Fluent API** in `OnModelCreating` overrides conventions and adds indexes and constraints. You can also use attributes such as `[MaxLength(100)]` on properties, but the Fluent API keeps database details out of the entity classes.

Register the context in `Program.cs`. `AddDbContext` registers it as **scoped**, one instance per request:

```csharp
using BloodBridge.Api.Data;
using Microsoft.EntityFrameworkCore;

builder.Services.AddDbContext<BloodBridgeDb>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("BloodBridge")));
```

### Migrations

A **migration** is a C# class that describes a change to the schema, generated by comparing your model with a snapshot of the previous model. It works like `prisma migrate dev`.

```bash
dotnet ef migrations add InitialCreate     # creates Migrations/2026..._InitialCreate.cs
dotnet ef database update                  # applies pending migrations to the database
dotnet ef migrations list                  # shows applied and pending migrations
dotnet ef migrations remove                # deletes the last migration if not applied

# For production: generate a reviewed SQL script, or a self-contained migration runner.
dotnet ef migrations script --idempotent -o migrate.sql
dotnet ef migrations bundle -o efbundle
```

The `Migrations` folder holds one file per migration with `Up` and `Down` methods, plus `BloodBridgeDbModelSnapshot.cs`, the current model. Commit all of them to Git. Read every generated migration before applying it: a renamed property can appear as "drop column and add column", which loses data, and you then edit the migration to use `RenameColumn`.

> **Difference:** **`EnsureCreated` vs migrations.** `db.Database.EnsureCreated()` creates the whole schema from the model if the database is empty, and does nothing otherwise. It cannot evolve an existing schema and does not record history, so use it only for throwaway demos and some tests. Migrations change the schema step by step, keep history in the `__EFMigrationsHistory` table, and can be reviewed and run in CI. Use migrations for every real database.

> **Tip:** Do not call `Database.Migrate()` at app start-up in production. When three containers start at once, all three try to migrate the same database. Run the idempotent script or the migration bundle as a separate step in your deployment pipeline (Chapter 34), before the new version starts.

### Querying with LINQ

Because `DbSet<T>` is an `IQueryable<T>`, the LINQ you learned in section 56.3 becomes SQL. This query finds donors who may donate again, using BloodBridge's 90-day cooldown:

```csharp
// Find eligible donors of one blood group. Runs as one SQL query.
app.MapGet("/api/donors/eligible", async (string bloodGroup, int page,
                                          BloodBridgeDb db, CancellationToken ct) =>
{
    DateTime cutoff = DateTime.UtcNow.AddDays(-90);
    const int pageSize = 20;

    var donors = await db.Donors
        .AsNoTracking()                                     // read-only: skip change tracking
        .Where(d => d.BloodGroup == bloodGroup)
        .Where(d => d.LastDonatedAt == null || d.LastDonatedAt < cutoff)
        .OrderBy(d => d.LastDonatedAt)                      // longest rested first
        .ThenBy(d => d.Id)
        .Skip((Math.Max(page, 1) - 1) * pageSize)
        .Take(pageSize)
        .Select(d => new                                    // projection: only needed columns
        {
            d.Id,
            d.Name,
            d.BloodGroup,
            Donations = d.Donations.Count,
        })
        .ToListAsync(ct);

    return TypedResults.Ok(donors);
});
```

EF Core turns it into one `SELECT` with a `WHERE`, a sub-query for the count, `ORDER BY` and `LIMIT`/`OFFSET`, and every value is sent as a parameter, never concatenated into the SQL.

To see the SQL of every query while you develop, add `options.LogTo(Console.WriteLine, LogLevel.Information)` to `UseNpgsql`'s options, or call `.ToQueryString()` on a query.

### Saving changes and change tracking

When you load entities without `AsNoTracking`, the context **tracks** them: it remembers their original values, and `SaveChangesAsync` writes only what changed, in one transaction.

```csharp
app.MapPost("/api/donors/{id:int}/donations", async (int id, RecordDonation body,
                                                     BloodBridgeDb db, CancellationToken ct) =>
{
    Donor? donor = await db.Donors.FindAsync([id], ct);          // tracked
    if (donor is null) return Results.NotFound();

    if (donor.LastDonatedAt > DateTime.UtcNow.AddDays(-90))
        return Results.Problem("Donor is still in the 90-day cooldown", statusCode: 409);

    var now = DateTime.UtcNow;
    donor.LastDonatedAt = now;                                    // change detected
    db.Donations.Add(new Donation { DonorId = id, Hospital = body.Hospital, DonatedAt = now });

    await db.SaveChangesAsync(ct);    // one transaction: UPDATE donors + INSERT donations
    return Results.Created($"/api/donors/{id}/donations", null);
});

public record RecordDonation(string Hospital);
```

For bulk changes, load nothing and let the database do the work. `ExecuteUpdateAsync` and `ExecuteDeleteAsync` send one SQL statement:

```csharp
// Remove phone numbers of donors inactive for 5 years (privacy policy). One UPDATE.
int affected = await db.Donors
    .Where(d => d.LastDonatedAt < DateTime.UtcNow.AddYears(-5))
    .ExecuteUpdateAsync(s => s.SetProperty(d => d.Phone, "removed"), ct);
```

### Related data and the N+1 problem

EF Core does not load navigation properties unless you ask. Use `Include` for **eager loading**, for example `db.Donors.Include(d => d.Donations).Where(...)`, or a `Select` projection, which is usually better because it fetches only the columns you need.

> **Common mistake:** Looping over donors and querying each donor's donations inside the loop. Fifty donors cause fifty-one queries, the **N+1 problem** (Chapter 29). EF Core can also do it silently if you turn on **lazy loading**, which loads a navigation the first time you touch it. Keep lazy loading off, which is the default, and use `Include` or a projection so that one query brings everything.

### Raw SQL, transactions and concurrency

When LINQ cannot express a query, write SQL. `FromSql` takes an **interpolated string** but turns every `{value}` into a parameter, so `db.Donors.FromSql($"SELECT * FROM donors WHERE \"BloodGroup\" = {group}")` is safe from SQL injection.

> **Warning:** `FromSqlRaw` and `ExecuteSqlRaw` take a plain string. If you build that string with `+` or `$"..."` before passing it, user input goes straight into the SQL, and you have SQL injection (Chapter 28). Use `FromSql` and `ExecuteSql` with interpolation, or pass parameters explicitly to the `Raw` versions.

`SaveChangesAsync` is already a transaction. For several saves that must succeed or fail together, use `await using var tx = await db.Database.BeginTransactionAsync(ct);` and `await tx.CommitAsync(ct);`. If an exception skips the commit, disposing the transaction rolls it back.

The `Version` property mapped with `IsRowVersion()` gives **optimistic concurrency**. PostgreSQL's hidden `xmin` column changes on every update. EF Core adds `WHERE "Id" = @id AND xmin = @version` to each `UPDATE`. If another request changed the row since you read it, zero rows match, and EF Core throws `DbUpdateConcurrencyException`, which you turn into a 409 Conflict or a retry.

> **Tip:** For BloodBridge's 10 km radius search, add the `Npgsql.EntityFrameworkCore.PostgreSQL.NetTopologySuite` package and call `UseNpgsql(cs, o => o.UseNetTopologySuite())`. A `Point` property stored as a `geography (point)` column lets you write `.Where(d => d.Location.IsWithinDistance(hospital, 10_000))`, which EF Core translates to PostGIS `ST_DWithin` and which can use a GiST index (Chapter 29).

> **Difference:** **EF Core vs Prisma.** Both give typed models, migrations and queries. In Prisma the schema file is the source of truth and the client is generated from it. In EF Core the C# classes and `OnModelCreating` are the source of truth, and migrations are generated from them. EF Core queries are LINQ, so any C# expression it can translate becomes SQL, and it adds change tracking: you load an object, change it, and `SaveChanges` works out the `UPDATE`. Prisma has no change tracking; each update is an explicit call.

> **Difference:** **EF Core vs Dapper.** **Dapper** is a "micro-ORM" created at Stack Overflow: you write the SQL yourself and it maps the rows to objects, very fast, with no change tracking or migrations. EF Core writes most SQL for you, tracks changes and manages the schema. Many teams use EF Core for most work and Dapper, or EF Core's `SqlQuery`, for a few hand-tuned reporting queries.

> **Real-world example:** A university **LMS** could store students, courses, enrolments and results in PostgreSQL with EF Core. Publishing results for a course of 400 students is one `ExecuteUpdateAsync` that sets `IsPublished = true`. The student portal reads results with `AsNoTracking` and a projection into a `ResultCard` record, so the page loads only the columns it shows. Optimistic concurrency on the `Result` entity stops two teachers from overwriting each other's grade corrections: the second save gets a conflict and must reload.

> **In one line:** EF Core maps C# classes to PostgreSQL tables, turns LINQ into parameterised SQL, tracks changes for `SaveChanges`, and evolves the schema with reviewed migrations.

## 56.10 Blazor: C# in the browser

> **The problem it solved:** A .NET team building a web app had to write the backend in C# and the front end in JavaScript or TypeScript, with two languages, two sets of models and two build systems. In 2017 **Steve Sanderson** at Microsoft showed an experiment that ran .NET in the browser on **WebAssembly**, a compact binary format that all major browsers run at close to native speed. It became **Blazor**, first released with .NET Core 3.0 in 2019. Blazor lets you build interactive web UIs from **Razor components**, files that mix HTML markup with C#.

### Render modes

Since .NET 8 a **Blazor Web App** can render each component in one of four ways. This matters because it decides where your C# runs:

| Render mode | Where C# runs | How the browser gets updates | Good for |
|---|---|---|---|
| Static server (SSR) | Server, once per request | Normal HTML page | Public pages, SEO, forms |
| `InteractiveServer` | Server, for the whole session | DOM diffs over a SignalR WebSocket | Internal dashboards, quick to build |
| `InteractiveWebAssembly` | In the browser on WebAssembly | Runs locally, calls your API | Offline-capable, heavy client logic |
| `InteractiveAuto` | Server first, WebAssembly once downloaded | Both | Fast first load and client-side later |

> **Difference:** **Blazor Server vs Blazor WebAssembly.** With interactive server rendering, the component lives on the server and every click travels over a WebSocket connection (a **circuit**), so start-up is instant and the code can use the database directly, but each user holds server memory and the UI lags on a slow network. With WebAssembly, the .NET runtime and your app are downloaded to the browser, so the first load is bigger, but then the UI runs locally and the server only answers API calls, like a React app. Compare it with Next.js (Chapter 17): static SSR is like a server component, and interactive modes are like client components.

### A component

```bash
dotnet new blazor -o ClinicPortal --interactivity Server
cd ClinicPortal && dotnet watch
```

The template creates `Program.cs` (services and `MapRazorComponents`), `Components/App.razor` (the root HTML document), `Components/Routes.razor` (the router), a layout, and pages under `Components/Pages/`, plus static files in `wwwroot/`.

Razor files are written in `html` blocks in this book. A component has markup at the top and a `@code` block with C#:

```html
@* Components/Pages/Doctors.razor *@
@page "/doctors"
@rendermode InteractiveServer
@inject IDoctorDirectory DoctorsService

<h1>Doctors on duty</h1>

<input @bind="filter" @bind:event="oninput" placeholder="Search by name or speciality" />

@if (doctors is null)
{
    <p>Loading...</p>
}
else
{
    <ul>
        @foreach (var d in Filtered)
        {
            <li @key="d.Id">@d.Name, @d.Speciality
                <button @onclick="() => Select(d)">Book</button></li>
        }
    </ul>
    @if (selected is not null)
    {
        <p>Booking with @selected.Name</p>
    }
}

@code {
    private IReadOnlyList<DoctorDto>? doctors;
    private DoctorDto? selected;
    private string filter = "";

    private IEnumerable<DoctorDto> Filtered => doctors!.Where(d =>
        d.Name.Contains(filter, StringComparison.OrdinalIgnoreCase) ||
        d.Speciality.Contains(filter, StringComparison.OrdinalIgnoreCase));

    // Runs when the component is first initialised, like useEffect(..., []).
    protected override async Task OnInitializedAsync() =>
        doctors = await DoctorsService.OnDutyAsync();

    private void Select(DoctorDto doctor) => selected = doctor;   // re-renders automatically
}
```

`IDoctorDirectory` is an ordinary C# interface with one method, `Task<IReadOnlyList<DoctorDto>> OnDutyAsync()`, where `DoctorDto` is a record with `Id`, `Name` and `Speciality`. Register its implementation in `Program.cs` with `builder.Services.AddScoped<IDoctorDirectory, DoctorDirectory>()`. With interactive server rendering, that implementation can query the database directly.

`@bind` is two-way binding between the input and the `filter` field, and `@bind:event="oninput"` updates on every key press. `@onclick` attaches a C# handler. After an event handler runs, Blazor re-renders the component, compares the new output with the old one and sends only the differences to the browser, like React's virtual DOM. Components take inputs through `[Parameter]` properties, the equivalent of React props.

> **From the past:** In 2007 Microsoft released **Silverlight**, a browser plugin that ran .NET code and rich media inside web pages, and for a few years it powered video streaming and many internal business apps. But it depended on browser plugins, and the web moved away from them: the iPhone never supported plugins, Chrome removed support for the plugin system Silverlight used in 2015, and Microsoft's own Edge browser never ran it. Microsoft ended Silverlight support in October 2021, and companies had to rewrite those apps. Blazor learned the lesson: it runs on WebAssembly, an open web standard built into every browser, and it can also render plain HTML on the server, so it does not depend on one vendor's plugin.

> **Real-world example:** A **hospital** could build its internal ward dashboard with Blazor interactive server rendering: nurses see bed occupancy, pending lab results and discharge lists that update live, because the server pushes changes over the circuit. The code reuses the same C# records and validation rules as the ASP.NET Core API, and patient data never leaves the server except as rendered HTML. The public appointment-booking site, which must load fast on cheap phones and be indexed by search engines, could use static server rendering instead.

> **Looking ahead:** Blazor's direction in recent releases has been to reduce the cost of WebAssembly (smaller downloads, faster start-up, better ahead-of-time compilation) and to mix render modes more freely in one app. .NET 11 also added experimental Blazor components for AI chat interfaces. Expect Blazor to stay strongest for internal business apps built by C# teams, while public consumer sites keep using React and Next.js. Learn the render-mode model well, because the same server-versus-client trade-off appears in Next.js, Nuxt and Astro too.

> **In one line:** Blazor builds web UIs from Razor components in C#, rendered on the server, over a live connection, or in the browser on WebAssembly.

## 56.11 .NET MAUI: one codebase for mobile and desktop

> **The problem it solved:** **Xamarin** let C# developers build iOS and Android apps by calling the native platform APIs from C#, with **Xamarin.Forms** adding a shared UI layer. But each platform still had its own project, and the tooling lagged behind modern .NET. **.NET Multi-platform App UI (.NET MAUI)**, released in 2022, is the successor of Xamarin.Forms: one project, one codebase, and native apps for Android, iOS, macOS (through Mac Catalyst) and Windows, built on modern .NET.

> **From the past:** In February 2016 Microsoft agreed to buy **Xamarin**, the company founded by Miguel de Icaza and Nat Friedman that had built Mono and the Xamarin tools. Xamarin had charged per developer, which kept many students and small teams away. A few weeks later, at its Build conference, Microsoft made Xamarin free in Visual Studio and announced it would open-source the Xamarin SDKs. Eight years later, on 1 May 2024, Microsoft ended support for Xamarin, and teams that had not moved to .NET MAUI were left on tools that could no longer target the newest iOS and Android SDKs. The lesson: when a framework announces its successor, plan the migration early, because the app stores set the deadline, not you.

### How MAUI differs from Flutter

MAUI's controls are **native controls**: a MAUI `Button` becomes a real Android button on Android and a real `UIButton` on iOS. Flutter (Chapter 19) draws every pixel itself with its own rendering engine, so it looks identical everywhere. MAUI apps therefore look and behave like each platform by default, while Flutter gives more control over custom design and has a larger mobile community.

> **Difference:** **.NET MAUI vs Flutter.** Both build Android and iOS apps from one codebase with hot reload. MAUI uses C#, XAML (or C# markup) and the platforms' native controls, shares code and libraries with ASP.NET Core backends, and is strong on Windows desktop apps. Flutter uses Dart and its own rendering engine, gives pixel-identical custom UIs, and has a bigger ecosystem of mobile packages. A company with a C# backend team and Windows desktop users often picks MAUI. A product team focused on a polished consumer mobile app often picks Flutter.

### Creating and running a MAUI app

MAUI is installed as an SDK **workload**. Development is best on Windows (Android, Windows) or macOS (Android, iOS, macOS). On Linux you can build the Android target with VS Code, but iOS builds always need a Mac.

```bash
dotnet workload install maui                 # or maui-android on Linux
dotnet new maui -o RiderApp
cd RiderApp
dotnet add package CommunityToolkit.Mvvm
dotnet build -t:Run -f net11.0-android       # build and run on an emulator or device
```

```text
RiderApp/
├── MauiProgram.cs        app builder: fonts, DI registrations (like main.dart)
├── App.xaml(.cs)         application resources and start-up
├── AppShell.xaml         navigation structure (tabs, flyout, routes)
├── MainPage.xaml(.cs)    a page: XAML markup plus code-behind
├── ViewModels/           MVVM view models
├── Platforms/            per-platform code: Android, iOS, MacCatalyst, Windows
└── Resources/            app icon, splash screen, fonts, images, raw assets
```

The project file lists several target frameworks, such as `net11.0-android` and `net11.0-ios`, and the SDK builds the right app for each. In .NET 11, MAUI apps on Android and iOS run on **CoreCLR**, the same runtime as ASP.NET Core, instead of Mono.

### MVVM with XAML

MAUI apps usually follow **MVVM** (Model-View-ViewModel): the **view** is XAML markup, the **view model** is a C# class that holds the screen's state and commands, and **data binding** connects them so the view updates when a property changes. The **CommunityToolkit.Mvvm** package generates the repetitive code with source generators. This rider app shows a food delivery rider their assigned orders:

```csharp
// ViewModels/OrdersViewModel.cs
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace RiderApp.ViewModels;

public record OrderItem(int Id, string Restaurant, string Address)
{
    public string Summary => $"#{Id} {Restaurant} to {Address}";
}

public interface IOrderApi { Task<IReadOnlyList<OrderItem>> GetAssignedAsync(); }

// partial: the toolkit's source generator writes the other half of the class.
public partial class OrdersViewModel(IOrderApi api) : ObservableObject
{
    [ObservableProperty]
    private bool isBusy;                       // generates the IsBusy property with change events

    public ObservableCollection<OrderItem> Orders { get; } = [];

    [RelayCommand]                             // generates LoadCommand for the button
    private async Task LoadAsync()
    {
        IsBusy = true;
        try
        {
            Orders.Clear();
            foreach (var order in await api.GetAssignedAsync())
                Orders.Add(order);
        }
        finally
        {
            IsBusy = false;
        }
    }
}
```

```xml
<?xml version="1.0" encoding="utf-8" ?>
<!-- MainPage.xaml -->
<ContentPage xmlns="http://schemas.microsoft.com/dotnet/2021/maui"
             xmlns:x="http://schemas.microsoft.com/winfx/2009/xaml"
             xmlns:vm="clr-namespace:RiderApp.ViewModels"
             x:Class="RiderApp.MainPage"
             x:DataType="vm:OrdersViewModel"
             Title="My deliveries">
    <Grid RowDefinitions="Auto,Auto,*" Padding="16" RowSpacing="12">
        <Button Text="Refresh" Command="{Binding LoadCommand}" />
        <ActivityIndicator Grid.Row="1" IsRunning="{Binding IsBusy}" />
        <CollectionView Grid.Row="2" ItemsSource="{Binding Orders}">
            <CollectionView.ItemTemplate>
                <DataTemplate x:DataType="vm:OrderItem">
                    <Label Text="{Binding Summary}" Padding="0,8" />
                </DataTemplate>
            </CollectionView.ItemTemplate>
        </CollectionView>
    </Grid>
</ContentPage>
```

The code-behind file `MainPage.xaml.cs` takes `OrdersViewModel` in its constructor and sets `BindingContext = viewModel`. `MauiProgram.cs` registers `IOrderApi`, `OrdersViewModel` and `MainPage` in the same DI container that ASP.NET Core uses.

`x:DataType` turns on **compiled bindings**: the XAML compiler checks that `LoadCommand`, `IsBusy` and `Summary` exist, so a typo is a build error instead of a silently empty label. `ObservableCollection<T>` raises events when items are added or removed, so the list redraws by itself.

> **Real-world example:** A ride-hailing company like **Careem** could build the driver app's internal tools, such as a fleet inspection app used by staff on Windows tablets and Android phones, with MAUI, sharing the C# models and validation rules with its .NET backend. GPS access, the camera for photos of damage and push notifications come through MAUI's platform APIs (`Geolocation`, `MediaPicker`) or plugins. The customer-facing app, where custom animation and brand design matter more, might still be built with Flutter or native code.

> **Looking ahead:** With .NET 11 moving MAUI's mobile apps onto CoreCLR, mobile and server .NET now share one runtime, which should make performance more predictable and libraries more compatible. Expect Microsoft to keep investing in MAUI mainly for business and Windows-heavy scenarios, and community projects such as **Avalonia** and **Uno Platform** to stay strong alternatives for cross-platform .NET UIs, including Linux desktop. If you target mobile in C#, learn MVVM and dependency injection well, since they carry over to every .NET UI framework.

> **In one line:** .NET MAUI builds native Android, iOS, macOS and Windows apps from one C# project, usually with XAML views bound to MVVM view models.

## 56.12 Unity: C# for games

**Unity** is a game engine: a 2D and 3D editor, a physics engine, rendering pipelines, audio, animation and build tools for more than twenty platforms, from phones to consoles and VR headsets. Its engine is written in C++, but the **game logic you write is C#**. Unity is also used outside games, for architecture walk-throughs, training simulations, car configurators and AR apps.

> **The problem it solved:** In the 2000s, building a 3D game meant licensing an expensive engine or writing your own in C++, which only large studios could afford. Unity, first released in 2005 for the Mac, offered a visual editor, a cheap or free licence, export to many platforms, and scripting in C# on Mono instead of C++. This brought small studios and students into 3D and mobile game development, and many of the most played mobile games are built with it.

### How Unity runs C#

You install Unity with the **Unity Hub** app, pick an editor version (the current line is **Unity 6**) and open a project. Unity compiles your scripts itself; you edit them in VS Code, Rider or Visual Studio with Unity's extension. Today's Unity runs scripts on its own fork of **Mono** in the editor, and usually converts IL to C++ with **IL2CPP** for mobile and console builds. Mono limits the language to about C# 9, so newer features such as primary constructors and collection expressions are not available yet.

A scene is made of **GameObjects** (a player, a coin, a camera). Behaviour comes from **components** attached to them, and your scripts are components: classes that derive from **`MonoBehaviour`**. Unity calls their methods at fixed points in the frame loop.

```text
 Awake()        once, when the object is created (set up references)
 OnEnable()     each time the object or component is enabled
 Start()        once, before the first frame update
 ┌─ every physics step ──────────────────────────┐
 │ FixedUpdate()   physics and forces             │
 └───────────────────────────────────────────────┘
 ┌─ every frame ─────────────────────────────────┐
 │ Update()        input, movement, game logic    │
 │ LateUpdate()    camera follow, after Update    │
 └───────────────────────────────────────────────┘
 OnDestroy()    when the object is destroyed
```

### Scripts

Each `MonoBehaviour` must live in a file with the same name as the class. Here is a pickup for a small delivery game, where the rider collects parcels:

```csharp
// Assets/Scripts/ParcelPickup.cs
using System.Collections;
using UnityEngine;

public class ParcelPickup : MonoBehaviour
{
    [SerializeField] private int points = 10;            // editable in the Inspector
    [SerializeField] private float respawnSeconds = 5f;
    [SerializeField] private float spinDegreesPerSecond = 90f;

    private Renderer _renderer;
    private Collider _collider;

    private void Awake()
    {
        _renderer = GetComponent<Renderer>();             // components on the same GameObject
        _collider = GetComponent<Collider>();
    }

    private void Update()
    {
        // Multiply by deltaTime so the speed is the same at 30 or 120 frames per second.
        transform.Rotate(0f, spinDegreesPerSecond * Time.deltaTime, 0f);
    }

    // Called by the physics engine when another collider enters this trigger.
    private void OnTriggerEnter(Collider other)
    {
        if (!other.CompareTag("Player")) return;
        ScoreKeeper.Instance.Add(points);
        StartCoroutine(Respawn());
    }

    // A coroutine: runs over several frames, pausing at each yield.
    private IEnumerator Respawn()
    {
        _renderer.enabled = false;
        _collider.enabled = false;
        yield return new WaitForSeconds(respawnSeconds);
        _renderer.enabled = true;
        _collider.enabled = true;
    }
}
```

`ScoreKeeper` is a second small script holding a static `Instance` and the score. `[SerializeField]` exposes a private field in the **Inspector**, the editor panel where designers tune values without touching code. A **coroutine** is Unity's older way to spread work over frames using C# iterators (`IEnumerator` and `yield return`). Newer Unity versions also support `async` methods with the `Awaitable` type. **ScriptableObjects** are assets that hold shared data, such as the stats of each vehicle type, outside any scene.

> **Common mistake:** Using `?.` or `??` on Unity objects. Unity overrides the `==` operator, so a destroyed GameObject compares equal to `null` even though the C# object still exists. The `?.` and `??` operators skip that override and check only the real C# reference, so `enemy?.TakeDamage()` can call a method on a destroyed object and throw. Compare Unity objects with `== null` or `if (enemy)` instead.

> **From the past:** On 12 September 2023 **Unity** announced a **Runtime Fee**: from January 2024, developers would pay a fee each time a game was installed, once the game passed revenue and install thresholds, and the plan applied to games already released. Developers were furious, because a free game or a game with many reinstalls could owe money it never earned, and several studios said they would stop using Unity. Unity apologised and revised the plan within two weeks, its chief executive left in October 2023, and in September 2024 Unity cancelled the Runtime Fee entirely. Many developers tried the open-source **Godot** engine during the crisis. The lesson is about platform risk: when your product depends on one company's engine, its licence is part of your architecture.

> **Looking ahead:** Unity has been working for several years on replacing Mono with **CoreCLR**, the modern .NET runtime. At Unite in July 2026 it said that **Unity 7**, planned for early 2027, will use CoreCLR with .NET 10 and C# 14, and a first Unity 7.0 alpha with a CoreCLR-based editor appeared in October 2026. If the plan holds, Unity developers will get modern C#, faster script reloads and standard .NET tools and packages. If you plan to work with Unity, write plain modern C# today and avoid depending on Mono-specific behaviour.

> **In one line:** In Unity, your C# scripts are `MonoBehaviour` components that the engine calls every frame to drive GameObjects in a scene.

## 56.13 C# compared with TypeScript, Python and Dart

You already know three languages, so the fastest way to learn C# is to map it onto them.

| Topic | C# | TypeScript | Python | Dart |
|---|---|---|---|---|
| Typing | Static, nominal | Static, structural, erased at run time | Dynamic, optional hints | Static, nominal, sound |
| Runs on | CLR (JIT) or Native AOT | Node.js, browsers (as JS) | CPython interpreter | Dart VM, AOT native, JS |
| Null safety | Nullable reference types (warnings) | `strictNullChecks` | `Optional` hints only | Sound null safety |
| Data classes | `record` | `type` / `interface` | `@dataclass`, Pydantic | Classes, `freezed` |
| Unions | `union` (C# 15) | `A \| B` | `A \| B` hints | `sealed class` |
| Async | `Task`, `async`/`await` | `Promise`, `async`/`await` | `asyncio` | `Future`, `async`/`await` |
| Parallel CPU work | Threads, `Parallel`, tasks | Worker threads | Processes (GIL), free-threaded builds | Isolates |
| Collections query | LINQ | Array methods | Comprehensions | Iterable methods |
| Packages | NuGet, `dotnet add package` | npm | pip, uv | pub |
| Tests | xUnit | Vitest, Jest | pytest | `package:test` |
| Web API framework | ASP.NET Core | NestJS, Express | FastAPI, Django | Dart Frog, Shelf |
| ORM | EF Core | Prisma | SQLAlchemy | Drift (SQLite) |
| UI | Blazor, MAUI | React, Next.js | (rare) | Flutter |

The ideas that will feel new are value types and structs, nominal interfaces (a class must declare what it implements), true multi-threading inside one process, and LINQ's expression trees, which let the same lambda run in memory or become SQL.

> **Difference:** **ASP.NET Core vs NestJS vs FastAPI for a new backend.** All three give you DI, validation, OpenAPI and good testing. **NestJS** shares TypeScript with your Next.js front end, so one team can work across both. **FastAPI** is the natural choice next to Python AI and data code, as in ScamShield AI. **ASP.NET Core** has the highest raw performance of the three in benchmarks, uses all CPU cores in one process, and is the standard in many banks, hospitals and enterprise companies, especially those on Microsoft Azure and SQL Server. Pick by team and ecosystem first; all three are fast enough for most products.

> **Real-world example:** In the reader's own **ScamShield AI** project, the scam-detection API is Python because the model code is Python. A bank that wants the same check inside its existing .NET payments platform could call the OpenAI API from ASP.NET Core through **Microsoft.Extensions.AI**, a set of .NET abstractions such as `IChatClient` that work with OpenAI, Azure OpenAI, Ollama and other providers. The bank's C# team would keep its usual DI, logging and testing, and switch model providers by changing one registration.

> **Looking ahead:** Microsoft's recent .NET releases have put AI building blocks into the platform: **Microsoft.Extensions.AI** for model access, an official C# SDK for the **Model Context Protocol** (Volume 2, Chapter 8), and the **Microsoft Agent Framework** for agents and workflows, all highlighted again with .NET 11. Expect enterprise AI features in banks and hospitals to be built increasingly inside existing .NET services rather than in separate Python services. If you work with .NET, learn `IChatClient`, structured outputs and tool calling in C#, because the concepts from Volume 2, Chapters 6 to 9 carry over directly.

## 56.14 Putting it all together: a hospital appointment API

This section builds a small but realistic API for a hospital outpatient clinic. Patients book a slot with a doctor. The API must reject times in the past and times that do not fit the doctor's slot length, return 404 for an unknown doctor, and never allow two active bookings for the same doctor at the same time, even when two requests arrive in the same millisecond. It uses ASP.NET Core minimal APIs, EF Core with PostgreSQL, a C# 15 union for the booking result, integration tests against a real PostgreSQL in a container, and Docker.

### Structure and packages

The solution is the one created in section 56.7: `src/Clinic.Api` gets `Data/ClinicDb.cs`, `Appointments/AppointmentService.cs` and `Appointments/AppointmentEndpoints.cs`, and `tests/Clinic.Tests` gets `ClinicApiFactory.cs` and `BookingTests.cs`. Add the packages:

```bash
cd src/Clinic.Api
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore
cd ../../tests/Clinic.Tests
dotnet add package Microsoft.AspNetCore.Mvc.Testing     # in-memory test server
dotnet add package Testcontainers.PostgreSql            # real PostgreSQL in Docker
```

### Data model

```csharp
// src/Clinic.Api/Data/ClinicDb.cs
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Data;

public enum AppointmentStatus { Booked, Cancelled, Completed }

public class Doctor
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Speciality { get; set; }
    public int SlotMinutes { get; set; } = 15;
}

public class Appointment
{
    public int Id { get; set; }
    public int DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
    public required string PatientName { get; set; }
    public required string PatientPhone { get; set; }
    public DateTime StartsAt { get; set; }                       // always UTC (timestamptz)
    public AppointmentStatus Status { get; set; } = AppointmentStatus.Booked;
    public DateTime CreatedAt { get; set; }
}

public class ClinicDb(DbContextOptions<ClinicDb> options) : DbContext(options)
{
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Appointment> Appointments => Set<Appointment>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Doctor>(e =>
        {
            e.Property(d => d.Name).HasMaxLength(100);
            e.Property(d => d.Speciality).HasMaxLength(60);
            e.HasData(                                           // seed rows, part of a migration
                new Doctor { Id = 1, Name = "Dr Sana Khan", Speciality = "Cardiology" },
                new Doctor { Id = 2, Name = "Dr Omar Raza", Speciality = "Paediatrics",
                             SlotMinutes = 20 });
        });

        model.Entity<Appointment>(e =>
        {
            e.Property(a => a.Status).HasConversion<string>().HasMaxLength(20);  // readable in SQL
            e.Property(a => a.PatientName).HasMaxLength(100);
            e.Property(a => a.PatientPhone).HasMaxLength(20);
            // The real guard against double booking: a partial unique index.
            // Cancelled appointments do not block the slot.
            e.HasIndex(a => new { a.DoctorId, a.StartsAt })
             .IsUnique()
             .HasFilter("\"Status\" <> 'Cancelled'");
        });
    }
}
```

The unique index is the key design decision. Checking "is the slot free?" with a `SELECT` before inserting has a race: two requests can both see the slot as free and both insert. The database index makes the second insert fail, whatever the timing, and the service turns that failure into a clean result.

### The booking service

```csharp
// src/Clinic.Api/Appointments/AppointmentService.cs  (C# 15 union: needs .NET 11)
using System.ComponentModel.DataAnnotations;
using Clinic.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Clinic.Api.Appointments;

public record BookRequest(
    [Range(1, int.MaxValue)] int DoctorId,
    [Required, StringLength(100)] string PatientName,
    [Required, Phone, StringLength(20)] string PatientPhone,
    DateTimeOffset StartsAt);

public sealed record Booked(int AppointmentId, int DoctorId, DateTimeOffset StartsAt);
public sealed record SlotTaken(DateTimeOffset StartsAt);
public sealed record DoctorNotFound(int DoctorId);
public sealed record InvalidSlot(string Reason);
public union BookingResult(Booked, SlotTaken, DoctorNotFound, InvalidSlot);

public sealed class AppointmentService(ClinicDb db, TimeProvider clock)
{
    public async Task<BookingResult> BookAsync(BookRequest request, CancellationToken ct)
    {
        Doctor? doctor = await db.Doctors.FindAsync([request.DoctorId], ct);
        if (doctor is null) return new DoctorNotFound(request.DoctorId);

        DateTime start = request.StartsAt.UtcDateTime;           // Kind = Utc for timestamptz
        DateTime now = clock.GetUtcNow().UtcDateTime;
        if (start <= now)
            return new InvalidSlot("The appointment time is in the past");
        if (start.Minute % doctor.SlotMinutes != 0 || start.Second != 0 || start.Millisecond != 0)
            return new InvalidSlot($"Slots start every {doctor.SlotMinutes} minutes");

        var appointment = new Appointment
        {
            DoctorId = doctor.Id,
            PatientName = request.PatientName.Trim(),
            PatientPhone = request.PatientPhone,
            StartsAt = start,
            CreatedAt = now,
        };
        db.Appointments.Add(appointment);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException
                  { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return new SlotTaken(request.StartsAt);              // lost the race: slot is taken
        }

        return new Booked(appointment.Id, doctor.Id, new DateTimeOffset(start, TimeSpan.Zero));
    }
}
```

The service receives a **`TimeProvider`** instead of calling `DateTime.UtcNow`, so tests can control the clock with `FakeTimeProvider` from the `Microsoft.Extensions.TimeProvider.Testing` package. It returns a union, so the expected outcomes are values, not exceptions.

### Endpoints and Program.cs

```csharp
// src/Clinic.Api/Appointments/AppointmentEndpoints.cs
namespace Clinic.Api.Appointments;

public static class AppointmentEndpoints
{
    public static RouteGroupBuilder MapAppointments(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/appointments").WithTags("Appointments");

        group.MapPost("/", async (BookRequest request, AppointmentService service,
                                  CancellationToken ct) =>
        {
            BookingResult result = await service.BookAsync(request, ct);
            return result switch                                  // exhaustive: no default arm
            {
                Booked b => Results.Created($"/api/appointments/{b.AppointmentId}", b),
                SlotTaken t => Results.Problem($"The slot at {t.StartsAt:u} is already booked",
                                               statusCode: StatusCodes.Status409Conflict),
                DoctorNotFound d => Results.Problem($"Doctor {d.DoctorId} does not exist",
                                                    statusCode: StatusCodes.Status404NotFound),
                InvalidSlot i => Results.ValidationProblem(
                    new Dictionary<string, string[]> { ["startsAt"] = [i.Reason] }),
            };
        });

        return group;
    }
}
```

```csharp
// src/Clinic.Api/Program.cs
using Clinic.Api.Appointments;
using Clinic.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddValidation();
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddDbContext<ClinicDb>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Clinic")));
builder.Services.AddScoped<AppointmentService>();
builder.Services.AddHealthChecks().AddDbContextCheck<ClinicDb>();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
if (app.Environment.IsDevelopment())
    app.MapOpenApi();

app.MapHealthChecks("/health");          // for Docker, Kubernetes and uptime monitors
app.MapAppointments();

app.Run();

// Makes Program visible to WebApplicationFactory in the test project.
public partial class Program;
```

Create the first migration with `dotnet ef migrations add InitialCreate`, apply it with `dotnet ef database update`, and start the API with `dotnet run`, using a `clinic` database in the PostgreSQL container from section 56.9.

### Integration tests against real PostgreSQL

Mocking EF Core hides exactly the bugs this API cares about: the unique index, the partial filter and the PostgreSQL error code. The tests therefore start a throwaway PostgreSQL in Docker with Testcontainers, apply the migrations, and send real HTTP requests to an in-memory test server created by **`WebApplicationFactory<Program>`**.

```csharp
// tests/Clinic.Tests/ClinicApiFactory.cs
using Clinic.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace Clinic.Tests;

public sealed class ClinicApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres =
        new PostgreSqlBuilder("postgres:17-alpine").Build();

    // Point the app at the container instead of the developer database.
    // A non-Development environment also stops user secrets from being loaded.
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Clinic", _postgres.GetConnectionString());
    }

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();
        using var scope = Services.CreateScope();                // starts the test server
        var db = scope.ServiceProvider.GetRequiredService<ClinicDb>();
        await db.Database.MigrateAsync();                        // same migrations as production
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
    }
}
```

```csharp
// tests/Clinic.Tests/BookingTests.cs
using System.Net;
using System.Net.Http.Json;

namespace Clinic.Tests;

public class BookingTests(ClinicApiFactory factory) : IClassFixture<ClinicApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    // Tomorrow at the given UTC hour: always in the future and on a slot boundary.
    private static DateTimeOffset Tomorrow(int hour) =>
        new(DateTime.UtcNow.Date.AddDays(1).AddHours(hour), TimeSpan.Zero);

    private static object Booking(int doctorId, DateTimeOffset at, string phone = "03001234567") =>
        new { doctorId, patientName = "Ayesha Malik", patientPhone = phone, startsAt = at };

    [Fact]
    public async Task Booking_a_free_slot_returns_201()
    {
        var ct = TestContext.Current.CancellationToken;
        var response = await _client.PostAsJsonAsync(
            "/api/appointments", Booking(1, Tomorrow(9)), ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Two_parallel_bookings_for_one_slot_give_one_201_and_one_409()
    {
        var ct = TestContext.Current.CancellationToken;
        var body = Booking(2, Tomorrow(10));

        // Fire both requests at the same time to exercise the race.
        var responses = await Task.WhenAll(
            _client.PostAsJsonAsync("/api/appointments", body, ct),
            _client.PostAsJsonAsync("/api/appointments", body, ct));

        var codes = responses.Select(r => r.StatusCode).Order().ToArray();
        Assert.Equal(new[] { HttpStatusCode.Created, HttpStatusCode.Conflict }, codes);
    }

    [Theory]
    [InlineData("call me")]        // fails the [Phone] attribute
    [InlineData("")]               // fails [Required]
    public async Task Invalid_phone_returns_400(string phone)
    {
        var ct = TestContext.Current.CancellationToken;
        var response = await _client.PostAsJsonAsync(
            "/api/appointments", Booking(1, Tomorrow(12), phone), ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
```

`HttpStatusCode.Created` (201) sorts before `Conflict` (409), so ordering the codes makes the race test independent of which request wins. `TestContext.Current.CancellationToken` is xUnit v3's token that cancels when the test run is aborted. Run everything with `dotnet test` from the solution folder; Docker must be running.

### Shipping it in a container

```dockerfile
# Dockerfile at the solution root
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
# Copy project files first so the restore layer is cached until dependencies change.
COPY Directory.Build.props ./
COPY src/Clinic.Api/Clinic.Api.csproj src/Clinic.Api/
COPY src/Clinic.Domain/Clinic.Domain.csproj src/Clinic.Domain/
RUN dotnet restore src/Clinic.Api/Clinic.Api.csproj
COPY src/ src/
RUN dotnet publish src/Clinic.Api/Clinic.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app
COPY --from=build /app ./
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Clinic.Api.dll"]
```

The official ASP.NET Core images listen on port **8080** and define an `APP_UID` variable for a built-in non-root user. The runtime image contains only the ASP.NET Core runtime, not the SDK, so it is much smaller than the build stage. Run it with `docker run -p 8080:8080 -e ConnectionStrings__Clinic="Host=...;Database=clinic;..." clinic-api` after `docker build -t clinic-api .`, and check `curl http://localhost:8080/health`.

In CI (Chapter 34), the pipeline runs `dotnet build`, `dotnet test` (with Docker available for Testcontainers), builds the image, applies the migration bundle to the target database, and then deploys the new image.

> **Real-world example:** A real **hospital** system would add three things to this design before going live. Authentication with roles, so that only reception staff and doctors can see the day's list, and patients can only see their own bookings (the ownership checks from Chapter 24). An audit table written in the same transaction as each booking or cancellation, because medical records law usually requires a history of who changed what. And SMS reminders sent by a background service that reads a channel or an outbox table, so a slow SMS gateway never delays the booking response.

> **Looking ahead:** .NET 12 is expected in November 2027 and, following the even-number pattern, should be the next LTS release. Expect union types to spread through libraries as result types, more of ASP.NET Core to support Native AOT for small, fast-starting containers, and C#'s memory-safety work (in preview in .NET 11) to make low-level code easier to audit. Code written today with records, nullable reference types and pattern matching will move forward with few changes.

## C# and .NET cheat sheet

```bash
dotnet new console|classlib|webapi|blazor|maui|xunit3 -o Name
dotnet new sln && dotnet sln add src/Api
dotnet add src/Api reference src/Domain
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet build | run | watch | test | format
dotnet publish -c Release [-p:PublishAot=true]
dotnet user-secrets set "ConnectionStrings:Db" "..."
dotnet ef migrations add Name | database update | migrations script --idempotent
```

| Need | C# |
|---|---|
| Immutable data with value equality | `public record Money(decimal Amount, string Currency);` |
| Copy with a change | `var b = a with { Amount = 10m };` |
| Required init property | `public required string Name { get; init; }` |
| Service with DI | `public sealed class Svc(IRepo repo) { ... }` |
| Nullable reference | `string? x`; `x?.Length ?? 0`; `x ??= "-"` |
| Choose by pattern | `x switch { > 10 => "big", { Name: "A" } => "a", _ => "other" }` |
| Union of outcomes (C# 15) | `public union Result(Ok, NotFound);` |
| Query a list | `items.Where(...).Select(...).OrderBy(...).ToList()` |
| Run in parallel and wait | `await Task.WhenAll(a, b);` |
| Cancel after a time | `new CancellationTokenSource(TimeSpan.FromSeconds(5))` |
| Dispose a resource | `using var conn = ...;` / `await using var tx = ...;` |
| Minimal API endpoint | `app.MapGet("/x/{id:int}", (int id) => TypedResults.Ok(id));` |
| Register services | `AddSingleton`, `AddScoped`, `AddTransient`, `AddHttpClient<T>` |
| EF read-only query | `db.Items.AsNoTracking().Where(...).Select(...).ToListAsync(ct)` |
| EF bulk update | `db.Items.Where(...).ExecuteUpdateAsync(s => s.SetProperty(i => i.X, v), ct)` |
| Safe raw SQL | `db.Items.FromSql($"SELECT * FROM items WHERE id = {id}")` |
| Unit test | `[Fact]`, `[Theory]` + `[InlineData]` or `[MemberData]`, `Assert.Equal` |

Remember the rules that prevent most production bugs: `decimal` for money, nullable warnings as errors, async all the way (no `.Result`), pass `CancellationToken` everywhere, `DbContext` is scoped, never inject scoped into singleton, use `IHttpClientFactory`, enforce invariants with database constraints, and review every migration.

## Chapter summary

- C# and .NET started in 2002 as a Windows platform and became open-source and cross-platform with .NET Core in 2016 and unified .NET from .NET 5 onwards. A new version ships every November: even numbers are LTS (three years), odd numbers STS (two years). .NET 11 is the current release and .NET 10 the current LTS.
- Roslyn compiles C# to IL in assemblies. The CLR's tiered JIT compiles IL to machine code at run time; Native AOT compiles ahead of time for fast start-up.
- The `dotnet` CLI creates, builds, runs, tests and publishes projects. A `.csproj` sets the SDK, target framework, nullable and implicit usings; a solution groups projects; NuGet supplies packages.
- C# is statically and nominally typed, with value types (structs) and reference types (classes). Records give value equality and `with` copies; primary constructors suit DI services; pattern matching and switch expressions handle cases, and C# 15 unions and closed hierarchies make them exhaustive.
- LINQ queries any sequence with `Where`, `Select`, `GroupBy` and more, with deferred execution. On `IQueryable`, the same lambdas become SQL.
- Exceptions are for unexpected failures; results or unions are for expected outcomes. Nullable reference types catch null bugs at compile time when warnings are treated as errors. `using` disposes resources; the generational GC manages memory.
- `Task` and `async`/`await` handle I/O without blocking threads. Avoid `.Result` and `async void`, pass `CancellationToken`, use concurrent types or locks for shared state, and channels for producer-consumer work.
- xUnit v3 tests use `[Fact]` and `[Theory]`, with a new class instance per test and fixtures for shared setup.
- ASP.NET Core runs requests through ordered middleware to minimal API endpoints or controllers, with built-in validation, ProblemDetails, OpenAPI, configuration, the options pattern and a DI container with singleton, scoped and transient lifetimes.
- EF Core with the Npgsql provider maps entities to PostgreSQL, generates migrations, translates LINQ to parameterised SQL, tracks changes, supports bulk updates, transactions and optimistic concurrency with `xmin`.
- Blazor builds web UIs from Razor components with static, server-interactive, WebAssembly or auto render modes. .NET MAUI builds native mobile and desktop apps with XAML and MVVM. Unity runs C# `MonoBehaviour` scripts inside its game engine, with a move to CoreCLR planned for Unity 7.
- The hospital appointment API combined all of these: a union result, a partial unique index against double booking, integration tests on real PostgreSQL with Testcontainers, and a non-root Docker image.

## Key terms

| Term | Simple meaning |
|---|---|
| .NET | Microsoft's open-source, cross-platform developer platform: runtime, libraries, SDK |
| CLR | Common Language Runtime: loads IL, compiles it, runs the GC and threads |
| IL | Intermediate Language: the CPU-independent bytecode C# compiles to |
| JIT / Native AOT | Compiling IL to machine code at run time / ahead of time at publish |
| LTS / STS | Long Term Support (3 years) / Standard Term Support (2 years) |
| NuGet | The .NET package manager and registry |
| Value type / reference type | Copied by value (struct) / copied by reference (class) |
| Record | A type with generated value equality, `ToString` and `with` copies |
| Nullable reference types | Compiler checks that separate `string` from `string?` |
| Pattern matching | Testing a value's shape and extracting data in `is` and `switch` |
| Union type | A C# 15 type whose value is exactly one of a fixed set of case types |
| LINQ | Language Integrated Query: typed query operators over sequences |
| Expression tree | Code stored as data so a provider can translate it, for example to SQL |
| `Task` | An object representing asynchronous work, like a Promise |
| Kestrel | The web server built into ASP.NET Core |
| Middleware | A component in the request pipeline that can act before and after the next |
| Minimal API | Endpoints mapped with `MapGet`, `MapPost` and lambdas |
| DI lifetime | Singleton, scoped (per request) or transient (per resolve) |
| ProblemDetails | The standard JSON error format for HTTP APIs |
| DbContext | EF Core's session with the database: queries, tracking and saves |
| Migration | A generated, reviewable change to the database schema |
| Blazor render mode | Where a component runs: static server, interactive server, WebAssembly or auto |
| MAUI | .NET Multi-platform App UI for Android, iOS, macOS and Windows |
| `MonoBehaviour` | The base class of Unity scripts attached to GameObjects |
| WebApplicationFactory | A test helper that runs the ASP.NET Core app in memory |
| Testcontainers | A library that starts real services in Docker for tests |

## Exercises

1. Install the .NET 11 SDK, run `dotnet --info`, and create a console app that reads a patient's name and date of birth from the command line and prints their age in years. Then turn it into a file-based app and run it with `dotnet run app.cs`.
2. Write a `Money` record with `Amount` and `Currency`. Add an `Add` method that throws when currencies differ. Show value equality, `with` and deconstruction in `Program.cs`.
3. Load 20 food delivery orders into a `List<Order>` and write LINQ queries for: revenue per city, the three most expensive orders, the average delivery time per restaurant, and whether any order is above Rs 10,000. Write one query in query syntax.
4. Turn on `TreatWarningsAsErrors` in a project with nullable reference types, write a method that returns `Patient?`, and fix every warning without using the `!` operator.
5. Model a payment's state as a C# 15 union of `Pending`, `Paid` and `Refunded`, and write a switch expression that returns a customer message. Add a fourth case and note which compiler warnings appear.
6. Write an async method that downloads three URLs in parallel with `Task.WhenAll` and a 3-second timeout using a `CancellationTokenSource`. Then rewrite it with `Parallel.ForEachAsync` and a maximum of two at a time.
7. Create a solution with a class library and an xUnit v3 test project. Write the `FeeCalculator` from section 56.7 and at least six tests, including a `[Theory]` with `TheoryData`.
8. Build the in-memory BloodBridge donor API from section 56.8 with minimal APIs. Add validation, an OpenAPI document, and a `DELETE` endpoint. Then rewrite the same endpoints as a controller.
9. Replace the in-memory repository with EF Core and PostgreSQL. Create migrations, add the 90-day eligibility query, log the generated SQL, and fix an N+1 query that you write on purpose.
10. Add optimistic concurrency with `xmin` to the donor entity, then write a test that loads the same donor in two contexts, saves both, and asserts `DbUpdateConcurrencyException`.
11. Build the hospital appointment API from section 56.14 with integration tests on Testcontainers. Add a cancel endpoint and a test proving that a cancelled slot can be booked again.
12. Add a `GET /api/appointments/doctor/{doctorId}?date=...` endpoint that lists a doctor's booked slots for one day (without patient data). Then create a Blazor Web App page that shows that list, and a MAUI page with a view model that shows the same list. Compare how state, binding and HTTP calls work in each.

## Interview questions

> **Interview:** What is the difference between .NET Framework, .NET Core and .NET today?

.NET Framework is the original Windows-only platform from 2002; its last major version, 4.8, still receives fixes but no new features, so it is mainly found in older enterprise apps. .NET Core was the open-source, cross-platform rewrite released in 2016, with side-by-side installs, a modular design and much better performance. From .NET 5 in 2020, Microsoft dropped the word "Core" and continued that line simply as .NET, releasing a version every November, with even-numbered versions as three-year LTS releases and odd-numbered ones as two-year STS releases. For any new project I would use the current .NET, choosing the LTS if the team upgrades rarely.

> **Interview:** Explain value types and reference types in C#, and when you would use a struct.

A value type, such as `int`, `decimal`, `DateTime` or any struct, stores its data directly, and assigning or passing it copies the data. A reference type, such as a class, array or string, lives on the managed heap, and variables hold references, so two variables can refer to the same object. I use a struct for small, immutable values that are created in large numbers, such as coordinates or a money value in hot code, because they avoid heap allocations and garbage collection. I make them `readonly` and keep them small, because large structs are expensive to copy. For anything with identity or behaviour, I use a class.

> **Interview:** What is the difference between a class and a record, and where do records fit in an API?

A class has reference equality by default: two instances are equal only if they are the same object. A record generates value-based equality, `GetHashCode`, a readable `ToString`, deconstruction and non-destructive copying with `with`, and positional records give init-only properties, which makes them naturally immutable. In an API, I use records for request and response DTOs, events, messages and result types, because they are data and should be compared by value. I use classes for services and for EF Core entities, because entities have identity and are mutated and tracked by the context.

> **Interview:** How does async/await work in .NET, and what are the most common mistakes?

An `async` method is compiled into a state machine. At each `await` on an unfinished task, the method returns to its caller and frees the thread; when the task completes, the rest of the method is scheduled to continue, usually on a thread-pool thread in ASP.NET Core. This lets a server handle many concurrent I/O operations with few threads. The common mistakes are blocking with `.Result` or `.Wait()`, which causes thread-pool starvation or deadlocks, using `async void` outside event handlers, which makes exceptions crash the process, forgetting to pass a `CancellationToken`, and starting work without awaiting it so that errors are lost. The rule is async all the way down.

> **Interview:** Explain the three DI lifetimes in ASP.NET Core and the captive dependency problem.

A singleton is created once for the whole application and shared by all requests, so it must be thread-safe. A scoped service is created once per HTTP request, which is why `DbContext` is scoped: each request gets its own unit of work and change tracker. A transient service is created every time it is resolved. A captive dependency happens when a longer-lived service holds a shorter-lived one, for example a singleton that receives a scoped `DbContext` in its constructor: the context is then shared across requests and threads and lives forever, causing concurrency errors and stale data. ASP.NET Core validates scopes in development to catch this, and the fix is to change the lifetimes or create a scope with `IServiceScopeFactory` for each unit of work.

> **Interview:** What is the difference between `IEnumerable<T>` and `IQueryable<T>` in EF Core, and why does it matter?

`IEnumerable<T>` runs LINQ operators in memory, calling compiled delegates for each item. `IQueryable<T>` stores the query as expression trees, which EF Core translates into SQL when the query is executed. It matters because as long as the query stays `IQueryable`, filters, ordering, paging and projections run in the database and only the needed rows and columns come back. If you call `ToList()` or `AsEnumerable()` too early, or pass the query to a method that takes `IEnumerable<T>`, the rest of the work happens in the application after the whole table has been loaded, which can be very slow and memory-hungry.

> **Interview:** How would you prevent double booking of an appointment slot in an ASP.NET Core and PostgreSQL system?

I would not rely on checking availability with a select and then inserting, because two concurrent requests can both see the slot as free. Instead I would put a unique index on doctor and start time, as a partial index that ignores cancelled appointments, so the database itself rejects the second insert. In the service, I would catch the `DbUpdateException` whose inner `PostgresException` has the unique-violation code and return a "slot taken" result, which the endpoint turns into 409 Conflict. I would prove it with an integration test against real PostgreSQL that sends two bookings in parallel and expects one 201 and one 409.

> **Interview:** How do EF Core migrations work, and how would you run them in production?

EF Core compares the current model, built from the entity classes and `OnModelCreating`, with the model snapshot stored in the project, and generates a migration class with `Up` and `Down` methods. Applied migrations are recorded in the `__EFMigrationsHistory` table. In development I run `dotnet ef database update`. For production I review the generated code, since renames can appear as drop-and-add, and then apply migrations as a separate pipeline step using an idempotent SQL script or a migration bundle, before the new version of the app starts. I avoid calling `Migrate()` at start-up, because several instances could try to migrate at once and the app would need permission to change the schema.

> **Interview:** When would you choose Blazor, .NET MAUI or Flutter for a client app?

I would choose Blazor for web UIs built by a C# team, especially internal dashboards, where interactive server rendering gives fast development and direct use of server code, or WebAssembly when the UI must run on the client. I would choose .NET MAUI for native mobile and Windows desktop apps when the team and backend are already .NET and native look and feel matters, for example field-staff apps on Windows tablets and Android phones. I would choose Flutter for a consumer mobile app that needs a custom, identical design on every platform and the large Flutter package ecosystem, or when the team already knows Dart.

> **Interview:** How is ASP.NET Core similar to and different from NestJS?

Both are opinionated backend frameworks with a dependency injection container, controllers, validation, middleware, exception handling and OpenAPI generation, so the architecture of a NestJS app maps closely to ASP.NET Core. NestJS organises code in modules with decorators and runs on Node.js's single-threaded event loop. ASP.NET Core registers services in one container in `Program.cs`, offers both minimal APIs and attribute-based controllers, and runs on a multi-threaded runtime, so one process uses all CPU cores but shared state needs thread safety. In NestJS, guards, pipes and interceptors play the roles that authorization policies, model validation and filters or middleware play in ASP.NET Core, and Prisma plays the role of EF Core.
