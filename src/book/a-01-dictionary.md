# Appendix A: A–Z Dictionary

This dictionary collects the main terms from all 61 chapters in one place. Use it when you meet a word you have forgotten, when you revise for an interview, or when you prepare a lesson. Each row gives the term, a one-sentence meaning in plain English, a tiny example and the chapter numbers where the term is taught. Chapters after "Vol. 2:" are in Volume 2, *AI Engineering*, which teaches the AI terms in depth. Read the meaning first, then go to the first chapter listed for the full story. Terms that start with a digit or a symbol, such as `.env`, are in the first section. Inside each letter, terms are sorted alphabetically and capital letters are ignored.

## Numbers and symbols

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| 1NF / 2NF / 3NF | Normal forms: rules that remove repeated and badly placed data from tables. | Move a donor's city into its own `cities` table | 27, 44 |
| 2dsphere index | A MongoDB index for searching points on the Earth's surface. | `db.donors.createIndex({ location: "2dsphere" })` | 30 |
| 404 Not Found | The HTTP status code meaning the server has no resource at that URL. | `GET /api/donors/999` returns 404 | 2, 22 |
| `@apply` | A Tailwind directive that copies utility classes into your own CSS rule. | `.btn { @apply px-4 py-2 rounded; }` | 13 |
| `*args` / `**kwargs` | Python parameters that collect extra positional and keyword arguments. | `def log(*args, **kwargs): ...` | 26, 41 |
| `.bashrc` / `.zshrc` | Shell start-up files that run every time you open a new terminal. | `echo 'alias gs="git status"' >> ~/.zshrc` | 3 |
| `..` (cascade) | Dart syntax that calls several members on the same object in a row. | `list..add(1)..add(2)` | 18 |
| `--dart-define` | A Flutter build flag that passes a compile-time value into the app. | `flutter run --dart-define=API_URL=https://api.nox.app` | 20 |
| `.dockerignore` | A file listing paths Docker must not send in the build context. | `node_modules` and `.env` on separate lines | 33 |
| `.env` file | A file of `KEY=value` lines that holds settings and secrets for one environment. | `DATABASE_URL=postgres://...` | 8, 9 |
| `.gitignore` | A file listing paths Git should not track. | `node_modules/` | 32 |
| `:has()` | A CSS selector that matches an element containing something. | `.card:has(img)` | 12 |
| `@Injectable()` | A NestJS decorator that marks a class as a provider the DI container can create. | `@Injectable() export class DonorsService {}` | 23, 48 |
| `$lookup` | A MongoDB aggregation stage that joins documents from another collection. | `{ $lookup: { from: "donors", localField: "donorId", foreignField: "_id", as: "donor" } }` | 30 |
| .NET | Microsoft's platform for C# apps. | `dotnet new webapi` | 56 |
| `!` (null assertion) | Dart syntax that tells the compiler a nullable value is not null right now. | `user!.name` | 18, 42 |
| `??` (nullish coalescing) | Gives a fallback value only when the left side is null or undefined. | `name ?? "Guest"` | 14, 39 |
| `?` operator (Rust) | Returns the error early from a function if a `Result` is an error. | `let text = fs::read_to_string(p)?;` | 58 |
| `?.` (optional chaining) | Reads a property only if the value before it is not null or undefined. | `user?.address?.city` | 14, 18 |
| `@State` / `@Binding` | SwiftUI property wrappers for a view's own state and for state owned by a parent. | `@State private var count = 0` | 55 |
| `@theme` | A Tailwind v4 directive that defines design tokens as CSS variables. | `@theme { --color-brand: #b91c1c; }` | 13 |
| `@types` packages | npm packages that hold TypeScript type definitions for JavaScript libraries. | `npm i -D @types/express` | 15, 40 |

## A

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| AbortController | A JavaScript object that lets you cancel a fetch or other async work. | `controller.abort()` | 14 |
| Abstract class | A class you cannot create directly; it gives a shared base to subclasses. | `abstract class Shape { double area(); }` | 5 |
| Abstraction | Hiding the details of how something works behind a simple interface. | `payment.charge(amount)` | 5 |
| Access modifier | A keyword that controls which code can see a class member. | `private`, `protected`, `public` | 5 |
| Access token | A short-lived token sent with each request to prove who the user is. | `Authorization: Bearer eyJhbGci...` | 9, 20, 24 |
| Accessibility tree | The simplified version of the page that browsers give to screen readers. | Seen in the DevTools Accessibility panel | 11 |
| ACID | Atomicity, consistency, isolation and durability: the promises a database transaction makes. | A money transfer happens fully or not at all | 27, 44 |
| Actor (Swift) | A type that protects its data so only one task can change it at a time. | `actor Counter { var n = 0 }` | 55 |
| Adapter | A small part that connects one interface to another, such as a Socket.IO Redis adapter or a LoRA adapter. | `io.adapter(createAdapter(pub, sub))` | 25, 50; Vol. 2: 9 |
| Adjacency list | A graph stored as a list of neighbours for each node. | `{ A: ["B", "C"], B: ["A"] }` | 6, 45 |
| ADR | Architecture Decision Record: a short document that records one design decision and why it was made. | `docs/adr/0003-use-postgres.md` | 10 |
| Agentic IDE | A code editor where an AI agent can read, edit and run code across the project. | Kiro, Cursor | 61 |
| Aggregate function | An SQL function that turns many rows into one value. | `SELECT COUNT(*) FROM donors;` | 28, 43 |
| Aggregation pipeline | A list of MongoDB stages that filter, group and reshape documents. | `db.orders.aggregate([{ $match: ... }, { $group: ... }])` | 30 |
| AI coding assistant | A tool that suggests or writes code for you inside the editor or terminal. | GitHub Copilot, Kiro | 61 |
| Alembic | The database migration tool for SQLAlchemy in Python. | `alembic upgrade head` | 26 |
| Algorithm | A clear list of steps that solves a problem. | Binary search | 7, 46 |
| Alt text | A text description of an image for screen readers and broken images. | `alt="Map of nearby donors"` | 11 |
| Amortised cost | The average cost per operation over many operations, even if a few are slow. | Array push is O(1) amortised | 6, 7, 46 |
| Analyser | The part of a search engine that splits text into searchable tokens. | `standard` analyser in Elasticsearch | 37 |
| `any` | The TypeScript type that turns off type checking for a value. | `let x: any = JSON.parse(s);` | 15, 40 |
| AOT compilation | Ahead-of-time compilation: turning code into machine code before the program runs. | `dart compile exe` | 1, 18, 42 |
| API | Application programming interface: the agreed way one program asks another for data or actions. | `GET /api/donors` | 2, 9 |
| API versioning | Keeping old and new versions of an API so existing clients do not break. | `/v1/donors` and `/v2/donors` | 23 |
| APNs | Apple Push Notification service, which delivers push messages to Apple devices. | FCM forwards iOS messages to APNs | 21 |
| App Router | The Next.js routing system based on the `app/` folder and Server Components. | `app/donors/page.tsx` | 17, 49 |
| ARC | Automatic Reference Counting: Swift frees an object when nothing refers to it any more. | `weak var delegate` breaks a cycle | 55 |
| Argon2 | A modern password-hashing algorithm built to be slow and memory-hungry for attackers. | `await argon2.hash(password)` | 9, 24, 26 |
| ARIA | Attributes that add accessibility meaning to HTML when native elements are not enough. | `aria-expanded="true"` | 11 |
| Arrange, act, assert | A test layout: set up data, run the code, then check the result. | Three blocks inside one `it()` | 10, 38 |
| Arrow function | A short function syntax in JavaScript and Dart. | `const add = (a, b) => a + b;` | 4, 14 |
| Artefact | A file produced by a build or pipeline, such as a bundle or a Docker image. | `actions/upload-artifact` | 34, 35 |
| ASGI | The Python standard that lets async web servers talk to async web apps. | `uvicorn main:app` | 26, 52 |
| Assertion | A check in a test that fails if a value is not what you expect. | `expect(total).toBe(30)` | 38 |
| async / await | Syntax that lets you write code that waits for promises or futures as if it were normal code. | `const res = await fetch(url);` | 4, 14, 18 |
| AsyncValue | A Riverpod type that holds loading, data or error for async work. | `ref.watch(donorsProvider).when(...)` | 20 |
| At-least-once delivery | A guarantee that a message arrives one or more times, so receivers must handle duplicates. | Retry until the server sends an ack | 25 |
| Audit log | A permanent record of who did what and when. | `INSERT INTO audit_log (user_id, action) ...` | 27 |
| Authentication | Checking who a user is. | Logging in with email and password | 9, 24 |
| Authorisation | Checking what a logged-in user is allowed to do. | Only admins can delete donors | 9, 24 |
| Auto-configuration | Spring Boot setting up beans for you based on the libraries on the classpath. | Adding `spring-boot-starter-web` starts Tomcat | 53 |
| Autovacuum | The PostgreSQL background process that cleans up dead rows. | `autovacuum_vacuum_scale_factor = 0.05` | 29 |
| AVL tree | A self-balancing binary search tree. | Height stays about log n | 6 |

## B

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| B-tree | A balanced tree that keeps sorted keys; the default database index. | `CREATE INDEX ON donors (city);` | 6, 44, 45 |
| Backend | The server side of an app that holds the business rules and talks to the database. | A NestJS API | 9 |
| Backend for frontend (BFF) | A small server built for one frontend that shapes data the way that frontend needs. | A Next.js route handler that calls three APIs | 50 |
| Backpressure | Slowing a fast producer so a slow consumer is not flooded. | `stream.pipe(res)` pauses when `res` is full | 22, 47, 58 |
| Backtracking | Trying a choice, and undoing it if it leads nowhere. | Solving a Sudoku | 7, 46 |
| Base case | The condition that stops a recursive function. | `if (n <= 1) return 1;` | 4, 7 |
| Base image | The image a Dockerfile starts from. | `FROM node:22-alpine` | 33 |
| Baseline | A simple first result that better models must beat. | Always predict "not scam" | 61; Vol. 2: 3 |
| Bash | A common Unix shell and scripting language. | `#!/usr/bin/env bash` | 3 |
| bcrypt | An older, still common, slow password-hashing algorithm. | `await bcrypt.hash(pw, 12)` | 9, 24 |
| BDD | Behaviour-driven development: describing tests as user behaviour in plain sentences. | `Given a donor, when ..., then ...` | 38 |
| Bean | An object that the Spring container creates and manages. | `@Service class OrderService` | 53 |
| BEM | Block, element, modifier: a naming system for CSS classes. | `.card__title--active` | 12 |
| BFS | Breadth-first search: visit a graph level by level using a queue. | Shortest path by number of hops | 6, 7, 46 |
| Big-O notation | A way to describe how running time or memory grows as input grows. | O(n log n) | 6, 7, 45, 46 |
| Binary | Base-2 number system made of 0s and 1s. | `0b1010` is 10 | 1 |
| Binary heap | A tree stored in an array where the parent is always smaller (or larger) than its children. | Python `heapq` | 6, 45 |
| Binary search | Finding an item in sorted data by halving the search range each step. | Guessing a number from 1 to 100 | 7, 46 |
| Binary search tree | A tree where left children are smaller and right children are larger. | Insert 5, 3, 8 | 6, 45 |
| Bind mount | A Docker mount that maps a host folder into a container. | `-v ./src:/app/src` | 33 |
| Bit | The smallest piece of data: 0 or 1. | 8 bits make a byte | 1 |
| Blade | Laravel's template language. | `{{ $user->name }}` | 60 |
| Blazor | A .NET framework for building web UIs with C#. | `@code { int count; }` | 56 |
| Bloat | Wasted space in a PostgreSQL table or index left by dead rows. | Checked with `pgstattuple` | 29 |
| Bloom filter | A small structure that says "maybe present" or "surely absent". | Checking if a username might be taken | 45 |
| Blue-green deployment | Running the new version next to the old one and switching traffic at once. | Flip the load balancer from blue to green | 35 |
| Blueprint | A Flask way to group related routes into a module. | `bp = Blueprint("auth", __name__)` | 52 |
| BM25 | A classic ranking formula for keyword search. | Elasticsearch default scoring | 37; Vol. 2: 7 |
| Body parser | Middleware that reads the request body and turns it into an object. | `app.use(express.json())` | 22 |
| BOLA | Broken object level authorisation: a user can read another user's record by changing an ID. | `GET /orders/124` returns someone else's order | 52 |
| Boolean | A value that is either true or false. | `isAvailable = true` | 4 |
| Borrow checker | The Rust compiler part that checks references never outlive or clash with their data. | Error E0502 | 58 |
| Box model | Every element is content, padding, border and margin. | DevTools box diagram | 12 |
| `box-sizing` | A CSS property that decides whether width includes padding and border. | `box-sizing: border-box;` | 12 |
| Branch | A movable name for a line of commits in Git. | `git switch -c feature/login` | 32 |
| Branch protection | GitHub rules that block direct pushes and require reviews or checks. | Require one approval on `main` | 32 |
| Branded type | A TypeScript trick that makes two same-shaped types incompatible. | `type UserId = string & { __brand: "UserId" }` | 15, 40 |
| Breakpoint (debugger) | A marked line where the debugger pauses the program. | Click in the editor gutter | 10 |
| Breakpoint (responsive) | A screen width where the layout changes. | `md:grid-cols-2` | 12, 13 |
| Broadcast | Sending one Socket.IO event to many clients at once. | `socket.broadcast.emit("alert", data)` | 25 |
| BSON | Binary JSON, the format MongoDB stores documents in. | Supports `Date` and `ObjectId` | 30 |
| Buffer | A fixed chunk of raw bytes in memory. | `Buffer.from("hi")` | 22 |
| Build context (Docker) | The files sent to Docker when it builds an image. | The `.` in `docker build .` | 33 |
| `build_runner` | The Dart tool that runs code generators. | `dart run build_runner build` | 18, 42 |
| BuildContext | A Flutter handle to a widget's place in the tree. | `Theme.of(context)` | 19 |
| BuildKit | Docker's modern build engine with caching and parallel steps. | `RUN --mount=type=cache,target=/root/.npm` | 33 |
| Bun | A fast JavaScript runtime with a built-in bundler, test runner and package manager. | `bun run index.ts` | 51 |
| Bundler | A tool that joins many source files into a few files for the browser. | Vite, webpack, Turbopack | 14 |
| Byte | Eight bits; enough for one ASCII character. | `'A'` is byte 65 | 1 |
| Bytecode | Instructions for a virtual machine instead of a real CPU. | Java `.class` files | 53 |

## C

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Cache | A fast store that keeps copies of data so you do not fetch or compute it again. | Redis in front of PostgreSQL | 1, 9, 20 |
| Cache Components | The Next.js model where you mark data and components as cached with `use cache`. | `"use cache"` at the top of a function | 17, 49 |
| Cache stampede | Many requests rebuilding the same expired cache entry at the same moment. | Use a lock or early refresh | 9 |
| Cache-aside | The app reads the cache first and loads from the database on a miss. | `get` from Redis, else query and `set` | 9, 24, 44 |
| Callback | A function you pass to other code so it can call it later. | `button.addEventListener("click", onClick)` | 4 |
| Canary release | Sending a small share of traffic to a new version before everyone gets it. | 5% of users on v2 | 35 |
| Candidate key | Any column set that could uniquely identify a row. | `email` or `cnic` | 27 |
| Canonical URL | The main URL of a page, told to search engines to avoid duplicates. | `rel="canonical"` link | 11 |
| CAP theorem | During a network split a distributed store must choose consistency or availability. | Cassandra leans to availability | 27, 44 |
| Cardinality | The number of distinct values in a column, or how many rows relate to another row. | A one-to-many relationship | 27, 37 |
| Caret range | A version range that allows minor and patch updates. | `"^4.18.2"` | 8 |
| Cargo | Rust's build tool and package manager. | `cargo run` | 58 |
| Cartesian product | Every row of one table paired with every row of another. | `SELECT * FROM a CROSS JOIN b;` | 28 |
| Cascade (CSS) | The rules that decide which CSS declaration wins. | Origin, layer, specificity, order | 12 |
| Cascade layer | A named CSS layer that sets priority between groups of rules. | `@layer base, components;` | 12, 13 |
| Cassandra | A wide-column database built for huge write volumes across many servers. | `CREATE TABLE ... PRIMARY KEY ((rider_id), ts)` | 36 |
| Catch-all segment | A Next.js route part that matches any number of URL parts. | `app/docs/[...slug]/page.tsx` | 17 |
| CDC | Change data capture: streaming every row change out of a database. | Debezium reading the PostgreSQL WAL | 37 |
| CDN | Content delivery network: servers around the world that serve files close to users. | Cloudflare, CloudFront | 2, 35 |
| Certificate authority | A trusted organisation that signs TLS certificates. | Let's Encrypt | 2 |
| cgroup | A Linux kernel feature that limits a process's CPU and memory. | `docker run --memory=512m` | 33 |
| Change stream | A MongoDB feed of live changes to a collection. | `collection.watch()` | 30 |
| Channel (Go) | A typed pipe that goroutines use to send values to each other. | `ch := make(chan int)` | 57 |
| CHECK constraint | A database rule that every row must pass. | `CHECK (age >= 18)` | 27 |
| Checked exception | A Java exception the compiler forces you to catch or declare. | `throws IOException` | 53 |
| Checkpoint | A saved snapshot of a database or model so you can resume later. | `torch.save(model.state_dict(), "ckpt.pt")` | 29; Vol. 2: 4, 9 |
| Cherry-pick | Copying one commit from another branch onto the current branch. | `git cherry-pick a1b2c3` | 32 |
| Child process | A separate program started from Node.js. | `spawn("ffmpeg", args)` | 22 |
| `children` | The React prop that holds whatever is nested inside a component. | `<Card>Hello</Card>` | 16 |
| CI | Continuous integration: building and testing every push automatically. | GitHub Actions on each pull request | 34 |
| Circuit breaker | A wrapper that stops calling a failing service for a while. | Open after 5 failures, retry after 30 s | 9 |
| Circular buffer | A fixed-size array that wraps around to the start when full. | Last 100 GPS points | 6, 45 |
| Circular dependency | Two modules or classes that need each other to be created. | Fixed in NestJS with `forwardRef()` | 23 |
| Class | A blueprint for objects that bundles data and methods. | `class Donor { ... }` | 5, 14 |
| Clean architecture | Layering code so business rules do not depend on frameworks or databases. | `domain/`, `data/`, `presentation/` | 5, 20 |
| Cleanup function | The function an effect returns to undo itself. | `return () => socket.off("alert")` | 16 |
| CLI agent | An AI agent that works in your terminal, reading files and running commands. | Kiro CLI, Claude Code | 61 |
| ClickHouse | A fast column-store database for analytics. | `ENGINE = MergeTree` | 37 |
| Client component | A React component that runs in the browser and can use state and events. | `"use client"` | 16, 17, 49 |
| Client-server model | Clients send requests and a central server answers them. | Browser and API | 9 |
| Closure | A function that remembers the variables from where it was created. | `const inc = makeCounter();` | 4, 14, 39, 41 |
| CLR | Common Language Runtime: the .NET virtual machine that runs compiled C#. | Runs IL with a JIT | 56 |
| Cluster mode | Running several Node.js processes that share one port. | `pm2 start app.js -i max` | 22 |
| CMake | A tool that generates build files for C and C++ projects. | `cmake -B build && cmake --build build` | 59 |
| `cn()` | A helper that joins class names and removes clashing Tailwind classes. | `cn("p-2", isBig && "p-4")` | 13 |
| Code coverage | The share of code lines or branches that tests run. | `jest --coverage` | 10, 38 |
| Code review | A teammate reading your change before it is merged. | Comments on a pull request | 10 |
| CODEOWNERS | A GitHub file that names who must review changes to which paths. | `/apps/api/ @backend-team` | 32 |
| CodeQL | GitHub's tool that scans code for security bugs. | `github/codeql-action/analyze` | 34 |
| Coercion | JavaScript converting a value to another type on its own. | `"5" * 2` is `10` | 14, 39 |
| Cohesion | How closely the parts of one module belong together. | A `PaymentsService` that only handles payments | 5 |
| Cold start | The extra delay when a serverless function or container starts from nothing. | First request after idle takes 1 s | 35 |
| Collection | A group of values; in MongoDB, a group of documents. | `db.donors` | 4, 30 |
| Collision | Two keys landing in the same hash table slot. | Solved with chaining or probing | 6, 45 |
| Column store | A database that stores each column together, making analytics fast. | ClickHouse, DuckDB | 37 |
| Commit | A saved snapshot of the project in Git. | `git commit -m "feat: add login"` | 32 |
| CommonJS | Node.js's older module system. | `const fs = require("fs");` | 8, 22, 47 |
| Compiler | A program that turns source code into machine code or bytecode before it runs. | `tsc`, `gcc` | 1 |
| Component | A reusable piece of UI. | `function DonorCard() { ... }` | 16 |
| Composable | A reusable function that holds state logic (Vue) or a UI function (Jetpack Compose). | `useCounter()`, `@Composable fun Greeting()` | 50, 54 |
| Composer | The PHP package manager. | `composer require laravel/sanctum` | 60 |
| Composite index | An index on more than one column. | `CREATE INDEX ON orders (user_id, created_at);` | 29, 30 |
| Composite key | A primary key made from two or more columns. | `PRIMARY KEY (student_id, course_id)` | 27 |
| Composition | Building objects from other objects instead of inheriting. | A `Car` has an `Engine` | 5 |
| Computed | A Vue value that recalculates when its inputs change. | `const total = computed(() => a.value + b.value)` | 50 |
| Concept (C++) | A named rule a template type must meet. | `template <std::integral T>` | 59 |
| Concurrency group | A GitHub Actions setting that cancels older runs of the same workflow. | `concurrency: deploy-prod` | 34 |
| Conditional type | A TypeScript type that picks one of two types based on a test. | `T extends string ? "s" : "n"` | 15, 40 |
| ConfigService | The NestJS service that reads environment settings. | `config.get("JWT_SECRET")` | 23 |
| Connection pool | A set of open database connections that requests reuse. | `max: 10` in `pg.Pool` | 22, 29, 31, 47 |
| Connection pooler | A separate service that shares database connections between many app instances. | PgBouncer | 29, 35 |
| Connection string | A URL that holds the host, user, password and database name. | `postgresql://app:pw@localhost:5432/nox` | 28 |
| Consistency level | How many replicas must answer before a read or write counts. | `QUORUM` in Cassandra | 36 |
| Constraint | A rule the database enforces on data. | `NOT NULL`, `UNIQUE` | 27 |
| Constraints (Flutter) | The minimum and maximum size a parent gives a child widget. | `BoxConstraints(maxWidth: 300)` | 19 |
| Constructor | A special method that sets up a new object. | `constructor(private repo: Repo) {}` | 5 |
| Consumer group | A set of Kafka readers that share the partitions of a topic. | `group.id=billing` | 37 |
| Container | A running, isolated process made from an image. | `docker run -p 3000:3000 api` | 33 |
| Container query | CSS that styles an element based on its container's size, not the screen. | `@container (min-width: 400px)` | 12, 13 |
| Context (Go) | A value that carries deadlines and cancellation through calls. | `ctx, cancel := context.WithTimeout(...)` | 57 |
| Context (React) | A way to pass a value deep into the tree without props. | `useContext(ThemeContext)` | 16 |
| Context manager | A Python object used with `with` that sets up and cleans up a resource. | `with open("a.txt") as f:` | 26 |
| Continuous delivery | Every change is kept ready to release with one approval. | Manual "Deploy" button | 34 |
| Continuous deployment | Every change that passes the pipeline goes to production on its own. | Merge to `main` deploys | 34 |
| Contract test | A test that checks two services agree on the shape of their API. | Pact tests | 38 |
| Controlled input | A form input whose value lives in React state. | `value={name} onChange={...}` | 16 |
| Controller | The class that maps HTTP routes to handler methods. | `@Controller("donors")` | 23 |
| Convention over configuration | A framework guesses sensible defaults so you write less setup. | Rails and Laravel folder rules | 8 |
| Conventional Commits | A commit message format that tools can read. | `fix(auth): handle expired token` | 10, 32, 34 |
| Cookie | A small piece of data the browser stores and sends back to a site. | `Set-Cookie: session=abc; HttpOnly` | 2 |
| Copy-on-write | Sharing data until someone changes it, then making a copy. | Swift arrays, pandas 3 | 55; Vol. 2: 10 |
| `copyWith` | A method that returns a copy of an object with some fields changed. | `user.copyWith(name: "Ali")` | 5 |
| Core Web Vitals | Google's speed and stability metrics: LCP, INP and CLS. | LCP under 2.5 s | 10, 11, 17 |
| Coroutine | A function that can pause and resume later. | Python `async def`, Kotlin `suspend fun` | 4, 26, 54 |
| Correlated subquery | A subquery that runs once for each row of the outer query. | `WHERE salary > (SELECT AVG(...) WHERE dept = e.dept)` | 28 |
| CORS | Browser rules that decide which other sites may call your API. | `app.enableCors({ origin: "https://pillpoint.pk" })` | 2, 22, 24, 26, 47 |
| Coupling | How much one module depends on the inside of another. | Low coupling makes changes safer | 5 |
| Covering index | An index that holds every column a query needs. | `CREATE INDEX ... INCLUDE (name)` | 29, 44 |
| CPU | The central processing unit that runs instructions. | 8-core laptop CPU | 1 |
| Crashlytics | Firebase's crash reporting service for mobile apps. | Shows a stack trace of a crash | 21 |
| Crate | A Rust package or library. | `serde`, `tokio` | 58 |
| Critical rendering path | The steps a browser takes from HTML to pixels. | HTML, CSSOM, layout, paint | 11 |
| cron | A Unix tool and syntax for running jobs on a schedule. | `0 2 * * *` runs at 2 a.m. | 3, 24 |
| CSR | Client-side rendering: the browser builds the page with JavaScript. | A Vite single-page app | 17 |
| CSRF | Cross-site request forgery: another site tricks the browser into sending a request. | Stopped with `SameSite` cookies and tokens | 9, 24, 52 |
| CSS | Cascading Style Sheets: the language that styles web pages. | `h1 { color: red; }` | 12 |
| CSS modules | CSS files whose class names are made local to one component. | `styles.card` | 12 |
| CTE | Common table expression: a named temporary query inside `WITH`. | `WITH recent AS (SELECT ...) SELECT ...` | 28, 43 |
| Cursor | A pointer that walks through query results in batches. | `db.donors.find()` returns a cursor | 30 |
| Custom hook | Your own React function that reuses hook logic. | `useDonors()` | 16 |
| Custom property | A CSS variable. | `--brand: #b91c1c;` | 12 |
| cva | Class variance authority: a helper that maps component variants to Tailwind classes. | `cva("btn", { variants: { size: ... } })` | 13 |
| Cypher | The query language for Neo4j graph databases. | `MATCH (a)-[:FOLLOWS]->(b) RETURN b` | 37 |

## D

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Daemon | A background program that runs without a terminal. | `dockerd`, `sshd` | 3, 33 |
| DAG | Directed acyclic graph: arrows between nodes with no loops. | Course prerequisites | 6, 7, 46 |
| Dart | Google's typed language used to build Flutter apps. | `void main() => print("hi");` | 18, 42 |
| Data class | A Kotlin class made only to hold data, with `equals` and `copy` for free. | `data class User(val id: Int)` | 54 |
| Data message | A push message that only carries data for the app to handle. | FCM `data: { donorId: "7" }` | 21 |
| Data race | Two threads touching the same memory at once, with at least one writing. | Two goroutines incrementing one counter | 55, 57, 59 |
| Data structure | A way to organise data so certain operations are fast. | Array, map, tree | 6, 45 |
| Database | An organised store of data that many users can read and change safely. | PostgreSQL | 27 |
| Dataclass | A Python class that gets `__init__` and other methods made for you. | `@dataclass class Point: x: int` | 26, 41 |
| DataLoader | A tool that loads data in batches; in PyTorch for training, in GraphQL to avoid N+1. | `DataLoader(ds, batch_size=32)` | 51; Vol. 2: 4 |
| DbContext | The Entity Framework Core class that represents a database session. | `class AppDb : DbContext` | 56 |
| DBMS | Database management system: the software that runs a database. | PostgreSQL, MySQL | 27 |
| DDL / DML | SQL that defines structure versus SQL that changes data. | `CREATE TABLE` versus `INSERT` | 28, 43 |
| Deadlock | Two tasks each waiting for a lock the other holds. | Two transactions updating rows in opposite order | 29, 44, 53 |
| Debounce | Waiting until events stop for a moment before acting. | Search after 300 ms of no typing | 14, 39 |
| Declaration file | A `.d.ts` file that only holds TypeScript types. | `index.d.ts` | 15, 40 |
| Declarative UI | You describe what the screen should look like and the framework updates it. | React, Flutter, SwiftUI | 16, 19 |
| Decorator | A function that adds behaviour or metadata to a class, method or function. | `@Get(":id")`, `@app.get("/")` | 15, 23, 26, 41 |
| Deep link | A URL that opens a specific screen inside a mobile app. | `bloodbridge://request/42` | 20 |
| `defer` / `async` | Script attributes that stop JavaScript from blocking HTML parsing. | `<script defer src="app.js">` in code | 11 |
| Deno | A secure-by-default JavaScript and TypeScript runtime. | `deno run --allow-net main.ts` | 51 |
| Denormalisation | Copying data into more places on purpose to make reads faster. | Storing `donorName` on each request | 27, 30 |
| Dependabot | A GitHub bot that opens pull requests to update dependencies. | `.github/dependabot.yml` | 34 |
| Dependency | A package your project needs to run. | `"express": "^5.0.0"` | 8 |
| Dependency injection | Giving an object the things it needs from outside instead of creating them inside. | `constructor(private repo: DonorRepo)` | 5, 23, 50, 53 |
| Deployment | Putting a new version of your app on servers where users can reach it. | `docker compose up -d` on a VPS | 35 |
| Deque | A double-ended queue: add or remove at both ends. | `collections.deque` | 6 |
| Derived value | A value you calculate from state during render instead of storing it. | `const total = items.length` | 16 |
| Design pattern | A named, reusable solution to a common design problem. | Singleton, factory, observer | 5 |
| Design token | A named design value such as a colour or spacing step. | `--spacing-4` | 12, 13 |
| Destructuring | Pulling values out of an object or array into variables. | `const { id, name } = user;` | 14 |
| Detached HEAD | Git checked out at a commit instead of a branch. | `git checkout a1b2c3` | 32 |
| `devDependency` | A package needed only while developing or building. | `npm i -D vitest` | 8 |
| Development build | An Expo app build that includes your own native code. | `npx expo run:android` | 51 |
| DevTools | Debugging tools built into browsers or Flutter. | Chrome DevTools, Flutter DevTools | 11, 19 |
| Dialect | One database's flavour of SQL. | PostgreSQL `ILIKE` | 28 |
| Digest | A hash that names one exact image version. | `node@sha256:3f2...` | 33, 34 |
| Dijkstra's algorithm | Finds the shortest paths in a graph with non-negative weights. | Fastest route for a rider | 7, 46 |
| Distributed SQL | A SQL database that spreads data across many servers but keeps transactions. | CockroachDB, YugabyteDB | 37 |
| Distroless image | A container image with only your app and its runtime, no shell. | `gcr.io/distroless/nodejs22` | 33, 57 |
| Divide and conquer | Splitting a problem into smaller parts, solving them, then combining. | Merge sort | 7 |
| Django | A full Python web framework with ORM, admin and auth built in. | `python manage.py runserver` | 52 |
| DNS | Domain Name System: turns names like `nox.app` into IP addresses. | `dig nox.app` | 2, 35 |
| DNS record | One entry in DNS, such as an A or CNAME record. | `A api.nox.app 203.0.113.5` | 35 |
| Docker | A tool that packages an app and its environment into an image. | `docker build -t api .` | 33 |
| Docker Compose | A tool that runs several containers from one YAML file. | `docker compose up -d` | 33 |
| Dockerfile | The recipe Docker follows to build an image. | `FROM`, `COPY`, `RUN`, `CMD` | 33 |
| DOCTYPE | The first line of an HTML file that turns on standards mode. | `<!DOCTYPE html>` in code | 11 |
| Document | A JSON-like record in a document database. | `{ name: "Sara", bloodGroup: "O-" }` | 30, 36 |
| DOM | Document Object Model: the live tree of page elements JavaScript can change. | `document.querySelector("h1")` | 11, 14 |
| Double-entry ledger | A money record where every transfer is a debit in one account and a credit in another. | Wallet top-up in a payments app | 53 |
| Drift (schema) | The database schema no longer matching your migration history. | `prisma migrate diff` | 31 |
| Driver adapter | A plug-in that lets Prisma use a specific JavaScript database driver. | `@prisma/adapter-pg` | 31 |
| DRY | Don't Repeat Yourself: keep each piece of knowledge in one place. | Shared `formatDate()` | 10 |
| DTO | Data transfer object: a class that describes the shape of data sent between layers. | `CreateDonorDto` | 9, 15, 20, 23, 48 |
| Duck typing | If an object has the needed methods, you can use it, whatever its class. | Any object with `read()` works | 5 |
| DuckDB | An embedded column-store database for fast local analytics. | `duckdb.sql("SELECT * FROM 'a.parquet'")` | 37 |
| Dynamic array | An array that grows by copying into a bigger block when full. | JavaScript arrays, Python lists | 6, 45 |
| Dynamic module | A NestJS module that is configured when it is imported. | `TypeOrmModule.forRoot({...})` | 23, 48 |
| Dynamic programming | Solving a problem by storing answers to overlapping sub-problems. | Fibonacci with a table | 7, 46 |
| Dynamic segment | A part of a Next.js route that matches a variable value. | `app/donors/[id]/page.tsx` | 17 |
| Dynamic typing | Types are checked while the program runs, not before. | Python, JavaScript | 4 |
| DynamoDB | AWS's managed key-value and document database. | `PK = USER#7, SK = ORDER#91` | 36 |

## E

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| E2E test | End-to-end test: drives the whole app like a real user. | Playwright logs in and books an appointment | 10, 24, 38 |
| EAFP | "Easier to ask forgiveness than permission": try first, catch the error. | `try: d[k] except KeyError:` | 41 |
| EARS | A simple template for writing clear requirements. | "When X, the system shall Y." | 61 |
| EAS | Expo Application Services: cloud builds and updates for Expo apps. | `eas build -p android` | 51 |
| ECMAScript | The official standard that JavaScript follows. | ES2024 | 14 |
| Edge runtime | A light JavaScript runtime that runs close to users on a CDN. | Vercel Edge Functions | 35, 51 |
| Edit distance | The fewest single-letter edits that turn one word into another. | "kitten" to "sitting" is 3 | 7, 46 |
| Egress | Data leaving a cloud network, which providers often charge for. | Downloading files from S3 | 35 |
| Elasticsearch | A search engine built on inverted indexes. | `GET /products/_search` | 37 |
| Electron | A framework for desktop apps built with web tech and Chromium. | VS Code | 51 |
| Element (Flutter) | The object that holds a widget's place in the live tree. | Created from each widget | 19 |
| Element (HTML) | One part of a page, made of a tag, attributes and content. | `<p>Hi</p>` in code | 11 |
| Eloquent | Laravel's ORM. | `User::where("active", true)->get()` | 60 |
| Embedded database | A database that runs inside your app process instead of a server. | SQLite | 36 |
| Embedding versus referencing | Storing related data inside a document or linking to it by ID. | Address inside user, or `orderIds` | 30 |
| Encapsulation | Keeping an object's data private and exposing safe methods. | `private balance` | 5 |
| Engine | The program that runs code, such as V8 for JavaScript or Flutter's engine. | V8, Impeller | 14, 19 |
| Engine.IO | The lower layer under Socket.IO that handles transports and heartbeats. | Long polling then upgrade | 25 |
| Enhanced enum | A Dart enum that can have fields and methods. | `enum Blood { aPos("A+"); ... }` | 18 |
| Entity | An object with its own identity, often stored as a database row. | `@Entity class Order` | 5, 20, 53 |
| Entity Framework Core | The main ORM for .NET. | `dotnet ef migrations add Init` | 56 |
| Enum | A type with a fixed set of named values. | `enum Status { Pending, Done }` | 4, 18, 58 |
| Environment | A separate place your app runs, such as dev, staging or production. | `environment: production` in Actions | 9, 34, 35 |
| Environment variable | A named value given to a process from outside its code. | `export PORT=3000` | 3, 8 |
| Ephemeral state | UI state that only one widget needs and that can be lost. | Is a dropdown open | 20 |
| ER diagram | A drawing of tables and how they relate. | `users 1---* orders` | 27 |
| Error boundary | A React component that catches render errors in its children. | `error.tsx` in Next.js | 16, 17 |
| Error wrapping | Adding context to an error while keeping the original. | `fmt.Errorf("load user: %w", err)` | 57 |
| ES module | The standard JavaScript module system with `import` and `export`. | `import fs from "node:fs";` | 8, 14, 22, 39, 47 |
| Escape analysis | The Go compiler deciding if a value can stay on the stack. | `go build -gcflags=-m` | 57 |
| ESR rule | MongoDB index order: equality fields, then sort, then range. | `{ status: 1, createdAt: -1, price: 1 }` | 30 |
| Eval | A test set and score used to check an AI system's answers. | 200 labelled scam messages | 38; Vol. 2: 6, 9 |
| Event | A named message that something happened. | `socket.emit("location", pos)` | 14, 25 |
| Event bubbling | An event moving up from the clicked element to its parents. | Click on button reaches `div` | 14 |
| Event delegation | One listener on a parent handles events for many children. | `list.addEventListener("click", ...)` | 14, 39 |
| Event loop | The loop that runs queued callbacks one at a time on a single thread. | Node.js, browser, Dart | 1, 4, 18, 22, 26, 39, 47 |
| EventEmitter | Node.js class for emitting and listening to named events. | `emitter.on("done", fn)` | 22 |
| Eventual consistency | Copies of data may differ for a short time but will match later. | A like count that updates after a second | 27, 36 |
| Exception | An error object that stops normal flow until it is caught. | `throw new Error("Not found")` | 4 |
| Exception filter | NestJS class that turns thrown errors into HTTP responses. | `@Catch(HttpException)` | 23, 24, 48 |
| `EXCLUDED` | The row you tried to insert, inside `ON CONFLICT DO UPDATE`. | `SET stock = EXCLUDED.stock` | 28 |
| Exec form | Writing a Dockerfile command as a JSON array so signals reach the app. | `CMD ["node", "dist/main.js"]` | 24, 33 |
| ExecutionContext | NestJS object that gives guards and interceptors access to the request. | `ctx.switchToHttp().getRequest()` | 23 |
| Exhaustiveness | The compiler checking that every case of a type is handled. | `switch` over a sealed class | 4, 15 |
| Exit code | A number a program returns; 0 means success. | `echo $?` | 3 |
| Expand and contract | Changing a schema in safe steps: add new, move data, then remove old. | Add `full_name`, backfill, drop `name` | 34, 35 |
| Expo | A toolkit that makes building React Native apps easier. | `npx create-expo-app` | 51 |
| Expression | Code that produces a value. | `a + b` | 4, 34 |
| Extension | An add-on that gives PostgreSQL new features. | `CREATE EXTENSION vector;` | 29 |
| Extension method | Adding methods to an existing type without changing its source. | `extension on String { ... }` | 18, 54 |

## F

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Facade | A Laravel class that gives a short static-looking way to call a service. | `Cache::get("key")` | 60 |
| Factory constructor | A Dart constructor that can return an existing or a sub-type object. | `factory User.fromJson(Map j)` | 5, 18, 42 |
| Fake | A working but simple stand-in used in tests. | An in-memory repository | 18, 38 |
| Fake timers | Test tools that let you move time forward by hand. | `vi.useFakeTimers()` | 10, 38 |
| Falsy | A value that counts as false in a condition. | `0`, `""`, `null` | 14 |
| Fan-out | Sending one message or write to many places. | A post copied to every follower's feed | 6 |
| Fast-forward merge | Moving a branch pointer forward when there is no divergence. | `git merge --ff-only` | 32 |
| FastAPI | A Python web framework that uses type hints for validation and docs. | `@app.get("/scan")` | 26 |
| Fastify | A fast Node.js web framework with schema-based validation. | `fastify.get("/", handler)` | 51 |
| FCM | Firebase Cloud Messaging: Google's push notification service. | Alerting donors in BloodBridge | 21, 25 |
| Feature flag | A switch that turns a feature on or off without a deploy. | `if (flags.newCheckout)` | 10, 32 |
| Feature-first structure | Organising folders by feature instead of by file type. | `features/auth/` | 20 |
| Fetch | Downloading new commits from a remote without changing your files. | `git fetch origin` | 32 |
| `fetch()` | The browser and Node.js function for HTTP requests. | `await fetch("/api/donors")` | 14 |
| Fiber | React's internal unit of work; in PHP, a pausable function. | React reconciler fiber | 16, 60 |
| Filter | Keeping only items or rows that match a condition. | `WHERE`, `.filter()` | 28, 30 |
| `final` / `const` | Dart keywords for a variable set once, and a value fixed at compile time. | `final now = DateTime.now();` | 18, 42 |
| Firebase | Google's set of app services: auth, database, messaging and more. | `flutterfire configure` | 21 |
| Firestore | Firebase's document database with live updates. | `collection("donors").snapshots()` | 21, 36 |
| First-class function | Functions can be stored in variables and passed around. | `const f = Math.max;` | 4 |
| Fixture | Prepared data or setup reused across tests. | `@pytest.fixture` | 26, 38 |
| Flaky test | A test that sometimes passes and sometimes fails with no code change. | Depends on real time | 10, 34, 38 |
| Flask | A small Python web framework. | `@app.route("/")` | 52 |
| Flavor | A build variant of a mobile app, such as dev or prod. | `flutter run --flavor dev` | 20, 21 |
| Flexbox | A CSS layout for arranging items in a row or column. | `display: flex;` | 12 |
| Floating point | The way computers store decimal numbers, with small rounding errors. | `0.1 + 0.2 !== 0.3` | 1 |
| Flow | Kotlin's async stream of values. | `flow { emit(1) }` | 54 |
| Flutter | Google's UI toolkit for building mobile, web and desktop apps from one Dart codebase. | `flutter create nox` | 19 |
| Force-with-lease | A safer force push that fails if someone else pushed first. | `git push --force-with-lease` | 32 |
| Foreground service | An Android service that keeps running with a visible notification. | Live GPS tracking in NOX | 21 |
| Foreign key | A column that points to a row in another table. | `donor_id REFERENCES donors(id)` | 27, 44 |
| Fork | Your own copy of someone else's repository. | Fork, then open a pull request | 32 |
| `FormData` | A browser and Dio object for sending form fields and files. | `FormData.fromMap({"file": ...})` | 20 |
| `forwardRef()` | A NestJS helper that breaks a circular dependency. | `@Inject(forwardRef(() => A))` | 23 |
| `fr` unit | A CSS Grid unit for a share of free space. | `grid-template-columns: 1fr 2fr;` | 12 |
| Freezed | A Dart code generator for immutable classes and unions. | `@freezed class User` | 18, 20 |
| Full-stack | Working on frontend, backend, database and deployment together. | Next.js + NestJS + PostgreSQL | 9 |
| Function | A named block of code that takes inputs and returns a result. | `function add(a, b) { return a + b; }` | 4 |
| Functional dependency | One column's value decides another's. | `postcode` decides `city` | 27 |
| Future | A value that will be ready later, in Dart and Rust. | `Future<User> load()` in code | 4, 18, 58 |

## G

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Garbage collector | Part of a runtime that frees memory no longer used. | V8, JVM, Dart VM | 1, 53 |
| Gateway (Socket.IO) | A NestJS class that handles WebSocket events. | `@WebSocketGateway()` | 25 |
| Generated column | A column whose value the database computes from other columns. | `GENERATED ALWAYS AS (price * qty) STORED` | 27 |
| Generator | A function that yields values one at a time; in Prisma, a schema output block. | `function* ids() { yield 1; }` | 14, 26, 31, 39, 41 |
| Generic | Code that works with many types through a type parameter. | `function first<T>(a: T[]): T` in code | 4, 15, 55 |
| Geohash | A short string that encodes a map area. | `tdr1y` | 6 |
| Getter / setter | Methods that read or change a field in a controlled way. | `get fullName()` | 5 |
| GGUF | A file format for running quantised LLMs locally. | `llama.cpp` loads `model.gguf` | 59; Vol. 2: 5, 9 |
| GHCR | GitHub Container Registry for Docker images. | `ghcr.io/willaye/api:1.2.0` | 34 |
| GIL | Python's global interpreter lock, which lets one thread run Python code at a time. | Use processes for CPU work | 26, 41 |
| GIN index | A PostgreSQL index for values that hold many items, such as JSONB or text search. | `CREATE INDEX ... USING gin (tags);` | 28, 29 |
| Git | A distributed version control system. | `git init` | 32 |
| Git bisect | A Git command that finds the commit that broke something by binary search. | `git bisect start` | 10, 32 |
| Git hook | A script Git runs at a set moment, such as before a commit. | Husky `pre-commit` | 32 |
| GitHub Actions | GitHub's built-in CI/CD service. | `.github/workflows/ci.yml` | 34 |
| `GITHUB_TOKEN` | A short-lived token GitHub gives each workflow run. | `permissions: contents: read` | 34 |
| Glob | A file name pattern with wildcards. | `src/**/*.ts` | 3 |
| Go | Google's simple compiled language for services and tools. | `go run .` | 57 |
| Golden test | A test that compares output with a saved reference file. | Flutter `matchesGoldenFile` | 21, 38 |
| Goroutine | A very light thread managed by the Go runtime. | `go handle(conn)` | 57 |
| Graceful shutdown | Finishing current requests and closing connections before exit. | Handle `SIGTERM` | 22, 24, 47 |
| Graph | Nodes joined by edges. | Roads between cities | 6, 45 |
| Graph database | A database built for nodes and relationships. | Neo4j | 37 |
| GraphQL | A query language where the client asks for exactly the fields it needs. | `query { user(id: 1) { name } }` | 51 |
| Greedy algorithm | Always taking the best-looking choice now. | Giving coin change | 7, 46 |
| Grid | A CSS layout of rows and columns. | `display: grid;` | 12 |
| `group` / `peer` | Tailwind classes that style an element based on a parent or sibling state. | `group-hover:underline` | 13 |
| GSI | Global secondary index in DynamoDB. | Query orders by status | 36 |
| Guard | NestJS class that decides if a request may reach a handler. | `@UseGuards(JwtAuthGuard)` | 23, 24, 48 |
| Guard clause | An early return that handles a bad case first. | `if (!user) return;` | 10 |
| Gunicorn | A Python WSGI server for production. | `gunicorn app:app -w 4` | 52 |

## H

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Hash function | A function that turns any input into a fixed-size value. | SHA-256 | 6, 45 |
| Hash map | A key-value structure with near O(1) lookups. | `new Map()`, Python `dict` | 6, 45 |
| Hashable | A Python object that can be used as a dict key. | Tuples, strings | 41 |
| `hashCode` | A number that represents an object for hash-based collections. | Override with `==` | 5 |
| Haversine formula | A formula for the distance between two points on a sphere. | Donors within 10 km | 6, 7 |
| `HAVING` | An SQL filter that runs after `GROUP BY`. | `HAVING COUNT(*) > 5` | 28, 43 |
| HEAD | Git's pointer to the commit you are on. | `git log HEAD~3` | 32 |
| Header | A name-value line sent with an HTTP request or response. | `Content-Type: application/json` | 2 |
| Header file | A C++ file of declarations included by other files. | `#include "user.h"` | 59 |
| Headless component | A UI component with behaviour but no styles. | Radix UI | 13 |
| Health check | A request that tells whether a service is alive and ready. | `GET /health` | 33 |
| Heap (data structure) | A tree where each parent is smaller (or larger) than its children. | Priority queue | 6, 45 |
| Heap (memory) | Memory for objects that live longer than one function call. | `new Object()` | 1 |
| Heartbeat | Regular ping and pong messages that check a connection is alive. | Socket.IO `pingInterval` | 25 |
| Helmet | Express middleware that sets security headers. | `app.use(helmet())` | 22, 24 |
| Heuristic | A rule of thumb that gives a good-enough answer fast. | Straight-line distance in A* | 7 |
| Hexadecimal | Base-16 numbers using 0–9 and A–F. | `#FF0000` | 1 |
| Higher-order function | A function that takes or returns another function. | `arr.map(fn)` | 4 |
| Hoisting | JavaScript moving declarations to the top of their scope before running. | Calling a function before it is declared | 4, 8, 14, 39 |
| Hono | A small, fast web framework that runs on many JavaScript runtimes. | `app.get("/", c => c.text("hi"))` | 51 |
| Hook (React) | A function that lets components use state and other React features. | `useState`, `useEffect` | 16, 49 |
| Hot partition | One partition getting far more traffic than the others. | All writes to today's date key | 36 |
| Hot reload | Updating running code without losing app state. | Press `r` in `flutter run` | 19 |
| HSTS | A header telling browsers to always use HTTPS for a site. | `Strict-Transport-Security: max-age=31536000` | 35 |
| HTML | HyperText Markup Language: the structure of web pages. | `<h1>Title</h1>` in code | 11 |
| HTTP | The protocol browsers and servers use to send requests and responses. | `GET /index.html HTTP/1.1` | 2 |
| HTTP method | The verb of an HTTP request. | `GET`, `POST`, `PUT`, `DELETE` | 2 |
| HttpOnly cookie | A cookie JavaScript cannot read, which protects it from XSS. | `Set-Cookie: rt=...; HttpOnly` | 14, 24 |
| HTTPS | HTTP sent over an encrypted TLS connection. | `https://pillpoint.pk` | 2 |
| Hugging Face Hub | A site that hosts open models, datasets and demos. | `from_pretrained("bert-base-uncased")` | 61 |
| Human-in-the-loop | A person approves or checks an AI's action before it happens. | Approve refunds over Rs 5,000 | 61; Vol. 2: 8 |
| Hydration | Attaching JavaScript to server-rendered HTML so it becomes interactive. | `hydrateRoot()` | 11, 16, 17, 49, 50 |
| Hydration mismatch | Server HTML and the first client render not matching. | Rendering `Date.now()` | 17, 50 |
| Hypertable | A TimescaleDB table split into time chunks. | `create_hypertable('readings', 'ts')` | 37 |
| Hypothesis | A testable guess about the cause of a bug or effect. | "The cache key is wrong" | 10; Vol. 2: 10 |

## I

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| IAM | Identity and access management: who may do what in a cloud account. | An AWS role that can only read one bucket | 35 |
| Idempotency key | A unique key that lets a server ignore repeated copies of the same request. | `Idempotency-Key: 8f1c...` | 25, 53, 58; Vol. 2: 8 |
| Idempotent | Running an operation many times has the same effect as once. | `PUT`, `DELETE` | 2, 9, 24, 28, 37, 48, 60 |
| IDOR | Insecure direct object reference: reading data by guessing an ID without an ownership check. | `GET /users/8/records` | 9, 24, 48 |
| Image (Docker) | A read-only package of an app and its files, used to start containers. | `node:22-alpine` | 33 |
| Image generation | AI that creates pictures from text prompts. | `gpt-image-1` | 61 |
| Immutable | A value that cannot change after it is created. | `Object.freeze(obj)` | 4 |
| Impedance mismatch | The gap between objects in code and tables in a database. | Nested objects versus joins | 31 |
| Impeller | Flutter's rendering engine. | Replaced Skia on iOS | 19 |
| Implicit animation | A Flutter widget that animates on its own when a value changes. | `AnimatedContainer` | 19 |
| In-degree | The number of edges coming into a node. | Used in topological sort | 7, 46 |
| Index (database) | A structure that makes finding rows fast. | `CREATE INDEX ON donors (blood_group);` | 27, 29, 44 |
| Index-only scan | A query answered from the index alone without reading the table. | Planner shows `Index Only Scan` | 29 |
| IndexedDB | A browser database for storing large structured data. | Offline cart | 14 |
| Inertia | A Laravel tool to build single-page apps with React or Vue and no separate API. | `Inertia::render("Dashboard")` | 60 |
| `infer` | A TypeScript keyword that captures a type inside a conditional type. | `T extends Promise<infer U> ? U : T` in code | 15, 40 |
| Inheritance | A class getting fields and methods from a parent class; in CSS, values from a parent element. | `class Admin extends User` | 5, 12 |
| InheritedWidget | A Flutter widget that shares data with widgets below it. | `Theme.of(context)` | 19 |
| Initialiser list | Code that sets fields before a constructor body runs. | `Point(x, y) : _x = x;` | 5, 18 |
| Injection token | A key used to register and look up a provider in DI. | `@Inject("CONFIG")` | 5, 23 |
| InnoDB | MySQL's default storage engine with transactions. | `ENGINE=InnoDB` | 29 |
| Integration test | A test that checks several parts working together. | API + test database | 10, 21, 38 |
| Interactive rebase | Editing, reordering or squashing commits by hand. | `git rebase -i HEAD~3` | 32 |
| Interceptor | Code that runs before and after a request or response. | Dio interceptor adds a token | 20, 23, 48 |
| Interface | A contract that lists methods a type must have. | `interface Repo { find(id: string) }` | 5, 15, 57 |
| Intersection type | A TypeScript type that has all members of two types. | `A & B` | 15 |
| `Intl` | The JavaScript API for formatting dates, numbers and currencies. | `new Intl.NumberFormat("ur-PK")` | 14 |
| Introspection | Reading an existing database to create a schema file. | `prisma db pull` | 31 |
| Inverted index | A map from each word to the documents that contain it. | Search engines | 37 |
| IP address | A number that identifies a device on a network. | `192.168.1.10` | 2 |
| Island | A small interactive part on an otherwise static page. | Astro `client:visible` | 50 |
| Isolate | A Dart thread of work with its own memory. | `Isolate.run(parseJson)` | 1, 18, 42 |
| Isolation level | How much one transaction can see of others running at the same time. | `SERIALIZABLE` | 29, 43, 44 |
| Iterable | Something you can loop over. | Arrays, strings, `Map` | 14, 39 |
| Iterator | An object that gives the next item each time you ask. | `it.next()` | 14, 59 |

## J

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Jank | Dropped frames that make an app stutter. | Heavy work on the UI thread | 19 |
| Java | A typed, compiled language that runs on the JVM. | `public static void main(String[] args)` | 53 |
| JavaScript | The language of web browsers, also used on servers through Node.js. | `console.log("hi")` | 14, 39 |
| JDK / JRE | The Java tools for building versus the parts needed only to run. | `javac` ships with the JDK | 53 |
| Jetpack Compose | Android's modern declarative UI toolkit in Kotlin. | `@Composable fun Screen()` | 54 |
| JIT compilation | Just-in-time compilation: turning code into machine code while it runs. | V8, JVM, Dart in debug mode | 1, 18, 42, 53, 56, 60 |
| Job (CI) | A group of steps that run on one runner. | `jobs: test:` | 34 |
| Job queue | A list of background tasks that workers take and run. | BullMQ with Redis | 24, 60 |
| Join | Combining rows from two tables using a related column. | `JOIN donors d ON d.id = r.donor_id` | 28, 43 |
| Join table | A table that links two tables in a many-to-many relationship. | `student_courses` | 27, 31 |
| JPA / Hibernate | Java's standard ORM API and its most used implementation. | `@Entity`, `@Id` | 53 |
| JSON | JavaScript Object Notation: a text format for data. | `{"id": 1}` | 2 |
| JSON Schema | A standard way to describe the shape of JSON data. | `{"type": "object", "required": ["id"]}` | 51; Vol. 2: 6 |
| JSON-LD | Structured data in a script tag that tells search engines what a page is about. | `"@type": "Product"` | 11, 17 |
| JSONB | PostgreSQL's binary JSON column type with indexing. | `data->>'city'` | 28 |
| JSX | HTML-like syntax inside JavaScript for React components. | `return <h1>Hi</h1>;` in code | 11, 16 |
| JVM | Java Virtual Machine: runs Java and Kotlin bytecode. | `java -jar app.jar` | 53, 54 |
| JWT | JSON Web Token: a signed token that holds claims about a user. | `header.payload.signature` | 2, 24, 26 |

## K

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Kafka | A distributed log for streaming events between services. | Topic `orders` | 37 |
| Kaggle | A site with datasets, notebooks and machine learning competitions. | Free GPU notebooks | 61 |
| Keep-alive timeout | How long a server keeps an idle connection open. | `server.keepAliveTimeout = 65000` | 24 |
| Kernel (OS) | The core of an operating system that manages hardware and processes. | Linux kernel | 1 |
| Kestrel | The web server built into ASP.NET Core. | `dotnet run` starts Kestrel | 56 |
| Key (React, Flutter) | A stable ID that helps the framework match list items between renders. | `key={donor.id}` | 16, 19 |
| Key pair | A matching public and private key used for SSH or signing. | `ssh-keygen -t ed25519` | 3 |
| Key-value store | A database that stores values under unique keys. | Redis, DynamoDB | 36 |
| Keyset pagination | Paging by "after this ID" instead of skipping rows. | `WHERE id > $last ORDER BY id LIMIT 20` | 28, 43 |
| Keystore | The file that holds the key used to sign an Android app. | `upload-keystore.jks` | 21 |
| KMP | Kotlin Multiplatform: sharing Kotlin code across Android, iOS and more. | `commonMain` | 54 |
| Kotlin | A modern JVM language and Android's main language. | `fun main() = println("hi")` | 54 |
| Ktor | A Kotlin framework for servers and HTTP clients. | `routing { get("/") { ... } }` | 54 |
| Kubernetes | A system that runs and scales containers across many machines. | `kubectl apply -f deploy.yaml` | 33 |

## L

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Landmark | An HTML region screen readers can jump to. | `main`, `nav`, `header` | 11 |
| Laravel | A full PHP web framework. | `php artisan serve` | 60 |
| `late` | A Dart keyword for a non-null variable set after declaration. | `late final String token;` | 18, 42 |
| Latency | The time a request takes. | 120 ms round trip | 2, 9 |
| `LATERAL` | An SQL join where the right side can use columns from the left side. | Top 3 orders per user | 28, 43 |
| Layer (Docker) | One cached step of an image. | Each `RUN` creates a layer | 33 |
| Layered architecture | Code split into layers such as controller, service and repository. | NestJS app | 9 |
| Layout (Next.js) | Shared UI that wraps pages and stays mounted between them. | `app/layout.tsx` | 17 |
| Layout thrashing | Reading and writing layout in a loop so the browser recalculates many times. | `offsetHeight` inside a loop | 12 |
| Lazy loading | Loading images or code only when they are needed. | `loading="lazy"` | 11 |
| Least privilege | Giving each user or service only the access it needs. | A read-only database role | 29; Vol. 2: 6 |
| Let's Encrypt | A free certificate authority for TLS certificates. | `certbot --nginx` | 35 |
| Lexical scope | A function sees variables from where it was written. | Inner function reads outer `x` | 14 |
| `libuv` | The C library that gives Node.js its event loop and thread pool. | File I/O runs on libuv threads | 22, 47 |
| Lifecycle | The stages from creation to removal of an object or widget. | `initState`, `dispose` | 19 |
| Lifecycle hook | A method a framework calls at a set stage. | `onModuleInit()` | 8, 23 |
| Lifespan | Startup and shutdown code for a FastAPI app. | `@asynccontextmanager async def lifespan(app)` | 26; Vol. 2: 3 |
| Lifetime (Rust) | How long a reference is valid. | `fn f<'a>(x: &'a str)` in code | 58 |
| Lifting state up | Moving state to a shared parent so siblings can use it. | Parent holds `selectedId` | 16 |
| Linear search | Checking items one by one. | `arr.indexOf(x)` | 7 |
| Linked list | Nodes that each point to the next node. | `{ value, next }` | 6, 45 |
| Linker | The tool that joins compiled files into one program. | `ld` | 59 |
| LINQ | C# query syntax for collections and databases. | `users.Where(u => u.Active)` | 56 |
| Linter | A tool that warns about bugs and style problems. | ESLint, `dart analyze` | 8, 18 |
| Linux | A free, open-source operating system kernel used on most servers. | Ubuntu | 3 |
| `LISTEN` / `NOTIFY` | PostgreSQL's built-in publish and subscribe messages. | `NOTIFY orders, '42'` | 29 |
| Literal type | A type that allows only one exact value. | `"admin"` | 15 |
| Liveness / readiness | Health checks for "is it alive" and "can it take traffic". | `/health/live`, `/health/ready` | 9, 24, 48 |
| Livewire | A Laravel tool for interactive pages written in PHP. | `wire:model="search"` | 60 |
| Load balancer | A server that spreads traffic over several app servers. | Nginx upstream | 9 |
| Load factor | How full a hash table is. | 0.75 triggers a resize | 6, 45 |
| Locator | A Playwright handle for finding an element on the page. | `page.getByRole("button")` | 38 |
| Lock file | A file that records exact installed versions. | `package-lock.json`, `pubspec.lock` | 3, 8 |
| Log level | How serious a log message is. | `debug`, `info`, `warn`, `error` | 10 |
| Logarithm | How many times you divide by a base to reach 1. | log₂ 8 = 3 | 7 |
| Long polling | The client asks and the server holds the request until there is news. | Socket.IO fallback | 25 |
| Long task | JavaScript work that blocks the main thread for over 50 ms. | Slow click response | 14 |
| Loop invariant | A statement that is true before and after each loop pass. | Used to prove algorithms correct | 7 |
| Lost update | One write silently overwrites another made at the same time. | Two clerks edit stock | 44 |
| LRU cache | A cache that removes the least recently used item first. | `@lru_cache(maxsize=128)` | 6, 45 |
| LTS | Long-term support: a release that gets fixes for years. | Node.js 22 LTS | 22, 53, 56 |
| Lua script | A small script Redis runs as one atomic step. | `EVAL "..." 1 key` | 36 |

## M

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Magic number | A raw number in code with no name explaining it. | Use `COOLDOWN_DAYS = 90` instead of `90` | 10 |
| Main actor | The Swift actor that runs on the main UI thread. | `@MainActor class ViewModel` | 55 |
| Main axis / cross axis | The direction a flex layout runs and the direction across it. | `justify-content` versus `align-items` | 12, 19 |
| `manage.py` | Django's command-line helper for a project. | `python manage.py migrate` | 52 |
| Managed database | A database the cloud provider runs, patches and backs up for you. | Neon, AWS RDS | 35 |
| Mapped type | A TypeScript type built by looping over another type's keys. | `{ [K in keyof T]?: T[K] }` | 15, 40 |
| Margin collapsing | Vertical margins of blocks joining into one margin. | Two 20 px margins give 20 px | 12 |
| Mass assignment | Letting a client set fields it should not, like `role`. | Use a whitelist DTO | 23, 48, 60 |
| Materialized view | A saved query result stored like a table and refreshed when needed. | `REFRESH MATERIALIZED VIEW daily_sales;` | 28 |
| Matrix (CI) | Running one job many times with different settings. | `node: [20, 22]` | 34 |
| MAUI | .NET's framework for cross-platform mobile and desktop apps. | `dotnet new maui` | 56 |
| Maven Central | The main public store of Java libraries. | `org.springframework.boot` | 53 |
| MCP | Model Context Protocol: a standard way to connect AI apps to tools and data. | An MCP server for GitHub | 61; Vol. 2: 8 |
| Media query | CSS that applies only at certain screen sizes or settings. | `@media (min-width: 768px)` | 12 |
| Memoisation | Saving results of a function so the same input is not computed twice. | `useMemo`, `@cache` | 7, 16, 46 |
| Memory leak | Memory that is never freed because something still points to it. | A listener never removed | 1 |
| Merge | Joining the history of two branches. | `git merge feature/login` | 32 |
| Merge conflict | Git cannot merge on its own because both sides changed the same lines. | `<<<<<<< HEAD` markers in code | 32 |
| Merge queue | GitHub feature that tests pull requests in order before merging. | Required on busy repos | 34 |
| MergeTree | ClickHouse's main table engine for sorted column data. | `ENGINE = MergeTree ORDER BY ts` | 37 |
| Meta-framework | A framework built on a UI library that adds routing, rendering and builds. | Next.js, Nuxt, SvelteKit | 50 |
| Metadata | Data about data. | Chunk source and page number | 23; Vol. 2: 7 |
| Metadata API | The Next.js way to set titles and social tags. | `export const metadata = { title: "Pillpoint" }` | 17 |
| Method | A function that belongs to a class or object. | `user.save()` | 5 |
| Method channel | Flutter's bridge for calling native Android or iOS code. | `MethodChannel("battery")` | 21 |
| Microservices | An app split into many small services that deploy on their own. | Orders, payments, notifications | 9 |
| Microtask | A small job that runs right after the current task, before timers. | Promise callbacks | 4, 14, 22, 39 |
| Middleware | Code that runs between a request arriving and the handler. | `app.use(cors())` | 22, 23, 26, 47, 52, 56 |
| Migration | A versioned script that changes the database schema. | `prisma migrate dev --name add_city` | 31, 52, 56, 60 |
| Minimal API | ASP.NET Core style with routes defined in a few lines. | `app.MapGet("/", () => "hi");` | 56 |
| Mixin | A way to reuse methods in several classes without inheritance. | `class Bird with Flyer` | 5, 18, 42 |
| Mobile first | Designing for small screens first, then adding styles for bigger ones. | `md:` prefixes in Tailwind | 12, 13 |
| Mock | A fake object that records how it was called. | `jest.fn()` | 10, 24, 38 |
| Model | A trained function that makes predictions; in web apps, a class for a data table. | `model.fit(X, y)`, `class Post(models.Model)` | 31, 52; Vol. 2: 2, 3 |
| Model card | A document that describes what a model does, its data and its limits. | Hugging Face `README.md` | 61; Vol. 2: 3, 9 |
| Modifier | Tailwind prefix for a state or screen size; SwiftUI method that changes a view. | `hover:bg-red-600`, `.padding()` | 13, 55 |
| Modular monolith | One deployable app split into clean, separate modules. | NestJS modules per feature | 9 |
| Module | A file or unit of code with its own scope and exports. | `@Module({ providers: [...] })` | 4, 23, 48, 57, 59 |
| Module resolution | How a tool finds the file behind an import. | `"moduleResolution": "bundler"` | 8 |
| MongoDB | A popular document database. | `db.donors.find({ city: "Lahore" })` | 30 |
| Mongoose | A Node.js library for MongoDB schemas and models. | `new Schema({ name: String })` | 30 |
| Monolith | One app that holds all features and deploys as one unit. | A single NestJS API | 9 |
| Monomorphisation | Rust making a separate copy of generic code for each type used. | `Vec<i32>` and `Vec<String>` in code | 58 |
| Monorepo | One repository holding several apps and packages. | `apps/web`, `apps/api` | 8 |
| Move semantics | Transferring ownership of resources instead of copying them. | `std::move(v)`, Rust moves | 58, 59 |
| MRO | Method resolution order: how Python picks which parent method to call. | `Class.__mro__` | 41 |
| Multer | Express middleware for file uploads. | `upload.single("avatar")` | 24 |
| Multi-stage build | A Dockerfile with a build stage and a smaller run stage. | `FROM node AS build` | 24, 33 |
| Multikey index | A MongoDB index on an array field. | Index on `tags` | 30 |
| Mutation testing | Changing code on purpose to see if tests catch it. | Stryker | 38 |
| Mutex | A lock that lets one thread at a time use shared data. | `sync.Mutex` | 57 |
| MVCC | Multi-version concurrency control: readers see a snapshot while writers make new versions. | PostgreSQL rows | 29, 44 |
| MVVM | Model, view, view-model: a UI pattern that keeps logic out of the view. | Android `ViewModel` | 5, 54 |
| MySQL | A popular open-source relational database. | `mysql -u root -p` | 29 |

## N

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| N+1 problem | One query for a list, then one more query per item. | Fixed with a join or `include` | 29, 31, 44, 52, 60 |
| n8n | An open-source tool for building workflow automations. | Email to Slack on new order | 61 |
| Named parameter | A parameter passed by name instead of position. | `Text("hi", style: s)` | 18 |
| Namespace | A named area that keeps names from clashing. | Socket.IO `/admin`, C++ `std` | 13, 25, 33 |
| Narrowing | TypeScript working out a more exact type after a check. | `if (typeof x === "string")` | 15, 40 |
| NAT | Network address translation: many devices share one public IP. | Home router | 2 |
| Natural key | A key that comes from real data. | CNIC number | 27 |
| Neo4j | A popular graph database. | `MATCH (u:User)` | 37 |
| Nested write | Creating or updating related records in one Prisma call. | `create: { posts: { create: [...] } }` | 31 |
| NestJS | A structured Node.js framework with modules, decorators and DI. | `nest new api` | 23, 24, 48 |
| `never` | The TypeScript type for values that can never happen. | Exhaustive `switch` check | 15, 40 |
| `next()` | The function that passes control to the next Express middleware. | `next(err)` | 22 |
| Next.js | A React framework with routing, server rendering and APIs. | `npx create-next-app@latest` | 17, 49 |
| `NEXT_PUBLIC_` | A prefix that exposes an environment variable to browser code. | `NEXT_PUBLIC_MAPS_KEY` | 17 |
| Nginx | A fast web server and reverse proxy. | `proxy_pass http://localhost:3000;` | 35 |
| Nit | A small, optional review comment. | "nit: rename `x` to `count`" | 10 |
| Node (graph, tree, DOM) | One item in a linked structure. | A tree node with children | 6, 11 |
| Node.js | A JavaScript runtime for servers built on V8. | `node server.js` | 22, 47 |
| Non-blocking I/O | Starting input or output and doing other work while it finishes. | `fs.readFile(path, cb)` | 22 |
| Normalisation (database) | Organising tables to remove repeated data. | 3NF | 27, 44 |
| NoSQL | Databases that do not use the classic table and SQL model. | MongoDB, Redis | 27, 30, 36 |
| NoSQL injection | Attacking a NoSQL query by sending operators as input. | `{ "$ne": null }` as a password | 30 |
| Notification channel | An Android setting group for notifications. | "Urgent blood requests" | 21 |
| Notifier | A Riverpod class that holds state and methods to change it. | `class CartNotifier extends Notifier` | 20 |
| `npm ci` | Clean install of exact versions from the lock file. | Used in CI | 8 |
| NuGet | The .NET package manager. | `dotnet add package Serilog` | 56 |
| `NULL` | SQL's marker for a missing or unknown value. | `WHERE phone IS NULL` | 27, 28 |
| Null safety | A type system that stops you using a value that might be null. | `String?` in Dart and Kotlin | 4, 18, 42, 54 |
| Nullable reference types | C# warnings that track which references may be null. | `string? name` | 56 |
| Nuxt | A Vue meta-framework with routing and server rendering. | `npx nuxi init app` | 50 |

## O

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| OAuth2 password flow | Logging in by sending username and password to get a token. | FastAPI `OAuth2PasswordBearer` | 26 |
| Obfuscation | Making compiled code hard to read. | `flutter build apk --obfuscate` | 21 |
| Object | A bundle of data and behaviour; an instance of a class. | `const user = new User()` | 5 |
| Object storage | Cloud storage for files reached by URL. | S3, Cloudflare R2 | 9, 35 |
| ObjectId | MongoDB's default 12-byte ID. | `ObjectId("65a...")` | 30 |
| Observability | Seeing inside a running system through logs, metrics and traces. | Grafana dashboards | 9, 35 |
| OCI | Open Container Initiative: the standard image format. | Docker images are OCI images | 33 |
| OIDC | OpenID Connect: login on top of OAuth; lets CI get cloud access without stored keys. | `id-token: write` | 34 |
| OKLCH | A CSS colour format that matches how people see brightness. | `oklch(0.6 0.2 25)` | 12 |
| Ollama | A tool for running open LLMs on your own computer. | `ollama run llama3.2` | 61; Vol. 2: 5 |
| OLTP / OLAP | Many small transactions versus big analytic queries. | Orders table versus sales reports | 27, 37 |
| `ON DELETE` | What happens to child rows when a parent row is deleted. | `ON DELETE CASCADE` | 27, 31 |
| Open Graph | Meta tags that control link previews on social apps. | `og:image` | 11, 17 |
| OpenAI-compatible API | An API that copies OpenAI's request format so the same SDK works. | Ollama, Groq | 61; Vol. 2: 6 |
| OpenAPI | A standard file that describes a REST API. | Swagger UI at `/docs` | 10, 23, 26 |
| Oplog | MongoDB's log of writes used for replication. | Read by change streams | 30 |
| Optimistic locking | Detecting clashes with a version number instead of locking first. | `WHERE version = 3` | 31, 44, 53 |
| Optimistic update | Changing the UI before the server confirms. | Like count goes up at once | 16 |
| Option / flag | A setting passed to a command. | `ls -la` | 3 |
| `Option<T>` | Rust's type for a value that may be missing. | `Some(5)` or `None` | 58 |
| Optional | A type that may hold a value or nothing. | Swift `String?`, Java `Optional` | 53, 55 |
| Origin | The scheme, host and port of a URL. | `https://pillpoint.pk:443` | 2 |
| ORM | Object-relational mapper: work with database rows as objects. | Prisma, Django ORM | 31, 52, 53, 56, 60 |
| OTA update | Sending new JavaScript to a mobile app without a store release. | `eas update` | 51 |
| Outbox pattern | Saving events in the same transaction as data, then sending them later. | `outbox` table | 20, 25, 27, 36, 37 |
| Overflow | A number too big for its type wrapping or failing. | 255 + 1 in a byte | 1 |
| Overload | Several functions with one name and different parameters. | `print(int)`, `print(String)` | 5 |
| Override | A subclass replacing a parent's method. | `@override Widget build(...)` | 5, 20 |
| OWASP Top 10 | A list of the most common web app security risks. | Broken access control is #1 | 9 |
| Ownership | Rust's rule that each value has one owner that frees it. | `let b = a;` moves `a` | 58 |

## P

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| P95 / P99 | The time under which 95% or 99% of requests finish. | P99 = 800 ms | 9, 24, 38 |
| PaaS | Platform as a service: you push code and the provider runs it. | Render, Railway | 35 |
| Package manager | A tool that installs and updates software or libraries. | `apt`, `npm`, `pip` | 3, 8 |
| `package.json` | The file that describes a Node.js project and its dependencies. | `"scripts": { "dev": "next dev" }` | 8 |
| Packet | A small chunk of data sent across a network. | TCP segment | 2 |
| Page (block) | The fixed-size unit a database reads from disk. | 8 KB in PostgreSQL | 29 |
| Pages Router | The older Next.js router based on the `pages/` folder. | `pages/index.tsx` | 17 |
| Parallel route | A Next.js layout slot that shows several pages at once. | `@modal` folder | 17 |
| Parameter / argument | The name in a function definition versus the value passed in. | `f(x)` versus `f(5)` | 4 |
| Parameterised query | SQL with placeholders so user input is never run as code. | `WHERE id = $1` | 22, 28, 43, 47 |
| Parquet | A compressed column file format for analytics. | `df.to_parquet("a.parquet")` | 37; Vol. 2: 10 |
| Partial index | An index on only the rows that match a condition. | `WHERE deleted_at IS NULL` | 27, 29, 44 |
| Partial prerendering | Serving a static page shell at once and streaming dynamic parts. | Next.js PPR | 17, 49 |
| Partition key | The key that decides which server stores a row. | `rider_id` in Cassandra | 36 |
| Partitioning | Splitting one big table into smaller ones. | Monthly partitions | 29 |
| Path | The location of a file or folder. | `/home/willaye/projects` | 1, 3 |
| Path alias | A short import name for a folder. | `@/components/Button` | 8 |
| Path operation | A FastAPI route function. | `@app.post("/scan")` | 26 |
| Pattern matching | Checking a value's shape and pulling out parts in one step. | `switch (shape) { case Circle(r): ... }` | 4, 18, 42, 53, 56 |
| Peer dependency | A package a library expects the app to install. | React for a UI library | 8 |
| Permissions (Unix) | Read, write and run rights for owner, group and others. | `chmod 755 run.sh` | 3 |
| Pessimistic locking | Locking a row before changing it. | `SELECT ... FOR UPDATE` | 53 |
| `pg_stat_statements` | A PostgreSQL extension that tracks slow queries. | Sort by `total_exec_time` | 29 |
| PgBouncer | A connection pooler for PostgreSQL. | `pool_mode = transaction` | 29 |
| Phantom dependency | Using a package you never listed because another package installed it. | pnpm blocks it | 8 |
| PHP | A server-side scripting language for the web. | `<?php echo "hi";` in code | 60 |
| PID | The number that identifies a running process. | `kill 4821` | 1, 3 |
| PID 1 | The first process in a container, which must handle signals. | `tini` or `--init` | 33 |
| Pinia | Vue's official state store. | `defineStore("cart", ...)` | 50 |
| Pipe (NestJS) | A class that validates or transforms input before the handler. | `ParseIntPipe` | 23, 48 |
| Pipe (shell) | Sending one command's output into another. | `ps aux \| grep node` | 3 |
| Pipeline | A chain of steps where each output feeds the next. | scikit-learn `Pipeline`, CI pipeline | 22, 34; Vol. 2: 3 |
| PITR | Point-in-time recovery: restoring a database to any moment. | Restore to 10:41 | 29, 35, 44 |
| Pivot | The element used to split data in quicksort. | Last item | 7 |
| Play App Signing | Google Play keeps your app signing key for you. | Upload key versus app key | 21 |
| PM2 | A process manager that restarts and clusters Node.js apps. | `pm2 start dist/main.js` | 22, 35 |
| Pod | The smallest unit Kubernetes runs; one or more containers. | `kubectl get pods` | 33 |
| Polyfill | Code that adds a missing feature to older browsers. | `core-js` | 14 |
| Polyglot persistence | Using different databases for different jobs in one system. | PostgreSQL + Redis + Elasticsearch | 36, 37 |
| Polyline | A list of points drawn as a line on a map. | Rider route | 21 |
| Polymorphism | One interface, many forms that behave differently. | `shape.area()` on any shape | 5 |
| Port | A number that picks which program on a machine gets the traffic. | 443 for HTTPS | 2 |
| Port publishing | Mapping a host port to a container port. | `-p 8080:3000` | 33 |
| PostCSS | A tool that transforms CSS with plugins. | `@tailwindcss/postcss` | 13 |
| PostGIS | A PostgreSQL extension for maps and locations. | `ST_DWithin(geom, point, 10000)` | 29 |
| PostgreSQL | A powerful open-source relational database. | `psql -d nox` | 28, 29 |
| Prefix sum | An array where each item is the sum of all items before it. | Range sums in O(1) | 7, 46 |
| Preflight (CORS) | An `OPTIONS` request the browser sends before some cross-origin calls. | `Access-Control-Allow-Methods` | 2, 24 |
| Preflight (Tailwind) | Tailwind's base CSS reset. | `@import "tailwindcss";` | 13 |
| Presence | Showing which users are online right now. | Green dot next to a rider | 25 |
| Presigned URL | A short-lived link that allows one upload or download. | S3 `PutObject` URL | 9, 24, 35 |
| Preview deployment | A temporary deploy for each pull request. | Vercel preview link | 17, 34, 35 |
| Primary key | The column that uniquely identifies each row. | `id SERIAL PRIMARY KEY` | 27, 44 |
| Primitive | A basic built-in value type. | `number`, `string`, `boolean` | 4, 14, 39 |
| Priority queue | A queue that always gives the highest-priority item next. | Dijkstra's frontier | 6, 45 |
| Prisma | A TypeScript ORM with a schema file and a typed client. | `npx prisma migrate dev` | 31 |
| Prisma schema | The file that defines models, relations and the database. | `schema.prisma` | 31 |
| ProblemDetails | A standard JSON error format for HTTP APIs (RFC 9457). | `{ "title": "Not Found", "status": 404 }` | 53, 56 |
| Process | A running program with its own memory. | `ps aux` | 1 |
| Profile | A named set of settings for an environment. | Spring `application-prod.yml` | 33, 53 |
| Profile mode | A Flutter build mode for measuring performance. | `flutter run --profile` | 19, 21 |
| Progressive enhancement | Building a page that works without JavaScript, then adding it. | Form posts work with JS off | 11, 17 |
| Projection | Picking which fields a query returns. | `find({}, { name: 1 })` | 30 |
| Promise | A JavaScript object for a value that arrives later. | `fetch(url).then(r => r.json())` | 4, 14, 39 |
| Prompt | The text you give an LLM; in a shell, the text before your cursor. | "Summarise this in Urdu." | 3; Vol. 2: 6 |
| Prop drilling | Passing props through many layers that do not use them. | Fixed with context | 16 |
| Property-based test | A test that checks a rule with many random inputs. | `fast-check`, Hypothesis | 38 |
| Props | Inputs passed into a React component. | `<Card title="Hi" />` | 16 |
| Protocol | A set of rules for communication; in Swift and Python, an interface. | HTTP; `protocol Drawable` | 2, 41, 55 |
| Prototype chain | How JavaScript objects look up properties on their parent objects. | `obj.__proto__` | 14, 39 |
| Provider | A class NestJS can inject; in Riverpod, an object that exposes state. | `@Injectable()`, `final p = Provider(...)` | 20, 23, 48 |
| Provisioning profile | An Apple file that lets an app run on devices. | Needed for TestFlight | 21, 55 |
| Proxy (Next.js) | The file that runs before routes to redirect or rewrite requests. | `proxy.ts` | 17, 49 |
| `psql` | The PostgreSQL command-line client. | `psql -U postgres` | 28 |
| `pub.dev` | The package site for Dart and Flutter. | `flutter pub add dio` | 18 |
| Pub/sub | Publishers send messages to a channel and all subscribers get them. | Redis `PUBLISH alerts` | 36 |
| `pubspec.yaml` | The Dart project file for name, version and dependencies. | `dependencies: dio: ^5.0.0` | 8, 18 |
| Pull request | A request to merge your branch, with review and checks. | `gh pr create` | 10, 32 |
| Push protection | GitHub blocking pushes that contain secrets. | Stops an AWS key leak | 34 |
| Pydantic model | A Python class that validates data with type hints. | `class Scan(BaseModel): text: str` | 26, 41 |
| `pyproject.toml` | The modern Python project config file. | `[project] name = "scamshield"` | 8, 26 |

## Q

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Q objects | Django objects for building `OR` and `NOT` filters. | `Q(city="Lahore") \| Q(city="Karachi")` | 52 |
| Quadtree | A tree that splits a map area into four parts again and again. | Nearby rider lookup | 6 |
| Query builder | A library for building SQL with code instead of strings. | Drizzle, Knex | 31, 51 |
| Query key | The cache key for a TanStack Query request. | `["donors", city]` | 16 |
| Query planner | The database part that picks how to run a query. | `EXPLAIN ANALYZE` | 28, 29, 43 |
| QuerySet | A lazy Django list of database rows. | `Post.objects.filter(...)` | 52 |
| Queue | A first-in, first-out list. | Print jobs | 6, 9, 45 |

## R

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Raft | A consensus algorithm that keeps replicas agreeing on one log. | etcd, CockroachDB | 37 |
| RAII | Tying a resource's life to an object so it is freed when the object goes away. | `std::lock_guard` | 58, 59 |
| RAM | Fast, temporary working memory. | 16 GB RAM | 1 |
| Rate limiting | Capping how many requests a client can make in a time window. | 100 requests per minute | 9, 22, 24; Vol. 2: 6 |
| RBAC | Role-based access control: permissions given by role. | `@Roles("admin")` | 9, 24 |
| React | A JavaScript library for building UIs from components. | `useState(0)` | 16, 49 |
| React Native | A framework for native mobile apps written in React. | `<View>` in code | 51 |
| Read replica | A read-only copy of a database that takes read traffic. | Reports run on the replica | 9, 29 |
| Real-time | Updates reach users almost at once. | Live rider location | 25 |
| Rebase | Replaying your commits on top of another branch. | `git rebase main` | 32 |
| Recomposition | Jetpack Compose re-running a composable when its state changes. | Text updates on click | 54 |
| Reconciliation | React comparing the new tree with the old one to update the DOM. | Uses keys | 16, 49 |
| Record | An immutable data type with fields; in Dart, an unnamed tuple-like value. | `record User(String name)`, `(1, "a")` | 4, 18, 42, 53, 56 |
| Recursion | A function that calls itself. | `factorial(n - 1)` | 4, 7 |
| Recursive CTE | A CTE that refers to itself to walk trees or graphs. | `WITH RECURSIVE tree AS (...)` | 28 |
| Red-black tree | A self-balancing binary search tree. | Java `TreeMap` | 6, 45 |
| Redirect | Sending the user to another URL. | `redirect("/login")` | 17, 20 |
| Redirection (shell) | Sending command output to a file or reading from one. | `npm test > out.txt 2>&1` | 3 |
| Redis | An in-memory key-value store used for caching, queues and pub/sub. | `SET otp:42 1234 EX 300` | 36 |
| ReDoS | A slow regular expression that attackers can use to freeze a server. | `(a+)+$` | 14, 39 |
| Reducer | A function that takes state and an action and returns new state. | `useReducer(reducer, init)` | 16 |
| Ref | A React box that keeps a value without re-rendering; in Git, a name for a commit. | `useRef(null)`, `refs/heads/main` | 16, 32, 50 |
| Refactoring | Changing code structure without changing what it does. | Extract a function | 10 |
| Reference | A value that points to an object in memory. | Two variables, one object | 1, 59 |
| Reference type | A type copied by reference, so copies share one object. | Swift `class` | 55, 56 |
| Referential integrity | Every foreign key points to a row that exists. | Cannot add order for missing user | 27 |
| Reflog | Git's log of where HEAD has been, used to recover lost commits. | `git reflog` | 32 |
| Reflow | The browser recalculating layout after a change. | Changing width | 12 |
| Refresh token | A long-lived token used to get new access tokens. | Rotated on each use | 9, 20, 24, 48 |
| Registry | A server that stores container images or packages. | Docker Hub, npm | 33 |
| Regression | A bug where old features break; also predicting a number. | House price model | 10, 38; Vol. 2: 3 |
| Relation (Prisma) | A link between two Prisma models. | `posts Post[]` | 31 |
| Relational model | Data stored in tables linked by keys. | PostgreSQL | 27 |
| `rem` / `em` | CSS sizes relative to the root font or the parent font. | `1.5rem` | 12 |
| Remote | Another copy of the repository, usually on GitHub. | `origin` | 32 |
| Render | React calling components to work out what the UI should be. | Runs after state changes | 16 |
| Render object | Flutter's object that does layout and painting. | `RenderBox` | 19 |
| Render-blocking | A resource the browser must load before it can show the page. | CSS in `head` | 11 |
| REPL | An interactive prompt that runs code line by line. | `node`, `python` | 22 |
| Replica set | A group of MongoDB servers that hold the same data. | One primary, two secondaries | 30 |
| Replication lag | How far a replica is behind the primary. | 2 seconds behind | 29 |
| Repository | A Git project; also a class that hides data access. | `DonorRepository` | 5, 20, 32 |
| Resource hint | A tag that tells the browser to fetch or connect early. | `rel="preconnect"` | 11 |
| Response model | A FastAPI model that shapes and filters what an endpoint returns. | `response_model=UserOut` | 26 |
| REST | An API style using URLs for resources and HTTP methods for actions. | `GET /donors/7` | 2 |
| `Result<T, E>` | Rust's type for success or error. | `Ok(5)` or `Err(e)` | 58 |
| Retainer | A monthly fee for ongoing work with a client. | Rs 50,000 a month for support | 10, 61 |
| `RETURNING` | An SQL clause that gives back rows that were written. | `INSERT ... RETURNING id` | 28 |
| Revalidation | Refreshing cached data in Next.js. | `revalidateTag("donors")` | 17 |
| Reverse proxy | A server in front of your app that forwards requests to it. | Nginx | 35 |
| Revert | A new commit that undoes an old one. | `git revert a1b2c3` | 32 |
| Role (database) | A database user or group with permissions. | `CREATE ROLE app_read;` | 28 |
| Room (Socket.IO) | A named group of sockets you can send to together. | `socket.join("city:lahore")` | 25 |
| Root / sudo | The all-powerful Linux user and the command to act as it. | `sudo apt update` | 3 |
| Route handler | A Next.js file that answers HTTP requests. | `app/api/donors/route.ts` | 17, 49 |
| Route parameter | A variable part of a URL path. | `/donors/:id` | 22 |
| Router | Code that matches URLs to handlers or screens. | Express Router, GoRouter | 2, 20, 22, 47 |
| Row-level security | Database rules that limit which rows each user can see. | `CREATE POLICY ...` | 27, 29 |
| RPO / RTO | How much data you can lose, and how long recovery may take. | RPO 5 min, RTO 1 hour | 9, 29, 35 |
| Rubber duck debugging | Explaining your code out loud to find the bug. | Talk to a toy duck | 10 |
| Runner | The machine that runs CI jobs. | `runs-on: ubuntu-latest` | 34 |
| Runtime | The program that runs your code and gives it APIs. | Node.js, Bun, Deno | 14, 51 |
| Runtime permission | Asking the user for access to a device feature while the app runs. | Location permission | 21 |
| Rust | A fast, memory-safe systems language. | `cargo new app` | 58 |

## S

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Safelisting | Telling Tailwind to keep classes it cannot find in your source. | `@source inline("bg-red-500")` | 13 |
| Salt | Random data added to a password before hashing. | Argon2 adds it for you | 9, 24 |
| Sanctum | Laravel's simple token and session auth package. | `auth:sanctum` middleware | 60 |
| `satisfies` | A TypeScript operator that checks a value against a type without widening it. | `const c = {...} satisfies Config` | 15, 40 |
| Schema | The planned structure of data. | Table columns, Zod schema | 15, 27, 28, 40 |
| Schema validation | Checking data against rules before saving it. | MongoDB `$jsonSchema` | 30 |
| Scope | Where a variable can be used. | Block scope with `let` | 4, 23 |
| Scope creep | A project slowly growing beyond what was agreed. | "Can you also add chat?" | 10 |
| Screen reader | Software that reads the screen aloud for blind users. | NVDA, VoiceOver | 11 |
| Script (npm) | A named command in `package.json`. | `npm run build` | 8 |
| Sealed class | A class whose subclasses are all known, so `switch` can check every case. | `sealed class Result` | 18, 42, 53, 54 |
| Secret | A private value such as a password or API key. | `${{ secrets.DATABASE_URL }}` | 34 |
| Secret manager | A service that stores and gives out secrets safely. | AWS Secrets Manager | 9 |
| Security rules | Firebase rules that decide who can read and write data. | `allow read: if request.auth != null;` | 21, 36 |
| Seeding | Filling a database with starting data. | `prisma db seed` | 31 |
| `select` (Go) | Waits on several channel operations at once. | `select { case v := <-ch: }` | 57 |
| `select_related` / `prefetch_related` | Django tools that load related rows early to avoid N+1 queries. | `Post.objects.select_related("author")` | 52 |
| Selector | The part of a CSS rule that picks elements. | `.card > h2` | 12 |
| Self join | Joining a table to itself. | Employees and their managers | 28 |
| Semantic HTML | Using tags that describe meaning, not just looks. | `nav`, `article`, `button` | 11 |
| Semantic versioning | Versions as MAJOR.MINOR.PATCH. | `2.4.1` | 8, 32, 34 |
| Sendable | A Swift type that is safe to share between concurrent tasks. | `struct Point: Sendable` | 55 |
| Sentinel error | A fixed error value you compare against. | `io.EOF` | 57 |
| Sequential scan | Reading every row of a table. | `Seq Scan` in `EXPLAIN` | 29 |
| Serializer | Django REST Framework class that turns models into JSON and validates input. | `class PostSerializer(ModelSerializer)` | 52 |
| Server action | A server function a form or button can call directly. | `"use server"` | 17, 49 |
| Server component | A React component that runs only on the server. | Default in the App Router | 16, 17, 49 |
| Server-sent events (SSE) | A one-way stream of events from server to browser over HTTP. | Streaming LLM tokens | 25; Vol. 2: 6 |
| Serverless function | Code that runs on demand without you managing a server. | AWS Lambda | 35 |
| Service | A class that holds business logic. | `DonorsService` | 23 |
| Service (Compose) | One container definition in `docker-compose.yml`. | `services: db:` | 33 |
| Service container | A database or other service started next to a CI job; in Laravel, the DI container. | `services: postgres:` | 34, 60 |
| `setState` | Tells Flutter that state changed and the widget should rebuild. | `setState(() => count++)` | 19 |
| shadcn/ui | Copy-in React components built on Radix and Tailwind. | `npx shadcn@latest add button` | 13 |
| Shadow database | A temporary database Prisma uses to check migrations. | Used by `migrate dev` | 31 |
| Sharding | Splitting data across many servers by a key; in CI, splitting tests across machines. | Shard by `user_id` | 30, 34, 44 |
| Shebang | The first line that tells the OS which program runs a script. | `#!/usr/bin/env bash` | 3 |
| Shell | The program that reads your terminal commands. | Bash, Zsh | 3 |
| Shell route | A GoRouter route that keeps a shared shell, like a bottom bar. | `StatefulShellRoute` | 20 |
| Short-circuit | Stopping a logical expression as soon as the answer is known. | `user && user.name` | 4 |
| Signal | A reactive value that updates only what depends on it; in Unix, a message to a process. | Angular `signal(0)`, `SIGTERM` | 22, 50 |
| Single-table design | Putting many entity types in one DynamoDB table. | `PK`, `SK` patterns | 36 |
| `SKIP LOCKED` | An SQL option that skips rows locked by other workers. | Job queues in PostgreSQL | 43 |
| SLI / SLO / SLA | A measured indicator, its target, and a promise to customers. | 99.9% uptime | 9 |
| Slice (Go) | A growable view over an array. | `s := []int{1, 2}` | 57 |
| Sliding window | Moving a range across data to process parts in order. | Longest substring without repeats | 7, 46 |
| Sliver | A Flutter scrollable piece for custom scroll effects. | `SliverAppBar` | 19 |
| Slopsquatting | Attackers publishing packages with names AI tools wrongly suggest. | A made-up npm package | 61 |
| Smart cast | Kotlin treating a value as a narrower type after a check. | `if (x is String) x.length` | 54 |
| Snapshot | A saved copy of state or output at one moment. | Jest snapshot test | 16, 38 |
| Socket.IO | A library for real-time events with rooms, reconnection and fallbacks. | `io.on("connection", ...)` | 20, 25 |
| Soft delete | Marking a row deleted instead of removing it. | `deleted_at TIMESTAMPTZ` | 27 |
| SOLID | Five design rules for classes that are easy to change. | Single responsibility | 5 |
| Sound null safety | Dart guaranteeing a non-null type is never null. | `String name` cannot be null | 18, 42 |
| Source map | A file that maps built code back to the original source. | `app.js.map` | 8, 14 |
| Source of truth | The one place that holds the correct version of data. | PostgreSQL, not the cache | 37, 44 |
| Space complexity | How much extra memory an algorithm needs. | O(n) | 7 |
| Spec-driven development | Writing requirements and design first, then letting AI build from them. | Kiro specs | 61 |
| Specificity | The CSS score that decides which selector wins. | `#id` beats `.class` | 12 |
| Spread / rest | `...` to expand items, or to collect the rest. | `{ ...user, name: "Ali" }` | 14 |
| Spring Boot | A Java framework for production-ready apps with little setup. | `@SpringBootApplication` | 53 |
| Sprint | A short fixed period of work, often two weeks. | Sprint planning | 10 |
| SQL | Structured Query Language for relational databases. | `SELECT * FROM donors;` | 27, 28, 43 |
| SQL injection | Attacker input changing your SQL query. | `' OR 1=1 --` | 9, 28, 43 |
| SQLAlchemy | Python's main SQL toolkit and ORM. | `session.execute(select(User))` | 26 |
| SQLite | A small embedded SQL database stored in one file. | `sqlite3 app.db` | 36 |
| Squash | Combining several commits into one. | "Squash and merge" on GitHub | 32 |
| `srcset` / `sizes` | Image attributes that let the browser choose the best file size. | `srcset="a-400.jpg 400w"` | 11 |
| SSG | Static site generation: building pages at build time. | `generateStaticParams()` | 17 |
| SSH | Secure shell: encrypted login to a remote machine. | `ssh deploy@203.0.113.5` | 3 |
| SSR | Server-side rendering: building HTML on the server per request. | Next.js dynamic page | 17 |
| SSRF | Server-side request forgery: tricking a server into calling internal URLs. | Fetching `169.254.169.254` | 9 |
| Stable sort | A sort that keeps equal items in their original order. | Timsort | 7, 46 |
| Stack (data structure) | A last-in, first-out list. | Undo history | 6, 45 |
| Stack (memory) | Memory for function calls and local variables. | Stack overflow from deep recursion | 1 |
| Stack trace | The list of function calls that led to an error. | `at getUser (users.ts:12)` | 4 |
| Stacking context | A group of elements layered together for `z-index`. | `position: relative; z-index: 1` | 12 |
| Staged rollout | Releasing an app update to a growing share of users. | 10%, then 50%, then 100% | 21 |
| Staging area | Git's list of changes for the next commit. | `git add file.ts` | 32 |
| Stale-while-revalidate | Show cached data now and refresh it in the background. | SWR, TanStack Query | 20 |
| Star schema | A fact table in the middle linked to dimension tables. | `sales` with `dates`, `products` | 27 |
| Starlette | The ASGI toolkit that FastAPI is built on. | Middleware, routing | 26 |
| Starter | A Spring Boot dependency that brings a group of libraries. | `spring-boot-starter-data-jpa` | 53 |
| Stash | Saving uncommitted changes aside for later. | `git stash` | 32 |
| State | Data that can change and affects what the UI shows. | `const [n, setN] = useState(0)` | 16, 20 |
| State hoisting | Moving state up to the caller in Jetpack Compose. | Pass `value` and `onChange` | 54 |
| StateFlow | A Kotlin flow that always holds a current value. | `MutableStateFlow(0)` | 54 |
| StatefulWidget | A Flutter widget with a `State` object that can change. | `class Counter extends StatefulWidget` | 19 |
| Stateless | A server or protocol that keeps no memory between requests. | HTTP, JWT auth | 2, 9; Vol. 2: 6 |
| StatelessWidget | A Flutter widget with no changing state. | `class Logo extends StatelessWidget` | 19 |
| Statement | A line of code that does something. | `let x = 5;` | 4 |
| Static member | A field or method that belongs to the class, not an instance. | `Math.max` | 5 |
| Static typing | Types are checked before the program runs. | TypeScript, Dart | 4 |
| Status code | The three-digit HTTP result number. | 200, 201, 400, 500 | 2 |
| stdin / stdout / stderr | A program's input, normal output and error output. | `2> errors.log` | 3 |
| Step (CI) | One command or action inside a CI job. | `- run: npm test` | 34 |
| Sticky sessions | Sending one client to the same server every time. | Needed for Socket.IO polling | 25 |
| Story points | A team's rough size for a task. | 3 points | 10 |
| Stream | Data that arrives piece by piece over time. | Node streams, Dart `Stream` | 4, 18, 22, 36, 47 |
| Streaming | Sending output as it is made instead of all at the end. | LLM tokens, React `Suspense` | 17; Vol. 2: 6 |
| Strict equality | Comparing value and type without conversion. | `===` | 14 |
| Strong / weak typing | How strictly a language stops mixing types. | Python is strong, JavaScript is weak | 4 |
| Structural typing | Types match if their shapes match, whatever their names. | TypeScript | 15, 40 |
| Structured concurrency | Child tasks are tied to a parent scope and finish or cancel with it. | Kotlin `coroutineScope`, Swift task groups | 54, 55 |
| Structured data | Machine-readable data about a page for search engines. | JSON-LD `Product` | 11 |
| Structured logging | Logs written as key-value data, usually JSON. | `{ "level": "info", "userId": 7 }` | 22, 24; Vol. 2: 6 |
| Structured outputs | Forcing an LLM to answer in a given JSON schema. | `text: { format: { type: "json_schema" } }` | 26; Vol. 2: 6 |
| Stub | A fake that returns fixed answers in a test. | `getUser` always returns Ali | 10, 38 |
| Subquery | A query inside another query. | `WHERE id IN (SELECT ...)` | 28 |
| Supertest | A library for testing HTTP servers in Node.js. | `request(app).get("/health")` | 22, 24 |
| Surrogate key | A made-up ID with no real-world meaning. | `id BIGSERIAL` | 27, 44 |
| Suspend function | A Kotlin function that can pause without blocking a thread. | `suspend fun load()` | 54 |
| Suspense | A React component that shows a fallback while children load. | `<Suspense fallback={...}>` in code | 16 |
| Svelte | A UI framework that compiles components into small JavaScript. | `let count = $state(0)` | 50 |
| Swift | Apple's modern language for iOS and macOS. | `let name = "Ali"` | 55 |
| SwiftUI | Apple's declarative UI framework. | `Text("Hello")` | 55 |
| Symbol | A unique, hidden-by-default JavaScript value used as a key. | `Symbol("id")` | 14 |
| Synchronous | Code that runs one step after another and waits. | `fs.readFileSync()` | 4 |
| System call | A request from a program to the operating system kernel. | `read`, `write` | 1 |
| systemd | Linux's service manager. | `systemctl restart api` | 3, 35 |

## T

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Table | A set of rows with the same columns. | `donors` | 27 |
| Tabulation | Dynamic programming that fills a table from small to large. | `dp[i] = dp[i-1] + dp[i-2]` | 7, 46 |
| Tag (Docker) | A name for an image version. | `api:1.4.0` | 33 |
| Tag (Git) | A fixed name for one commit, often a release. | `git tag v1.0.0` | 32 |
| Tagged template | A template literal passed to a function. | ``sql`SELECT * FROM users WHERE id = ${id}` `` | 31 |
| Tail call | A call that is the last action of a function. | `return loop(n - 1)` | 7 |
| Tailwind CSS | A utility-first CSS framework. | `class="p-4 bg-white"` | 13 |
| `tailwind-merge` | A helper that removes clashing Tailwind classes. | `twMerge("p-2 p-4")` gives `p-4` | 13 |
| TanStack Query | A library for fetching, caching and refreshing server data. | `useQuery({ queryKey, queryFn })` | 16 |
| Task (C#) | .NET's type for async work. | `async Task<User> GetAsync()` | 56 |
| Tauri | A framework for small desktop apps with a web UI and a Rust backend. | `npm create tauri-app` | 51, 58 |
| TC39 | The committee that decides new JavaScript features. | Stage 3 proposals | 14 |
| TCP / UDP | Reliable ordered delivery versus fast, unguaranteed delivery. | HTTP over TCP, video calls over UDP | 2 |
| TDD | Test-driven development: write a failing test, make it pass, then clean up. | Red, green, refactor | 10, 38 |
| Technical debt | The future cost of quick fixes taken now. | No tests in a rushed feature | 10 |
| Template (C++) | Code written once that works with many types. | `template <typename T>` | 59 |
| Template literal type | A TypeScript type built from string patterns. | `` `user:${number}` `` | 15 |
| Temporal dead zone | The time before a `let` or `const` line runs, when using it is an error. | ReferenceError | 4, 14, 39 |
| Tenant | One customer in a shared multi-customer system. | A school in an LMS | 27 |
| Test double | Any fake used in place of a real part in a test. | Stub, mock, spy, fake | 10, 38 |
| Testcontainers | A library that starts real databases in Docker for tests. | `new PostgreSqlContainer()` | 38, 53, 56 |
| TestFlight | Apple's service for beta testing iOS apps. | Invite testers by email | 21, 55 |
| Testing pyramid | Many unit tests, fewer integration tests, few end-to-end tests. | 70 / 20 / 10 | 10, 38 |
| TextEditingController | The Flutter object that reads and sets a text field's value. | `controller.text` | 19 |
| ThemeExtension | Adds your own design values to a Flutter theme. | `BrandColors extends ThemeExtension` | 19 |
| `this` | The current object inside a method. | `this.name` | 5, 14 |
| Thread | One line of execution inside a process. | Worker thread | 1, 22 |
| Thread pool | A fixed set of threads that run queued work. | libuv's 4 threads | 22, 47 |
| Three-valued logic | SQL conditions can be true, false or unknown because of `NULL`. | `NULL = NULL` is unknown | 28, 43 |
| Threshold | The cut-off that turns a score into a yes or no. | Flag as scam above 0.7 | 38; Vol. 2: 3 |
| Throttle | Running a function at most once per time window. | Scroll handler every 100 ms | 14, 39 |
| Throttling | Django REST Framework's rate limiting. | `UserRateThrottle` | 52 |
| Time complexity | How the number of steps grows with input size. | O(n²) | 7, 46 |
| Time series | Data points recorded over time. | GPS points every 5 s | 30, 37; Vol. 2: 10 |
| TimescaleDB | A PostgreSQL extension for time-series data. | `time_bucket('1 hour', ts)` | 37 |
| `TIMESTAMPTZ` | PostgreSQL time with time zone, stored in UTC. | `created_at TIMESTAMPTZ DEFAULT now()` | 28 |
| Timsort | Python's and Java's hybrid merge and insertion sort. | `sorted(xs)` | 7, 46 |
| TLS | The encryption layer under HTTPS. | TLS 1.3 handshake | 2, 35 |
| TLS certificate | A signed file that proves a server owns a domain. | `fullchain.pem` | 35 |
| Token (auth) | A string that proves identity or permission. | JWT | 24, 48 |
| Token bucket | A rate-limit method where requests spend tokens that refill over time. | 10 tokens, 1 per second | 9, 25 |
| Token rotation | Giving a new refresh token each time one is used. | Old one stops working | 9, 24, 48 |
| Tokio | Rust's async runtime. | `#[tokio::main]` | 58 |
| Topic | A named channel of messages. | FCM topic `blood-O-neg`, Kafka topic | 21, 37 |
| Topological sort | Ordering a DAG so each item comes after what it depends on. | Build order | 7, 46 |
| Trace | A record of one request's path through services or one agent run. | OpenTelemetry trace | 38; Vol. 2: 8 |
| Trait | A shared set of behaviour a type can implement (Rust) or a code reuse block (PHP). | `impl Display for User` | 58, 60 |
| Transaction | A group of database changes that succeed or fail together. | `BEGIN; ... COMMIT;` | 27, 28, 44 |
| Transform (CSS) | Moving, rotating or scaling an element without changing layout. | `transform: scale(1.1)` | 12 |
| Transition (CSS) | Animating a property change smoothly. | `transition: color 0.2s` | 12 |
| Transition (React) | A low-priority state update that keeps the UI responsive. | `startTransition(() => ...)` | 16 |
| Transpile | Converting source code into another language at the same level. | TypeScript to JavaScript | 1, 14 |
| Transport | How Socket.IO carries messages. | WebSocket or HTTP long polling | 25 |
| Tree | A structure of nodes with one root and children. | File system | 6, 45 |
| Tree shaking | Removing unused code from a bundle. | Named imports | 8, 14 |
| Trie | A tree for storing words by their letters. | Autocomplete | 6, 45 |
| Trigger (CI) | The event that starts a workflow. | `on: push` | 34 |
| Trigram | Three-letter chunks used for fuzzy text search. | `pg_trgm` | 29 |
| tRPC | Typed API calls between TypeScript client and server without a schema file. | `trpc.user.get.useQuery()` | 51 |
| Trust boundary | The line where data from outside enters your system. | Request body | 9 |
| `trust proxy` | An Express setting to read the real client IP behind a proxy. | `app.set("trust proxy", 1)` | 22 |
| Truthy | A value that counts as true in a condition. | `"a"`, `1`, `[]` | 4, 14 |
| `tsconfig.json` | The TypeScript compiler settings file. | `"strict": true` | 8, 15 |
| `tsvector` / `tsquery` | PostgreSQL types for full-text search. | `to_tsvector('english', body)` | 29 |
| TTL | Time to live: how long data is kept before it expires. | `EX 300` in Redis | 2, 9, 24, 30, 36, 44 |
| Tuple | A fixed-length ordered group of values. | `[string, number]`, `(1, "a")` | 15, 29 |
| Tween | Flutter's start and end values for an animation. | `Tween(begin: 0.0, end: 1.0)` | 19 |
| Twelve-factor app | Twelve rules for building apps that deploy cleanly to the cloud. | Config in environment variables | 35 |
| Two pointers | Using two indexes that move through data to solve a problem. | Pair sum in a sorted array | 7, 46 |
| Type | The kind of a value and what you can do with it. | `string`, `int` | 4 |
| Type annotation | Writing the type of a variable or parameter. | `let age: number` | 15 |
| Type assertion | Telling TypeScript to treat a value as a type. | `el as HTMLInputElement` | 15 |
| Type erasure | Types removed after compiling, so they do not exist at runtime. | TypeScript, Java generics | 15, 40 |
| Type guard | A check that narrows a type. | `function isUser(x): x is User` | 15 |
| Type hint | Python annotation of expected types. | `def f(x: int) -> str:` | 26 |
| Type inference | The compiler working out a type for you. | `const n = 5` is `number` | 4, 15 |
| Type promotion | Dart treating a variable as non-null after a null check. | `if (x != null) x.length` | 18, 42 |
| Type stripping | Running TypeScript by deleting the types, without type checking. | `node app.ts` | 40 |
| TypeScript | JavaScript with static types. | `tsc --init` | 15, 40 |

## U

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| UFW | Uncomplicated Firewall: a simple Linux firewall tool. | `ufw allow 443` | 35 |
| UI generator | An AI tool that turns a prompt into UI code. | v0 | 61 |
| Undefined behaviour | C++ code whose result the language does not define, so anything may happen. | Reading past an array end | 59 |
| Unicode / UTF-8 | A code for every character and the common way to store it in bytes. | "ب" takes 2 bytes | 1 |
| Union type | A type that can be one of several types. | `string \| number` | 15, 40, 56 |
| Union-find | A structure that tracks which items are in the same group. | Detect cycles | 7, 46 |
| Unique constraint | A rule that no two rows share a value. | `email UNIQUE` | 27 |
| Unit test | A test of one small piece of code alone. | `expect(add(2, 3)).toBe(5)` | 10, 38 |
| Unity | A game engine scripted in C#. | `class Player : MonoBehaviour` | 56 |
| `unknown` | A safe TypeScript type you must check before use. | `catch (e: unknown)` | 15, 40 |
| Unreal Engine | A C++ game engine. | Blueprints and C++ | 59 |
| Upgrade handshake | An HTTP request that switches the connection to WebSocket. | `Upgrade: websocket` | 25 |
| Upsert | Insert a row, or update it if it already exists. | `ON CONFLICT (id) DO UPDATE` | 28, 30, 43 |
| Upstream | The original repository or branch you track. | `git push -u origin main` | 32 |
| URL | The address of a resource on the web. | `https://nox.app/api/devices` | 2 |
| Utility class | A CSS class that does one small job. | `mt-4` | 13 |
| Utility type | A built-in TypeScript type helper. | `Partial<User>` | 15 |
| Utility-first | Styling by combining many small utility classes. | Tailwind CSS | 13 |
| UUID | A 128-bit ID that is unique without a central counter. | `gen_random_uuid()` | 27 |
| uv | A fast Python package and project manager. | `uv add fastapi` | 26 |
| Uvicorn | A fast ASGI server for Python apps. | `uvicorn main:app --reload` | 26, 52 |

## V

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| V8 | Google's JavaScript engine used in Chrome and Node.js. | Compiles JS with a JIT | 14, 22, 47 |
| `VACUUM` | PostgreSQL command that cleans dead rows. | `VACUUM ANALYZE donors;` | 29, 44 |
| `val` / `var` | Kotlin keywords for a read-only and a changeable variable. | `val id = 1` | 54 |
| Value object | A small object defined by its values, not an ID. | `Money(100, "PKR")` | 5 |
| Value semantics | Copies are independent; changing one does not change another. | Swift `struct`, C++ values | 55, 59 |
| Value type | A type copied on assignment. | Swift `struct`, C# `struct` | 55, 56 |
| Value-based pricing | Charging by the value delivered, not by hours. | Fixed fee for a feature | 61 |
| Variable | A named place that holds a value. | `let count = 0;` | 4 |
| Variant | A Tailwind prefix that applies a class in a state or condition. | `dark:bg-black` | 13 |
| Version control | Tracking every change to files over time. | Git | 32 |
| Vertical / horizontal scaling | A bigger machine versus more machines. | 4 to 16 GB RAM, or 4 servers | 9 |
| Vibe coding | Building software mostly by prompting AI and accepting its code without close review. | Fine for prototypes, risky for production | 61 |
| View (database) | A saved query you can select from like a table. | `CREATE VIEW active_donors AS ...` | 28 |
| View (Django) | A function or class that handles a request and returns a response. | `def index(request):` | 52 |
| ViewModel | A class that holds screen state and logic outside the UI. | Android `ViewModel` | 54 |
| Viewport units | CSS units based on the screen size. | `100dvh` | 12 |
| ViewSet | A DRF class that bundles list, create, update and delete views. | `ModelViewSet` | 52 |
| Virtual DOM | An in-memory copy of the UI used to work out changes. | React, Vue | 16, 50 |
| Virtual environment | An isolated folder of Python packages for one project. | `python -m venv .venv` | 3, 8, 26, 41 |
| Virtual thread | A very light Java thread managed by the JVM. | `Thread.ofVirtual().start(r)` | 53 |
| Void element | An HTML element with no closing tag. | `img`, `br`, `input` | 11 |
| Volume | Docker storage that survives container restarts. | `-v pgdata:/var/lib/postgresql/data` | 33 |
| VPS | Virtual private server: your own rented Linux machine. | A $6 droplet | 35 |
| Vue | A progressive JavaScript UI framework. | `ref(0)` | 50 |

## W

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| WAL | Write-ahead log: changes are written to a log before the data files. | Used for recovery and replication | 27, 29, 36, 44 |
| WCAG | Web Content Accessibility Guidelines. | Contrast ratio of 4.5:1 | 10, 11 |
| WeakMap | A map whose keys can be garbage-collected. | Private data per DOM node | 14, 39 |
| Web worker | A browser background thread for heavy JavaScript. | `new Worker("w.js")` | 14 |
| WebApplicationFactory | ASP.NET Core test helper that runs the app in memory. | Integration tests | 56 |
| WebAssembly | A fast binary format that runs in browsers. | Rust compiled to `.wasm` | 58 |
| Webhook | An HTTP call one service makes to another when something happens. | Payment provider calls `/webhooks/paid` | 60, 61 |
| WebSocket | A two-way, always-open connection between browser and server. | `new WebSocket("wss://...")` | 2, 25 |
| WebView | An embedded browser inside a native app. | Tauri on desktop | 51 |
| `WHERE` | The SQL clause that filters rows. | `WHERE city = 'Lahore'` | 28 |
| Whisper | OpenAI's speech-to-text model. | Transcribe a voice note | 61 |
| Widget | The building block of every Flutter UI. | `Text("Hi")` | 19 |
| Window function | An SQL function that calculates across related rows without grouping them. | `ROW_NUMBER() OVER (PARTITION BY city)` | 28, 43 |
| Worker | A process or thread that runs background jobs. | Uvicorn worker, BullMQ worker | 9, 26 |
| Worker thread | A Node.js thread for CPU-heavy JavaScript. | `new Worker("./hash.js")` | 22 |
| Workflow | A set of automated steps; in GitHub Actions, one YAML file. | `.github/workflows/ci.yml` | 34; Vol. 2: 8 |
| Workflow automation | Linking apps so tasks run on their own. | Zapier, Make, n8n | 61 |
| Working directory | The folder your terminal is in. | `pwd` | 3 |
| Working tree | Your project files as they are on disk now. | `git status` | 32 |
| Workspace | Several packages managed together in one repository. | `pnpm-workspace.yaml` | 8 |
| Worst case | The slowest an algorithm can be for some input. | Quicksort is O(n²) worst case | 7 |
| Write concern | How many MongoDB servers must confirm a write. | `w: "majority"` | 30 |
| Write skew | Two transactions read the same data and make writes that break a rule together. | Two doctors both go off call | 29, 44 |
| WSGI | The older Python standard between web servers and apps. | Gunicorn runs WSGI apps | 26, 52 |

## X, Y and Z

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Xcode | Apple's IDE for building iOS and macOS apps. | Archive and upload to App Store | 55 |
| XSS | Cross-site scripting: an attacker's script running in your users' browsers. | Escape user input | 9, 14, 39 |
| YAGNI | "You aren't gonna need it": do not build features before they are needed. | Skip a plugin system for v1 | 10 |
| YAML | A human-friendly format for config files. | `docker-compose.yml` | 8, 34 |
| Zapier / Make | No-code tools that connect apps into automations. | New form entry to Google Sheets | 61 |
| Zero value | The default value Go gives a variable that is not set. | `0`, `""`, `nil` | 57 |
| Zod | A TypeScript library for runtime data validation. | `z.object({ email: z.string().email() })` | 15, 17 |
| Zoneless | Angular running change detection without Zone.js. | `provideZonelessChangeDetection()` | 50 |
