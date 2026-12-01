# Chapter 57: Revision Notes: Node.js and Express

These notes are for the week before an interview, or for the evening before you start a new Express job. They do not teach Node.js from zero. Each section reminds you of one topic in a few bullets, shows a short piece of code, and points to the exact section of Chapter 22 (Node.js and Express) where the full explanation lives. If a bullet does not make sense to you, go back to that section and read it properly before moving on.

The order follows Chapter 22: first the Node.js runtime (event loop, modules, files, streams, processes), then Express (routing, middleware, errors, security, validation, databases, shutdown and testing). NestJS has its own notes in Chapter 58, and NestJS runs on top of Express by default, so everything here applies there too. The versions assumed are the same as in Chapter 22: **Node.js 26** (Active LTS) and **Express 5**.

> **Analogy:** Keep the picture from Chapter 22: a Node.js server is **a restaurant with one very fast waiter**. The waiter (the event loop) never waits in the kitchen. He passes orders to the kitchen (the operating system and the thread pool) and serves the next table. When a dish is ready, a bell rings (an event) and he carries it out (your callback). Everything goes well until one table asks him to peel a thousand potatoes himself (CPU-heavy JavaScript). Then every other table waits.

## 57.1 What Node.js is and why it exists

- Node.js runs JavaScript outside the browser. It is **V8** (Google's JavaScript engine) plus **libuv** (a C library for the event loop and non-blocking I/O) plus core modules such as `fs` and `http`.
- It was built to answer the **C10K problem**: serving ten thousand connections on one machine without one thread per connection.
- Your JavaScript runs on **one main thread**. Waiting for the network, the disk or the database costs that thread nothing, because the operating system or the thread pool does the waiting.
- Node is good at I/O-heavy work: APIs, real-time sockets, proxies, tooling. It is weak at long CPU work on the main thread: image processing, big loops, heavy encryption.

```javascript
// wait.mjs: two slow waits start at once. Total time is about 1 s, not 2 s.
const start = Date.now();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await Promise.all([wait(1000), wait(1000)]);
console.log(`took ${Date.now() - start} ms`); // took ~1000 ms
```

> **In one line:** Node.js is V8 plus libuv: one JavaScript thread that never waits for I/O, so it can keep many connections open at low cost.

> **Remember:** Node is fast at waiting, not at computing. Many connections waiting on I/O are cheap; one long calculation stops all of them.

Full detail: Chapter 22, section 22.1 and section 22.3

## 57.2 Installing, versions and running TypeScript

- Install Node with a **version manager** (`nvm`, `fnm`) and pin it in `.nvmrc`, in `"engines"` in `package.json` and in the Dockerfile.
- Use only **LTS** lines in production. Until Node 26, even numbers became LTS and odd numbers did not. From Node 27 there is one major release a year, and each one becomes LTS.
- `node --watch file.js` restarts on change. `node --run dev` runs a script from `package.json` without npm's extras (no `pre`/`post` hooks).
- `node file.ts` runs TypeScript by **type stripping**. It removes types but does not check them, and does not support `enum`, `namespace`, parameter properties or decorators.

| Tool | Checks types | Any TS syntax | Typical use |
|---|---|---|---|
| `node file.ts` | No | No (erasable only) | Quick scripts |
| `tsx` | No | Yes | Development, `tsx watch` |
| `tsc` | Yes | Yes | CI (`--noEmit`) and building `dist/` |

```bash
nvm install --lts && node -v > .nvmrc
npx tsx watch --env-file=.env src/server.ts   # development
npx tsc --noEmit                              # type check in CI
node --env-file=.env dist/server.js           # production runs compiled JS
```

> **Common mistake:** Thinking `node file.ts` type-checks your code. It only deletes the types and runs. A wrong type passes silently until `tsc --noEmit` or your editor reports it.

Full detail: Chapter 22, section 22.2

## 57.3 The event loop and microtasks

- The **event loop** is a loop inside libuv. Each turn passes through phases: **timers**, **pending callbacks**, **idle/prepare**, **poll**, **check**, **close callbacks**.
- **poll** is where a server spends most of its time: it waits for I/O and runs I/O callbacks.
- Between every callback, Node drains two queues completely: first `process.nextTick`, then **Promise microtasks** (`.then` and code after `await`). In an ES module's top level, the Promise queue can run first.
- Node exits when nothing is left: no timers, no open servers or sockets, no pending operations.

| API | When it runs |
|---|---|
| `process.nextTick(fn)` | Right after the current JavaScript, before Promises |
| `queueMicrotask(fn)` / `.then` | After nextTick, before the loop moves on |
| `setImmediate(fn)` | **check** phase, after I/O callbacks |
| `setTimeout(fn, 0)` | **timers** phase, after at least 1 ms |

```javascript
// order.cjs
console.log("A");
setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
Promise.resolve().then(() => console.log("promise"));
process.nextTick(() => console.log("nextTick"));
console.log("B");
// A, B, nextTick, promise, then timeout/immediate (these two may swap)
```

> **Difference:** **`process.nextTick` vs `setImmediate`.** The names are the wrong way round. `nextTick` runs before the loop continues at all, so it is the most immediate. `setImmediate` waits until the check phase, after pending I/O. Use `setImmediate` to split a long job so requests can be served between chunks. A recursive `nextTick` starves I/O completely.

> **From the past:** In June 2018, at JSConf EU, **Ryan Dahl**, who created Node.js, gave a talk called "10 Things I Regret About Node.js". He said he regretted removing Promises from Node in its early days, which led to years of callback-style core APIs. He also regretted the security model (any script can read the disk and the network) and the design of `node_modules`. In the same talk he introduced **Deno**, a new runtime built to fix these points. The lesson: early API choices in a runtime last for a decade, which is why Node still has three styles of `fs` today.

> **Remember:** The order is current code, then `nextTick`, then Promises, then the next phase. Code should never depend on the exact order of `setTimeout(fn, 0)` and `setImmediate` from the main script.

Full detail: Chapter 22, section 22.3

## 57.4 The thread pool and blocking the loop

- "Single-threaded" means **your JavaScript** runs on one thread. Node itself uses more threads.
- Network I/O uses the operating system's own notification system (epoll, kqueue, IOCP), with no extra threads.
- The **libuv thread pool** (4 threads by default) runs file system calls, `dns.lookup`, some `crypto` (`pbkdf2`, `scrypt`) and `zlib`. Change it with `UV_THREADPOOL_SIZE` before the process starts.
- **Blocking the event loop** means running long synchronous code. While it runs, no request, timer or socket message is handled.
- Typical blockers: `fs.readFileSync` in a handler, `JSON.parse` on a huge string, a slow regular expression, a big loop, synchronous hashing.

```javascript
// Measure how late the event loop is running
import { monitorEventLoopDelay } from "node:perf_hooks";

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  console.log(`p99 loop delay: ${(h.percentile(99) / 1e6).toFixed(1)} ms`);
  h.reset();
}, 5000);
```

> **From the past:** In September 2024 a security advisory (CVE-2024-45296) was published for **path-to-regexp**, the library Express uses to turn route strings into regular expressions. Some route patterns with two parameters in one path segment produced regular expressions that backtrack badly. A crafted URL could make one match take a very long time, and because matching runs on the main thread, the whole server stopped responding. Express released fixed versions quickly. The lesson: anything slow on the main thread, even inside a library you never think about, is a denial-of-service risk.

> **Remember:** Network waits are free; file, DNS lookup, crypto and zlib work share 4 pool threads; CPU-heavy JavaScript blocks everyone.

Full detail: Chapter 22, section 22.3

## 57.5 The `process` object

- `process.argv` holds command-line arguments; `process.env` holds environment variables (always **strings** or `undefined`).
- `process.exitCode = 1` sets the exit code and lets Node finish cleanly. `process.exit(1)` stops at once and may cut off logs that are still being written.
- Exit code `0` means success; anything else means failure. CI and Docker read it.
- **Signals**: `SIGINT` is Ctrl+C; `SIGTERM` is the polite "please stop" from Docker, Kubernetes, PM2 and systemd; `SIGKILL` cannot be caught.
- `uncaughtException` and `unhandledRejection` handlers are for **logging and exiting**, not for carrying on as if nothing happened.

```javascript
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { port: { type: "string", short: "p", default: "4000" } },
});
console.log("port", Number(values.port), "pid", process.pid);

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection", err);
  process.exitCode = 1; // log, then let the process manager restart us
});
```

> **From the past:** Before **Node.js 15** (October 2020), an unhandled Promise rejection only printed a warning and the process kept running. Many servers ran for months with failed database writes that nobody saw. Node 15 changed the default so an unhandled rejection crashes the process, like an uncaught exception. Some teams found hidden bugs on the day they upgraded. The lesson: a loud failure that a process manager restarts is safer than a quiet one that leaves data half-written.

> **Common mistake:** Calling `process.exit()` right after `console.log` or a logger call. Output that is still being written can be lost. Set `process.exitCode` and let the process end on its own.

Full detail: Chapter 22, section 22.4

## 57.6 Modules: CommonJS and ES modules

- **CommonJS (CJS)**: `require()` and `module.exports`. Synchronous. Has `__dirname` and `__filename`.
- **ES modules (ESM)**: `import` and `export`. The standard. Supports top-level `await`. Use `import.meta.dirname` and `import.meta.filename`.
- Node decides by extension and `package.json`: `.mjs` is ESM, `.cjs` is CJS, and `.js` follows `"type": "module"` (ESM) or its absence (CJS).
- In ESM, relative imports need the **file extension**: `import { x } from "./db.js"`, even when the source file is `db.ts`.
- Modules are **cached**: the second `import` of the same file gets the same object. Use the `node:` prefix for core modules (`node:fs`).

| | CommonJS | ES modules |
|---|---|---|
| Syntax | `require` / `module.exports` | `import` / `export` |
| Loading | Synchronous | Asynchronous, analysed before running |
| Top-level `await` | No | Yes |
| Current folder | `__dirname` | `import.meta.dirname` |
| Turned on by | `.cjs`, or no `"type"` field | `.mjs`, or `"type": "module"` |

```javascript
// ESM file in a package with "type": "module"
import { readFile } from "node:fs/promises";
import path from "node:path";

const file = path.join(import.meta.dirname, "data.json");
const data = JSON.parse(await readFile(file, "utf8")); // top-level await
export default data;
```

> **Common mistake:** Writing `import { db } from "./db"` in an ESM TypeScript project. It compiles, then fails at run time with `ERR_MODULE_NOT_FOUND` because Node does not guess extensions. Write `"./db.js"`.

> **Looking ahead:** Expect `require(esm)`, which lets CommonJS code load many ES modules, to make the CommonJS-to-ESM move much easier, so more packages will publish ESM only. What to learn now: write every new project as ESM with `"type": "module"` and learn to read both styles in old code.

Full detail: Chapter 22, section 22.5

## 57.7 Files, paths and the operating system

- `node:fs` has three styles: **sync** (`readFileSync`, blocks the loop), **callback** (`readFile(path, cb)`) and **Promise** (`node:fs/promises`). Use Promises in servers; sync is fine in start-up code and CLI scripts.
- Build paths with `path.join` and `path.resolve`, never by adding strings with `/`.
- Handle errors by `err.code`: `ENOENT` (not found), `EACCES` (no permission), `EEXIST` (already exists).
- `node:os` gives `os.cpus().length`, `os.totalmem()`, `os.tmpdir()` and `os.EOL`.

```javascript
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const dir = path.join(import.meta.dirname, "uploads");
await mkdir(dir, { recursive: true }); // no error if it already exists

try {
  const text = await readFile(path.join(dir, "notes.txt"), "utf8");
  console.log(text);
} catch (err) {
  if (err.code === "ENOENT") console.log("No notes yet");
  else throw err; // a real problem: let it go up
}
```

> **Common mistake:** Joining a user-supplied file name straight into a path. `../../etc/passwd` walks out of your folder. Resolve the full path and check that it still starts with your base folder, or store files under generated IDs.

Full detail: Chapter 22, section 22.6

## 57.8 Events and EventEmitter

- `EventEmitter` is the publish/subscribe class behind streams, servers and sockets: `on`, `once`, `off`, `emit`.
- `emit` calls listeners **synchronously**, in the order they were added. A slow listener slows the emitter.
- An `"error"` event with **no listener** throws and can crash the process.
- More than 10 listeners for one event prints a possible memory leak warning, usually because you add a listener per request and never remove it.
- `await once(emitter, "ready")` from `node:events` waits for one event as a Promise.

```javascript
import { EventEmitter, once } from "node:events";

class AlertBus extends EventEmitter {}
const bus = new AlertBus();

bus.on("sos", (deviceId) => console.log("notify family of", deviceId));
bus.on("error", (err) => console.error("alert bus error", err)); // always add this

setTimeout(() => bus.emit("sos", "nox-118"), 100);
const [id] = await once(bus, "sos");
console.log("first SOS came from", id);
```

> **Real-world example:** In NOX, a device's SOS message arrives on a Socket.IO connection. An `EventEmitter` inside the server can fan it out to three independent listeners: save to PostgreSQL, push a notification, and update the live dashboard. Each listener stays small, and a new feature is one more `on("sos", ...)`.

> **Common mistake:** Emitting `"error"` with no `"error"` listener. Node throws the error and the process can crash, so every long-lived emitter needs an error listener.

Full detail: Chapter 22, section 22.7

## 57.9 Buffers, streams and backpressure

- A **Buffer** is a fixed-size block of raw bytes. Convert with `Buffer.from("text")` and `buf.toString("utf8" | "base64" | "hex")`.
- **Streams** process data in chunks instead of loading it all into memory. Four kinds: **Readable**, **Writable**, **Duplex** (both, such as a TCP socket) and **Transform** (changes data on the way, such as gzip).
- **Backpressure**: when the writer is slower than the reader, `write()` returns `false` and you must wait for `"drain"`. Ignore it and memory grows until the process crashes.
- `pipeline()` from `node:stream/promises` handles backpressure, errors and clean-up for you. Prefer it over `.pipe()`.

```javascript
import { createReadStream, createWriteStream } from "node:fs";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";

// Compress a 2 GB log file using a few MB of memory
await pipeline(
  createReadStream("access.log"),
  createGzip(),
  createWriteStream("access.log.gz"),
);
console.log("done");
```

> **Difference:** **`readFile` vs `createReadStream`.** `readFile` loads the whole file into one Buffer: simple, and fine for small files such as config. `createReadStream` gives the file in chunks of 64 KB by default: memory stays flat whatever the file size. Use streams for uploads, exports, logs and anything a user can make big.

> **Real-world example:** An online store like Daraz could let a seller download all their orders as CSV. Loading 500,000 rows into an array and calling `res.send` would use hundreds of megabytes per request. Streaming rows from a PostgreSQL cursor through a Transform that writes CSV lines, piped into `res`, keeps memory flat and starts the download at once.

> **Common mistake:** Using `src.pipe(dest)` and assuming errors are handled. `.pipe()` does not forward errors or destroy the other streams, which leaks file handles. Use `pipeline()`.

Full detail: Chapter 22, section 22.8 and section 22.9

## 57.10 crypto, child processes and worker threads

- `crypto.randomBytes(32).toString("base64url")` makes tokens; `crypto.randomUUID()` makes IDs. Never use `Math.random()` for secrets.
- Hash passwords with `scrypt` (built in), bcrypt or argon2. A plain SHA-256 is too fast for passwords.
- Compare secrets with `crypto.timingSafeEqual`, so an attacker cannot learn the answer from response times.
- `child_process.execFile` / `spawn` run other programs. Avoid `exec` with user input, because it goes through a shell.
- `worker_threads` run JavaScript on another thread with its own event loop. Use them for CPU work; they talk to the main thread through messages.

| Need | Use |
|---|---|
| Run another program (ffmpeg, git) | `child_process.spawn` / `execFile` |
| CPU-heavy JavaScript | `worker_threads` |
| Use every core for HTTP | `cluster` or several containers |
| Long background jobs | A queue such as BullMQ (Chapter 24) |

```javascript
import { createHmac, timingSafeEqual } from "node:crypto";

// Verify a payment webhook signature
export function isValidSignature(rawBody, header, secret) {
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(header ?? "", "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
```

> **Real-world example:** A payments app like JazzCash or Easypaisa could call your server with a webhook when a payment succeeds. Your route must verify the HMAC signature against the **raw** body bytes with `timingSafeEqual` before marking an order as paid. Without the check, anyone who finds the URL can mark their own order as paid.

> **From the past:** In March 2022 the maintainer of **node-ipc**, an npm package used by other popular tools including Vue CLI, published versions containing code that overwrote files on computers whose IP address appeared to be in Russia or Belarus. It was a protest against the war in Ukraine, but it ran on developers' and build machines without their knowledge. The lesson: every dependency runs with your process's full permissions, so lock versions, review updates and keep the dependency list short.

> **Looking ahead:** Node now has an experimental **permission model** (`--permission`) that can limit which files a process may read or write and whether it may start child processes. Expect it to mature and to be used for running untrusted scripts and build tools. What to learn now: the idea of least privilege for processes, so you can apply such flags when they become common.

> **Common mistake:** Comparing a signature or token with `===`. The comparison stops at the first wrong byte, which leaks timing information. Use `timingSafeEqual` on equal-length Buffers.

Full detail: Chapter 22, section 22.10

## 57.11 Environment variables and configuration

- Keep secrets and per-environment values in **environment variables**, never in code or Git.
- `node --env-file=.env app.js` loads a `.env` file with no package. Commit `.env.example`, ignore `.env`.
- Every value in `process.env` is a string, so `"false"` is truthy and `"4000"` is not a number.
- Validate all configuration **once, at start-up**, with Zod, and import the typed `config` object everywhere else.

```typescript
// src/config.ts
import { z } from "zod";

const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.url(),
  CORS_ORIGINS: z.string().transform((s) => s.split(",")),
});

export const config = Env.parse(process.env); // crash at start-up if anything is wrong
```

> **Common mistake:** Reading `process.env.X` all over the code. A missing variable shows up as `undefined` deep inside a request hours after deployment. Parse once at start-up so a bad deploy fails in the first second.

Full detail: Chapter 22, section 22.11

## 57.12 An HTTP server with plain `node:http`

- `http.createServer((req, res) => ...)` gives you a raw request (a Readable stream) and response (a Writable stream).
- You must parse the URL, route by method and path, read the body chunk by chunk and set headers yourself.
- Every response must end with `res.end()`, or the client waits until it times out.
- Express is a layer on top of this: an Express `app` is itself a request handler you can pass to `http.createServer(app)`.

```javascript
import http from "node:http";

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }
  res.writeHead(404).end();
});

server.listen(4000, () => console.log("http://localhost:4000"));
```

> **In one line:** `node:http` gives you streams and nothing else; Express adds routing, body parsing, middleware and error handling on top of the same server.

> **Looking ahead:** Node keeps adding standard Web APIs such as `fetch`, `Request`, `Response` and Web Streams, which Deno, Bun and edge platforms also support. Expect more server code to be written against these shared APIs so it runs on several runtimes. What to learn now: prefer `fetch` and Web Streams in new code where they fit, and know how they map to `node:http` and Node streams.

> **Remember:** In `node:http` every path must end with `res.end()`, and `req.url` is only the path and query, so build a full `URL` with the `Host` header.

Full detail: Chapter 22, section 22.12

## 57.13 Express: the app and routing

- `const app = express()` creates the app. `app.get/post/put/patch/delete(path, ...handlers)` adds routes. `app.listen(port)` starts a `node:http` server.
- **Route parameters**: `/donors/:id` gives `req.params.id`, always a **string**. **Query strings**: `?page=2` gives `req.query.page`, also a string.
- `express.Router()` groups routes; mount it with `app.use("/api/donors", router)`.
- Routes match **in the order they are added**. Put `/donors/nearby` before `/donors/:id`, or `nearby` is taken as an ID.
- Express 5 uses `path-to-regexp` v8: wildcards need a name (`/*splat`), optional parts use braces (`/stats{/:year}`), and inline regex such as `/:id(\\d+)` is gone.

```typescript
import express, { Router } from "express";

const donors = Router();
donors.get("/nearby", (req, res) => res.json({ lat: req.query.lat })); // before /:id
donors.get("/:id", (req, res) => res.json({ id: Number(req.params.id) }));

const app = express();
app.use("/api/donors", donors);
app.listen(4000);
```

> **Common mistake:** Keeping `app.get("*", ...)` after upgrading to Express 5. The app throws `TypeError: Missing parameter name` at start-up. Use `"/*splat"`, or for a 404 handler simply `app.use((req, res) => ...)` at the end.

Full detail: Chapter 22, section 22.13 and section 22.14

## 57.14 Request bodies and responses

- Add body parsers yourself: `express.json({ limit: "100kb" })` for JSON, `express.urlencoded({ extended: false })` for HTML forms. File uploads need `multer` or similar.
- Webhook routes that verify signatures need `express.raw({ type: "application/json" })` on **that route only**, so the exact bytes are kept.
- Send with `res.json(obj)`, `res.status(201).json(obj)`, `res.sendStatus(204)`, `res.redirect(url)`, `res.sendFile(absPath)`.
- Send **one** response per request. A second one throws `ERR_HTTP_HEADERS_SENT`.

| Code | Meaning | Typical use |
|---|---|---|
| 200 / 201 / 204 | OK / Created / No content | Read / create / delete |
| 400 / 401 / 403 | Bad input / not logged in / not allowed | Validation / auth / roles |
| 404 / 409 / 422 / 429 | Not found / conflict / unprocessable / too many | Lookups / duplicates / rules / rate limit |
| 500 / 503 | Server bug / unavailable | Errors / shutdown, overload |

```typescript
app.post("/api/webhooks/payment", express.raw({ type: "application/json" }), (req, res) => {
  const raw: Buffer = req.body; // the exact bytes the provider signed
  res.sendStatus(raw.length > 0 ? 200 : 400);
});

app.use(express.json({ limit: "100kb" })); // JSON for every other route
app.post("/api/donors", (req, res) => {
  if (!req.body?.name) return res.status(400).json({ error: "name is required" });
  res.status(201).json({ id: 1, name: req.body.name });
});
```

> **Common mistake:** Forgetting `return` before an early `res.status(400).json(...)`. The code continues, reaches the second `res.json`, and Express throws `Cannot set headers after they are sent to the client`.

Full detail: Chapter 22, section 22.15

## 57.15 Middleware and `next()`

- **Middleware** is a function `(req, res, next)` that runs before the route handler. It can read or change `req`/`res`, end the response, or call `next()` to pass control on.
- Middleware runs **in the order of `app.use`**. A request passes down the list until something sends a response.
- `next()` goes to the next middleware; `next(err)` skips to the error handlers; `next("route")` skips the rest of this route's handlers.
- Attach at app level (`app.use(fn)`), path level (`app.use("/api", fn)`), router level, or per route (`app.get("/x", auth, handler)`).
- A **middleware factory** is a function that returns middleware, such as `requireRole("admin")`.

```text
Recommended order in app.ts
  1. trust proxy setting       6. rate limiter
  2. request ID + pino-http    7. routers (/api/...)
  3. helmet                    8. 404 handler
  4. cors                      9. error handler (4 arguments, LAST)
  5. body parsers
```

```typescript
import type { Request, Response, NextFunction } from "express";

export const requireRole =
  (role: string) => (req: Request, res: Response, next: NextFunction) => {
    if (res.locals.user?.role !== role) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next(); // allowed: continue to the handler
  };

// app.delete("/api/donors/:id", authenticate, requireRole("admin"), controller.remove);
```

> **Remember:** Every middleware must do exactly one of two things: send a response, or call `next()`. Doing neither leaves the request hanging. Doing both causes "headers already sent".

Full detail: Chapter 22, section 22.16

## 57.16 Error handling

- An **error-handling middleware** has **four** arguments `(err, req, res, next)`. Express recognises it by the count, so keep all four even if you do not use `next`.
- Register it **after** all routes and the 404 handler.
- In **Express 5**, a thrown error or rejected Promise in an async handler goes to the error handler automatically. Express 4 needed an `asyncHandler` wrapper or `express-async-errors`.
- Errors thrown inside an old-style **callback** (`setTimeout`, callback `fs`) are still not caught. Use Promise APIs.
- Throw typed errors (an `HttpError` class with status and code). Show their message to the client; for unknown errors, log the details and send a generic 500.

```typescript
import type { Request, Response, NextFunction } from "express";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  req.log?.error({ err }, "Unhandled error"); // pino-http adds req.log
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong" } });
}
```

> **Difference:** **Express 4 vs Express 5 errors.** In Express 4, `async (req, res) => { throw ... }` gave an unhandled rejection: the request hung and modern Node crashed. In Express 5, the same code reaches your error handler. Express 5 also needs Node 18 or newer and removes old APIs such as `req.param()` and `res.sendfile()`.

> **In one line:** Throw typed errors, let Express 5 forward them, and handle them all in one four-argument middleware registered last.

Full detail: Chapter 22, section 22.17

## 57.17 Static files, CORS, security headers, rate limiting and logging

- `express.static("public")` serves files. In production, a CDN or Nginx usually does this instead.
- **CORS** is enforced by the **browser**, not the server. `cors({ origin: [...] })` tells the browser which origins may read responses. It does not protect the API from curl or mobile apps.
- `helmet()` sets security headers (Content-Security-Policy, `X-Content-Type-Options`, HSTS and others) and removes `X-Powered-By`.
- `express-rate-limit` limits requests per client. Behind a proxy, set `app.set("trust proxy", 1)` so `req.ip` is the real client address.
- Log with **pino** and `pino-http`: JSON lines, a request ID per request, and `redact` for passwords and tokens.

```typescript
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";

const app = express();
app.set("trust proxy", 1); // one proxy (Nginx or a load balancer) in front
app.use(pinoHttp({ redact: ["req.headers.authorization"] }));
app.use(helmet());
app.use(cors({ origin: ["https://pillpoint.pk"], credentials: true }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60_000, limit: 20 }));
```

> **Difference:** **CORS vs authentication.** CORS only controls which **web pages** in a browser may read your responses. Authentication controls **who** may call the API at all. A Flutter app, Postman or a script ignores CORS completely, so every protected route still needs a token check.

> **Real-world example:** A university LMS could put a strict limit of 10 attempts per 15 minutes on its login route, while course pages get a looser limit. During result week, thousands of students refresh the results page at once. A per-route limit stops password guessing without blocking honest students from reading their grades.

> **Common mistake:** Adding a rate limiter behind Nginx without `trust proxy`. Every request then seems to come from the proxy's IP, so one busy user blocks everyone.

Full detail: Chapter 22, section 22.18

## 57.18 Validation with Zod

- Never trust `req.body`, `req.query` or `req.params`. Validate at the edge of the API, before any service code runs.
- A Zod schema checks the shape **and** gives you a TypeScript type with `z.infer`.
- Use `safeParse` in middleware so you can return a `400` with field errors instead of throwing.
- `z.coerce.number()` turns query-string text into numbers.
- In Express 5 `req.query` is a read-only getter, so store the clean values in `res.locals` (as Chapter 22 does).

```typescript
import { z } from "zod";

export const CreateDonor = z.object({
  name: z.string().trim().min(2).max(80),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]),
  phone: z.string().regex(/^03\d{9}$/), // Pakistani mobile number
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type CreateDonorInput = z.infer<typeof CreateDonor>;

// const result = CreateDonor.safeParse(req.body);
// if (!result.success) return res.status(400).json(z.flattenError(result.error));
```

> **Common mistake:** Validating `req.body` but then passing `req.body` (not the parsed result) to the service. Zod strips unknown keys only in the value it **returns**. Pass `result.data`, or an attacker's extra `role: "admin"` field reaches your database code.

Full detail: Chapter 22, section 22.19

## 57.19 Structuring an Express app

- Split by layer: **routes** (URL to handler), **controllers** (read the request, send the response), **services** (business rules), **repositories** or `db` (SQL).
- Controllers know Express; services do not. A service takes plain values and returns plain values, so you can test it without HTTP.
- Export a `createApp()` function from `app.ts` and call `listen` only in `server.ts`. Tests import the app without opening a port.
- For bigger apps, group by **feature** (`donors/`, `requests/`) with the layers inside each folder.

```text
src/
├── app.ts            createApp(): middleware, routers, error handler
├── server.ts         http.createServer(app), listen, shutdown
├── config.ts         Zod-validated environment
├── db.ts             pg Pool
├── errors.ts         HttpError and helpers
├── middleware/       validate.ts, auth.ts, requestId.ts
└── donors/
    ├── donors.routes.ts       Router and validation
    ├── donors.controller.ts   req/res in, calls the service
    ├── donors.service.ts      rules: 90-day cooldown, 10 km radius
    └── donors.repository.ts   parameterised SQL
```

> **Remember:** Separate the app from the server and the rules from HTTP. Both splits exist so you can test each part on its own. NestJS (Chapter 58) builds this same split into the framework with modules, controllers and providers.

Full detail: Chapter 22, section 22.20

## 57.20 PostgreSQL with `pg`

- Use a **`Pool`**, not one `Client`. A pool keeps a few open connections and lends one to each query. Create one pool per process.
- Always use **parameterised queries** (`$1`, `$2`). The values travel separately from the SQL, so SQL injection is impossible.
- `bigint` and `numeric` come back as **strings**; `COUNT(*)` is `bigint`. Cast with `::int` or use `Number()`.
- A **transaction** must run on **one client**: `pool.connect()`, `BEGIN`, queries, `COMMIT` or `ROLLBACK`, then `release()` in `finally`.

```typescript
import pg from "pg";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export async function acceptRequest(requestId: number, donorId: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("UPDATE requests SET status = 'matched' WHERE id = $1", [requestId]);
    await client.query("UPDATE donors SET last_donated_at = now() WHERE id = $1", [donorId]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release(); // forget this and the pool runs dry after 10 requests
  }
}
```

> **Common mistake:** Writing `` pool.query(`SELECT * FROM donors WHERE city = '${city}'`) `` is SQL injection. A city of `x' OR '1'='1` returns every donor's phone number. Always pass values in the second argument.

> **Real-world example:** A hospital system could book an appointment with two writes: mark the doctor's slot as taken and insert the appointment row. Inside one transaction with `SELECT ... FOR UPDATE` on the slot, two receptionists clicking at the same moment cannot both book it. One waits, sees the slot is taken, and gets a `409`.

Full detail: Chapter 22, section 22.21

## 57.21 Graceful shutdown, clustering and PM2

- On deploy, the platform sends **SIGTERM**, waits a grace period (often 10 to 30 s), then sends **SIGKILL**.
- **Graceful shutdown**: stop accepting connections (`server.close()`), let requests in progress finish, close pools and clients (`pool.end()`), exit with a code, and force-exit after a timeout.
- Make the health check return `503` while shutting down so the load balancer stops sending traffic.
- **cluster** forks one worker per core that share a port. **PM2** does the same with `-i max` and also restarts crashed processes and keeps logs. In Docker or Kubernetes, run one process per container and scale containers instead.

```typescript
import http from "node:http";
import { createApp } from "./app.js";
import { pool } from "./db.js";

const server = http.createServer(createApp()).listen(4000);

process.on("SIGTERM", () => {
  setTimeout(() => process.exit(1), 10_000).unref(); // give up after 10 s
  server.close(async () => {
    await pool.end();
    process.exitCode = 0;
  });
  server.closeIdleConnections(); // drop idle keep-alive sockets now
});
```

> **Real-world example:** A food delivery app like foodpanda could deploy many times a day during dinner rush. Without graceful shutdown, a customer's "Place order" request that is halfway through could be cut off after the payment was taken but before the order row was saved. With it, the old process finishes that request, and only new requests go to the new version.

> **From the past:** In late 2014 a group of core contributors, unhappy with how slowly Node.js was released under the company **Joyent**, forked it as **io.js** and shipped frequent releases with newer V8 versions. In 2015 the two projects joined under the new **Node.js Foundation**, and **Node.js 4.0** (September 2015) combined them. That merge started the regular release schedule and the LTS lines you pin in `.nvmrc` today. The lesson: open governance and a predictable release plan matter as much to users as features.

> **Common mistake:** Calling `process.exit(0)` straight away on SIGTERM. Requests in progress are cut off. Close the server first, then the pool, and only force-exit after a timeout.

Full detail: Chapter 22, section 22.22

## 57.22 Testing Express apps with supertest

- **supertest** sends real HTTP requests to your `app` without opening a port: `request(app).get("/x")`.
- This is why `createApp()` lives apart from `server.ts`.
- Run tests with Vitest, Jest or the built-in `node:test`. Use a separate test database, reset between tests, and close the pool after all tests.
- Test the contract: status code, response shape, validation errors and auth failures, not only the happy path.

```typescript
import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("POST /api/donors", () => {
  it("rejects an invalid blood group", async () => {
    const res = await request(createApp())
      .post("/api/donors")
      .send({ name: "Ayesha", bloodGroup: "Z+", phone: "03001234567", lat: 31.5, lng: 74.3 })
      .expect(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });
});
```

> **Difference:** **Unit test vs supertest integration test.** A unit test calls a service function directly with fake data: fast, and it checks business rules such as the 90-day cooldown. A supertest test goes through routing, middleware, validation and the error handler: slower, and it checks that the pieces are wired together. You need both.

> **Common mistake:** Calling `app.listen()` inside `app.ts`. Tests then open real ports and fail with `EADDRINUSE`. Export `createApp()` and listen only in `server.ts`.

Full detail: Chapter 22, section 22.23

## 57.23 Express vs Fastify vs NestJS

| | Express | Fastify | NestJS |
|---|---|---|---|
| Style | Minimal, unopinionated | Minimal, plugin-based | Full framework, opinionated |
| Speed | Good | Faster (schema-based serialisation) | Same as the adapter it uses |
| Validation | Add Zod or similar | JSON Schema built in | Pipes with class-validator or Zod |
| Structure | You decide | Plugins and encapsulation | Modules, controllers, providers, DI |
| Best for | Small APIs, learning, legacy code | High-throughput APIs | Large teams and long-lived apps |

- NestJS uses Express under the hood by default and can switch to Fastify with an adapter.
- Express has the largest middleware ecosystem and the most existing code in companies.
- Choose by team size and the life of the project, not by benchmark numbers alone.

> **Looking ahead:** Expect Node's built-in tools to keep replacing small packages: `--env-file` replaced `dotenv`, `--watch` replaced `nodemon`, and `node:test` is now good enough for many projects. Type stripping is likely to cover more TypeScript over time, so small services may run `.ts` files with no build step. What to learn now: know which built-in replaces which package, so you can keep dependency lists short.

> **Looking ahead:** Express 5 is now the default for new projects, and Express has an active technical committee again. Expect Express 4 to keep running in company codebases for years, which makes 4-to-5 upgrades common freelance work. What to learn now: the path syntax and async error changes in sections 57.13 and 57.16.

> **Remember:** NestJS runs on Express by default, so Express knowledge carries straight into NestJS.

Full detail: Chapter 22, section 22.24

## Node.js and Express cheat sheet

| Goal | Code or command |
|---|---|
| Pin Node | `nvm install --lts` · `.nvmrc` · `"engines"` · `FROM node:26-slim` |
| Develop | `node --watch app.js` · `npx tsx watch src/server.ts` |
| Load `.env` | `node --env-file=.env dist/server.js` |
| Folder of this file (ESM) | `import.meta.dirname` |
| Non-blocking file read | `await readFile(p, "utf8")` from `node:fs/promises` |
| Stream with backpressure | `await pipeline(src, transform, dest)` |
| Run later, after I/O | `setImmediate(fn)` |
| CPU work | `new Worker(new URL("./w.js", import.meta.url))` |
| Token / ID | `randomBytes(32).toString("base64url")` · `randomUUID()` |
| Compare secrets | `timingSafeEqual(a, b)` (same length first) |
| JSON body | `app.use(express.json({ limit: "100kb" }))` |
| Webhook body | `express.raw({ type: "application/json" })` on that route |
| Catch-all (Express 5) | `"/*splat"` · optional `"{/:id}"` |
| Middleware | `(req, res, next) => { ...; next(); }` |
| Error handler | `app.use((err, req, res, next) => ...)` registered last |
| Security | `helmet()` · `cors({ origin })` · `rateLimit()` · `trust proxy` |
| Logging | `pino` + `pino-http` with `redact` |
| Validation | `Schema.safeParse(req.body)` → use `result.data` |
| Safe SQL | `pool.query("... WHERE id = $1", [id])` |
| Transaction | `connect` → `BEGIN` → `COMMIT`/`ROLLBACK` → `release()` in `finally` |
| Shutdown | `SIGTERM` → `server.close()` → `pool.end()` → timeout `exit(1)` |
| Test | `await request(app).get("/x").expect(200)` |

## Chapter summary

- Node.js is **V8 + libuv**. Your JavaScript runs on one thread; the event loop runs callbacks when I/O finishes, so waiting costs almost nothing.
- The loop phases are timers, pending, poll, check and close. `process.nextTick` and Promise microtasks are drained between every callback. File, DNS lookup, some crypto and zlib use the 4-thread **thread pool**.
- **Never block the loop.** Use Promise APIs, streams for big data, and worker threads or queues for CPU work.
- `process` gives arguments, environment, exit codes and signals. Handle **SIGTERM** for graceful shutdown; prefer `process.exitCode` to `process.exit()`.
- Modern projects use **ES modules** with `"type": "module"`, file extensions in imports and `import.meta.dirname`.
- **Streams** with `pipeline()` handle backpressure; **Buffers** hold raw bytes; `crypto` gives safe random values, HMACs and constant-time comparison.
- Configuration comes from environment variables, loaded with `--env-file` and validated once with Zod.
- **Express 5** adds routing, middleware and error handling to `node:http`. Middleware runs in order; each one sends a response or calls `next()`; the four-argument error handler goes last and catches async errors automatically.
- Production basics: `helmet`, strict `cors`, rate limits, `trust proxy`, pino logs, Zod validation, a `pg` pool with parameterised queries and transactions on one client.
- Separate `app.ts` from `server.ts`, controllers from services, and test with supertest plus unit tests.
- Express is minimal and everywhere; Fastify is faster with schemas built in; NestJS gives structure for large apps and runs on Express by default.

## Key terms

| Term | Simple meaning |
|---|---|
| V8 | Google's engine that compiles and runs JavaScript |
| libuv | C library that gives Node its event loop, thread pool and non-blocking I/O |
| Event loop | The loop that runs your callbacks when timers fire or I/O finishes |
| Thread pool | 4 background threads (by default) for file, DNS lookup, crypto and zlib work |
| Blocking | Long synchronous code that stops the event loop from serving anything else |
| CommonJS | Node's original module system with `require` |
| ES modules | Standard JavaScript modules with `import` / `export` |
| Stream | Data handled in chunks over time |
| Backpressure | Slowing the producer when the consumer cannot keep up |
| Middleware | A `(req, res, next)` function that runs in order before handlers |
| Router | A mini app that groups related routes under one path |
| CORS | Browser rule about which origins may read your API's responses |
| Connection pool | A set of open database connections shared by many requests |
| Parameterised query | SQL with `$1` placeholders and values sent separately |
| Graceful shutdown | Finishing current work and closing resources before exiting |

## Exercises

1. Without running it, write down the output order of the script in section 57.3. Run it as `order.cjs` and again as `order.mjs`, and explain any difference.
2. Write a route that runs a 3-second synchronous loop. Call it once, then call `/health` straight after and time the response. Move the loop into a worker thread and repeat.
3. Convert a small CommonJS script that uses `require`, `module.exports` and `__dirname` into an ES module.
4. Use `pipeline()` to stream a large CSV file through a Transform that upper-cases every line into a new file. Watch memory with `process.memoryUsage().rss` while it runs.
5. Write `config.ts` with Zod for `PORT`, `DATABASE_URL` and `JWT_SECRET` (at least 32 characters). Start the app with a missing variable and check that it fails at once with a clear message.
6. Build an Express 5 router for `/api/requests` with list, get by ID, create and cancel routes. Add a `/api/requests/open` route and make sure the order of routes is correct.
7. Write a `requestId` middleware that reads `X-Request-Id` or creates one with `randomUUID()`, puts it on `res.locals` and in the response header.
8. Add an `HttpError` class, a 404 handler and an error handler. Throw from an async handler and confirm that Express 5 returns your JSON error.
9. Write a transaction function that books a hospital appointment slot using `SELECT ... FOR UPDATE`. Call it twice at the same time with `Promise.all` and check that only one succeeds.
10. Add graceful shutdown to your server, start a slow route that takes 5 seconds, send `SIGTERM` during the request, and confirm the request still completes. Then write supertest tests for the validation errors of one route.

## Interview questions

> **Interview:** Node.js is single-threaded. How can it handle thousands of connections at once?

Only the JavaScript runs on one thread. When code starts I/O, such as a database query, Node hands the waiting to the operating system (for network sockets) or the libuv thread pool (for files, DNS lookup and some crypto) and returns at once. The event loop then runs other callbacks. When the I/O finishes, its callback is queued and runs on the main thread. A waiting connection costs only a small object, not a thread with its own stack, so one process can keep thousands of connections open. The limit is CPU work: while JavaScript computes, nothing else runs.

> **Interview:** Explain the event loop phases and where `process.nextTick` and Promises fit.

Each turn of the loop goes through timers (`setTimeout`, `setInterval`), pending callbacks, an internal idle/prepare phase, poll (wait for I/O and run I/O callbacks), check (`setImmediate`) and close callbacks. `process.nextTick` and Promise microtasks are not phases. They are drained completely after every callback, nextTick first in CommonJS, before the loop continues. That is why a recursive `nextTick` or Promise chain can starve I/O. Inside an I/O callback, `setImmediate` always runs before a `setTimeout(fn, 0)`, because check comes right after poll.

> **Interview:** What is the libuv thread pool, and when would you change its size?

It is a set of background threads, 4 by default, that libuv uses for work the operating system cannot do asynchronously: file system calls, `dns.lookup`, `crypto.pbkdf2` and `scrypt`, and zlib compression. Network sockets do not use it. If an API hashes many passwords or does heavy file work, all 4 threads can be busy and other file or DNS work queues up behind them. You can raise `UV_THREADPOOL_SIZE` (set it before the process starts) after measuring. For heavy CPU work it is usually better to use worker threads or a separate service.

> **Interview:** What does "blocking the event loop" mean, and how do you find and fix it?

It means running synchronous code long enough that the loop cannot serve other callbacks. Examples are `readFileSync` in a handler, parsing a huge JSON string, a slow regular expression, or a big loop. Every other request waits, and health checks may fail. You find it with `monitorEventLoopDelay` from `node:perf_hooks`, with APM tools, or with `node --cpu-prof`. You fix it by using async APIs, streaming big data, splitting work with `setImmediate`, moving CPU work to worker threads, or sending it to a job queue.

> **Interview:** What is the difference between CommonJS and ES modules in Node.js?

CommonJS uses `require` and `module.exports`, loads synchronously, and gives `__dirname`. ES modules use `import` and `export`, are the JavaScript standard, are analysed before they run, support top-level `await`, and use `import.meta.dirname`. Node picks the system by extension (`.mjs`, `.cjs`) or by the `"type"` field in `package.json` for `.js` files. In ESM, relative imports must include the file extension. Modern Node can `require()` many ES modules, but new projects should simply use ESM.

> **Interview:** What are streams and backpressure, and why do they matter for a backend?

Streams process data in chunks, so memory use stays small whatever the size of the data. There are Readable, Writable, Duplex and Transform streams, and HTTP requests and responses are streams too. Backpressure is what happens when the destination is slower than the source: `write()` returns `false` and the source should pause until `"drain"`. If you ignore it, chunks pile up in memory. `pipeline()` from `node:stream/promises` handles backpressure, errors and clean-up, so it is the safe default for uploads, exports and file copies.

> **Interview:** How does middleware work in Express, and why does order matter?

Middleware functions receive `req`, `res` and `next` and run in the order they were registered. Each one either sends a response or calls `next()` to pass the request on; `next(err)` jumps to error handlers. Order matters because later middleware depends on earlier work: body parsers must run before handlers that read `req.body`, authentication before role checks, `trust proxy` before the rate limiter uses `req.ip`, and the error handler must be last or it will never see errors from routes registered after it.

> **Interview:** How are errors from async route handlers handled in Express 4 versus Express 5?

In Express 4, if an async handler threw or its Promise rejected, Express did not see it. The error handler never ran, the request hung, and on modern Node the unhandled rejection crashed the process. Teams wrapped handlers with an `asyncHandler` that called `.catch(next)`, or used `express-async-errors`. Express 5 catches rejected Promises from handlers and middleware and calls `next(err)` itself. Errors thrown inside old callbacks, such as in a `setTimeout`, are still not caught in either version.

> **Interview:** What does CORS protect against, and what does it not protect against?

CORS is a browser rule. It stops JavaScript on another website from reading your API's responses unless your server says that origin is allowed, which protects users' logged-in sessions from being used by a malicious page. It does not protect the API itself. Postman, curl, scripts and mobile apps ignore CORS, so every protected route still needs authentication, authorisation, validation and rate limits. Allow only the origins you need, and never combine `origin: "*"` with credentials.

> **Interview:** How do you prevent SQL injection when using `pg`?

Always use parameterised queries: write `$1`, `$2` in the SQL text and pass the values as an array in the second argument. PostgreSQL receives the SQL and the values separately, so a value can never change the structure of the query. Never build SQL with template strings from user input. For dynamic parts that cannot be parameters, such as a sort column, choose from a fixed allow-list in code. Validate input with Zod as well, and give the database user only the permissions it needs.

> **Interview:** What does a graceful shutdown of a Node.js HTTP server involve?

On SIGTERM, the server first marks itself as shutting down so the health check returns 503 and the load balancer stops sending traffic. It calls `server.close()` to stop accepting new connections and closes idle keep-alive sockets. Requests in progress are allowed to finish. Then it closes database pools, Redis clients and queues, and exits with code 0. A timer with `unref()` force-exits with code 1 after a limit shorter than the platform's grace period, so a stuck request cannot cause a SIGKILL in the middle of a write.

> **Interview:** How would you structure a medium-sized Express API, and how do you test it?

I separate `app.ts`, which builds the app with middleware, routers and the error handler, from `server.ts`, which listens and handles shutdown. Configuration is validated once in `config.ts`. Each feature has its own folder with routes and validation, a controller that only deals with `req` and `res`, a service with the business rules and no Express imports, and a repository with parameterised SQL. Services get unit tests with fake data. The HTTP contract gets supertest tests against `createApp()` with a test database, covering success, validation errors and auth failures.

> **Interview:** When would you pick Express, Fastify or NestJS for a new project?

Express suits small APIs, prototypes and teams that already know it; it has the biggest ecosystem but leaves structure to you. Fastify suits services where throughput matters, and it brings JSON Schema validation, fast serialisation and a clean plugin system. NestJS suits larger teams and long-lived products, because modules, dependency injection, guards and pipes give everyone the same structure; it runs on Express by default and can use Fastify. For something like BloodBridge with several developers and many features, I would choose NestJS; for a small webhook receiver, Express or Fastify.
