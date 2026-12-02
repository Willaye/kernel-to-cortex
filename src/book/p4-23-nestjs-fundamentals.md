# Chapter 23: NestJS Fundamentals

In Chapter 22 you built a BloodBridge donors API with Express. It worked, but look at how much of it was decisions rather than features: which folder holds what, how the router finds the controller, how the controller gets its repository, where validation happens, how errors become JSON, how tests swap the real database for a fake. Every Express team makes those decisions again, slightly differently, and every new developer has to learn the local rules before she can be useful. On a small API that is fine. On NOX, with devices, groups, alerts, live locations, remote lock commands and an admin panel, it becomes the main source of bugs and slow onboarding.

NestJS makes those decisions for you, once, in the same way for every project. Code is grouped into **modules**. HTTP routes live in **controllers**. Business logic lives in **providers** (services). A **dependency injection container** creates every object and hands each one the things it needs. Validation, authorisation, logging and error formatting each have their own named building block, and each block runs at a fixed point in the life of a request. Open any NestJS codebase in any company and you will find the same shapes in the same places. That is why NestJS is the backend of NOX, BloodBridge and Pillpoint, and why so many job adverts for "Node.js backend developer" really mean "NestJS developer".

This chapter builds NestJS knowledge from the very first `nest new` to a complete donors module for BloodBridge with PostgreSQL, Prisma, validation, pagination, filtering, sorting, versioning and Swagger documentation. Chapter 24 then makes that same API production-ready with authentication, security, files, queues, caching and tests, so this chapter deliberately stops before those topics. The code targets **NestJS 12** (released in August 2026) in a **CommonJS** project, exactly as Chapter 24 does, and almost all of it also runs unchanged on NestJS 11.

**What you will learn in this chapter**

- What problem NestJS solved and how its ideas map onto the Express code from Chapter 22
- The Nest CLI: `nest new`, `nest generate` and the files it creates
- The project structure, `main.ts`, `nest-cli.json` and the TypeScript settings NestJS depends on
- How decorators and metadata let NestJS read your classes
- Modules: imports, exports, encapsulation, shared, global and dynamic modules
- Controllers: routes, parameters, query strings, bodies, headers and status codes
- Providers and services, and the dependency injection container in depth: tokens, custom providers (`useValue`, `useClass`, `useFactory`, `useExisting`), scopes, circular dependencies and `forwardRef`
- DTOs and validation with `ValidationPipe`, class-validator and class-transformer
- Pipes, exception filters, guards, interceptors and middleware, and custom decorators
- The exact order in which all of these run for every request
- Configuration with `@nestjs/config`, including validation of environment variables
- PostgreSQL with Prisma: `PrismaService`, lifecycle hooks and migrations
- A full CRUD donors module with pagination, filtering and sorting
- Global prefixes, API versioning, Swagger/OpenAPI documentation and logging

> **Analogy:** Throughout this chapter, think of a NestJS app as **a hospital**. Each **module** is a department: Blood Bank, Radiology, Pharmacy. Each **controller** is a department's reception desk, where requests arrive and answers leave. **Providers** are the specialists who do the actual work; the receptionist never takes blood herself, she sends the request to the right specialist. The **dependency injection container** is hospital administration: when a new specialist starts, administration makes sure she has the equipment and colleagues she needs, so she never goes looking for them herself. **Middleware** is the main entrance. **Guards** are the security staff at each ward door. **Pipes** are the triage nurse who checks every form is filled in correctly before a doctor sees it. **Interceptors** are the ward clerk who notes the time a patient goes in and comes out. **Exception filters** are the complaints office that turns any problem into a polite, standard letter. We return to this hospital in every section.

## 23.1 The problem NestJS solved

> **The problem it solved:** By the mid-2010s, Node.js was popular for APIs, but Express and its relatives gave almost no structure. Each team invented its own folder layout, wiring and conventions, so large Node codebases became hard to navigate, hard to test and hard to hand over. On the frontend, Angular had already shown that modules, decorators and dependency injection could keep big TypeScript applications organised. **Kamil Myśliwiec** created **NestJS** and first released it in 2017 to bring that architecture to the server: TypeScript-first, modules and dependency injection inspired by Angular, and running on top of a proven HTTP library (Express by default, Fastify optionally) instead of replacing it. NestJS 12 (2026) moved the framework's own packages to ES modules and added Standard Schema validation, while still supporting CommonJS applications.

### What NestJS adds on top of Express

NestJS does not replace Express. When you start a NestJS app with the default platform, an Express app is created inside it, and every request still passes through Express. NestJS adds a layer of architecture above it.

```text
   Your code:   modules · controllers · services · DTOs
                pipes · guards · interceptors · filters
                            │
                            ▼
   NestJS core: DI container, router, request lifecycle
                            │
                            ▼
   HTTP adapter: @nestjs/platform-express (default)
                 or @nestjs/platform-fastify
                            │
                            ▼
   Node.js: node:http, event loop, libuv (Chapter 22)
```

Chapter 22 ended by building each of these ideas by hand. This table connects the two chapters.

| What you wrote in Express (Chapter 22) | The NestJS building block | Section |
|---|---|---|
| A folder per feature with routes, controller, service, repository | **Module** | 23.6 |
| `router.get('/donors/:id', handler)` | **Controller** with `@Get(':id')` | 23.7 |
| `createApp(deps)` passing the repository into the service by hand | **Dependency injection container** | 23.8, 23.9 |
| `validate(schema)` middleware with Zod | **Pipe** (`ValidationPipe`) and **DTO** | 23.10, 23.11 |
| `errorHandler(err, req, res, next)` | **Exception filter** | 23.12 |
| `requireRole('ADMIN')` middleware | **Guard** | 23.13 |
| A `timing` middleware that logs duration | **Interceptor** | 23.14 |
| `app.use(cors())`, `app.use(requestId)` | **Middleware** | 23.15 |
| `loadConfig()` with Zod | **`@nestjs/config`** | 23.18 |

> **Difference:** **library vs framework (inversion of control).** With Express, your code calls the library: you create the app, the router, the service and the repository, and you pass them to each other. With NestJS, the framework calls your code: you describe classes with decorators, and NestJS creates them, connects them and calls their methods when requests arrive. This "don't call us, we'll call you" style is called **inversion of control**, and the dependency injection container is how NestJS does it.

### When NestJS is the right choice

| Situation | Better choice |
|---|---|
| A long-lived product with many features and more than one developer | NestJS |
| An API with authentication, roles, WebSockets, cron jobs and queues | NestJS (official packages for all of them) |
| A tiny webhook receiver, a proxy, or a mock server for the Flutter team | Express or Fastify |
| A Python-first AI service such as ScamShield AI's model endpoint | FastAPI (Chapter 26) |

> **Real-world example:** **NOX** has an `auth` module, a `devices` module, a `groups` module, a `locations` module with a Socket.IO gateway, an `alerts` module, a `commands` module for remote lock and unlock, and a `notifications` module for FCM. Each one is a NestJS module with its own controller and services. When a new developer is asked to "add a battery-level field to device heartbeats", she opens `src/devices/`, finds `devices.controller.ts` and `devices.service.ts`, and knows exactly where the change goes, without asking anyone.

> **In one line:** NestJS is an opinionated TypeScript framework that runs on Express or Fastify and adds modules, dependency injection and a fixed request pipeline, so every backend is organised the same way.

## 23.2 The Nest CLI: creating and generating

The **Nest CLI** (`@nestjs/cli`) creates projects, generates files that follow the conventions, and builds and runs your app.

### Installing the CLI and creating a project

```bash
# Option 1: install the CLI globally (gives you the `nest` command everywhere)
npm install -g @nestjs/cli
nest --version

# Option 2: no global install; npx downloads and runs the latest CLI
npx @nestjs/cli@latest new bloodbridge-api
```

```bash
nest new bloodbridge-api
# ? Which package manager would you ❤️ to use?  npm
# ? Which module format would you like to use?  CommonJS   (NestJS 12 asks this)
cd bloodbridge-api
npm run start:dev          # http://localhost:3000 prints "Hello World!"
```

`nest new` creates the folder, writes a starter app, initialises a Git repository and runs `npm install`. Useful flags:

| Flag | Effect |
|---|---|
| `--package-manager pnpm` (`-p`) | Skip the question and use pnpm (or npm, yarn) |
| `--strict` | Turn on TypeScript's strict flags in `tsconfig.json` (recommended) |
| `--skip-git` (`-g`) | Do not run `git init` |
| `--skip-install` (`-s`) | Write files but do not run `npm install` |
| `--dry-run` (`-d`) | Show what would be created without writing anything |

> **Note:** In NestJS 12, the CLI asks whether you want a **CommonJS** or an **ESM** project. CommonJS projects are generated with Jest and ESLint, ESM projects with Vitest and oxlint. This book uses CommonJS for Chapters 23 and 24, because most existing NestJS codebases and tutorials are CommonJS. An ESM project differs mainly in two ways: `package.json` has `"type": "module"`, and relative imports need a `.js` extension (`import { AppModule } from './app.module.js'`).

### Generating files with `nest generate`

`nest generate` (short: `nest g`) creates a file from a template (a **schematic**), puts it in the right folder, and registers it in the right module.

```bash
nest g module donors              # src/donors/donors.module.ts, added to AppModule imports
nest g controller donors          # donors.controller.ts (+ .spec.ts), added to DonorsModule
nest g service donors             # src/donors/donors.service.ts (+ .spec.ts), added to providers

nest g resource donors            # all of the above + DTOs + entity, in one command
# ? What transport layer do you use?  REST API
# ? Would you like to generate CRUD entry points?  Yes

nest g guard common/guards/api-key --flat --no-spec   # flat = no extra folder; no test file
nest g resource donors --dry-run  # preview the files first
```

| Schematic | Short | Creates |
|---|---|---|
| `module` | `mo` | A module class |
| `controller` | `co` | A controller class |
| `service` | `s` | An injectable service class |
| `resource` | `res` | Module + controller + service + DTOs + entity for one feature |
| `pipe` | `pi` | A pipe |
| `guard` | `gu` | A guard |
| `interceptor` | `itc` | An interceptor |
| `filter` | `f` | An exception filter |
| `middleware` | `mi` | A middleware class |
| `decorator` | `d` | A custom decorator |
| `provider` | `pr` | A plain provider class |
| `class` / `interface` | `cl` / `itf` | A plain class or interface |

`nest g resource donors` produces this:

```text
src/donors/
├── dto/
│   ├── create-donor.dto.ts     # shape of the POST body
│   └── update-donor.dto.ts     # PartialType(CreateDonorDto) for PATCH
├── entities/
│   └── donor.entity.ts         # a donor class (we use Prisma types)
├── donors.controller.ts        # POST, GET, GET/PATCH/DELETE :id
├── donors.controller.spec.ts   # starter unit test
├── donors.module.ts            # registers the controller and service
├── donors.service.ts           # create/findAll/findOne/update/remove stubs
└── donors.service.spec.ts
```

> **Tip:** Always run generators from the project root and use `--dry-run` the first time. Generators edit existing modules (they add imports and providers), so committing before you generate makes it easy to see and undo exactly what changed with `git diff`.

> **In one line:** `nest new` creates a project and `nest g resource <name>` creates a whole feature folder that already follows the conventions and is already registered.

## 23.3 Project structure and configuration files

### The starter project

```text
bloodbridge-api/
├── src/
│   ├── main.ts                 # entry point: creates app, listens
│   ├── app.module.ts           # root module: the top of the module tree
│   ├── app.controller.ts       # sample: GET / returns "Hello World!"
│   ├── app.controller.spec.ts  # unit test for it
│   └── app.service.ts          # sample service used by the controller
├── test/
│   ├── app.e2e-spec.ts         # end-to-end test with supertest (Chapter 24)
│   └── jest-e2e.json           # Jest config for e2e tests
├── dist/                       # compiled JavaScript (created by the build)
├── nest-cli.json               # CLI settings: source root, compiler plugins
├── tsconfig.json               # TypeScript settings
├── tsconfig.build.json         # what to exclude from the production build
├── eslint.config.mjs           # ESLint flat config
├── .prettierrc                 # formatting rules (single quotes...)
└── package.json
```

By the end of this chapter, the project looks like this. Every file is written in the sections that follow.

```text
bloodbridge-api/
├── prisma/
│   ├── schema.prisma           # Donor model and BloodGroup enum (23.19)
│   ├── migrations/             # SQL migrations created by Prisma
│   └── seed.ts                 # sample donors for development
├── prisma.config.ts            # Prisma CLI configuration (23.19)
├── src/
│   ├── main.ts                 # bootstrap: prefix, versioning, pipes, Swagger
│   ├── app.module.ts           # imports Config, Prisma, Donors modules
│   ├── generated/prisma/       # Prisma Client, generated (not edited by hand)
│   ├── config/                 # app.config.ts, env.validation.ts (23.18)
│   ├── prisma/                 # PrismaModule + PrismaService (23.19)
│   ├── common/
│   │   ├── decorators/         # custom decorators (23.16)
│   │   ├── filters/            # exception filters (23.12)
│   │   ├── guards/             # ApiKeyGuard (23.13)
│   │   ├── interceptors/       # logging, timeout (23.14)
│   │   ├── middleware/         # request id (23.15)
│   │   └── pipes/              # custom pipes (23.11)
│   └── donors/                 # the feature module (23.23)
│       ├── dto/
│       ├── donors.controller.ts
│       ├── donors.service.ts
│       └── donors.module.ts
├── .env                        # local secrets (never committed)
├── .env.example                # every variable with a fake value (committed)
└── package.json
```

> **Key idea:** In NestJS, folders follow **features**, not **technical layers**. Everything about donors lives in `src/donors/`; everything about devices lives in `src/devices/`. Code shared by many features goes in `src/common/`. A folder called `controllers/` holding every controller of the app is a sign the project is fighting the framework.

### File naming conventions

| Pattern | Contains | Example |
|---|---|---|
| `<name>.module.ts` | A module class | `donors.module.ts` → `DonorsModule` |
| `<name>.controller.ts` | A controller class | `donors.controller.ts` → `DonorsController` |
| `<name>.service.ts` | A service (provider) | `donors.service.ts` → `DonorsService` |
| `<action>-<name>.dto.ts` | A DTO class | `create-donor.dto.ts` → `CreateDonorDto` |
| `<name>.guard.ts`, `.pipe.ts`, `.interceptor.ts`, `.filter.ts`, `.middleware.ts` | One building block | `api-key.guard.ts` → `ApiKeyGuard` |
| `<name>.spec.ts` | A unit test next to the file it tests | `donors.service.spec.ts` |
| `<name>.e2e-spec.ts` | An end-to-end test in `test/` | `donors.e2e-spec.ts` |

### `package.json` scripts

```json
{
  "scripts": {
    "build": "nest build",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug --watch",
    "start:prod": "node dist/main",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```

| Script | What it does | When you use it |
|---|---|---|
| `start:dev` | Compiles, starts, and restarts on every save | All day while developing |
| `start:debug` | Same, with the Node inspector open for the VS Code debugger | Stepping through a bug |
| `build` | Compiles `src/` to `dist/` with `tsc` | Before deploying, and in CI |
| `start:prod` | Runs the compiled `dist/main.js` with plain Node | In production and Docker |
| `test`, `test:e2e` | Unit and end-to-end tests | Chapter 24 |

The important dependencies the starter installs:

| Package | Role |
|---|---|
| `@nestjs/core` | The DI container, module scanner, router and lifecycle |
| `@nestjs/common` | Decorators (`@Module`, `@Controller`, `@Get`...), pipes, exceptions, `Logger` |
| `@nestjs/platform-express` | The adapter that runs NestJS on Express 5 |
| `reflect-metadata` | Lets decorators store and read type information (section 23.5) |
| `rxjs` | Observables; used inside interceptors (section 23.14) |
| `@nestjs/cli`, `@nestjs/schematics` (dev) | The `nest` command and its generators |
| `@nestjs/testing` (dev) | Builds test modules with mocked providers (Chapter 24) |

### `tsconfig.json`: the fields NestJS depends on

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "target": "ES2023",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noImplicitAny": true,
    "strictBindCallApply": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

| Field | Why it matters in NestJS |
|---|---|
| `experimentalDecorators` | Enables the decorator syntax NestJS uses (`@Module`, `@Get`). Without it, nothing compiles. |
| `emitDecoratorMetadata` | Makes TypeScript record the **types** of constructor parameters. The DI container reads them to know what to inject. Without it, injection silently fails. |
| `module` / `moduleResolution` | `nodenext` follows Node's own rules: CommonJS here because `package.json` has no `"type": "module"` |
| `target` | Which JavaScript version to emit; modern Node runs ES2023 natively |
| `outDir` | Compiled files go to `dist/`; `start:prod` runs `dist/main.js` |
| `sourceMap` | Stack traces point to your `.ts` lines, not the compiled `.js` |
| `incremental` | Re-compiles only changed files, so watch mode restarts faster |
| `strictNullChecks`, `noImplicitAny` | Part of strict mode (Chapter 15); `nest new --strict` turns on more |

> **Warning:** Do not remove `emitDecoratorMetadata` or switch the project to the newer "standard" TypeScript decorators to "modernise" it. NestJS's dependency injection is built on the older decorator implementation plus emitted metadata. Without the metadata, the container does not know that `DonorsService` needs `PrismaService`, and you get errors such as "Nest can't resolve dependencies of the DonorsService (?)".

### `nest-cli.json`

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true,
    "plugins": ["@nestjs/swagger"]
  }
}
```

| Field | Meaning |
|---|---|
| `collection` | Which set of schematics `nest g` uses |
| `sourceRoot` | Where generated files go and where the build starts |
| `compilerOptions.deleteOutDir` | Empty `dist/` before each build, so deleted files do not linger |
| `compilerOptions.plugins` | Compiler plugins; the Swagger plugin (section 23.21) reads your DTO types at build time |

> **Common mistake:** Running `node dist/main.js` after renaming or deleting a file, and seeing old routes still working. Without `deleteOutDir`, the old compiled file is still in `dist/` and a stale import can keep it alive. Keep `deleteOutDir: true`, and if behaviour looks impossible, delete `dist/` and rebuild.

> **In one line:** A NestJS project is organised by feature folders, compiled by `tsc` into `dist/`, and depends on two TypeScript flags, `experimentalDecorators` and `emitDecoratorMetadata`, that make dependency injection possible.

> **Looking ahead:** Compiling a large NestJS project with `tsc` can take many seconds, and that wait repeats on every change. The Nest CLI can already use **SWC**, a TypeScript compiler written in Rust, as its builder, and it is usually much faster. Expect fast native compilers to become the normal choice for development builds, with `tsc` kept for type checking in CI. Microsoft is also rewriting the TypeScript compiler itself in Go, which is likely to make type checking much faster too. What to learn now: the difference between type checking and transpiling, and why NestJS needs a compiler that supports `emitDecoratorMetadata`, because that is what breaks first when you switch tools.

## 23.4 `main.ts`: bootstrapping the application

`main.ts` is the only file Node runs directly. It creates the application from the root module and starts the HTTP server. This is called **bootstrapping**.

```typescript
// src/main.ts (the starter version)
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // 1. Scan AppModule and every module it imports, create all providers,
  //    resolve their dependencies and register every controller route.
  const app = await NestFactory.create(AppModule);

  // 2. Start the HTTP server (Express underneath).
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap(); // `void` tells the linter we deliberately do not await it
```

`NestFactory.create()` does a lot before the first request arrives:

```text
NestFactory.create(AppModule)
   │
   ├─ 1. Read @Module() metadata of AppModule, then of every imported
   │     module, recursively: builds the MODULE GRAPH
   │
   ├─ 2. For every provider, read its constructor parameter types
   │     (emitted metadata) and work out what it depends on
   │
   ├─ 3. Create providers in dependency order:
   │     PrismaService first, then DonorsService, then DonorsController
   │
   ├─ 4. Call onModuleInit() hooks (for example, Prisma connects)
   │
   ├─ 5. Map every controller method to a route:
   │     "Mapped {/api/v1/donors, GET} route"
   │
   └─ 6. Call onApplicationBootstrap() hooks
app.listen(3000)  ──►  the server accepts connections
```

If any step fails, for example a provider cannot be resolved, the app exits before listening, with an error that names the class and the missing dependency. Failing at start-up is far better than failing on the first request in production.

### What you can configure on `app`

The `app` object (an `INestApplication`) is where application-wide settings go. You meet each of these later in the chapter.

```typescript
// src/main.ts (a fuller version; each line is explained in its own section)
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: false,              // print start-up logs immediately (23.22)
  });

  app.setGlobalPrefix('api');                                    // 23.20
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(                                            // 23.10
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();       // run onModuleDestroy on Ctrl+C / SIGTERM (23.9)

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0'); // 0.0.0.0: reachable from phones on the LAN
  Logger.log(`API on http://localhost:${port}/api/v1`, 'Bootstrap');
}
void bootstrap();
```

| Method | Purpose |
|---|---|
| `app.listen(port, host?)` | Start the HTTP server |
| `app.setGlobalPrefix('api')` | Put `/api` in front of every route |
| `app.enableVersioning(...)` | Turn on `/v1`, `/v2` style versions |
| `app.useGlobalPipes(...)` / `useGlobalFilters` / `useGlobalGuards` / `useGlobalInterceptors` | Apply a building block to every route |
| `app.use(fn)` | Add an Express middleware to every request |
| `app.enableCors(options)` | Allow browser apps on other origins (Chapter 24 covers it in depth) |
| `app.enableShutdownHooks()` | Listen for termination signals and run shutdown hooks |
| `app.get(SomeService)` | Fetch any provider from the container, for scripts or set-up code |
| `app.close()` | Stop the server and run shutdown hooks; used in tests |

> **Tip:** Listen on `'0.0.0.0'` during development when you test the Flutter app on a real phone. The default for Express is all interfaces as well, but writing the host explicitly makes the intention clear. The phone then calls `http://<your-laptop-LAN-IP>:3000/api/v1/...`, while the Android emulator uses `http://10.0.2.2:3000` to reach your laptop.

### How `npm run start:dev` works

`nest start --watch` compiles your TypeScript with `tsc` in watch mode, then runs `node dist/main`. When you save a file, it recompiles only what changed (thanks to `incremental`), kills the old Node process and starts a new one. The terminal shows the route map on every start, which is the quickest way to check that a new route exists:

```text
[Nest] 41236  - LOG [NestFactory] Starting Nest application...
[Nest] 41236  - LOG [InstanceLoader] AppModule dependencies initialized
[Nest] 41236  - LOG [RoutesResolver] AppController {/}:
[Nest] 41236  - LOG [RouterExplorer] Mapped {/, GET} route
[Nest] 41236  - LOG [NestApplication] Nest application started
```

> **Common mistake:** Running `npm run start` in production. `nest start` needs the CLI and TypeScript, which are dev dependencies and should not be in a production image. Build once with `npm run build`, then run `node dist/main` (`npm run start:prod`). Chapter 24 builds a Docker image this way.

> **In one line:** `main.ts` calls `NestFactory.create(AppModule)` to build the whole object graph from the root module, applies app-wide settings, and calls `app.listen()`.

## 23.5 Decorators and metadata: how NestJS reads your code

Almost every line of NestJS code has an `@Something()` above it. To use NestJS confidently, you need to know what those are.

### What a decorator is

A **decorator** is a function that TypeScript calls when it defines a class, a method, a property or a parameter. It receives the thing being defined and can record information about it. NestJS decorators mostly **record metadata**: they attach labels to your classes, and NestJS reads the labels later.

```typescript
// A tiny decorator, to see the mechanism (not NestJS code)
import 'reflect-metadata';

function Route(path: string): MethodDecorator {
  // Returns the real decorator; TypeScript calls it once, when the class is defined
  return (target, propertyKey) => {
    Reflect.defineMetadata('route:path', path, target, propertyKey);
  };
}

class DonorsController {
  @Route('/donors')
  findAll() {
    return [];
  }
}

// Later, a "framework" reads the label it never saw being written:
const path = Reflect.getMetadata('route:path', DonorsController.prototype, 'findAll');
console.log(path); // "/donors"
```

NestJS's `@Get('donors')` does essentially this. The decorator stores "GET, path donors" on the method. During bootstrap, the router reads every controller's metadata and registers the routes with Express.

> **Analogy:** Decorators are the labels on hospital files: "Urgent", "Blood Bank", "Needs consent form". The label does not treat anyone. Administration reads the labels and sends each file to the right place. `@Controller('donors')` is a label that says "this class is the reception desk for `/donors`"; `@Injectable()` says "administration may create and hand out this specialist".

### The four kinds of decorator in NestJS

| Kind | Placed on | Examples |
|---|---|---|
| Class decorator | A class | `@Module()`, `@Controller()`, `@Injectable()`, `@Catch()` |
| Method decorator | A method | `@Get()`, `@Post()`, `@HttpCode()`, `@UseGuards()` |
| Parameter decorator | A method or constructor parameter | `@Body()`, `@Param()`, `@Query()`, `@Inject()` |
| Property decorator | A class property | `@IsString()`, `@ApiProperty()` (in DTOs) |

### Emitted type metadata: how DI knows what to inject

With `emitDecoratorMetadata` on, TypeScript writes the **parameter types** of a decorated class's constructor into the compiled JavaScript. Take this service:

```typescript
@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}
}
```

The compiled JavaScript looks roughly like this:

```javascript
DonorsService = __decorate(
  [
    Injectable(),
    __metadata('design:paramtypes', [PrismaService]), // <- the type, kept at runtime
  ],
  DonorsService,
);
```

TypeScript types normally disappear at runtime. This flag keeps the constructor parameter types as real values, and that `design:paramtypes` array is exactly what the DI container reads: "to build `DonorsService`, I first need a `PrismaService`".

> **Common mistake:** Importing a class only as a type, for example `import type { PrismaService } from '../prisma/prisma.service'`, or a lint auto-fix that adds `type` to the import. Type-only imports are erased, so the emitted metadata contains `Object` instead of `PrismaService`, and Nest reports "can't resolve dependencies". Classes you inject must be imported as normal values.

> **Difference:** **TypeScript decorators vs Dart annotations.** Dart annotations such as `@override` or `@JsonSerializable()` (Chapter 18) are passive labels read by the analyser or by code generators at build time. TypeScript decorators are functions that run when the class is defined, at runtime, so NestJS can read their effects while the app is starting. Same `@` symbol, different mechanism.

> **In one line:** NestJS decorators attach metadata to your classes, and `emitDecoratorMetadata` keeps constructor parameter types at runtime so the container knows what to inject.

> **From the past:** In 2014 the Angular team at Google announced **AtScript**, its own extension of TypeScript with annotations, because it wanted labels like these for dependency injection in Angular 2. A separate language would have split the community in two. In early 2015 Google and Microsoft announced that Angular 2 would be written in TypeScript instead, and TypeScript added decorators, which is where the `experimentalDecorators` flag comes from. NestJS later carried the same decorator-and-DI style from Angular to the server. The lesson: the `@Injectable()` you type today exists because two companies chose one shared tool over two competing ones, and that choice is why Angular and NestJS code look so alike.

> **Looking ahead:** The decorators NestJS uses are TypeScript's older, experimental version. JavaScript now has a standard decorators proposal at stage 3, and TypeScript 5.0 added support for it, but the standard version works differently: it has no parameter decorators yet and does not emit constructor types for DI. A separate decorator metadata proposal is also moving forward. Expect NestJS and similar frameworks to move toward the standard slowly, because parameter decorators such as `@Body()` have no direct replacement yet. What to learn now: the idea that a decorator is a function that attaches metadata, which stays true in both versions, and keep `experimentalDecorators` on until NestJS itself says otherwise.

## 23.6 Modules

A **module** is a class with the `@Module()` decorator. It groups the controllers and providers of one feature and declares what the feature needs from other modules and what it offers to them. Every app has exactly one **root module** (`AppModule`), and every other module is reachable from it through `imports`.

```typescript
// src/donors/donors.module.ts
import { Module } from '@nestjs/common';
import { DonorsController } from './donors.controller';
import { DonorsService } from './donors.service';

@Module({
  imports: [],                       // other modules whose EXPORTED providers we need
  controllers: [DonorsController],   // classes that handle HTTP routes for this feature
  providers: [DonorsService],        // classes the container creates for this module
  exports: [DonorsService],          // providers other modules may use if they import us
})
export class DonorsModule {}
```

| Property | Question it answers |
|---|---|
| `imports` | "Which other modules does this feature depend on?" |
| `controllers` | "Which classes receive HTTP requests for this feature?" |
| `providers` | "Which classes does the container create and inject inside this module?" |
| `exports` | "Which of my providers may importing modules inject?" |

```typescript
// src/app.module.ts
import { Module } from '@nestjs/common';
import { DonorsModule } from './donors/donors.module';
import { RequestsModule } from './requests/requests.module';

@Module({
  imports: [DonorsModule, RequestsModule], // the root module pulls in every feature
})
export class AppModule {}
```

### Encapsulation: providers are private by default

A provider listed in a module's `providers` can be injected **only inside that module**. To use it elsewhere, the owning module must **export** it and the other module must **import** the owning module. Both halves are required.

```text
 RequestsModule                         DonorsModule
 ┌──────────────────────────┐   imports ┌──────────────────────────┐
 │ RequestsService          │──────────►│ DonorsService  (exported)│
 │   needs DonorsService ✔  │           │ EligibilityHelper        │
 │   needs EligibilityHelper│ ✘         │   (not exported: private)│
 └──────────────────────────┘           └──────────────────────────┘
```

```typescript
// src/requests/requests.module.ts
import { Module } from '@nestjs/common';
import { DonorsModule } from '../donors/donors.module';
import { RequestsService } from './requests.service';

@Module({
  imports: [DonorsModule],     // gives us DonorsModule's EXPORTED providers
  providers: [RequestsService],
})
export class RequestsModule {}
```

> **Analogy:** A hospital department lends out only the specialists it chooses to. The Blood Bank can "export" its matching specialist so the Emergency department can call her, while its lab technicians stay inside the Blood Bank. Emergency must still be formally connected to the Blood Bank (an import) before it can call anyone there.

> **Common mistake:** Fixing "Nest can't resolve dependencies of the RequestsService (?)" by adding `DonorsService` to the `providers` of `RequestsModule`. That compiles, but it creates a **second, separate** `DonorsService` instance with its own state, and anything that instance depends on must be provided again too. The right fix is to export `DonorsService` from `DonorsModule` and import `DonorsModule` where you need it.

### Shared modules and re-exporting

Modules are singletons too: if five modules import `DonorsModule`, they all share the same `DonorsService` instance. A module can also **re-export** a module it imports, so its importers receive both.

```typescript
// src/common/common.module.ts: one import gives features everything shared
@Module({
  imports: [PrismaModule, ConfigModule],
  providers: [PhoneNumberService],
  exports: [PrismaModule, ConfigModule, PhoneNumberService], // re-export modules too
})
export class CommonModule {}
```

### Global modules

A module marked `@Global()` makes its exported providers available everywhere without being imported, as long as it is imported once (normally in `AppModule`).

```typescript
// src/prisma/prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()                     // every module can inject PrismaService without importing
@Module({
  providers: [PrismaService],
  exports: [PrismaService],   // still required: global modules expose only exports
})
export class PrismaModule {}
```

> **Difference:** **`@Global()` module vs normal module.** A normal module's exports reach only modules that import it, which makes dependencies visible: reading `imports` tells you what a feature uses. A global module reaches every module silently. Use `@Global()` only for true infrastructure that almost every feature needs, such as `PrismaModule` or configuration. Making feature modules global hides the dependency graph and makes features hard to move or test.

### Dynamic modules: `forRoot()` and `forFeature()`

Some modules need options: a database URL, an API key, a list of queues. A **dynamic module** is a module returned from a static method, together with providers built from the options you pass. You have already seen the pattern in other packages: `ConfigModule.forRoot()`, `JwtModule.register()`, `BullModule.forRoot()`.

```typescript
// src/sms/sms.module.ts: a module configured by its importer
import { DynamicModule, Module } from '@nestjs/common';
import { SmsService } from './sms.service';

export interface SmsModuleOptions {
  apiKey: string;
  senderId: string;            // e.g. "BLOODBRIDGE"
}

export const SMS_OPTIONS = Symbol('SMS_OPTIONS'); // injection token (section 23.9)

@Module({})
export class SmsModule {
  static forRoot(options: SmsModuleOptions): DynamicModule {
    return {
      module: SmsModule,
      providers: [
        { provide: SMS_OPTIONS, useValue: options }, // options become a provider
        SmsService,                                  // SmsService injects SMS_OPTIONS
      ],
      exports: [SmsService],
    };
  }
}
```

```typescript
// app.module.ts
imports: [SmsModule.forRoot({ apiKey: 'test-key', senderId: 'BLOODBRIDGE' })],
```

By convention, `forRoot()` configures a module once for the whole app, `forFeature()` adds per-feature settings (for example which queues a feature uses), and `register()` creates a separately configured copy each time it is called. A `forRootAsync()` variant accepts `useFactory` and `inject`, so the options can come from `ConfigService` instead of hard-coded values. Section 23.18 uses `ConfigModule.forRoot()`; Chapter 24 uses `JwtModule.registerAsync()` and `BullModule.forRootAsync()`.

> **Tip:** For your own reusable modules, `ConfigurableModuleBuilder` from `@nestjs/common` generates `forRoot`/`forRootAsync` (or `register`/`registerAsync`) for you, including the async factory support. Write the manual version above once to understand it, then use the builder.

> **In one line:** A module groups one feature's controllers and providers; providers are private unless exported, consumers must import the module, and dynamic modules let importers pass options.

## 23.7 Controllers

A **controller** receives HTTP requests and returns responses. It should be thin: read the input, call a service, return the result. All business rules belong in services.

### Routes from decorators

```typescript
// src/donors/donors.controller.ts (a first version with in-memory data)
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';

@Controller('donors')                // every route below starts with /donors
export class DonorsController {
  @Get()                             // GET /donors
  findAll() {
    return [{ id: '1', fullName: 'Ayesha Khan', bloodGroup: 'O_NEG' }];
  }

  @Get(':id')                        // GET /donors/42  ->  id === '42' (a string)
  findOne(@Param('id') id: string) {
    return { id };
  }

  @Post()                            // POST /donors  ->  201 Created by default
  create(@Body() body: unknown) {
    return body;
  }

  @Patch(':id')                      // PATCH /donors/42  ->  200 OK
  update(@Param('id') id: string, @Body() body: unknown) {
    return { id, ...(body as object) };
  }

  @Delete(':id')
  @HttpCode(204)                     // 204 No Content instead of the default 200
  remove(@Param('id') id: string) {
    // returning nothing sends an empty 204 response
  }
}
```

| Decorator | HTTP method |
|---|---|
| `@Get()` | GET: read |
| `@Post()` | POST: create, or trigger an action |
| `@Put()` | PUT: replace a whole resource |
| `@Patch()` | PATCH: change some fields |
| `@Delete()` | DELETE: remove |
| `@Head()`, `@Options()` | HEAD, OPTIONS |
| `@All()` | Every method on that path |

### Reading the request

| Decorator | Gives you | Example request | Value |
|---|---|---|---|
| `@Param('id')` | One route parameter | `GET /donors/42` | `'42'` |
| `@Param()` | All route parameters | `GET /cities/lahore/donors/42` | `{ city: 'lahore', id: '42' }` |
| `@Query('city')` | One query value | `GET /donors?city=Lahore` | `'Lahore'` |
| `@Query()` | The whole query object | `GET /donors?city=Lahore&page=2` | `{ city: 'Lahore', page: '2' }` |
| `@Body()` | The parsed JSON body | `POST /donors` | `{ fullName: ... }` |
| `@Body('fullName')` | One body field | | `'Ayesha Khan'` |
| `@Headers('x-client')` | One header (lower-case name) | `X-Client: mobile` | `'mobile'` |
| `@Ip()` | The client IP | | `'::1'` |
| `@Req()` | The raw Express request | | `Request` object |
| `@Res()` | The raw Express response | | `Response` object |

> **Common mistake:** Expecting `@Param('id')` or `@Query('page')` to be a number because you typed it `id: number`. TypeScript types do not convert anything at runtime: everything in a URL is a **string**, so `page + 1` gives `'21'`, not `3`. Convert with a pipe: `@Param('id', ParseIntPipe) id: number`, or with `ValidationPipe({ transform: true })` and DTOs (sections 23.10 and 23.11).

### Responses: what Nest does with your return value

| You return | Nest sends |
|---|---|
| An object or array | JSON with `Content-Type: application/json` |
| A string | The string as text (`text/html`) |
| `undefined` / nothing | An empty body |
| A Promise (an `async` method) | Waits for it, then sends the resolved value |
| An RxJS Observable | Subscribes and sends the last emitted value |
| A thrown `HttpException` | The matching error status and JSON body (section 23.12) |

The default status is **201** for `@Post()` and **200** for everything else. Change it with `@HttpCode()`, set headers with `@Header()`, and redirect with `@Redirect()`:

```typescript
import { Controller, Get, Header, HttpCode, HttpStatus, Post, Redirect } from '@nestjs/common';

@Controller('reports')
export class ReportsController {
  @Post('rebuild')
  @HttpCode(HttpStatus.ACCEPTED)            // 202: "accepted, will be done later"
  rebuild() {
    return { queued: true };
  }

  @Get('latest.csv')
  @Header('Content-Type', 'text/csv')
  @Header('Cache-Control', 'no-store')
  latestCsv() {
    return 'bloodGroup,count\nO_NEG,12\n';
  }

  @Get('docs')
  @Redirect('https://bloodbridge.pk/help', 302)
  docs() {}
}
```

### Async controllers

Database calls return Promises, so most handlers are `async`. Nest awaits them, and if the Promise rejects, the error goes to the exception filters (section 23.12). You never need the `try/catch` plus `next(err)` dance from Express 4.

```typescript
@Get(':id')
async findOne(@Param('id') id: string) {
  return this.donorsService.findOne(id); // a rejected Promise becomes an error response
}
```

### The library-specific response object

You can inject the Express response with `@Res()`, but then **you** must send the response yourself, and Nest's interceptors and automatic serialisation no longer apply to that route.

```typescript
import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';

@Controller('files')
export class FilesController {
  // DON'T (usually): standard handling is switched off; forgetting res.json() hangs the request
  @Get('raw')
  raw(@Res() res: Response) {
    res.status(200).json({ ok: true });
  }

  // DO: passthrough keeps Nest's handling, and lets you set a cookie or header
  @Get('with-cookie')
  withCookie(@Res({ passthrough: true }) res: Response) {
    res.cookie('seen', '1', { httpOnly: true });
    return { ok: true };             // Nest still serialises and sends this
  }
}
```

> **Difference:** **standard mode vs library-specific mode.** In standard mode you `return` values and Nest sends them, so interceptors, `@HttpCode()` and serialisation all work, and the code stays portable to Fastify. In library-specific mode (`@Res()` without `passthrough`) you write Express code yourself. Use `@Res({ passthrough: true })` when you only need to set cookies or headers, and full `@Res()` only for special cases such as streaming a file manually.

### Route order and specific paths

Within one controller, Nest registers routes in the order they appear. A parameter route such as `:id` matches any single segment, so a fixed path declared after it is never reached.

```typescript
@Controller('donors')
export class DonorsController {
  @Get('eligible')        // declare fixed paths FIRST
  eligible() { /* ... */ }

  @Get(':id')             // otherwise GET /donors/eligible would arrive here with id 'eligible'
  findOne(@Param('id') id: string) { /* ... */ }
}
```

> **Note:** NestJS 12 can detect shadowed and duplicate routes at start-up, controlled by the `routeConflictPolicy` application option. Ordering routes correctly is still the habit to build, because it also keeps the controller readable.

> **In one line:** A controller maps HTTP methods and paths to methods with decorators, reads input with `@Param`, `@Query`, `@Body` and `@Headers`, and returns values that Nest turns into responses.

## 23.8 Providers and services

A **provider** is anything the DI container can create and inject. The most common provider is a **service**: a class marked `@Injectable()` that holds business logic.

```typescript
// src/donors/donors.service.ts (still in memory; Prisma arrives in section 23.19)
import { Injectable, NotFoundException } from '@nestjs/common';

export interface Donor {
  id: string;
  fullName: string;
  bloodGroup: string;
  city: string;
  lastDonationAt: Date | null;
}

@Injectable() // "the container may create this class and inject things into it"
export class DonorsService {
  private readonly donors: Donor[] = [];
  private nextId = 1;

  create(input: Omit<Donor, 'id' | 'lastDonationAt'>): Donor {
    const donor: Donor = { id: String(this.nextId++), lastDonationAt: null, ...input };
    this.donors.push(donor);
    return donor;
  }

  findAll(): Donor[] {
    return this.donors;
  }

  findOne(id: string): Donor {
    const donor = this.donors.find((d) => d.id === id);
    if (!donor) throw new NotFoundException(`Donor ${id} not found`); // becomes a 404
    return donor;
  }

  // A BloodBridge business rule lives in the service, not in the controller
  isEligible(donor: Donor, today = new Date()): boolean {
    if (!donor.lastDonationAt) return true;
    const days = (today.getTime() - donor.lastDonationAt.getTime()) / 86_400_000;
    return days >= 90;                   // 90-day cooldown between donations
  }
}
```

```typescript
// src/donors/donors.controller.ts: the service arrives through the constructor
import { Controller, Get, Param } from '@nestjs/common';
import { DonorsService } from './donors.service';

@Controller('donors')
export class DonorsController {
  // "private readonly" is a TypeScript parameter property (Chapter 15):
  // it declares the field and assigns it in one step
  constructor(private readonly donorsService: DonorsService) {}

  @Get()
  findAll() {
    return this.donorsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.donorsService.findOne(id);
  }
}
```

The controller never writes `new DonorsService()`. It declares that it needs one, and the container supplies it. Because the default scope is **singleton**, the same `DonorsService` instance serves every request, which is why the in-memory array above survives between requests (and also why storing per-request data in a service field is a bug; see section 23.9).

> **Difference:** **controller vs service.** The controller knows about HTTP: paths, status codes, headers, query strings. The service knows about the business: donors, cooldowns, matching. A good test is to ask "could this method be called from a cron job or a WebSocket gateway as well?" If yes, it belongs in a service, because neither a cron job nor a gateway has an HTTP request.

> **Common mistake:** Putting Prisma queries and business rules directly in controllers because "it's only a few lines". Soon the same logic is needed by the Socket.IO gateway in NOX or a scheduled job, and it gets copied. Keep controllers to "read input, call service, return result".

> **In one line:** A provider is a class the container creates and injects; services hold business logic, and controllers receive them through their constructors instead of creating them.

## 23.9 Dependency injection in depth

**Dependency injection** (DI) means a class receives the objects it depends on from outside instead of creating them. The **DI container** (also called the **injector**) is the part of NestJS that creates every provider, works out the order, and passes each one its dependencies.

> **The problem it solved:** When classes create their own dependencies (`this.prisma = new PrismaClient()` inside every service), you get many database pools, hidden coupling and code you cannot test without a real database. Dependency injection was popularised in the Java world in the early 2000s (the Spring framework) and later came to the frontend with Angular. Chapter 22 did it **by hand** with `createApp(deps)`. NestJS automates the same idea: you only **declare** what each class needs, and the container wires the whole graph.

### How the container resolves a graph

```text
DonorsController(donorsService: DonorsService)
        ▲
        │ needs
DonorsService(prisma: PrismaService, clock: Clock)
        ▲                     ▲
        │ needs               │ needs
PrismaService(config)    CLOCK token  ──►  { now: () => new Date() }
        ▲
        │ needs
ConfigService

Creation order:  ConfigService → PrismaService → CLOCK
                 → DonorsService → DonorsController
```

For each provider, the container looks up a **token** (a key), finds the **recipe** registered for that token, creates the instance once, caches it, and injects the cached instance everywhere that token is requested.

### Tokens and the short form

When you write `providers: [DonorsService]`, that is shorthand for:

```typescript
providers: [{ provide: DonorsService, useClass: DonorsService }],
//            └─ token ─┘              └─ recipe ─┘
```

A token can be a **class**, a **string** or a **symbol**. Class tokens work automatically through the constructor type. String and symbol tokens need `@Inject(TOKEN)`, because there is no class type for the container to read.

### Custom providers

| Recipe | Gives the container | Typical use |
|---|---|---|
| `useClass` | A class to instantiate | Swap implementations: a real or a fake geocoder |
| `useValue` | A ready-made value | Constants, configuration objects, mocks in tests |
| `useFactory` | A function that returns the value (may be `async`) | Build a client from configuration |
| `useExisting` | Another token to alias | Two names for one instance |

#### `useValue`: a clock you can control

The 90-day cooldown depends on "today". If the service calls `new Date()` directly, a test cannot check what happens on day 89 and day 90. Inject a clock instead.

```typescript
// src/common/clock.ts
export interface Clock {
  now(): Date;
}
export const CLOCK = Symbol('CLOCK'); // a symbol token cannot collide with any other name
```

```typescript
// src/donors/donors.module.ts
import { CLOCK } from '../common/clock';

@Module({
  controllers: [DonorsController],
  providers: [
    DonorsService,
    { provide: CLOCK, useValue: { now: () => new Date() } }, // the real clock
  ],
})
export class DonorsModule {}
```

```typescript
// src/donors/donors.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock'; // `type` is fine for an interface

@Injectable()
export class DonorsService {
  constructor(@Inject(CLOCK) private readonly clock: Clock) {} // token, not a class

  isEligible(lastDonationAt: Date | null): boolean {
    if (!lastDonationAt) return true;
    const days = (this.clock.now().getTime() - lastDonationAt.getTime()) / 86_400_000;
    return days >= 90;
  }
}
```

A test provides `{ provide: CLOCK, useValue: { now: () => new Date('2026-03-01') } }` and checks the rule on exact dates. Chapter 24 shows how to override providers in tests.

> **Note:** An interface cannot be a token, because interfaces disappear at runtime. That is why `Clock` needs the `CLOCK` symbol and `@Inject(CLOCK)`. It is also the one case where `import type` is safe: the injected token is the symbol `CLOCK`, not the `Clock` type.

#### `useClass`: choose an implementation

Pillpoint shows pharmacies on Google Maps and needs to turn addresses into coordinates. In development and tests you do not want to pay for (or wait for) the real Google API.

```typescript
// src/geo/geocoder.ts
export abstract class Geocoder {           // an abstract class CAN be a token
  abstract geocode(address: string): Promise<{ lat: number; lng: number }>;
}

// src/geo/google-geocoder.ts
@Injectable()
export class GoogleGeocoder extends Geocoder {
  async geocode(address: string) {
    // real HTTP call to the Google Geocoding API (Chapter 17 shows the Maps setup)
    return { lat: 31.5204, lng: 74.3587 };
  }
}

// src/geo/fake-geocoder.ts
@Injectable()
export class FakeGeocoder extends Geocoder {
  async geocode() {
    return { lat: 31.5204, lng: 74.3587 };  // always Lahore, instantly, for free
  }
}
```

```typescript
// src/geo/geo.module.ts
@Module({
  providers: [
    {
      provide: Geocoder,                    // consumers ask for the abstract class
      useClass: process.env.NODE_ENV === 'production' ? GoogleGeocoder : FakeGeocoder,
    },
  ],
  exports: [Geocoder],
})
export class GeoModule {}

// Any consumer: no @Inject needed, the abstract class is the token
constructor(private readonly geocoder: Geocoder) {}
```

> **Tip:** An **abstract class** is the neatest token for "an interface with several implementations". It exists at runtime (so it works as a class token without `@Inject`), and TypeScript still checks that every implementation has the right methods.

#### `useFactory`: build something from configuration

A factory is a function. `inject` lists the tokens whose instances are passed to it as arguments, in order. The factory may be `async`; the container waits for it before creating anything that depends on it.

```typescript
// src/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const SMS_CLIENT = 'SMS_CLIENT'; // a string token also works; symbols are safer

@Module({
  providers: [
    {
      provide: SMS_CLIENT,
      inject: [ConfigService],                       // passed to useFactory in this order
      useFactory: async (config: ConfigService) => {
        const apiKey = config.getOrThrow<string>('SMS_API_KEY');
        const client = new SmsGatewayClient(apiKey); // any third-party SDK client
        await client.ping();                         // async work is allowed
        return client;
      },
    },
  ],
  exports: [SMS_CLIENT],
})
export class NotificationsModule {}

// Consumer
constructor(@Inject(SMS_CLIENT) private readonly sms: SmsGatewayClient) {}
```

Here `SmsGatewayClient` stands for whatever SMS provider SDK you use. The pattern is the same for an OpenAI client, a Firebase Admin app or an S3 client.

#### `useExisting`: an alias

```typescript
providers: [
  GoogleGeocoder,
  { provide: 'MAPS_GEOCODER', useExisting: GoogleGeocoder }, // same instance, second name
],
```

#### Optional dependencies

```typescript
import { Inject, Injectable, Optional } from '@nestjs/common';

@Injectable()
export class AlertsService {
  constructor(
    @Optional() @Inject(SMS_CLIENT) private readonly sms?: SmsGatewayClient,
  ) {}

  async notify(phone: string, text: string) {
    if (!this.sms) return;  // no SMS provider configured: skip instead of crashing
    await this.sms.send(phone, text);
  }
}
```

> **Difference:** **`useClass` vs `useValue` vs `useFactory`.** `useClass` hands the container a class and lets it construct the instance and inject that class's own dependencies. `useValue` hands over a finished object: nothing is constructed or injected. `useFactory` hands over a function, so you control construction yourself, can read configuration, and can await asynchronous set-up. Choose `useClass` to swap implementations, `useValue` for constants and test doubles, `useFactory` for clients built from config.

### Injection scopes

Every provider has a **scope** that decides how long an instance lives.

| Scope | Instances | Use for |
|---|---|---|
| `Scope.DEFAULT` (singleton) | One for the whole app, created at start-up | Almost everything: services, repositories, clients |
| `Scope.REQUEST` | A new instance for **each incoming request** | Per-request data, such as a tenant id read from a header |
| `Scope.TRANSIENT` | A new instance for **each consumer** that injects it | Helpers that must not be shared, such as a logger with a per-class context |

```typescript
import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';

@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
  constructor(@Inject(REQUEST) private readonly req: Request) {}

  get pharmacyId(): string | undefined {
    return this.req.header('x-pharmacy-id'); // different for every request
  }
}
```

> **Warning:** Request scope **bubbles up** the injection chain. If `DonorsController` depends on `DonorsService`, which depends on a request-scoped `TenantContext`, then `DonorsService` and `DonorsController` also become request-scoped: three new objects are built for every request. That costs memory and time under load. Keep almost everything singleton, and pass per-request values (such as the current user) as **method arguments**, as Chapter 24's `@CurrentUser()` decorator does.

> **Common mistake:** Storing per-request data in a singleton's field, for example `this.currentUserId = userId` in a service and reading it a few lines later. Two requests that overlap (and with Node's event loop they always can, during any `await`) overwrite each other's value, so one user can see another user's data. Pass such values as parameters.

### Circular dependencies and `forwardRef`

A **circular dependency** happens when A needs B and B needs A. In BloodBridge, `DonorsService` may call `RequestsService` to list a donor's open requests, while `RequestsService` calls `DonorsService` to find matching donors.

```text
DonorsService ──needs──► RequestsService
      ▲                         │
      └─────────needs───────────┘
To create either one, the container must first create the other: impossible.
```

Nest reports "A circular dependency between modules" or shows `undefined` at an index in "can't resolve dependencies". `forwardRef()` tells the container "resolve this one lazily, once both exist". It is needed on **both** sides, and for modules that import each other as well.

```typescript
// donors.service.ts
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { RequestsService } from '../requests/requests.service';

@Injectable()
export class DonorsService {
  constructor(
    @Inject(forwardRef(() => RequestsService))
    private readonly requests: RequestsService,
  ) {}
}

// requests.service.ts
@Injectable()
export class RequestsService {
  constructor(
    @Inject(forwardRef(() => DonorsService))
    private readonly donors: DonorsService,
  ) {}
}

// donors.module.ts and requests.module.ts, when the MODULES import each other
@Module({ imports: [forwardRef(() => RequestsModule)], /* ... */ })
export class DonorsModule {}
```

> **Key idea:** `forwardRef` is a workaround, not a design. A cycle usually means two classes share a responsibility that belongs in a third. Extract the shared logic into a new provider, for example `DonorMatchingService`, that both modules import. Then the graph is a tree again and `forwardRef` disappears.

> **Common mistake:** Getting "circular dependency" errors without any real cycle, caused by **barrel files** (`index.ts` files that re-export everything in a folder). `import { DonorsService } from '../donors'` may load the whole folder, including a file that imports back from yours, so one of the classes is still `undefined` when its decorator metadata is recorded. Import directly from the file (`'../donors/donors.service'`) in NestJS projects.

### Getting providers dynamically: `ModuleRef`

Occasionally you need to look a provider up at runtime instead of injecting it, for example to pick a strategy by name.

```typescript
import { Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

@Injectable()
export class ExportService {
  constructor(private readonly moduleRef: ModuleRef) {}

  getExporter(format: 'csv' | 'pdf') {
    const token = format === 'csv' ? CsvExporter : PdfExporter;
    return this.moduleRef.get(token, { strict: false }); // search the whole app
  }
}
```

`moduleRef.get()` returns singleton instances. For request-scoped or transient providers, use `await moduleRef.resolve(token)` instead. Constructor injection is still the default; reach for `ModuleRef` only when the choice really depends on runtime data.

### Lifecycle hooks

Providers, controllers and modules can implement **lifecycle hooks**: methods Nest calls at fixed moments.

| Hook (interface) | Called when | Typical use |
|---|---|---|
| `onModuleInit()` (`OnModuleInit`) | After the module's providers are created | Connect to the database, warm a cache |
| `onApplicationBootstrap()` (`OnApplicationBootstrap`) | After all modules are initialised, before listening | Start background listeners |
| `onModuleDestroy()` (`OnModuleDestroy`) | When shutdown starts | Close connections |
| `beforeApplicationShutdown(signal)` | After all `onModuleDestroy` hooks | Wait for in-flight work |
| `onApplicationShutdown(signal)` | After connections are closed | Final clean-up, log the signal |

```typescript
import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';

@Injectable()
export class DeviceHeartbeatMonitor implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DeviceHeartbeatMonitor.name);
  private timer?: NodeJS.Timeout;

  onModuleInit() {
    // NOX: every 30 s, mark devices that have not reported as "offline"
    this.timer = setInterval(() => this.logger.debug('checking heartbeats'), 30_000);
  }

  onApplicationShutdown(signal?: string) {
    clearInterval(this.timer);                       // let the process exit cleanly
    this.logger.log(`stopped (${signal ?? 'close'})`);
  }
}
```

> **Warning:** The three shutdown hooks run only if you call `app.enableShutdownHooks()` in `main.ts`, or call `app.close()` yourself. Without it, a SIGTERM from Docker or Railway kills the process with open database connections. Chapter 24 (section 24.16) builds a full graceful shutdown on top of these hooks.

> **In one line:** The DI container maps tokens to recipes (`useClass`, `useValue`, `useFactory`, `useExisting`), builds each provider once by default, and injects it wherever its token is requested; keep providers singleton, avoid cycles, and use lifecycle hooks for start-up and clean-up.

## 23.10 DTOs and validation with `ValidationPipe`

A **DTO** (data transfer object) is a class that describes the shape of data crossing the API boundary: what a client may send in a body or a query string. In NestJS, a DTO is a plain class whose properties carry **validation decorators** from the `class-validator` library. A global **`ValidationPipe`** checks every incoming body, query and parameter against its DTO before your handler runs.

> **The problem it solved:** Every value from a client is untrusted: a missing field, a number sent as text, an extra `isAdmin: true`, a 5 MB name. Without central validation, every handler re-checks fields by hand (or forgets to). **class-validator** and **class-transformer** are independent open-source libraries that NestJS adopted early: the first validates class instances using decorators, the second turns plain JSON objects into class instances. NestJS's `ValidationPipe` combines them, so a DTO class is both the TypeScript type and the runtime validation rule, defined once.

```bash
npm install class-validator class-transformer
```

### A first DTO

```typescript
// src/donors/dto/create-donor.dto.ts (first version; section 23.23 uses the Prisma enum)
import {
  IsIn, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, Matches, MaxLength,
} from 'class-validator';

export const BLOOD_GROUPS = [
  'A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG',
] as const;
export type BloodGroupCode = (typeof BLOOD_GROUPS)[number];

export class CreateDonorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)                      // stops absurdly long input early
  fullName!: string;                   // `!`: assigned by class-transformer, not a constructor

  @IsIn(BLOOD_GROUPS)
  bloodGroup!: BloodGroupCode;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsOptional()                        // may be missing; if present, must match
  @Matches(/^\+92\d{10}$/, { message: 'phone must look like +923001234567' })
  phone?: string;

  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
```

```typescript
// src/donors/donors.controller.ts
@Post()
create(@Body() dto: CreateDonorDto) {   // the TYPE tells ValidationPipe which class to use
  return this.donorsService.create(dto);
}
```

```typescript
// src/main.ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,              // strip properties that have no decorator
    forbidNonWhitelisted: true,   // ...or rather, reject the request if any are present
    transform: true,              // turn plain JSON into DTO instances; convert types
  }),
);
```

Send a bad request and you get a `400` with every problem listed:

```bash
curl -s -X POST http://localhost:3000/api/v1/donors \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"","bloodGroup":"O-","city":"Lahore","isAdmin":true}'
```

```json
{
  "message": [
    "property isAdmin should not exist",
    "fullName should not be empty",
    "bloodGroup must be one of the following values: A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

### How `ValidationPipe` works, step by step

```text
JSON body {"fullName":"Ayesha","bloodGroup":"O_NEG","city":"Lahore"}
      │
      ▼ 1. Read the parameter's metatype from metadata: CreateDonorDto
      ▼ 2. class-transformer: plainToInstance(CreateDonorDto, body)
      │      -> a real CreateDonorDto object (types converted if asked)
      ▼ 3. class-validator: validate(instance, { whitelist, ... })
      │      -> list of errors, one per failed decorator
      ▼ 4a. errors?  -> throw BadRequestException(messages)  -> 400
      ▼ 4b. none     -> pass the instance (transform: true) to the handler
```

### The options that matter

| Option | Effect | Recommendation |
|---|---|---|
| `whitelist` | Removes properties without any validation decorator | Always `true` |
| `forbidNonWhitelisted` | Rejects the request instead of silently removing them | `true` for APIs: clients learn about typos |
| `transform` | Handler receives a DTO instance; primitive params converted to their declared types | `true` |
| `transformOptions: { enableImplicitConversion: true }` | Converts query strings to `number` or `boolean` using the TypeScript type | Convenient, but see the boolean trap below |
| `stopAtFirstError` | Only the first error per property | Optional |
| `disableErrorMessages` | Hides details from responses | Usually `false`: clients need to know what to fix |
| `errorHttpStatusCode` | Status for validation errors | `400` (default) or `422` |
| `exceptionFactory` | Builds your own error object from the raw errors | For a custom error format |

> **Warning:** Without `whitelist`, a client can send fields you never intended to accept, and if your service passes the DTO straight to `prisma.donor.create({ data: dto })`, those fields reach the database. This is called **mass assignment**: for example a user sending `"role": "ADMIN"` to a profile endpoint. `whitelist` plus `forbidNonWhitelisted` closes it for every route at once, which is why Chapter 24's ownership checks rely on it.

### Commonly used validators

| Decorator | Checks |
|---|---|
| `@IsString()`, `@IsInt()`, `@IsNumber()`, `@IsBoolean()`, `@IsDate()` | The type |
| `@IsNotEmpty()`, `@IsDefined()` | Present and not empty / not `undefined` |
| `@IsOptional()` | Skip all other checks if the value is `null` or `undefined` |
| `@MinLength(n)`, `@MaxLength(n)`, `@Length(a, b)` | String length |
| `@Min(n)`, `@Max(n)`, `@IsPositive()` | Number range |
| `@IsEmail()`, `@IsUrl()`, `@IsUUID()`, `@IsPhoneNumber('PK')` | Formats |
| `@IsEnum(Enum)`, `@IsIn(list)` | One of allowed values |
| `@Matches(regex)` | A regular expression |
| `@IsLatitude()`, `@IsLongitude()` | Coordinates |
| `@IsISO8601()` / `@IsDateString()` | A date string such as `2026-11-07` |
| `@IsArray()`, `@ArrayMaxSize(n)`, `@IsString({ each: true })` | Arrays and their items |
| `@ValidateNested()` with `@Type(() => Cls)` | Nested objects |

### Nested objects

```typescript
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, ValidateNested } from 'class-validator';

export class EmergencyContactDto {
  @IsString() @IsNotEmpty() name!: string;
  @Matches(/^\+92\d{10}$/) phone!: string;
}

export class CreateDonorWithContactDto extends CreateDonorDto {
  @ValidateNested()                     // validate the inner object too
  @Type(() => EmergencyContactDto)      // tell class-transformer which class to build
  emergencyContact!: EmergencyContactDto;
}
```

> **Common mistake:** Using `@ValidateNested()` without `@Type()`. class-transformer then leaves the nested value as a plain object, class-validator finds no decorators on it, and **everything inside passes**. Nested validation needs both decorators.

### Mapped types: deriving DTOs from DTOs

An update usually accepts the same fields as a create, all optional. Instead of copying the class, derive it.

```typescript
// src/donors/dto/update-donor.dto.ts
import { OmitType, PartialType } from '@nestjs/swagger'; // also in @nestjs/mapped-types
import { CreateDonorDto } from './create-donor.dto';

// Every field of CreateDonorDto, all optional, validators kept
export class UpdateDonorDto extends PartialType(CreateDonorDto) {}

// Other helpers:
export class PublicDonorDto extends OmitType(CreateDonorDto, ['phone'] as const) {}
// PickType(Dto, ['a', 'b']), IntersectionType(DtoA, DtoB) also exist
```

> **Difference:** **`@nestjs/mapped-types` vs `@nestjs/swagger` mapped types.** Both provide `PartialType`, `PickType`, `OmitType` and `IntersectionType` with validators preserved. The versions in `@nestjs/swagger` also copy the Swagger documentation metadata. If the project uses Swagger (section 23.21), import from `@nestjs/swagger`, otherwise the derived DTO appears empty in the docs.

### Query DTOs and the type-conversion traps

Query strings arrive as strings. A query DTO converts and validates them.

```typescript
// src/common/dto/pagination-query.dto.ts
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)          // '2' -> 2 before validation
  @IsInt()
  @Min(1)
  page: number = 1;            // default when missing

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)                    // never let a client ask for a million rows
  limit: number = 20;
}
```

> **Common mistake:** Converting a boolean query with `@Type(() => Boolean)` or implicit conversion. In JavaScript, `Boolean('false')` is `true`, because any non-empty string is truthy, so `?available=false` becomes `true`. Convert explicitly: `@Transform(({ value }) => value === true || value === 'true')` followed by `@IsBoolean()`. Section 23.23 does this.

> **Note:** NestJS 12 also supports **Standard Schema** libraries such as Zod directly: `@Body({ schema: createDonorSchema })` together with a globally registered `StandardSchemaValidationPipe`. The schema option does nothing unless that pipe is registered. It is a good fit when the same Zod schema is shared with a Next.js form (Chapter 17). class-validator DTOs remain the documented default and are what Chapter 24 and most codebases use, and the two approaches can be mixed in one app.

> **In one line:** A DTO class with class-validator decorators is both the type and the rule for client input, and a global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted` and `transform` enforces it on every route.

> **From the past:** In March 2012 a developer named Egor Homakov showed that GitHub, a Ruby on Rails app, was open to **mass assignment**. Rails copied every field in a request into the database model unless developers listed the allowed fields, and many forgot. He used the hole to add his own SSH key to the official Rails organisation on GitHub and pushed a commit to the Rails repository to prove the point. GitHub fixed it quickly, and Rails later made "strong parameters" the standard, so allowed fields must be listed explicitly. That is the same idea as `whitelist` and `forbidNonWhitelisted` in `ValidationPipe`: accept only the fields you declared, and reject the rest.

## 23.11 Pipes

A **pipe** is a class that receives one handler argument before the handler runs and either **transforms** it (returns a new value) or **validates** it (throws an exception). `ValidationPipe` is one pipe; NestJS ships several more.

### Built-in pipes

| Pipe | Input → output | Fails with |
|---|---|---|
| `ValidationPipe` | Plain object → validated DTO instance | 400 with messages |
| `ParseIntPipe` | `'42'` → `42` | 400 "numeric string is expected" |
| `ParseFloatPipe` | `'31.52'` → `31.52` | 400 |
| `ParseBoolPipe` | `'true'`/`'false'` → `true`/`false` | 400 |
| `ParseUUIDPipe` | Checks a UUID string | 400 "uuid is expected" |
| `ParseEnumPipe` | Checks the value is in an enum | 400 |
| `ParseArrayPipe` | `'a,b,c'` → `['a','b','c']` (with `separator`) | 400 |
| `ParseDatePipe` | A date string → `Date` | 400 |
| `DefaultValuePipe` | `undefined` → a default value | never |
| `ParseFilePipe` | Validates uploaded files (Chapter 24) | 400 or 422 |

```typescript
import {
  Controller, DefaultValuePipe, Get, Param, ParseEnumPipe, ParseIntPipe, ParseUUIDPipe, Query,
} from '@nestjs/common';

enum SortOrder { asc = 'asc', desc = 'desc' }

@Controller('donors')
export class DonorsController {
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {     // rejects /donors/abc with 400
    return { id };
  }

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, // runs left to right
    @Query('order', new DefaultValuePipe('asc'), new ParseEnumPipe(SortOrder)) order: SortOrder,
  ) {
    return { page, order };
  }
}
```

> **Tip:** Pass a pipe **class** (`ParseIntPipe`) when it needs no options, so Nest creates it and can inject its dependencies. Pass an **instance** (`new ParseIntPipe({ errorHttpStatusCode: 422 })`) when you need options.

### Writing a custom pipe

Donors type phone numbers in many ways: `0300-1234567`, `03001234567`, `+92 300 1234567`. A pipe can normalise them all to one form, so the service and the database only ever see `+923001234567`.

```typescript
// src/common/pipes/pk-phone.pipe.ts
import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class PkPhonePipe implements PipeTransform<unknown, string> {
  transform(value: unknown, metadata: ArgumentMetadata): string {
    // metadata.type is 'body' | 'query' | 'param' | 'custom'; metadata.data is the key name
    if (typeof value !== 'string') {
      throw new BadRequestException(`${metadata.data ?? 'value'} must be a string`);
    }
    const digits = value.replace(/[\s-]/g, '');            // drop spaces and dashes
    const normalised = digits.startsWith('0') ? `+92${digits.slice(1)}` : digits;
    if (!/^\+92\d{10}$/.test(normalised)) {
      throw new BadRequestException('Enter a Pakistani mobile number, e.g. 0300-1234567');
    }
    return normalised;                                      // the handler gets this value
  }
}
```

```typescript
@Get('by-phone/:phone')
findByPhone(@Param('phone', PkPhonePipe) phone: string) {
  return this.donorsService.findByPhone(phone);  // always "+923001234567" form
}
```

### Where pipes can be bound

| Level | How | Applies to |
|---|---|---|
| Parameter | `@Param('id', ParseUUIDPipe)` | One argument |
| Method | `@UsePipes(new ValidationPipe())` above a handler | Every argument of that handler |
| Controller | `@UsePipes(...)` above the class | Every handler in the controller |
| Global | `app.useGlobalPipes(...)` or the `APP_PIPE` provider | Every route in the app |

Global pipes run first, then controller, method and parameter pipes. Section 23.17 explains the difference between `useGlobalPipes` and `APP_PIPE`.

> **Difference:** **transformation vs validation in a pipe.** Both happen in `transform()`. Validation means "return the value unchanged, or throw". Transformation means "return a different value", such as a number instead of a string or a normalised phone. Many pipes do both, like `ParseIntPipe` and the phone pipe above.

> **In one line:** A pipe validates or converts one handler argument before the handler runs; use the built-in `Parse*` pipes for parameters and write a custom pipe for repeated, domain-specific clean-up.

> **Looking ahead:** Validation libraries are converging. **Standard Schema** is a small shared interface agreed by the authors of Zod, Valibot and ArkType, so a framework can accept any of them without special code, and NestJS 12 already supports it in pipes. Expect more teams to write one schema and share it between the Next.js form and the NestJS pipe. class-validator DTOs are likely to stay common in existing NestJS code for years. What to learn now: the pipe's job of checking and converting input at the edge of the app, because that stays the same whichever schema library sits inside it.

## 23.12 Exceptions and exception filters

### Throwing HTTP exceptions

NestJS has a built-in **exceptions layer**. Any exception that a handler or service throws and does not catch arrives there and becomes an HTTP response. For expected problems, throw one of the built-in `HttpException` subclasses:

```typescript
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class DonorsService {
  async findOne(id: string) {
    const donor = await this.repo.find(id);
    if (!donor) throw new NotFoundException(`Donor ${id} not found`);
    return donor;
  }

  async recordDonation(id: string, at: Date) {
    const donor = await this.findOne(id);
    if (!this.isEligible(donor.lastDonationAt)) {
      throw new ConflictException('Donor is still within the 90-day cooldown');
    }
    // ...
  }
}
```

```json
{ "message": "Donor is still within the 90-day cooldown", "error": "Conflict", "statusCode": 409 }
```

| Exception | Status | Use when |
|---|---|---|
| `BadRequestException` | 400 | Input is malformed or breaks a rule |
| `UnauthorizedException` | 401 | Not logged in, or the token is invalid |
| `ForbiddenException` | 403 | Logged in but not allowed |
| `NotFoundException` | 404 | The resource does not exist (or is hidden) |
| `ConflictException` | 409 | The request conflicts with current state: duplicate phone, cooldown |
| `GoneException` | 410 | It existed but was removed permanently |
| `PayloadTooLargeException` | 413 | Body or file too large |
| `UnprocessableEntityException` | 422 | Well-formed but semantically wrong |
| `InternalServerErrorException` | 500 | A deliberate generic failure |
| `ServiceUnavailableException` | 503 | A dependency (SMS gateway, maps) is down |

You can pass an object instead of a string for a custom body, and a `cause` for logging:

```typescript
throw new ConflictException(
  { message: 'Phone number already registered', field: 'phone' },
  { cause: err, description: 'Duplicate phone' },  // cause is NOT sent to the client
);
```

> **Note:** NestJS 12 adds an `errorCode` option, `new ConflictException('...', { errorCode: 'PHONE_TAKEN' })`, which is included in the response so the Flutter app can show its own Urdu text for a stable code. Chapter 24 (section 24.18) uses it.

Anything that is **not** an `HttpException`, such as a `TypeError` or a database driver error, becomes a generic response and is logged by Nest:

```json
{ "statusCode": 500, "message": "Internal server error" }
```

This is a safe default: internal details never leak to the client.

### Custom exception classes

A named exception makes the code read like the business rule:

```typescript
// src/donors/donor-cooldown.exception.ts
import { ConflictException } from '@nestjs/common';

export class DonorCooldownException extends ConflictException {
  constructor(daysLeft: number) {
    super(`Donor can donate again in ${daysLeft} day(s)`);
  }
}
```

### Exception filters

An **exception filter** takes over the response for exceptions it catches. Use one when you want a different error format, extra fields, or special handling for one kind of exception.

```typescript
// src/common/filters/http-exception.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch(HttpException)                    // only HttpException and its subclasses
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();     // ArgumentsHost works for HTTP, WebSockets, RPC
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const body = exception.getResponse();  // string or the object passed to the exception

    res.status(status).json({
      statusCode: status,
      path: req.url,
      timestamp: new Date().toISOString(),
      ...(typeof body === 'string' ? { message: body } : body),
    });
  }
}
```

```typescript
// Bind it: one route, one controller, or the whole app
@UseFilters(HttpExceptionFilter)             // on a handler or a controller class
app.useGlobalFilters(new HttpExceptionFilter()); // in main.ts, for everything
```

The filter receives an `ArgumentsHost`, an object that wraps the arguments of the current handler for any transport. `host.switchToHttp()` gives you the Express request and response; for a Socket.IO gateway (Chapter 25) you would call `host.switchToWs()` instead.

> **Difference:** **throwing an exception vs writing a filter.** Throwing an `HttpException` decides **what** went wrong (status and message) at the place where you know it. A filter decides **how** errors look on the wire, in one place for many routes. Most apps throw built-in exceptions everywhere and have one or two global filters. Chapter 24 (section 24.18) builds the production `AllExceptionsFilter` that also translates Prisma errors and attaches request ids.

> **Common mistake:** Writing `@Catch()` (no argument, catches everything) and then calling `exception.getStatus()`. For a `TypeError` that method does not exist, so the filter itself throws, and the client gets an unformatted error. A catch-all filter must check `exception instanceof HttpException` first and fall back to 500.

> **In one line:** Throw built-in `HttpException` subclasses for expected failures, let unknown errors become a safe 500, and use exception filters to control how errors are formatted.

> **From the past:** HTTP status code **418 I'm a teapot** began as an April Fools' joke, RFC 2324 from 1998, about controlling coffee pots over HTTP. In 2017 Mark Nottingham, who chaired the IETF HTTP working group, asked Node.js and other projects to remove it because it was never a real code. Developers protested loudly, Node.js kept it, and a later HTTP standard reserved 418 so nobody can reuse it for something else. The joke survived because real code already depended on it. The lesson for your API: once clients rely on a status code or an error shape, changing it is a breaking change, so choose your exception statuses and error format carefully from the start.

## 23.13 Guards

A **guard** decides whether a request may reach its handler at all. It implements `canActivate()`, which returns `true` (continue), `false` (Nest responds `403 Forbidden`), or throws an exception of its choice. Guards run **after middleware** and **before interceptors and pipes**, and unlike middleware they know exactly which controller and method will handle the request.

> **Analogy:** The guard is the security officer at the ward door. She does not treat anyone and does not check the paperwork in detail (that is the triage nurse, the pipe). She checks one thing, "are you allowed through this door?", and she can see which ward the door leads to.

### An API-key guard for devices

NOX devices send heartbeats to the API. They are not human users with passwords, so each device sends a shared secret in a header. A guard checks it.

```typescript
// src/common/guards/api-key.guard.ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {} // guards can inject providers

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const sent = req.header('x-device-key') ?? '';
    const expected = this.config.getOrThrow<string>('DEVICE_API_KEY');

    // Constant-time comparison: does not leak how many characters matched
    const a = Buffer.from(sent);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid device key'); // 401 instead of default 403
    }
    return true;
  }
}
```

```typescript
// src/devices/devices.controller.ts
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from '../common/guards/api-key.guard';

@Controller('devices')
export class DevicesController {
  @Post('heartbeat')
  @UseGuards(ApiKeyGuard)          // only this route; put it on the class for all routes
  @HttpCode(204)
  heartbeat(@Body() body: HeartbeatDto) {
    // ... store battery level and last-seen time
  }
}
```

### `ExecutionContext`: knowing where the request is going

`ExecutionContext` extends `ArgumentsHost` with two methods that make guards powerful:

| Method | Returns | Example |
|---|---|---|
| `context.getClass()` | The controller class | `DevicesController` |
| `context.getHandler()` | The handler method | `heartbeat` |
| `context.switchToHttp().getRequest()` | The request | headers, params, user |
| `context.getType()` | `'http'`, `'ws'` or `'rpc'` | Behave differently per transport |

With `getHandler()` and `getClass()`, a guard can read **metadata** that decorators attached to the route. That is how "this route is public" or "this route needs the ADMIN role" works.

### Reading metadata with `Reflector`

Suppose BloodBridge has a maintenance switch: when `READ_ONLY=true`, every write request is refused, except a few routes, such as the hospital's urgent blood request, which must always work. A custom decorator marks the exceptions and a global guard reads it.

```typescript
// src/common/decorators/allow-in-read-only.decorator.ts
import { Reflector } from '@nestjs/core';

// Creates a typed decorator AND the key the Reflector uses to read it back
export const AllowInReadOnly = Reflector.createDecorator<boolean>();
```

```typescript
// src/common/guards/read-only.guard.ts
import {
  CanActivate, ExecutionContext, Injectable, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AllowInReadOnly } from '../decorators/allow-in-read-only.decorator';

@Injectable()
export class ReadOnlyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.config.get('READ_ONLY') !== 'true') return true;

    const { method } = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;

    // Method-level decorator wins; otherwise look at the controller class
    const allowed = this.reflector.getAllAndOverride(AllowInReadOnly, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowed) return true;

    throw new ServiceUnavailableException('BloodBridge is in maintenance; try again soon');
  }
}
```

```typescript
// src/app.module.ts: register the guard globally THROUGH DI, so it can inject Reflector
import { APP_GUARD } from '@nestjs/core';

@Module({
  providers: [{ provide: APP_GUARD, useClass: ReadOnlyGuard }],
})
export class AppModule {}

// src/requests/requests.controller.ts
@Post('urgent')
@AllowInReadOnly(true)        // still works during maintenance
createUrgent(@Body() dto: CreateUrgentRequestDto) { /* ... */ }
```

| Reflector method | Behaviour |
|---|---|
| `get(Decorator, target)` | Metadata from one place (handler or class) |
| `getAllAndOverride(Decorator, [handler, class])` | First one found wins: method overrides class |
| `getAllAndMerge(Decorator, [handler, class])` | Combines both, for example roles on the class plus roles on the method |

Chapter 24 uses exactly this pattern for `@Public()` and `@Roles()` with a JWT guard.

> **Difference:** **guard vs middleware.** Both run before the handler. Middleware runs first and knows only the raw request and response; it does not know which handler will run, so it cannot read route decorators. A guard runs after routing, knows the target controller and method through `ExecutionContext`, and can read their metadata. Use middleware for generic request processing (request ids, body parsing) and guards for "may this request reach this handler?".

> **Common mistake:** Returning `false` from an authentication guard. Nest then answers `403 Forbidden`, but the right answer for a missing or invalid credential is `401 Unauthorized`, which tells the Flutter app to refresh its token or show the login screen. Throw `UnauthorizedException` for "who are you?" failures and return `false` (or throw `ForbiddenException`) for "you may not" failures.

> **Real-world example:** A hospital system could mark each route with the roles allowed to call it, using the metadata pattern from this section, and let one guard check them. `GET /api/v1/patients/:id/records` allows only doctors, while `GET /api/v1/appointments` also allows receptionists. Because the guard runs before every handler, a new route cannot forget the check, and a receptionist's token gets `403 Forbidden` before any patient data is loaded.

> **In one line:** A guard runs before the handler, can see which route is targeted and read its metadata through `ExecutionContext` and `Reflector`, and returns `true` to continue or throws to stop the request.

## 23.14 Interceptors

An **interceptor** wraps the handler call. It runs code **before** the handler, decides whether and how to call it, and can change the **result** or the **error** on the way back. Interceptors are built on RxJS **Observables**: `next.handle()` returns an Observable of the handler's result, and you transform it with RxJS operators.

> **Analogy:** The interceptor is the ward clerk. She notes the time the patient goes in, lets the doctor work, notes the time the patient comes out, and can staple a standard cover sheet onto the doctor's report before it leaves the ward. If the doctor takes too long, she can call the visit off.

```text
request ──► interceptor (before) ──► pipes ──► handler
                                                  │
response ◄── interceptor (after: map/tap) ◄───────┘
```

> **Note:** You need only a few RxJS ideas here. An **Observable** is a stream that will deliver a value later (for an HTTP handler, exactly one value). `pipe()` chains operators. `tap()` looks at the value without changing it. `map()` replaces it. `timeout()` fails if nothing arrives in time. `catchError()` handles an error. Chapter 14 covers Promises; an Observable that emits once behaves like a Promise you can transform.

### A logging interceptor

```typescript
// src/common/interceptors/logging.interceptor.ts
import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const started = Date.now();                       // BEFORE the handler

    return next.handle().pipe(                        // calls the handler
      tap({
        next: () =>                                   // AFTER, on success
          this.logger.log(`${req.method} ${req.url} -> ${handler} ${Date.now() - started}ms`),
        error: (err: Error) =>                        // AFTER, on failure
          this.logger.warn(`${req.method} ${req.url} failed: ${err.message}`),
      }),
    );
  }
}
```

```text
[Nest] LOG [HTTP] GET /api/v1/donors?city=Lahore -> DonorsController.findAll 9ms
```

### A transform interceptor: wrapping every response

```typescript
// src/common/interceptors/wrap-response.interceptor.ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

export interface Envelope<T> {
  data: T;
  timestamp: string;
}

@Injectable()
export class WrapResponseInterceptor<T> implements NestInterceptor<T, Envelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<Envelope<T>> {
    return next.handle().pipe(
      map((data) => ({ data, timestamp: new Date().toISOString() })), // replace the result
    );
  }
}
```

> **Tip:** Decide your response shape once, early, and document it in Swagger. Wrapping every response in `{ data }` is a common convention, but it also changes every client and every test. BloodBridge returns resources directly (`{ id, fullName, ... }`) and uses `{ data, meta }` only for paginated lists (section 23.23), which is the shape Chapter 24's tests expect. Use a wrapper interceptor only if the whole team agrees from the start.

### A timeout interceptor

A slow third-party call (the maps API for Pillpoint, an SMS gateway) should not hold a connection open forever.

```typescript
// src/common/interceptors/timeout.interceptor.ts
import {
  CallHandler, ExecutionContext, Injectable, NestInterceptor, RequestTimeoutException,
} from '@nestjs/common';
import { catchError, Observable, throwError, timeout, TimeoutError } from 'rxjs';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly ms = 10_000) {}

  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(this.ms),
      catchError((err: unknown) =>
        err instanceof TimeoutError
          ? throwError(() => new RequestTimeoutException()) // 408 for the client
          : throwError(() => err),                          // other errors unchanged
      ),
    );
  }
}
```

> **Warning:** A timeout interceptor stops **waiting**; it does not stop the **work**. The database query or HTTP call keeps running in the background after the client has received 408. For outgoing HTTP calls, also set a timeout on the client itself (for example `AbortSignal.timeout(5000)` with `fetch`), and for long work, use a background queue (Chapter 24).

### A caching interceptor: skipping the handler

An interceptor does not have to call `next.handle()`. Returning a value with `of()` answers the request without running the handler at all. This tiny in-memory cache shows the mechanism; Chapter 24 (section 24.13) replaces it with `@nestjs/cache-manager` and Redis, which works across several servers.

```typescript
// src/common/interceptors/simple-cache.interceptor.ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, of, tap } from 'rxjs';

@Injectable()
export class SimpleCacheInterceptor implements NestInterceptor {
  private readonly cache = new Map<string, { value: unknown; expires: number }>();

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.method !== 'GET') return next.handle();      // never cache writes

    const key = req.originalUrl;
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) return of(hit.value); // handler is NOT called

    return next.handle().pipe(
      tap((value) => this.cache.set(key, { value, expires: Date.now() + 30_000 })),
    );
  }
}
```

### Hiding fields: `ClassSerializerInterceptor`

The built-in `ClassSerializerInterceptor` runs class-transformer's `instanceToPlain()` on returned **class instances**, honouring `@Exclude()` and `@Expose()`.

```typescript
import { Exclude } from 'class-transformer';

export class DonorEntity {
  id!: string;
  fullName!: string;
  @Exclude() phone!: string | null;                 // never sent in responses

  constructor(partial: Partial<DonorEntity>) {
    Object.assign(this, partial);
  }
}

// controller: @UseInterceptors(ClassSerializerInterceptor)
// return new DonorEntity(await this.donorsService.findOne(id));
```

> **Common mistake:** Adding `@Exclude()` to a class and then returning the plain object that Prisma gives you. Prisma results are plain objects, not instances of your class, so the interceptor finds no decorators and sends every field. Either wrap results in the entity class as above, or, simpler and safer, choose fields in the query with Prisma's `select` (section 23.23).

### Binding interceptors

```typescript
@UseInterceptors(LoggingInterceptor)                 // a controller or a handler
app.useGlobalInterceptors(new LoggingInterceptor()); // every route (main.ts)
// or, with DI available: { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }
```

> **Difference:** **interceptor vs middleware.** Middleware sees only the request on the way in and must call `next()`; it cannot easily see or change what the handler returns. An interceptor wraps the handler: it knows which handler runs, sees the returned value or the thrown error, and can transform, replace or time it. Use middleware for raw request processing, interceptors for anything that needs the result.

> **In one line:** An interceptor wraps the handler call with RxJS, so it can act before and after, transform the result, handle errors, add timeouts, or skip the handler with a cached value.

> **Looking ahead:** Many teams write a timing interceptor like `LoggingInterceptor` by hand today. **OpenTelemetry**, a vendor-neutral standard from the Cloud Native Computing Foundation for traces, metrics and logs, already has automatic instrumentation for Node.js, Express and NestJS. Expect it to become the default way to measure requests, so one trace can follow a request from the Next.js frontend through NestJS to PostgreSQL and Redis. Hand-written timing interceptors are likely to shrink to adding business details, such as which hospital a request was for. What to learn now: what a trace and a span are, and how an interceptor wraps a handler, because instrumentation libraries hook into the same places.

## 23.15 Middleware

**Middleware** in NestJS is the same idea as Express middleware from Chapter 22: a function that receives the request, the response and `next`, runs before routing, and must call `next()` or end the response. NestJS adds a class form with dependency injection and a module-level way to choose routes.

### A class middleware: request ids

```typescript
// src/common/middleware/request-id.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Reuse the id from a proxy or client if present, otherwise create one
    const id = req.header('x-request-id') ?? randomUUID();
    req.headers['x-request-id'] = id;
    res.setHeader('X-Request-Id', id);   // the Flutter app can show it in error reports
    next();                              // forget this and the request hangs forever
  }
}
```

Middleware is not listed in `@Module()`. A module that implements `NestModule` applies it in `configure()`:

```typescript
// src/app.module.ts
import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { DonorsController } from './donors/donors.controller';

@Module({ /* imports, providers ... */ })
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware)               // one or more middleware, in order
      .exclude({ path: 'health', method: RequestMethod.GET })
      .forRoutes('{*splat}');                   // every route (Express 5 named wildcard)
  }
}
```

| `forRoutes(...)` argument | Matches |
|---|---|
| `'{*splat}'` | Every path, including the root |
| `'donors'` | Exactly `/donors` |
| `'donors/*splat'` | Everything below `/donors/` |
| `{ path: 'donors', method: RequestMethod.POST }` | One method on one path |
| `DonorsController` | Every route of that controller |

> **Note:** NestJS 11 and later run on Express 5, where a wildcard must have a name: write `'*splat'` or `'{*splat}'` instead of the old `'*'`. The name `splat` has no special meaning; it is just the parameter name.

### Functional middleware and `app.use()`

Middleware that needs no dependencies can be a plain function:

```typescript
// src/common/middleware/no-cache.middleware.ts
import type { NextFunction, Request, Response } from 'express';

export function noCache(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store');
  next();
}

// in configure():   consumer.apply(noCache).forRoutes('donors');
```

Any Express middleware package also works through `app.use()` in `main.ts`, for every route:

```typescript
app.use(helmet());          // security headers (Chapter 24, section 24.15)
app.use(cookieParser());    // req.cookies (Chapter 24)
```

> **Difference:** **`consumer.apply()` vs `app.use()`.** `consumer.apply()` belongs to a module, supports class middleware with injected dependencies, and can include or exclude routes. `app.use()` is plain Express: it applies to everything, cannot use the DI container, and runs before middleware registered through modules. Use `app.use()` for third-party Express middleware such as helmet, and `consumer.apply()` for your own.

> **In one line:** NestJS middleware is Express middleware with optional DI, applied per route in a module's `configure()` method or globally with `app.use()`, and it always runs before guards.

## 23.16 Custom decorators

You have used many decorators; you can also write your own. There are three useful kinds.

### Parameter decorators with `createParamDecorator`

A parameter decorator extracts something from the request and passes it to the handler as an argument. This one reads which client is calling (`X-Client: mobile` from the Flutter app, `web` from Next.js) and the app version.

```typescript
// src/common/decorators/client-info.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface ClientInfo {
  kind: 'mobile' | 'web' | 'unknown';
  appVersion?: string;
}

export const Client = createParamDecorator(
  (field: keyof ClientInfo | undefined, ctx: ExecutionContext): ClientInfo | unknown => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const raw = req.header('x-client');
    const info: ClientInfo = {
      kind: raw === 'mobile' || raw === 'web' ? raw : 'unknown',
      appVersion: req.header('x-app-version') ?? undefined,
    };
    return field ? info[field] : info;     // @Client('kind') returns just one field
  },
);
```

```typescript
@Get('config')
getAppConfig(@Client() client: ClientInfo, @Client('kind') kind: string) {
  return { minAppVersion: kind === 'mobile' ? '1.4.0' : null, client };
}
```

Chapter 24 builds `@CurrentUser()` the same way, reading the user that the JWT guard attached to the request.

### Metadata decorators

`Reflector.createDecorator<T>()` (section 23.13) creates a decorator that stores a typed value for guards and interceptors to read. The older equivalent is `SetMetadata('key', value)` with a string key, which you will see in many codebases:

```typescript
import { SetMetadata } from '@nestjs/common';
export const ALLOW_IN_READ_ONLY = 'allowInReadOnly';
export const AllowInReadOnlyLegacy = () => SetMetadata(ALLOW_IN_READ_ONLY, true);
// read with: this.reflector.getAllAndOverride<boolean>(ALLOW_IN_READ_ONLY, [...])
```

### Composing decorators with `applyDecorators`

When the same group of decorators appears on many routes, combine them into one:

```typescript
// src/common/decorators/device-endpoint.decorator.ts
import { applyDecorators, HttpCode, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../guards/api-key.guard';

export function DeviceEndpoint() {
  return applyDecorators(
    UseGuards(ApiKeyGuard),
    HttpCode(204),
    ApiTags('devices'),
    ApiHeader({ name: 'X-Device-Key', required: true }),
  );
}

// Usage
@Post('heartbeat')
@DeviceEndpoint()
heartbeat(@Body() dto: HeartbeatDto) { /* ... */ }
```

> **Tip:** Custom parameter decorators are **not** validated by `ValidationPipe` by default, because their values are usually trusted (they come from your own code, not the client). If a decorator returns client-supplied data, such as the header above, validate it inside the decorator or pass `validateCustomDecorators: true` to `ValidationPipe`.

> **In one line:** `createParamDecorator` extracts values from the request, `Reflector.createDecorator` attaches route metadata for guards and interceptors, and `applyDecorators` bundles repeated decorators into one.

## 23.17 The request lifecycle

You have now met every building block. They always run in the same order. Memorise this diagram; it answers most "why did X not run?" questions.

```text
                        Incoming HTTP request
                                 │
              ┌──────────────────▼──────────────────┐
              │ 1. Middleware                        │
              │    app.use() first, then module      │
              │    middleware (consumer.apply)       │
              ├──────────────────────────────────────┤
              │ 2. Guards                            │
              │    global → controller → route       │
              ├──────────────────────────────────────┤
              │ 3. Interceptors (before)             │
              │    global → controller → route       │
              ├──────────────────────────────────────┤
              │ 4. Pipes                             │
              │    global → controller → route       │
              │    → parameter                       │
              ├──────────────────────────────────────┤
              │ 5. Controller handler                │
              │    → service → Prisma → PostgreSQL   │
              ├──────────────────────────────────────┤
              │ 6. Interceptors (after)              │
              │    route → controller → global       │
              └──────────────────┬───────────────────┘
                                 │
       any exception thrown in steps 2 to 6 skips ahead to
                                 │
              ┌──────────────────▼───────────────────┐
              │ 7. Exception filters                 │
              │    route → controller → global       │
              │    (the first filter that matches)   │
              └──────────────────┬───────────────────┘
                                 ▼
                           HTTP response
```

Read it with the hospital: the patient walks through the **main entrance** (middleware), **security** checks the ward pass (guards), the **ward clerk** notes the arrival time (interceptor before), the **triage nurse** checks the forms (pipes), the **specialist** treats the patient (handler and service), the clerk notes the departure and staples the cover sheet (interceptor after), and if anything goes wrong at any point, the **complaints office** writes the standard letter (filters).

### Worked example: `POST /api/v1/donors` with a bad body

| Step | What happens |
|---|---|
| Middleware | `RequestIdMiddleware` sets `X-Request-Id` |
| Guards | `ReadOnlyGuard` checks maintenance mode: passes |
| Interceptors (before) | `LoggingInterceptor` records the start time |
| Pipes | `ValidationPipe` finds `bloodGroup: "O-"` invalid and throws `BadRequestException` |
| Handler | **Never runs**: the service and database are never touched |
| Interceptors (after) | `LoggingInterceptor`'s `error` callback logs the failure |
| Filters | The default (or your) filter turns the exception into a 400 JSON response |

> **Key idea:** Each block has one job and runs at one fixed point: **middleware** for raw request processing, **guards** for "may this request continue?", **interceptors** for wrapping the call, **pipes** for checking and converting arguments, **filters** for turning errors into responses. When you are unsure where code belongs, ask which question it answers.

### Global binding: `useGlobal*()` vs `APP_*` providers

There are two ways to make a block global, and the difference matters.

```typescript
// Option 1: main.ts. Created with `new`, OUTSIDE the DI container
app.useGlobalGuards(new ReadOnlyGuard(/* you would have to pass Reflector and Config */));

// Option 2: any module's providers. Created BY the container, so injection works
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

@Module({
  providers: [
    { provide: APP_GUARD, useClass: ReadOnlyGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    // { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true }) },
  ],
})
export class AppModule {}
```

> **Difference:** **`app.useGlobalGuards(new X())` vs `{ provide: APP_GUARD, useClass: X }`.** Both apply to every route. The `useGlobal*` methods take instances you create yourself, so the class cannot receive injected dependencies such as `Reflector` or `ConfigService`, and those instances are not part of test modules built with `Test.createTestingModule()`. The `APP_*` tokens let the container create the class with full DI, and they are included when tests import `AppModule`. Prefer `APP_*` providers for anything with dependencies; `useGlobalPipes(new ValidationPipe(...))` in `main.ts` is fine because the pipe needs no injection, as long as tests apply the same setup (Chapter 24's `configureApp()`).

> **Common mistake:** Expecting a guard to run before a middleware, or a pipe to protect a route from unauthenticated users. Middleware always runs first, and pipes run **after** guards and interceptors. Authentication belongs in a guard, so unauthenticated requests are rejected before any validation work is done, and validation errors are never shown to anonymous callers.

> **In one line:** Every request runs through middleware, guards, interceptors, pipes, the handler and interceptors again, with exception filters catching anything thrown along the way.

## 23.18 Configuration with `@nestjs/config`

Configuration (database URL, port, API keys) must come from **environment variables**, never from code (Chapter 3 explains environment variables; Chapter 22 explains `.env` files). `@nestjs/config` loads `.env` files, exposes values through an injectable `ConfigService`, and validates them at start-up.

```bash
npm install @nestjs/config
```

```ini
# .env (never committed)
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://bloodbridge:bloodbridge@localhost:5432/bloodbridge
DEVICE_API_KEY=dev-device-key-change-me
READ_ONLY=false
DONOR_COOLDOWN_DAYS=90
```

```ini
# .env.example (committed: names and fake values, so teammates know what to set)
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/bloodbridge
DEVICE_API_KEY=
READ_ONLY=false
DONOR_COOLDOWN_DAYS=90
```

### Loading configuration

```typescript
// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';
import { validateEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,              // inject ConfigService anywhere without importing
      envFilePath: ['.env.local', '.env'], // first file that defines a variable wins
      cache: true,                 // remember values after the first read
      load: [appConfig],           // namespaced, typed config objects (below)
      validate: validateEnv,       // stop start-up if anything is missing or wrong
    }),
  ],
})
export class AppModule {}
```

> **Note:** Real environment variables (set by the shell, Docker or Railway) always win over values in `.env` files. That is what lets production use the platform's secret settings while your laptop uses `.env`.

### Reading values with `ConfigService`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SomeService {
  constructor(private readonly config: ConfigService) {}

  example() {
    const port = this.config.get<number>('PORT', 3000);         // with a default
    const url = this.config.getOrThrow<string>('DATABASE_URL'); // throws if missing
    return { port, url };
  }
}
```

> **Common mistake:** Reading `process.env.X` all over the code base. The value is always a string (`'90'`, `'false'`), it is not validated, and nobody can see in one place which variables the app needs. Read configuration only through `ConfigService` or a namespaced config, after validation has converted and checked it.

### Namespaced configuration with `registerAs`

Group related settings into a typed object:

```typescript
// src/config/app.config.ts
import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  readOnly: process.env.READ_ONLY === 'true',
  donorCooldownDays: parseInt(process.env.DONOR_COOLDOWN_DAYS ?? '90', 10),
}));
```

```typescript
// Inject the whole namespace, fully typed
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import appConfig from '../config/app.config';

@Injectable()
export class EligibilityService {
  constructor(
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  cooldownDays(): number {
    return this.app.donorCooldownDays;        // a number, with autocomplete
  }
}
```

`appConfig.KEY` is the injection token that `registerAs` creates. You can also read a single value with `config.get('app.donorCooldownDays')`.

### Validating environment variables

Validation runs once, before any module is created. A missing or malformed variable stops the app with a clear message, which is much better than a crash on the first request in production. This version uses class-validator, which is already installed:

```typescript
// src/config/env.validation.ts
import { plainToInstance } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsString, Max, Min, MinLength, validateSync } from 'class-validator';

enum Environment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsInt() @Min(1) @Max(65535)
  PORT: number = 3000;

  @IsString() @MinLength(10)
  DATABASE_URL!: string;

  @IsString() @MinLength(16)
  DEVICE_API_KEY!: string;

  @IsIn(['true', 'false'])
  READ_ONLY: string = 'false';

  @IsInt() @Min(1)
  DONOR_COOLDOWN_DAYS: number = 90;
}

export function validateEnv(raw: Record<string, unknown>) {
  // enableImplicitConversion turns '3000' into 3000 because PORT is declared as number
  const env = plainToInstance(EnvironmentVariables, raw, { enableImplicitConversion: true });
  const errors = validateSync(env, { skipMissingProperties: false });
  if (errors.length > 0) {
    const lines = errors.map((e) => `  ${e.property}: ${Object.values(e.constraints ?? {})}`);
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }
  return env; // ConfigService now returns the converted values
}
```

```text
Error: Invalid environment variables:
  DEVICE_API_KEY: DEVICE_API_KEY must be longer than or equal to 16 characters
```

> **Difference:** **`validate` vs `validationSchema`.** `validate` takes your own function, so you can use class-validator (as here) or Zod (as Chapter 24 does in section 24.19). `validationSchema` takes a schema object: Joi in older versions, and in NestJS 12 any Standard Schema library such as Zod as well. Both run at start-up; use whichever matches the validation library the rest of your project uses.

> **Warning:** Never log the whole configuration object "to check it loaded". It contains the database password and API keys, and logs are copied to third-party services, screenshots and support tickets. Log only the names of variables, or non-secret values such as `NODE_ENV` and `PORT`.

> **In one line:** `@nestjs/config` loads `.env` files and real environment variables, validates them at start-up, and provides typed values through `ConfigService` or `registerAs` namespaces, so no code reads `process.env` directly.

> **From the past:** In 2016 attackers found access keys for Uber's Amazon Web Services account inside code that Uber engineers kept in a private GitHub repository. With those keys they downloaded personal data on about 57 million riders and drivers from cloud storage. Uber paid the attackers to delete the data and did not disclose the breach until late 2017, and its former security chief was later convicted in the United States over the cover-up. The root cause was a secret written into code instead of being loaded from the environment. Keep secrets in environment variables or a secret manager, commit only `.env.example`, and remember that a private repository is not a safe place for passwords.

## 23.19 Connecting to PostgreSQL with Prisma

**Prisma** is the ORM used across your projects. Chapter 31 covers it in full: the schema language, every query, relations, transactions and migrations in depth. This section covers what NestJS needs: installing it, defining the `Donor` model, and wrapping Prisma Client in an injectable `PrismaService` that connects and disconnects with the application's lifecycle.

> **Note:** This book uses **Prisma 7** here and in Chapter 24. Prisma 7 changed three things compared with older tutorials: the connection URL lives in a `prisma.config.ts` file instead of `schema.prisma`; Prisma Client is generated into your source tree (here `src/generated/prisma`) instead of `node_modules`; and the client talks to PostgreSQL through a **driver adapter** (`@prisma/adapter-pg`, built on the `pg` driver from Chapter 22). If a project still uses the `prisma-client-js` generator and imports from `@prisma/client`, the NestJS parts of this section are the same. Chapter 31 also covers newer Prisma releases.

### Step 1: install and initialise

```bash
# Start PostgreSQL in Docker (Chapter 33 explains every flag)
docker run -d --name bb-postgres -p 5432:5432 \
  -e POSTGRES_USER=bloodbridge -e POSTGRES_PASSWORD=bloodbridge -e POSTGRES_DB=bloodbridge \
  postgres:17

npm install @prisma/client @prisma/adapter-pg pg dotenv
npm install -D prisma tsx
npx prisma init --output ../src/generated/prisma   # creates prisma/ and prisma.config.ts
```

### Step 2: the configuration and the schema

```typescript
// prisma.config.ts (project root): used by the Prisma CLI, not by NestJS
import 'dotenv/config';                        // the CLI does not read .env by itself
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',                // run by `npx prisma db seed`
  },
  datasource: {
    url: env('DATABASE_URL'),                  // same variable the app uses
  },
});
```

```text
// prisma/schema.prisma

generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"
  moduleFormat = "cjs"            // our NestJS project is CommonJS
}

datasource db {
  provider = "postgresql"         // the URL comes from prisma.config.ts
}

enum BloodGroup {
  A_POS
  A_NEG
  B_POS
  B_NEG
  AB_POS
  AB_NEG
  O_POS
  O_NEG
}

model Donor {
  id             String     @id @default(uuid())
  fullName       String
  phone          String?    @unique
  bloodGroup     BloodGroup
  city           String
  latitude       Float?
  longitude      Float?
  isAvailable    Boolean    @default(true)
  lastDonationAt DateTime?
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  @@index([bloodGroup, city])     // the most common search: "O_NEG in Lahore"
}
```

> **Note:** Enum values cannot contain `+` or `-`, so the blood groups are stored as `O_NEG`, `AB_POS` and so on. The Flutter and Next.js apps show them as "O-" and "AB+" with a small lookup table. Keeping one machine-friendly value everywhere in the API avoids URL-encoding problems with `+` in query strings.

### Step 3: migrate and generate

```bash
npx prisma migrate dev --name init   # writes prisma/migrations/<time>_init/migration.sql
                                     # and applies it to the development database
npx prisma generate                  # (re)creates src/generated/prisma from the schema
npx prisma studio                    # optional: browse the data in the browser
```

Add the generated folder to `.gitignore` and regenerate it on install, so it never goes stale:

```json
{
  "scripts": {
    "postinstall": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:seed": "prisma db seed"
  }
}
```

> **Common mistake:** After adding `prisma.config.ts` and `prisma/seed.ts`, `npm run build` suddenly writes `dist/src/main.js` instead of `dist/main.js`, and `npm run start:prod` fails with "Cannot find module dist/main". TypeScript saw `.ts` files outside `src/`, so it moved the output root up one level. Exclude them from the build in `tsconfig.build.json`: `"exclude": ["node_modules", "test", "dist", "**/*spec.ts", "prisma", "prisma.config.ts"]`.

### Step 4: `PrismaService` and `PrismaModule`

```typescript
// src/prisma/prisma.service.ts
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    // The adapter owns a pg connection pool (Chapter 22, section 22.21)
    const adapter = new PrismaPg({ connectionString: config.getOrThrow<string>('DATABASE_URL') });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();            // fail at start-up, not on the first request
    this.logger.log('Connected to PostgreSQL');
  }

  async onModuleDestroy() {
    await this.$disconnect();         // close pool connections on shutdown
  }
}
```

```typescript
// src/prisma/prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()                             // infrastructure: every feature needs it
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

```typescript
// src/app.module.ts (imports)
imports: [ConfigModule.forRoot({ /* section 23.18 */ }), PrismaModule, DonorsModule],
```

> **Key idea:** `PrismaService` **extends** `PrismaClient`, so `this.prisma.donor.findMany()` works directly in any service, and because it is a singleton provider, the whole app shares **one** connection pool. Creating `new PrismaClient()` inside individual services would open a separate pool in each, and PostgreSQL would soon refuse connections ("too many clients already").

> **Difference:** **`onModuleInit` + `$connect()` vs lazy connection.** Prisma connects on its own at the first query, so `$connect()` is optional. Calling it in `onModuleInit` moves a wrong password or an unreachable database to start-up, where the deployment fails visibly and the old version keeps serving, instead of to the first user's request.

### Step 5: using it in a service

```typescript
// src/donors/donors.service.ts (excerpt; the full version is in section 23.23)
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}

  findByCity(city: string) {
    return this.prisma.donor.findMany({
      where: { city: { equals: city, mode: 'insensitive' } },   // "lahore" = "Lahore"
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}
```

The return type is inferred from the schema: TypeScript knows every field of `Donor`, and a typo such as `bloodgroup` is a compile error.

> **In one line:** Prisma is wrapped in a global, singleton `PrismaService` that extends `PrismaClient`, connects in `onModuleInit`, disconnects in `onModuleDestroy`, and is injected into services like any other provider.

## 23.20 Global prefix and API versioning

### A global prefix

```typescript
// main.ts
app.setGlobalPrefix('api', {
  exclude: ['health'],      // /health stays at the root for load balancers (Chapter 24)
});
// GET /donors  becomes  GET /api/donors
```

A prefix separates the API from anything else served by the same domain (a Next.js site, static files) and makes reverse-proxy rules in Nginx simple (Chapter 35).

### Versioning

A mobile app cannot be updated instantly: some donors keep an old BloodBridge version for months. When a response must change in a breaking way, you keep the old version working and add a new one.

```typescript
// main.ts
import { VersioningType } from '@nestjs/common';

app.enableVersioning({
  type: VersioningType.URI,      // /api/v1/donors, /api/v2/donors
  defaultVersion: '1',           // routes without an explicit version are v1
});
```

```typescript
import { Controller, Get, Version, VERSION_NEUTRAL } from '@nestjs/common';

@Controller({ path: 'donors', version: '1' })     // the whole controller is v1
export class DonorsController {
  @Get()
  findAll() { /* v1 shape: { data, meta } */ }

  @Version('2')                                    // GET /api/v2/donors
  @Get()
  findAllV2() { /* v2 shape: adds distanceKm to each donor */ }
}

@Controller({ path: 'meta', version: VERSION_NEUTRAL }) // /api/meta, any version
export class MetaController {}
```

| Type | The client sends the version in | Example |
|---|---|---|
| `URI` | The path | `GET /api/v2/donors` |
| `HEADER` | A header you name | `X-API-Version: 2` |
| `MEDIA_TYPE` | The `Accept` header | `Accept: application/json;v=2` |
| `CUSTOM` | Anything; you write an extractor function | |

> **Tip:** URI versioning is the easiest to see in logs, to test with curl and to route in a proxy, which is why BloodBridge and Chapter 24 use it. Version only when you must break something; adding a new optional field is not a breaking change and needs no new version.

> **Common mistake:** Changing the meaning of an existing field, for example turning `lastDonationAt` from a date string into "days since last donation", without a new version. Every installed Flutter app that parses the old format crashes on launch. Breaking changes need a new version, and the old one stays until analytics show nobody uses it.

> **In one line:** `setGlobalPrefix('api')` puts every route under `/api`, and `enableVersioning` with URI versioning lets old and new clients call `/api/v1` and `/api/v2` side by side.

## 23.21 Swagger and OpenAPI with `@nestjs/swagger`

**OpenAPI** is a standard format (JSON or YAML) for describing a REST API: every path, parameter, body and response. **Swagger UI** is a web page that displays an OpenAPI document and lets you try every endpoint. `@nestjs/swagger` generates the document from your controllers and DTOs.

> **The problem it solved:** API documentation written by hand in a wiki is out of date within a week. The **Swagger** specification (created by Tony Tam around 2011) described APIs in a machine-readable file; in 2015 it was donated to the Linux Foundation's OpenAPI Initiative and renamed the **OpenAPI Specification**. Because NestJS already knows your routes and DTO types, it can generate the document from the code itself, so the docs change whenever the code does.

```bash
npm install @nestjs/swagger
```

```typescript
// src/main.ts (after creating the app and setting the prefix)
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const swaggerConfig = new DocumentBuilder()
  .setTitle('BloodBridge API')
  .setDescription('Donor search, blood requests and notifications')
  .setVersion('1.0')
  .addBearerAuth()                        // a JWT "Authorize" button (Chapter 24)
  .addApiKey({ type: 'apiKey', name: 'X-Device-Key', in: 'header' }, 'device-key')
  .build();

// A factory: the document is built only when the docs are first requested
const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);
SwaggerModule.setup('docs', app, documentFactory);
// UI:   http://localhost:3000/docs
// JSON: http://localhost:3000/docs-json   (import into Postman or generate clients)
```

### Describing DTOs and responses

The **Swagger CLI plugin** (enabled in `nest-cli.json` in section 23.3) reads your DTO property types at compile time and adds `@ApiProperty()` for you. You add decorators only for extra detail:

```typescript
// src/donors/dto/create-donor.dto.ts (excerpt)
import { ApiProperty } from '@nestjs/swagger';
import { BloodGroup } from '../../generated/prisma/client';

export class CreateDonorDto {
  /** Full name as shown to hospitals */             // the plugin can use comments too
  @ApiProperty({ example: 'Ayesha Khan', maxLength: 100 })
  fullName!: string;

  @ApiProperty({ enum: BloodGroup, enumName: 'BloodGroup', example: BloodGroup.O_NEG })
  bloodGroup!: BloodGroup;
}
```

```typescript
// src/donors/donors.controller.ts (excerpt)
import {
  ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags,
} from '@nestjs/swagger';

@ApiTags('donors')                                     // groups routes in the UI
@Controller({ path: 'donors', version: '1' })
export class DonorsController {
  @Post()
  @ApiOperation({ summary: 'Register a donor' })
  @ApiCreatedResponse({ type: DonorResponseDto })
  create(@Body() dto: CreateDonorDto) { /* ... */ }

  @Get(':id')
  @ApiOkResponse({ type: DonorResponseDto })
  @ApiNotFoundResponse({ description: 'No donor with this id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { /* ... */ }
}
```

| Decorator | Documents |
|---|---|
| `@ApiTags('donors')` | The group a controller appears under |
| `@ApiOperation({ summary })` | What one route does |
| `@ApiProperty()` / `@ApiPropertyOptional()` | A DTO field (type, example, enum, limits) |
| `@ApiOkResponse({ type })`, `@ApiCreatedResponse`, `@ApiNotFoundResponse`... | Possible responses |
| `@ApiQuery()`, `@ApiParam()`, `@ApiHeader()` | Parameters the plugin cannot infer |
| `@ApiBearerAuth()`, `@ApiSecurity('device-key')` | Which security scheme a route needs |

To enable comment introspection, use the plugin's options form in `nest-cli.json`:

```json
{
  "compilerOptions": {
    "plugins": [
      { "name": "@nestjs/swagger", "options": { "introspectComments": true } }
    ]
  }
}
```

> **Real-world example:** The BloodBridge Flutter developer does not read controller code. She opens `/docs`, presses "Try it out" on `GET /api/v1/donors`, and sees the exact query parameters and response shape. The Next.js admin panel goes further: `npx openapi-typescript http://localhost:3000/docs-json -o src/api/schema.d.ts` generates TypeScript types for every request and response, so a renamed field on the backend becomes a compile error in the frontend instead of a bug in production. For Dart, OpenAPI Generator can produce a typed Dio client in the same way.

> **Warning:** Public Swagger docs on a production API give attackers a complete map of your endpoints. Either set up Swagger only when `NODE_ENV !== 'production'`, or protect `/docs` with authentication at the proxy.

> **In one line:** `@nestjs/swagger` builds an OpenAPI document from your controllers and DTOs, serves an interactive UI at `/docs`, and lets frontend and mobile teams generate typed clients.

> **Looking ahead:** OpenAPI documents are no longer read only by people and client generators. AI assistants and agent frameworks can already turn an OpenAPI file into a set of tools that a language model may call. Expect APIs to be called more often by AI agents, which read your descriptions and examples literally. A vague summary or a missing enum then becomes a wrong call, not just a confused developer. What to learn now: write accurate `@ApiProperty()` descriptions, examples and response types, and treat the OpenAPI document as part of the product.

## 23.22 Logging with the built-in `Logger`

NestJS has a built-in `Logger` class. It prints coloured, timestamped lines with a **context** (usually the class name), and it is used by Nest itself for start-up and error messages.

```typescript
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class DonorsService {
  private readonly logger = new Logger(DonorsService.name); // context: "DonorsService"

  async create(dto: CreateDonorDto) {
    this.logger.log(`Registering donor in ${dto.city}`);        // normal events
    this.logger.debug(`Payload keys: ${Object.keys(dto)}`);     // development detail
    // this.logger.warn(...)    something odd but handled
    // this.logger.error(msg, err.stack)   a failure, with the stack trace
    // this.logger.verbose(...) / this.logger.fatal(...)
  }
}
```

| Level | Use for |
|---|---|
| `fatal` | The app cannot continue |
| `error` | An operation failed and needs attention |
| `warn` | Unexpected but handled: a retry, a slow query, a rejected login |
| `log` | Normal milestones: started, connected, donor registered |
| `debug` | Detail useful while developing |
| `verbose` | Very detailed tracing |

Choose which levels print when creating the app:

```typescript
const app = await NestFactory.create(AppModule, {
  logger:
    process.env.NODE_ENV === 'production'
      ? ['fatal', 'error', 'warn', 'log']             // no debug noise in production
      : ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'],
});
```

For production, logs should be **structured** (one JSON object per line) so that a log service can search them. The built-in `ConsoleLogger` can print JSON (`new ConsoleLogger({ json: true })`), and in NestJS 12 extra objects passed after the message, such as `this.logger.log('Donor registered', { donorId })`, become structured fields. Chapter 24 (section 24.17) replaces the built-in logger with pino, adds request ids to every line, and redacts secrets.

> **Common mistake:** Logging personal data: full names with phone numbers, blood groups with locations, request bodies "for debugging". BloodBridge handles medical information, and logs are kept for months and seen by more people than the database. Log ids (`donorId`), not people.

> **In one line:** Create one `Logger` per class with the class name as context, use levels deliberately, keep personal data out of logs, and switch to structured JSON logging for production.

> **From the past:** In December 2021 a flaw nicknamed **Log4Shell** was disclosed in Log4j, the most widely used logging library in Java. Log4j looked for special patterns such as `${jndi:...}` inside the text it logged, and could load and run code from a remote server. Attackers only had to get such a string into a log line, for example in a username or a browser's User-Agent header, and many companies spent weeks finding every copy of the library in their systems. Node.js apps were not affected, but the lesson carries over. A logger must treat messages as plain data, user input in logs is attacker input, and logging libraries are dependencies you must keep patched.

## 23.23 Putting it all together: the BloodBridge donors module

This section builds the complete donors feature for BloodBridge, the same API as Chapter 22's Express version, now the NestJS way. Hospitals search donors by blood group and city, filter to donors who are available and outside the 90-day cooldown, sort and page through the results; donors register, update and delete their profiles; a donation is recorded only when the cooldown has passed. Chapter 24 adds authentication, ownership checks and tests on top of exactly these files.

### What the API does

| Method and path | Purpose | Success |
|---|---|---|
| `POST /api/v1/donors` | Register a donor | 201 + donor |
| `GET /api/v1/donors` | Search with filters, sorting and pagination | 200 + `{ data, meta }` |
| `GET /api/v1/donors/:id` | One donor | 200, or 404 |
| `PATCH /api/v1/donors/:id` | Change some fields | 200, or 404 |
| `DELETE /api/v1/donors/:id` | Remove a donor | 204, or 404 |
| `POST /api/v1/donors/:id/donations` | Record a donation (cooldown enforced) | 201, or 409 |

Query parameters for the search:

| Parameter | Example | Meaning |
|---|---|---|
| `bloodGroup` | `O_NEG` | Exact blood group |
| `city` | `lahore` | City, case-insensitive |
| `q` | `ayesha` | Part of the name, case-insensitive |
| `available` | `true` | Only donors who marked themselves available |
| `eligibleOnly` | `true` | Only donors whose last donation was at least 90 days ago |
| `sortBy` | `lastDonationAt` | `createdAt`, `fullName` or `lastDonationAt` |
| `order` | `asc` | `asc` or `desc` |
| `page`, `limit` | `2`, `20` | Page number (from 1) and page size (max 100) |

### Step 1: create the project and install everything

```bash
npx @nestjs/cli@latest new bloodbridge-api --strict -p npm   # choose CommonJS
cd bloodbridge-api
npm install @nestjs/config @nestjs/swagger class-validator class-transformer
npm install @prisma/client @prisma/adapter-pg pg dotenv
npm install -D prisma tsx
npx prisma init --output ../src/generated/prisma
nest g resource donors --no-spec     # REST API, generate CRUD entry points: yes
rm src/app.controller.ts src/app.service.ts src/app.controller.spec.ts  # unused samples
rm -r src/donors/entities                                               # Prisma types instead
```

Then write `.env` and `.env.example` (section 23.18), `prisma.config.ts` and `prisma/schema.prisma` (section 23.19), `src/config/app.config.ts` and `src/config/env.validation.ts` (section 23.18), `src/prisma/` (section 23.19), `src/common/clock.ts` (section 23.9), and run the first migration:

```bash
npx prisma migrate dev --name init && npx prisma generate
```

### Step 2: seed data for development

```typescript
// prisma/seed.ts: run with `npx prisma db seed`
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { BloodGroup, PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

async function main() {
  await prisma.donor.createMany({
    data: [
      { fullName: 'Ayesha Khan', bloodGroup: BloodGroup.O_NEG, city: 'Lahore',
        phone: '+923001234567', lastDonationAt: daysAgo(120) },
      { fullName: 'Bilal Ahmed', bloodGroup: BloodGroup.O_NEG, city: 'Lahore',
        lastDonationAt: daysAgo(30) },                       // still in cooldown
      { fullName: 'Sana Iqbal', bloodGroup: BloodGroup.AB_POS, city: 'Karachi' },
      { fullName: 'Hamza Raza', bloodGroup: BloodGroup.O_NEG, city: 'Lahore',
        isAvailable: false },
    ],
    skipDuplicates: true,                                    // safe to run twice
  });
}

main().finally(() => prisma.$disconnect());
```

### Step 3: the DTOs

```typescript
// src/donors/dto/create-donor.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean, IsEnum, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, Matches,
  MaxLength,
} from 'class-validator';
import { BloodGroup } from '../../generated/prisma/client';

export class CreateDonorDto {
  @ApiProperty({ example: 'Ayesha Khan', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName!: string;

  @ApiProperty({ enum: BloodGroup, enumName: 'BloodGroup', example: BloodGroup.O_NEG })
  @IsEnum(BloodGroup)
  bloodGroup!: BloodGroup;

  @ApiProperty({ example: 'Lahore' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  city!: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @IsOptional()
  @Matches(/^\+92\d{10}$/, { message: 'phone must look like +923001234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 31.5204 })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({ example: 74.3587 })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
```

```typescript
// src/donors/dto/update-donor.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreateDonorDto } from './create-donor.dto';

export class UpdateDonorDto extends PartialType(CreateDonorDto) {}
```

```typescript
// src/donors/dto/record-donation.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional } from 'class-validator';

export class RecordDonationDto {
  @ApiPropertyOptional({ example: '2026-11-07', description: 'Defaults to now' })
  @IsOptional()
  @IsISO8601()
  donatedAt?: string;
}
```

```typescript
// src/donors/dto/list-donors-query.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min,
} from 'class-validator';
import { BloodGroup } from '../../generated/prisma/client';

export const DONOR_SORT_FIELDS = ['createdAt', 'fullName', 'lastDonationAt'] as const;
export type DonorSortField = (typeof DONOR_SORT_FIELDS)[number];

// Query strings are text: 'true' must become true and 'false' must become false
const toBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true' ? true : value === false || value === 'false' ? false : value;

export class ListDonorsQueryDto {
  @ApiPropertyOptional({ enum: BloodGroup, enumName: 'BloodGroup' })
  @IsOptional()
  @IsEnum(BloodGroup)
  bloodGroup?: BloodGroup;

  @ApiPropertyOptional({ example: 'Lahore' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  city?: string;

  @ApiPropertyOptional({ description: 'Part of the name' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  available?: boolean;

  @ApiPropertyOptional({ description: 'Only donors outside the cooldown period' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  eligibleOnly?: boolean;

  @ApiPropertyOptional({ enum: DONOR_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(DONOR_SORT_FIELDS)       // a whitelist: clients cannot sort by arbitrary columns
  sortBy: DonorSortField = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
```

> **Warning:** Never pass a client's `sortBy` straight into a query, even with an ORM. Sorting by an unindexed column on a large table is a cheap denial-of-service, and sorting by a private column (for example `phone`) lets an attacker learn its values by watching the order change. The `@IsIn(DONOR_SORT_FIELDS)` whitelist above allows only the columns you chose.

### Step 4: the service

```typescript
// src/donors/donors.service.ts
import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import appConfig from '../config/app.config';
import { CLOCK, type Clock } from '../common/clock';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDonorDto } from './dto/create-donor.dto';
import { ListDonorsQueryDto } from './dto/list-donors-query.dto';
import { RecordDonationDto } from './dto/record-donation.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';

const DAY_MS = 86_400_000;

// Fields shown in search results: no phone number in lists
const listSelect = {
  id: true,
  fullName: true,
  bloodGroup: true,
  city: true,
  isAvailable: true,
  lastDonationAt: true,
  createdAt: true,
} satisfies Prisma.DonorSelect;

@Injectable()
export class DonorsService {
  private readonly logger = new Logger(DonorsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  async create(dto: CreateDonorDto) {
    try {
      const donor = await this.prisma.donor.create({ data: dto });
      this.logger.log(`Donor registered: ${donor.id}`);       // an id, not a name
      return donor;
    } catch (e) {
      throw this.translate(e);
    }
  }

  async findAll(query: ListDonorsQueryDto) {
    const { bloodGroup, city, q, available, eligibleOnly, sortBy, order, page, limit } = query;

    const where: Prisma.DonorWhereInput = {
      ...(bloodGroup && { bloodGroup }),
      ...(city && { city: { equals: city, mode: 'insensitive' } }),
      ...(q && { fullName: { contains: q, mode: 'insensitive' } }),
      ...(available !== undefined && { isAvailable: available }),
      ...(eligibleOnly && {
        OR: [{ lastDonationAt: null }, { lastDonationAt: { lte: this.cooldownCutoff() } }],
      }),
    };

    // Run the count and the page in one transaction so they agree with each other
    const [total, data] = await this.prisma.$transaction([
      this.prisma.donor.count({ where }),
      this.prisma.donor.findMany({
        where,
        select: listSelect,
        orderBy: [{ [sortBy]: order }, { id: 'asc' }], // id breaks ties: stable pages
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const donor = await this.prisma.donor.findUnique({ where: { id } });
    if (!donor) throw new NotFoundException(`Donor ${id} not found`);
    return donor;
  }

  async update(id: string, dto: UpdateDonorDto) {
    try {
      return await this.prisma.donor.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.translate(e, id);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.donor.delete({ where: { id } });
    } catch (e) {
      throw this.translate(e, id);
    }
  }

  async recordDonation(id: string, dto: RecordDonationDto) {
    const donor = await this.findOne(id);
    const donatedAt = dto.donatedAt ? new Date(dto.donatedAt) : this.clock.now();

    if (donor.lastDonationAt) {
      const days = Math.floor((donatedAt.getTime() - donor.lastDonationAt.getTime()) / DAY_MS);
      const cooldown = this.app.donorCooldownDays;
      if (days < cooldown) {
        throw new ConflictException(
          `Donor can donate again in ${cooldown - days} day(s)`,
        );
      }
    }

    return this.prisma.donor.update({
      where: { id },
      data: { lastDonationAt: donatedAt },
      select: listSelect,
    });
  }

  /** Donations on or before this date are outside the cooldown. */
  private cooldownCutoff(): Date {
    return new Date(this.clock.now().getTime() - this.app.donorCooldownDays * DAY_MS);
  }

  /** Turn known Prisma errors into HTTP exceptions (Chapter 24 centralises this). */
  private translate(e: unknown, id?: string): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2002') return new ConflictException('Phone number already registered');
      if (e.code === 'P2025') return new NotFoundException(`Donor ${id} not found`);
    }
    return e; // unknown errors stay unknown: the client gets a generic 500
  }
}
```

> **Note:** The two queries inside `$transaction([...])` run in one database transaction, so `total` and `data` come from the same snapshot even while other donors register. Offset pagination (`skip`/`take`) is simple and fine for the first few hundred pages. For very large tables or infinite scrolling, keyset (cursor) pagination is faster; Chapter 28 and Chapter 31 explain it.

### Step 5: the controller

```typescript
// src/donors/donors.controller.ts
import {
  Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query,
} from '@nestjs/common';
import {
  ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse,
  ApiOkResponse, ApiOperation, ApiTags,
} from '@nestjs/swagger';
import { DonorsService } from './donors.service';
import { CreateDonorDto } from './dto/create-donor.dto';
import { ListDonorsQueryDto } from './dto/list-donors-query.dto';
import { RecordDonationDto } from './dto/record-donation.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';

@ApiTags('donors')
@Controller({ path: 'donors', version: '1' })
export class DonorsController {
  constructor(private readonly donorsService: DonorsService) {}

  @Post()
  @ApiOperation({ summary: 'Register a donor' })
  @ApiCreatedResponse({ description: 'The created donor' })
  @ApiConflictResponse({ description: 'Phone number already registered' })
  create(@Body() dto: CreateDonorDto) {
    return this.donorsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Search donors with filters, sorting and pagination' })
  @ApiOkResponse({ description: '{ data: Donor[], meta: { page, limit, total, totalPages } }' })
  findAll(@Query() query: ListDonorsQueryDto) {    // the whole query string, validated
    return this.donorsService.findAll(query);
  }

  @Get(':id')
  @ApiNotFoundResponse({ description: 'No donor with this id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.donorsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDonorDto) {
    return this.donorsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.donorsService.remove(id);
  }

  @Post(':id/donations')
  @ApiOperation({ summary: 'Record a donation; enforces the cooldown' })
  @ApiConflictResponse({ description: 'Donor is still in the cooldown period' })
  recordDonation(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RecordDonationDto) {
    return this.donorsService.recordDonation(id, dto);
  }
}
```

The controller contains no logic at all: every method is one line. That is the goal.

### Step 6: the module, the root module and `main.ts`

```typescript
// src/donors/donors.module.ts
import { Module } from '@nestjs/common';
import { CLOCK } from '../common/clock';
import { DonorsController } from './donors.controller';
import { DonorsService } from './donors.service';

@Module({
  controllers: [DonorsController],
  providers: [
    DonorsService,
    { provide: CLOCK, useValue: { now: () => new Date() } },
  ],
  exports: [DonorsService],       // the requests module (blood requests) will use it
})
export class DonorsModule {}
```

```typescript
// src/app.module.ts
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import appConfig from './config/app.config';
import { validateEnv } from './config/env.validation';
import { DonorsModule } from './donors/donors.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true,
      load: [appConfig],
      validate: validateEnv,
    }),
    PrismaModule,
    DonorsModule,
  ],
  providers: [{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*splat}');
  }
}
```

```typescript
// src/main.ts
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: isProd
      ? ['fatal', 'error', 'warn', 'log']
      : ['fatal', 'error', 'warn', 'log', 'debug'],
  });

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();

  if (!isProd) {
    const config = new DocumentBuilder()
      .setTitle('BloodBridge API')
      .setDescription('Donor search and registration')
      .setVersion('1.0')
      .build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  Logger.log(`BloodBridge API on http://localhost:${port}/api/v1`, 'Bootstrap');
}
void bootstrap();
```

### Step 7: run and try it

```bash
npx prisma db seed
npm run start:dev
```

```text
[Nest] LOG [PrismaService] Connected to PostgreSQL
[Nest] LOG [RoutesResolver] DonorsController {/api/donors} (version: 1):
[Nest] LOG [RouterExplorer] Mapped {/api/donors, POST} (version: 1) route
[Nest] LOG [RouterExplorer] Mapped {/api/donors, GET} (version: 1) route
[Nest] LOG [RouterExplorer] Mapped {/api/donors/:id, GET} (version: 1) route
[Nest] LOG [RouterExplorer] Mapped {/api/donors/:id, PATCH} (version: 1) route
[Nest] LOG [RouterExplorer] Mapped {/api/donors/:id, DELETE} (version: 1) route
[Nest] LOG [RouterExplorer] Mapped {/api/donors/:id/donations, POST} (v1) route
[Nest] LOG [Bootstrap] BloodBridge API on http://localhost:3000/api/v1
```

```bash
API=http://localhost:3000/api/v1

# Search: O-negative, Lahore, available, outside the cooldown, oldest donation first
curl -s "$API/donors?bloodGroup=O_NEG&city=lahore&available=true&eligibleOnly=true\
&sortBy=lastDonationAt&order=asc"
# {"data":[{"id":"…","fullName":"Ayesha Khan","bloodGroup":"O_NEG","city":"Lahore",…}],
#  "meta":{"page":1,"limit":20,"total":1,"totalPages":1}}
# Bilal is in cooldown and Hamza is unavailable, so only Ayesha is returned.

# Register a donor
curl -s -X POST "$API/donors" -H 'Content-Type: application/json' \
  -d '{"fullName":"Zainab Ali","bloodGroup":"B_POS","city":"Multan","phone":"+923331112233"}'

# Validation errors: 400 with a list of messages
curl -s -X POST "$API/donors" -H 'Content-Type: application/json' -d '{"bloodGroup":"B+"}'

# A bad id format: 400 from ParseUUIDPipe, before the database is touched
curl -s "$API/donors/123"

# Record a donation twice: the second call is refused with 409
curl -s -X POST "$API/donors/<id>/donations" -H 'Content-Type: application/json' -d '{}'
curl -s -X POST "$API/donors/<id>/donations" -H 'Content-Type: application/json' -d '{}'
# {"message":"Donor can donate again in 90 day(s)","error":"Conflict","statusCode":409}
```

Open `http://localhost:3000/docs` to see every route, DTO and enum, and to try them in the browser.

### Step 8: how one request flows through the files

```text
GET /api/v1/donors?bloodGroup=O_NEG&city=lahore&page=1
 │
 ├─ RequestIdMiddleware          (common/middleware)
 │    adds X-Request-Id
 ├─ no guards yet: Chapter 24 adds JwtAuthGuard and RolesGuard
 ├─ LoggingInterceptor, before   (common/interceptors)
 │    starts the timer
 ├─ ValidationPipe, global       (main.ts)
 │    query -> ListDonorsQueryDto, page '1' -> 1, enum checked
 ├─ DonorsController.findAll     (donors.controller.ts)
 │    one line: call the service
 ├─ DonorsService.findAll        (donors.service.ts)
 │    builds where, orderBy, skip and take
 ├─ PrismaService                (prisma/)
 │    COUNT + SELECT in one transaction, through the pg pool
 ├─ PostgreSQL
 │    uses the (bloodGroup, city) index
 ├─ LoggingInterceptor, after
 │    logs "GET ... 12ms"
 └─ Nest serialises { data, meta } to JSON  ->  200 OK
```

### Step 9: the clients

The Flutter app calls the API with Dio (Chapter 20). The query parameters map one-to-one onto the DTO:

```dart
// lib/data/donors_api.dart
final response = await dio.get<Map<String, dynamic>>(
  '/api/v1/donors',
  queryParameters: {
    'bloodGroup': 'O_NEG',
    'city': city,
    'eligibleOnly': true,     // Dio sends "true"; the DTO's @Transform turns it into a boolean
    'page': page,
  },
);
final donors = (response.data!['data'] as List).map((j) => Donor.fromJson(j)).toList();
final totalPages = response.data!['meta']['totalPages'] as int;
```

The Next.js hospital dashboard calls the same endpoint from a Server Component (Chapter 17), with types generated from `/docs-json` as shown in section 23.21.

> **Real-world example:** **Pillpoint** uses exactly this module shape for pharmacy stock: `GET /api/v1/stock?medicine=panadol&city=karachi&inStock=true&sortBy=price&order=asc&page=1`. The `ListStockQueryDto` whitelists `sortBy` to `price`, `updatedAt` and `pharmacyName`, caps `limit` at 50, and the service builds a Prisma `where` the same way. Copying a well-built module for a new feature is normal NestJS practice, and it works because every module has the same shape.

> **Real-world example:** In **NOX**, the `devices` module follows the same pattern, plus the `ApiKeyGuard` from section 23.13 on `POST /api/v1/devices/heartbeat`. The admin panel's device list is the same filter, sort and paginate query (`status=offline&groupId=...&sortBy=lastSeenAt`), while live positions arrive over Socket.IO (Chapter 25) from a gateway that injects the same `DevicesService`, which is exactly why the logic lives in the service and not in the controller.

### Step 10: build and run for production

```bash
npm run build                  # tsc -> dist/
npx prisma migrate deploy      # apply committed migrations (never `migrate dev` in prod)
NODE_ENV=production node dist/main
```

Chapter 24 continues from here: authentication and roles, ownership checks, rate limiting, health checks, structured logging, tests against a real database, and a Docker image.

> **In one line:** A complete NestJS feature is a module with a thin controller, a service holding the business rules and Prisma queries, DTOs that validate every input, and app-wide configuration, versioning, validation and documentation set up once in `AppModule` and `main.ts`.

## NestJS fundamentals cheat sheet

| Goal | Code or command |
|---|---|
| New project | `npx @nestjs/cli@latest new my-api --strict` |
| New feature (module + controller + service + DTOs) | `nest g resource donors` |
| Preview generated files | `nest g resource donors --dry-run` |
| Run in watch mode / production | `npm run start:dev` · `npm run build && node dist/main` |
| A route | `@Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string)` |
| Body, query, header | `@Body() dto: CreateDonorDto` · `@Query() q: ListDto` · `@Headers('x-client')` |
| Change status | `@HttpCode(204)` |
| Inject a service | `constructor(private readonly donors: DonorsService) {}` |
| Use another module's provider | Export it there, import that module here |
| Constant or mock provider | `{ provide: CLOCK, useValue: { now: () => new Date() } }` + `@Inject(CLOCK)` |
| Provider built from config | `{ provide: X, inject: [ConfigService], useFactory: (c) => ... }` |
| Break a cycle (last resort) | `@Inject(forwardRef(() => OtherService))` |
| Validate all input | `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))` |
| Update DTO | `class UpdateDto extends PartialType(CreateDto) {}` |
| Expected error | `throw new NotFoundException('Donor not found')` |
| Global guard with DI | `{ provide: APP_GUARD, useClass: MyGuard }` |
| Route metadata | `export const Flag = Reflector.createDecorator<boolean>()` |
| Middleware on every route | `consumer.apply(Mw).forRoutes('{*splat}')` |
| Config value | `config.getOrThrow<string>('DATABASE_URL')` |
| Prefix and versions | `app.setGlobalPrefix('api')` · `app.enableVersioning({ type: VersioningType.URI })` |
| Swagger UI | `SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, cfg))` |
| Logger | `private readonly logger = new Logger(DonorsService.name)` |
| Prisma | `npx prisma migrate dev --name x` · `npx prisma generate` · `npx prisma migrate deploy` |

## Chapter summary

- **NestJS** is a TypeScript framework, created by Kamil Myśliwiec and first released in 2017, that runs on Express (or Fastify) and adds modules, dependency injection and a fixed request pipeline, so every backend has the same shape.
- The **Nest CLI** creates projects (`nest new`) and feature folders (`nest g resource`) that follow the conventions and are registered automatically.
- Projects are organised by **feature folders**. `main.ts` bootstraps the app with `NestFactory.create(AppModule)`. `experimentalDecorators` and `emitDecoratorMetadata` must stay on, because DI reads constructor types from emitted metadata.
- **Decorators** attach metadata to classes, methods, properties and parameters; NestJS reads it during bootstrap to build routes and the dependency graph.
- **Modules** group controllers and providers. Providers are private unless **exported**, and consumers must **import** the module. `@Global()` is for infrastructure only. **Dynamic modules** (`forRoot`, `register`) accept options.
- **Controllers** map HTTP routes to methods and stay thin. **Services** hold business logic and are injected through constructors.
- The **DI container** maps tokens to recipes: `useClass`, `useValue`, `useFactory` (optionally async, with `inject`) and `useExisting`. Interfaces need symbol or string tokens with `@Inject()`. Providers are singletons by default; request scope bubbles up and costs performance. Fix circular dependencies by extracting a shared provider; `forwardRef` is a last resort. Lifecycle hooks run code at start-up and shutdown.
- **DTOs** with class-validator decorators plus a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) validate every input and prevent mass assignment. Query strings are always strings: convert numbers with `@Type(() => Number)` and booleans explicitly.
- **Pipes** validate or convert single arguments (`ParseUUIDPipe`, `ParseIntPipe`, custom pipes). **Exception filters** format errors; throw built-in `HttpException` subclasses for expected failures. **Guards** decide whether a request may reach a handler and can read route metadata with `Reflector`. **Interceptors** wrap handler calls with RxJS. **Middleware** processes raw requests before routing.
- The **request lifecycle** is fixed: middleware → guards → interceptors (before) → pipes → handler → interceptors (after), with exception filters catching anything thrown. Register global blocks that need DI with `APP_GUARD`, `APP_INTERCEPTOR`, `APP_FILTER` and `APP_PIPE`.
- **`@nestjs/config`** loads and validates environment variables at start-up and exposes them through `ConfigService` and typed `registerAs` namespaces.
- **Prisma** is wrapped in a global singleton `PrismaService` that extends `PrismaClient`, uses the `pg` driver adapter, connects in `onModuleInit` and disconnects in `onModuleDestroy`.
- A full CRUD module adds **pagination** (`skip`/`take` plus a count in one transaction), **filtering** (a Prisma `where` built from an optional query DTO) and **sorting** (a whitelisted `sortBy` with an `id` tie-breaker).
- `setGlobalPrefix('api')` and **URI versioning** keep old mobile clients working; **`@nestjs/swagger`** generates OpenAPI docs and a UI from the code; the built-in **`Logger`** gives per-class, levelled logs.

## Key terms

| Term | Simple meaning |
|---|---|
| NestJS | A TypeScript backend framework with modules and dependency injection, running on Express or Fastify |
| Nest CLI | The `nest` command that creates projects, generates files and builds the app |
| Schematic | A template the CLI uses to generate a kind of file |
| Bootstrap | Starting the app: building the module graph and listening for requests |
| Decorator | A function, written `@Name()`, that attaches behaviour or metadata to a class or member |
| Metadata | Extra information stored on classes by decorators and read later by the framework |
| Module | A class with `@Module()` grouping one feature's controllers and providers |
| Root module | `AppModule`, the top of the module tree |
| Global module | A module whose exports are available everywhere without importing it |
| Dynamic module | A module created by a static method such as `forRoot(options)` |
| Controller | A class that receives HTTP requests for a path and returns responses |
| Provider | Anything the DI container can create and inject |
| Service | A provider that holds business logic |
| Dependency injection (DI) | Receiving the objects a class needs from outside instead of creating them |
| DI container / injector | The part of NestJS that creates providers and passes them to each other |
| Injection token | The key the container uses to find a provider: a class, string or symbol |
| Custom provider | A provider defined with `useClass`, `useValue`, `useFactory` or `useExisting` |
| Scope | How long a provider instance lives: singleton, per request, or per consumer |
| Circular dependency | Two providers or modules that need each other |
| `forwardRef` | A helper that lets the container resolve a circular reference lazily |
| Lifecycle hook | A method Nest calls at a fixed moment, such as `onModuleInit` |
| DTO | A class describing and validating the data a client sends |
| Mass assignment | A client setting fields it should not, by sending extra properties |
| Pipe | A class that validates or converts one handler argument |
| Exception filter | A class that turns thrown exceptions into HTTP responses |
| Guard | A class that decides whether a request may reach its handler |
| Interceptor | A class that wraps the handler call to act before and after it |
| Middleware | A function that processes the raw request before routing |
| `ExecutionContext` | An object describing the current request and the controller and handler it targets |
| `Reflector` | A helper that reads metadata attached to handlers and classes |
| Request lifecycle | The fixed order in which middleware, guards, interceptors, pipes, handlers and filters run |
| `ConfigService` | The injectable service that returns validated configuration values |
| `PrismaService` | A provider that extends Prisma Client and follows the app's lifecycle |
| Driver adapter | The Prisma component that talks to the database through a driver such as `pg` |
| API versioning | Serving several versions of the same routes, such as `/v1` and `/v2` |
| OpenAPI / Swagger | A standard description of a REST API / the tools and UI that display it |

## Exercises

1. Create a project with `nest new practice-api --strict`, choose CommonJS, and run it. Change `AppService.getHello()` to return your name and watch the server restart. Then run `npm run build` and start the compiled app with `node dist/main`.
2. Run `nest g resource cities --dry-run`, then without `--dry-run`. List every file created and every existing file that was changed, using `git status` and `git diff`.
3. Write a `CitiesController` with `GET /cities`, `GET /cities/:slug`, and `GET /cities/popular`. Declare `popular` after `:slug` first and explain what happens, then fix the order.
4. Add `GET /cities/:id` using `ParseIntPipe`, and send `/cities/abc`. Then make the pipe answer with 422 instead of 400.
5. Write a `CreateCityDto` with a required `name` (2 to 60 characters), a `province` limited to Punjab, Sindh, KP, Balochistan, GB and AJK, and an optional `population` (positive integer). Send a request with an extra `isCapital` field with and without `forbidNonWhitelisted` and compare the results.
6. Create a `CLOCK` provider with `useValue` and a `GreetingService` that returns "Good morning" before 12:00 and "Good afternoon" otherwise. Change the `useValue` to a fixed date and prove that the greeting changes without touching the service.
7. Create a `GeoModule` that provides an abstract `Geocoder` with `useClass` choosing between a fake and a "real" implementation based on an environment variable. Inject it into a controller and show which implementation runs.
8. Make two services depend on each other and read the exact error message Nest prints. Fix it once with `forwardRef`, then fix it properly by extracting a third service, and remove `forwardRef`.
9. Write a `TimingInterceptor` that adds an `X-Response-Time` header with the handler's duration, and register it globally with `APP_INTERCEPTOR`. Check the header with `curl -i`.
10. Write a guard and a `@Maintenance()` metadata decorator using `Reflector.createDecorator`, so that routes marked with it return 503 when `MAINTENANCE=true`. Register the guard globally through DI.
11. Add log lines to one middleware, one guard, one interceptor (before and after), one pipe and one handler, then send a request and confirm the order matches section 23.17. Send an invalid body and note which ones still run.
12. Add `@nestjs/config` with a validation function so that the app refuses to start without `DATABASE_URL`. Remove the variable, start the app, and copy the error message.
13. Build the donors module from section 23.23 yourself. Add a `minDaysSinceDonation` query parameter and a `GET /api/v1/donors/stats` route that returns the number of donors per blood group using Prisma `groupBy`, documented in Swagger.
14. Add `/api/v2/donors` that returns each donor's `bloodGroup` as display text ("O-", "AB+") while `/api/v1/donors` keeps the enum values. Explain in two sentences why v1 must keep working.

## Interview questions

> **Interview:** What problems does NestJS solve compared with plain Express?

Express is a minimal routing and middleware library that leaves architecture to each team, so large Express codebases differ in structure, wiring and conventions, and are hard to test because dependencies are created and passed around by hand. NestJS runs on top of Express or Fastify and adds an enforced architecture: features are modules, HTTP handling is in controllers, business logic is in injectable providers, and a dependency injection container creates and wires every object. It also gives named building blocks with a fixed execution order for cross-cutting concerns: pipes for validation, guards for authorisation, interceptors for wrapping calls, filters for errors and middleware for raw requests. The result is consistent, testable code that new developers can navigate quickly, at the cost of a steeper learning curve and more files.

> **Interview:** Explain dependency injection in NestJS. How does the container know what to inject?

Dependency injection means a class declares its dependencies, usually as constructor parameters, and receives them from outside instead of creating them. In NestJS, classes are registered as providers in modules. Because the TypeScript options `experimentalDecorators` and `emitDecoratorMetadata` are enabled, the compiler records the constructor parameter types of every decorated class as `design:paramtypes` metadata. During bootstrap, the container reads that metadata, uses each type as an injection token, looks up the provider registered for it in the current module or in exported providers of imported modules, creates instances in dependency order and caches them. For tokens that are not classes, such as interfaces represented by symbols, you use `@Inject(TOKEN)`. By default each provider is a singleton shared by the whole application.

> **Interview:** What are the different kinds of custom providers, and when would you use each?

`useClass` maps a token to a class the container instantiates, which is useful for swapping implementations, such as a real or fake geocoder behind an abstract class token. `useValue` maps a token to a ready-made value: constants, configuration objects or mock objects in tests. `useFactory` maps a token to a function, optionally `async`, whose arguments are other providers listed in `inject`; it is used to build clients from configuration, such as a database or SMS client. `useExisting` creates an alias so two tokens resolve to the same instance. All of them can use class, string or symbol tokens, and non-class tokens are injected with `@Inject()`.

> **Interview:** Describe the NestJS request lifecycle.

An incoming request first passes through middleware: globally registered Express middleware, then module-bound middleware. Then guards run, global, then controller-level, then route-level; if any guard returns false or throws, the request stops. Next, interceptors run their "before" logic in the same order and call `next.handle()`. Pipes then run for each handler argument, global, controller, route and parameter-level, validating and transforming inputs. The handler runs and usually calls services. The returned value flows back through the interceptors' "after" logic in reverse order, and Nest sends the response. If an exception is thrown at any point after middleware, exception filters handle it, starting with the most specific route-level filter and falling back to global filters and the built-in handler.

> **Interview:** What is the difference between middleware, guards and interceptors? Where would you put authentication?

Middleware runs before routing with access only to the request, the response and `next`; it does not know which handler will run, which suits generic tasks such as request ids or body parsing. Guards run after routing and receive an `ExecutionContext` that exposes the target controller and handler, so they can read route metadata like `@Public()` or `@Roles()`; their only job is to allow or deny the request. Interceptors wrap the handler call, so they can run code before and after it, transform the result or the error, add timeouts, or return cached data without calling the handler. Authentication and authorisation belong in guards, because they must happen before validation and business logic and often depend on per-route metadata.

> **Interview:** How does `ValidationPipe` work, and what do `whitelist`, `forbidNonWhitelisted` and `transform` do?

`ValidationPipe` reads the declared type of a handler parameter, such as `CreateDonorDto`, uses class-transformer to convert the plain request object into an instance of that class, and runs class-validator against the decorators on its properties. If there are errors, it throws a `BadRequestException` listing every message; otherwise it passes the value on. `whitelist` removes properties that have no validation decorator, `forbidNonWhitelisted` rejects the request when such properties are present, which prevents mass assignment of fields like `role` or `userId`. `transform` makes the handler receive the DTO instance instead of the plain object and converts primitive parameters to their declared types, so defaults and `@Type()` conversions apply.

> **Interview:** What are injection scopes, and why should most providers stay singletons?

NestJS providers have three scopes. The default singleton scope creates one instance for the whole application at start-up. Request scope creates a new instance for every incoming request, which lets it inject the request object. Transient scope creates a new instance for each consumer that injects it. Request scope bubbles up the dependency chain: any controller or provider that depends on a request-scoped provider also becomes request-scoped, so whole graphs are rebuilt per request, which costs memory and latency under load. Most per-request data, such as the current user, should therefore be passed as method arguments or extracted by parameter decorators, keeping providers singletons. Singletons must also never store per-request state in fields, because concurrent requests would overwrite each other's values.

> **Interview:** How do you handle a circular dependency between two services?

First recognise it: Nest reports that it cannot resolve a dependency at a given index, or names a circular dependency between modules. The quick fix is `forwardRef()`: inject with `@Inject(forwardRef(() => OtherService))` on both sides and, if the modules also import each other, use `imports: [forwardRef(() => OtherModule)]`, so the container resolves the reference after both classes exist. The better fix is architectural, because a cycle usually means responsibilities are mixed: extract the logic both services need into a third provider and module that both depend on, which turns the graph back into a tree. It is also worth checking for barrel `index.ts` imports, which can create apparent cycles at the file level even when the classes do not depend on each other.

> **Interview:** How would you integrate Prisma into a NestJS application?

Create a `PrismaService` that extends `PrismaClient`, passes the driver adapter or connection settings to `super()`, implements `OnModuleInit` to call `$connect()` so database problems appear at start-up, and implements `OnModuleDestroy` to call `$disconnect()` on shutdown together with `app.enableShutdownHooks()`. Register it in a `PrismaModule`, export it, and usually mark that module `@Global()` because almost every feature needs it. Feature services inject `PrismaService` through their constructors, so the whole app shares one client and one connection pool. Known Prisma errors such as P2002 for unique violations and P2025 for missing records are translated into HTTP exceptions, ideally in one global exception filter, and the connection URL comes from validated configuration.

> **Interview:** How do you implement pagination, filtering and sorting safely in a NestJS endpoint?

Define a query DTO with optional, validated fields: filters such as enums and strings with length limits, `page` and `limit` converted with `@Type(() => Number)`, a maximum `limit` such as 100, and `sortBy` restricted to a whitelist of indexed, non-sensitive columns with `@IsIn`, plus `order` limited to `asc` or `desc`. Booleans need explicit conversion because `'false'` is a truthy string. The service builds a typed Prisma `where` object only from fields that are present, runs `count` and `findMany` with `skip`, `take` and an `orderBy` that includes a unique tie-breaker such as `id` inside one transaction, selects only the fields the client needs, and returns the data with metadata such as total and total pages. For very large datasets or infinite scroll, keyset pagination with a cursor replaces offsets.
