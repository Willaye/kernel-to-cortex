# Chapter 61: JavaScript Beyond Node and React: Bun, Deno, Hono, Fastify, GraphQL, tRPC, Drizzle, React Native with Expo, Electron and Tauri

You already know the main road of JavaScript. Node.js runs your servers, Express and NestJS give them shape, Prisma talks to PostgreSQL, React and Next.js draw the web pages, and Flutter covers your phones. That stack can build NOX, BloodBridge, Pillpoint and ScamShield AI, and it is a good stack to be hired for. But open almost any job advert or open-source project from the last few years and you will meet names that are not on that road: "Bun", "Hono on Cloudflare Workers", "Fastify", "GraphQL gateway", "tRPC", "Drizzle", "React Native with Expo", "Electron", "Tauri".

None of these tools is a new language. They are all JavaScript or TypeScript, so you can read their code from day one. What changes is the **job** each one does and the **trade-off** it makes. Bun and Deno replace Node as the program that runs your code. Hono and Fastify replace Express as the way you write a server. GraphQL and tRPC replace REST as the way a client asks for data. Drizzle replaces Prisma as the way you talk to SQL. React Native replaces Flutter for mobile apps, and Electron and Tauri take your web skills to the desktop.

This chapter treats each tool the same way. First the problem it solved and a short history. Then a working example you can run, with the commands to create, run, test and ship it. Then an honest comparison with the tool you already know from your stack, so you can answer the interview question "why would you choose this over X?" The chapter ends with a project that joins several of them together: an order tracker for a food delivery app, with a Hono API on Bun, Drizzle on PostgreSQL, an Expo phone app and a Tauri desktop screen for the restaurant kitchen.

**What you will learn in this chapter**

- The map of the JavaScript world outside Node and React: runtimes, server frameworks, API styles, data tools and client platforms
- Bun: the all-in-one runtime, package manager, test runner and bundler, with `Bun.serve`, `bun:sqlite` and Bun's SQL client
- Deno: secure-by-default permissions, web-standard APIs, JSR, and what the Deno team joining Cloudflare means for you
- Hono: a tiny web-standard framework that runs on Bun, Node, Deno and edge platforms, with a typed RPC client
- Fastify: schema-first validation and serialisation, plugins, hooks and testing with `inject`
- GraphQL: schemas, resolvers, the N+1 problem with DataLoader, and how to secure a GraphQL API
- tRPC: end-to-end type safety without a schema file, and when it does not fit
- Drizzle ORM: SQL-shaped TypeScript queries, `drizzle-kit` migrations and a full comparison with Prisma
- React Native with Expo: components, Expo Router, device APIs, EAS Build and Update, and a mapping from Flutter
- Electron and Tauri: desktop apps from web code, their process models and security rules
- How to choose between all of these, and how they compare with TypeScript, Python and Dart tools you know

> **Analogy:** Think of a big **food court** in a shopping mall. The **building** supplies electricity, water and gas to every stall: that is the **runtime** (Node, Bun or Deno). Each **stall** organises its own counter, staff and order slips: that is the **server framework** (Express, Fastify, Hono or NestJS). The way you **order** is the **API style**. A REST stall has a fixed numbered menu. A GraphQL stall gives you one form where you tick exactly the fillings you want. A tRPC stall is run by your own family, so you and the cook share the same notebook and you can never order a dish that does not exist. Behind each stall, the **stock-room clerk** fetches ingredients from the store: that is the **ORM** (Prisma or Drizzle). Finally, food is eaten in different places: at the tables in the food court (a **web** page), in a takeaway box on the move (a **mobile** app), or carried home to your own dining table (a **desktop** app). We will come back to this food court throughout the chapter.

## 61.1 The map: what lies beyond Node and React

### Five layers, many choices

Every full-stack JavaScript app has the same five layers. Your stack already fills each one. The tools in this chapter are alternatives for one layer each.

| Layer | Its job | Your stack | Alternatives in this chapter |
|---|---|---|---|
| Runtime | Runs JavaScript outside a browser, gives it files, network and timers | Node.js | Bun, Deno |
| Server framework | Turns HTTP requests into calls to your code | Express, NestJS | Hono, Fastify |
| API style | The contract between client and server | REST (+ Socket.IO) | GraphQL, tRPC, Hono RPC |
| Data access | Turns code into SQL and rows into objects | Prisma | Drizzle |
| Client platform | Where the user sees the app | Next.js (web), Flutter (mobile) | React Native with Expo (mobile), Electron and Tauri (desktop) |

The layers are independent. You can run Fastify on Node, Hono on Bun, tRPC inside Next.js, Drizzle inside NestJS, and so on. That is why it is worth learning them as separate ideas rather than as one big "new stack".

```text
   CLIENTS        Next.js web    Expo mobile app    Electron / Tauri desktop
                       │               │                   │
                       └───────────────┼───────────────────┘
                                       │  REST, GraphQL or tRPC
                                       ▼
   FRAMEWORK          Express / NestJS / Fastify / Hono
                                       │
   RUNTIME                  Node / Bun / Deno / edge
                                       │
   DATA                  Prisma / Drizzle / raw SQL
                                       │
                                       ▼
                                  PostgreSQL
```

> **Key idea:** A tool in this chapter is worth adopting only when it removes a real pain in one layer of your app. "It is faster in a benchmark" is not a pain. "Our Docker images take four minutes to install dependencies" or "our mobile and web teams keep breaking each other's API types" are pains. Name the pain first, then pick the tool.

### Web standards: the idea that ties this chapter together

Node.js was created in 2009, before browsers had `fetch`, `Request`, `Response`, `URL`, `ReadableStream` or the Web Crypto API. So Node invented its own versions: `http.IncomingMessage`, `http.ServerResponse`, `Buffer`, the `crypto` module. Express is built on those Node-only objects.

Later, browsers standardised these ideas, and Node added the standard versions too (`fetch` is built into Node since version 18). The newer runtimes and frameworks in this chapter (Bun, Deno, Hono, Cloudflare Workers) are built on the **standard** objects instead. A request handler written as "take a `Request`, return a `Response`" runs almost unchanged in a browser service worker, on Bun, on Deno, on Cloudflare's edge network and on Node.

```typescript
// The whole "web-standard server" idea in one function.
// It takes a standard Request and returns a standard Response.
export function handle(req: Request): Response {
  const url = new URL(req.url);
  if (url.pathname === '/health') return new Response('ok');
  return Response.json({ message: 'Hello', path: url.pathname });
}
```

In December 2024 the group of runtime makers that had been working on these shared APIs, the **WinterCG**, moved into Ecma International (the body that publishes the JavaScript standard) as technical committee **TC55**, known as **WinterTC**. Its job is to define the minimum set of web APIs every server-side runtime should support.

> **Difference:** **Runtime vs framework.** A **runtime** is the program that executes your JavaScript: it contains a JavaScript engine (V8 or JavaScriptCore), an event loop, and APIs for files, network and timers. Node, Bun and Deno are runtimes. A **framework** is a library that runs **inside** a runtime and organises your code: routing, middleware, validation. Express, Fastify, Hono and NestJS are frameworks. Changing the runtime is like moving your stall to a different building. Changing the framework is like reorganising the counter inside the same building.

> **In one line:** The tools beyond Node and React each replace one layer of your stack, and most of the new ones are built on the same web-standard `Request` and `Response` objects, which makes your code portable.

## 61.2 Bun: the all-in-one runtime

> **The problem it solved:** A normal Node project needs many separate tools: Node to run code, npm or pnpm to install packages, `tsc`, `ts-node` or `tsx` to run TypeScript, Jest or Vitest to test, and webpack, esbuild or Vite to bundle. Each tool has its own config file and its own start-up cost, and `npm install` on a large project can take minutes. **Jarred Sumner** started **Bun** to put all of these into one fast program. He wrote it in the Zig language on top of **JavaScriptCore**, the JavaScript engine from Apple's Safari, instead of Google's V8. Bun 1.0 was released in September 2023 as "stable and ready for production", Windows support came with Bun 1.1 in April 2024, and Bun 1.2 in January 2025 added a built-in PostgreSQL client and a text lock file, `bun.lock`. In December 2025 the AI company **Anthropic** acquired Bun, and in August 2026 **Bun 1.4** shipped as the first version of Bun rewritten in Rust. Bun is still MIT-licensed and developed in public.

### Installing Bun and the first program

```bash
# macOS and Linux (Windows: powershell -c "irm bun.sh/install.ps1 | iex")
curl -fsSL https://bun.sh/install | bash

bun --version          # prints the installed version, for example 1.4.5
bun upgrade            # update Bun itself later

mkdir donor-api && cd donor-api
bun init -y            # creates package.json, tsconfig.json, index.ts, .gitignore
bun run index.ts       # runs TypeScript directly, no build step
```

`bun init` writes a `tsconfig.json` that is ready for Bun and adds `@types/bun` as a dev dependency, so your editor knows the `Bun` global. Bun runs `.ts`, `.tsx` and `.jsx` files directly. It **strips the types** and runs the JavaScript. It does not type-check while running, exactly like `tsx` in Chapter 22. Recent versions add a built-in `bun check` command for type checking, and many teams still run `tsc --noEmit` in CI.

### Bun as a package manager

You can use Bun only as a faster npm, even if your app still runs on Node:

| npm command | Bun command | Note |
|---|---|---|
| `npm install` | `bun install` | Reads `package.json`, writes `bun.lock` |
| `npm install hono` | `bun add hono` | Adds to `dependencies` |
| `npm install -D vitest` | `bun add -d vitest` | Adds to `devDependencies` |
| `npm uninstall hono` | `bun remove hono` | |
| `npm run dev` | `bun run dev` | Runs a `package.json` script |
| `npx prisma` | `bunx prisma` | Runs a package's binary |
| `npm ci` | `bun install --frozen-lockfile` | Fails if the lock file would change |

`bun install` is fast for several reasons: it uses a global cache on disk, links files from that cache instead of copying them, resolves many packages in parallel and is written in a systems language. Bun also does **not** run `postinstall` scripts of dependencies unless you list the package in `trustedDependencies` in `package.json`. This blocks a common way that malicious packages run code on your machine (Chapter 8).

> **Common mistake:** Mixing package managers in one project. A teammate runs `npm install` and commits `package-lock.json`, you run `bun install` and commit `bun.lock`, and CI uses a third one. Each lock file can resolve different versions, so "works on my machine" bugs appear. Pick one package manager per repository, commit only its lock file, delete the others, and use the matching frozen-lockfile command in CI.

### A first HTTP server with `Bun.serve`

`Bun.serve` starts an HTTP server. Since Bun 1.2.3 it accepts a `routes` object, so small APIs need no framework at all. Each handler receives a standard `Request` (with a `params` object for path parameters) and returns a standard `Response`.

```typescript
// server.ts  (run with: bun --watch server.ts)
type Donor = { id: string; name: string; bloodGroup: string; city: string };

// In-memory data so the example runs with no database.
const donors = new Map<string, Donor>([
  ['1', { id: '1', name: 'Ayesha', bloodGroup: 'O+', city: 'Lahore' }],
  ['2', { id: '2', name: 'Bilal', bloodGroup: 'B-', city: 'Karachi' }],
]);

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),

  routes: {
    // A static response: Bun builds it once and reuses it.
    '/health': new Response('ok'),

    // Path parameter: req.params.id is typed as string.
    '/donors/:id': (req) => {
      const donor = donors.get(req.params.id);
      return donor
        ? Response.json(donor)
        : Response.json({ error: 'Donor not found' }, { status: 404 });
    },

    // Different handlers per HTTP method.
    '/donors': {
      GET: (req) => {
        const group = new URL(req.url).searchParams.get('group');
        const list = [...donors.values()].filter((d) => !group || d.bloodGroup === group);
        return Response.json(list);
      },
      POST: async (req) => {
        const body = (await req.json()) as Partial<Donor>;
        if (!body.name || !body.bloodGroup || !body.city) {
          return Response.json({ error: 'name, bloodGroup and city are required' }, { status: 400 });
        }
        const donor: Donor = { id: crypto.randomUUID(), name: body.name, bloodGroup: body.bloodGroup, city: body.city };
        donors.set(donor.id, donor);
        return Response.json(donor, { status: 201 });
      },
    },
  },

  // Runs for any request that no route matched.
  fetch() {
    return Response.json({ error: 'Not found' }, { status: 404 });
  },
});

console.log(`Donor API listening on ${server.url}`);
```

```bash
curl -X POST localhost:3000/donors -H 'Content-Type: application/json' \
  -d '{"name":"Sana","bloodGroup":"A+","city":"Multan"}'
```

Compare this with the plain `node:http` server in Chapter 22. There, you read the body from a stream in chunks, set headers on a response object and call `res.end()`. Here, `await req.json()` and `Response.json()` do the same work with the same objects a browser uses.

> **Difference:** **`bun --watch` vs `bun --hot`.** `--watch` restarts the whole process when a file changes, like `node --watch` or `nodemon`. `--hot` reloads the changed modules **inside** the running process and keeps the server and its open connections alive, so in-memory state survives. Use `--watch` by default because it always starts from a clean state. Use `--hot` when restarts are slow or you are working on a long-lived connection such as a WebSocket.

### Built-in databases: `bun:sqlite` and Bun's SQL client

Bun ships database clients that need no npm package. `bun:sqlite` is a fast synchronous SQLite driver for local tools, tests and small apps (Chapter 46). Bun's `SQL` client speaks PostgreSQL, MySQL and SQLite with tagged template literals:

```typescript
// pg.ts : PostgreSQL with Bun's SQL client
import { SQL } from 'bun';

// Reads the connection string you pass; `import { sql } from 'bun'` uses DATABASE_URL.
const db = new SQL(process.env.DATABASE_URL!);

const group = 'O+';
// The ${group} value is sent as a parameter, so this is safe from SQL injection.
const donors = await db`
  SELECT id, name, city FROM donors
  WHERE blood_group = ${group}
  ORDER BY name
  LIMIT 20
`;
console.log(donors);
await db.close();
```

> **Warning:** The tagged template form `` db`... ${value}` `` is safe because Bun turns each `${}` into a bound parameter. Building a string first and passing it in, for example `` db.unsafe(`SELECT * FROM donors WHERE city = '${city}'`) ``, is not safe, and the method is called `unsafe` for that reason. The same rule applies to Prisma's `$queryRaw` (Chapter 31) and to Drizzle's `sql` later in this chapter.

### Testing with `bun test`

Bun has a Jest-compatible test runner. It finds files named `*.test.ts`, `*_test.ts` or `*.spec.ts`, and supports `describe`, `test`, `expect`, mocks, snapshots and coverage.

```typescript
// cooldown.ts : BloodBridge's 90-day rule between donations
export const canDonateAgain = (last: Date, today = new Date()) =>
  (today.getTime() - last.getTime()) / 86_400_000 >= 90;   // 86,400,000 ms in a day
```

```typescript
// cooldown.test.ts
import { expect, test } from 'bun:test';
import { canDonateAgain } from './cooldown';

test('blocks a second donation after 89 days, allows it after 90', () => {
  expect(canDonateAgain(new Date('2026-01-01'), new Date('2026-03-31'))).toBe(false);
  expect(canDonateAgain(new Date('2026-01-01'), new Date('2026-04-01'))).toBe(true);
});
```

```bash
bun test                 # run every test file
bun test --watch         # re-run on change
bun test --coverage      # print a coverage table
```

### Building and shipping

```bash
bun build ./server.ts --outdir ./dist --target bun --minify   # one bundled file
bun build ./server.ts --compile --outfile donor-api           # one executable with Bun inside
```

The `--compile` output runs on a machine with no Bun or Node installed, which is handy for command-line tools. For containers, use the official `oven/bun` image, run `bun install --frozen-lockfile --production`, and switch to the image's non-root `bun` user before `CMD ["bun", "run", "server.ts"]` (Chapter 33).

### Node compatibility: what works and what to check

Bun implements most of Node's built-in modules and both module systems. Express, Fastify, Hono, NestJS (including the `emitDecoratorMetadata` it needs), Prisma, Drizzle and Socket.IO all run on it. Before moving a production service, check four things: packages with compiled native addons, rarely used options of Node APIs, support in your monitoring and profiling tools, and support on your hosting platform.

> **Difference:** **Bun vs Node.js.** Both run JavaScript and TypeScript servers and both install npm packages. **Node** uses V8, is governed by the OpenJS Foundation, has more than fifteen years of production history, long-term support releases and the widest tool support. **Bun** uses JavaScriptCore, starts faster, installs packages much faster, and bundles a test runner, bundler, SQL clients and TypeScript support into one binary. Node has been closing the gap: recent versions run TypeScript files by stripping types, include a test runner (`node --test`) and a watch mode. Choose Node for large production systems where stability and tooling matter most. Choose Bun for new services, scripts, CI speed and monorepo installs, and keep your code on standard and Node APIs so you can move back.

> **Common mistake:** Writing a whole service against Bun-only APIs such as `Bun.serve`, `Bun.file` and `bun:sqlite` "because they are faster", and then discovering that your company's hosting or monitoring only supports Node. Put runtime-specific calls in one small file (for example `server.ts`) and keep your business logic in plain TypeScript that only uses web-standard or `node:` APIs. Frameworks like Hono make this the default.

> **From the past:** On 2 December 2025 Bun's founder Jarred Sumner announced that Bun had been acquired by **Anthropic**, the company behind the Claude models. Anthropic said it was "betting on Bun" as the infrastructure for its Claude Code tool and its agent software. Many developers asked the same question within hours: what happens to an open-source runtime when one company owns it? Bun stayed MIT-licensed with the same team working in public on GitHub. The episode is a useful reminder that every runtime and framework has an owner, a funding model and a governance model, and these change. Node is run by a foundation with many companies involved, while Bun and (until 2026) Deno were each run by one company. When you choose a tool that your business will depend on for years, check who controls it and how easily you could leave.

> **Looking ahead:** Bun keeps adding built-in pieces (a type checker, a formatter, SQL, Redis and S3 clients), while Node keeps adding what made Bun attractive, such as running TypeScript directly and a test runner. Expect the two to become more alike for everyday server code, and expect Anthropic's ownership to push Bun further into AI coding tools, where fast start-up matters. What to learn now: write code against web-standard and `node:` APIs, and learn to measure your own app, so you can switch runtimes on evidence rather than on headlines.

> **In one line:** Bun is one fast binary that runs, installs, tests and bundles JavaScript and TypeScript, and it is safest to use when your code stays portable to Node.

## 61.3 Deno: secure by default, built on web standards

> **The problem it solved:** In June 2018, at JSConf EU, **Ryan Dahl**, the creator of Node.js, gave a talk about design decisions in Node that he regretted, and at the end he showed a prototype of a new runtime called **Deno** (Chapter 57 tells that story). His main complaints were security (any npm package can read your files and send them anywhere), the complexity of `node_modules` and `package.json`, and Node's own APIs that did not match the web. Deno was written in Rust on top of V8, ran TypeScript out of the box, used browser APIs such as `fetch`, imported modules by URL, and blocked access to the disk, network and environment unless you allowed it. **Deno 1.0** came out in May 2020. Developers liked the ideas but could not use most npm packages, so **Deno 2**, released in October 2024, added full support for `package.json`, `node_modules` and npm packages. In 2024 the Deno company also launched **JSR**, a TypeScript-first package registry.

### What happened to Deno in 2026

You need to know the current status before you choose Deno for anything. On 9 October 2026 Ryan Dahl announced that the whole Deno team was **joining Cloudflare**, to work on Cloudflare's Workers programming model and its self-hosted runtime. The Deno blog said the team would support the Deno runtime **for one more year** with monthly bug-fix and security releases, and would then **end its own development** of the runtime, which stays open source for others to continue. **Deno Deploy**, the hosting service, would keep running for six months and then shut down, with help for paying customers to move to Cloudflare Workers. **JSR** would keep operating on Cloudflare infrastructure.

So in practice:

- Do **not** start a new long-lived production service on Deno or Deno Deploy.
- If you maintain a Deno app, plan a move to Node, Bun or Cloudflare Workers within the support window. Because Deno code uses web-standard APIs, the move is usually small.
- Deno is still worth learning **for its ideas**. Its permission model, its web-standard APIs and its all-in-one toolchain shaped Bun, Node and the WinterTC standard, and you will keep meeting Deno code in tutorials and open-source projects.

> **Note:** This is the clearest example in the book of why the "From the past" boxes ask who owns a tool. A runtime with excellent technology can still change direction because of a business decision. Code written to web standards survives such decisions much better than code written against one vendor's special APIs.

### Installing Deno and the first server

```bash
curl -fsSL https://deno.land/install.sh | sh    # macOS and Linux
deno --version

deno init order-status        # creates deno.json, main.ts, main_test.ts
cd order-status
```

`Deno.serve` is Deno's web-standard server. Like Bun's, it takes a `Request` and returns a `Response`.

```typescript
// main.ts
type Status = 'placed' | 'preparing' | 'on_the_way' | 'delivered';
const orders = new Map<string, Status>([['1001', 'preparing']]);

export function handler(req: Request): Response {
  const url = new URL(req.url);
  const match = url.pathname.match(/^\/orders\/(\w+)\/status$/);
  if (req.method === 'GET' && match) {
    const status = orders.get(match[1]);
    return status
      ? Response.json({ orderId: match[1], status })
      : Response.json({ error: 'Order not found' }, { status: 404 });
  }
  return new Response('Not found', { status: 404 });
}

// Only start the server when this file is run directly, not when a test imports it.
if (import.meta.main) {
  Deno.serve({ port: 8000 }, handler);
}
```

```bash
deno run main.ts
# Deno asks: "Deno requests net access to 0.0.0.0:8000. Allow?" and stops if you say no.

deno run --allow-net=0.0.0.0:8000 main.ts    # allow only this one address
```

### The permission model

By default a Deno program can only compute. It cannot read files, open sockets, read environment variables or start other programs. You grant each capability with a flag, and you can narrow it to specific paths, hosts or variable names.

| Flag | Allows | Narrowed example |
|---|---|---|
| `--allow-net` | Network access | `--allow-net=api.example.com,0.0.0.0:8000` |
| `--allow-read` | Reading files | `--allow-read=./uploads` |
| `--allow-write` | Writing files | `--allow-write=./logs` |
| `--allow-env` | Reading environment variables | `--allow-env=DATABASE_URL,PORT` |
| `--allow-run` | Starting subprocesses | `--allow-run=git` |
| `--allow-ffi` | Calling native libraries | Rarely needed |
| `-A` | Everything | Only for quick experiments |

If a dependency suddenly tries to send your `.env` file to an unknown server, a Deno process started with `--allow-net=api.example.com` refuses the connection. Node added a similar, opt-in **permission model** (`node --permission` with `--allow-fs-read` and related flags), which shows how much the idea influenced the ecosystem.

> **Common mistake:** Running every Deno command with `-A` (allow all) because the prompts are annoying. That turns off the main security benefit and makes Deno behave like Node with no protection. Put the narrow flags in a task in `deno.json` once, and run the task.

### `deno.json`, tasks and the toolchain

```json
{
  "tasks": { "dev": "deno run --watch --allow-net=0.0.0.0:8000 main.ts" },
  "imports": { "@std/assert": "jsr:@std/assert@^1", "hono": "npm:hono@^4" }
}
```

`tasks` work like `scripts` in `package.json` (`deno task dev`). `imports` is an **import map**: `jsr:` means a package from JSR and `npm:` a package from npm, and `deno add npm:hono` edits it for you. Deno 2 also reads a normal `package.json` and `node_modules`.

```typescript
// main_test.ts
import { assertEquals } from '@std/assert';
import { handler } from './main.ts';

Deno.test('returns the status of a known order', async () => {
  const res = handler(new Request('http://localhost/orders/1001/status'));
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { orderId: '1001', status: 'preparing' });
});
```

```bash
deno test        # tests, with no permissions unless you add flags
deno fmt         # formatter (like Prettier)
deno lint        # linter (like ESLint)
deno check main.ts                                   # type-check (like tsc --noEmit)
deno compile --allow-net=0.0.0.0:8000 -o api main.ts # single executable
```

The test calls `handler` with a hand-made `Request` and needs no running server, because the handler is a plain function from `Request` to `Response`. The same style works for Bun, Hono and Cloudflare Workers.

> **Difference:** **Deno vs Node.js.** **Node** gives every script full access to the machine, uses its own APIs next to the web ones, and relies on separate tools (npm, tsc, ESLint, Prettier, Jest). **Deno** denies access unless granted, prefers web APIs, and ships a formatter, linter, type checker, test runner and compiler in one binary. Since Deno 2 both run npm packages. The deciding factor in 2026 is no longer technical: Node has a long future under a foundation, while the Deno team has announced the end of its own runtime development. Learn Deno's ideas, and use them in Node through the permission flags, the built-in test runner and web-standard code.

> **From the past:** In September 2024 Ryan Dahl published an open letter asking **Oracle** to release the trademark on the word "JavaScript". Oracle had inherited the trademark when it bought Sun Microsystems in 2010, even though it does not make a JavaScript engine. Because of the trademark, the language standard is officially called ECMAScript, and conferences and books avoid putting "JavaScript" in their names. The letter was signed by thousands of developers, including **Brendan Eich**, who created the language. In November 2024 the Deno company went further and filed a petition with the US Patent and Trademark Office to cancel Oracle's trademark, arguing that the word had become a generic name for a language that nobody owns. The episode shows that even the name of the language you write every day has an owner, and that the JavaScript community is willing to fight over who controls shared parts of the ecosystem.

> **In one line:** Deno is a secure-by-default, web-standard runtime whose ideas changed the whole ecosystem, but after its team joined Cloudflare in 2026 it is a tool to learn from rather than to start new production work on.

## 61.4 Hono: one small framework for every runtime

> **The problem it solved:** Express only runs on Node, because it is built on Node's `http` objects. When **Cloudflare Workers** (announced in 2017) and other edge platforms appeared, they ran JavaScript on V8 isolates that had `fetch`, `Request` and `Response` but no Node `http` module, so Express could not run there. In 2021 **Yusuke Wada**, a developer in Japan, wrote **Hono** (Japanese for "flame") as a tiny, fast router for Cloudflare Workers, built only on web-standard APIs. Because it depends on nothing runtime-specific, the same Hono app runs on Cloudflare Workers, Bun, Deno, Node, Vercel, AWS Lambda and more. Hono 4 (2024) added a typed RPC client, JSX for server-rendered HTML, and many built-in middlewares. At the time of writing Hono 4 is the stable line and Hono 5 is in release candidate.

### Creating and running a Hono app

```bash
npm create hono@latest food-api     # asks which runtime: bun, nodejs, cloudflare-workers ...
cd food-api
npm install                          # or: bun install
npm run dev
```

The core concepts map almost one to one onto Express:

| Express | Hono | Note |
|---|---|---|
| `const app = express()` | `const app = new Hono()` | |
| `app.get('/x', (req, res) => ...)` | `app.get('/x', (c) => ...)` | `c` is the **context**: request, response helpers, variables |
| `req.params.id` | `c.req.param('id')` | |
| `req.body` (with `express.json()`) | `await c.req.json()` | No body-parser needed |
| `res.status(201).json(x)` | `return c.json(x, 201)` | Handlers **return** a response |
| `app.use(mw)` | `app.use(mw)` | Middleware uses `await next()` |
| `express.Router()` | `new Hono()` + `app.route('/prefix', sub)` | Sub-apps |
| `app.listen(3000)` | `export default app` (Bun, Workers) or `serve()` (Node) | Depends on runtime |

### A real API with validation

Hono's companion package `@hono/zod-validator` validates JSON bodies, query strings and path parameters with Zod, the same library you use in Next.js and NestJS (Chapter 15).

```bash
npm install hono zod @hono/zod-validator
```

```typescript
// src/app.ts : restaurant API for a food delivery app
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { HTTPException } from 'hono/http-exception';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

type Restaurant = { id: number; name: string; city: string; isOpen: boolean };

const restaurants: Restaurant[] = [
  { id: 1, name: 'Karahi Corner', city: 'Lahore', isOpen: true },
  { id: 2, name: 'Biryani House', city: 'Karachi', isOpen: false },
];

const listQuery = z.object({ city: z.string().optional() });
// Path parameters arrive as strings; check the shape, convert inside the handler.
const idParam = z.object({ id: z.string().regex(/^\d+$/) });
const createBody = z.object({ name: z.string().min(2).max(80), city: z.string().min(2) });

// Routes are CHAINED on one expression so TypeScript can infer the whole API type.
const app = new Hono()
  .use('*', logger())
  .use('*', secureHeaders())
  .use('/api/*', cors({ origin: ['http://localhost:5173'] }))

  .get('/api/restaurants', zValidator('query', listQuery), (c) => {
    const { city } = c.req.valid('query');          // typed: { city?: string }
    const list = city
      ? restaurants.filter((r) => r.city.toLowerCase() === city.toLowerCase())
      : restaurants;
    return c.json(list);
  })

  .get('/api/restaurants/:id', zValidator('param', idParam), (c) => {
    const id = Number(c.req.valid('param').id);     // '7' becomes 7
    const restaurant = restaurants.find((r) => r.id === id);
    if (!restaurant) throw new HTTPException(404, { message: 'Restaurant not found' });
    return c.json(restaurant);
  })

  .post('/api/restaurants', zValidator('json', createBody), (c) => {
    const body = c.req.valid('json');               // invalid bodies never reach here
    const restaurant: Restaurant = { id: restaurants.length + 1, ...body, isOpen: true };
    restaurants.push(restaurant);
    return c.json(restaurant, 201);
  });

export type AppType = typeof app;   // the API's type, shared with clients
export default app;
```

If the body fails validation, `zValidator` answers `400` with the Zod error details, and your handler never runs. This is the job `ValidationPipe` and DTO classes do in NestJS (Chapter 23).

### Running the same app on different runtimes

The app file above contains no runtime code. A tiny entry file decides where it runs:

```typescript
// src/bun.ts : Bun (and Cloudflare Workers) read the default export's fetch method
import app from './app';
export default { port: 3000, fetch: app.fetch };
```

```typescript
// src/node.ts : Node needs an adapter that turns node:http objects into Request/Response
import { serve } from '@hono/node-server';
import app from './app';

serve({ fetch: app.fetch, port: 3000 }, (info) => {
  console.log(`Listening on http://localhost:${info.port}`);
});
```


On Deno the entry is one line, `Deno.serve({ port: 3000 }, app.fetch)`.

```bash
bun run --hot src/bun.ts                 # Bun
npx tsx watch src/node.ts                # Node (npm install @hono/node-server tsx)
npx wrangler deploy                      # Cloudflare Workers (project made with the CF template)
```

> **Real-world example:** BloodBridge could put a small Hono app on an edge platform in front of its NestJS API to answer the public "is there an urgent request for blood group O- near me?" check. The edge function runs close to the user in Pakistan, caches the answer for 30 seconds and only calls the main API on a cache miss. The NestJS and PostgreSQL core stays exactly as it is. Hono fits this job because it is small, starts in milliseconds and runs on the edge runtime, where NestJS cannot.

### Middleware and authentication

A Hono middleware is an `async (c, next) => {}` function, usually made with `createMiddleware` from `hono/factory`. Code before `await next()` runs on the way in and code after it on the way out, the same "onion" shape as NestJS interceptors. `c.set('key', value)` passes data to later handlers, which read it with `c.get('key')`. For authentication use the built-in `jwt` middleware. Recent Hono versions **require** the algorithm, which blocks the algorithm-confusion attacks from Chapter 24:

```typescript
import { jwt } from 'hono/jwt';
app.use('/api/rider/*', jwt({ secret: process.env.JWT_SECRET!, alg: 'HS256' }));
// Inside a handler: const payload = c.get('jwtPayload');
```

### The typed RPC client

Because the whole API is one TypeScript value, a client in the same repository can import its **type** and get autocompletion and type checking for every route, with no code generation.

```typescript
// web/src/api.ts : runs in a React app, an Expo app or a Tauri window
import { hc } from 'hono/client';
import type { AppType } from '../../food-api/src/app';   // type-only import

const client = hc<AppType>('http://localhost:3000');

export async function loadLahoreRestaurants() {
  const res = await client.api.restaurants.$get({ query: { city: 'Lahore' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();      // typed as Restaurant[]
}

export async function loadRestaurant(id: number) {
  // Path parameters go in `param`, always as strings in the URL.
  const res = await client.api.restaurants[':id'].$get({ param: { id: String(id) } });
  return res.ok ? res.json() : null;
}
```

If someone renames `city` to `town` on the server, `loadLahoreRestaurants` stops compiling. That is the same promise tRPC makes (section 61.7), but with ordinary REST URLs that any other client, including a Flutter app, can still call with plain HTTP.

> **Common mistake:** Registering Hono routes as separate statements (`app.get(...)`, then `app.post(...)` on the next line) and then wondering why `hc<AppType>` shows no routes. TypeScript can only infer the routes from the **return value** of the chained calls. Either chain them as in the example, or build each feature as its own chained sub-app and mount it with `.route('/api/orders', ordersApp)` in one chained expression.

### Testing Hono

Every Hono app has an `app.request()` method that sends a fake request through the whole app, with no network:

```typescript
// src/app.test.ts : works with bun test or Vitest
import { describe, expect, test } from 'bun:test';
import app from './app';

describe('restaurants API', () => {
  test('filters by city', async () => {
    const res = await app.request('/api/restaurants?city=lahore');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { name: string }[];
    expect(body.map((r) => r.name)).toEqual(['Karahi Corner']);
  });

});
```

> **Difference:** **Hono vs Express.** **Express** is built on Node's own request and response objects, uses callbacks with `res.send()`, needs body-parser style middleware, and has the largest ecosystem of middleware and tutorials. **Hono** is built on web-standard `Request` and `Response`, handlers **return** responses, it has typed validation and a typed RPC client, and it runs on every modern runtime including edge platforms. Express 5 (released in 2024 after about ten years of work) finally handles rejected promises from async handlers, but it still only runs on Node. Choose Express to maintain existing code or when you need a specific Express middleware. Choose Hono for new APIs, edge functions and anything that may move between runtimes.

> **Note:** Hono 5, in release candidate at the time of writing, moves runtime adapters such as `hono/bun` into separate packages, is ES-module only, and changes `app.onError` to the `(c, next)` shape. The code in this chapter runs on Hono 4; read the migration guide before upgrading.

> **In one line:** Hono is a tiny, web-standard framework that runs the same code on Bun, Node, Deno and the edge, with Zod validation and a typed client for free.

## 61.5 Fastify: speed and schemas on Node

> **The problem it solved:** By the mid-2010s Express was slow to change, written before Promises, and had no built-in validation or structure. **Matteo Collina** and **Tomas Della Vedova**, both working on Node.js performance, created **Fastify** and released it in 2016 (Chapter 22 introduced it briefly). Its two big ideas are **JSON Schema** for every route, used both to validate input and to serialise output very quickly, and a **plugin system** with encapsulation, so large apps can be split into isolated parts. Fastify joined the OpenJS Foundation, the same foundation as Node.js. **Fastify 5** was released in September 2024 and requires Node 20 or newer. NestJS can use Fastify instead of Express underneath (Chapter 24).

### First server

```bash
mkdir payments-api && cd payments-api
npm init -y && npm pkg set type=module      # ES modules, so top-level await works
npm install fastify @fastify/cors @fastify/helmet @fastify/rate-limit
npm install -D typescript tsx @types/node
```

```typescript
// src/app.ts : a wallet top-up API, like a small part of JazzCash or Easypaisa
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';

type TopUpBody = { walletId: string; amountPaisa: number; reference: string };

export async function buildApp() {
  // pino logging is built in; it prints one JSON line per request.
  const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? 'info' } });

  await app.register(helmet);
  await app.register(cors, { origin: ['https://wallet.example.com'] });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

  app.get('/health', async () => ({ status: 'ok' }));

  app.post<{ Body: TopUpBody }>('/top-ups', {
    schema: {
      body: {
        type: 'object',
        required: ['walletId', 'amountPaisa', 'reference'],
        additionalProperties: false,          // reject unknown fields
        properties: {
          walletId: { type: 'string', minLength: 1 },
          amountPaisa: { type: 'integer', minimum: 100, maximum: 5_000_000 },
          reference: { type: 'string', pattern: '^[A-Z0-9-]{6,40}$' },
        },
      },
      response: {
        // Only these fields are ever sent, even if the handler returns more.
        201: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            walletId: { type: 'string' },
            amountPaisa: { type: 'integer' },
            status: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { walletId, amountPaisa } = request.body;   // already validated
    request.log.info({ walletId, amountPaisa }, 'top-up requested');
    const topUp = {
      id: crypto.randomUUID(),
      walletId,
      amountPaisa,
      status: 'pending',
      internalRiskScore: 0.12,   // NOT in the response schema, so it is never sent
    };
    return reply.code(201).send(topUp);
  });

  return app;
}
```

```typescript
// src/server.ts
import { buildApp } from './app.js';

const app = await buildApp();
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
```

```bash
npx tsx watch src/server.ts
```

Two details matter here. First, `host: '0.0.0.0'` is required inside Docker, because Fastify listens only on `localhost` by default. Second, the **response schema** is a security feature: Fastify's serialiser (`fast-json-stringify`) writes only the listed properties, so `internalRiskScore`, or a password hash returned by mistake, never leaves the server.

> **Common mistake:** Skipping response schemas in Fastify because "validation of input is enough". Without a response schema, Fastify falls back to plain `JSON.stringify`, which sends every field of the object, including fields like `passwordHash` or `internalNotes` that a query loaded by accident. You also lose the faster serialiser. Add a response schema for each status code your route returns.

### Typing routes with a type provider

Writing a JSON Schema and a separate TypeScript type (`TopUpBody`) gives you two sources of truth. A **type provider** infers the TypeScript types from the schema instead. The package `fastify-type-provider-zod` lets you write the schemas in Zod: you call `app.setValidatorCompiler(validatorCompiler)` and `app.setSerializerCompiler(serializerCompiler)` once, then declare routes with `app.withTypeProvider<ZodTypeProvider>().post(...)`, and `request.body` is typed from the Zod schema. `@fastify/type-provider-typebox` does the same with TypeBox schemas.

### Plugins, decorators and encapsulation

A Fastify **plugin** is an async function that receives an app instance and adds routes, hooks or **decorators** (new properties on the instance). Every `register` call creates a new **encapsulated** child context: things added inside it are invisible to its siblings. To share something with the whole app (a database pool, for example) you wrap the plugin with `fastify-plugin`, which removes the encapsulation.

```typescript
// src/plugins/db.ts : share one pg pool with the whole app
import fp from 'fastify-plugin';
import pg from 'pg';

declare module 'fastify' { interface FastifyInstance { db: pg.Pool } }   // types for app.db

export default fp(async (app) => {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  app.decorate('db', pool);
  app.addHook('onClose', async () => { await pool.end(); });   // graceful shutdown
});
```

```text
 root app
 ├── db plugin (wrapped with fastify-plugin) → app.db visible everywhere
 ├── register(walletRoutes, { prefix: '/wallets' })
 │     └── its own auth hook  → applies only to /wallets/*
 └── register(adminRoutes,  { prefix: '/admin' })
       └── its own admin hook → applies only to /admin/*
```

### Hooks: Fastify's request lifecycle

Instead of one `app.use()` chain, Fastify has named **hooks** at each step of a request: `onRequest` (check tokens; body not parsed yet), `preParsing`, `preValidation`, `preHandler` (permission checks that need the validated body), then your handler, then `preSerialization`, `onSend` and `onResponse` (logging). You add one with `app.addHook('onRequest', async (request, reply) => { ... })`. A hook registered inside an encapsulated plugin runs only for that plugin's routes, which is how the diagram above gives `/admin/*` its own check.

### Testing with `inject`

`app.inject()` sends a fake request through the whole app without opening a port, like Hono's `app.request()` and supertest in Chapter 22:

```typescript
// test/top-ups.test.ts  (Vitest)
import { afterAll, expect, test } from 'vitest';
import { buildApp } from '../src/app.js';

const app = await buildApp();
afterAll(() => app.close());

test('never leaks internal fields', async () => {
  const res = await app.inject({
    method: 'POST',
    url: '/top-ups',
    payload: { walletId: 'w1', amountPaisa: 50_000, reference: 'REF-12345' },
  });
  expect(res.statusCode).toBe(201);
  expect(res.json()).not.toHaveProperty('internalRiskScore');
});
```

> **Real-world example:** A payments app like JazzCash or Easypaisa receives callbacks from banks and partner merchants at high volume, and every request must match an exact format. Fastify suits such a service well. JSON Schema rejects malformed callbacks before any business code runs. Response schemas guarantee that internal risk scores never leak to partners. Encapsulated plugins keep the partner API, the admin API and the internal API apart in one process. A team that already uses NestJS could get the same speed by switching NestJS to its Fastify adapter instead of rewriting.

> **Difference:** **Fastify vs Express vs NestJS.** **Express** is minimal and familiar but has no validation, no schemas and no structure. **Fastify** adds JSON Schema validation and fast serialisation, named lifecycle hooks, encapsulated plugins and first-class async, and it is one of the fastest Node frameworks. **NestJS** is an architecture layer (modules, dependency injection, decorators, guards) that runs **on top of** Express or Fastify. Choose Fastify for a lean, fast service with strict input and output contracts. Choose NestJS when a larger team needs enforced structure, and set it on the Fastify adapter if speed matters.

> **In one line:** Fastify is a fast Node framework where every route declares JSON Schemas that validate input and filter output, and plugins keep a large app in isolated parts.

## 61.6 GraphQL: let the client choose the shape of the data

> **The problem it solved:** In 2012 Facebook was rebuilding its iOS app as a native app, and the News Feed screen needed data from many places: posts, authors, photos, likes, comments and friends. With REST endpoints the phone either made many round trips over slow mobile networks (**under-fetching**) or downloaded large responses full of fields it did not show (**over-fetching**). Engineers **Lee Byron**, **Nick Schrock** and **Dan Schafer** designed **GraphQL**: one endpoint, a typed **schema** that describes all the data, and **queries** in which the client lists exactly the fields it wants. Facebook used it internally for three years and open-sourced the specification and a JavaScript reference implementation in 2015. In 2018 GraphQL moved to the **GraphQL Foundation** under the Linux Foundation.

### The core ideas

- **Schema**: a typed description of every object and field the API offers, written in the **Schema Definition Language** (SDL).
- **Query**: a read operation. **Mutation**: a write operation. **Subscription**: a stream of events, usually over WebSockets.
- **Resolver**: a function that returns the value for one field. The server calls resolvers field by field to build the response.
- **One endpoint**: usually `POST /graphql`. The query in the body decides what comes back.
- **Introspection**: the schema can be queried itself, which is how tools like GraphiQL and Apollo Sandbox give autocompletion.

Here is a schema for the product page of an online store:

```graphql
type Seller { id: ID!  name: String!  rating: Float! }
type Review { id: ID!  stars: Int!  comment: String }

type Product {
  id: ID!
  name: String!
  pricePaisa: Int!
  seller: Seller!
  reviews(limit: Int = 5): [Review!]!
}

input AddReviewInput { productId: ID!  stars: Int!  comment: String }

type Query {
  product(id: ID!): Product
  products(search: String, first: Int = 20): [Product!]!
}

type Mutation { addReview(input: AddReviewInput!): Review! }
```

`!` means "never null". `[Review!]!` means "a list that is never null, of reviews that are never null". `ID` is a string identifier. An `input` type describes the shape of arguments to a mutation.

A client asks for exactly the fields one screen needs. The full product page asks for this, in one request:

```graphql
query ProductPage($id: ID!) {
  product(id: $id) {
    name
    pricePaisa
    seller { name rating }
    reviews(limit: 3) { stars comment }
  }
}
```

The response is JSON with the same shape as the query: `data.product.name`, `data.product.seller.rating` and so on. A small product card in the mobile app would send the same query with only `name`, `pricePaisa` and `seller { name }`, and receive only those fields.

### A GraphQL server with Apollo Server

**Apollo Server** is the most used GraphQL server for Node. Version 5 is the current major version (version 4 reached end of life in January 2026) and requires Node 20 or newer. **GraphQL Yoga** is a popular alternative built on web-standard APIs, so it also runs on Bun, Deno and edge platforms.

```bash
mkdir store-graphql && cd store-graphql
npm init -y && npm pkg set type=module
npm install @apollo/server graphql dataloader
npm install -D typescript tsx @types/node
```

```typescript
// src/server.ts
import { readFileSync } from 'node:fs';
import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import DataLoader from 'dataloader';
import { GraphQLError } from 'graphql';

type Seller = { id: string; name: string; rating: number };
type Product = { id: string; name: string; pricePaisa: number; sellerId: string };
type Review = { id: string; productId: string; stars: number; comment: string | null; userId: string };

// In-memory data so the example runs without a database.
const sellers: Seller[] = [{ id: 's1', name: 'Khaadi Corner', rating: 4.6 }];
const products: Product[] = [
  { id: 'p1', name: 'Lawn Kurta, Blue', pricePaisa: 349900, sellerId: 's1' },
  { id: 'p2', name: 'Lawn Kurta, Green', pricePaisa: 349900, sellerId: 's1' },
];
const reviews: Review[] = [{ id: 'r1', productId: 'p1', stars: 5, comment: 'Good fabric', userId: 'u7' }];

// The SDL shown above, saved as src/schema.graphql next to this file.
const typeDefs = readFileSync(new URL('./schema.graphql', import.meta.url), 'utf8');

interface Context {
  userId: string | null;
  sellerLoader: DataLoader<string, Seller>;
}

// Batch function: called ONCE with all seller ids requested during one tick.
// In a real app this is one SQL query: SELECT * FROM sellers WHERE id = ANY($1).
async function batchSellers(ids: readonly string[]): Promise<(Seller | Error)[]> {
  console.log('loading sellers', ids);
  return ids.map((id) => sellers.find((s) => s.id === id) ?? new Error(`No seller ${id}`));
}

// Demo token check. Real apps verify a JWT here (Chapter 24).
function userFromHeader(header: string | undefined): string | null {
  return header === 'Bearer demo-token' ? 'u1' : null;
}

const resolvers = {
  Query: {
    product: (_parent: unknown, args: { id: string }) =>
      products.find((p) => p.id === args.id) ?? null,
    products: (_parent: unknown, args: { search?: string; first: number }) => {
      const first = Math.min(args.first, 50);          // cap list sizes on the server
      const q = args.search?.toLowerCase();
      return products.filter((p) => !q || p.name.toLowerCase().includes(q)).slice(0, first);
    },
  },
  Product: {
    // Field resolver: the parent is the Product object returned above.
    seller: (product: Product, _args: unknown, ctx: Context) =>
      ctx.sellerLoader.load(product.sellerId),
    reviews: (product: Product, args: { limit: number }) =>
      reviews.filter((r) => r.productId === product.id).slice(0, Math.min(args.limit, 20)),
  },
  Mutation: {
    addReview: (
      _parent: unknown,
      args: { input: { productId: string; stars: number; comment?: string | null } },
      ctx: Context,
    ) => {
      if (!ctx.userId) {
        throw new GraphQLError('Login required', { extensions: { code: 'UNAUTHENTICATED' } });
      }
      const { productId, stars, comment } = args.input;
      if (stars < 1 || stars > 5 || !products.some((p) => p.id === productId)) {
        throw new GraphQLError('Invalid review', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const review: Review = {
        id: crypto.randomUUID(), productId, stars, comment: comment ?? null, userId: ctx.userId,
      };
      reviews.push(review);
      return review;
    },
  },
};

const server = new ApolloServer<Context>({
  typeDefs,
  resolvers,
  introspection: process.env.NODE_ENV !== 'production',   // hide the schema in production
});

const { url } = await startStandaloneServer(server, {
  listen: { port: 4000 },
  // A NEW context, and so a new DataLoader, for every request.
  context: async ({ req }) => ({
    userId: userFromHeader(req.headers.authorization),
    sellerLoader: new DataLoader(batchSellers),
  }),
});
console.log(`GraphQL ready at ${url}`);
```

```bash
npx tsx src/server.ts
# Open http://localhost:4000 in a browser: Apollo Sandbox lets you write queries.
```

Any client can call it with a plain HTTP `POST` whose JSON body is `{ "query": "...", "variables": { ... } }`, with the header `Content-Type: application/json` (Apollo's CSRF protection rejects other simple requests). A Flutter app can do this with Dio, and the reply is `{ "data": ..., "errors": [...] }`.

### The N+1 problem and DataLoader

GraphQL resolves fields one at a time. For `products { seller { name } }` with 50 products, the `seller` resolver runs 50 times. A naive resolver that runs a SQL query each time makes 1 query for the products plus 50 for the sellers: the **N+1 problem** from Chapter 29, now caused by the shape of GraphQL itself.

```text
 Without DataLoader                     With DataLoader
 ─────────────────────────────────      ───────────────────────────────────
 SELECT * FROM products LIMIT 50        SELECT * FROM products LIMIT 50
 SELECT * FROM sellers WHERE id='s1'    (50 calls to sellerLoader.load(...)
 SELECT * FROM sellers WHERE id='s1'     are collected during one tick)
 SELECT * FROM sellers WHERE id='s2'    SELECT * FROM sellers
 ... 47 more queries ...                  WHERE id = ANY('{s1,s2}')
 = 51 queries                           = 2 queries
```

**DataLoader** collects every `load(id)` call made in the same tick of the event loop, removes duplicates, and calls your batch function once with all the ids. It also caches results **for one request**, which is why the code above creates a new loader in `context` for every request. Run `products { seller { name } }` and the console prints `loading sellers [ 's1' ]` once: two products, one batch, and the duplicate id removed.

> **Common mistake:** Creating one DataLoader at module level and sharing it between all requests. Its cache then lives forever: user A's request fills it, and user B later receives the cached, possibly outdated or permission-restricted, data. Create loaders per request in the context function, and keep authorisation checks in the resolvers, not only in the batch function.

### Securing a GraphQL API

REST endpoints have a known cost: `GET /products?limit=20` does a known amount of work. A GraphQL endpoint accepts **any** query the schema allows, so `products(first: 50) { reviews(limit: 20) { ... } }` asks for up to 1,000 reviews in one request. With nested lists the work multiplies at each level. Defences to put in place before going live:

| Risk | Defence |
|---|---|
| Very deep or wide queries | Limit query depth and compute a **cost** per query; reject above a limit (libraries such as GraphQL Armor do both) |
| Unbounded lists | Cap `first` and `limit` arguments in resolvers, as the example does |
| Schema discovery by attackers | Turn off introspection in production; publish the schema only to your own clients |
| Arbitrary queries from anyone | **Persisted queries** or **trusted documents**: the client sends a hash of a pre-approved query, and the server refuses unknown ones |
| Data leaks through fields | Check permissions in each resolver or field, not only at the top-level query |
| Error details | Mask internal errors; return codes such as `UNAUTHENTICATED`, never stack traces |
| Many operations in one request | Limit batching and aliases per request, and rate-limit by cost rather than by request count |

> **Warning:** Every GraphQL error still returns HTTP status `200` with an `errors` array in many servers, so monitoring that only counts `5xx` responses can miss a broken API. Log GraphQL errors by their `extensions.code`, and alert on them separately.

### Schema-first, code-first and tooling

The example is **schema-first**: SDL first, then resolvers. **Code-first** tools generate the SDL from TypeScript, for example NestJS's `@nestjs/graphql` with `@ObjectType()` and `@Field()` decorators in the style of Chapter 23's DTOs, or the Pothos library. **GraphQL Code Generator** writes TypeScript types for every client query, and clients such as Apollo Client, urql and Relay add caching. Flutter has `graphql_flutter` and `ferry`.

> **Real-world example:** An online store like Daraz has a web site, an Android app, an iOS app and a seller dashboard. Each screen needs a different slice of the same products, sellers, reviews, stock and delivery estimates. A GraphQL layer could sit in front of the existing services: the mobile product card asks for four fields, the web product page asks for forty, and neither team waits for the backend team to add a new REST endpoint. The backend team still decides what is possible, through the schema, and protects the services with cost limits and persisted queries.

> **From the past:** In September 2016 **GitHub** announced an early-access **GraphQL API**, which became version 4 of its public API, next to the existing REST API (version 3). GitHub explained that integrators often needed several REST calls to collect the data for one screen, and that REST responses carried many fields the caller never used. With GraphQL a client could ask for a repository, its open pull requests and their reviewers in one request. GitHub also had to solve the cost problem described above. Instead of counting requests, its GraphQL API gives each query a **cost in points**, calculated from how many objects it may return, and limits points per hour. The lesson is that GraphQL moves work from the client to the server, so the server must measure and limit that work.

> **In one line:** GraphQL gives clients one typed endpoint where they choose exactly the fields they need, at the price of solving N+1 queries, query cost and caching on the server.

## 61.7 tRPC: end-to-end type safety with no schema

> **The problem it solved:** In a TypeScript project where the same team writes the server and the web client, a REST API means writing the types twice: once on the server and once on the client, or generating client types from an OpenAPI file. GraphQL removes the duplication but adds a schema language, a server library and code generation. In 2020 **Alex Johansson** (known as KATT) released **tRPC** ("TypeScript Remote Procedure Call"). The server defines **procedures** as ordinary TypeScript functions with input validators, and the client imports only the **type** of the router. TypeScript itself carries the contract from server to client, so there is no schema file and no code generation. Version 11, released in 2025, is the current major version and integrates closely with TanStack Query.

### Server: context, procedures and routers

The example is part of a university LMS: students list courses and enrol in them.

```bash
mkdir lms-trpc && cd lms-trpc
npm init -y && npm pkg set type=module
npm install @trpc/server @trpc/client zod cors
npm install -D typescript tsx @types/node @types/cors
```

```typescript
// server/trpc.ts : initialise tRPC once and export helpers
import { initTRPC, TRPCError } from '@trpc/server';
import type { CreateHTTPContextOptions } from '@trpc/server/adapters/standalone';

// The context is built for every request, like NestJS's request object plus guards.
export async function createContext({ req }: CreateHTTPContextOptions) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  // Demo only: a real app verifies a JWT and loads the user.
  const user = token === 'student-token' ? { id: 'stu-1', role: 'student' as const } : null;
  return { user };
}
export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

// Middleware: stops unauthenticated calls, and narrows ctx.user to non-null.
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Please log in' });
  return next({ ctx: { user: ctx.user } });
});
```

```typescript
// server/router.ts : the API itself
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { protectedProcedure, publicProcedure, router } from './trpc.js';

type Course = { id: string; title: string; seats: number };
const courses: Course[] = [
  { id: 'cs-301', title: 'Database Systems', seats: 2 },
  { id: 'cs-405', title: 'Machine Learning', seats: 30 },
];
const enrolments: { courseId: string; studentId: string }[] = [];

export const appRouter = router({
  course: router({
    list: publicProcedure.query(() => courses),

  }),

  enrolment: router({
    create: protectedProcedure
      .input(z.object({ courseId: z.string() }))
      .mutation(({ ctx, input }) => {
        const course = courses.find((c) => c.id === input.courseId);
        if (!course) throw new TRPCError({ code: 'NOT_FOUND', message: 'Course not found' });

        const taken = enrolments.filter((e) => e.courseId === course.id);
        if (taken.some((e) => e.studentId === ctx.user.id)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Already enrolled' });
        }
        if (taken.length >= course.seats) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Course is full' });
        }
        enrolments.push({ courseId: course.id, studentId: ctx.user.id });
        return { courseId: course.id, seatsLeft: course.seats - taken.length - 1 };
      }),
  }),
});

// Export only the TYPE. The client never sees the code above.
export type AppRouter = typeof appRouter;
```

```typescript
// server/index.ts : serve the router over HTTP
import cors from 'cors';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { appRouter } from './router.js';
import { createContext } from './trpc.js';

const server = createHTTPServer({
  middleware: cors({ origin: 'http://localhost:5173' }),
  router: appRouter,
  createContext,
});
server.listen(3000);
console.log('tRPC API on http://localhost:3000');
```

tRPC also has adapters for Express, Fastify, Next.js route handlers, AWS Lambda and any **fetch** runtime, so the same router can live inside your Next.js app or behind Hono.

### Client: calling procedures like local functions

```typescript
// client/trpc.ts
import { createTRPCClient, httpBatchLink, routerType } from '@trpc/client';
import type { AppRouter } from '../server/router.js';   // type-only import

export const trpc = createTRPCClient({
  router: routerType<AppRouter>(),          // carries the router's type; does nothing at runtime
  links: [
    httpBatchLink({
      url: 'http://localhost:3000',
      headers: () => ({ authorization: 'Bearer student-token' }),
    }),
  ],
});
```

```typescript
// client/demo.ts
import { trpc } from './trpc.js';

const list = await trpc.course.list.query();                      // typed as Course[]
const result = await trpc.enrolment.create.mutate({ courseId: 'cs-301' });
console.log(list.length, result.seatsLeft);                        // seatsLeft: number
// trpc.enrolment.create.mutate({ course: 'cs-301' });  → compile error, before any request
```

> **Note:** Code written for tRPC 10 used `createTRPCProxyClient`, which is now a deprecated alias of `createTRPCClient`. Many tutorials pass the router type as a generic, `createTRPCClient<AppRouter>({ links })`. The current tRPC 11 documentation passes it with `router: routerType<AppRouter>()` as shown above. Follow the docs for the version in your `package.json`.

On the wire, tRPC is plain HTTP and JSON: a query becomes `GET /course.list` and a mutation `POST /enrolment.create`. `httpBatchLink` combines calls made at the same moment into one HTTP request, much like DataLoader batches database queries.

### tRPC in a React app with TanStack Query

The recommended React integration, `@trpc/tanstack-react-query`, produces **query options** for the normal TanStack Query hooks from Chapter 16 instead of inventing its own hooks:

```tsx
// web/src/CourseList.tsx  (inside <QueryClientProvider client={queryClient}>)
import { QueryClient, useMutation, useQuery } from '@tanstack/react-query';
import { createTRPCOptionsProxy } from '@trpc/tanstack-react-query';
import { trpc } from '../../client/trpc';

export const queryClient = new QueryClient();
const api = createTRPCOptionsProxy({ client: trpc, queryClient });

export function CourseList() {
  const courses = useQuery(api.course.list.queryOptions());
  const enrol = useMutation(api.enrolment.create.mutationOptions({
    onSuccess: () => queryClient.invalidateQueries(api.course.pathFilter()),   // refetch
  }));
  if (!courses.data) return <p>Loading courses...</p>;
  return (
    <ul>
      {courses.data.map((c) => (
        <li key={c.id}>
          {c.title} <button onClick={() => enrol.mutate({ courseId: c.id })}>Enrol</button>
        </li>
      ))}
    </ul>
  );
}
```

> **Common mistake:** Writing `import { appRouter } from '../server/router'` in client code instead of `import type { AppRouter }`. The value import pulls your server code, database client and secrets-reading code into the browser bundle, or breaks the build. Always export `type AppRouter = typeof appRouter` and import it with `import type`.

### When tRPC is the wrong choice

tRPC's whole benefit is a TypeScript type shared by both ends. A Flutter app, a Python script or a partner company cannot import that type: they can call tRPC's HTTP format by hand, but with no type safety and a URL scheme designed for tRPC clients. Public APIs are also a poor fit, because outside developers expect REST or GraphQL with documentation and versioning. BloodBridge and NOX, with Flutter apps, are better served by REST with OpenAPI (Chapter 23) or GraphQL.

> **Real-world example:** A university LMS with a Next.js student portal and a Next.js staff portal, both written by one team in one monorepo, is a good fit for tRPC. When an engineer adds a `semester` filter to `course.list`, both portals see the new argument in their editor at once, and a renamed field fails the build instead of breaking the results page during exam week. If the university later adds a Flutter app, the team can put a small REST layer next to tRPC for that app, sharing the same service functions underneath.

> **Difference:** **REST vs GraphQL vs tRPC.** **REST** uses many URLs and HTTP verbs, works with every language and HTTP cache, and needs OpenAPI or hand-written types for type safety. **GraphQL** uses one endpoint and a schema language; clients pick their fields, it works with every language, and the server must handle cost and N+1. **tRPC** uses procedures typed by TypeScript itself; it has the least code and the best editor experience, but only TypeScript clients in the same codebase get its benefits. Rough rule: public or multi-language API, choose REST; many different clients needing different shapes of a rich data graph, choose GraphQL; one TypeScript team owning both ends, choose tRPC.

> **Difference:** **tRPC vs Hono RPC.** Both give a TypeScript client the server's types with no code generation. **tRPC** is a procedure-call system: names like `course.byId`, its own URL format, middlewares on procedures and deep TanStack Query integration. **Hono RPC** is typed **REST**: real URLs and HTTP methods such as `GET /api/restaurants/:id`, so a Flutter app or `curl` can use the same endpoints normally. Choose Hono RPC when non-TypeScript clients must also call the API; choose tRPC when every client is TypeScript.

> **Looking ahead:** Frameworks are building the tRPC idea into themselves. React's Server Functions (`"use server"`, Chapter 17) and TanStack Start's server functions let a component call a server function directly, with types flowing through the compiler. Expect fewer hand-written API layers inside full-stack TypeScript apps, while REST and GraphQL stay the norm between separate systems and for mobile apps. What to learn now: the boundary between "my own TypeScript client" and "anyone else's client", because it decides which API style fits.

> **In one line:** tRPC lets a TypeScript client call server procedures as if they were local functions, with types shared through the compiler, which is perfect inside one TypeScript codebase and a poor fit for anyone outside it.

## 61.8 Drizzle ORM: TypeScript that looks like SQL

> **The problem it solved:** Prisma (Chapter 31) gives you a friendly API and a separate schema language, but its queries look nothing like SQL, complex SQL needs raw queries, and until Prisma 7 it shipped a native query engine that made serverless and edge deployments heavy. Query builders like **Knex** looked like SQL but had weak types. Around 2022 a small team released **Drizzle ORM**, which defines tables in plain TypeScript and offers a query builder whose calls map almost one to one onto SQL, with full type inference and no code generation step. Drizzle has no native binary and is small, so it runs on Node, Bun, Deno, Cloudflare Workers and in the browser with SQLite. At the time of writing the stable line is **0.45** and **Drizzle 1.0** is in release candidate, so check the version in the docs before you copy examples.

### Installing and configuring

```bash
npm install drizzle-orm pg dotenv
npm install -D drizzle-kit @types/pg tsx
```

`drizzle-orm` is the runtime library, `pg` is the PostgreSQL driver (Drizzle also supports `postgres`, Neon, Bun's SQL, MySQL and SQLite), and `drizzle-kit` is the CLI for migrations and Drizzle Studio.

```text
 order-service/
 ├── drizzle.config.ts       drizzle-kit settings (CLI only)
 ├── drizzle/                generated SQL migrations (commit these)
 ├── src/
 │   ├── db/
 │   │   ├── schema.ts       tables, enums, indexes, in TypeScript
 │   │   └── index.ts        the db object your code imports
 │   └── orders.ts           queries used by the API
 └── .env                    DATABASE_URL=postgres://...
```

```typescript
// drizzle.config.ts
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',                   // or 'mysql', 'sqlite', 'turso', ...
  schema: './src/db/schema.ts',            // where your tables are defined
  out: './drizzle',                        // where migration files go
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true,                            // ask before running destructive changes in push
  verbose: true,                           // print the SQL it runs
});
```

### The schema in TypeScript

```typescript
// src/db/schema.ts
import { index, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const orderStatus = pgEnum('order_status', [
  'placed', 'preparing', 'on_the_way', 'delivered', 'cancelled',
]);

export const restaurants = pgTable('restaurants', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
});

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    restaurantId: integer('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'restrict' }),
    customerName: text('customer_name').notNull(),
    totalPaisa: integer('total_paisa').notNull(),      // money as integer paisa (Chapter 1)
    status: orderStatus('status').notNull().default('placed'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // Third argument: indexes and constraints for this table.
  (t) => [index('orders_restaurant_status_idx').on(t.restaurantId, t.status)],
);

// Types inferred from the tables: no generate step needed.
export type Order = typeof orders.$inferSelect;      // a row read from the table
export type NewOrder = typeof orders.$inferInsert;   // what insert() accepts
```

In Prisma (Chapter 31) the same table is a `model Order` block in `schema.prisma` with `@map`, `@relation` and `@@index` attributes, and `prisma generate` turns it into a client. In Drizzle the schema **is** TypeScript, so it is also the type source, and you can use normal TypeScript features (shared column helpers, constants) inside it.

### Migrations with drizzle-kit

```bash
npx drizzle-kit generate --name create_orders   # compare schema.ts with old migrations, write SQL
npx drizzle-kit migrate                         # apply pending migrations to DATABASE_URL
npx drizzle-kit push                            # apply schema.ts directly, no migration file
npx drizzle-kit pull                            # write schema.ts from an existing database
npx drizzle-kit studio                          # browse data in a local web UI
```

`generate` writes plain SQL files (`CREATE TYPE "order_status" AS ENUM(...)`, `CREATE TABLE "orders" (...)`, the foreign key and the index) that you read and can edit before committing.

The migration commands map neatly onto Prisma's (Chapter 31): `generate` plus `migrate` is the pair `prisma migrate dev` does in one step, `migrate` alone is `prisma migrate deploy`, `push` is `prisma db push`, and `pull` is `prisma db pull`.

> **Common mistake:** Using `drizzle-kit push` against a production database. `push` changes the database to match `schema.ts` with no migration file, no review and no history. A renamed column can look like "drop the old column, add a new one", and data is lost. Use `push` only on your own development database. For staging and production, run `generate`, review the SQL in a pull request, and apply it with `migrate` in your deploy pipeline (Chapter 34).

### Connecting and querying

```typescript
// src/db/index.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
export const db = drizzle({ client: pool });
```

```typescript
// src/orders.ts : the queries an order API needs
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './db/index.js';
import { orders, type NewOrder } from './db/schema.js';

// INSERT ... RETURNING *
export async function placeOrder(input: NewOrder) {
  const [order] = await db.insert(orders).values(input).returning();
  return order;
}

// SELECT id, status, total_paisa FROM orders
// WHERE restaurant_id = $1 AND status IN ('placed','preparing')
// ORDER BY created_at DESC LIMIT 20
export function activeOrders(restaurantId: number) {
  return db
    .select({ id: orders.id, status: orders.status, totalPaisa: orders.totalPaisa })
    .from(orders)
    .where(and(eq(orders.restaurantId, restaurantId), inArray(orders.status, ['placed', 'preparing'])))
    .orderBy(desc(orders.createdAt))
    .limit(20);
}

// UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status
export async function setStatus(id: number, status: (typeof orders.$inferSelect)['status']) {
  const [row] = await db
    .update(orders)
    .set({ status })
    .where(eq(orders.id, id))
    .returning({ id: orders.id, status: orders.status });
  return row ?? null;          // null when no order has this id
}

// A transaction: both statements commit together or not at all.
export async function cancelAndRecord(orderId: number) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(orders)
      .set({ status: 'cancelled' })
      .where(and(eq(orders.id, orderId), inArray(orders.status, ['placed', 'preparing'])))
      .returning({ id: orders.id });
    if (!row) tx.rollback();   // throws, so nothing is committed
    return row;
  });
}
```

For SQL that the builder does not cover, the `sql` template tag inserts raw SQL with bound values, for example ``sql<number>`count(*)::int` `` inside a `select`. Every value you pass (`restaurantId`, `status`) is sent as a bound parameter, so these queries are safe from SQL injection. To see the SQL a query will run, call `.toSQL()` on it, for example `activeOrders(1).toSQL()`.

> **Tip:** Drizzle has a second, higher-level API called **relational queries**, written as `db.query.orders.findMany({ with: { restaurant: true } })`, which loads nested objects like Prisma's `include`. Its setup is one of the main changes between Drizzle 0.x (`relations()` plus a `schema` option) and Drizzle 1.0 (`defineRelations()` and a `relations` option). Learn the SQL-style query builder first, because it is the same in both versions, then read the relational queries page for the version you install.

> **Difference:** **Drizzle vs Prisma.** **Prisma** has its own schema language, a generated client, a very readable API (`findMany`, `include`, nested writes) and strong tooling, and since Prisma 7 its query compiler is WebAssembly with JavaScript drivers. **Drizzle** defines the schema in TypeScript, needs no generation step, and its query builder reads like SQL, so joins, aggregates and SQL functions feel natural; it is small and runs on every runtime. Prisma is easier for developers who think in objects and for teams that want strong conventions. Drizzle suits developers who know SQL well and want to see and control the exact queries, and it is popular in edge and serverless apps. Both are good choices; the worst choice is mixing both in one service.

> **Difference:** **ORM vs query builder.** An **ORM** maps rows to objects and relations to nested data, and usually hides SQL (Prisma's `include`, TypeORM entities). A **query builder** gives you functions that build SQL statements step by step (`select().from().where()`), and you still think in tables, joins and rows. Drizzle offers both: its core is a typed query builder and its relational queries add the ORM-style layer. Kysely is a pure typed query builder.

> **Looking ahead:** Drizzle 1.0 is close to a stable release, with a new relations API and changes to migrations and driver behaviour. Prisma 8 is in release candidate with its own large changes. Expect TypeScript data tools to keep converging: typed SQL in Prisma, ORM-style loading in Drizzle, and all of them running on edge runtimes. What to learn now: SQL itself, which every one of these tools turns into (Chapters 28 and 29), and the habit of reading the SQL your ORM generates.

> **In one line:** Drizzle is a lightweight TypeScript ORM whose schema is plain TypeScript and whose queries read like SQL, with drizzle-kit for migrations.

## 61.9 React Native with Expo: React on the phone

> **The problem it solved:** In September 2012 Mark Zuckerberg said on stage at TechCrunch Disrupt that Facebook's biggest mistake as a company had been betting too much on HTML5 for its mobile apps, which were slow web pages inside a native shell. Facebook rewrote its iPhone app natively, but that meant separate iOS and Android teams writing the same features twice. Engineers led by **Jordan Walke** and **Christopher Chedeau** found a middle way: write the UI in **React**, but let React drive **real native views** instead of a web page. Facebook announced **React Native** at React.js Conf in January 2015 and open-sourced it for iOS in March 2015, with Android support later that year. **Expo**, founded in 2015 by Charlie Cheever and James Ide, grew into the toolkit that removes most native setup: a development app, a large set of device libraries, file-based routing and cloud builds. The React Native documentation now recommends starting new apps with a framework, and Expo is the main one.

### How React Native works, compared with Flutter

Your JavaScript runs on **Hermes**, a JavaScript engine Meta built for phones, which compiles your code to bytecode at build time so the app starts faster. When a component renders `View` or `Text`, React Native creates a real platform view: a `UIView` on iOS or an `android.view.View` on Android. Since React Native 0.76 (late 2024) the **New Architecture** is the default: **JSI** lets JavaScript call native code directly instead of sending JSON messages over the old "bridge", **Fabric** is the new renderer, and **TurboModules** load native modules lazily.

Flutter (Chapter 19) works differently. It does not use platform views for its UI at all. Its engine, Impeller, paints every pixel itself, which is why a Flutter app looks the same on every phone.

| Flutter / Dart | React Native / Expo | Note |
|---|---|---|
| `StatelessWidget`, `StatefulWidget` | Function component | `useState` plays the role of `setState` |
| `Container`, `Padding`, `Row`, `Column` | `View` with `style` (Flexbox) | Default `flexDirection` is `column` |
| `ListView.builder` | `FlatList` | Renders only visible rows |
| `GestureDetector`, `InkWell` | `Pressable` | |
| `TextField` + controller | `TextInput` with `value` and `onChangeText` | Controlled input |
| `Navigator`, GoRouter | Expo Router | File-based routes in `app/` |
| Riverpod, Bloc | TanStack Query, Zustand, Context | |
| `flutter run`, hot reload | `npx expo start`, Fast Refresh | |

> **Difference:** **React Native vs Flutter.** **React Native** renders native platform views and uses JavaScript or TypeScript with React, so web developers and React code, libraries and skills move across easily, and the app automatically picks up each platform's own look. **Flutter** draws its own pixels with Dart, which gives identical rendering on every device, very smooth custom animation and one consistent widget set, but Dart and widgets are a separate skill set from the web. For your stack: if a team already writes React and Next.js and wants to share types and logic with the web app, React Native with Expo is natural; for BloodBridge and NOX, which are already Flutter apps with Dart expertise, there is no reason to switch.

### Creating an Expo app

```bash
npx create-expo-app@latest rider-app     # TypeScript, Expo Router, example screens
cd rider-app
npx expo start                           # starts the Metro bundler and shows a QR code
```

Scan the QR code with the **Expo Go** app on your phone, or press `a` for an Android emulator or `i` for the iOS simulator on a Mac. Edit a file, and **Fast Refresh** updates the screen while keeping component state, like Flutter's hot reload.

```text
 rider-app/
 ├── app/                     Expo Router: every file is a screen (route)
 │   ├── _layout.tsx          root layout: navigation stack, providers
 │   ├── index.tsx            route "/"   (orders list)
 │   └── order/
 │       └── [id].tsx         route "/order/:id"  (dynamic segment)
 ├── assets/                  icons, splash image, fonts
 ├── app.json                 app name, ids, permissions, plugins
 ├── package.json
 └── tsconfig.json
```

The routing rules match Next.js's App Router (Chapter 17): folders and files become URL segments, `[id]` is a dynamic segment, and `_layout.tsx` wraps the screens inside its folder.

### Screens, lists and navigation

The root layout `app/_layout.tsx` returns `<Stack />` from `expo-router`, optionally with a `Stack.Screen` per route to set titles. The list screen:

```tsx
// app/index.tsx : the rider's list of deliveries
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { Link } from 'expo-router';

type Order = { id: number; restaurant: string; status: string; totalPaisa: number };

// EXPO_PUBLIC_ variables are inlined at build time. 10.0.2.2 is your computer,
// as seen from the Android emulator. Never put secrets in EXPO_PUBLIC_ values.
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000';

export default function DeliveriesScreen() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/orders?status=on_the_way`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Order[]>;
      })
      .then(setOrders)
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => controller.abort();      // cancel if the screen unmounts
  }, []);

  if (error) return <Text style={styles.error}>Could not load deliveries: {error}</Text>;
  if (!orders) return <ActivityIndicator style={styles.loading} size="large" />;

  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text>No deliveries right now.</Text>}
      renderItem={({ item }) => (
        <Link href={{ pathname: '/order/[id]', params: { id: String(item.id) } }} asChild>
          <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <Text style={styles.title}>#{item.id} {item.restaurant}</Text>
            <Text>Rs {(item.totalPaisa / 100).toFixed(0)} · {item.status.replace(/_/g, ' ')}</Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { padding: 16, borderRadius: 12, backgroundColor: '#fff', elevation: 2 },
  pressed: { opacity: 0.7 },
  title: { fontSize: 17, fontWeight: '600' },
  error: { margin: 24, color: '#b00020' },
  loading: { marginTop: 48 },
});
```

`StyleSheet.create` looks like CSS but is a JavaScript object: properties are camelCase, numbers are density-independent pixels (like Flutter's logical pixels), and layout always uses Flexbox.

> **Common mistake:** Writing web elements in React Native, such as `div`, `span`, `button` or `onClick`, or putting a bare string inside a `View`. React Native has no DOM. Use `View`, `Text`, `Pressable` and `onPress`, and wrap every piece of text in `Text`, otherwise the app throws "Text strings must be rendered within a Text component". Code that must run on both web and phone should share logic and types, not JSX.

### Device features: location as an example

Expo's SDK packages wrap native APIs with a consistent JavaScript interface. Always install them with `npx expo install`, which picks the version that matches your Expo SDK:

```bash
npx expo install expo-location
```

```tsx
// app/order/[id].tsx : delivery detail with "share my location"
import { useState } from 'react';
import { Alert, Button, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';

export default function DeliveryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [coords, setCoords] = useState<string | null>(null);

  async function shareLocation() {
    // Ask at the moment of use, and explain why (Chapter 21's permission rules apply).
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Location needed', 'Allow location so the customer can see you arriving.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setCoords(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
  }

  return (
    <View style={{ padding: 24, gap: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Delivery #{id}</Text>
      <Button title="Share my location" onPress={shareLocation} />
      {coords && <Text>Last position: {coords}</Text>}
    </View>
  );
}
```

Permission texts that iOS and Android show to the user are set in `app.json`, through the library's **config plugin**:

```json
{
  "expo": {
    "name": "Rider",
    "slug": "rider-app",
    "android": { "package": "pk.example.rider" },
    "ios": { "bundleIdentifier": "pk.example.rider" },
    "plugins": [
      ["expo-location", { "locationWhenInUsePermission": "We show customers where their order is." }]
    ]
  }
}
```

A config plugin edits the native iOS and Android projects for you when they are generated (`Info.plist`, `AndroidManifest.xml`), so you rarely open Xcode or Android Studio. This is called **Continuous Native Generation**: the native folders are build output, created from `app.json` and plugins by `npx expo prebuild`.

> **Difference:** **Expo Go vs a development build.** **Expo Go** is a ready-made app from the store that contains a fixed set of Expo libraries. You scan a QR code and your JavaScript runs inside it, with no native build at all, which is perfect for learning and prototypes. A **development build** is your own app, built with your exact native libraries and config (`npx expo run:android`, or `eas build --profile development`), plus developer tools. You need a development build as soon as you add a library with native code that Expo Go does not include, or need custom native settings such as your own push-notification setup.

### Building, publishing and updating with EAS

**EAS** (Expo Application Services) is Expo's optional cloud service for builds and releases, which saves you from maintaining Xcode and Android build machines:

```bash
npm install -g eas-cli && eas login && eas build:configure   # writes eas.json
eas build --platform android --profile preview    # installable APK for testers
eas build --platform all --profile production     # store builds (AAB, IPA)
eas submit --platform android                     # upload to Google Play
eas update --branch production --message "Fix ETA text"   # over-the-air JS update
```

An **over-the-air (OTA) update** replaces only the JavaScript bundle and assets, and installed apps download it on their next start without a store review. Native changes still need a new store build, and store rules allow OTA updates for fixes, not for turning the app into something different from what was reviewed.

> **Note:** For years many React Native apps used Microsoft's **CodePush**, part of Visual Studio App Center, for OTA updates. Microsoft retired App Center on 31 March 2025, and teams that depended on CodePush had to move to EAS Update or a self-hosted server. It is one more case of checking who runs the service your release process depends on.

> **Real-world example:** A ride-hailing or delivery app like Careem or foodpanda needs a rider app on cheap Android phones and a customer app on both platforms, built by a team that also maintains a React web dashboard. With React Native and Expo, the team could share TypeScript types, API clients and validation schemas between the web and both phone apps in one monorepo. `expo-location` covers foreground location for the active delivery, background location needs a development build with the right native permissions, and EAS Update lets the team fix a wrong fare text the same afternoon instead of waiting for a store review.

> **From the past:** In June 2018 **Airbnb** published a series of five engineering posts called "Sunsetting React Native", written by Gabriel Peal. Airbnb had used React Native for two years and many screens were built with it, and the posts were fair about what worked: fast iteration and code sharing. But the company reported real costs: the immaturity of the platform at that time, the difficulty of mixing native and React Native code inside one large existing app, the work of keeping three platforms in sync, and the cultural split between native and web engineers. Airbnb moved back to fully native development. React Native's later New Architecture addressed several of the technical problems, but the lesson remains: a cross-platform framework is a team and organisation decision, not only a technical one.

> **Looking ahead:** React Native has removed the old bridge, and recent releases run only on the New Architecture, with Expo shipping a new SDK about three times a year that tracks each React Native release. Expect Expo to keep becoming the default way to build React Native apps, with more server features (API routes and React Server Components inside Expo Router) and closer sharing between web and native code. What to learn now: React and TypeScript well, how native permissions and app store releases work (Chapter 21 applies directly), and when a feature needs a native module.

> **In one line:** React Native lets React and TypeScript drive real native views on iOS and Android, and Expo adds the tooling, routing, device libraries and cloud builds that make it practical.

## 61.10 Electron: desktop apps from Chromium and Node

> **The problem it solved:** Desktop apps for Windows, macOS and Linux normally need three code bases in three toolkits. In 2013 **Cheng Zhao** at GitHub built **Atom Shell** so that GitHub's new code editor, **Atom**, could be written with web technology. It packaged **Chromium** (the open-source core of Chrome) together with **Node.js**, so one HTML, CSS and JavaScript app could draw its UI with a full browser engine and also read files and call the operating system. It was renamed **Electron** in 2015. VS Code, Slack, Discord, Figma's desktop app, Obsidian and the classic Microsoft Teams client were built with it. Electron releases a new major version about every eight weeks, following Chromium.

### Main process, renderer processes and preload scripts

```text
 ┌─────────────────────── Electron app ────────────────────────┐
 │  MAIN PROCESS (Node.js)                                     │
 │  app lifecycle, windows, menus, files, OS notifications     │
 │        ▲                                                    │
 │        │ IPC: ipcRenderer.invoke  ⇄  ipcMain.handle         │
 │        ▼                                                    │
 │  PRELOAD SCRIPT  exposes a small, safe API with contextBridge│
 │        ▼                                                    │
 │  RENDERER PROCESS (Chromium, one per window)                │
 │  your HTML/CSS/JS or React app; no Node access              │
 └─────────────────────────────────────────────────────────────┘
```

The **main process** is a Node.js program: it creates windows and can do anything the user can do. Each window runs a **renderer process**, a sandboxed Chromium page. The **preload script** runs before the page loads and uses `contextBridge` to give the page a small, named API. The page and the main process talk over **IPC** (inter-process communication) messages.

> **Difference:** **Main process vs renderer process.** The **main process** is one Node.js process per app with full access to the file system and operating system, so treat it like a server. A **renderer process** is one sandboxed browser page per window that shows the UI and may load untrusted content, so treat it like a browser tab. Anything powerful happens in main, and the renderer must ask for it through a narrow IPC channel that main validates.

### A minimal kitchen display app

```bash
mkdir kitchen-display && cd kitchen-display
npm init -y
npm install --save-dev electron
npm pkg set main=main.js scripts.start="electron ."
```

```javascript
// main.js : the main process
const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,  // default: page and preload run in separate JS worlds
      sandbox: true,           // default: the renderer has no Node.js
      nodeIntegration: false,  // default: page code cannot call require()
    },
  });
  win.loadFile('index.html');
}

// The ONLY privileged action the page may request. Validate the sender and the input.
ipcMain.handle('kitchen:notify', (event, title, body) => {
  if (!event.senderFrame || !event.senderFrame.url.startsWith('file://')) {
    throw new Error('Untrusted sender');
  }
  if (typeof title !== 'string' || typeof body !== 'string' || title.length > 100) {
    throw new Error('Invalid notification');
  }
  new Notification({ title, body }).show();
  return 'shown';
});

app.whenReady().then(() => {
  createWindow();
  // macOS: re-create a window when the dock icon is clicked and none are open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed, except on macOS where apps stay in the dock.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
```

```javascript
// preload.js : runs before the page; exposes window.kitchen.notify only
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kitchen', {
  notify: (title, body) => ipcRenderer.invoke('kitchen:notify', title, body),
});
```

The page `index.html` is ordinary HTML with a Content Security Policy in a `meta` tag (`default-src 'self'; connect-src 'self' http://localhost:3000`) and a `renderer.js` script. That script is normal browser code: it fetches new orders every ten seconds, builds list items with `textContent` (never `innerHTML`, which would allow script injection), and calls the one bridged function when new orders arrive:

```javascript
// renderer.js (excerpt)
if (orders.length > lastCount) {
  await window.kitchen.notify('New order', `${orders.length} orders waiting`);
}
```

```bash
npm start
```

For a real project, start from **Electron Forge**: `npx create-electron-app@latest kitchen-display --template=vite-typescript`, then `npm start` to develop and `npm run make` to produce installers in `out/make`. Shipping to users also needs **code signing** (Apple Developer ID and notarisation, a Windows code-signing certificate) and **auto-updates**, for example Electron's `autoUpdater` with a release server.

> **Common mistake:** Turning on `nodeIntegration: true` or turning off `contextIsolation` "to make it work", for example so the page can call `require('fs')` directly. Then any cross-site scripting bug, or any remote page the window loads, can run commands on the user's computer. Keep the secure defaults, expose a few specific functions through the preload script, validate every IPC message in the main process, set a Content Security Policy, and never load remote websites into a window that has privileged APIs.

> **From the past:** In January 2018 the Electron team disclosed a remote code execution flaw, tracked as CVE-2018-1000006, affecting Electron apps on Windows that registered themselves as the handler for a custom URL protocol, such as `myapp://`. Such apps are started by the operating system when the user clicks a matching link, and a crafted link could inject command-line options into the app's start-up and run arbitrary code. Because every Electron app bundles its own copy of Electron, the fix only reached users when each app's developers released a new version: there was no single browser update that protected everyone. The lesson for desktop web apps is that you are shipping a whole browser engine, so you own its security updates, and you must treat every input from the operating system, including URLs and file paths, as untrusted.

> **In one line:** Electron packages Chromium and Node.js so one web code base becomes a desktop app on every operating system, as long as you keep the renderer sandboxed and the IPC surface small.

## 61.11 Tauri: small desktop and mobile apps with a Rust core

> **The problem it solved:** Every Electron app ships its own copy of Chromium and Node, so even a simple app downloads tens of megabytes and uses a lot of memory, and users running five Electron apps run five browser engines. Meanwhile every modern operating system already includes a web engine: **WebView2** (based on Microsoft Edge) on Windows, **WKWebView** on macOS and iOS, and **WebKitGTK** on Linux. **Tauri**, an open-source project started around 2019 and governed by the Tauri Programme within the Commons Conservancy, uses that built-in **webview** for the UI and a small **Rust** program for the native side. Tauri 1.0 was released in June 2022. **Tauri 2.0**, released in October 2024, added iOS and Android support, a plugin system and a new permission model called **capabilities**.

### Setting up and creating a project

Tauri needs Rust and the system webview libraries (WebView2 is already on current Windows; Linux needs the WebKitGTK packages listed in the docs).

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # install Rust (Chapter 68)
npm create tauri-app@latest kitchen-tauri    # choose TypeScript and a front end (React, Vanilla ...)
cd kitchen-tauri
npm install
npm run tauri dev                            # opens a native window with hot reload
npm run tauri build                          # installers in src-tauri/target/release/bundle
```

```text
 kitchen-tauri/
 ├── src/                    the web front end (React, Svelte or plain TS)
 │   └── main.ts
 ├── index.html
 ├── package.json            front-end dependencies and the "tauri" script
 └── src-tauri/              the Rust side
     ├── Cargo.toml          Rust dependencies (like package.json)
     ├── tauri.conf.json     app name, window, build and bundle settings
     ├── capabilities/
     │   └── default.json    which permissions each window gets
     ├── icons/
     └── src/
         ├── main.rs         desktop entry point; calls lib.rs
         └── lib.rs          your commands and the app builder
```

### Commands: calling Rust from TypeScript

A **command** is a Rust function marked with `#[tauri::command]`. The front end calls it with `invoke`, which returns a Promise. Arguments and results travel as JSON. This is the Tauri equivalent of Electron's `ipcMain.handle` plus a preload script, in fewer lines.

```rust
// src-tauri/src/lib.rs
use serde::Serialize;

#[derive(Serialize)]
struct PrinterStatus {
    connected: bool,
    paper_low: bool,
}

// Called from TypeScript as invoke('mark_ready', { orderId: 1042 }).
// Tauri maps the camelCase key orderId to the Rust parameter order_id.
#[tauri::command]
fn mark_ready(order_id: u32) -> Result<String, String> {
    if order_id == 0 {
        return Err("order id must be positive".into()); // rejects the JS Promise
    }
    // A real app would print a kitchen ticket or call the API here.
    Ok(format!("Order #{order_id} marked ready"))
}

#[tauri::command]
async fn printer_status() -> PrinterStatus {
    PrinterStatus { connected: true, paper_low: false }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![mark_ready, printer_status])
        .run(tauri::generate_context!())
        .expect("error while running the Tauri app");
}
```

```typescript
// src/main.ts
import { invoke } from '@tauri-apps/api/core';

type PrinterStatus = { connected: boolean; paper_low: boolean };

const printer = await invoke<PrinterStatus>('printer_status');
if (printer.paper_low) alert('Printer paper is low');

try {
  console.log(await invoke<string>('mark_ready', { orderId: 1042 }));  // "Order #1042 marked ready"
} catch (err) {
  console.error('Rust returned an error:', err);                        // the Err(...) string
}
```

You do not need to write Rust for every feature. Official **plugins** cover common needs (notifications, dialogs, file system, HTTP, store, updater, deep links), each with a JavaScript API. Add one with `npm run tauri add notification`.

### Capabilities and configuration

Tauri 2 denies the front end access to plugin APIs unless a **capability** file grants a permission to a window. This is the same least-privilege idea as Deno's flags.

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Permissions for the main kitchen window",
  "windows": ["main"],
  "permissions": ["core:default", "notification:default"]
}
```

The main settings live in `src-tauri/tauri.conf.json`:

```json
{
  "productName": "Kitchen Display",
  "version": "1.0.0",
  "identifier": "pk.example.kitchen",
  "build": {
    "devUrl": "http://localhost:1420",
    "frontendDist": "../dist",
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build"
  },
  "app": {
    "windows": [{ "label": "main", "title": "Kitchen Display", "width": 1100, "height": 700 }],
    "security": { "csp": "default-src 'self'; connect-src 'self' https://api.example.com" }
  },
  "bundle": { "active": true, "targets": "all", "icon": ["icons/icon.png"] }
}
```

`identifier` is the reverse-domain app id and must never change after release. `build.devUrl` and `frontendDist` say where the front end's dev server and production files are, `app.security.csp` sets the webview's Content Security Policy, and `bundle.targets` picks installer formats (`msi`, `nsis`, `dmg`, `deb`, `rpm`, `AppImage`).

For phones, `npm run tauri android init` and `npm run tauri ios init` create native projects, and `npm run tauri android dev` runs the same app on an emulator.

> **Common mistake:** Granting every permission in a capability file, for example the whole file-system plugin with access to all paths, so that "nothing gets blocked". The capability system is Tauri's main defence if your web front end has an XSS bug: it decides what an attacker's script could reach. Grant each window only the plugin permissions it uses, and limit file-system scopes to the app's own folders.

> **Real-world example:** A hospital lab could give each reception desk a small desktop app that shows patients' lab results, prints barcode labels and keeps working during short network outages. Tauri fits this job: the installer is small enough to roll out to many old PCs, a Rust command talks to the label printer, the file-system plugin is limited to one cache folder, and the CSP only allows the hospital's own API. Patient data stays in the hospital network, and the capability file is short enough for the security team to review.

> **Difference:** **Electron vs Tauri.** **Electron** bundles Chromium and Node.js, so every user gets the same engine and you write the native side in JavaScript; installers are tens of megabytes and memory use is high; it is mature, with huge apps and tools built on it. **Tauri** uses the operating system's webview and a Rust core; installers are often a few megabytes and memory use is lower; it also targets iOS and Android; but the page renders in a different engine on each OS (Edge-based on Windows, WebKit on macOS and Linux), so you must test on all of them, and native work beyond the plugins needs Rust. Choose Electron when you need identical rendering, deep Node.js libraries or a proven path for a large app. Choose Tauri when size, memory and a strict permission model matter, and your UI uses mainstream web features.

> **From the past:** In March 2023 Microsoft began rolling out a rebuilt **Microsoft Teams** desktop client. The classic Teams app had been built on Electron, and users had long complained about its memory use and speed. The new client was built on **Edge WebView2**, the webview that ships with Windows, with a new front end written in React. Microsoft said the new app was up to twice as fast and used about half the memory of the classic one. This is the same idea Tauri is built on: sharing the operating system's web engine instead of bundling a private copy of Chromium in every app.

> **Looking ahead:** Desktop apps built from web code are moving toward the system webview. Tauri 2 added mobile targets, Microsoft moved Teams to WebView2, and in 2026 even Deno shipped an experimental `deno desktop` command built on the same idea, before its team moved to Cloudflare. Electron is likely to remain the safe choice for large, complex apps that need one consistent engine. What to learn now: build your desktop UI as a normal web app with a clean API layer, and keep the native part small, so you can move it between Electron and Tauri if your needs change.

> **In one line:** Tauri builds desktop and mobile apps from a web front end and a small Rust core that uses the system's own webview, giving small installers and a strict permission model.

## 61.12 Choosing, and how it all compares with your stack

### A decision guide

| Situation | Sensible default | Consider instead |
|---|---|---|
| Large production API, big team | NestJS on Node | NestJS with the Fastify adapter for speed |
| Small, fast service with strict contracts | Fastify on Node | Hono on Node or Bun |
| Edge function or code that must run on many runtimes | Hono | Plain `Request` to `Response` handlers |
| Faster installs and CI, scripts, tools | Bun as package manager and runner | Keep Node in production until you have measured Bun |
| Mobile, web and partners all call the API | REST + OpenAPI | GraphQL when many clients need different shapes |
| One TypeScript team owns client and server | tRPC or Hono RPC | Server Functions inside Next.js |
| SQL-heavy queries, edge or serverless | Drizzle | Prisma with TypedSQL, Kysely |
| Team prefers objects and strong conventions | Prisma | Drizzle relational queries |
| Mobile app, team writes React | React Native with Expo | Flutter if the team writes Dart |
| Mobile app, team writes Dart | Flutter | |
| Desktop app needing identical rendering, big ecosystem | Electron | |
| Desktop app where size and permissions matter | Tauri | Electron if you need Node libraries |

### Mapping to what you already know

Most ideas in this chapter have a twin in Python or Dart, the other two languages in your stack:

| Idea in this chapter | Python twin | Dart / Flutter twin |
|---|---|---|
| Bun: one fast binary for running, installing and testing | `uv`, which replaces pip, venv and more (Chapter 26) | The `dart` tool: `dart run`, `dart pub`, `dart test` |
| `bun build --compile`, `deno compile` | PyInstaller | `dart compile exe` |
| Hono or Fastify with Zod or JSON Schema | FastAPI with Pydantic | `shelf` or Dart Frog |
| Fastify response schemas | FastAPI `response_model` | |
| GraphQL server | Strawberry, Graphene | `graphql_flutter`, `ferry` (clients) |
| tRPC shared types | (no direct twin across languages) | Generated clients from OpenAPI |
| Drizzle query builder | SQLAlchemy Core | Drift's query builder |
| Prisma-style ORM | SQLAlchemy ORM, Django ORM | Drift tables, Isar |
| React Native | (Kivy, BeeWare; rarely used) | Flutter |
| Electron or Tauri | PySide/Qt, Tkinter | Flutter desktop |

> **Tip:** When an interviewer asks you to compare two tools, answer in the same order every time: the problem each one solved, how each works underneath, what each costs (speed, size, learning, lock-in), and which situation favours each. That order works for Bun and Node, Drizzle and Prisma, or Electron and Tauri equally well.

> **Looking ahead:** The JavaScript server world is settling on web-standard `Request` and `Response` as the common interface, written down by Ecma's WinterTC committee. Runtimes now compete on speed, tooling and hosting rather than on incompatible APIs, and companies are buying them (Anthropic bought Bun, and the Deno team joined Cloudflare). Expect frameworks like Hono that run everywhere to grow, and expect your code to move between runtimes more often than before. What to learn now: the Fetch API and web streams in depth (Chapter 14), because they are the shared language of every runtime in this chapter.

## 61.13 Putting it all together: an order tracker for a food delivery app

We now build a small version of the order flow of a food delivery app like foodpanda. One API serves two clients:

- **API**: Hono on Bun, with Drizzle and PostgreSQL. It owns every rule about order status.
- **Customer app**: Expo. It shows the live status of an order.
- **Kitchen app**: Tauri. It lists new orders and moves them forward.

Both clients use Hono's typed client, so a change to the API breaks their build instead of their users.

```text
 food-tracker/                    one repository, "workspaces" in package.json
 ├── packages/api/                Hono + Drizzle on Bun
 │   └── src/  db/schema.ts  db/index.ts  status.ts  app.ts  client.ts  bun.ts
 └── apps/
     ├── customer/                Expo app      (imports api/src/client)
     └── kitchen/                 Tauri app     (imports api/src/client)

   customer ── GET /api/orders/:id (every 5 s) ──┐
                                                 ▼
                                  Hono on Bun ── Drizzle ── PostgreSQL
                                                 ▲
   kitchen  ── GET /api/orders?status=placed ────┤
            ── PATCH /api/orders/:id/status ─────┘
```

### The status rules and the API

The schema is the one from section 61.8. Create it with `bunx drizzle-kit generate` and `bunx drizzle-kit migrate` against a local PostgreSQL in Docker. The allowed status moves are written as data, which makes the rule easy to read and to test:

```typescript
// packages/api/src/status.ts
export const STATUSES = ['placed', 'preparing', 'on_the_way', 'delivered', 'cancelled'] as const;
export type Status = (typeof STATUSES)[number];

const NEXT: Record<Status, readonly Status[]> = {
  placed: ['preparing', 'cancelled'],
  preparing: ['on_the_way', 'cancelled'],
  on_the_way: ['delivered'],
  delivered: [],          // final
  cancelled: [],          // final
};
export const canMove = (from: Status, to: Status) => NEXT[from].includes(to);
```

```typescript
// packages/api/src/app.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './db/index';
import { orders, restaurants } from './db/schema';
import { STATUSES, canMove } from './status';

const idParam = z.object({ id: z.string().regex(/^\d+$/) });

const app = new Hono()
  // Expo dev server, Tauri dev server and the Tauri production origin.
  .use('/api/*', cors({ origin: ['http://localhost:8081', 'http://localhost:1420', 'tauri://localhost'] }))

  .get('/api/orders', zValidator('query', z.object({ status: z.enum(STATUSES) })), async (c) => {
    const rows = await db
      .select({ id: orders.id, customerName: orders.customerName, totalPaisa: orders.totalPaisa,
                restaurant: restaurants.name })
      .from(orders)
      .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
      .where(eq(orders.status, c.req.valid('query').status))
      .orderBy(desc(orders.createdAt))
      .limit(50);
    return c.json(rows);
  })

  .get('/api/orders/:id', zValidator('param', idParam), async (c) => {
    const [row] = await db.select({ id: orders.id, status: orders.status })
      .from(orders).where(eq(orders.id, Number(c.req.valid('param').id)));
    return row ? c.json(row, 200) : c.json({ error: 'Order not found' }, 404);
  })

  .post('/api/orders', zValidator('json', z.object({
    restaurantId: z.number().int().positive(),
    customerName: z.string().min(2).max(60),
    totalPaisa: z.number().int().min(10000),   // demo only: compute totals on the server
  })), async (c) => {
    const [order] = await db.insert(orders).values(c.req.valid('json')).returning({ id: orders.id });
    return c.json(order, 201);
  })

  .patch('/api/orders/:id/status', zValidator('param', idParam),
    zValidator('json', z.object({ from: z.enum(STATUSES), to: z.enum(STATUSES) })), async (c) => {
      const id = Number(c.req.valid('param').id);
      const { from, to } = c.req.valid('json');
      if (!canMove(from, to)) return c.json({ error: `Cannot move from ${from} to ${to}` }, 422);
      // "AND status = from": if two screens press the button at once, only the first
      // update matches a row; the second gets 409 (lost updates, Chapter 29).
      const [row] = await db.update(orders).set({ status: to })
        .where(and(eq(orders.id, id), eq(orders.status, from)))
        .returning({ id: orders.id, status: orders.status });
      return row ? c.json(row, 200) : c.json({ error: 'Order changed or not found' }, 409);
    });

export type AppType = typeof app;
export default app;
```

```typescript
// packages/api/src/client.ts : the typed client both apps import
import { hc } from 'hono/client';
import type { AppType } from './app';
export const makeClient = (baseUrl: string) => hc<AppType>(baseUrl);

// packages/api/src/bun.ts : start with `bun --watch src/bun.ts`
// import app from './app';  export default { port: 3000, fetch: app.fetch };
```

### The two clients

```tsx
// apps/customer/app/track/[id].tsx : poll the order status every 5 seconds
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { makeClient } from 'api/src/client';

const api = makeClient(process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000');
const LABELS = { placed: 'Order placed', preparing: 'Being prepared',
  on_the_way: 'Rider on the way', delivered: 'Delivered', cancelled: 'Cancelled' } as const;

export default function TrackOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [status, setStatus] = useState<keyof typeof LABELS | null>(null);

  useEffect(() => {
    let stopped = false;
    const poll = async () => {
      const res = await api.api.orders[':id'].$get({ param: { id } });
      if (res.ok && !stopped) setStatus((await res.json()).status);   // typed status
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => { stopped = true; clearInterval(timer); };
  }, [id]);

  return <Text style={{ fontSize: 20, padding: 24 }}>{status ? LABELS[status] : 'Loading...'}</Text>;
}
```

The kitchen window in Tauri uses the same client. Its "Start preparing" button sends the move and then asks Rust to print a ticket with the command from section 61.11:

```typescript
// apps/kitchen/src/main.ts (excerpt)
const r = await api.api.orders[':id'].status.$patch({
  param: { id: String(order.id) }, json: { from: 'placed', to: 'preparing' },
});
if (r.ok) await invoke('mark_ready', { orderId: order.id });
else if (r.status === 409) alert('Another screen already took this order');
```

Because `res.json()` is typed from the API, `setStatus` accepts only the five real statuses. Add a sixth status to the enum and TypeScript points at the `LABELS` object that has no text for it. Run the API, `npx expo start` and `npm run tauri dev`, place an order with `curl -X POST`, press "Start preparing", and the customer screen changes within five seconds. Press the button in two kitchen windows at once and one of them receives `409`.

### From demo to production

| Demo shortcut | Production version |
|---|---|
| Polling every 5 seconds | Server-Sent Events (`streamSSE` from `hono/streaming`) or Socket.IO (Chapter 25), plus push notifications |
| No authentication | JWT middleware: customers read only their orders, kitchens change only their restaurant's (Chapter 24) |
| `bun --watch` on a laptop | Docker image on `oven/bun`, `drizzle-kit migrate` in the deploy pipeline (Chapters 33 and 34) |
| Expo Go, unsigned Tauri build | EAS production builds with EAS Update; signed Tauri installers with a narrow capability file |

> **Real-world example:** This is the shape of many real delivery systems: one service owns the order state machine, and several thin clients (customer, rider, restaurant) read and change it only through that service. In a foodpanda-like app, the rider app from section 61.9 would join as a third client, posting its location while the order is `on_the_way`. Keeping every rule (allowed moves, totals, permissions) in the API means a fix ships once instead of three times.

## JavaScript beyond Node cheat sheet

| Task | Command or code |
|---|---|
| Install Bun / create project | `curl -fsSL https://bun.sh/install \| bash`, then `bun init -y` |
| Run, watch, test, build with Bun | `bun run x.ts`, `bun --watch x.ts`, `bun test`, `bun build x.ts --compile --outfile app` |
| Bun HTTP server | `Bun.serve({ routes: { '/x/:id': (req) => Response.json(req.params) } })` |
| Deno run with permissions | `deno run --allow-net=0.0.0.0:8000 --allow-env=PORT main.ts` |
| Deno tools | `deno test`, `deno fmt`, `deno lint`, `deno check`, `deno compile` |
| New Hono app | `npm create hono@latest` |
| Hono route with validation | `.post('/x', zValidator('json', schema), (c) => c.json(c.req.valid('json'), 201))` |
| Hono typed client | `hc<AppType>(url).api.x.$get({ query: {...} })` |
| Fastify route schema | `app.post('/x', { schema: { body, response: { 201: ... } } }, handler)` |
| Apollo Server | `startStandaloneServer(new ApolloServer({ typeDefs, resolvers }), { context })` |
| Fix GraphQL N+1 | `new DataLoader(batchFn)` per request, `loader.load(id)` in resolvers |
| tRPC procedure | `publicProcedure.input(z.object({...})).query(({ input }) => ...)` |
| tRPC client | `createTRPCClient({ router: routerType<AppRouter>(), links: [httpBatchLink({ url })] })` |
| Drizzle migrations | `drizzle-kit generate`, `drizzle-kit migrate` (`push` only in development) |
| Drizzle query | `db.select().from(t).where(and(eq(t.a, 1), gte(t.b, 2))).limit(20)` |
| New Expo app / run | `npx create-expo-app@latest`, `npx expo start`, `npx expo install pkg` |
| Expo builds and updates | `eas build -p android`, `eas submit`, `eas update --branch production` |
| New Electron app | `npx create-electron-app@latest app --template=vite-typescript`, `npm run make` |
| Electron safe IPC | preload: `contextBridge.exposeInMainWorld(...)`; main: `ipcMain.handle(...)` |
| New Tauri app / run / build | `npm create tauri-app@latest`, `npm run tauri dev`, `npm run tauri build` |
| Tauri command | Rust `#[tauri::command] fn f(x: u32)`, TS `invoke('f', { x: 1 })` |

## Chapter summary

- The tools beyond Node and React each replace one layer of your stack: runtime (Bun, Deno), server framework (Hono, Fastify), API style (GraphQL, tRPC), data access (Drizzle) and client platform (React Native with Expo, Electron, Tauri). Adopt one only for a named pain.
- Web-standard `Request` and `Response` objects are the common language of modern runtimes, and code written against them moves between Node, Bun, Deno and edge platforms.
- **Bun** is one fast binary that runs TypeScript, installs packages, tests and bundles. It is largely Node-compatible; keep Bun-only APIs at the edges of your code. Anthropic owns it since December 2025, and Bun 1.4 is written in Rust.
- **Deno** introduced secure-by-default permissions and an all-in-one toolchain. After its team joined Cloudflare in October 2026, the runtime has one more year of maintenance releases, so learn its ideas but do not start new production work on it.
- **Hono** is a tiny web-standard framework that runs on every runtime, with Zod validation, middleware and a typed RPC client. Chain routes so the API type can be inferred.
- **Fastify** validates input and filters output with JSON Schema, organises code in encapsulated plugins with lifecycle hooks, and tests with `inject`. Response schemas stop data leaks.
- **GraphQL** gives clients one typed endpoint where they choose fields. It needs DataLoader for N+1, query cost limits, capped lists and persisted queries for safety.
- **tRPC** shares types between a TypeScript server and client through the compiler, with no schema. It fits one TypeScript codebase and does not fit Flutter or public clients.
- **Drizzle** defines tables in TypeScript, builds SQL-shaped typed queries and manages migrations with `drizzle-kit`. Use `push` only in development.
- **React Native with Expo** renders real native views from React; Expo Router, config plugins, development builds and EAS cover routing, native setup, builds and OTA updates. Compared with Flutter, it trades identical rendering for React and web skill sharing.
- **Electron** bundles Chromium and Node for desktop apps; keep `contextIsolation` and the sandbox on, expose a small API through the preload script, and validate IPC. **Tauri** uses the system webview and a Rust core for much smaller apps with capability-based permissions.

## Key terms

| Term | Simple meaning |
|---|---|
| Runtime | The program that runs JavaScript outside a browser (Node, Bun, Deno) |
| Web-standard API | `fetch`, `Request`, `Response`, `URL` and related objects defined for browsers and shared by runtimes |
| WinterTC | Ecma committee TC55 that defines the common web APIs for server-side runtimes |
| Permission flags | Deno's `--allow-*` options that grant network, file or environment access |
| JSR | A TypeScript-first package registry created by the Deno company |
| Edge runtime | A lightweight JavaScript environment that runs close to users, such as Cloudflare Workers |
| Hono RPC | Hono's typed client `hc<AppType>()` generated from the server's type |
| JSON Schema | A standard JSON format for describing and validating data, used by Fastify |
| Encapsulation (Fastify) | Each registered plugin gets its own context that siblings cannot see |
| Hook | A Fastify function that runs at a named step of the request lifecycle |
| GraphQL schema / SDL | The typed description of a GraphQL API, written in Schema Definition Language |
| Resolver | A function that returns the value of one GraphQL field |
| DataLoader | A utility that batches and caches loads per request to fix N+1 queries |
| Persisted query | A pre-approved GraphQL query that clients refer to by hash |
| Procedure | A tRPC query, mutation or subscription defined on the server |
| Query builder | An API that builds SQL step by step, such as Drizzle's `select().from().where()` |
| New Architecture | React Native's JSI, Fabric and TurboModules system, default since 0.76 |
| Expo Router | File-based navigation for Expo apps, with routes in `app/` |
| Development build | Your own debug build of an Expo app with your native libraries |
| EAS | Expo Application Services: cloud builds, store submission and OTA updates |
| OTA update | Replacing an app's JavaScript bundle without a new store release |
| Main / renderer process | Electron's privileged Node process / sandboxed page process per window |
| Preload script | Electron code that exposes a safe API to the page with `contextBridge` |
| Webview | An operating system's built-in browser engine that apps can embed |
| Tauri command | A Rust function the front end calls with `invoke` |
| Capability | A Tauri file that grants plugin permissions to specific windows |

## Exercises

1. Install Bun, run `bun install` on one of your existing Node projects, and compare the time with `npm ci` from a clean cache. Then run its test suite with `bun test` or with Vitest under Bun and list anything that fails.
2. Rewrite the donor API from section 61.2 so the logic lives in a plain `handle(req: Request): Promise<Response>` function. Run that same function on Bun with `Bun.serve`, on Node with `@hono/node-server` or a small adapter, and test it with hand-made `Request` objects.
3. Run the Deno order-status server with no flags, then with `-A`, then with the narrowest flags that work. Write two sentences on what each run allowed.
4. Build the Hono restaurant API from section 61.4, add a `PATCH /api/restaurants/:id` route that toggles `isOpen`, and call it from a script with `hc<AppType>`. Rename a field on the server and record the TypeScript error the client shows.
5. Build the Fastify top-up route. Remove the response schema and show with a test that `internalRiskScore` now leaks. Put it back and add a schema for a `400` response too.
6. Take a Fastify app and split it into two encapsulated plugins, `/partner` with an API-key hook and `/admin` with a different hook. Prove with `inject` that each hook only applies to its own routes.
7. Run the Apollo Server example, then replace the in-memory sellers with a PostgreSQL table. Log every SQL query, run `products { seller { name } }` with and without DataLoader, and count the queries.
8. Add a depth or cost limit to the GraphQL server and write a query that it rejects. Turn off introspection with `NODE_ENV=production` and confirm Apollo Sandbox can no longer load the schema.
9. Build the tRPC LMS router. Add a `course.search` procedure with a Zod input, call it from the vanilla client and from a React component with TanStack Query, and show the compile error when you pass a wrong argument.
10. Recreate the BloodBridge `donors` table in Drizzle, generate a migration, read the SQL, and write the Drizzle query that finds eligible donors of one blood group in one city whose last donation was at least 90 days ago.
11. Build the Expo rider app from section 61.9 with Expo Go. Then add a library that needs native code, see why Expo Go is no longer enough, and make a development build.
12. Build the Electron kitchen display, then turn on `nodeIntegration` and show how page code could read a file from disk. Turn it off again and explain in your own words why the preload and IPC design is safer.
13. Build the same kitchen screen in Tauri with one Rust command. Compare installer size and memory use with the Electron version on your machine, and test the page on a second operating system if you can.
14. Complete the order tracker from section 61.13 with authentication: customers may read only their own orders and kitchen users may change only their restaurant's orders. Replace polling with Server-Sent Events and write an architecture note on what you would change for 10,000 orders an hour.

## Interview questions

> **Interview:** What is the difference between a JavaScript runtime and a framework, and why do web-standard APIs matter?

A runtime such as Node, Bun or Deno is the program that executes JavaScript: it contains an engine like V8 or JavaScriptCore, an event loop and APIs for the network, files and timers. A framework such as Express, Fastify, Hono or NestJS is a library inside a runtime that organises routing, middleware and validation. Web-standard APIs matter because Node's original `http` objects exist only in Node, while `Request`, `Response` and `fetch` are shared by browsers, Bun, Deno and edge platforms. A handler written as a function from `Request` to `Response` can move between runtimes with little change, which protects you from vendor lock-in and lets frameworks like Hono run everywhere.

> **Interview:** Would you move a production NestJS service from Node to Bun?

Not without a measured reason and a test run. Bun is largely Node-compatible and NestJS runs on it, and Bun installs packages and starts much faster, so I would first use it as the package manager and test runner in CI, where the gain is immediate and the risk is low. For production I would check native addons, APM and profiling support, the hosting platform and any Node API edge cases, run the full test suite and a load test on Bun, and compare latency and memory with Node. I would also keep business code free of Bun-only APIs so we could move back. If the numbers did not show a clear benefit, Node's long-term support and tooling would win.

> **Interview:** How does Fastify validate requests, and why do response schemas improve security?

Each Fastify route can declare JSON Schemas for the body, query string, parameters, headers and each response status. Fastify compiles the input schemas into fast validation functions, so invalid requests get a `400` before the handler runs. For output, it compiles the response schema into a serialiser that writes only the listed properties. That is faster than `JSON.stringify` and also means fields like a password hash or an internal risk score are never sent, even if the handler returns the full database row by mistake. Type providers for Zod or TypeBox let TypeScript infer the request types from the same schemas, so there is one source of truth.

> **Interview:** What is the N+1 problem in GraphQL, and how do you solve it?

GraphQL resolves each field separately, so a list of 50 products with a `seller` field calls the seller resolver 50 times, and a naive resolver runs 50 database queries after the first one. The standard solution is DataLoader: resolvers call `loader.load(sellerId)`, DataLoader collects all the ids requested in the same event-loop tick, removes duplicates and calls one batch function, which runs a single `WHERE id = ANY(...)` query. Loaders must be created per request, in the context, so their cache does not leak data between users. I would also cap list arguments and add query cost limits, because GraphQL lets clients request deep nested lists.

> **Interview:** When would you choose tRPC over REST or GraphQL?

I would choose tRPC when one team owns both a TypeScript server and TypeScript clients in the same codebase, for example a Next.js app with an admin dashboard. tRPC shares the router's type through the compiler, so inputs and outputs are checked end to end with no schema file or code generation, and renaming a field breaks the build instead of production. I would not choose it for a Flutter app, a public API or partners in other languages, because they cannot use the TypeScript types. For those I would use REST with OpenAPI, or GraphQL if many clients need different shapes of a rich data graph.

> **Interview:** Compare Drizzle and Prisma. Which would you pick for a new project?

Prisma uses its own schema language and a generated client with a high-level API like `findMany` with `include` and nested writes, and it has strong tooling and conventions. Drizzle defines tables in TypeScript, infers types without a generation step, and its query builder reads like SQL, so joins, aggregates and SQL functions are natural, and it is small enough for edge runtimes. Both have migration tools that produce reviewable SQL. I would pick Prisma for a team that prefers object-style access and wants strong conventions, and Drizzle for a team comfortable with SQL that wants control over exact queries or runs on edge platforms. In an existing Prisma codebase I would not switch without a concrete problem.

> **Interview:** How does React Native differ from Flutter, and when would you recommend each?

React Native runs JavaScript on the Hermes engine and renders real native platform views, using React components; with the New Architecture, JSI lets JavaScript call native code directly. Flutter compiles Dart and draws every pixel itself with its own rendering engine, so the UI looks identical on all devices. I would recommend React Native with Expo to a team that already writes React and wants to share TypeScript types, logic and developers with a web app. I would recommend Flutter to a team with Dart skills or an app that needs highly custom, identical UI and animation on every platform. Both can produce excellent apps; the team's skills and code sharing usually decide.

> **Interview:** How do you build a secure Electron app, and how is Tauri different?

In Electron I keep `contextIsolation` and the sandbox on and `nodeIntegration` off, so the page has no direct access to Node. The preload script exposes a few named functions with `contextBridge`, and the main process validates the sender and every argument in `ipcMain.handle`. I set a strict Content Security Policy, never load remote content into privileged windows, validate URLs passed to `shell.openExternal`, and ship Electron security updates quickly because each app bundles its own Chromium. Tauri uses the operating system's webview and a Rust core instead, so apps are much smaller, and its capability files grant plugin permissions to each window explicitly. The trade-off is that the page renders in a different engine on each operating system, so it needs testing on all of them.
