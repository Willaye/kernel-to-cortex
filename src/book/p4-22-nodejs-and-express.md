# Chapter 22: Node.js and Express

Every backend in this book runs on Node.js except the Python one. NestJS (Chapters 23 and 24) is a Node.js framework. Prisma is a Node.js library. The Next.js server that renders your portfolio is a Node.js process. Socket.IO for NOX runs on Node.js. Even the tools you use every day, such as `npm`, `npx`, ESLint, Prettier, the Tailwind compiler and the NestJS CLI, are Node.js programs. When something goes wrong in any of them, the error comes from Node.js, and to read it you need to know how Node.js works underneath.

Express is the oldest and most widely used web framework for Node.js. NestJS uses Express inside it by default, so every NestJS request you handle is, at the bottom, an Express request. Many job interviews, many tutorials and a large number of existing company codebases use plain Express. Knowing Express well also makes NestJS easier to understand, because you can see which problems NestJS adds structure to.

This chapter starts with the question "why does Node.js exist at all?" and goes down to the event loop phases, the thread pool, streams and backpressure. Then it builds an HTTP server with no framework, rebuilds it with Express, and finishes with a small production-style Express API for BloodBridge donors: layered folders, Zod validation, a PostgreSQL connection pool, security middleware, structured logging, graceful shutdown and tests. The current releases at the time of writing are **Node.js 26** (Active LTS since October 2026) and **Express 5**.

**What you will learn in this chapter**

- What problem Node.js solved, and why a single thread can serve thousands of users
- Installing Node with a version manager, the REPL, running scripts, watch mode and running TypeScript
- Node's architecture: V8, libuv, the event loop phases and the thread pool
- The `process` object: arguments, environment, exit codes and signals
- CommonJS and ES modules, and how Node decides which one a file uses
- Core modules: `fs`, `path`, `os`, `events`, `http`, `crypto`, `stream`, `buffer`, `child_process` and `worker_threads`
- Buffers, streams, pipelines and backpressure
- Environment variables and `.env` files with `--env-file`
- Building an HTTP server with plain `node:http`
- Express 5: the app, routing, route parameters, query strings and body parsing
- Middleware: how `next()` works and why order matters
- Error-handling middleware and async errors in Express 5
- Static files, CORS, helmet, rate limiting and logging with pino
- Structuring an Express app into routes, controllers and services
- Validation with Zod
- Connecting to PostgreSQL with a `pg` connection pool
- Graceful shutdown, clustering and PM2
- Express vs Fastify vs NestJS
- Testing with supertest

> **Analogy:** Throughout this chapter, think of a Node.js server as **a busy restaurant with one very fast waiter**. The waiter (the **event loop** on the single JavaScript thread) never stands and waits in the kitchen. He takes an order, hands it to the kitchen (the operating system or the **thread pool**), and immediately goes to the next table. When a dish is ready, the kitchen rings a bell (an **event**) and the waiter carries it out (runs your **callback**). One waiter can serve a hundred tables this way, as long as no single table asks him to do something slow himself, such as peeling a thousand potatoes at the table (CPU-heavy JavaScript), because then every other table waits.

## 22.1 The problem Node.js solved

### The C10K problem

In the late 1990s, web servers started to struggle with a question the engineer Dan Kegel called the **C10K problem**: how do you handle **ten thousand concurrent connections** on one machine?

The common answer at the time was **one thread (or process) per connection**. The Apache web server, PHP and Java servlet containers worked this way. Each connected user got a thread. While that thread waited for the database to reply, it did nothing but still held its memory (often around 1 MB of stack per thread) and still cost the operating system time to switch between threads.

```text
Thread-per-connection (blocking I/O)

  Request 1 ──► Thread 1: parse ── wait for DB ............ ── respond
  Request 2 ──► Thread 2: parse ── wait for file ....... ── respond
  Request 3 ──► Thread 3: parse ── wait for API ............... ── respond
  ...
  Request 10000 ──► Thread 10000 (memory runs out, switching gets slow)

  Most threads spend most of their life WAITING, not computing.
```

A typical web request does very little computing. It reads a request, asks a database, maybe calls another API, and sends JSON back. Most of its life is **waiting for input/output (I/O)**: the network, the disk, the database. Using an expensive thread just to wait is wasteful.

### Event-driven, non-blocking I/O

The alternative is **non-blocking I/O**: you ask the operating system to start an operation and tell you when it finishes, and in the meantime you do other work. Operating systems had offered this for years through mechanisms such as **epoll** (Linux), **kqueue** (macOS and BSD) and **IOCP** (Windows). The Nginx web server used it and handled far more connections than Apache with less memory. But writing non-blocking code in C was hard, and most popular languages had blocking libraries everywhere.

> **The problem it solved:** In 2009 **Ryan Dahl** presented **Node.js** at JSConf EU. His idea was to take **V8**, the fast JavaScript engine Google had released with Chrome in 2008, and combine it with an event loop and a set of libraries where **every I/O operation is non-blocking by default**. JavaScript was a good fit because it already had first-class functions for callbacks, and, thanks to the browser, it had no tradition of blocking I/O libraries. One thread could now serve thousands of connections because it never sat waiting. The package manager **npm** followed in 2010 (created by Isaac Schlueter). A community fork called io.js (2014) merged back into Node.js in 2015 under the Node.js Foundation, which later became part of the **OpenJS Foundation**. Ryan Dahl later created Deno; Node.js itself continues under open governance.

```text
Node.js: one thread + event loop (non-blocking I/O)

  Request 1 ─┐
  Request 2 ─┤      ┌──────────────────────┐   start DB query ──► OS / pool
  Request 3 ─┼────► │ JavaScript thread    │   start file read ──► OS / pool
  ...        │      │ (event loop)         │ ◄── "query 1 done" (callback)
  Request N ─┘      └──────────────────────┘ ◄── "file 2 done"  (callback)

  The thread only runs short pieces of JavaScript, then moves on.
```

> **Key idea:** Node.js is fast for web servers because web servers mostly **wait**. Node does not make waiting faster; it makes waiting **free**, by never blocking the one JavaScript thread while I/O happens elsewhere.

### What Node.js is good and bad at

| Good fit | Poor fit (without extra work) |
|---|---|
| REST and GraphQL APIs (NestJS, Express) | Heavy CPU work in the request path: video encoding, image processing, large ML inference |
| Real-time apps: chat, live tracking (Socket.IO for NOX) | Long number-crunching loops that block the event loop |
| Proxies, gateways and backend-for-frontend layers | Workloads that need many CPU cores inside one process without workers |
| CLIs and developer tools (npm, Prisma CLI, Nest CLI) | |
| Server-side rendering (Next.js) | |
| Streaming data (uploads, CSV exports, logs) | |

CPU-heavy work is still possible in Node: you move it to **worker threads** (section 22.10), a **job queue** (Chapter 24) or a separate service, for example a Python FastAPI service for AI (Chapter 26).

> **Difference:** **Node.js vs JavaScript in the browser.** Both run JavaScript with an engine (V8 in Chrome and Node). The browser adds the **DOM**, `window`, `document`, `localStorage` and strict security limits: a web page cannot read your files. Node removes the DOM and adds **system access**: files (`fs`), network servers (`http`), processes (`child_process`), environment variables (`process.env`) and the operating system (`os`). Modern Node also includes many web APIs such as `fetch`, `URL`, `AbortController`, `TextEncoder`, `structuredClone` and Web Streams, so a lot of code works in both places.

> **In one line:** Node.js is V8 plus an event loop plus non-blocking system libraries, which lets one JavaScript thread serve many connections because it never waits for I/O.

> **From the past:** In March 2016 a developer named Azer Koçulu had a naming dispute with the company Kik over his npm package called `kik`. When npm sided with the company, he unpublished all of his packages from npm. One of them was **left-pad**, about 11 lines of code that added spaces to the start of a string. Thousands of projects depended on it indirectly, including build tools used by Babel and React, and their installs started failing around the world within hours. npm restored the package and changed its rules so that popular packages can no longer be removed at will. The lesson for you: every dependency, even a tiny one, is code you rely on but do not control. Lock files (Chapter 8) and fewer, well-maintained dependencies reduce this risk.

> **From the past:** In 2018 the popular npm package **event-stream** was handed over by its tired original maintainer to a volunteer who offered to help. The new maintainer added a dependency, `flatmap-stream`, which contained hidden code that tried to steal bitcoin from users of the Copay wallet app. It went unnoticed for weeks because almost nobody reads the code inside `node_modules`. This is a **supply-chain attack**: the attacker targets a package instead of the app. It is why `npm audit`, Dependabot (Chapter 34) and careful review of new dependencies are part of professional Node work.

## 22.2 Installing and running Node.js

### Installing with a version manager

Different projects need different Node versions. NOX might still run on Node 22, while a new project starts on Node 26. A **version manager** lets you install several versions and switch per project. Chapter 3 introduced **nvm**; here is the full routine.

```bash
# Install nvm (check the nvm README for the current version of this script)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash
source ~/.bashrc

nvm install --lts          # install the newest LTS release
nvm install 24             # install another major version
nvm use 26                 # switch this shell to Node 26
nvm alias default 26       # use 26 in every new shell
nvm ls                     # list installed versions

node -v                    # v26.x.x
npm -v                     # npm ships with Node
```

Put the version a project needs in a `.nvmrc` file at the project root, so every developer and CI job uses the same one:

```bash
echo "26" > .nvmrc
nvm use                    # reads .nvmrc
```

> **Note:** Other good version managers are **fnm** (fast, written in Rust) and **Volta**. Also add an `engines` field to `package.json` (Chapter 8) so the required version is documented: `"engines": { "node": ">=24" }`.

### Release lines: Current and LTS

| Term | Meaning |
|---|---|
| **Current** | The newest major release, for six months after it ships. New features, may change. |
| **Active LTS** | Long-Term Support. Stable, receives fixes and some backported features. Use this in production. |
| **Maintenance LTS** | Only critical bug and security fixes. Plan to upgrade. |
| **End of life (EOL)** | No more fixes, not even security fixes. Never run production on it. |

Until Node 26, even-numbered versions (18, 20, 22, 24, 26) became LTS and odd-numbered ones (21, 23, 25) never did. From Node 27 the project moves to **one major release per year**, published in April, with every major release becoming LTS in October. Always check the official release table at nodejs.org before choosing a version.

> **Common mistake:** Running production on an odd-numbered or end-of-life version because it was the one installed on the laptop that day. Pin the version in `.nvmrc`, in `engines` and in your Dockerfile (`FROM node:26-slim`), and upgrade deliberately.

### The REPL

Type `node` with no arguments to open the **REPL** (Read, Evaluate, Print, Loop): an interactive prompt where every line runs immediately.

```text
$ node
Welcome to Node.js v26.x.x.
> 2 + 3
5
> const os = require("node:os")
> os.cpus().length
8
> [1, 2, 3].map((n) => n * 2)
[ 2, 4, 6 ]
> .help        (list REPL commands)
> .exit        (or press Ctrl+D twice)
```

The REPL is the fastest way to test a regular expression, a date format or a small piece of logic.

### Running a script

```javascript
// hello.js
const name = process.argv[2] ?? "world"; // first argument after the file name
console.log(`Hello, ${name}! Node ${process.version} on ${process.platform}`);
```

```bash
node hello.js              # Hello, world! Node v26.x.x on linux
node hello.js Willaye      # Hello, Willaye! ...
node --watch hello.js      # re-run automatically every time the file changes
node -e "console.log(1 + 1)"   # evaluate a one-line script
```

`node --watch` is built in and replaces `nodemon` for simple cases. It restarts the process whenever the file, or a file it imports, changes.

### Running TypeScript

Node can run many `.ts` files directly through **type stripping**: it deletes the type annotations and runs the remaining JavaScript. It does **not** check types; you still run `tsc --noEmit` (or your editor) for that.

```typescript
// greet.ts
interface Donor {
  name: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "O+" | "O-" | "AB+" | "AB-";
}

const donor: Donor = { name: "Ayesha", bloodGroup: "O-" };
console.log(`${donor.name} can donate ${donor.bloodGroup}`);
```

```bash
node greet.ts              # works on current Node: types are stripped, then run
npx tsc --noEmit greet.ts  # type check separately
```

Type stripping supports only syntax that can be erased. Features that generate JavaScript, such as `enum`, `namespace` and constructor parameter properties (`constructor(private name: string)`), need the `--experimental-transform-types` flag or a full compiler. Decorators, which NestJS relies on, are not supported by type stripping. For that reason, real projects still use a build step (`tsc`, SWC) or a runner such as **tsx**:

```bash
npm install --save-dev tsx
npx tsx watch src/server.ts    # runs TypeScript with watch mode, any syntax
```

> **Difference:** **`node file.ts` vs `tsx` vs `tsc`.** `node file.ts` strips erasable types and runs; fast and built in, but limited syntax and no type checking. `tsx` uses esbuild to transpile any TypeScript on the fly; great for development and scripts, also without type checking. `tsc` is the official compiler; it **checks types** and writes JavaScript files to `dist/`, which is what you deploy. A professional setup uses `tsx` or `node --watch` in development, `tsc --noEmit` in CI, and compiled JavaScript in production.

### npm scripts and `node --run`

Project commands live in the `scripts` section of `package.json` (Chapter 8):

```json
{
  "name": "bloodbridge-express",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch --env-file=.env src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node --env-file=.env dist/server.js",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "engines": { "node": ">=24" }
}
```

```bash
npm run dev           # the usual way
node --run dev        # Node's built-in script runner: starts faster, skips npm's extras
```

`node --run` does not run `pre` and `post` hooks and does not set npm-specific environment variables, so use `npm run` when you rely on those.

> **In one line:** Use a version manager and `.nvmrc` to pin Node, `node --watch` or `tsx watch` while developing, and compiled JavaScript in production.

## 22.3 Node's architecture: V8, libuv and the event loop

### The layers

```text
┌───────────────────────────────────────────────────────────┐
│ Your code: server.ts, Express, NestJS, Prisma, Socket.IO  │
├───────────────────────────────────────────────────────────┤
│ Node.js JavaScript API: fs, http, crypto, stream, events  │
├───────────────────────────────────────────────────────────┤
│ Node.js C++ bindings (connect JavaScript to C/C++)        │
├────────────────────────────┬──────────────────────────────┤
│ V8                         │ libuv                        │
│ - parses and compiles JS   │ - the event loop             │
│ - JIT to machine code      │ - non-blocking network I/O   │
│ - garbage collector        │   (epoll / kqueue / IOCP)    │
│ - call stack, heap         │ - thread pool (default 4)    │
│                            │   for fs, dns, crypto, zlib  │
├────────────────────────────┴──────────────────────────────┤
│ Other C libraries: OpenSSL, zlib, llhttp, c-ares, ...     │
├───────────────────────────────────────────────────────────┤
│ Operating system kernel (Linux, macOS, Windows)           │
└───────────────────────────────────────────────────────────┘
```

| Part | What it does |
|---|---|
| **V8** | Google's JavaScript engine. Compiles JavaScript to machine code just in time (JIT), manages memory with a garbage collector, runs the call stack. |
| **libuv** | A C library written for Node. Provides the event loop, cross-platform non-blocking I/O, timers and a thread pool. |
| **llhttp** | A very fast HTTP parser in C, used by `node:http`. |
| **OpenSSL** | Cryptography and TLS (HTTPS). |
| **zlib** | Compression (gzip, deflate, brotli). |
| **Bindings** | C++ glue that exposes these libraries to JavaScript. |

### "Single-threaded" explained precisely

People say "Node.js is single-threaded". The precise statement is: **your JavaScript runs on one thread**. The Node process itself has several threads: V8 uses helper threads for garbage collection and compilation, and libuv has a thread pool. But at any moment, only one piece of your JavaScript is running, and it runs until it finishes. Nothing interrupts it.

That gives Node a useful property: **no data races in your JavaScript**. Two requests can never change the same variable at exactly the same time, so you do not need locks around in-memory objects. It also gives Node its main danger: **one slow function blocks everyone**.

```javascript
// block.js: a CPU-heavy loop freezes the whole server
import http from "node:http";

http
  .createServer((req, res) => {
    if (req.url === "/slow") {
      const end = Date.now() + 5000;
      while (Date.now() < end) {} // busy loop for 5 seconds: blocks the thread
      return res.end("slow done\n");
    }
    res.end("fast\n");
  })
  .listen(3000);
```

```bash
node block.js &
curl localhost:3000/slow &     # starts the 5-second loop
curl localhost:3000/           # waits ~5 seconds, even though it is "fast"
```

> **Try it:** Run the example above. While `/slow` is running, every other request waits. Now replace the busy loop with `setTimeout(() => res.end("slow done\n"), 5000)` and repeat. The fast route answers instantly, because a timer does not block the thread.

### How non-blocking I/O really happens

When you call an asynchronous Node function, one of two things happens underneath:

1. **Network I/O** (TCP sockets, HTTP, database connections): libuv registers the socket with the operating system's notification system (epoll on Linux). No extra thread is used. The kernel tells libuv when data arrives.
2. **Work the OS cannot do asynchronously in a portable way**: libuv runs it on its **thread pool**. This includes most `fs` operations, `dns.lookup()`, some `crypto` functions (`pbkdf2`, `scrypt`, `randomBytes` with a callback) and `zlib` compression.

```text
fs.readFile("big.csv", cb)
        │
        ▼
 JavaScript thread: hands the job to libuv, returns immediately
        │
        ▼
 libuv thread pool: thread 2 reads the file (blocking, but not YOUR thread)
        │  done
        ▼
 Event loop: puts cb in the poll queue
        │
        ▼
 JavaScript thread: when free, runs cb(null, data)
```

The thread pool has **4 threads by default**. You can raise it with the `UV_THREADPOOL_SIZE` environment variable (up to 1024), which must be set before the pool is first used:

```bash
UV_THREADPOOL_SIZE=8 node dist/server.js
```

> **Real-world example:** BloodBridge hashes passwords with bcrypt or argon2 on every login (Chapter 24). Both libraries run the hashing on the libuv thread pool. With the default 4 threads, a sudden wave of 50 logins means at most 4 hashes run at once and file reads queue behind them. If login latency climbs under load, measure, and consider raising `UV_THREADPOOL_SIZE` to match your CPU cores.

### The event loop phases

The **event loop** is a loop in libuv that keeps asking "is there any finished work whose callback should run?" Each turn of the loop is called a **tick** and passes through fixed **phases**. Each phase has a queue of callbacks.

```text
          ┌───────────────────────────────┐
     ┌──► │ 1. timers                     │  setTimeout / setInterval callbacks
     │    └──────────────┬────────────────┘  whose time has come
     │    ┌──────────────▼────────────────┐
     │    │ 2. pending callbacks          │  some deferred system callbacks
     │    └──────────────┬────────────────┘  (e.g. certain TCP errors)
     │    ┌──────────────▼────────────────┐
     │    │ 3. idle, prepare              │  internal use only
     │    └──────────────┬────────────────┘
     │    ┌──────────────▼────────────────┐
     │    │ 4. poll                       │  wait for new I/O events and run
     │    │                               │  their callbacks (most of your code)
     │    └──────────────┬────────────────┘
     │    ┌──────────────▼────────────────┐
     │    │ 5. check                      │  setImmediate callbacks
     │    └──────────────┬────────────────┘
     │    ┌──────────────▼────────────────┐
     │    │ 6. close callbacks            │  'close' events, e.g. socket.on
     │    └──────────────┬────────────────┘  ('close')
     │                   │
     └───────────────────┘  loop again while anything is pending;
                            exit the process when nothing is left

  Between EVERY callback in EVERY phase, Node drains:
    a) the process.nextTick queue, then
    b) the Promise microtask queue (then, await continuations)
```

| Phase | Runs | Typical source |
|---|---|---|
| timers | Expired timer callbacks | `setTimeout`, `setInterval` |
| pending callbacks | Deferred system callbacks | Some TCP error callbacks |
| poll | I/O callbacks; waits here if nothing else to do | Sockets, files, database replies |
| check | Immediate callbacks | `setImmediate` |
| close callbacks | Close handlers | `socket.on("close")`, `server.close()` |

The **poll** phase is where a server spends most of its life. If there are no timers due and no immediates queued, the loop **waits** in poll for the operating system to report new I/O, using no CPU at all.

When the loop has nothing left to wait for (no timers, no open servers or sockets, no pending operations), Node exits. That is why a script that only prints something ends immediately, while a script with `server.listen()` keeps running.

### Microtasks: `process.nextTick` and Promises

Two special queues are not phases. They run **after the current operation finishes and before the loop moves on**:

1. The **`process.nextTick` queue** runs first.
2. The **Promise microtask queue** (callbacks of `.then`, and the code after each `await`) runs next.

Both are drained completely, including new items added while draining, before the event loop continues.

```javascript
// order.cjs  (a CommonJS file; see the note below about ES modules)
const fs = require("node:fs");

console.log("1: synchronous start");

setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
Promise.resolve().then(() => console.log("3: promise microtask"));
process.nextTick(() => console.log("2: nextTick"));

fs.readFile(__filename, () => {
  // Inside an I/O callback we are in the poll phase.
  setTimeout(() => console.log("io -> timeout"), 0);
  setImmediate(() => console.log("io -> immediate")); // check phase comes next
});

console.log("1b: synchronous end");
```

```text
1: synchronous start
1b: synchronous end
2: nextTick
3: promise microtask
timeout            (these two may swap: the order of a 0 ms timeout and
immediate           an immediate from the main script is not guaranteed)
io -> immediate    (always first inside an I/O callback: check follows poll)
io -> timeout
```

> **Note:** If you run the same code as an ES module (`order.mjs` with `import`), lines 2 and 3 swap: the Promise callback prints before `nextTick`. The top level of an ES module is itself evaluated as part of a Promise job, so the microtask queue is drained before Node gets to the `nextTick` queue. This is a real difference you can see when you move a script from CommonJS to ESM. Code should never depend on the exact order of `nextTick` and Promise callbacks.

> **Difference:** **`process.nextTick` vs `setImmediate` vs `setTimeout(fn, 0)`.** `process.nextTick(fn)` runs `fn` as soon as the current JavaScript finishes, before any I/O and before Promise callbacks. `setImmediate(fn)` runs `fn` in the **check** phase of the current or next loop turn, after I/O callbacks. `setTimeout(fn, 0)` runs `fn` in the **timers** phase once at least 1 ms has passed. The names are confusing: "nextTick" is actually the most immediate, and "setImmediate" is the one that waits for the next loop turn. Prefer `queueMicrotask` or Promises for "run soon", `setImmediate` for "yield to I/O, then continue".

> **Common mistake:** Calling `process.nextTick` (or chaining Promises) recursively in a loop. Because microtask queues are drained completely before the event loop continues, a recursive `nextTick` **starves** I/O: no request is ever served. To break a long job into pieces that let I/O through, use `setImmediate` between chunks.

### Measuring event loop health

A blocked event loop is the number-one cause of a slow Node server. Node can measure the delay:

```javascript
// loop-monitor.js
import { monitorEventLoopDelay } from "node:perf_hooks";

const histogram = monitorEventLoopDelay({ resolution: 20 });
histogram.enable();

setInterval(() => {
  // Values are in nanoseconds; convert to milliseconds.
  const p99 = histogram.percentile(99) / 1e6;
  console.log(`event loop delay p99: ${p99.toFixed(1)} ms`);
  histogram.reset();
}, 5000).unref(); // unref: this timer alone should not keep the process alive
```

A healthy API shows a p99 delay of a few milliseconds. Hundreds of milliseconds mean some synchronous code is hogging the thread: a huge `JSON.parse`, a synchronous `fs` call, a big loop, or a slow regular expression.

> **In one line:** The event loop runs your callbacks phase by phase (timers, poll, check, close), drains `nextTick` and Promise microtasks between every callback, and only stays fast if each callback is short.

> **From the past:** In July 2016 **Stack Overflow** went down for about half an hour. A user had posted content containing a very long run of whitespace characters, and a regular expression meant to trim whitespace from the end of a line had to backtrack through every possible match. That one regex used the CPU for so long that the servers stopped answering, and because the post appeared on the home page, the load balancer's health check failed and took the site offline. Stack Overflow does not run on Node, but the lesson is even sharper for you: a Node server has one JavaScript thread, so a single slow regex on user input blocks every request. This kind of attack is called **ReDoS** (regular expression denial of service), and it is why you limit input sizes and test regexes against long, unusual strings.

## 22.4 The `process` object

`process` is a global object that describes the running Node process and lets you control it. You do not need to import it, although `import process from "node:process"` makes the dependency explicit.

### Information about the process

```javascript
// info.js
console.log(process.version);        // 'v26.x.x'
console.log(process.versions.v8);    // the bundled V8 version
console.log(process.platform);       // 'linux', 'darwin' (macOS), 'win32'
console.log(process.arch);           // 'x64', 'arm64'
console.log(process.pid);            // process ID, e.g. 48213
console.log(process.cwd());          // the folder the process was started from
console.log(process.uptime());       // seconds since the process started
console.log(process.memoryUsage());  // { rss, heapTotal, heapUsed, external, ... }
```

| Field of `memoryUsage()` | Meaning |
|---|---|
| `rss` | Resident set size: total memory the OS has given the process |
| `heapTotal` | Memory V8 has reserved for JavaScript objects |
| `heapUsed` | Memory actually used by JavaScript objects right now |
| `external` | Memory used by C++ objects tied to JavaScript, such as Buffers |

> **Common mistake:** Using `process.cwd()` to find files that live next to your code. `cwd()` is where the user **started** the process, which changes if you run `node dist/server.js` from another folder or from a process manager. To locate files relative to the current source file, use `import.meta.dirname` in ES modules or `__dirname` in CommonJS.

### Command-line arguments

```javascript
// args.js
// node args.js seed --count 50
console.log(process.argv);
// [ '/home/willaye/.nvm/versions/node/v26.x.x/bin/node',
//   '/home/willaye/project/args.js', 'seed', '--count', '50' ]

import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2), // skip the node path and the script path
  options: {
    count: { type: "string", short: "c", default: "10" },
    verbose: { type: "boolean", short: "v", default: false },
  },
  allowPositionals: true,
});

console.log(positionals);           // [ 'seed' ]
console.log(Number(values.count));  // 50
console.log(values.verbose);        // false
```

`util.parseArgs` is built in, so small scripts such as a database seeder do not need a library like `yargs` or `commander`.

### Exit codes

When a process ends, it reports an **exit code** to whoever started it: `0` means success, anything else means failure (Chapter 3). CI pipelines, Docker and PM2 read this code.

```javascript
// Set the code and let Node exit naturally once the event loop is empty (preferred)
process.exitCode = 1;

// Stop immediately (pending writes and callbacks may be lost)
process.exit(1);
```

> **Warning:** `process.exit()` stops the process at once. Logs still in a buffer, a database transaction in progress or an HTTP response half-sent can be lost. Prefer setting `process.exitCode` and closing your servers and connections so the loop empties by itself. Use `process.exit()` only as a last resort after a timeout.

### Signals

The operating system and process managers talk to a process through **signals** (Chapter 3). Node exposes them as events on `process`.

| Signal | Sent by | Usual meaning |
|---|---|---|
| `SIGINT` | Ctrl+C in the terminal | "Please stop" (interactive) |
| `SIGTERM` | `kill <pid>`, Docker stop, Kubernetes, PM2, systemd | "Please shut down gracefully" |
| `SIGKILL` | `kill -9` | Immediate death; **cannot be caught** |
| `SIGHUP` | Terminal closed | Often used to mean "reload config" |

```javascript
process.on("SIGTERM", () => {
  console.log("SIGTERM received: closing server...");
  // close the HTTP server and database pool here (section 22.22)
});
```

### Process-level error events

```javascript
// Thrown error that nobody caught: the process is in an unknown state
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception", err);
  process.exit(1); // log, then exit; let PM2 / Docker restart a clean process
});

// A Promise rejected and nobody attached .catch or try/await
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection", reason);
  process.exit(1);
});
```

Since Node 15, an unhandled Promise rejection **crashes the process by default**, which is the correct behaviour: a bug that silently continues is worse than a crash that a supervisor restarts.

> **Common mistake:** Using `process.on("uncaughtException")` to keep the server running after any error. After an uncaught exception, objects may be half-updated and connections half-open. The official advice is to log the error, clean up what you can, and exit so a process manager starts a fresh process. Handle expected errors where they happen with `try/catch` instead.

> **In one line:** `process` tells you about the running program (version, arguments, environment, memory) and lets you react to signals and exit with a meaningful code.

## 22.5 Modules: CommonJS and ES modules

A **module** is a file whose variables are private unless it exports them. Node supports two module systems. Chapter 8 compared them from the `package.json` side; here is how they behave at run time.

> **The problem it solved:** JavaScript had no module system when Node was created in 2009. Node adopted **CommonJS**, a community convention using `require()` and `module.exports`, and the whole npm ecosystem grew on it. In 2015, the JavaScript language itself gained an official module system, **ES modules** (ESM), with `import` and `export`. Browsers adopted ESM, and Node added stable support for it in version 12 (2019, unflagged) and later versions. For several years the two systems lived side by side awkwardly. Today ESM is the standard, and modern Node can even `require()` an ES module, which has made mixing them far less painful.

### CommonJS

```javascript
// donor-utils.cjs
const DAYS_BETWEEN_DONATIONS = 90; // private: not exported

function canDonate(lastDonation, now = new Date()) {
  const days = (now - lastDonation) / (1000 * 60 * 60 * 24);
  return days >= DAYS_BETWEEN_DONATIONS;
}

module.exports = { canDonate }; // what other files receive
```

```javascript
// app.cjs
const { canDonate } = require("./donor-utils.cjs"); // synchronous load
const path = require("node:path");                 // core module

console.log(canDonate(new Date("2026-06-01")));
console.log(__dirname, __filename);                // available in CommonJS
```

### ES modules

```javascript
// donor-utils.js  (ESM because package.json has "type": "module")
const DAYS_BETWEEN_DONATIONS = 90;

export function canDonate(lastDonation, now = new Date()) {
  const days = (now - lastDonation) / (1000 * 60 * 60 * 24);
  return days >= DAYS_BETWEEN_DONATIONS;
}

export default { canDonate }; // optional default export
```

```javascript
// app.js
import { canDonate } from "./donor-utils.js"; // the extension is REQUIRED in ESM
import path from "node:path";

console.log(canDonate(new Date("2026-06-01")));
console.log(import.meta.dirname, import.meta.filename); // ESM replacements
console.log(path.join(import.meta.dirname, "data", "cities.json"));

// Top-level await works in ESM
const config = await import("./config.js"); // dynamic import returns a Promise
```

### How Node decides which system a file uses

| File | Treated as |
|---|---|
| `.mjs` | Always ES module |
| `.cjs` | Always CommonJS |
| `.js` with nearest `package.json` `"type": "module"` | ES module |
| `.js` with `"type": "commonjs"` or no `type` field | CommonJS, **unless** the file contains ESM syntax such as `import`/`export`, in which case current Node detects it and runs it as ESM |
| `.ts`, `.mts`, `.cts` | Same rules, after types are stripped |

> **Tip:** Do not rely on automatic detection in real projects. Set `"type": "module"` (or `"commonjs"`) explicitly in `package.json` so every tool, including TypeScript, Jest, Vitest and your bundler, agrees on the module format.

### Key differences

| Feature | CommonJS | ES modules |
|---|---|---|
| Syntax | `require()`, `module.exports` | `import`, `export` |
| Loading | Synchronous, at the line where `require` runs | Parsed first, linked, then evaluated; can be asynchronous |
| File extensions in relative paths | Optional (`./utils`) | Required (`./utils.js`) |
| `__dirname`, `__filename` | Yes | No; use `import.meta.dirname`, `import.meta.filename` |
| Top-level `await` | No | Yes |
| `this` at top level | `module.exports` | `undefined` |
| Strict mode | Only with `"use strict"` | Always strict |
| Static analysis / tree shaking | Hard | Easy; bundlers remove unused exports |
| Using the other kind | `require(esm)` works for ESM without top-level await on current Node | `import cjs from "./x.cjs"` works; named exports are detected when possible |

> **Difference:** **`require()` vs `import`.** `require()` is a normal function call: it runs when that line runs, can be inside an `if`, and returns the module's `module.exports` object synchronously. `import` declarations are hoisted and resolved **before** any code in the file runs, so they cannot be conditional; for conditional or lazy loading you use `await import("./x.js")`, which returns a Promise. In a CommonJS file, the exported object is a live object you can mutate; in ESM, imported bindings are **live, read-only views** of the exporter's variables.

> **Common mistake:** Writing `import { x } from "./utils"` in an ESM project and getting `ERR_MODULE_NOT_FOUND`. ES modules in Node do not guess extensions. Write `./utils.js`, even when the source file is `utils.ts`, because the import refers to the file that will exist after compilation. TypeScript understands this when `module` and `moduleResolution` are set to `nodenext`.

### Module caching and the `node:` prefix

Node loads each module **once** and caches it. A second `require` or `import` of the same file returns the same object. That is why a module that creates a database pool can be imported by ten files and still create only one pool.

Core modules can be written with the `node:` prefix: `import fs from "node:fs"`. The prefix makes it obvious that the module is built in and cannot be confused with an npm package of the same name. Some newer modules, such as `node:test` and `node:sqlite`, exist only with the prefix. Use it everywhere.

> **In one line:** CommonJS uses synchronous `require`/`module.exports`; ES modules use hoisted `import`/`export`, need file extensions, support top-level await, and are the modern standard.

> **Looking ahead:** Several well-known packages, such as `chalk` and `node-fetch`, have already released versions that are ESM-only, and now that modern Node can `require()` an ES module, the cost of publishing only ESM is falling. Expect more libraries to drop their CommonJS builds, and expect new tools and examples to assume `"type": "module"`. CommonJS will not disappear soon, because millions of existing packages and older NestJS projects use it. What to learn now: write your own projects as ES modules, understand the `.js` extension rule and `nodenext` resolution, and know enough CommonJS to read and maintain older code.

## 22.6 Files, paths and the operating system

### `node:path`

Paths are written differently on Linux (`/home/willaye/app`) and Windows (`C:\Users\willaye\app`). The `path` module builds them correctly for the current system. Never join paths with string concatenation.

```javascript
import path from "node:path";

const uploads = path.join(import.meta.dirname, "..", "uploads"); // safe joining
path.resolve("data", "cities.json");   // absolute path from the current working dir
path.basename("/a/b/report.pdf");      // 'report.pdf'
path.extname("photo.final.jpeg");      // '.jpeg'
path.dirname("/a/b/report.pdf");       // '/a/b'
path.parse("/a/b/report.pdf");         // { root, dir, base, ext, name }
path.relative("/a/b", "/a/c/d");       // '../c/d'
path.sep;                              // '/' on Linux, '\\' on Windows
```

> **Difference:** **`path.join` vs `path.resolve`.** `path.join(...parts)` glues segments together with the right separator and tidies `..` and `.`; it stays relative if the first part is relative. `path.resolve(...parts)` works from right to left until it builds an **absolute** path, using the current working directory if needed. Use `join` with `import.meta.dirname` for files next to your code; use `resolve` when you need a guaranteed absolute path.

### `node:fs`: three styles

The `fs` module reads and writes files. It offers three styles of the same functions.

```javascript
// 1. Promise style (use this in application code)
import { readFile, writeFile, mkdir, readdir, stat, rm } from "node:fs/promises";

const raw = await readFile("data/cities.json", "utf8"); // string, not Buffer
const cities = JSON.parse(raw);

await mkdir("reports", { recursive: true });              // like mkdir -p
await writeFile("reports/count.txt", `${cities.length}\n`);
const entries = await readdir("reports", { withFileTypes: true });
const info = await stat("reports/count.txt");             // size, mtime, isFile()
await rm("tmp", { recursive: true, force: true });       // like rm -rf (careful)
```

```javascript
// 2. Callback style (older code, still everywhere in libraries)
import fs from "node:fs";

fs.readFile("data/cities.json", "utf8", (err, raw) => {
  if (err) return console.error("Could not read file:", err.message); // error first
  console.log(JSON.parse(raw).length);
});
```

```javascript
// 3. Synchronous style (blocks the event loop)
import fs from "node:fs";

const raw = fs.readFileSync("config/defaults.json", "utf8");
```

> **Warning:** Synchronous `fs` functions (`readFileSync`, `writeFileSync`, `existsSync`) block the event loop while the disk works. That is fine at **startup** (loading a config file once) and in CLI scripts, but **never inside a request handler**. Ten users downloading a report that uses `readFileSync` on a slow disk will each wait for all the others.

### Handling file errors

File errors carry a `code` property. Check the code, not the message:

```javascript
import { readFile } from "node:fs/promises";

async function readJsonOrDefault(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return fallback; // ENOENT: no such file or directory
    throw err;                                  // EACCES, EISDIR, bad JSON: re-throw
  }
}
```

| Code | Meaning |
|---|---|
| `ENOENT` | No such file or directory |
| `EACCES` / `EPERM` | Permission denied |
| `EEXIST` | File already exists |
| `EISDIR` | Expected a file, found a directory |
| `EMFILE` | Too many open files (often a leak of file handles) |
| `EADDRINUSE` | (network) Port already in use |
| `ECONNREFUSED` | (network) Nothing is listening at that address, e.g. PostgreSQL is down |

> **Common mistake:** Checking `existsSync(file)` and then reading the file. Between the two calls, the file can be deleted or created by another process, which is called a **race condition**. Just try the operation and handle `ENOENT`, as above.

### Watching files

```javascript
import { watch } from "node:fs/promises";

for await (const event of watch("./uploads")) {
  console.log(event.eventType, event.filename); // 'rename' or 'change'
}
```

### `node:os`

```javascript
import os from "node:os";

os.cpus().length;         // number of logical CPU cores
os.availableParallelism(); // the recommended number of parallel workers
os.totalmem();            // bytes of RAM
os.freemem();
os.hostname();
os.homedir();             // '/home/willaye'
os.tmpdir();              // '/tmp'
os.EOL;                   // '\n' on Linux/macOS, '\r\n' on Windows
```

> **In one line:** Use `node:path` to build paths, `node:fs/promises` for file work inside a running server, and check error `code` values such as `ENOENT` instead of parsing messages.

## 22.7 Events and EventEmitter

Much of Node's API is built on one pattern: an object **emits** named events, and other code **listens** for them. This is the **Observer pattern** from Chapter 5. HTTP servers emit `request`, streams emit `data` and `end`, processes emit `SIGTERM`, sockets emit `close`. The class behind all of these is `EventEmitter`.

```javascript
import { EventEmitter } from "node:events";

const bus = new EventEmitter();

// Subscribe
bus.on("donation:created", (donation) => {
  console.log(`Thank-you SMS to donor ${donation.donorId}`);
});
bus.once("donation:created", () => {
  console.log("First donation of the day!"); // runs only once
});

// Publish
bus.emit("donation:created", { id: "d1", donorId: "u42", units: 1 });
bus.emit("donation:created", { id: "d2", donorId: "u77", units: 1 });
```

```text
Thank-you SMS to donor u42
First donation of the day!
Thank-you SMS to donor u77
```

### Facts about EventEmitter that cause bugs

1. **`emit` is synchronous.** Every listener runs immediately, in order of registration, before `emit` returns. If a listener is slow, `emit` is slow.
2. **The `error` event is special.** If something emits `error` and there is **no** `error` listener, the error is thrown and usually crashes the process.
3. **Listeners leak.** Each `on` adds a function that stays until removed. Adding a listener on every request without removing it causes a memory leak. Node prints `MaxListenersExceededWarning` when more than 10 listeners are added for one event, as an early sign.

```javascript
const stream = getSomeStream();

stream.on("error", (err) => console.error("stream failed:", err)); // always add one

function onData(chunk) { /* ... */ }
stream.on("data", onData);
stream.off("data", onData);   // remove (same as removeListener)
```

### Waiting for an event with a Promise

```javascript
import { once, on } from "node:events";

const [donation] = await once(bus, "donation:created");  // wait for the next one

// Async iteration over every future event (stop with break or an AbortSignal)
for await (const [d] of on(bus, "donation:created")) {
  console.log("got", d.id);
}
```

### Extending EventEmitter

```typescript
import { EventEmitter } from "node:events";

// Typed events: the generic maps each event name to its argument list
type DeviceEvents = {
  location: [deviceId: string, lat: number, lng: number];
  offline: [deviceId: string];
};

class DeviceTracker extends EventEmitter<DeviceEvents> {
  report(deviceId: string, lat: number, lng: number) {
    this.emit("location", deviceId, lat, lng);
  }
}

const tracker = new DeviceTracker();
tracker.on("location", (id, lat, lng) => console.log(id, lat, lng)); // fully typed
tracker.report("nox-17", 31.5204, 74.3587);
```

> **Real-world example:** In NOX, a device tracker service can emit `location` and `offline` events. One listener saves the last known location to PostgreSQL, another forwards it to the Socket.IO room for that device's group (Chapter 25), and a third checks geofence alerts. The service that receives GPS updates does not need to know about any of them. NestJS offers the same idea with `@nestjs/event-emitter`.

> **Difference:** **EventEmitter vs a message queue.** An `EventEmitter` lives **inside one process** and is synchronous; if the process crashes, events in progress are lost, and other server instances never hear them. A message queue such as BullMQ on Redis (Chapter 24) or RabbitMQ stores messages **outside** the process, survives restarts, retries failures and is shared by many servers. Use EventEmitter for in-process decoupling; use a queue for work that must not be lost.

> **In one line:** EventEmitter lets objects publish named events to any number of listeners; `emit` is synchronous, `error` needs a listener, and listeners must be removed to avoid leaks.

## 22.8 Buffers: raw binary data

JavaScript strings hold text. Servers also handle **binary data**: images, PDFs, compressed files, encrypted bytes and raw network packets. Node represents binary data with **Buffer**, a fixed-length sequence of bytes. `Buffer` is a subclass of the standard `Uint8Array`.

```javascript
const a = Buffer.from("Salaam", "utf8"); // text → bytes
console.log(a);                // <Buffer 53 61 6c 61 61 6d>  (hex bytes)
console.log(a.length);         // 6 bytes
console.log(a.toString());     // 'Salaam'  (bytes → text, utf8 by default)

const urdu = Buffer.from("سلام");
console.log(urdu.length);      // 8 bytes, but only 4 characters

console.log(a.toString("base64"));   // 'U2FsYWFt'
console.log(a.toString("hex"));      // '53616c61616d'
Buffer.from("U2FsYWFt", "base64").toString(); // 'Salaam'

const zeros = Buffer.alloc(16);          // 16 bytes, filled with 0
const joined = Buffer.concat([a, urdu]); // join buffers
```

> **Common mistake:** Assuming one character is one byte. In UTF-8, English letters take 1 byte, Urdu and Arabic letters take 2, and emoji take 4. If you cut a Buffer in the middle of a multi-byte character, `toString()` produces the replacement character `�`. This matters for ScamShield AI, which handles Urdu text: use `Buffer.byteLength(text)` for sizes and let streams decode text with `setEncoding("utf8")`, which handles characters split across chunks.

> **Warning:** `Buffer.allocUnsafe(size)` is faster than `Buffer.alloc` because it skips zero-filling, but the memory may contain old data from your process, such as passwords or tokens. Only use it when you immediately overwrite every byte.

| Encoding | Use it for |
|---|---|
| `utf8` | Normal text (the default) |
| `base64` | Binary data inside JSON or text, e.g. an image in an API payload |
| `base64url` | Base64 safe for URLs and JWTs (no `+`, `/` or `=`) |
| `hex` | Hashes, debugging bytes |
| `latin1` / `ascii` | Legacy protocols only |

> **In one line:** A Buffer is a fixed array of bytes for binary data; convert to and from text with an explicit encoding, and remember that characters and bytes are not the same length.

> **From the past:** In January 2016 a security advisory was published for **ws**, the most popular WebSocket library for Node. If a program passed a **number** to its `ping()` method where text was expected, the library called the old `new Buffer(number)` constructor, which returned that many bytes of uninitialised memory. That memory was then sent over the network, so it could leak data left behind by earlier work, such as tokens. The real problem was the constructor itself, which did two very different things depending on the type of its argument. Node added `Buffer.from`, `Buffer.alloc` and `Buffer.allocUnsafe` that year and later deprecated `new Buffer()`. The lesson for you: prefer APIs whose name says exactly what they do, and validate the type of every value before it reaches low-level code.

## 22.9 Streams and backpressure

### Why streams exist

Imagine an admin downloads a CSV of 2 million BloodBridge donations. If you build the whole file as one string in memory, the server needs hundreds of megabytes for one request, and the user waits until everything is built before the first byte arrives. Ten admins doing it at once can crash the server.

A **stream** processes data **piece by piece**, in **chunks**, as it flows. Memory stays small and constant, and the first bytes arrive immediately.

> **Analogy:** Loading a whole file into memory is filling a bathtub with buckets and then carrying the bathtub to the garden. A stream is a **hose**: water flows from the tap to the garden continuously, and the amount of water in the hose at any moment is small.

### The four kinds of stream

| Kind | Data flows | Examples |
|---|---|---|
| **Readable** | Out of it | `fs.createReadStream`, an HTTP **request** on the server, `process.stdin` |
| **Writable** | Into it | `fs.createWriteStream`, an HTTP **response** on the server, `process.stdout` |
| **Duplex** | Both ways, independently | A TCP socket, a WebSocket |
| **Transform** | In, changed, out | `zlib.createGzip()`, a CSV parser, encryption |

```javascript
import { createReadStream } from "node:fs";

const stream = createReadStream("donations.csv", {
  encoding: "utf8",
  highWaterMark: 64 * 1024, // chunk size: 64 KB
});

stream.on("data", (chunk) => console.log("chunk of", chunk.length, "characters"));
stream.on("end", () => console.log("finished"));
stream.on("error", (err) => console.error("read failed", err));
```

Readable streams are also **async iterables**, which is usually the clearest way to consume them:

```javascript
for await (const chunk of createReadStream("donations.csv", { encoding: "utf8" })) {
  // process each chunk; the loop waits for the next one
}
```

### Backpressure

What if data comes in faster than it can go out? A file on a fast SSD can be read at 2 GB/s, but a user on a mobile network downloads at 2 MB/s. Without control, the server would read the whole file into memory waiting to be sent. **Backpressure** is the mechanism that slows the producer down to the speed of the consumer.

```text
Readable (fast disk)          Writable (slow network)
      │   chunk                      ▲
      ├──────────► write(chunk) ─────┤ returns true  → keep sending
      │                              │
      ├──────────► write(chunk) ─────┤ returns FALSE → internal buffer is full
      │   PAUSE                      │                (above highWaterMark)
      │                              │
      │ ◄───────── 'drain' event ────┘ buffer emptied → RESUME reading
```

Every Writable has an internal buffer limit called **`highWaterMark`**. `writable.write(chunk)` returns `false` when the buffer is full; the producer must stop and wait for the `drain` event. Doing that by hand is error-prone. **`pipeline`** does it for you, and it also passes errors along and closes every stream when one fails.

```javascript
// gzip-file.js: compress a large file with constant memory
import { createReadStream, createWriteStream } from "node:fs";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";

await pipeline(
  createReadStream("donations.csv"),     // Readable
  createGzip(),                          // Transform
  createWriteStream("donations.csv.gz"), // Writable
);
console.log("compressed");
```

> **Common mistake:** Using `readable.pipe(writable)` and forgetting errors. `.pipe()` handles backpressure but does **not** forward errors or destroy the other streams when one fails, which leaks file handles and can leave half-written files. Use `pipeline` from `node:stream/promises` and wrap it in `try/catch`.

### Writing your own Transform

```javascript
// csv-transform.js
import { Transform } from "node:stream";

// Turns objects into CSV lines. objectMode lets chunks be objects, not bytes.
export function toCsv(columns) {
  let headerSent = false;
  return new Transform({
    writableObjectMode: true, // input: objects
    transform(row, _encoding, callback) {
      let out = "";
      if (!headerSent) {
        out += columns.join(",") + "\n";
        headerSent = true;
      }
      out += columns.map((c) => JSON.stringify(row[c] ?? "")).join(",") + "\n";
      callback(null, out); // push the CSV text downstream
    },
  });
}
```

### Streaming to an HTTP response

The HTTP response object is a Writable stream, so you can pipeline straight into it:

```javascript
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { toCsv } from "./csv-transform.js";

// rowsGenerator yields database rows one batch at a time (see section 22.21)
async function* rowsGenerator() {
  yield { id: 1, bloodGroup: "O-", city: "Lahore" };
  yield { id: 2, bloodGroup: "A+", city: "Karachi" };
}

export async function exportDonations(req, res) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="donations.csv"');
  await pipeline(Readable.from(rowsGenerator()), toCsv(["id", "bloodGroup", "city"]), res);
}
```

`Readable.from()` turns any iterable or async iterable into a Readable stream, so a database cursor or async generator becomes a stream with backpressure for free: the generator is not asked for the next batch until the network has room.

> **Difference:** **Node streams vs Web Streams.** Node streams (`node:stream`) are the original API used by `fs`, `http`, `zlib` and most npm packages. **Web Streams** (`ReadableStream`, `WritableStream`, `TransformStream`) are the browser standard, used by `fetch()` response bodies, Next.js Route Handlers and edge runtimes. They solve the same problem with different APIs. Convert between them with `Readable.fromWeb(webStream)` and `Readable.toWeb(nodeStream)`.

> **In one line:** Streams move data in small chunks with constant memory, backpressure slows fast producers to the consumer's pace, and `pipeline` connects streams safely with error handling.

## 22.10 crypto, child processes and worker threads

### `node:crypto`

```javascript
import crypto from "node:crypto";

crypto.randomUUID();                               // 'f3a1c...' for IDs
crypto.randomBytes(32).toString("base64url");      // a secure random token
crypto.randomInt(100000, 1000000);                 // a 6-digit OTP code

// Hash: one-way fingerprint of data (for checksums, ETags, cache keys)
crypto.createHash("sha256").update("hello").digest("hex");

// HMAC: hash with a secret key (for signing webhooks, verifying payloads)
const signature = crypto
  .createHmac("sha256", process.env.WEBHOOK_SECRET)
  .update(JSON.stringify({ event: "payment.succeeded" }))
  .digest("hex");

// Constant-time comparison: prevents timing attacks when checking signatures
function safeEqual(a, b) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}
```

Password hashing is a special case. A plain SHA-256 of a password is far too fast to compute, so attackers can try billions of guesses per second. Use a deliberately slow algorithm: Node has `crypto.scrypt` built in, and NestJS projects usually use **argon2** or **bcrypt** (Chapter 24).

```javascript
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt); // runs on the libuv thread pool

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [saltHex, keyHex] = stored.split(":");
  const key = await scryptAsync(password, Buffer.from(saltHex, "hex"), 64);
  return timingSafeEqual(key, Buffer.from(keyHex, "hex"));
}
```

> **Warning:** Never compare secrets, tokens or signatures with `===`. A normal comparison stops at the first different character, so it takes slightly longer the more characters match. An attacker who can measure response times can discover a secret one character at a time. Use `crypto.timingSafeEqual`.

### `node:child_process`

A **child process** is a separate program started by your Node process, such as `pg_dump`, `ffmpeg`, `git` or a Python script.

```javascript
import { execFile, spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// execFile: run a program, collect its whole output (small outputs)
const { stdout } = await execFileAsync("git", ["rev-parse", "--short", "HEAD"]);
console.log("deployed commit:", stdout.trim());

// spawn: stream the output (large or long-running programs)
const dump = spawn("pg_dump", ["--format=custom", "bloodbridge"]);
dump.stdout.pipe(createWriteStream("backup.dump"));
dump.on("close", (code) => console.log("pg_dump exited with", code));
```

> **Warning:** `exec("convert " + userFileName)` passes the string to a **shell**, so a file name like `x.png; rm -rf ~` runs a second command. This is **command injection**. Use `execFile` or `spawn` with an **array of arguments**, which does not go through a shell, and validate user input before it reaches any command.

| Function | Shell? | Output | Use for |
|---|---|---|---|
| `exec` | Yes | Buffered | Quick trusted commands only |
| `execFile` | No | Buffered | Running a program with arguments, small output |
| `spawn` | No (by default) | Streamed | Long-running or large output |
| `fork` | No | IPC channel to a Node child | Running another Node script that sends messages back |

### `node:worker_threads`

Child processes are heavy: each is a whole new program. For CPU-heavy JavaScript, such as resizing an image in pure JS, parsing a 200 MB JSON file or computing statistics, use a **worker thread**: a second V8 instance with its own event loop, inside the same process.

```javascript
// heavy-worker.js: runs in a separate thread
import { parentPort, workerData } from "node:worker_threads";

function countPrimes(limit) {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) count++;
  }
  return count;
}

parentPort.postMessage(countPrimes(workerData.limit)); // send the result back
```

```javascript
// main.js: the event loop stays free while the worker computes
import { Worker } from "node:worker_threads";

function runWorker(limit) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./heavy-worker.js", import.meta.url), {
      workerData: { limit },
    });
    worker.once("message", resolve);
    worker.once("error", reject);
  });
}

console.log("primes:", await runWorker(5_000_000));
```

Workers do not share normal JavaScript objects; they exchange messages, which are copied with the structured clone algorithm. They can share memory explicitly with `SharedArrayBuffer`. Creating a worker costs tens of milliseconds, so production code keeps a **pool** of workers (for example with the `piscina` package) instead of creating one per request.

> **Difference:** **worker threads vs child processes vs cluster.** **Worker threads** run extra JavaScript threads inside one process; use them for CPU-heavy JavaScript. **Child processes** run separate programs, possibly not Node at all; use them for tools like `pg_dump` or `ffmpeg`. **Cluster** (section 22.22) starts several copies of your whole server, one per CPU core, sharing one port; use it to serve more HTTP traffic.

> **In one line:** Use `crypto` for secure randomness, hashing and safe comparison, `child_process` with argument arrays for external programs, and worker threads to keep CPU-heavy JavaScript off the event loop.

> **Looking ahead:** By default a Node process can read any file, start any program and open any network connection that its user account allows. Node now has a **Permission Model**: started with the `--permission` flag, a process can only touch the files, child processes and workers you allow on the command line. Deno has worked this way from the start, and supply-chain attacks keep showing why it matters. Expect permission flags to appear in Dockerfiles and deployment guides as the feature matures and frameworks test against it. What to learn now: list exactly what your server needs to access, such as one uploads folder and no child processes, and apply least privilege at the operating system and container level today.

## 22.11 Environment variables and configuration

**Configuration** is everything that changes between environments (your laptop, staging, production) while the code stays the same: database URLs, API keys, ports, feature flags. The standard place for it is **environment variables** (Chapter 3), a rule popularised by the Twelve-Factor App guidelines.

```javascript
console.log(process.env.PORT);         // always a string, or undefined
console.log(process.env.NODE_ENV);     // 'development', 'production', 'test'
```

### `.env` files with `--env-file`

During development, you keep variables in a `.env` file. For years this needed the `dotenv` package; current Node reads `.env` files itself.

```ini
# .env (never committed to Git)
PORT=4000
DATABASE_URL=postgresql://bloodbridge:secret@localhost:5432/bloodbridge
JWT_SECRET=change-me-in-production
CORS_ORIGINS=http://localhost:3000,https://bloodbridge.pk
```

```bash
node --env-file=.env dist/server.js
node --env-file-if-exists=.env.local --env-file=.env dist/server.js   # optional file
```

```javascript
// Or load it from code
process.loadEnvFile(".env"); // throws if the file is missing
```

Variables already set in the real environment (for example by Docker, Railway or your shell) **win** over values in the file, which is what you want in production.

> **Common mistake:** Treating `process.env` values as numbers or booleans. `process.env.PORT` is the string `"4000"`, and `process.env.DEBUG === true` is always `false`, because `"true"` is a string. Worse, a missing variable is `undefined`, and the app may run for hours before the first code path that needs it fails. Parse and validate all configuration **once, at startup**.

### Validating configuration with Zod

```typescript
// src/config.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000), // "4000" → 4000
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((s) => s.split(",").map((o) => o.trim())), // → string[]
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(z.prettifyError(parsed.error)); // readable list of every problem
  process.exit(1); // fail fast, before the server accepts traffic
}

export const config = parsed.data; // fully typed: config.PORT is a number
export type Config = typeof config;
```

Every other file imports `config` instead of reading `process.env`. A typo in a variable name becomes a startup error instead of a production incident, and TypeScript knows the exact type of every setting.

> **Tip:** Commit a `.env.example` file with every variable name and a safe dummy value, and add `.env` to `.gitignore` (Chapter 8). A new developer copies it with `cp .env.example .env` and fills in real values.

> **Warning:** Never log `process.env` or the whole `config` object, and never send it in an error response. Logs are stored for months and read by many people and tools. If a secret is ever committed to Git, consider it leaked: rotate it immediately (Chapter 32 shows how to remove it from history).

> **In one line:** Read configuration from environment variables, load `.env` with `--env-file` in development, and validate everything once at startup into a typed `config` object.

## 22.12 An HTTP server with plain `node:http`

Before using any framework, build a server with only Node's `http` module. Every framework, Express, Fastify and NestJS included, is built on top of exactly these objects.

### The smallest server

```javascript
// server.js
import http from "node:http";

const server = http.createServer((req, res) => {
  // This function runs once for EVERY request.
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end("Hello from Node\n"); // send the body and finish the response
});

server.listen(4000, () => {
  console.log("Listening on http://localhost:4000");
});
```

```bash
node server.js
curl -i http://localhost:4000/
```

```text
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Date: Sat, 07 Nov 2026 07:30:00 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 16

Hello from Node
```

| Object | Class | What it is |
|---|---|---|
| `req` | `http.IncomingMessage` | A **Readable stream** of the request body, plus `method`, `url`, `headers` |
| `res` | `http.ServerResponse` | A **Writable stream** for the response, plus `statusCode`, `setHeader`, `end` |
| `server` | `http.Server` | An EventEmitter; emits `request`, `connection`, `close`, `error` |

### Routing and JSON by hand

```javascript
// server.js: a tiny donor API without a framework
import http from "node:http";

const donors = [
  { id: 1, name: "Ayesha", bloodGroup: "O-", city: "Lahore" },
  { id: 2, name: "Bilal", bloodGroup: "A+", city: "Karachi" },
];

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body), // bytes, not characters
  });
  res.end(body);
}

// The body arrives as a stream of chunks; collect them, with a size limit.
async function readJsonBody(req, limitBytes = 100_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limitBytes) throw Object.assign(new Error("Body too large"), { status: 413 });
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    // req.url is only the path and query, e.g. '/donors?city=Lahore'
    const url = new URL(req.url, `http://${req.headers.host}`);
    const parts = url.pathname.split("/").filter(Boolean); // ['donors', '2']

    if (req.method === "GET" && url.pathname === "/donors") {
      const city = url.searchParams.get("city");
      const result = city ? donors.filter((d) => d.city === city) : donors;
      return sendJson(res, 200, result);
    }

    if (req.method === "GET" && parts[0] === "donors" && parts.length === 2) {
      const donor = donors.find((d) => d.id === Number(parts[1]));
      return donor ? sendJson(res, 200, donor) : sendJson(res, 404, { error: "Not found" });
    }

    if (req.method === "POST" && url.pathname === "/donors") {
      const body = await readJsonBody(req);
      if (typeof body.name !== "string" || typeof body.bloodGroup !== "string") {
        return sendJson(res, 400, { error: "name and bloodGroup are required" });
      }
      const donor = { id: donors.length + 1, ...body };
      donors.push(donor);
      return sendJson(res, 201, donor);
    }

    sendJson(res, 404, { error: `Cannot ${req.method} ${url.pathname}` });
  } catch (err) {
    sendJson(res, err.status ?? 500, { error: err.status ? err.message : "Internal error" });
  }
});

server.listen(4000, () => console.log("http://localhost:4000"));
```

```bash
curl localhost:4000/donors?city=Lahore
curl -X POST localhost:4000/donors -H "Content-Type: application/json" \
  -d '{"name":"Sana","bloodGroup":"B+","city":"Multan"}'
```

This works, but look at what you had to write yourself: URL parsing, route matching, extracting the ID, reading and limiting the body stream, JSON parsing, content headers, error handling. A real API also needs CORS headers, security headers, logging, authentication, validation and file uploads. Every project would reinvent all of it, slightly differently. That is the problem frameworks solve.

> **Note:** Node also has a built-in `fetch()` client, so a server can call other APIs without any package: `const r = await fetch("https://api.example.com"); const data = await r.json();`. It supports `AbortSignal.timeout(5000)` for timeouts.

> **In one line:** `node:http` gives you a request stream and a response stream for every request; everything else, routing, parsing and errors, is up to you, which is why frameworks exist.

## 22.13 Express: the first app

> **The problem it solved:** In 2010, **TJ Holowaychuk** released **Express**, inspired by Ruby's Sinatra framework. It added a thin, flexible layer on top of `node:http`: a router that matches methods and paths, helpers such as `res.json()` and `req.params`, and above all **middleware**, a chain of small functions that each handle one concern (logging, parsing, authentication) before the route runs. Express became the default Node web framework and the base for many others, including NestJS. After a long gap, **Express 5.0** was released in October 2024, and 5.1 became the default `latest` version on npm in March 2025. Express 5 removed old APIs, requires a modern Node version, handles rejected Promises from async handlers, and uses a safer route-matching syntax.

### Installing

```bash
mkdir bloodbridge-express && cd bloodbridge-express
npm init -y
npm pkg set type=module                 # use ES modules
npm install express
npm install --save-dev typescript tsx @types/node @types/express
npx tsc --init
```

> **Note:** Express is written in JavaScript and does not ship its own TypeScript types. The `@types/express` package, maintained by the community, provides them. Install the `@types/express` version that matches your major Express version (5.x for Express 5).

### Hello Express

```typescript
// src/server.ts
import express from "express";

const app = express();          // create the application object

app.get("/", (req, res) => {    // a route: method + path + handler
  res.send("Hello from Express");
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() }); // sets JSON headers for you
});

const PORT = Number(process.env.PORT ?? 4000);

app.listen(PORT, (error) => {
  if (error) throw error;       // Express 5 passes listen errors (e.g. EADDRINUSE) here
  console.log(`API on http://localhost:${PORT}`);
});
```

```bash
npx tsx watch src/server.ts
curl localhost:4000/health
```

Compare this with section 22.12: `res.json()` serialises, sets `Content-Type` and `Content-Length`, and ends the response in one call. `app.listen()` creates the `http.Server` for you and returns it.

> **Difference:** **`app` vs `server`.** The Express `app` is a **request handler function** with extra methods; it does not listen on anything by itself. `app.listen()` is a shortcut for `http.createServer(app).listen(...)` and returns the Node `http.Server`. You need the `server` object to close the server during shutdown and to attach Socket.IO (Chapter 25). Writing `const server = http.createServer(app)` explicitly makes that clear.

### The request and response objects

Express wraps Node's `req` and `res` and adds properties and methods. The originals are still there, so `req.headers` and `res.setHeader` still work.

| `req` property | Example request `GET /donors/7?city=Lahore` | Value |
|---|---|---|
| `req.method` | | `'GET'` |
| `req.path` | | `'/donors/7'` |
| `req.originalUrl` | | `'/donors/7?city=Lahore'` |
| `req.params` | route `/donors/:id` | `{ id: '7' }` |
| `req.query` | | `{ city: 'Lahore' }` |
| `req.body` | needs a body parser | parsed JSON, or `undefined` |
| `req.headers` / `req.get("x")` | | all headers / one header (case-insensitive) |
| `req.ip` | | client IP (see `trust proxy` in section 22.18) |
| `req.cookies` | needs `cookie-parser` | parsed cookies |

| `res` method | What it does |
|---|---|
| `res.status(201)` | Sets the status code; returns `res` so you can chain |
| `res.json(data)` | Sends JSON with the right headers |
| `res.send(body)` | Sends a string, Buffer or object |
| `res.sendStatus(204)` | Sends only a status code with its standard text |
| `res.set("X-Total-Count", "42")` | Sets a header |
| `res.cookie(name, value, options)` | Sets a cookie |
| `res.redirect(302, "/login")` | Redirects |
| `res.sendFile(absolutePath)` | Streams a file with the right content type |
| `res.download(path, name)` | Sends a file as an attachment |
| `res.locals` | An object for passing data between middleware during one request |

> **Common mistake:** Sending two responses for one request, for example calling `res.json()` inside an `if` and then again after it. The second call throws `ERR_HTTP_HEADERS_SENT: Cannot set headers after they are sent to the client`. Always `return res.json(...)` when you respond early, so the function stops there.

> **In one line:** Express wraps `node:http` with a router, convenient `req`/`res` helpers and a middleware chain; `app.listen` creates the actual HTTP server.

> **From the past:** In 2014 **TJ Holowaychuk**, who created Express, moved away from Node to work mainly in Go. Around the same time the Express repository was transferred to **StrongLoop**, a company that sold Node tooling, and many community members objected that a commercial company now controlled the most used Node framework. StrongLoop was bought by IBM in 2015, and in 2016 Express moved to the Node.js Foundation, a neutral home. Development slowed for years, which is part of why Express 5 took so long to arrive. The lesson for you: before you build on a library, check who maintains it, how often it is released and who owns it, because even the most popular package depends on a few people.

## 22.14 Routing in depth

### Methods and paths

```typescript
app.get("/donors", listDonors);          // read a list
app.get("/donors/:id", getDonor);        // read one
app.post("/donors", createDonor);        // create
app.patch("/donors/:id", updateDonor);   // partial update
app.put("/donors/:id", replaceDonor);    // full replace
app.delete("/donors/:id", deleteDonor);  // delete
app.all("/legacy", (req, res) => res.sendStatus(410)); // any method
```

Express checks routes **in the order they were registered** and runs the first one whose method and path match.

### Route parameters

A segment that starts with `:` is a **route parameter**. Its value is a **string** in `req.params`.

```typescript
app.get("/cities/:city/donors/:bloodGroup", (req, res) => {
  const { city, bloodGroup } = req.params; // both strings
  res.json({ city, bloodGroup });
});
// GET /cities/Lahore/donors/O- → { "city": "Lahore", "bloodGroup": "O-" }
```

### Express 5 path syntax

Express 5 uses version 8 of the `path-to-regexp` library, which removed several confusing patterns from Express 4.

| Goal | Express 4 | Express 5 |
|---|---|---|
| Match anything after a prefix | `/files/*` | `/files/*splat` (wildcards **must** have a name) |
| Also match the prefix itself | `/files/*` | `/files{/*splat}` |
| Optional parameter | `/donors/:id?` | `/donors{/:id}` |
| Optional segment with extension | `/report.:ext?` | `/report{.:ext}` |
| Regular expression in a path string | `/:id(\\d+)` | Not supported; validate in the handler or use a `RegExp` object as the path |

```typescript
// Express 5: catch-all inside a section
app.get("/files/*splat", (req, res) => {
  // GET /files/reports/2026/june.pdf → splat = ['reports', '2026', 'june.pdf']
  res.json({ parts: req.params.splat });
});

// Optional parameter with braces
app.get("/stats{/:year}", (req, res) => {
  res.json({ year: req.params.year ?? "all" });
});
```

> **Common mistake:** Upgrading from Express 4 and keeping `app.get("*", ...)` for a catch-all. Express 5 throws `TypeError: Missing parameter name` at startup. Write `app.get("/*splat", ...)`, or `"/{*splat}"` to include `/` itself. For a 404 handler, a final `app.use((req, res) => ...)` with no path is simpler (section 22.17).

### Query strings

`req.query` holds the parsed query string. Values are strings (or arrays of strings when a key repeats).

```typescript
// GET /donors?city=Lahore&bloodGroup=O-&page=2
app.get("/donors", (req, res) => {
  const city = req.query.city;            // 'Lahore' (type: string | string[] | ...)
  const page = Number(req.query.page ?? 1); // convert yourself, or validate with Zod
  res.json({ city, page });
});
```

In Express 5, the default query parser is `"simple"`, which does not build nested objects from keys like `filter[city]=Lahore`. Nested parsing was a source of security problems, because attackers could send objects where you expected strings. If you need it, enable it explicitly with `app.set("query parser", "extended")`, and validate the result.

> **Warning:** Never trust the **type** of `req.query`, `req.params` or `req.body` values. `?bloodGroup=O-&bloodGroup=A+` makes `req.query.bloodGroup` an **array**. A body field you expect to be a string can be an object such as `{ "$gt": "" }`, which is the root of NoSQL injection in MongoDB apps. Validate every input with a schema (section 22.19).

### `express.Router`: grouping routes

A **Router** is a mini-application with its own routes and middleware. You mount it on a path prefix.

```typescript
// src/routes/donors.routes.ts
import { Router } from "express";

export const donorsRouter = Router();

donorsRouter.get("/", (req, res) => res.json([]));          // GET  /api/donors
donorsRouter.get("/:id", (req, res) => res.json({ id: req.params.id })); // /api/donors/7
donorsRouter.post("/", (req, res) => res.status(201).json(req.body));

// Chain methods on one path
donorsRouter
  .route("/:id/availability")
  .get((req, res) => res.json({ available: true }))
  .put((req, res) => res.sendStatus(204));
```

```typescript
// src/app.ts
import express from "express";
import { donorsRouter } from "./routes/donors.routes.js";

const app = express();
app.use("/api/donors", donorsRouter); // every donorsRouter path is now under /api/donors
```

### Route order and shadowing

```typescript
donorsRouter.get("/:id", getDonor);       // registered first
donorsRouter.get("/nearby", getNearby);   // never reached: "nearby" matches :id
```

`GET /api/donors/nearby` matches `/:id` with `id = "nearby"`. Register **specific paths before parameter paths**, or the parameter route will swallow them.

> **Real-world example:** In BloodBridge, `GET /api/requests/open` (all open blood requests) must be declared before `GET /api/requests/:id`. A mobile developer once reported "invalid ID: open" errors from the Flutter app; the cause was exactly this ordering. NestJS has the same rule because it registers routes on Express in declaration order.

> **In one line:** Routes match in registration order by method and path; `:param` values and query values are strings, Express 5 needs named wildcards, and Routers group related routes under a prefix.

## 22.15 Reading the request body and sending responses

### Body parsers

The request body is a stream (section 22.12). Express does not read it unless you add **body-parsing middleware**. In Express 5, `req.body` is `undefined` until a parser runs.

```typescript
app.use(express.json({ limit: "100kb" }));                 // Content-Type: application/json
app.use(express.urlencoded({ extended: false, limit: "100kb" })); // HTML form posts
app.use(express.text());                                   // text/plain
app.use(express.raw({ type: "application/octet-stream" })); // Buffer
```

Each parser only runs when the request's `Content-Type` matches. If a Flutter app sends JSON without `Content-Type: application/json`, `express.json()` ignores it and `req.body` stays `undefined`.

> **Common mistake:** Forgetting `app.use(express.json())` and then wondering why `req.body` is `undefined` in a POST route. The second most common version: adding the parser **after** the routes. Middleware runs in order, so the parser must be registered before any route that reads the body.

> **Warning:** Keep the `limit` small. Without a limit, a client can send a huge JSON body that the server must hold in memory and parse, using CPU and RAM for every other user. File uploads should not go through `express.json()` at all; use streaming multipart handling with a library such as Multer (Chapter 24).

### Webhooks need the raw body

Payment providers and services such as GitHub sign the **exact bytes** of a webhook body. If `express.json()` parses and you re-serialise, the bytes may differ and the signature check fails. Mount the raw parser only on the webhook route:

```typescript
import crypto from "node:crypto";

app.post("/webhooks/payments", express.raw({ type: "application/json" }), (req, res) => {
  const expected = crypto
    .createHmac("sha256", process.env.WEBHOOK_SECRET ?? "")
    .update(req.body) // req.body is a Buffer here
    .digest("hex");
  const received = req.get("x-signature") ?? "";
  const ok =
    expected.length === received.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received));
  if (!ok) return res.sendStatus(401);
  const event = JSON.parse(req.body.toString("utf8"));
  res.sendStatus(200);
});
```

### Status codes

Chapter 2 covered HTTP status codes. The ones an API uses daily:

| Code | When to send it |
|---|---|
| `200 OK` | Successful GET, PATCH or PUT with a body |
| `201 Created` | A POST created a resource; include it in the body (and a `Location` header) |
| `204 No Content` | Success with no body, e.g. DELETE |
| `400 Bad Request` | The input is invalid (validation failed, malformed JSON) |
| `401 Unauthorized` | Not logged in, or the token is missing or invalid |
| `403 Forbidden` | Logged in but not allowed |
| `404 Not Found` | The route or the resource does not exist |
| `409 Conflict` | Duplicate, e.g. email already registered |
| `413 Content Too Large` | Body exceeds the limit |
| `422 Unprocessable Content` | Valid format but breaks a business rule (some APIs use 400 for this) |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Internal Server Error` | An unexpected bug; never expose details |
| `503 Service Unavailable` | Shutting down, overloaded, or a dependency is down |

```typescript
res.status(201).location(`/api/donors/${donor.id}`).json(donor);
res.sendStatus(204);
res.status(409).json({ error: "EMAIL_TAKEN", message: "This email is already registered" });
```

> **In one line:** Add `express.json()` before your routes (with a size limit), use the raw body only for signed webhooks, and answer with precise status codes.

## 22.16 Middleware in depth

### What middleware is

A **middleware** is a function with the signature `(req, res, next)`. Express keeps all middleware and routes in **one ordered list**, called the **stack**. For each request, it walks the list from the top. Each function can:

1. Read or change `req` and `res` (add `req.user`, set a header).
2. **End the request** by sending a response.
3. **Pass control** to the next matching function by calling `next()`.
4. **Report an error** by calling `next(err)` (or, in Express 5, by throwing or rejecting).

```text
Request: POST /api/donors
   │
   ▼
┌─────────────────┐ next()
│ requestId       │───────┐
└─────────────────┘       ▼
                ┌─────────────────┐ next()
                │ logger (pino)   │───────┐
                └─────────────────┘       ▼
                              ┌─────────────────┐ next()
                              │ express.json()  │───────┐
                              └─────────────────┘       ▼
                                          ┌─────────────────────┐ next()
                                          │ requireAuth         │──────┐
                                          │ (may respond 401)   │      ▼
                                          └─────────────────────┘ ┌──────────┐
                                                                  │ route    │
                                                                  │ handler  │
                                                                  │ res.json │
                                                                  └──────────┘
   If anyone calls next(err) or throws → jump to error-handling middleware
```

> **Analogy:** Middleware is an **airport security line**. Each desk does one check: ticket, passport, bag scan, body scan. Each officer either waves you on to the next desk (`next()`), stops you and sends you back (`res.status(401)`), or calls a supervisor because something is wrong (`next(err)`). The order of the desks is fixed, and the gate (your route handler) is only reached if every desk lets you through.

### Writing middleware

```typescript
// src/middleware/request-id.ts
import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";

export function requestId(req: Request, res: Response, next: NextFunction) {
  // Reuse an ID from a proxy if present, otherwise create one
  const id = req.get("x-request-id") ?? randomUUID();
  res.locals.requestId = id;           // available to later middleware and handlers
  res.setHeader("X-Request-Id", id);   // the client can quote it in a bug report
  next();                              // hand over to the next function
}
```

```typescript
// src/middleware/timing.ts: runs code BEFORE and AFTER the handler
import type { Request, Response, NextFunction } from "express";

export function timing(req: Request, res: Response, next: NextFunction) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    // 'finish' fires after the response has been handed to the OS
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
}
```

Express middleware has no built-in "after" step; to run code after the response, you listen for the response's `finish` (or `close`) event, as above.

### How `next()` works

Inside Express, `next` is a function that moves an index forward through the stack and calls the next layer whose path and method match. Very simplified:

```javascript
// A much-simplified model of Express's dispatcher
function handle(stack, req, res) {
  let index = 0;
  function next(err) {
    const layer = stack[index++];
    if (!layer) return finalHandler(err, req, res); // default 404 / 500
    if (!layer.matches(req)) return next(err);      // skip layers that don't match
    const isErrorHandler = layer.fn.length === 4;   // (err, req, res, next)
    if (err && !isErrorHandler) return next(err);   // skip normal middleware on error
    if (!err && isErrorHandler) return next();      // skip error handlers if no error
    try {
      const result = err ? layer.fn(err, req, res, next) : layer.fn(req, res, next);
      if (result?.then) result.then(undefined, next); // Express 5: rejected Promise → next(err)
    } catch (e) {
      next(e);                                        // a synchronous throw → next(err)
    }
  }
  next();
}
```

The important consequences:

- If a middleware neither responds nor calls `next()`, the request **hangs** until the client times out.
- Error handlers are recognised **by having four parameters**.
- Once an error is passed, normal middleware is skipped until an error handler is found.

> **Common mistake:** Forgetting to call `next()` in a custom middleware, usually in one branch of an `if`. The request never reaches the route and the Flutter app shows a spinner until its timeout. Every path through a middleware must either send a response or call `next`. Also, calling `next()` **and then** sending a response leads to `ERR_HTTP_HEADERS_SENT`.

### Where middleware can be attached

```typescript
app.use(requestId);                         // every request
app.use("/api", apiLimiter);                // every request whose path starts with /api
donorsRouter.use(requireAuth);              // every route in this router
app.get("/admin/stats", requireAuth, requireRole("admin"), getStats); // one route
```

`app.use(path, fn)` matches the path **as a prefix**: `app.use("/api", fn)` runs for `/api`, `/api/donors` and `/api/donors/7`. Inside `fn`, `req.path` has the prefix removed (`/donors/7`) and `req.baseUrl` holds it (`/api`).

> **Difference:** **`app.use()` vs `app.get()`.** `app.use(path, fn)` matches **any method** and treats the path as a **prefix**; it is for middleware and for mounting routers. `app.get(path, fn)` matches only `GET` (and `HEAD`) and the **whole** path; it is for route handlers. Putting a handler in `app.use("/donors", ...)` means `POST /donors/anything` also reaches it.

### Middleware factories

Middleware that needs options is written as a function that **returns** middleware:

```typescript
// src/middleware/require-role.ts
import type { Request, Response, NextFunction } from "express";

type Role = "donor" | "hospital" | "admin";

export function requireRole(...allowed: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = res.locals.user?.role as Role | undefined; // set earlier by requireAuth
    if (!role) return res.status(401).json({ error: "UNAUTHENTICATED" });
    if (!allowed.includes(role)) return res.status(403).json({ error: "FORBIDDEN" });
    next();
  };
}

// usage
app.delete("/api/donors/:id", requireAuth, requireRole("admin"), deleteDonor);
```

`express.json({ limit })`, `cors(options)` and `rateLimit(options)` are all factories of this kind.

### The recommended order

```typescript
const app = express();
app.set("trust proxy", 1);         // 0. settings (behind one proxy such as Nginx)
app.use(requestId);                // 1. request ID first, so every log has it
app.use(httpLogger);               // 2. logging early, to log even rejected requests
app.use(helmet());                 // 3. security headers on every response
app.use(cors(corsOptions));        // 4. CORS before anything that might reject
app.use("/api", apiLimiter);       // 5. rate limiting before expensive work
app.use(express.json({ limit: "100kb" })); // 6. body parsing
app.use("/api", apiRouter);        // 7. routes (auth inside routers or per route)
app.use(notFound);                 // 8. 404 for anything unmatched
app.use(errorHandler);             // 9. error handler LAST
```

> **Key idea:** In Express, **order is behaviour**. The same middleware in a different position gives a different app: a logger after the routes never logs, CORS after the rate limiter means rate-limited responses lack CORS headers so the browser hides the real error, and an error handler that is not last never sees errors from routes registered after it.

> **In one line:** Middleware are `(req, res, next)` functions run in registration order; each must respond or call `next()`, and `next(err)` jumps to the error handlers.

## 22.17 Error handling

### Error-handling middleware

An error handler has **four parameters**: `(err, req, res, next)`. Express calls it when any earlier function calls `next(err)`, throws synchronously, or (in Express 5) returns a rejected Promise.

```typescript
// src/errors.ts: an error class that carries an HTTP status
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const NotFound = (what: string) => new HttpError(404, "NOT_FOUND", `${what} not found`);
```

```typescript
// src/middleware/error-handler.ts
import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors.js";

export function notFound(req: Request, res: Response) {
  res.status(404).json({ error: "NOT_FOUND", message: `Cannot ${req.method} ${req.path}` });
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err); // a response already started: let Express close it

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.code,
      message: err.message,
      details: err.details,
      requestId: res.locals.requestId,
    });
  }

  // Errors created by body-parser have a status, e.g. 400 bad JSON, 413 too large
  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ error: "BAD_REQUEST", message: (err as Error).message });
  }

  // Anything else is a bug: log everything, reveal nothing
  req.log?.error({ err }, "Unhandled error"); // pino-http adds req.log (section 22.18)
  res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Something went wrong",
    requestId: res.locals.requestId,
  });
}
```

> **Warning:** Never send `err.stack`, SQL error text or internal messages to clients in production. Stack traces reveal file paths, library versions and query structure, which help attackers. Log the details on the server with the request ID, and send the client only a generic message plus the request ID so support can find the log line.

### Async errors: Express 4 vs Express 5

```typescript
app.get("/api/donors/:id", async (req, res) => {
  const donor = await donorsService.findById(req.params.id); // may throw
  if (!donor) throw NotFound("Donor"); // Express 5: goes to errorHandler automatically
  res.json(donor);
});
```

In **Express 5**, if an async handler throws or its Promise rejects, Express catches it and calls `next(err)`. In **Express 4**, the same code produced an **unhandled rejection**: the error handler never ran, the request hung, and on modern Node the whole process crashed. Express 4 projects needed a wrapper:

```typescript
// Express 4 only: forward rejected Promises to next()
const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

app.get("/api/donors/:id", asyncHandler(async (req, res) => { /* ... */ }));
```

> **Difference:** **Express 4 vs Express 5.** Express 5 forwards rejected Promises from handlers and middleware to the error handler; requires Node 18 or newer; uses `path-to-regexp` v8 (named wildcards such as `/*splat`, optional parts in braces, no inline regex); leaves `req.body` `undefined` without a parser; uses the `"simple"` query parser by default; makes `req.query` a read-only getter; and removes old APIs such as `req.param()`, `res.sendfile()` (use `res.sendFile()`), `app.del()` and `res.json(obj, status)`. Express 4 needs `asyncHandler` wrappers or the `express-async-errors` package. New projects should start on Express 5; Express 4 has a published end-of-life schedule.

> **Common mistake:** Errors thrown **inside a callback** inside an async handler are still not caught, because they happen on a later tick, outside the Promise. For example, `setTimeout(() => { throw new Error("x") })` or a throw inside an old callback-style `fs.readFile` callback crashes the process. Convert callback APIs to Promises (`node:fs/promises`, `util.promisify`) so errors flow through `await`.

> **In one line:** Put a four-argument error handler last, throw typed errors such as `HttpError` from handlers, log unexpected errors with a request ID, and rely on Express 5 to forward rejected Promises.

> **Looking ahead:** Express now has an active technical committee, a published support schedule for older major versions, and regular security releases again. Expect Express 4 to fade from new tutorials and job tests over the next few years, and expect libraries and middleware to drop the wrappers they kept for Express 4's async problems. Many companies will still run Express 4 code for a long time, so upgrades will be common freelance work. What to learn now: write new code in the Express 5 style shown here, and learn the differences listed above so you can migrate an old project safely when a client asks.

## 22.18 Static files, CORS, security headers, rate limiting and logging

### Static files

```typescript
import path from "node:path";

app.use(
  "/static",
  express.static(path.join(import.meta.dirname, "..", "public"), {
    maxAge: "7d",       // Cache-Control: browsers may cache for 7 days
    immutable: true,    // files never change (use hashed file names)
    index: false,       // do not serve index.html for folder URLs
  }),
);
// public/logo.png → GET /static/logo.png
```

`express.static` streams files, sets `Content-Type`, `ETag` and `Last-Modified`, and handles `Range` requests. In Express 5 it ignores dotfiles such as `.env` by default.

> **Tip:** In production, let a CDN or Nginx serve static files and user uploads (Chapter 35), or store uploads in object storage such as S3. Node can serve files, but a CDN does it closer to the user and without using your server's event loop.

### CORS

Chapter 2 explained the **same-origin policy**: browser JavaScript on `https://pillpoint.pk` may not read responses from `https://api.pillpoint.pk` unless the API says it is allowed. That permission is **CORS** (Cross-Origin Resource Sharing), sent as `Access-Control-Allow-*` response headers. For requests with custom headers such as `Authorization` or a JSON body, the browser first sends a **preflight** `OPTIONS` request.

```bash
npm install cors && npm install --save-dev @types/cors
```

```typescript
import cors from "cors";
import { config } from "./config.js";

app.use(
  cors({
    origin: config.CORS_ORIGINS,          // ['http://localhost:3000', 'https://pillpoint.pk']
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,                    // allow cookies; requires an explicit origin list
    maxAge: 600,                          // cache the preflight result for 10 minutes
  }),
);
```

> **Difference:** **CORS vs authentication.** CORS is a rule **browsers** enforce to protect users; it says which websites' JavaScript may read your API's responses. It does nothing against `curl`, Postman, a Flutter app or an attacker's server, which ignore CORS completely. Authentication (tokens, sessions) and authorisation checks protect your data from everyone. A Flutter app never needs CORS; the Next.js web dashboard does.

> **Common mistake:** "Fixing" a CORS error with `origin: "*"` together with `credentials: true`. Browsers reject that combination, and even without credentials, `*` allows every website to call your API from a victim's browser. List the exact origins you trust, and read them from configuration so staging and production differ.

### Security headers with helmet

```bash
npm install helmet
```

```typescript
import helmet from "helmet";

app.disable("x-powered-by"); // do not advertise "Express"
app.use(helmet());           // sensible defaults for many security headers
```

| Header set by helmet | Protects against |
|---|---|
| `Content-Security-Policy` | Cross-site scripting (XSS), by restricting where scripts may load from |
| `Strict-Transport-Security` | Downgrade to HTTP; tells browsers to use HTTPS only |
| `X-Content-Type-Options: nosniff` | Browsers guessing a different file type |
| `X-Frame-Options` / CSP `frame-ancestors` | Clickjacking: your page inside a hidden iframe |
| `Referrer-Policy` | Leaking full URLs to other sites |
| `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` | Cross-origin attacks between windows and resources |

helmet also removes the `X-Powered-By` header. For a JSON-only API, the defaults are fine; for an app that serves HTML, you will tune the Content Security Policy.

### Rate limiting

**Rate limiting** caps how many requests a client may make in a time window. It slows down password guessing, scraping and accidental request loops from a buggy client.

```bash
npm install express-rate-limit
```

```typescript
import { rateLimit } from "express-rate-limit";

// General API limit: 300 requests per IP per 15 minutes
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8", // send RateLimit headers so clients can back off
  legacyHeaders: false,       // no old X-RateLimit-* headers
});

// Strict limit for login: 5 attempts per IP per 10 minutes
export const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  message: { error: "TOO_MANY_ATTEMPTS", message: "Try again in 10 minutes" },
});

app.use("/api", apiLimiter);
app.post("/api/auth/login", loginLimiter, login);
```

When the app runs behind a reverse proxy (Nginx, a load balancer, Railway, Render), every request appears to come from the proxy's IP. The proxy puts the real client IP in the `X-Forwarded-For` header. Tell Express how many proxies to trust, and `req.ip` becomes the real client address:

```typescript
app.set("trust proxy", 1); // exactly one proxy in front of the app
```

> **Warning:** Do not set `trust proxy` to `true` unless every request really passes through proxies you control. With `true`, Express believes whatever `X-Forwarded-For` value a client sends, so an attacker can pretend to be a new IP on every request and bypass your rate limit.

> **Note:** `express-rate-limit` stores counters in memory by default. If you run several server instances (cluster, PM2, multiple containers), each has its own counters, so the real limit is multiplied. Use a shared store such as Redis (`rate-limit-redis`) in that case. NestJS has `@nestjs/throttler` for the same job (Chapter 24).

### Logging with pino

`console.log` writes unstructured text synchronously. Production servers use **structured logging**: each line is a JSON object with fields such as `level`, `time`, `reqId`, `msg`, so tools like Grafana Loki, Datadog or CloudWatch can search and filter them. **pino** is the fastest common Node logger, and **pino-http** logs every request and response.

```bash
npm install pino pino-http
npm install --save-dev pino-pretty
```

```typescript
// src/logger.ts
import { pino } from "pino";
import { config } from "./config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  redact: ["req.headers.authorization", "req.headers.cookie", "*.password"], // hide secrets
  // Readable colourful logs in development, JSON in production
  transport: config.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined,
});
```

```typescript
// src/app.ts (excerpt)
import type { Response } from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./logger.js";

app.use(
  pinoHttp({
    logger,
    // reuse the ID set by requestId(); pino-http types res as a plain ServerResponse
    genReqId: (_req, res) => (res as Response).locals.requestId as string,
  }),
);

app.get("/api/ping", (req, res) => {
  req.log.info({ userAgent: req.get("user-agent") }, "ping"); // child logger with reqId
  res.json({ pong: true });
});
```

```json
{"level":30,"time":1794036000000,"reqId":"9b1e...","req":{"method":"GET","url":"/api/ping"},"res":{"statusCode":200},"responseTime":2,"msg":"request completed"}
```

| Level | Number | Use for |
|---|---|---|
| `fatal` | 60 | The process is about to crash |
| `error` | 50 | A request failed because of a bug or a broken dependency |
| `warn` | 40 | Something unusual but handled, e.g. a retry |
| `info` | 30 | Normal important events: start-up, a request completed |
| `debug` | 20 | Detail useful when debugging; off in production |
| `trace` | 10 | Very detailed; almost never on |

> **Difference:** **morgan vs pino-http.** **morgan** is the classic Express request logger: it prints one text line per request in formats like `combined` or `dev`, which is nice to read but hard to search. **pino-http** writes structured JSON, includes the request ID, attaches a per-request child logger (`req.log`) for your own messages, and is faster. Use morgan for a quick prototype if you like its output; use pino for anything that goes to production.

> **In one line:** Serve static files with `express.static` (or better, a CDN), allow exact origins with CORS, add helmet's security headers, rate-limit with the right `trust proxy` setting, and log structured JSON with pino.

> **Looking ahead:** **OpenTelemetry** is an open standard for traces, metrics and logs, and most monitoring vendors now accept its data. Its Node packages can record every incoming request, database query and outgoing `fetch` as linked steps of one trace, without changing your route code. Expect structured logs plus distributed traces to become the default for production Node services, so that a slow request in BloodBridge can be followed from the Flutter app through NestJS to PostgreSQL. What to learn now: structured JSON logging, request IDs and the idea of a trace made of spans, because these are the building blocks every observability tool uses.

## 22.19 Validation with Zod

Every value that arrives from outside the server, body, params, query, headers, is **untrusted**. TypeScript types do not exist at run time, so `req.body as CreateDonorInput` checks nothing. You need **runtime validation**. Chapter 15 introduced **Zod**, which lets you define a schema once and get both a validator and a TypeScript type from it.

```bash
npm install zod
```

### Schemas for a donor

```typescript
// src/modules/donors/donors.schemas.ts
import { z } from "zod";

export const BloodGroup = z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);

export const CreateDonorSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+92\d{10}$/, "Use the format +923001234567"),
  bloodGroup: BloodGroup,
  city: z.string().trim().min(2).max(60),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  lastDonationAt: z.iso.datetime().optional(), // ISO 8601 string, e.g. 2026-08-01T00:00:00Z
});

export const UpdateDonorSchema = CreateDonorSchema.partial(); // every field optional

// Query strings arrive as strings, so coerce numbers
export const ListDonorsQuery = z.object({
  bloodGroup: BloodGroup.optional(),
  city: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt"]).default("-createdAt"),
});

export const IdParams = z.object({ id: z.coerce.number().int().positive() });

// Types inferred from schemas: one source of truth
export type CreateDonorInput = z.infer<typeof CreateDonorSchema>;
export type UpdateDonorInput = z.infer<typeof UpdateDonorSchema>;
export type ListDonorsQuery = z.infer<typeof ListDonorsQuery>;
```

### A reusable validation middleware

```typescript
// src/middleware/validate.ts
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { HttpError } from "../errors.js";

type Schemas = { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType };

// Validates the parts of the request and stores the clean values in res.locals
export function validate(schemas: Schemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    const issues: Record<string, unknown> = {};
    const clean: Record<string, unknown> = {};

    for (const part of ["params", "query", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (result.success) clean[part] = result.data;
      else issues[part] = z.flattenError(result.error).fieldErrors; // { name: ['Too short'] }
    }

    if (Object.keys(issues).length > 0) {
      return next(new HttpError(400, "VALIDATION_FAILED", "Invalid request", issues));
    }
    res.locals.valid = clean; // req.query is read-only in Express 5, so store elsewhere
    next();
  };
}
```

```typescript
// usage in a router
donorsRouter.get("/", validate({ query: ListDonorsQuery }), controller.list);
donorsRouter.post("/", validate({ body: CreateDonorSchema }), controller.create);
donorsRouter.patch(
  "/:id",
  validate({ params: IdParams, body: UpdateDonorSchema }),
  controller.update,
);
```

A request with bad data gets a clear answer:

```bash
curl -s -X POST localhost:4000/api/donors -H "Content-Type: application/json" \
  -d '{"name":"A","bloodGroup":"Z+","phone":"123"}'
```

```json
{
  "error": "VALIDATION_FAILED",
  "message": "Invalid request",
  "details": {
    "body": {
      "name": ["Too small: expected string to have >=2 characters"],
      "phone": ["Use the format +923001234567"],
      "bloodGroup": ["Invalid option: expected one of \"A+\"|\"A-\"|...|\"O-\""],
      "city": ["Invalid input: expected string, received undefined"],
      "lat": ["Invalid input: expected number, received undefined"],
      "lng": ["Invalid input: expected number, received undefined"]
    }
  }
}
```

> **Key idea:** Validate at the **edge**, as soon as data enters the server, and pass only validated data inward. Services then work with typed, trusted values and never need to ask "what if `page` is an array?".

> **Common mistake:** Validating, but then using the **original** `req.body` instead of the parsed result. Zod's output is cleaned: strings are trimmed, unknown keys are **removed** by default (`z.object` strips them), defaults are filled in and types are coerced. If you spread `req.body` into a database insert, a client can still send `{ "role": "admin" }` and set fields you never meant to accept. Always use the parsed data.

> **Difference:** **Zod in Express vs class-validator in NestJS.** In Express you call Zod yourself, usually from a small `validate()` middleware like the one above. NestJS (Chapter 23) traditionally uses **class-validator** decorators on DTO classes with a global `ValidationPipe`, and NestJS 12 also accepts Standard Schema libraries such as Zod directly. Both enforce the same idea: reject bad input before it reaches business logic.

> **Real-world example:** The same `BloodGroup` enum and phone regex can live in a shared package used by the Express or NestJS API and the Next.js admin dashboard, so the form and the API reject exactly the same input. Your portfolio already validates its content with Zod at build time; this is the same tool applied to requests.

> **In one line:** Define Zod schemas for body, query and params, validate them in middleware before the handler runs, and use only the parsed output.

## 22.20 Structuring an Express app

Express does not tell you how to organise files. Small demos put everything in one `server.js`. That becomes painful at about 300 lines: routes, SQL, validation and business rules are tangled, nothing can be tested alone, and two developers editing the same file conflict constantly.

The common professional structure is **layered**, grouped **by feature** (module):

```text
bloodbridge-express/
├── src/
│   ├── server.ts               starts the HTTP server, handles shutdown
│   ├── app.ts                  builds the Express app (no listen): used by tests
│   ├── config.ts               validated environment configuration
│   ├── logger.ts               the pino logger
│   ├── db.ts                   PostgreSQL connection pool
│   ├── errors.ts               HttpError and helpers
│   ├── middleware/
│   │   ├── request-id.ts
│   │   ├── validate.ts
│   │   ├── require-auth.ts
│   │   └── error-handler.ts
│   └── modules/
│       └── donors/
│           ├── donors.routes.ts       URL + method → middleware + controller
│           ├── donors.controller.ts   HTTP in/out: read req, call service, send res
│           ├── donors.service.ts      business rules (90-day cooldown, ...)
│           ├── donors.repository.ts   SQL queries only
│           └── donors.schemas.ts      Zod schemas and inferred types
├── test/
│   └── donors.test.ts
├── .env.example
├── package.json
└── tsconfig.json
```

| Layer | Knows about | Must not know about |
|---|---|---|
| **Routes** | Paths, methods, which middleware applies | SQL, business rules |
| **Controller** | `req`, `res`, status codes, calling the service | SQL, how rules are computed |
| **Service** | Business rules, other services, the repository | `req`, `res`, sending responses (it throws typed errors instead) |
| **Repository** | SQL and the database client | HTTP, business rules |

```text
HTTP request
    │
    ▼
routes ──► middleware (auth, validate) ──► controller
                                              │ plain, validated data
                                              ▼
                                           service ──► other services
                                              │
                                              ▼
                                          repository ──► PostgreSQL
```

> **Key idea:** Each layer depends only on the one below it. The service never touches `req` or `res`, so you can call it from an HTTP route, a cron job, a queue worker or a test in exactly the same way.

> **Difference:** **controller vs service.** A **controller** translates between HTTP and your application: it reads the validated input, calls a service method, and chooses the status code and response shape. A **service** contains the actual rules: "a donor can donate again only 90 days after the last donation", "only donors within 10 km match a request". If you could imagine the same logic being triggered by something other than an HTTP request, it belongs in a service.

> **Difference:** **`app.ts` vs `server.ts`.** `app.ts` **builds and exports** the configured Express app without listening on a port. `server.ts` imports the app, creates the HTTP server, listens and handles shutdown. Splitting them lets tests import the app and send requests to it in memory with supertest, without opening a real port or connecting the shutdown handlers.

Section 22.25 shows every one of these files filled in. NestJS (Chapter 23) enforces exactly this layering through modules, controllers and providers; in Express you enforce it by discipline and code review.

> **In one line:** Group code by feature and split each feature into routes, controller, service and repository, with `app.ts` building the app and `server.ts` running it.

## 22.21 Connecting to PostgreSQL with `pg`

Chapters 28 and 31 teach SQL and Prisma in depth. Here you use the lowest-level, most common PostgreSQL driver for Node, **`pg`** (node-postgres), because understanding it explains what ORMs do underneath.

```bash
npm install pg
npm install --save-dev @types/pg
```

### Why a pool

Opening a PostgreSQL connection is expensive: a TCP handshake, TLS, authentication and a new server process on the database side, often 20 to 50 ms. Each connection also uses memory on the database server, which allows only a limited number (often 100 by default). A **connection pool** opens a small number of connections, keeps them open, and lends one to each query.

```text
         Express handlers (hundreds of concurrent requests)
           │      │      │      │      │      │
           ▼      ▼      ▼      ▼      ▼      ▼
        ┌──────────────────────────────────────────┐
        │ pg Pool (max: 10)                        │
        │  [conn1] [conn2] ... [conn10]            │
        │  requests beyond 10 wait in a queue      │
        └──────────────────────────────────────────┘
                         │
                         ▼
                 PostgreSQL server
```

```typescript
// src/db.ts
import pg from "pg";
import { config } from "./config.js";
import { logger } from "./logger.js";

export const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: 10,                        // at most 10 connections from this process
  idleTimeoutMillis: 30_000,      // close connections idle for 30 s
  connectionTimeoutMillis: 5_000, // fail if no connection is free within 5 s
  application_name: "bloodbridge-express", // shows up in pg_stat_activity
});

// An idle client can lose its connection (DB restart, network). Without this
// listener, the 'error' event would crash the process (section 22.7).
pool.on("error", (err) => logger.error({ err }, "Idle PostgreSQL client error"));
```

### Parameterised queries

```typescript
// Safe: values travel separately from the SQL text
const { rows } = await pool.query(
  "SELECT id, name, blood_group FROM donors WHERE city = $1 AND blood_group = $2",
  [city, bloodGroup],
);
```

> **Warning:** Never build SQL by joining strings with user input, as in `` `... WHERE city = '${city}'` ``. A value such as `x' OR '1'='1` changes the meaning of the query; this is **SQL injection**, still one of the most damaging web vulnerabilities (Chapter 9). With placeholders (`$1`, `$2`), PostgreSQL receives the values separately and always treats them as data, never as SQL.

Placeholders can only stand for **values**, not for table or column names. For a user-chosen sort column, map the input to a fixed list of allowed SQL fragments, as the repository in section 22.25 does.

### Types: what comes back

| PostgreSQL type | JavaScript value from `pg` |
|---|---|
| `integer`, `real`, `double precision` | `number` |
| `bigint` (`int8`), `numeric` | **`string`** (to avoid losing precision) |
| `boolean` | `boolean` |
| `text`, `varchar`, `uuid` | `string` |
| `timestamptz`, `timestamp`, `date` | `Date` |
| `json`, `jsonb` | parsed object |
| arrays | JavaScript arrays |

> **Common mistake:** Expecting `COUNT(*)` to return a number. PostgreSQL's `count` returns `bigint`, so `pg` gives you the string `"42"`, and `total + 1` becomes `"421"`. Cast in SQL (`COUNT(*)::int`) or convert with `Number()`.

### Transactions need one client

A **transaction** groups several statements so they all succeed or all fail (Chapter 27). All statements of a transaction must run on the **same connection**, so you check out a client from the pool, and you must always release it.

```typescript
// Record a donation and update the donor's last donation date atomically
export async function recordDonation(donorId: number, requestId: number) {
  const client = await pool.connect(); // borrow one connection
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO donations (donor_id, request_id, donated_at) VALUES ($1, $2, now())",
      [donorId, requestId],
    );
    await client.query("UPDATE donors SET last_donation_at = now() WHERE id = $1", [donorId]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK"); // undo everything since BEGIN
    throw err;
  } finally {
    client.release();               // ALWAYS give the connection back
  }
}
```

> **Common mistake:** Forgetting `client.release()` on some code path. Each leaked client is a connection the pool never gets back. After `max` leaks, every query waits for `connectionTimeoutMillis` and then fails with "timeout exceeded when trying to connect", and the API appears to hang. Always release in `finally`.

> **Difference:** **`pool.query()` vs `pool.connect()`.** `pool.query(sql, values)` borrows a connection, runs **one** query and returns the connection automatically; use it for almost everything. `pool.connect()` gives you a client you hold until you call `release()`; use it only when several statements must share a connection, mainly for transactions.

> **In one line:** Use one `pg.Pool` per process, always use `$1` placeholders, convert `bigint` results, and use a checked-out client with `BEGIN`/`COMMIT`/`ROLLBACK` and `release()` in `finally` for transactions.

## 22.22 Graceful shutdown, clustering and PM2

### Graceful shutdown

When you deploy a new version, the platform (Docker, Kubernetes, Railway, PM2, systemd) sends your process **SIGTERM** and, after a grace period (often 10 to 30 seconds), **SIGKILL**. If the process exits instantly, requests in progress are cut off: a donor's registration may be half-saved and the Flutter app gets a connection error.

A **graceful shutdown** does this, in order:

1. Stop accepting **new** connections.
2. Let requests **in progress** finish.
3. Close database pools, Redis clients and queues.
4. Exit with code 0, or force-exit after a timeout.

```typescript
// src/server.ts
import http from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { pool } from "./db.js";

const app = createApp();
const server = http.createServer(app);

server.keepAliveTimeout = 65_000; // longer than the load balancer's idle timeout
server.headersTimeout = 66_000;   // must be greater than keepAliveTimeout

server.listen(config.PORT, () => logger.info(`API listening on port ${config.PORT}`));

let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Shutting down");

  // If anything hangs, give up after 10 s so the platform does not SIGKILL us mid-write
  const force = setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
  force.unref();

  // 1 + 2: stop accepting connections; the callback runs when existing ones finish
  server.close(async (err) => {
    if (err) logger.error({ err }, "Error closing HTTP server");
    try {
      await pool.end(); // 3: close every database connection
      logger.info("Shutdown complete");
      process.exitCode = err ? 1 : 0; // 4: exit naturally
    } catch (e) {
      logger.error({ err: e }, "Error during shutdown");
      process.exitCode = 1;
    }
  });

  server.closeIdleConnections(); // close keep-alive sockets that have no request in flight
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT")); // Ctrl+C in development
```

> **Real-world example:** NOX devices keep long-lived Socket.IO connections. On SIGTERM, the NOX server first stops accepting new sockets, tells connected clients to reconnect (they will reach another instance behind the load balancer), waits for in-flight location writes to finish, then closes the PostgreSQL pool. Without this, every deployment caused a burst of "connection lost" alerts on the monitoring dashboard.

> **Tip:** During shutdown, make your health-check endpoint return `503`. A load balancer then stops sending traffic to this instance before it closes. Chapter 24 shows the same pattern with NestJS's `enableShutdownHooks()` and `@nestjs/terminus`.

### Using every CPU core: cluster

One Node process runs your JavaScript on one core. A server with 4 cores can run 4 copies of the app. The built-in **cluster** module starts a **primary** process that forks **workers**; all workers share the same port, and the primary distributes incoming connections between them.

```typescript
// src/cluster.ts
import cluster from "node:cluster";
import os from "node:os";

if (cluster.isPrimary) {
  const count = os.availableParallelism();
  console.log(`Primary ${process.pid} starting ${count} workers`);
  for (let i = 0; i < count; i++) cluster.fork();

  cluster.on("exit", (worker, code) => {
    console.warn(`Worker ${worker.process.pid} exited with ${code}; starting a new one`);
    cluster.fork(); // keep the number of workers constant
  });
} else {
  await import("./server.js"); // each worker runs the normal server
}
```

> **Warning:** Workers do **not** share memory. Anything kept in a JavaScript variable, such as an in-memory cache, rate-limit counters, a `Map` of logged-in sockets or a session store, exists separately in each worker. Requests from the same user can land on different workers. Keep shared state in Redis or PostgreSQL. Socket.IO needs the Redis adapter and sticky sessions for the same reason (Chapter 25).

### PM2: a process manager

In production something must start your app at boot, restart it when it crashes, keep logs and run cluster mode for you. On a VPS, **PM2** is a popular choice (Chapter 35 also shows `systemd`).

```bash
npm install --global pm2

pm2 start dist/server.js --name bloodbridge-api -i max   # cluster mode, one per core
pm2 list                         # status, CPU, memory of every process
pm2 logs bloodbridge-api         # follow logs
pm2 reload bloodbridge-api       # zero-downtime restart, worker by worker
pm2 stop bloodbridge-api
pm2 startup                      # print a command that starts PM2 at boot
pm2 save                         # remember the current process list
```

Settings are best kept in an **ecosystem file** committed to the repository:

```javascript
// ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "bloodbridge-api",
      script: "dist/server.js",
      instances: "max",           // one worker per CPU core
      exec_mode: "cluster",
      node_args: "--env-file=.env",
      max_memory_restart: "500M", // restart a worker that leaks memory
      kill_timeout: 10000,        // ms to wait after SIGINT before SIGKILL
      env: { NODE_ENV: "production" },
    },
  ],
};
```

```bash
pm2 start ecosystem.config.cjs
```

> **Difference:** **PM2 vs Docker/Kubernetes.** PM2 manages Node processes on **one machine**: restarts, cluster mode, logs. Docker packages the app and its environment into an image; an orchestrator such as Kubernetes, ECS or a platform such as Railway restarts containers and runs several replicas across machines. In a container you usually run **one Node process** per container (no PM2, no cluster) and let the platform scale the number of containers (Chapter 33).

> **In one line:** On SIGTERM, stop accepting connections, finish in-flight requests, close pools and exit; scale across cores with cluster or PM2 on a VPS, or with more containers on a platform, keeping shared state out of process memory.

## 22.23 Testing Express apps with supertest

**supertest** sends HTTP requests to an Express app **in memory**: it starts the app on a temporary port, makes the request and gives you the response to check. Combined with a test runner, it gives fast **integration tests** of your routes, middleware and error handling. Chapter 10 introduced the testing pyramid; Chapter 24 does the same for NestJS.

```bash
npm install --save-dev vitest supertest @types/supertest
```

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

Because `app.ts` only builds the app (section 22.20), a test can create it with **fake dependencies** instead of a real database:

```typescript
// test/donors.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import type { DonorsRepository } from "../src/modules/donors/donors.repository.js";

// An in-memory fake that has the same methods as the real repository
function fakeRepository(): DonorsRepository {
  const rows: any[] = [];
  return {
    async list() {
      return { items: rows, total: rows.length };
    },
    async findById(id) {
      return rows.find((r) => r.id === id) ?? null;
    },
    async create(input) {
      const row = { id: rows.length + 1, ...input, createdAt: new Date().toISOString() };
      rows.push(row);
      return row;
    },
    async update() {
      return null;
    },
    async remove() {
      return false;
    },
    async findNearby() {
      return [];
    },
  } as DonorsRepository;
}

describe("Donors API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp({ donorsRepository: fakeRepository() });
  });

  it("creates a donor with valid data", async () => {
    const res = await request(app)
      .post("/api/donors")
      .send({
        name: "Ayesha Khan",
        phone: "+923001234567",
        bloodGroup: "O-",
        city: "Lahore",
        lat: 31.52,
        lng: 74.35,
      })
      .expect("Content-Type", /json/)
      .expect(201);

    expect(res.body).toMatchObject({ id: 1, name: "Ayesha Khan", bloodGroup: "O-" });
  });

  it("rejects an invalid blood group with 400", async () => {
    const res = await request(app)
      .post("/api/donors")
      .send({ name: "Ali", phone: "+923001234567", bloodGroup: "Z+", city: "Lahore", lat: 1, lng: 1 })
      .expect(400);

    expect(res.body.error).toBe("VALIDATION_FAILED");
    expect(res.body.details.body.bloodGroup).toBeDefined();
  });

  it("returns 404 JSON for an unknown donor", async () => {
    const res = await request(app).get("/api/donors/999").expect(404);
    expect(res.body.error).toBe("NOT_FOUND");
  });

  it("returns 404 for an unknown route", async () => {
    await request(app).get("/api/nope").expect(404);
  });
});
```

```bash
npm test
```

```text
 ✓ test/donors.test.ts (4 tests) 41ms
   ✓ Donors API > creates a donor with valid data
   ✓ Donors API > rejects an invalid blood group with 400
   ✓ Donors API > returns 404 JSON for an unknown donor
   ✓ Donors API > returns 404 for an unknown route

 Test Files  1 passed (1)
      Tests  4 passed (4)
```

> **Difference:** **unit test vs integration test vs end-to-end test.** A **unit test** checks one function or class alone, for example `canDonate()` with fixed dates. An **integration test** checks several pieces together; the supertest tests above exercise routing, validation, the controller, the service and the error handler, with only the database faked. An **end-to-end test** runs the real system: a real PostgreSQL test database, and possibly the Flutter or Next.js client too. Most of your Express tests should be supertest integration tests, plus unit tests for tricky business rules and a few tests against a real test database for SQL.

> **Tip:** Node also has a built-in test runner: `import { test } from "node:test"` with `import assert from "node:assert/strict"`, run by `node --test`. It needs no dependencies and works well for libraries and small services. Vitest and Jest add watch mode, richer mocking, snapshots and better TypeScript ergonomics.

> **In one line:** Export the app separately from the server, inject fake dependencies, and use supertest to send real HTTP requests to it in memory and assert on status codes and bodies.

## 22.24 Express vs Fastify vs NestJS

Express is not the only choice. The two frameworks you will meet most often next to it are **Fastify** and **NestJS**.

> **The problem it solved:** By the mid-2010s, Express's design showed its age: it had been written before Promises and async/await, its middleware model added overhead, and it gave no structure for large teams. **Fastify** (created by Matteo Collina and Tomas Della Vedova, first released in 2016) focused on **speed and schemas**: JSON-schema validation, very fast serialisation, a plugin system with encapsulation and first-class async support. **NestJS** (created by Kamil Myśliwiec, first released in 2017) focused on **architecture**: modules, dependency injection, decorators and TypeScript-first conventions inspired by Angular, running **on top of** Express or Fastify.

| | Express | Fastify | NestJS |
|---|---|---|---|
| Style | Minimal, unopinionated | Minimal core, plugin-based | Opinionated, full framework |
| Language | JavaScript (types via `@types`) | JavaScript with excellent built-in types | TypeScript-first |
| Structure | You decide | Plugins with encapsulation | Modules, controllers, providers enforced |
| Dependency injection | None (manual) | Decorators on the instance | Built-in DI container |
| Validation | Bring your own (Zod) | JSON Schema built in (or Zod via type providers) | Pipes: class-validator or Standard Schema (Zod) |
| Performance | Good | Very high (one of the fastest Node frameworks) | Same as its adapter (Express by default, Fastify optional) |
| Async errors | Handled in Express 5 | Handled | Handled, with exception filters |
| Ecosystem | Largest; most tutorials and middleware | Large and growing | Large; official packages for auth, config, queues, WebSockets, GraphQL, Swagger |
| Learning curve | Lowest | Low to medium | Highest |
| Best for | Small APIs, prototypes, learning, simple services | High-throughput APIs and microservices | Large apps, teams, long-lived products |

```typescript
// The same route in Fastify, for comparison
import Fastify from "fastify";

const app = Fastify({ logger: true }); // pino logging built in

app.get<{ Params: { id: string } }>(
  "/donors/:id",
  { schema: { params: { type: "object", properties: { id: { type: "integer" } } } } },
  async (request) => {
    return { id: request.params.id }; // return value is serialised as JSON
  },
);

await app.listen({ port: 4000, host: "0.0.0.0" });
```

> **Difference:** **library vs framework.** Express is closer to a **library**: you call it, and you decide the architecture. NestJS is a **framework** in the strict sense: it calls **your** code (inversion of control), creating your controllers and services and wiring their dependencies. That is why NestJS projects look alike across companies, and why a junior developer can find her way around an unfamiliar NestJS codebase quickly.

> **Real-world example:** For your projects, the choice is already NestJS: NOX, BloodBridge and Pillpoint have authentication, roles, real-time gateways, scheduled jobs and many modules, and the structure pays for itself. Express is still the right tool for a tiny webhook receiver, a proxy in front of the OpenAI API, or a quick mock server for the Flutter team to develop against before the real API exists.

> **In one line:** Express is minimal and universal, Fastify is minimal and fast with schemas, and NestJS adds enforced architecture and dependency injection on top of either.

> **Looking ahead:** Three trends are already visible. First, Node.js is absorbing features that used to need extra packages: built-in `fetch`, a built-in test runner (`node --test`), `--watch` mode, `.env` loading with `--env-file`, and, in recent versions, running `.ts` files directly by stripping the type annotations. Expect fewer helper packages such as `nodemon`, `dotenv` and `ts-node` in new projects. Second, the alternative runtimes **Deno** and **Bun** now aim for Node compatibility, so the same Express or NestJS code increasingly runs on all three, and the competition pushes Node to get faster. Third, more server code is written to web standards (`Request`, `Response`, Web Streams) so it can run on edge platforms as well as on servers. What to learn now: the event loop, streams and web-standard APIs, because those carry over to every runtime, while the specific helper packages will keep changing.

## 22.25 Putting it all together: the BloodBridge donors API in Express

This section builds a complete, production-style Express service for BloodBridge donors. It uses every idea from the chapter: validated configuration, a layered structure, Zod validation, a PostgreSQL pool with parameterised queries, security middleware, structured logging, error handling, graceful shutdown and tests. The real BloodBridge backend is NestJS (Chapter 23 rebuilds this same module the NestJS way, with Prisma), so comparing the two chapters shows exactly what a framework adds.

### What the API does

| Method and path | Purpose |
|---|---|
| `GET /health` | Liveness check for the platform |
| `GET /api/donors?bloodGroup=O-&city=Lahore&page=1&pageSize=20&sort=-createdAt` | Filtered, sorted, paginated list |
| `GET /api/donors/nearby?lat=31.52&lng=74.35&needs=A+&radiusKm=10` | Eligible, compatible donors within 10 km, nearest first |
| `GET /api/donors/:id` | One donor, with an `eligible` flag (90-day cooldown) |
| `POST /api/donors` | Register a donor |
| `PATCH /api/donors/:id` | Update some fields |
| `DELETE /api/donors/:id` | Remove a donor |

### Step 1: create the project

```bash
mkdir bloodbridge-express && cd bloodbridge-express
npm init -y
npm pkg set type=module
npm install express zod pg helmet cors express-rate-limit pino pino-http
npm install --save-dev typescript tsx vitest supertest pino-pretty \
  @types/node @types/express @types/pg @types/cors @types/supertest
mkdir -p src/middleware src/modules/donors test sql
```

### Step 2: configuration files

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "strict": true,
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "types": ["node"]
  },
  "include": ["src"]
}
```

That is `tsconfig.json`. `module` and `moduleResolution` set to `nodenext` make TypeScript follow Node's real ESM rules, including the required `.js` extensions. `rootDir` and `outDir` map `src/server.ts` to `dist/server.js`. Chapter 8 explains every field.

```json
{
  "name": "bloodbridge-express",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "dev": "tsx watch --env-file=.env src/server.ts",
    "build": "tsc",
    "start": "node --env-file-if-exists=.env dist/server.js",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "db:schema": "psql \"$DATABASE_URL\" -f sql/schema.sql"
  }
}
```

The `dependencies` and `devDependencies` sections are added by the `npm install` commands above.

```typescript
// vitest.config.ts: environment for tests, so config.ts validation passes
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test", // never contacted
      JWT_SECRET: "test-secret-that-is-at-least-32-characters",
      LOG_LEVEL: "fatal",
    },
  },
});
```

```ini
# .env.example (commit this; copy it to .env and fill in real values)
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://bloodbridge:bloodbridge@localhost:5432/bloodbridge
JWT_SECRET=replace-with-at-least-32-random-characters
CORS_ORIGINS=http://localhost:3000
LOG_LEVEL=debug
```

### Step 3: the database table

```sql
-- sql/schema.sql
CREATE TABLE IF NOT EXISTS donors (
  id               serial PRIMARY KEY,
  name             text NOT NULL,
  phone            text NOT NULL UNIQUE,
  blood_group      text NOT NULL CHECK (blood_group IN
                     ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  city             text NOT NULL,
  lat              double precision NOT NULL,
  lng              double precision NOT NULL,
  last_donation_at timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS donors_blood_group_city_idx ON donors (blood_group, city);
```

```bash
# Start PostgreSQL in Docker (Chapter 33) and create the table
docker run -d --name bb-postgres -p 5432:5432 \
  -e POSTGRES_USER=bloodbridge -e POSTGRES_PASSWORD=bloodbridge -e POSTGRES_DB=bloodbridge \
  postgres:17
cp .env.example .env
psql "postgresql://bloodbridge:bloodbridge@localhost:5432/bloodbridge" -f sql/schema.sql
```

### Step 4: shared infrastructure

`src/config.ts` is exactly the file from section 22.11, `src/logger.ts` the one from section 22.18, and `src/db.ts` the pool from section 22.21. The error class and handlers are from section 22.17, and `request-id.ts` and `validate.ts` are from sections 22.16 and 22.19. Here is `errors.ts` again with one more helper, because every layer uses it:

```typescript
// src/errors.ts
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const NotFound = (what: string) => new HttpError(404, "NOT_FOUND", `${what} not found`);

// PostgreSQL error code 23505 = unique_violation (e.g. a duplicate phone number)
export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
}
```

### Step 5: the donors module

Add a schema for the nearby search to the schemas file from section 22.19:

```typescript
// src/modules/donors/donors.schemas.ts (add below the other schemas)
export const NearbyQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  needs: BloodGroup,                                    // the patient's blood group
  radiusKm: z.coerce.number().positive().max(50).default(10),
});
export type NearbyQuery = z.infer<typeof NearbyQuery>;
```

> **Note:** In a URL, `+` means a space, so `needs=A+` arrives as `"A "`. Clients must encode it as `needs=A%2B`. Dio in Flutter and `URLSearchParams` in the browser do this automatically; when testing with `curl`, use `--data-urlencode` as shown in step 7.

The **repository** contains only SQL:

```typescript
// src/modules/donors/donors.repository.ts
import type { Pool } from "pg";
import type { CreateDonorInput, ListDonorsQuery, UpdateDonorInput } from "./donors.schemas.js";

export interface Donor {
  id: number;
  name: string;
  phone: string;
  bloodGroup: string;
  city: string;
  lat: number;
  lng: number;
  lastDonationAt: Date | null;
  createdAt: Date;
}

// snake_case columns → camelCase JSON fields
const COLUMNS = `id, name, phone, blood_group AS "bloodGroup", city, lat, lng,
  last_donation_at AS "lastDonationAt", created_at AS "createdAt"`;

// User input chooses a KEY; only these fixed SQL fragments can reach the query
const SORT_SQL: Record<ListDonorsQuery["sort"], string> = {
  name: "name ASC",
  "-name": "name DESC",
  createdAt: "created_at ASC",
  "-createdAt": "created_at DESC",
};

const FIELD_TO_COLUMN: Record<keyof UpdateDonorInput, string> = {
  name: "name",
  phone: "phone",
  bloodGroup: "blood_group",
  city: "city",
  lat: "lat",
  lng: "lng",
  lastDonationAt: "last_donation_at",
};

export function createDonorsRepository(db: Pool) {
  async function findById(id: number): Promise<Donor | null> {
    const { rows } = await db.query<Donor>(`SELECT ${COLUMNS} FROM donors WHERE id = $1`, [id]);
    return rows[0] ?? null;
  }

  async function list(q: ListDonorsQuery): Promise<{ items: Donor[]; total: number }> {
    const where: string[] = [];
    const values: unknown[] = [];
    if (q.bloodGroup) {
      values.push(q.bloodGroup);
      where.push(`blood_group = $${values.length}`);
    }
    if (q.city) {
      values.push(q.city);
      where.push(`city ILIKE $${values.length}`); // case-insensitive match
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const filterValues = [...values];

    values.push(q.pageSize, (q.page - 1) * q.pageSize);
    const limit = `$${values.length - 1}`;
    const offset = `$${values.length}`;

    // Two independent queries run in parallel on two pooled connections
    const [itemsResult, countResult] = await Promise.all([
      db.query<Donor>(
        `SELECT ${COLUMNS} FROM donors ${whereSql}
         ORDER BY ${SORT_SQL[q.sort]}, id LIMIT ${limit} OFFSET ${offset}`,
        values,
      ),
      db.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total FROM donors ${whereSql}`, // ::int, not bigint string
        filterValues,
      ),
    ]);
    return { items: itemsResult.rows, total: countResult.rows[0].total };
  }

  async function create(input: CreateDonorInput): Promise<Donor> {
    const { rows } = await db.query<Donor>(
      `INSERT INTO donors (name, phone, blood_group, city, lat, lng, last_donation_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${COLUMNS}`,
      [
        input.name,
        input.phone,
        input.bloodGroup,
        input.city,
        input.lat,
        input.lng,
        input.lastDonationAt ?? null,
      ],
    );
    return rows[0];
  }

  async function update(id: number, input: UpdateDonorInput): Promise<Donor | null> {
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(input)) {
      const column = FIELD_TO_COLUMN[key as keyof UpdateDonorInput];
      if (!column || value === undefined) continue; // unknown keys never reach SQL
      values.push(value);
      sets.push(`${column} = $${values.length}`);
    }
    if (sets.length === 0) return findById(id); // nothing to change
    values.push(id);
    const { rows } = await db.query<Donor>(
      `UPDATE donors SET ${sets.join(", ")}, updated_at = now()
       WHERE id = $${values.length} RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0] ?? null;
  }

  async function remove(id: number): Promise<boolean> {
    const result = await db.query("DELETE FROM donors WHERE id = $1", [id]);
    return (result.rowCount ?? 0) > 0;
  }

  // Haversine distance in SQL (Chapter 7). Chapter 29 replaces this with a
  // PostGIS index, which is far faster on large tables.
  async function findNearby(
    lat: number,
    lng: number,
    groups: string[],
    radiusKm: number,
    cooldownDays: number,
  ): Promise<(Donor & { distanceKm: number })[]> {
    const { rows } = await db.query<Donor & { distanceKm: number }>(
      `SELECT * FROM (
         SELECT ${COLUMNS},
           6371 * acos(least(1,
             cos(radians($1)) * cos(radians(lat)) * cos(radians(lng) - radians($2))
             + sin(radians($1)) * sin(radians(lat))
           )) AS "distanceKm"
         FROM donors
         WHERE blood_group = ANY($3)
           AND (last_donation_at IS NULL
                OR last_donation_at <= now() - make_interval(days => $5))
       ) d
       WHERE "distanceKm" <= $4
       ORDER BY "distanceKm"
       LIMIT 50`,
      [lat, lng, groups, radiusKm, cooldownDays],
    );
    return rows;
  }

  return { findById, list, create, update, remove, findNearby };
}

// The type of the repository is whatever the factory returns
export type DonorsRepository = ReturnType<typeof createDonorsRepository>;
```

The **service** holds the business rules: the 90-day cooldown, blood compatibility and turning database errors into meaningful ones.

```typescript
// src/modules/donors/donors.service.ts
import { HttpError, NotFound, isUniqueViolation } from "../../errors.js";
import type { DonorsRepository } from "./donors.repository.js";
import type {
  CreateDonorInput,
  ListDonorsQuery,
  NearbyQuery,
  UpdateDonorInput,
} from "./donors.schemas.js";

export const COOLDOWN_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

// Which donor groups can give to a patient of each group (red cells)
const COMPATIBLE_DONORS: Record<string, string[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
};

// A pure function: easy to unit test with fixed dates
export function isEligible(lastDonationAt: Date | string | null, now = new Date()): boolean {
  if (!lastDonationAt) return true;
  const last = new Date(lastDonationAt).getTime();
  return now.getTime() - last >= COOLDOWN_DAYS * DAY_MS;
}

export function createDonorsService(repo: DonorsRepository) {
  return {
    async list(q: ListDonorsQuery) {
      const { items, total } = await repo.list(q);
      return {
        items,
        meta: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.ceil(total / q.pageSize) },
      };
    },

    async get(id: number) {
      const donor = await repo.findById(id);
      if (!donor) throw NotFound("Donor");
      return { ...donor, eligible: isEligible(donor.lastDonationAt) };
    },

    async create(input: CreateDonorInput) {
      try {
        return await repo.create(input);
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new HttpError(409, "PHONE_TAKEN", "A donor with this phone already exists");
        }
        throw err; // unknown database error: let the error handler log it as a 500
      }
    },

    async update(id: number, input: UpdateDonorInput) {
      const donor = await repo.update(id, input);
      if (!donor) throw NotFound("Donor");
      return donor;
    },

    async remove(id: number) {
      const deleted = await repo.remove(id);
      if (!deleted) throw NotFound("Donor");
    },

    async nearby(q: NearbyQuery) {
      const groups = COMPATIBLE_DONORS[q.needs];
      return repo.findNearby(q.lat, q.lng, groups, q.radiusKm, COOLDOWN_DAYS);
    },
  };
}

export type DonorsService = ReturnType<typeof createDonorsService>;
```

The **controller** only translates between HTTP and the service:

```typescript
// src/modules/donors/donors.controller.ts
import type { Request, Response } from "express";
import type { DonorsService } from "./donors.service.js";

// res.locals.valid was filled by the validate() middleware
export function createDonorsController(service: DonorsService) {
  return {
    list: async (_req: Request, res: Response) => {
      res.json(await service.list(res.locals.valid.query));
    },
    nearby: async (_req: Request, res: Response) => {
      res.json(await service.nearby(res.locals.valid.query));
    },
    get: async (_req: Request, res: Response) => {
      res.json(await service.get(res.locals.valid.params.id));
    },
    create: async (_req: Request, res: Response) => {
      const donor = await service.create(res.locals.valid.body);
      res.status(201).location(`/api/donors/${donor.id}`).json(donor);
    },
    update: async (_req: Request, res: Response) => {
      const { params, body } = res.locals.valid;
      res.json(await service.update(params.id, body));
    },
    remove: async (_req: Request, res: Response) => {
      await service.remove(res.locals.valid.params.id);
      res.sendStatus(204);
    },
  };
}
```

The **routes** connect paths to validation and controller methods. Notice `/nearby` comes before `/:id` (section 22.14):

```typescript
// src/modules/donors/donors.routes.ts
import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import {
  CreateDonorSchema,
  IdParams,
  ListDonorsQuery,
  NearbyQuery,
  UpdateDonorSchema,
} from "./donors.schemas.js";
import type { createDonorsController } from "./donors.controller.js";

type DonorsController = ReturnType<typeof createDonorsController>;

export function createDonorsRouter(c: DonorsController) {
  const router = Router();
  router.get("/", validate({ query: ListDonorsQuery }), c.list);
  router.get("/nearby", validate({ query: NearbyQuery }), c.nearby); // before /:id
  router.get("/:id", validate({ params: IdParams }), c.get);
  router.post("/", validate({ body: CreateDonorSchema }), c.create);
  router.patch("/:id", validate({ params: IdParams, body: UpdateDonorSchema }), c.update);
  router.delete("/:id", validate({ params: IdParams }), c.remove);
  return router;
}
```

### Step 6: assemble the app

`app.ts` wires everything together. Its `deps` parameter is **manual dependency injection**: in production it creates the real repository, in tests you pass a fake. NestJS's DI container (Chapter 23) automates exactly this wiring.

```typescript
// src/app.ts
import express, { type Response } from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { pool } from "./db.js";
import { requestId } from "./middleware/request-id.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { createDonorsRepository, type DonorsRepository } from "./modules/donors/donors.repository.js";
import { createDonorsService } from "./modules/donors/donors.service.js";
import { createDonorsController } from "./modules/donors/donors.controller.js";
import { createDonorsRouter } from "./modules/donors/donors.routes.js";

export interface AppDeps {
  donorsRepository?: DonorsRepository;
}

export function createApp(deps: AppDeps = {}) {
  // Manual wiring: repository → service → controller → router
  const donorsRepository = deps.donorsRepository ?? createDonorsRepository(pool);
  const donorsService = createDonorsService(donorsRepository);
  const donorsRouter = createDonorsRouter(createDonorsController(donorsService));

  const app = express();
  app.set("trust proxy", 1);   // one reverse proxy (Nginx / platform) in front
  app.disable("x-powered-by");

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (_req, res) => (res as Response).locals.requestId as string,
      autoLogging: { ignore: (req) => req.url === "/health" }, // keep logs quiet
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGINS, credentials: true }));
  app.use(
    "/api",
    rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-8", legacyHeaders: false }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", uptime: Math.round(process.uptime()) });
  });
  app.use("/api/donors", donorsRouter);

  app.use(notFound);
  app.use(errorHandler); // always last
  return app;
}
```

`src/server.ts` is the file from section 22.22: it calls `createApp()`, listens and shuts down gracefully.

### Step 7: run it

```bash
npm run dev
```

```bash
# Register donors
curl -s -X POST localhost:4000/api/donors -H "Content-Type: application/json" -d '{
  "name": "Ayesha Khan", "phone": "+923001234567", "bloodGroup": "O-",
  "city": "Lahore", "lat": 31.5204, "lng": 74.3587 }'

curl -s -X POST localhost:4000/api/donors -H "Content-Type: application/json" -d '{
  "name": "Bilal Ahmed", "phone": "+923331112222", "bloodGroup": "A+",
  "city": "Lahore", "lat": 31.4697, "lng": 74.2728,
  "lastDonationAt": "2026-10-01T00:00:00Z" }'

# Filtered, paginated list
curl -s "localhost:4000/api/donors?city=lahore&sort=name&page=1&pageSize=10"

# A patient with A+ blood near Gulberg, Lahore: compatible, eligible donors within 10 km
curl -s -G localhost:4000/api/donors/nearby \
  --data-urlencode "lat=31.5100" --data-urlencode "lng=74.3500" \
  --data-urlencode "needs=A+" --data-urlencode "radiusKm=10"

# Duplicate phone → 409
curl -s -X POST localhost:4000/api/donors -H "Content-Type: application/json" -d '{
  "name": "Someone", "phone": "+923001234567", "bloodGroup": "B+",
  "city": "Lahore", "lat": 31.5, "lng": 74.3 }'
```

```json
{
  "items": [
    {
      "id": 1, "name": "Ayesha Khan", "phone": "+923001234567", "bloodGroup": "O-",
      "city": "Lahore", "lat": 31.5204, "lng": 74.3587, "lastDonationAt": null,
      "createdAt": "2026-11-07T08:12:44.120Z", "distanceKm": 1.39
    }
  ]
}
```

The nearby search returns Ayesha (O- can give to A+) but not Bilal: he is A+ and compatible, but donated on 1 October, inside the 90-day cooldown. The JSON shown is shortened; the real response is an array of donors, each with a `distanceKm` field.

### Step 8: how a request flows through the files

```text
POST /api/donors  (from the Flutter app via Dio)
 │
 ├─ server.ts        http.Server accepts the connection, passes req/res to app
 ├─ app.ts           requestId → pino-http → helmet → cors → rateLimit → json
 ├─ donors.routes    matches POST "/" → validate({ body }) → controller.create
 ├─ validate.ts      Zod parses body; on failure next(HttpError 400)
 ├─ controller       reads res.locals.valid.body, calls service.create
 ├─ service          calls repo.create; maps 23505 → HttpError 409
 ├─ repository       INSERT ... RETURNING with $1..$7 → pg Pool → PostgreSQL
 ├─ controller       res.status(201).location(...).json(donor)
 └─ pino-http        logs "request completed" with reqId, status, time
     (any throw on the way → errorHandler → JSON error with requestId)
```

### Step 9: the Flutter side

The Flutter app (Chapter 20) talks to this API with Dio. Note how the error shape designed in the error handler becomes something the app can show:

```dart
// lib/data/donors_api.dart
import 'package:dio/dio.dart';

class DonorsApi {
  DonorsApi(this._dio);
  final Dio _dio;

  Future<List<dynamic>> nearby({
    required double lat,
    required double lng,
    required String needs,
  }) async {
    try {
      final res = await _dio.get(
        '/api/donors/nearby',
        // Dio URL-encodes values, so 'A+' is sent correctly as A%2B
        queryParameters: {'lat': lat, 'lng': lng, 'needs': needs, 'radiusKm': 10},
      );
      return res.data as List<dynamic>;
    } on DioException catch (e) {
      final body = e.response?.data;
      // Our API always returns { error, message, requestId } on failure
      final message = body is Map ? body['message'] as String? : null;
      throw Exception(message ?? 'Network error, please try again');
    }
  }
}
```

### Step 10: build, test and deploy

```bash
npm run typecheck        # tsc --noEmit: type errors fail here, before deploy
npm test                 # supertest integration tests (section 22.23)
npm run build            # src/*.ts → dist/*.js
NODE_ENV=production npm start
```

A minimal production `Dockerfile` (Chapter 33 explains every line):

```dockerfile
FROM node:26-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

`CMD` runs `node` directly, not `npm start`, so SIGTERM from Docker reaches your Node process and the graceful shutdown in `server.ts` runs.

> **Real-world example:** Pillpoint's first prototype was a single Express file like section 22.12, written in a weekend to unblock the Next.js frontend. When pharmacies, stock, search and authentication were added, it grew into this layered structure, and finally moved to NestJS. Because the services and repositories had never touched `req` and `res`, most of the business logic moved across almost unchanged.

> **Key idea:** Everything NestJS gives you, modules, DI, pipes, guards, filters, interceptors, has an Express equivalent you just built by hand: `createApp(deps)` is a DI container, `validate()` is a pipe, `requireRole()` is a guard, `errorHandler` is an exception filter, and the `timing` middleware is an interceptor. Chapter 23 shows each of them.

## Node.js and Express cheat sheet

| Goal | Code or command |
|---|---|
| Install and pin Node | `nvm install --lts` · `echo 26 > .nvmrc` · `nvm use` |
| Run with auto-restart | `node --watch server.js` · `npx tsx watch src/server.ts` |
| Load `.env` | `node --env-file=.env dist/server.js` |
| Find files next to code (ESM) | `path.join(import.meta.dirname, "data.json")` |
| Read a file without blocking | `await readFile(path, "utf8")` from `node:fs/promises` |
| Copy a stream safely | `await pipeline(src, transform, dest)` from `node:stream/promises` |
| CPU-heavy work | `new Worker(new URL("./w.js", import.meta.url))` |
| Secure random token | `crypto.randomBytes(32).toString("base64url")` |
| Compare secrets | `crypto.timingSafeEqual(a, b)` |
| Parse JSON bodies | `app.use(express.json({ limit: "100kb" }))` |
| Route parameter | `app.get("/donors/:id", ...)` → `req.params.id` (string) |
| Catch-all (Express 5) | `app.get("/*splat", ...)` |
| Router | `const r = Router(); app.use("/api/donors", r)` |
| Middleware | `(req, res, next) => { ...; next(); }` |
| Error handler | `app.use((err, req, res, next) => ...)` registered last |
| Security basics | `helmet()` · `cors({ origin: [...] })` · `rateLimit({...})` · `trust proxy` |
| Structured logs | `pino` + `pino-http` |
| Safe SQL | `pool.query("... WHERE id = $1", [id])` |
| Transaction | `pool.connect()` → `BEGIN` / `COMMIT` / `ROLLBACK` → `release()` in `finally` |
| Graceful shutdown | `process.on("SIGTERM")` → `server.close()` → `pool.end()` |
| Test a route | `await request(app).get("/api/donors").expect(200)` |

## Chapter summary

- Node.js runs JavaScript outside the browser on **V8** with **libuv**, which provides an **event loop** and **non-blocking I/O**. One JavaScript thread can serve thousands of connections because it never waits for I/O.
- The event loop runs callbacks in **phases** (timers, pending, poll, check, close). `process.nextTick` and Promise **microtasks** run between every callback. Network I/O uses the operating system; file system, DNS lookup, some crypto and zlib work use the **thread pool** (4 threads by default).
- **Never block the event loop**: avoid synchronous `fs` calls in handlers, huge synchronous loops and CPU-heavy work. Move CPU work to **worker threads**, queues or other services.
- `process` gives you arguments, environment, memory, exit codes and signals. Exit with `process.exitCode`; handle **SIGTERM** for graceful shutdown.
- **CommonJS** uses `require`/`module.exports`; **ES modules** use `import`/`export`, need file extensions, support top-level `await` and are the modern default. Set `"type"` explicitly.
- Core modules: `path` and `fs/promises` for files, `events` for EventEmitter, `crypto` for randomness, hashing and safe comparison, `child_process` (with argument arrays) for external programs.
- **Buffers** hold bytes; characters and bytes are not the same length in UTF-8. **Streams** process data in chunks with constant memory; **backpressure** slows fast producers; use **`pipeline`**.
- Load `.env` with `--env-file` and **validate configuration at startup** with Zod.
- `node:http` gives raw request and response streams. **Express** adds routing, helpers and **middleware**. Express 5 forwards async errors, uses named wildcards and has no `req.body` without a parser.
- Middleware run **in order**; each must respond or call `next()`. Error handlers have **four parameters** and go **last**.
- Use **helmet**, exact-origin **CORS**, **rate limiting** with a correct `trust proxy`, and **pino** structured logs.
- Validate every input with **Zod** at the edge and use only the parsed data.
- Structure apps by feature into **routes, controllers, services and repositories**, with `app.ts` separate from `server.ts`.
- Use a **`pg.Pool`**, `$1` placeholders, and a checked-out client for transactions, released in `finally`.
- Scale with **cluster**, **PM2** or more containers; keep shared state in Redis or PostgreSQL.
- Test routes with **supertest** and injected fake dependencies.
- **Express** is minimal, **Fastify** is fast and schema-based, **NestJS** adds architecture and DI on top of them.

## Key terms

| Term | Simple meaning |
|---|---|
| Node.js | A program that runs JavaScript outside the browser, with access to files, network and processes |
| V8 | Google's JavaScript engine, used by Chrome and Node |
| libuv | The C library that gives Node its event loop, async I/O and thread pool |
| Event loop | The loop that runs callbacks when timers fire or I/O finishes |
| Non-blocking I/O | Starting an I/O operation and continuing with other work until it finishes |
| Thread pool | libuv's background threads (default 4) for file, DNS, crypto and compression work |
| Microtask | A callback that runs right after the current code: Promise reactions, `queueMicrotask` |
| `process.nextTick` | Schedules a callback before any other queued work, even Promises |
| Blocking the event loop | Running slow synchronous code so no other request can be served |
| REPL | Interactive prompt that runs JavaScript line by line |
| LTS | Long-Term Support release line, recommended for production |
| CommonJS | Node's original module system: `require` and `module.exports` |
| ES module (ESM) | The standard JavaScript module system: `import` and `export` |
| EventEmitter | Node's class for publishing named events to listeners |
| Buffer | A fixed-size sequence of bytes for binary data |
| Stream | Data processed piece by piece as it flows (readable, writable, duplex, transform) |
| Backpressure | Slowing a fast producer down to the speed of a slow consumer |
| `pipeline` | Connects streams with backpressure, error forwarding and clean-up |
| Worker thread | An extra JavaScript thread with its own event loop for CPU-heavy work |
| Child process | A separate program started by your Node process |
| Signal | A message from the OS to a process, such as SIGTERM or SIGINT |
| Graceful shutdown | Finishing in-flight work and closing connections before exiting |
| Express | A minimal web framework for Node with routing and middleware |
| Middleware | A `(req, res, next)` function that runs before the route handler |
| `next()` | Passes control to the next middleware; `next(err)` jumps to error handlers |
| Error-handling middleware | A four-parameter function `(err, req, res, next)` that turns errors into responses |
| Router | A mini-app grouping routes under a path prefix |
| Route parameter | A named segment in a path, such as `:id`, available in `req.params` |
| Body parser | Middleware that reads and parses the request body, such as `express.json()` |
| CORS | Browser rules, set by response headers, for which origins may read an API |
| helmet | Middleware that sets HTTP security headers |
| Rate limiting | Capping how many requests a client can make in a time window |
| `trust proxy` | Express setting that tells it how many proxies to trust for the real client IP |
| Structured logging | Logging JSON objects with fields instead of free text |
| Connection pool | A set of reusable open database connections |
| Parameterised query | SQL with placeholders (`$1`) whose values are sent separately |
| Cluster | Running several copies of a Node server sharing one port |
| PM2 | A process manager that starts, restarts and clusters Node apps |
| supertest | A library for sending HTTP requests to an app in tests |

## Exercises

1. Install the current LTS release with nvm, create a project with an `.nvmrc` file and an `engines` field, and write `hello.js` that prints `process.version`, `process.platform` and the first command-line argument. Run it with `node --watch` and edit it to see it restart.
2. Run the `order.cjs` example from section 22.3, then rename it to `order.mjs` and switch it to `import`. Write down both outputs and explain each line using the event loop phases and the microtask queues.
3. Write `block.js` from section 22.3. Measure with `time curl localhost:3000/` how long the fast route takes while `/slow` runs. Then move the busy loop into a worker thread and measure again.
4. Write a script that reads a large CSV file (generate one with a loop of 1 million lines) with a Readable stream, counts the lines, and prints `process.memoryUsage().rss` at the end. Compare the memory with a version that uses `readFile`.
5. Using `pipeline`, write a script that gzips a file and then a second script that decompresses it. Deliberately pass a path that does not exist and show that your `try/catch` catches the error.
6. Create a typed `EventEmitter` called `DonationEvents` with `created` and `cancelled` events. Add two listeners, emit both events, and then remove one listener with `off`. Show what happens when you emit `error` with no listener.
7. Build the plain `node:http` donor server from section 22.12. Add `PATCH /donors/:id` and a body size limit of 10 KB, and prove with `curl` that a larger body gets `413`.
8. Rebuild the same API with Express 5. Add a `timing` middleware and a `requestId` middleware, and show their output for three requests. Then move the `timing` middleware after the routes and explain the change.
9. Write an Express route that throws inside an `async` handler. Show that Express 5 sends it to your error handler. Then install Express 4 in another folder, repeat, and observe the difference; fix it with an `asyncHandler` wrapper.
10. Add Zod validation to `GET /api/donors` for `bloodGroup`, `city`, `page` and `pageSize`. Send `?page=abc` and `?bloodGroup=O-&bloodGroup=A+` and show the error responses.
11. Configure CORS for `http://localhost:3000` only. From a small Next.js or plain HTML page on port 3000, call the API with `fetch`; then call it from a page served on port 5500 and explain the browser error. Show that `curl` works in both cases.
12. Connect the donors API to PostgreSQL with a `pg.Pool`. Write a `recordDonation` transaction, then make the second statement fail on purpose and prove with `psql` that the first insert was rolled back.
13. Add graceful shutdown to `server.ts`. Add a route that waits 5 seconds before responding, start a request to it, press Ctrl+C immediately, and show that the request still completes before the process exits.
14. Complete the BloodBridge API from section 22.25, write supertest tests for list, nearby, create, duplicate phone (409), validation (400) and not found (404) using a fake repository, build a Docker image, and run it against PostgreSQL in Docker.

## Interview questions

> **Interview:** How can Node.js handle many concurrent connections on a single thread?

Node runs JavaScript on one thread but performs I/O without blocking it. When code reads from a socket, queries a database or reads a file, libuv either registers the operation with the operating system's event notification mechanism, such as epoll on Linux, or runs it on its thread pool, and the JavaScript thread immediately continues with other work. When the operation completes, its callback is queued and the event loop runs it. Because typical web requests spend most of their time waiting for I/O, one thread can interleave thousands of requests, using far less memory than one thread per connection. The trade-off is that any long synchronous computation blocks every request, so CPU-heavy work must be moved to worker threads, separate processes or queues.

> **Interview:** Explain the phases of the Node.js event loop and where `process.nextTick` and Promises fit.

Each loop iteration runs the timers phase for expired `setTimeout` and `setInterval` callbacks, the pending callbacks phase for some deferred system callbacks, an internal idle and prepare phase, the poll phase that retrieves new I/O events, runs their callbacks and waits when there is nothing else to do, the check phase for `setImmediate` callbacks, and the close callbacks phase for events such as a socket closing. `process.nextTick` and Promise reactions are not phases: after each individual callback, Node drains the nextTick queue and then the Promise microtask queue completely before continuing. That is why a recursive `nextTick` can starve I/O, and why `setImmediate` inside an I/O callback always runs before a zero-millisecond timeout.

> **Interview:** What is the libuv thread pool used for, and when would you change its size?

Operations that the operating system cannot perform asynchronously in a portable way run on libuv's thread pool: most file system calls, `dns.lookup`, CPU-heavy crypto such as `pbkdf2`, `scrypt` and asynchronous `randomBytes`, and zlib compression. Network sockets do not use it. The default size is four threads, configurable through `UV_THREADPOOL_SIZE` before the pool is first used. If an application does heavy password hashing, many file operations or compression at the same time, those tasks queue behind each other, so raising the size towards the number of CPU cores can reduce latency. It should be done based on measurement, since more threads than cores just adds context switching.

> **Interview:** What is the difference between CommonJS and ES modules in Node.js?

CommonJS uses `require` and `module.exports`; `require` is a synchronous function call that can appear anywhere, extensions are optional and `__dirname` is available. ES modules use static `import` and `export` declarations that are parsed and linked before the code runs, which enables tree shaking, top-level `await` and live read-only bindings, but they require file extensions in relative imports and use `import.meta.dirname` instead of `__dirname`. Node chooses the format from the file extension (`.mjs`, `.cjs`) or the nearest `package.json` `type` field. Current Node can `require` ES modules that do not use top-level await, and ESM can import CommonJS, which makes mixed projects workable, but setting the type explicitly avoids confusion between tools.

> **Interview:** What are streams and backpressure, and why do they matter for a backend?

A stream processes data in chunks as it arrives instead of loading it all into memory. Readable streams produce data, writable streams consume it, duplex streams do both, and transform streams modify data in between, for example compression. Backpressure is the mechanism that keeps a fast producer from overwhelming a slow consumer: when a writable's internal buffer passes its `highWaterMark`, `write` returns false and the producer must pause until `drain`. For a backend this means you can upload, export or proxy gigabytes with constant memory and start sending the first bytes immediately. Using `stream.pipeline` handles backpressure, forwards errors and destroys all streams on failure, which `.pipe()` alone does not.

> **Interview:** How does middleware work in Express, and why does order matter?

Express keeps middleware and route handlers in one ordered stack. For each request it walks the stack and calls each layer whose path and method match with `req`, `res` and `next`. A middleware can modify the request or response, end the request by sending a response, call `next()` to continue, or call `next(err)` to skip to error-handling middleware, which is identified by having four parameters. Because execution follows registration order, the order defines behaviour: body parsers must come before routes that read `req.body`, CORS should come before anything that might reject a request, authentication before protected routes, and the 404 and error handlers last. A middleware that neither responds nor calls `next` leaves the request hanging.

> **Interview:** How are errors in async route handlers handled in Express 4 versus Express 5?

In Express 4, the router only caught synchronous throws. If an async handler rejected, the rejection was never passed to `next`, so the error handler did not run, the request hung, and on modern Node the unhandled rejection could crash the process. Developers wrapped handlers in a helper that called `.catch(next)` or used the `express-async-errors` package. Express 5 checks whether a handler or middleware returns a Promise and forwards a rejection to `next(err)` automatically, so you can throw inside async handlers and rely on a central error-handling middleware. Errors thrown inside callbacks that run later, outside the Promise chain, are still not caught, which is why callback APIs should be converted to Promises.

> **Interview:** How would you structure a medium-sized Express application?

I would separate building the app from running it: `app.ts` exports a factory that creates and configures the Express app with its dependencies, and `server.ts` creates the HTTP server, listens and handles graceful shutdown. Code is grouped by feature, and each feature has routes that map paths to middleware and controllers, controllers that translate between HTTP and the application, services that hold business rules without touching `req` and `res`, repositories that contain database queries, and schemas for validation. Cross-cutting concerns such as configuration validated at startup, logging, request IDs, authentication, validation and the error handler live in shared modules. Passing dependencies into factories allows tests to inject fakes and exercise routes with supertest.

> **Interview:** How do you prevent SQL injection in a Node.js application using `pg`?

By never concatenating user input into SQL text. With `pg`, you write placeholders such as `$1` and `$2` and pass the values as a separate array, so PostgreSQL receives the query structure and the data separately and always treats the values as data. Placeholders work only for values, so identifiers chosen by users, such as sort columns, must be mapped to a fixed whitelist of SQL fragments. Combined with input validation using a schema library, least-privilege database users and an ORM or query builder that parameterises by default, this removes the injection risk.

> **Interview:** What does a graceful shutdown of a Node.js HTTP server involve?

When the platform sends SIGTERM, the process should stop accepting new connections with `server.close()`, close idle keep-alive connections, let requests already in progress finish, and then close resources such as the database pool, Redis clients and queue workers, before exiting with code zero. A timeout forces an exit if something hangs, so the platform does not have to SIGKILL the process in the middle of a write. Health checks should start failing during shutdown so the load balancer stops routing traffic, and in Docker the Node process must receive the signal directly, which is why the container command runs `node` rather than `npm start`.
