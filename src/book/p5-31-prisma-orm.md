# Chapter 31: Prisma ORM

Chapters 27 to 29 taught you to think in tables, write SQL by hand and run PostgreSQL in production. In real projects you rarely send SQL strings from every service. You use a layer between your TypeScript code and the database that knows your tables, checks your queries at compile time, creates and tracks schema changes, and turns rows into typed objects. In your stack that layer is **Prisma**. Every NestJS service in this book, from the BloodBridge donors module (Chapter 23) to the refresh tokens of Chapter 24, talks to PostgreSQL through it.

Prisma looks simple at first: write a model, run one command, call `prisma.donor.findMany()`. The difficulty comes later. A migration drops a column full of data because you renamed a field. A list page sends 101 queries instead of 2. A transaction holds a lock for ten seconds. The API returns `passwordHash` because `findUnique` returned every column. Two users book the last blood bag at the same moment. This chapter explains Prisma from the first `prisma init` to these production problems, so you know what each line does and what SQL it sends.

We use **Prisma 7**, the same version as Chapters 23 and 24, with `prisma.config.ts`, the `prisma-client` generator and the PostgreSQL driver adapter. Section 31.25 explains the older setup you will see in tutorials and what is changing with Prisma 8.

**What you will learn in this chapter**

- What an ORM is, the problem it solved and what it costs you
- ORM vs query builder vs raw SQL, and Prisma vs TypeORM vs Drizzle vs Sequelize
- How Prisma 7 works inside: schema, migration engine, generated client, query compiler and driver adapter
- Installing Prisma 7, `prisma init`, and every field of `prisma.config.ts` and `schema.prisma`
- Models, field types, native database types and every common attribute
- Enums and relations: one-to-one, one-to-many, many-to-many (implicit and explicit), self-relations and referential actions
- Migrations: `migrate dev`, `migrate deploy`, `migrate reset`, `db push`, editing migration SQL, baselining and team workflow
- Prisma Client CRUD in depth: filters, `select`, `include`, `omit`, sorting, offset and cursor pagination, upserts and atomic updates
- Nested writes, relation filters (`some`, `every`, `none`), counts, `aggregate` and `groupBy`
- Transactions: sequential, interactive, isolation levels and optimistic concurrency
- Raw SQL safely with `$queryRaw` tagged templates, including a PostGIS radius search
- Client extensions, error codes such as `P2002`, and turning them into HTTP responses
- Prisma in NestJS and Next.js, seeding, Prisma Studio, performance, connection pools and testing
- Version notes: Prisma 6, 7 and the Prisma 8 release candidate

> **Analogy:** Think of PostgreSQL as a large warehouse whose staff speak only one language, SQL. Prisma is a trained interpreter who stands at the door. You give the interpreter a typed order form (`findMany({ where: { city: 'Lahore' } })`). The interpreter checks the form before you hand it over (the TypeScript compiler), translates it into SQL, collects the goods and packs them into labelled boxes (typed objects). The schema file is the warehouse map that both of you share. We will come back to this interpreter throughout the chapter.

## 31.1 What an ORM is and the problem it solved

A relational database stores **rows** in **tables**. Your application works with **objects**: a `donor` with a `bloodGroup` and a list of `donations`. Moving data between these two shapes is tedious. You write SQL as a string, send parameters, receive rows with snake_case column names, convert types (a `timestamptz` becomes a `Date`, a `numeric` becomes a string or a decimal), and assemble related rows into nested objects by hand.

An **ORM** (Object-Relational Mapper) is a library that does this translation for you. You describe your data once, and the ORM:

- generates SQL for common operations (insert, select, update, delete)
- maps rows to objects and objects to rows
- loads related data (a donor with her donations)
- usually manages schema changes through **migrations**

The mismatch between tables and objects even has a name: the **object-relational impedance mismatch**. Tables have no nesting, no inheritance and no object identity; objects have no foreign keys and no joins. Every ORM is a set of decisions about how to bridge that gap.

> **The problem it solved:** In the 1990s, enterprise Java and .NET applications were full of hand-written SQL and copy-pasted code that turned result sets into objects. Every new column meant editing dozens of files, and typos in SQL strings were found only at runtime. Mapping tools appeared to remove this repetition. **Hibernate** for Java (started by Gavin King in 2001) made the idea mainstream, and **Ruby on Rails** (2004) popularised the **Active Record** pattern, where a class such as `Donor` both holds data and saves itself. Node.js gained **Sequelize** and later **TypeORM**, both following those older designs. **Prisma** grew out of the company behind the Graphcool backend service and became a standalone TypeScript ORM, with Prisma 2 reaching general availability in 2020. Its idea was different: instead of classes with decorators, you write a separate schema file and a code generator produces a fully typed client, so the compiler catches a wrong field name before the code runs.

### What an ORM gives you

| Benefit | What it means in practice |
|---|---|
| Type safety | `prisma.donor.findMany({ where: { bloodgroup: 'O_NEG' } })` fails to compile because the field is `bloodGroup` |
| Less repetitive code | No hand-written `INSERT ... VALUES ($1, $2, ...)` for every table |
| Safe parameters by default | Values are always sent as parameters, so normal queries cannot be SQL-injected |
| Relations | Load a donor with her donations in one call, write nested records in one call |
| Migrations | Schema changes are files in Git, applied the same way on every machine |
| Portability | The same queries can run on PostgreSQL, MySQL, SQLite or SQL Server (rarely needed in practice) |

### What an ORM costs you

| Cost | What it means in practice |
|---|---|
| Hidden SQL | A short call can produce a slow query or many queries (the N+1 problem, section 31.23) |
| Lowest common denominator | Database-specific features (PostGIS, window functions, `FOR UPDATE`) may need raw SQL |
| Another thing to learn | Its query language, its migration rules and its error codes |
| Abstraction leaks | You still need to understand indexes, transactions and locks (Chapter 29) |
| Dependency | Upgrades can change behaviour, as Prisma 7 did (section 31.25) |

> **Key idea:** An ORM does not replace SQL knowledge. It removes the boring 80 per cent of SQL so you can spend your attention on the 20 per cent that needs care. The developers who use Prisma best are the ones who can predict the SQL it will send.

### ORM vs query builder vs raw SQL

There are three ways to talk to a relational database from TypeScript.

```typescript
// 1. Raw SQL with the pg driver (Chapter 22): you write the SQL, you map the rows
const { rows } = await pool.query(
  'SELECT id, full_name FROM donors WHERE city = $1 AND blood_group = $2 LIMIT 20',
  ['Lahore', 'O_NEG'],
);
// rows is any[]: TypeScript does not know the columns

// 2. A query builder (Kysely, Knex, Drizzle's core API): SQL-shaped code, built step by step
const donors = await db
  .selectFrom('donors')
  .select(['id', 'full_name'])
  .where('city', '=', 'Lahore')
  .where('blood_group', '=', 'O_NEG')
  .limit(20)
  .execute();

// 3. An ORM (Prisma): you describe what you want, not how to join
const donors2 = await prisma.donor.findMany({
  where: { city: 'Lahore', bloodGroup: 'O_NEG' },
  select: { id: true, fullName: true },
  take: 20,
});
```

> **Difference:** **ORM vs query builder vs raw SQL.** **Raw SQL** gives full control and full database power, but no type checking and manual mapping. A **query builder** is SQL written as chained function calls: you still think in `SELECT`, `JOIN` and `WHERE`, but the builder checks names and types and escapes values. An **ORM** works one level higher: you think in models and relations, and it decides the SQL. Use an ORM for the everyday CRUD of an application, a query builder when you want SQL-shaped control with types, and raw SQL for reports, geospatial queries and performance-critical paths. Mature projects often use two of them: Prisma for most queries and `$queryRaw` for the rest.

> **In one line:** An ORM maps tables to typed objects and generates the routine SQL, at the price of hiding the SQL you still need to understand.

> **From the past:** In 2006 the developer and writer **Ted Neward** published an essay called "The Vietnam of Computer Science" about object-relational mapping. He argued that ORMs make early progress easy and then draw a project into ever more effort, because objects and tables do not fit each other naturally. This gap is called the **object-relational impedance mismatch**: objects form graphs with references and inheritance, while tables hold rows linked by values. Jeff Atwood brought the essay to a wide audience on his Coding Horror blog. Twenty years later ORMs are everywhere, but the warning still holds. The lesson for you: use an ORM for routine work, and switch to SQL early when a query starts to fight the tool.

## 31.2 Prisma vs TypeORM vs Drizzle vs Sequelize

You will meet all four in job descriptions and older codebases.

| | Prisma | TypeORM | Drizzle | Sequelize |
|---|---|---|---|---|
| Where models live | `schema.prisma` file | TypeScript classes with decorators | TypeScript functions (`pgTable`) | JavaScript classes / `define()` |
| Type safety | Generated, very strong | Partial: decorators can drift from the database | Strong, inferred from TS | Weak (types added on top) |
| Query style | Object API (`findMany`) | Repository, Active Record and a query builder | SQL-like builder plus a relational API | Model methods |
| Migrations | Generated from schema diff (SQL files) | Generated from entities or hand-written | `drizzle-kit` generates SQL | Hand-written JS migrations |
| Raw SQL | `$queryRaw` tagged templates | `query()` | `sql` template tag, first-class | `query()` |
| Learning curve | Low | Medium | Medium (needs SQL knowledge) | Medium |
| Typical use | NestJS, Next.js, most new TS backends | Older NestJS projects, Java-style teams | Serverless and edge apps, SQL-first teams | Older Express apps |

> **Difference:** **Prisma vs TypeORM.** TypeORM describes tables with decorators on classes (`@Entity()`, `@Column()`), which feels natural in NestJS but lets the class and the database disagree silently, and its relation types are often `any`-like in practice. Prisma keeps one schema file as the single source of truth and generates both the SQL migrations and the client types from it, so the types always match the database you migrated. Choose TypeORM when you join a project that already uses it; choose Prisma for new projects in your stack.

> **Difference:** **Prisma vs Drizzle.** Drizzle defines tables in TypeScript and its queries look like SQL, which SQL-confident developers love, and it has no generation step. Prisma has a separate schema language and a generation step, but its query API is easier for juniors, its nested writes and relation filters save a lot of code, and its migration workflow is very mature. Both are good choices in 2026; this book uses Prisma because your projects and most NestJS teams use it.

> **Difference:** **Data Mapper vs Active Record.** In **Active Record** (Rails, Sequelize, TypeORM's `BaseEntity`), a model object saves itself: `donor.save()`. In **Data Mapper** (TypeORM repositories, Prisma), plain data objects are passed to a separate component that saves them: `prisma.donor.update(...)`. Prisma results are plain objects with no methods, which makes them easy to serialise to JSON, send through Socket.IO and test.

> **Real-world example:** **Pillpoint** started as a quick Express prototype with Sequelize. When it moved to NestJS, the team rewrote the data layer with Prisma. The deciding moment came during code review: a Sequelize query used `where: { pharmacyID: id }` (wrong capitalisation) and silently returned all pharmacies' stock. With Prisma, the same typo is a compile error, and the generated `PharmacyWhereInput` type lists every allowed field in the editor.

> **In one line:** Prisma is a schema-first ORM: one schema file generates both the database migrations and a fully typed client.

> **Looking ahead:** TypeScript data tools are moving toward each other. Drizzle and Kysely made SQL-shaped, fully typed queries popular, and Prisma has answered with TypedSQL and a lighter engine without the Rust binary. Expect the line between ORM and query builder to keep blurring, with most tools offering both a high-level API and typed raw SQL. Expect AI coding assistants to work best with tools whose generated types catch their mistakes. What to learn now: SQL itself, plus one ORM in depth, so you can move between tools as the favourite changes.

## 31.3 How Prisma works inside

Prisma is several tools that share one schema.

```text
                 prisma/schema.prisma   (models, enums, relations)
                 prisma.config.ts       (paths, database URL for the CLI)
                           │
          ┌────────────────┼──────────────────────┐
          ▼                ▼                      ▼
   prisma migrate     prisma generate        prisma studio
   (schema engine)    (code generator)       (data browser)
          │                │
          ▼                ▼
   prisma/migrations/  src/generated/prisma/
   <time>_<name>/        client.ts, models/, enums.ts ...
     migration.sql         (typed Prisma Client)
          │                │
          │                ▼
          │         your code: prisma.donor.findMany(...)
          │                │
          │                ▼
          │         query compiler (WebAssembly, in your Node process)
          │                │  turns the call into SQL + parameters
          │                ▼
          │         driver adapter (@prisma/adapter-pg)
          │                │  uses the pg driver and its connection pool
          ▼                ▼
       ┌──────────────────────────┐
       │        PostgreSQL        │
       └──────────────────────────┘
```

The pieces:

- **Prisma schema** (`schema.prisma`): the single description of your data. You edit this file by hand.
- **Prisma config** (`prisma.config.ts`): tells the **CLI** where the schema and migrations are and which database to connect to.
- **Prisma CLI** (the `prisma` npm package, a dev dependency): `init`, `migrate`, `generate`, `db`, `studio`, `validate`, `format`.
- **Schema engine**: the part of the CLI that compares your schema with the database and writes migration SQL.
- **Prisma Client**: generated TypeScript code, specific to your schema, plus the `@prisma/client` runtime package.
- **Query compiler**: in Prisma 7 it is a small WebAssembly module that runs inside your Node.js process and turns a call such as `findMany` into SQL.
- **Driver adapter**: connects Prisma Client to a normal Node.js database driver. For PostgreSQL that is `@prisma/adapter-pg`, which wraps the `pg` driver you met in Chapter 22.

> **Note:** Up to Prisma 6, Prisma Client sent your queries to a separate **query engine** written in Rust, shipped as a native binary for each operating system. That binary caused many deployment problems (wrong platform on Docker images, large serverless bundles). Prisma 7 removed it: the query compiler is WebAssembly, and SQL goes out through ordinary JavaScript drivers. This is why every Prisma 7 client needs a driver adapter.

> **Difference:** **`prisma` vs `@prisma/client`.** `prisma` is the **CLI** you use while developing and deploying (migrate, generate); it belongs in `devDependencies`. `@prisma/client` is the **runtime library** the generated client imports while your app runs; it belongs in `dependencies`. Their major versions must match (both `7.x`).

> **Difference:** **schema engine vs query compiler.** The **schema engine** works on the **structure** of the database: tables, columns, indexes. It runs only when you call the CLI (`migrate`, `db push`, `db pull`). The **query compiler** works on the **data**: it builds `SELECT`, `INSERT` and `UPDATE` statements while your app runs. A slow migration and a slow query are therefore two very different problems.

### The workflow you repeat every day

```text
1. Edit prisma/schema.prisma           (add a field, a model, an index)
2. npx prisma migrate dev --name xyz   (write SQL migration, apply it locally)
3. npx prisma generate                 (refresh the typed client)
4. Use the new field in TypeScript     (the editor now knows about it)
5. git add prisma/ && git commit       (schema + migration travel together)
6. CI / deploy: npx prisma migrate deploy   (apply pending migrations)
```

> **In one line:** You edit one schema; the CLI turns it into SQL migrations and a typed client, and at runtime the client compiles each call to SQL and sends it through a driver adapter.

> **Looking ahead:** Removing the native Rust binary made Prisma Client easier to run on serverless and edge platforms, where native binaries cause trouble. Driver adapters also let the same client use different drivers, including the HTTP-based ones that serverless database providers offer. Expect more apps to run their data layer close to users on edge runtimes, and expect ORMs to compete on bundle size and cold-start time. What to learn now: how a driver adapter connects Prisma to a database, and which runtimes your chosen driver supports.

## 31.4 Installing Prisma 7 and `prisma init`

We set up a fresh BloodBridge API data layer. Chapter 23 did the same inside a NestJS project; here we look at every file in detail. You need Node.js 20.19 or newer (22 or 24 recommended) and TypeScript 5.4 or newer.

### Start PostgreSQL

```bash
# Chapter 33 explains every flag
docker run -d --name bb-postgres -p 5432:5432 \
  -e POSTGRES_USER=bloodbridge -e POSTGRES_PASSWORD=bloodbridge -e POSTGRES_DB=bloodbridge \
  postgres:17

docker exec -it bb-postgres psql -U bloodbridge -c 'select version();'   # check it runs
```

### Install the packages

```bash
mkdir bloodbridge-data && cd bloodbridge-data
npm init -y
npm install -D typescript tsx @types/node @types/pg prisma@7
npm install @prisma/client@7 @prisma/adapter-pg pg dotenv
npx tsc --init
```

| Package | Why you need it |
|---|---|
| `prisma` | The CLI: `init`, `migrate`, `generate`, `studio` (dev dependency) |
| `@prisma/client` | Runtime used by the generated client |
| `@prisma/adapter-pg` | Driver adapter for PostgreSQL |
| `pg` | The `node-postgres` driver the adapter uses underneath |
| `dotenv` | Loads `.env` into `process.env`; Prisma 7's CLI does not do this by itself |
| `tsx` | Runs TypeScript files directly, used for seed scripts and quick experiments |

> **Warning:** Since the Prisma 8 release candidate became the `latest` tag on npm, a bare `npm install prisma` or `npx prisma@latest` installs the **Prisma 8** CLI, which has a different file format and no `generate` or `migrate dev` commands. For a Prisma 7 project, always install `prisma@7` and `@prisma/client@7`, keep `"^7"` in `package.json`, and in CI or one-off commands write `npx prisma@7 ...`. Inside the project, plain `npx prisma` uses the locally installed version 7. Section 31.25 explains Prisma 8.

### Initialise

```bash
npx prisma init --datasource-provider postgresql --output ../src/generated/prisma
```

This creates:

```text
bloodbridge-data/
├── prisma/
│   └── schema.prisma        # generator + datasource blocks, no models yet
├── prisma7.config.ts        # CLI configuration (rename it, see the note)
├── .env                     # DATABASE_URL=... (created if missing)
├── .gitignore               # adds .env and /src/generated/prisma
├── package.json
└── tsconfig.json
```

> **Note:** Recent Prisma 7 releases (7.10 at the time of writing) name the generated config file `prisma7.config.ts`, so that a Prisma 7 project can sit next to Prisma 8, which owns the name `prisma.config.ts`. The Prisma 7 CLI looks for `prisma7.config.ts` first and then falls back to `prisma.config.ts`, so both names work. Chapters 23 and 24 and this chapter use `prisma.config.ts`: rename the file with `mv prisma7.config.ts prisma.config.ts`. Keep the `prisma7` name only if you plan to run Prisma 8 side by side (section 31.25). The CLI prints "Loaded Prisma config from ..." on every command, so you can always see which file it used.

Put your real connection string in `.env`:

```ini
# .env (never commit this file)
DATABASE_URL="postgresql://bloodbridge:bloodbridge@localhost:5432/bloodbridge?schema=public"
```

```text
postgresql://bloodbridge:bloodbridge@localhost:5432/bloodbridge?schema=public
│            │           │           │         │    │           │
protocol     user        password    host      port database    PostgreSQL
                                                                schema
```

> **Common mistake:** A password containing `@`, `#`, `/` or `:` breaks the URL, and you get confusing errors such as "invalid port number". Percent-encode special characters in the password (`@` becomes `%40`, `#` becomes `%23`), or generate passwords for database users from letters and digits only.

### `prisma.config.ts` field by field

```typescript
// prisma.config.ts (project root, next to package.json)
import 'dotenv/config';                         // 1. load .env for the CLI
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',               // 2. where the schema lives
  migrations: {
    path: 'prisma/migrations',                  // 3. where migration folders go
    seed: 'tsx prisma/seed.ts',                 // 4. command run by `prisma db seed`
  },
  datasource: {
    url: env('DATABASE_URL'),                   // 5. database used by migrate/db/studio
    // shadowDatabaseUrl: env('SHADOW_DATABASE_URL'),  // 6. optional, see 31.9
  },
});
```

1. The CLI no longer loads `.env` automatically in Prisma 7. `import 'dotenv/config'` reads it before anything else. (The file `prisma init` writes uses `process.env['DATABASE_URL']`; `env()` from `prisma/config` is the stricter version.)
2. `schema` can point to one file or to a **folder** of `.prisma` files (useful when the schema grows past a few hundred lines, section 31.5).
3. `migrations.path` is where `migrate dev` writes new folders.
4. `migrations.seed` is the command `npx prisma db seed` runs. Prisma 7 no longer seeds automatically after `migrate dev` or `migrate reset`.
5. `datasource.url` is the connection the **CLI** uses. `env()` throws a clear error if the variable is missing, instead of passing `undefined`.
6. `shadowDatabaseUrl` is needed only when your database user is not allowed to create databases (some managed hosts).

> **Difference:** **`prisma.config.ts` URL vs the adapter's connection string.** The URL in `prisma.config.ts` is used **only by the CLI** (migrate, db push, studio). Your running application connects through the **driver adapter**, which receives its own connection string in code (`new PrismaPg({ connectionString })`). They are usually the same `DATABASE_URL`. They differ when you use a connection pooler such as PgBouncer: the app uses the pooled URL, and the CLI uses a **direct** URL because migrations need a real session (section 31.23).

### The generated starting schema

```text
// prisma/schema.prisma

generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

The `output` path is relative to the schema file, so `../src/generated/prisma` means `<project>/src/generated/prisma`.

### Module format: CommonJS or ESM

Prisma's own packages are ES modules, but the generated client can be emitted in either format. The `prisma-client` generator has a `moduleFormat` field:

| Your project | `package.json` | Generator setting |
|---|---|---|
| NestJS (Chapters 23 and 24) | no `"type"` field (CommonJS) | `moduleFormat = "cjs"` |
| Plain Node.js ESM scripts, Vite, modern libraries | `"type": "module"` | `moduleFormat = "esm"` (or leave it out) |
| Next.js (App Router) | either | leave it out; the bundler handles it |

For a standalone ESM project, a matching `tsconfig.json` looks like this:

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist"
  },
  "include": ["src", "prisma", "prisma.config.ts"]
}
```

And the scripts in `package.json`:

```json
{
  "type": "module",
  "scripts": {
    "postinstall": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio"
  },
  "devDependencies": { "prisma": "^7" },
  "dependencies": { "@prisma/client": "^7", "@prisma/adapter-pg": "^7" }
}
```

> **Tip:** `"postinstall": "prisma generate"` regenerates the client after every `npm install` or `npm ci`. Because the generated folder is in `.gitignore`, a fresh clone or a CI runner gets a client that matches the committed schema, and nobody ever commits generated files that drift from the schema.

> **Common mistake:** Opening the project and seeing `Cannot find module '../generated/prisma/client'`. The generated folder does not exist until you run `npx prisma generate` (or `npm install` with the `postinstall` script). In Prisma 7, `migrate dev` and `db push` **no longer generate the client for you**, so run `generate` after them.

> **In one line:** Install `prisma@7` and `@prisma/client@7` with the pg adapter, run `prisma init`, and keep the CLI's settings in `prisma.config.ts` and the data model in `schema.prisma`.

## 31.5 The Prisma schema file

The **Prisma schema** is a small language of its own (the Prisma Schema Language, PSL), written in files ending in `.prisma`. It has three kinds of blocks: `generator`, `datasource` and data definitions (`model`, `enum`). Comments start with `//`; comments starting with `///` are **documentation comments** that appear in the generated types and in your editor's hover text.

> **Tip:** Install the official **Prisma** extension for VS Code. It gives syntax highlighting, auto-completion of field types and attributes, go-to-definition for relations, and formats the file on save. From the terminal, `npx prisma format` aligns columns and adds missing back-relation fields, and `npx prisma validate` checks the schema without touching the database.

### The `datasource` block

```text
datasource db {
  provider = "postgresql"   // postgresql | mysql | sqlite | sqlserver
                            // | cockroachdb (mongodb: Prisma 6, Chapter 30)
}
```

In Prisma 7 the block names only the **provider**. The connection string moved to `prisma.config.ts` (for the CLI) and to the driver adapter (for your app). Old schemas with `url = env("DATABASE_URL")` or `directUrl` in this block still parse with a deprecation warning; move those values to `prisma.config.ts`.

### The `generator` block

```text
generator client {
  provider     = "prisma-client"            // the Prisma 7 generator
  output       = "../src/generated/prisma"  // required: where code goes
  moduleFormat = "cjs"                      // "cjs" or "esm"
  // runtime   = "nodejs"                   // or "bun", "deno" ...
  // previewFeatures = ["partialIndexes"]   // opt in to previews
}
```

| Field | Meaning |
|---|---|
| `provider` | Which generator runs. `prisma-client` is the current one; `prisma-client-js` is the legacy one that generated into `node_modules/.prisma` |
| `output` | Folder for the generated code, relative to the schema file. Required with `prisma-client` |
| `moduleFormat` | Emit `import`/`export` (ESM) or `require` (CommonJS). If you leave it out, Prisma infers it from your `tsconfig.json`; setting it explicitly avoids surprises |
| `runtime` | The JavaScript runtime the code targets; leave it out for Node.js |
| `previewFeatures` | A list of features that are not yet stable |

You can have more than one generator. Teams add community generators that produce, for example, Zod schemas or ER diagrams from the same schema.

### Models and fields

A **model** describes one table. Each line inside it is a **field**: a name, a type, an optional **type modifier**, and optional **attributes**.

```text
model Donor {
//  name        type        modifier   attributes
    id          String                 @id @default(uuid())
    fullName    String                 @map("full_name") @db.VarChar(120)
    phone       String      ?          @unique
    bloodGroup  BloodGroup             @map("blood_group")
    latitude    Float       ?
    tags        String      []
}
```

(The spaces before `?` and `[]` are only for the picture. In a real file you write `String?` and `String[]`.)

| Modifier | Meaning | SQL result |
|---|---|---|
| none | Required | `NOT NULL` |
| `?` | Optional | column allows `NULL`; TypeScript type is `string \| null` |
| `[]` | List | a PostgreSQL array such as `text[]` for scalars, or the "many" side of a relation |

> **Common mistake:** Expecting an optional field to be `undefined` in results. Prisma always returns `null` for an empty optional column, so the TypeScript type is `string | null`. In **inputs**, `undefined` and `null` mean different things: `undefined` means "do not touch this field" and `null` means "set it to NULL". `update({ data: { phone: undefined } })` leaves the phone unchanged; `{ phone: null }` erases it.

### Scalar types and their PostgreSQL columns

| Prisma type | Default PostgreSQL column | TypeScript type | Typical use |
|---|---|---|---|
| `String` | `text` | `string` | Names, emails, ids |
| `Boolean` | `boolean` | `boolean` | Flags such as `isAvailable` |
| `Int` | `integer` (32-bit) | `number` | Counts, units of blood |
| `BigInt` | `bigint` (64-bit) | `bigint` | Very large counters, notification ids |
| `Float` | `double precision` | `number` | Coordinates, scores |
| `Decimal` | `decimal(65,30)` | `Prisma.Decimal` | Money, medicine prices in Pillpoint |
| `DateTime` | `timestamp(3)` | `Date` | Times |
| `Json` | `jsonb` | `Prisma.JsonValue` | Flexible data such as push payloads |
| `Bytes` | `bytea` | `Uint8Array` | Small binary data |
| an enum name | a PostgreSQL enum type | a string union | Fixed sets such as `BloodGroup` |
| `Unsupported("...")` | any other type | not available in the client | PostGIS `geography`, `tsvector` |

### Native database types with `@db`

The default column is not always what you want. The `@db.` attribute picks the exact PostgreSQL type:

```text
fullName   String   @db.VarChar(120)     // varchar(120) instead of text
price      Decimal  @db.Decimal(10, 2)   // numeric(10,2): up to 99,999,999.99
createdAt  DateTime @db.Timestamptz(3)   // timestamp WITH time zone
code       String   @db.Char(6)          // fixed width
userId     String   @db.Uuid             // a real uuid column (16 bytes)
units      Int      @db.SmallInt         // 2 bytes
```

> **Warning:** A plain `DateTime` becomes `timestamp(3)`, which is **without** time zone. Prisma always writes UTC, so it works while Prisma is the only writer, but other tools (psql sessions with a local time zone, reporting queries, a Python script) can misread it. Chapter 28 explained why `timestamptz` is the safe default. Add `@db.Timestamptz(3)` to every `DateTime` in new PostgreSQL projects; the BloodBridge schema in this chapter does.

> **Difference:** **`Float` vs `Decimal`.** `Float` is a binary floating-point number: fast, but `0.1 + 0.2` is `0.30000000000000004`. It is fine for GPS coordinates. `Decimal` stores exact decimal digits and comes back as a `Prisma.Decimal` object (based on the decimal.js library) with methods such as `.plus()` and `.toFixed(2)`. Use it for money, such as Pillpoint's medicine prices, and never convert it to `number` before doing arithmetic.

> **Note:** Ids in this chapter are `String @id @default(uuid())`, exactly as in Chapter 23, so they are stored as `text`. Adding `@db.Uuid` stores them in PostgreSQL's 16-byte `uuid` type, which is smaller and faster to index. Both work; choose one per project and keep it consistent, because foreign keys must have the same type as the id they point to. Prisma also supports `@default(uuid(7))` for time-ordered UUID version 7 values, which keep B-tree indexes compact (Chapter 29).

### Splitting the schema into several files

When the schema grows, point `schema` in `prisma.config.ts` to a folder:

```text
prisma/
├── schema/
│   ├── base.prisma          # generator + datasource
│   ├── users.prisma         # User, Role
│   ├── donors.prisma        # Donor, Badge, Donation
│   └── requests.prisma      # BloodRequest, RequestResponse, Hospital
└── migrations/
```

```typescript
// prisma.config.ts (excerpt)
export default defineConfig({
  schema: 'prisma/schema',               // a folder: every .prisma file inside is read
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

Models in different files can refer to each other freely. Keep the `migrations` folder outside the schema folder, as above, and keep the `datasource` block in exactly one file.

> **In one line:** The schema file has a datasource (which database), a generator (what code to create) and models whose fields have a type, an optional `?` or `[]`, and attributes.

## 31.6 Attributes: ids, defaults, uniqueness, names and indexes

**Attributes** change how a field or model behaves. **Field attributes** start with `@` and apply to one field. **Block attributes** start with `@@` and apply to the whole model (usually several fields).

### Field attributes

| Attribute | Meaning | Example |
|---|---|---|
| `@id` | Primary key | `id String @id @default(uuid())` |
| `@default(...)` | Value used when you do not provide one | `@default(now())`, `@default(true)`, `@default(OPEN)` |
| `@unique` | Unique constraint and index on one column | `email String @unique` |
| `@updatedAt` | Prisma sets the current time on every update | `updatedAt DateTime @updatedAt` |
| `@map("...")` | The real column name in the database | `fullName String @map("full_name")` |
| `@relation(...)` | Describes a relation (section 31.8) | `@relation(fields: [userId], references: [id])` |
| `@db.X` | Native column type | `@db.VarChar(120)` |
| `@ignore` | Field exists in the database but not in the client | rarely used, for legacy columns |

### Default value functions

| Function | Produces | Generated by |
|---|---|---|
| `autoincrement()` | 1, 2, 3 ... (`serial`/identity) | the database |
| `uuid()` / `uuid(7)` | a UUID v4 / v7 string | Prisma Client, before the insert |
| `cuid()` / `cuid(2)` | a collision-resistant short id | Prisma Client |
| `nanoid()` | a short URL-friendly id | Prisma Client |
| `ulid()` | a time-sortable id | Prisma Client |
| `now()` | the current timestamp | the database (`CURRENT_TIMESTAMP`) |
| `dbgenerated("...")` | any SQL expression, such as `gen_random_uuid()` | the database |
| a literal | `@default(0)`, `@default("Lahore")`, `@default(OPEN)` | the database |

> **Difference:** **`@default(uuid())` vs `@default(dbgenerated("gen_random_uuid()"))`.** With `uuid()`, Prisma Client creates the id in Node.js and sends it in the `INSERT`; the database column has **no default**, so a row inserted with psql or another tool must supply its own id. With `dbgenerated("gen_random_uuid()")`, the **database** creates the id, so every writer gets one automatically. Use `uuid()` when Prisma is the only writer (simplest), and `dbgenerated(...)` when other services or SQL scripts also insert rows.

> **Difference:** **`@updatedAt` vs a database trigger.** `@updatedAt` is set by **Prisma Client** on every `update` it performs. An `UPDATE` run from psql, a raw query or another service does not change it. If several tools write to the table and you need a reliable "last modified" time, add a PostgreSQL trigger in a migration (section 31.9).

### Block attributes

```text
model RequestResponse {
  donorId   String
  requestId String
  status    ResponseStatus @default(PENDING)

  @@id([donorId, requestId])     // composite primary key
  @@index([requestId])           // a normal (non-unique) index
  @@map("request_responses")     // the real table name
}

model Hospital {
  id   String @id @default(uuid())
  name String
  city String

  @@unique([name, city])         // the same name may exist in two cities
}
```

| Attribute | Meaning |
|---|---|
| `@@id([a, b])` | Composite primary key |
| `@@unique([a, b])` | Composite unique constraint |
| `@@index([a, b])` | Index, optionally with `map:`, `type:` and per-field `sort:` |
| `@@map("name")` | Real table name |
| `@@schema("name")` | PostgreSQL schema the table lives in (multi-schema projects) |
| `@@ignore` | Table exists but is left out of the client |

### Index options

```text
@@index([donorId, donatedAt(sort: Desc)])        // newest donations first
@@index([city], map: "idx_donors_city")          // choose the index name
@@index([data], type: Gin)                       // GIN index on a Json column
@@index([fullName(ops: raw("gin_trgm_ops"))], type: Gin)   // pg_trgm search
```

PostgreSQL index types available through `type:` are `BTree` (default), `Hash`, `Gin`, `Gist`, `SpGist` and `Brin`, which Chapter 29 explained. Prisma 7.4 added **partial indexes** (an index with a `WHERE` condition) behind the `partialIndexes` preview feature:

```text
generator client {
  provider        = "prisma-client"
  output          = "../src/generated/prisma"
  previewFeatures = ["partialIndexes"]
}

model Donor {
  // ...
  // only available donors are searched, so index only them
  @@index([bloodGroup, city], where: { isAvailable: true })
}
```

### Naming: `@map` and `@@map`

Prisma's convention is `PascalCase` model names and `camelCase` field names. PostgreSQL's convention is `snake_case` and plural table names. `@map` and `@@map` let each side keep its own convention:

```text
model Donor {
  id         String     @id @default(uuid())
  fullName   String     @map("full_name")
  bloodGroup BloodGroup @map("blood_group")

  @@map("donors")
}
```

| In TypeScript | In SQL |
|---|---|
| `prisma.donor.findMany()` | `SELECT ... FROM "donors"` |
| `donor.fullName` | `"full_name"` |
| `where: { bloodGroup: 'O_NEG' }` | `WHERE "blood_group" = $1` |

> **Common mistake:** Writing a raw query with the Prisma names: `SELECT fullName FROM Donor`. Raw SQL goes straight to PostgreSQL, which knows only the **mapped** names: `SELECT full_name FROM donors`. Without `@map`, Prisma's tables are called `"Donor"` with a capital letter, and you must double-quote them in SQL (`SELECT "fullName" FROM "Donor"`), because PostgreSQL folds unquoted names to lower case. This is one of the best reasons to add `@map` and `@@map` from day one.

> **Note:** Chapter 23 kept the `Donor` model short and used Prisma's default names. This chapter adds `@map` and `@@map` so the database follows the snake_case conventions of Chapters 27 and 28. The TypeScript side (`prisma.donor`, `fullName`, `bloodGroup`) is the same, so Chapter 23's queries keep working. The required `userId` link from `Donor` to `User` is the one Chapter 24 added for authentication.

> **In one line:** `@` attributes shape one column (id, default, unique, mapped name, native type); `@@` attributes shape the table (composite keys, indexes, table name).

## 31.7 Enums

An **enum** is a fixed list of allowed values.

```text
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

enum RequestStatus {
  OPEN
  MATCHED
  FULFILLED
  CANCELLED
}
```

On PostgreSQL, each enum becomes a real enum type (`CREATE TYPE "BloodGroup" AS ENUM (...)`), so the database itself rejects `'Z_POS'`. In TypeScript, the generated client exports both a value object and a type:

```typescript
import { BloodGroup, RequestStatus } from './generated/prisma/client';

const group: BloodGroup = BloodGroup.O_NEG;     // 'O_NEG'
const all = Object.values(BloodGroup);          // ['A_POS', 'A_NEG', ...]

// In a NestJS DTO (Chapter 23): @IsEnum(BloodGroup) bloodGroup!: BloodGroup;
```

You can map enum values and the enum type name to other names in the database:

```text
enum ResponseStatus {
  PENDING  @map("pending")
  ACCEPTED @map("accepted")
  DECLINED @map("declined")

  @@map("response_status")
}
```

The database then stores `'pending'`, while TypeScript still uses `ResponseStatus.PENDING`, whose value is the string `'PENDING'`. Prisma translates in both directions.

> **Difference:** **Prisma enum vs a lookup table.** An enum is perfect for a short list that changes only when the code changes (blood groups, request status). A **lookup table** (`model Medicine { id, name }` in Pillpoint) is right when users or admins add values at runtime, when each value has extra data (a description, a sort order), or when the list is long. Adding an enum value needs a migration; adding a row does not.

> **Warning:** **Removing or renaming** an enum value is a breaking database change. If any row still holds the old value, the migration fails, and if it succeeds, old app versions still running (for example during a rolling deployment, or a Flutter app not yet updated) may send the removed value. Add new values freely; to remove one, first migrate the data to another value, deploy code that no longer uses it, and only then drop it.

> **In one line:** A Prisma enum becomes a real PostgreSQL enum type and a TypeScript union, ideal for small fixed lists such as blood groups.

## 31.8 Relations

A **relation** connects two models through a foreign key (Chapter 27). In Prisma, each relation has two sides, and both sides are written in the schema:

- The side that **holds the foreign key** has a **relation scalar field** (`userId String`) plus a **relation field** with `@relation(fields: [...], references: [...])`.
- The other side has a **back-relation field** with no attribute (`donor Donor?` or `donations Donation[]`).

Relation fields such as `user` and `donations` do **not** exist in the database. They exist only in Prisma Client, so you can write `include: { donations: true }`. Only the scalar `userId` becomes a column.

```text
model Donor {
  id        String     @id @default(uuid())
  donations Donation[]                 // back-relation: no column
}

model Donation {
  id      String @id @default(uuid())
  donorId String @map("donor_id")      // relation scalar: a real column
  donor   Donor  @relation(fields: [donorId], references: [id])
  //      ▲              ▲                     ▲
  //      relation field  FK column(s) here     PK column(s) in Donor
}
```

> **Tip:** Write only the side with `@relation`, then run `npx prisma format`. It adds the missing back-relation field to the other model for you.

### One-to-many

One donor has many donations; each donation belongs to one donor. This is the most common relation.

```text
       Donor 1 ───────────< * Donation
   donors.id  ◄──────────  donations.donor_id
```

The model above is already a one-to-many relation. Prisma creates a foreign key constraint and you should add an index on the foreign key column yourself, because PostgreSQL does not index foreign keys automatically (Chapter 29):

```text
model Donation {
  id        String   @id @default(uuid())
  donorId   String   @map("donor_id")
  donatedAt DateTime @default(now()) @map("donated_at") @db.Timestamptz(3)
  donor     Donor    @relation(fields: [donorId], references: [id])

  @@index([donorId, donatedAt(sort: Desc)])  // "latest donations of donor X"
}
```

### One-to-one

Each user account has at most one donor profile; each donor profile belongs to exactly one user. A one-to-one relation is a one-to-many relation whose foreign key is **unique**:

```text
model User {
  id    String @id @default(uuid())
  email String @unique
  donor Donor?                    // optional: a hospital staff user has none
}

model Donor {
  id     String @id @default(uuid())
  userId String @unique @map("user_id")    // @unique makes it one-to-one
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

> **Difference:** **Where to put the foreign key in a one-to-one relation.** Put it on the side that **cannot exist without the other**. A donor profile cannot exist without a user, so `Donor.userId` is required and unique, and `User.donor` is optional. If you put the key on `User` instead (`User.donorId String?`), every hospital staff user carries an empty column, and nothing stops a donor profile from being shared by two users unless you remember `@unique`.

### Many-to-many: implicit

Donors earn badges ("First donation", "10 donations", "Rare group hero"). A donor can have many badges and a badge belongs to many donors. The simplest form is an **implicit** many-to-many: list fields on both sides and nothing else.

```text
model Donor {
  id     String  @id @default(uuid())
  badges Badge[]
}

model Badge {
  id     Int     @id @default(autoincrement())
  name   String  @unique
  donors Donor[]
}
```

Prisma creates a hidden join table called `_BadgeToDonor` with columns `A` and `B`, and manages it for you:

```typescript
await prisma.donor.update({
  where: { id: donorId },
  data: { badges: { connect: { name: 'First donation' } } },   // insert into join table
});
```

### Many-to-many: explicit

A donor **responds** to a blood request, and the response itself has data: a status (pending, accepted, declined) and a time. A hidden join table cannot hold extra columns, so you create the join model yourself. This is an **explicit** many-to-many relation:

```text
model RequestResponse {
  donorId     String         @map("donor_id")
  requestId   String         @map("request_id")
  status      ResponseStatus @default(PENDING)
  respondedAt DateTime       @default(now()) @map("responded_at")

  donor   Donor        @relation(fields: [donorId], references: [id])
  request BloodRequest @relation(fields: [requestId], references: [id])

  @@id([donorId, requestId])       // a donor responds once per request
  @@index([requestId])             // "all responses for request R"
  @@map("request_responses")
}
```

```text
   Donor 1 ───< RequestResponse >─── 1 BloodRequest
               (donor_id, request_id, status, responded_at)
```

> **Difference:** **Implicit vs explicit many-to-many.** **Implicit** is less code: Prisma owns a hidden `_AToB` table with two columns, and you `connect` and `disconnect` directly between the two models. **Explicit** means you write the join model: more code, but you can add columns (status, timestamps, who added it), name the table, choose the primary key, and query the join rows directly. Start with explicit whenever the link itself might ever carry data; converting implicit to explicit later needs a careful data migration.

> **Note:** The composite primary key `@@id([donorId, requestId])` already creates an index starting with `donor_id`, so "all responses by donor D" is fast. The extra `@@index([requestId])` serves the other direction. This is the column-order rule for composite indexes from Chapter 29.

### Self-relations

A model can relate to itself. BloodBridge rewards users who refer friends, so a user may have a referrer who is also a user:

```text
model User {
  id         String  @id @default(uuid())
  referrerId String? @map("referrer_id")
  referrer User? @relation("Referral", fields: [referrerId], references: [id])
  referrals  User[]  @relation("Referral")
}
```

A self-relation always needs a **relation name** (`"Referral"`) so Prisma knows that `referrer` and `referrals` are two sides of the same relation.

### Two relations between the same models

A blood request is created by one user (hospital staff) and optionally verified by another user (an admin). There are two foreign keys from `BloodRequest` to `User`, so each pair of fields needs a name:

```text
model User {
  id       String         @id @default(uuid())
  requests BloodRequest[] @relation("Requester")
  verified BloodRequest[] @relation("Verifier")
}

model BloodRequest {
  id          String  @id @default(uuid())
  requesterId String  @map("requester_id")
  verifierId  String? @map("verifier_id")
  requester User @relation("Requester", fields: [requesterId], references: [id])
  verifier User? @relation("Verifier", fields: [verifierId], references: [id])
}
```

> **Common mistake:** Leaving out the relation names when two relations connect the same models. `prisma validate` then reports "Ambiguous relation detected", because it cannot tell which list on `User` belongs to which foreign key. The names on both sides must match exactly.

### Referential actions

**Referential actions** decide what the database does to child rows when the parent row is deleted or its key is updated. They become the `ON DELETE` and `ON UPDATE` clauses of the foreign key (Chapter 27).

```text
user User @relation(fields: [userId], references: [id], onDelete: Cascade)
```

| Action | When the parent is deleted | Use it for |
|---|---|---|
| `Cascade` | Delete the children too | A donor profile when its user account is deleted; notifications of a user |
| `Restrict` | Refuse the delete if children exist | Donations: medical history must never vanish silently |
| `NoAction` | Like Restrict, but checked at the end of the statement (PostgreSQL) | Rarely needed directly |
| `SetNull` | Set the foreign key to `NULL` | A request's optional `verifier` when the admin leaves |
| `SetDefault` | Set the foreign key to its default | Rare |

If you write nothing, Prisma uses these defaults:

| Relation | Default `onDelete` | Default `onUpdate` |
|---|---|---|
| Required (`userId String`) | `Restrict` | `Cascade` |
| Optional (`verifierId String?`) | `SetNull` | `Cascade` |

> **Warning:** `onDelete: Cascade` is powerful and silent. In an early BloodBridge prototype, `Donation.donor` used `Cascade`, and an admin "cleaning up test accounts" deleted a real donor, which removed five years of her donation history in the same statement. Use `Cascade` only for data that has no meaning without its parent, keep `Restrict` for records you are legally or medically required to keep, and prefer **soft deletes** (a `deletedAt` column, section 31.17) for user-facing "delete my account" features.

> **Real-world example:** In **NOX**, every tracked device has thousands of location points per day. `LocationPoint.device` uses `onDelete: Cascade`, because a point is meaningless without its device. But `Alert.device` uses `Restrict`, because alerts are part of an incident record. Decommissioning a device is therefore a two-step operation in the NOX admin service: archive the alerts, then delete the device, which cascades to its location points.

> **In one line:** Relations are a foreign key column plus two relation fields; one-to-one is a unique foreign key, many-to-many is a join table (hidden or explicit), and `onDelete` decides what happens to children.

## 31.9 Migrations

A **migration** is a file of SQL that changes the database structure from one version to the next. Migrations are stored in Git next to your code, so every developer, every CI run and every server applies exactly the same changes in the same order.

> **The problem it solved:** Before migration tools, teams changed production databases by hand: someone ran `ALTER TABLE` in a SQL console and hoped that staging, the other developers' laptops and the backup scripts were updated too. Databases drifted apart, deployments failed on missing columns, and nobody knew which changes had been applied where. **Rails migrations** (2005) popularised the idea of versioned, ordered schema changes in code, and tools such as Flyway and Liquibase brought it to Java. Prisma Migrate follows the same idea, but writes the SQL for you by comparing your schema with the previous state.

### How Prisma Migrate works

```text
 schema.prisma (what you want)
        │
        ▼
 prisma migrate dev ──► 1. replays all existing migrations into a
        │                  temporary SHADOW database
        │               2. compares the shadow database with your schema
        │               3. writes the difference as a new migration.sql
        │               4. applies it to your development database
        │               5. records it in the _prisma_migrations table
        ▼
 prisma/migrations/
   20261107120000_init/migration.sql
   20261109083000_add_donations/migration.sql
   migration_lock.toml          (records the provider: postgresql)
```

The `_prisma_migrations` table in your database lists every applied migration with a checksum of its SQL. That is how Prisma knows what is pending, and how it notices if someone edited a migration after it was applied.

The **shadow database** is a temporary, empty database that `migrate dev` creates, uses to replay migrations and to detect drift, and then drops. Your database user therefore needs permission to create databases in development. On hosts where that is impossible, create a second empty database and set `shadowDatabaseUrl` in `prisma.config.ts`.

### `migrate dev`: development only

```bash
npx prisma migrate dev --name add_donations   # create + apply a migration
npx prisma migrate dev --create-only --name rename_city   # create it, do not apply
npx prisma generate                            # Prisma 7: regenerate the client yourself
```

After the first migration, the folder looks like this:

```text
prisma/migrations/
├── 20261107120000_init/
│   └── migration.sql
└── migration_lock.toml
```

And `migration.sql` contains plain SQL that you can read and review:

```sql
-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG',
  'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateTable
CREATE TABLE "donors" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "blood_group" "BloodGroup" NOT NULL,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "donors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donors_user_id_key" ON "donors"("user_id");
CREATE INDEX "donors_blood_group_city_idx" ON "donors"("blood_group", "city");

-- AddForeignKey
ALTER TABLE "donors" ADD CONSTRAINT "donors_user_id_fkey" FOREIGN KEY ("user_id")
  REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

(The real file lists every column; this excerpt is shortened.)

> **Tip:** Always read the generated `migration.sql` before you commit it. It takes a minute, and it is the moment you catch a `DROP COLUMN` you did not intend. Treat migration files as code that needs review in every pull request.

### `migrate deploy`: staging and production

```bash
npx prisma migrate deploy     # apply all pending migrations, nothing else
npx prisma migrate status     # which migrations are applied / pending / failed
```

`migrate deploy` never creates new migrations, never uses a shadow database, never resets anything and never asks questions. It is the only migrate command that belongs in CI/CD pipelines and production (Chapter 34).

### `migrate reset`: start again (development only)

```bash
npx prisma migrate reset      # DROP the database, re-apply every migration
npx prisma db seed            # Prisma 7: seed explicitly afterwards
```

> **Warning:** `migrate reset` deletes **all data** in the target database. It asks for confirmation interactively, but `--force` skips the question. Because the CLI reads `DATABASE_URL` from `.env`, a laptop whose `.env` points to the production database can wipe production with one command. Never keep production credentials in your local `.env`; give developers a read-only production user if they need to inspect data.

> **Difference:** **`migrate dev` vs `migrate deploy` vs `migrate reset`.** `migrate dev` is the **author's** tool: it compares, generates new SQL, applies it, and may offer to reset the database when it detects drift. `migrate deploy` is the **operator's** tool: it only applies migrations that already exist in the folder, in order, and fails loudly on errors. `migrate reset` is the **"throw it away"** tool for a local database. Production only ever sees `migrate deploy`.

### `db push`: prototyping without migrations

```bash
npx prisma db push            # make the database match the schema, no migration file
```

`db push` changes the database directly to match the schema. It is fast for early prototypes, for throwaway databases in tests, and for experimenting. It writes no history, so nobody else can replay what you did, and if a change needs to drop data it warns and asks you to confirm (or `--accept-data-loss`).

> **Difference:** **`db push` vs `migrate dev`.** `db push` syncs the structure **now** and forgets how it got there. `migrate dev` writes a reviewed, versioned SQL file that every other environment can apply in order. Use `db push` while the schema is still a sketch on your own laptop; switch to migrations as soon as anyone else (a teammate, a staging server, production) uses the database. Never mix them on the same shared database.

### Changes that need care: renames and data

Prisma compares **structures**, not intentions. If you rename `city` to `town` in the schema, Prisma sees "a column `city` disappeared, a column `town` appeared" and generates `DROP COLUMN` followed by `ADD COLUMN`: every city is lost.

The safe workflow is to create the migration without applying it and edit the SQL:

```bash
npx prisma migrate dev --create-only --name rename_city_to_town
```

```sql
-- prisma/migrations/20261110090000_rename_city_to_town/migration.sql
-- Generated (dangerous):
-- ALTER TABLE "donors" DROP COLUMN "city",
-- ADD COLUMN "town" VARCHAR(80) NOT NULL;

-- Edited by hand (keeps the data):
ALTER TABLE "donors" RENAME COLUMN "city" TO "town";
```

```bash
npx prisma migrate dev        # applies the edited migration
```

> **Tip:** Often you do not need a database rename at all. If only the TypeScript name should change, change the field name and keep the column with `@map`: `town String @map("city")`. No migration is generated, and the API code reads better.

Other changes that you should edit by hand:

| Change | What Prisma generates | What you usually want |
|---|---|---|
| Rename a column or table | drop + add (data loss) | `RENAME COLUMN` / `RENAME TO` |
| Add a required column to a table with rows | `ADD COLUMN ... NOT NULL` (fails) | add as nullable, backfill with `UPDATE`, then set `NOT NULL` |
| Split `fullName` into two columns | drop + add | add new columns, `UPDATE` from the old one, drop it later |
| Enable an extension | nothing | `CREATE EXTENSION IF NOT EXISTS postgis;` |
| Add a trigger, view, function or check constraint | nothing | write the SQL yourself |
| Index on a large live table | `CREATE INDEX` (locks writes) | `CREATE INDEX CONCURRENTLY` in its own migration |

Here is the standard three-step pattern for adding a required column to a table that already has rows:

```sql
-- migration 1: add the column as nullable and backfill it
ALTER TABLE "blood_requests" ADD COLUMN "urgency" TEXT;
UPDATE "blood_requests" SET "urgency" = 'NORMAL' WHERE "urgency" IS NULL;
ALTER TABLE "blood_requests" ALTER COLUMN "urgency" SET NOT NULL;
ALTER TABLE "blood_requests" ALTER COLUMN "urgency" SET DEFAULT 'NORMAL';
```

The schema field is then `urgency String @default("NORMAL")`, and the next `migrate dev` reports no difference.

> **Common mistake:** Editing a migration **after** it was applied somewhere else. Prisma stores a checksum of each applied migration. If you change an applied file, `migrate dev` on your teammates' machines reports that the migration was modified and offers to reset their database, and `migrate deploy` warns too. Once a migration has left your laptop, never edit it; write a new migration that fixes the problem.

### Drift and conflicts in a team

**Drift** means the database no longer matches what the migration history says it should be, usually because someone ran `db push` or manual SQL. `migrate dev` detects drift using the shadow database and offers to reset your local database.

When two developers create migrations on different branches, both folders end up in `main` with different timestamps. That is normally fine: Prisma applies them in folder-name order. It goes wrong only when both change the same table in conflicting ways; then `migrate dev` on `main` shows the problem and you write a small follow-up migration.

```text
Team workflow
1. git pull                      (get teammates' migrations)
2. npx prisma migrate dev        (apply them locally, regenerate if needed)
3. edit schema.prisma
4. npx prisma migrate dev --name my_change
5. review migration.sql, commit schema + migration together
6. open a pull request; CI runs migrate deploy on a fresh database
```

### Baselining an existing database

Sometimes the database exists before Prisma: an old Pillpoint database created by hand, or a project moving from TypeORM. You do not want Prisma to try to create tables that already exist. **Baselining** tells Prisma "the first migration is already applied here".

```bash
# 1. Read the existing structure into schema.prisma (introspection)
npx prisma db pull

# 2. Create a migration folder whose SQL describes the current database
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script \
  > prisma/migrations/0_init/migration.sql

# 3. Mark it as already applied on every existing database (do not run it)
npx prisma migrate resolve --applied 0_init

# 4. From now on, new changes are normal migrations
npx prisma migrate dev --name add_stock_alerts
```

A brand-new database (a new developer's laptop, CI) runs `0_init` normally and gets the same structure. Production, which already has the tables, skips it because it is marked as applied.

> **Note:** `prisma db pull` is called **introspection**: Prisma reads the tables, columns, keys and indexes from the database and writes models for them. It overwrites `schema.prisma` (keeping your `@map` names where it can), so commit before you run it. Prisma 7 removed the `--url` flags from these commands; they always use the datasource in `prisma.config.ts`.

### Recovering from a failed migration in production

If a migration fails halfway during `migrate deploy`, Prisma marks it as failed and refuses to apply anything else until you decide:

```bash
npx prisma migrate status                          # shows the failed migration
# fix the database by hand (finish or undo the partial change), then either:
npx prisma migrate resolve --rolled-back 20261110090000_add_index   # retry it later
npx prisma migrate resolve --applied 20261110090000_add_index       # treat it as done
```

PostgreSQL runs most DDL inside a transaction, so a failed migration usually leaves nothing behind. Statements that cannot run in a transaction, such as `CREATE INDEX CONCURRENTLY`, are the exception.

> **Real-world example:** **Pillpoint** added `@@index([pharmacyId, medicineId])` to a `Stock` table with eight million rows. The generated `CREATE INDEX` locked writes for almost a minute in staging, and pharmacies could not update stock. The team changed the migration to `CREATE INDEX CONCURRENTLY "stock_pharmacy_id_medicine_id_idx" ON "stock" ("pharmacy_id", "medicine_id");` alone in its own migration file. It took longer, but writes continued. They also learned to run every migration against a copy of production-sized data before release.

> **In one line:** `migrate dev` writes and applies reviewed SQL files on your machine, `migrate deploy` applies them in production, `db push` is for throwaway prototypes, and renames or data changes need hand-edited SQL.

> **From the past:** In 2017 **Stripe** published an engineering post called "Online migrations at scale", describing how it moves data to a new table or data model without downtime. Its pattern has four steps: write to both the old and the new place, switch reads to the new place, stop writing to the old place, and finally remove the old data. A background job copies existing rows in between, and each step can be checked and rolled back on its own. A payments company cannot stop for a long maintenance window, so one big migration was not an option. The lesson for you: a rename or data change on a live system is several small deployments, not one migration file, and Prisma Migrate supports this when you write and review each step.

## 31.10 Creating Prisma Client

After `npx prisma generate`, the folder `src/generated/prisma` contains your typed client:

```text
src/generated/prisma/
├── client.ts            # PrismaClient, Prisma namespace, model types, enums
├── browser.ts           # types and enums that are safe to import in browsers
├── enums.ts             # BloodGroup, RequestStatus ... as values and types
├── models.ts            # re-exports of every model's types
├── models/              # one file per model: Donor.ts, User.ts ...
├── commonInputTypes.ts  # shared filter types (StringFilter, ...)
└── internal/            # runtime wiring; never import from here directly
```

You never edit these files. They are rebuilt from the schema every time you run `generate`.

### One shared client

```typescript
// src/db.ts: one Prisma Client for the whole process
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,   // validated at start-up in real apps
  max: 10,                                       // pool size (section 31.23)
});

export const prisma = new PrismaClient({
  adapter,
  log: ['warn', 'error'],                        // add 'query' to print every SQL
});
```

```typescript
// src/try.ts: run with `npx tsx src/try.ts`
import { prisma } from './db';

async function main() {
  const count = await prisma.donor.count();
  console.log(`There are ${count} donors`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());          // close the pool so the script exits
```

> **Key idea:** A `PrismaClient` owns a **connection pool**. Create **one** per process and share it. In NestJS that is the singleton `PrismaService` from Chapter 23 (section 31.19); in a script it is a module-level constant like `prisma` above; in Next.js it needs a small trick for hot reload (section 31.20).

### Logging the SQL Prisma sends

```typescript
const prisma = new PrismaClient({
  adapter,
  log: [{ emit: 'event', level: 'query' }, 'warn', 'error'],
});

prisma.$on('query', (e) => {
  console.log(`${e.duration} ms  ${e.query}  ${e.params}`);
});
```

Output for `prisma.donor.findMany({ where: { city: 'Lahore' }, take: 20 })` looks like this:

```text
2 ms  SELECT "public"."donors"."id", "public"."donors"."full_name", ...
      FROM "public"."donors" WHERE "public"."donors"."city" = $1
      ORDER BY ... LIMIT $2 OFFSET $3  ["Lahore",20,0]
```

> **Tip:** Turn on query logging whenever you write a new query that involves relations. Seeing the actual SQL is the fastest way to learn what Prisma does, and to spot an N+1 problem (section 31.23) before it reaches production. Do not log query parameters in production: they contain phone numbers, emails and other personal data.

> **Difference:** **`prisma-client` (Prisma 7) vs `prisma-client-js` (legacy).** The new `prisma-client` generator writes plain TypeScript into a folder **you** choose, and you import from that folder (`./generated/prisma/client`). The legacy `prisma-client-js` generator wrote JavaScript into `node_modules/.prisma/client`, and you imported from `@prisma/client`. The query API (`findMany`, `create` ...) is the same. The new generator is easier to bundle, works with ESM and CommonJS, and is the one Prisma develops further; `prisma-client-js` is deprecated and will be removed.

> **In one line:** Generate the client into your source tree, create one `PrismaClient` with a driver adapter per process, and log queries while developing.

## 31.11 CRUD in depth

All examples use the BloodBridge schema from this chapter (the full version is in section 31.26). Every model has the same set of methods on `prisma.<model>`:

| Read | Write | Other |
|---|---|---|
| `findUnique`, `findUniqueOrThrow` | `create`, `createMany`, `createManyAndReturn` | `count` |
| `findFirst`, `findFirstOrThrow` | `update`, `updateMany`, `updateManyAndReturn` | `aggregate` |
| `findMany` | `upsert` | `groupBy` |
| | `delete`, `deleteMany` | |

### Create

```typescript
// One row: the return value is the full created Donor, typed
const donor = await prisma.donor.create({
  data: {
    fullName: 'Ayesha Khan',
    bloodGroup: 'O_NEG',                      // or BloodGroup.O_NEG
    city: 'Lahore',
    phone: '+923001234567',
    user: { connect: { id: userId } },        // link to an existing user (31.12)
  },
});

// Many rows in one INSERT: returns only a count
const { count } = await prisma.badge.createMany({
  data: [{ name: 'First donation' }, { name: '10 donations' }, { name: 'Rare group hero' }],
  skipDuplicates: true,                       // ON CONFLICT DO NOTHING
});

// Many rows, and get them back (PostgreSQL, CockroachDB, SQLite)
const users = await prisma.user.createManyAndReturn({
  data: [
    { email: 'staff1@mayo.pk', passwordHash: hash1, role: 'HOSPITAL_STAFF' },
    { email: 'staff2@mayo.pk', passwordHash: hash2, role: 'HOSPITAL_STAFF' },
  ],
  select: { id: true, email: true },
});
```

> **Difference:** **`create` in a loop vs `createMany`.** A loop of 1,000 `create` calls sends 1,000 `INSERT` statements and waits for each round trip. `createMany` sends one multi-row `INSERT`, which is many times faster for imports such as loading Pillpoint's medicine catalogue. The trade-off: `createMany` cannot do nested writes (it cannot create a donor **and** her user in one call), and it returns only a count unless you use `createManyAndReturn`.

### Read one row

```typescript
// findUnique: only by @id or a @unique / @@unique field. Returns Donor | null
const d1 = await prisma.donor.findUnique({ where: { id } });
const d2 = await prisma.donor.findUnique({ where: { phone: '+923001234567' } });

// Composite unique: Prisma names it after the fields joined by "_"
const mayo = await prisma.hospital.findUnique({
  where: { name_city: { name: 'Mayo Hospital', city: 'Lahore' } },
});

// findFirst: any filter, returns the first match or null
const latest = await prisma.donation.findFirst({
  where: { donorId: id },
  orderBy: { donatedAt: 'desc' },
});

// ...OrThrow: throws a P2025 error instead of returning null
const user = await prisma.user.findUniqueOrThrow({ where: { email } });
```

> **Difference:** **`findUnique` vs `findFirst`.** `findUnique` accepts only fields that are guaranteed unique, so the type system proves at most one row matches, and Prisma can batch many `findUnique` calls made in the same tick into one query. `findFirst` accepts any `where`, takes the first row by your `orderBy` (always give one, or "first" is arbitrary), and is the right choice for "latest donation of donor X".

### Read many rows: `where`

```typescript
const donors = await prisma.donor.findMany({
  where: {
    bloodGroup: { in: ['O_NEG', 'O_POS'] },              // IN (...)
    city: { equals: 'lahore', mode: 'insensitive' },      // ILIKE-style match
    fullName: { contains: 'khan', mode: 'insensitive' },  // LIKE '%khan%'
    isAvailable: true,                                    // shorthand for equals
    createdAt: { gte: new Date('2026-01-01') },           // >=
    phone: { not: null },                                 // IS NOT NULL
    OR: [
      { lastDonationAt: null },                           // never donated
      { lastDonationAt: { lte: ninetyDaysAgo } },         // or 90+ days ago
    ],
    NOT: { city: 'Test City' },
  },
});
```

| Filter | SQL meaning | Works on |
|---|---|---|
| `equals`, `not` | `=`, `<>` | all |
| `in`, `notIn` | `IN (...)`, `NOT IN (...)` | all |
| `lt`, `lte`, `gt`, `gte` | `<`, `<=`, `>`, `>=` | numbers, dates, strings |
| `contains`, `startsWith`, `endsWith` | `LIKE '%x%'`, `'x%'`, `'%x'` | strings |
| `mode: 'insensitive'` | case-insensitive (`ILIKE`) | strings, PostgreSQL |
| `has`, `hasEvery`, `hasSome`, `isEmpty` | array operators | scalar lists |
| `path`, `string_contains`, `array_contains` | JSON operators | `Json` |
| `AND`, `OR`, `NOT` | combine conditions | everywhere |
| `null` | `IS NULL` | optional fields |

> **Common mistake:** Building a `where` object from query parameters and passing `undefined` by accident, for example `where: { city: req.query.city }` when the client sent no city. Prisma treats `undefined` as "no filter", so the query returns **every** donor. That is often what you want for optional filters, but for security filters such as `pharmacyId: user.pharmacyId` (Chapter 24) it is a data leak. Validate that security values are present before you query.

### Choosing columns: `select`, `include` and `omit`

```typescript
// select: only these fields (and nothing else)
const cards = await prisma.donor.findMany({
  select: { id: true, fullName: true, bloodGroup: true, city: true },
});

// include: all scalar fields PLUS these relations
const withUser = await prisma.donor.findUnique({
  where: { id },
  include: { user: true, donations: true },
});

// omit: all scalar fields EXCEPT these
const safeUser = await prisma.user.findUnique({
  where: { email },
  omit: { passwordHash: true },
});
```

You can also omit fields for the whole client, which is the safest default for secrets:

```typescript
export const prisma = new PrismaClient({
  adapter,
  omit: { user: { passwordHash: true } },        // never returned unless asked for
});

// The login code asks for it explicitly:
const user = await prisma.user.findUnique({
  where: { email },
  omit: { passwordHash: false },                 // include it for this one query
});
```

> **Difference:** **`select` vs `include` vs `omit`.** `select` is an **allow-list**: only what you name comes back, and you can nest relations inside it. `include` adds **relations** to the default "all scalar fields". `omit` is a **block-list** of scalar fields. You cannot use `select` and `include` at the same level of one query, because they contradict each other. For API responses prefer `select`: new columns added later (an internal note, a hash) never leak by accident.

### Sorting

```typescript
const list = await prisma.donor.findMany({
  orderBy: [
    { lastDonationAt: { sort: 'asc', nulls: 'first' } },   // never donated first
    { fullName: 'asc' },
    { id: 'asc' },                                          // tie-breaker
  ],
});

// Sort by a relation's field or by a relation count
await prisma.bloodRequest.findMany({ orderBy: { hospital: { name: 'asc' } } });
await prisma.donor.findMany({ orderBy: { donations: { _count: 'desc' } }, take: 10 });
```

### Pagination: offset and cursor

```typescript
// Offset pagination: page numbers, simple, slower on deep pages
const page = 3;
const pageSize = 20;
const [items, total] = await prisma.$transaction([
  prisma.donor.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * pageSize,               // OFFSET 40
    take: pageSize,                            // LIMIT 20
  }),
  prisma.donor.count({ where }),
]);
```

```typescript
// Cursor (keyset) pagination: "next 20 after the last one I saw"
const next = await prisma.notification.findMany({
  where: { userId },
  orderBy: { id: 'desc' },
  take: 20,
  ...(cursor && { cursor: { id: cursor }, skip: 1 }),   // skip the cursor row itself
});
const nextCursor = next.length === 20 ? next[next.length - 1].id : null;
```

> **Difference:** **offset vs cursor pagination.** With **offset** (`skip`/`take`), PostgreSQL still reads and throws away all skipped rows, so page 5,000 is slow, and rows inserted while the user scrolls cause duplicates or gaps. With **cursor** pagination, the query starts from a known row using an index, so every page is equally fast and stable, but you cannot jump to "page 37". Use offset for admin tables with page numbers (Chapter 23's donors list), and cursors for infinite scroll in Flutter, such as the BloodBridge notification feed. The cursor field must be unique and sorted (an id, or a unique timestamp plus id).

### Distinct

```typescript
// Every city that has at least one donor
const cities = await prisma.donor.findMany({ distinct: ['city'], select: { city: true } });
```

### Update

```typescript
// One row by a unique field. Throws P2025 if it does not exist
const updated = await prisma.donor.update({
  where: { id },
  data: { city: 'Karachi', isAvailable: false },
});

// Atomic number operations: no read-modify-write race
await prisma.bloodRequest.update({
  where: { id: requestId },
  data: {
    unitsFulfilled: { increment: 1 },          // SET units_fulfilled = units_fulfilled + 1
    version: { increment: 1 },
  },
});
// also: decrement, multiply, divide, set

// Many rows: returns { count }
const { count: paused } = await prisma.donor.updateMany({
  where: { lastDonationAt: { gt: ninetyDaysAgo } },
  data: { isAvailable: false },
});

// Many rows, and get them back (PostgreSQL, CockroachDB, SQLite)
const reopened = await prisma.bloodRequest.updateManyAndReturn({
  where: { status: 'MATCHED', neededBy: { gt: new Date() } },
  data: { status: 'OPEN' },
  select: { id: true },
});
```

> **Common mistake:** Reading a value, changing it in JavaScript and writing it back: `const r = await findUnique(...); await update({ data: { unitsFulfilled: r.unitsFulfilled + 1 } })`. Two donors confirming at the same moment both read `1` and both write `2`, and one donation is lost. Use `{ increment: 1 }`, which PostgreSQL applies atomically, or the optimistic locking pattern in section 31.14.

### Upsert

**Upsert** means "update if it exists, otherwise insert".

```typescript
// Register an FCM push token: one row per device
const token = await prisma.deviceToken.upsert({
  where: { token: fcmToken },                  // must be a unique field
  update: { userId, lastSeenAt: new Date() },
  create: { token: fcmToken, userId, lastSeenAt: new Date() },
});
```

(`DeviceToken` is a small model from Chapter 24's notifications; the pattern is what matters.) When the conditions allow, Prisma turns an upsert into a single `INSERT ... ON CONFLICT DO UPDATE` (Chapter 28); otherwise it runs a select followed by an insert or update, and two concurrent upserts can then collide with a `P2002` error, which you can retry.

### Delete

```typescript
await prisma.notification.delete({ where: { id: 42n } });    // BigInt id: note the n
const { count: removed } = await prisma.notification.deleteMany({
  where: { readAt: { lt: thirtyDaysAgo } },
});
```

> **Warning:** `deleteMany({})` and `updateMany({ data })` with no `where` affect **every row in the table**. Prisma will not stop you. A typo such as `where: { userID: id }` is a compile error, but a variable that is unexpectedly `undefined` (`where: { userId: undefined }`) silently becomes "no filter". Put guard checks before bulk operations and review them carefully.

> **In one line:** `findUnique`, `findMany`, `create`, `update`, `upsert` and `delete` (plus their `Many` forms) cover CRUD, with `where` for filters, `select`/`include`/`omit` for shape, `orderBy` for sorting and `skip`/`take`/`cursor` for pages.

## 31.12 Relation queries: nested reads, nested writes and relation filters

Relations are where Prisma saves the most code.

### Nested reads

```typescript
const request = await prisma.bloodRequest.findUnique({
  where: { id },
  include: {
    hospital: { select: { name: true, city: true } },
    responses: {
      where: { status: 'ACCEPTED' },
      orderBy: { respondedAt: 'asc' },
      include: { donor: { select: { fullName: true, phone: true } } },
    },
    _count: { select: { responses: true } },            // number of all responses
  },
});
// request.hospital.name, request.responses[0].donor.fullName, request._count.responses
```

The result type follows the query exactly: TypeScript knows that `request.responses[0].donor` has only `fullName` and `phone`.

### Nested writes

A **nested write** creates or links related records inside one `create` or `update`. Prisma runs the whole nested write in a single transaction.

```typescript
// Sign-up: create a user and her donor profile together
const user = await prisma.user.create({
  data: {
    email: 'ayesha@example.com',
    passwordHash,
    donor: {
      create: { fullName: 'Ayesha Khan', bloodGroup: 'O_NEG', city: 'Lahore' },
    },
  },
  include: { donor: true },
});
```

| Nested operation | Meaning |
|---|---|
| `create` | Create the related record(s) |
| `createMany` | Create many related records (one-to-many, no further nesting) |
| `connect` | Link to an existing record by a unique field |
| `connectOrCreate` | Link if it exists, otherwise create it |
| `disconnect` | Remove the link (optional relations, many-to-many) |
| `set` | Replace all links of a to-many relation (many-to-many) |
| `update`, `updateMany`, `upsert` | Change related records |
| `delete`, `deleteMany` | Delete related records |

```typescript
// A hospital staff member creates a request for her hospital
const req = await prisma.bloodRequest.create({
  data: {
    patientName: 'Bilal Ahmed',
    bloodGroup: 'B_NEG',
    unitsNeeded: 2,
    neededBy: new Date(Date.now() + 24 * 60 * 60 * 1000),
    hospital: {
      connectOrCreate: {
        where: { name_city: { name: 'Mayo Hospital', city: 'Lahore' } },
        create: { name: 'Mayo Hospital', city: 'Lahore' },
      },
    },
    requester: { connect: { id: staffUserId } },
  },
});

// Badges (implicit many-to-many)
await prisma.donor.update({
  where: { id: donorId },
  data: {
    badges: {
      connect: [{ name: 'First donation' }],
      disconnect: [{ name: 'Newcomer' }],
    },
  },
});
await prisma.donor.update({
  where: { id: donorId },
  data: { badges: { set: [{ name: '10 donations' }] } },   // replace all badges
});
```

> **Difference:** **`connect: { id }` vs setting `hospitalId` directly.** Both link a request to a hospital. `hospital: { connect: { id } }` is the **checked** form: it can use any unique field (`name_city`), and it mixes with other nested operations. `hospitalId: id` is the **unchecked** form: shorter and handy when you already have the id from a DTO. You cannot mix the two styles in one `data` object; Prisma's types will show an error if you try.

### Relation filters

Relation filters select rows by conditions on their related rows.

```typescript
// Requests that at least one donor has accepted
await prisma.bloodRequest.findMany({
  where: { responses: { some: { status: 'ACCEPTED' } } },
});

// Donors who have never donated
await prisma.donor.findMany({ where: { donations: { none: {} } } });

// Donors whose every donation was a single unit
await prisma.donor.findMany({ where: { donations: { every: { units: 1 } } } });

// To-one relations use is / isNot
await prisma.donor.findMany({ where: { user: { is: { role: 'DONOR' } } } });
await prisma.bloodRequest.findMany({ where: { verifier: { isNot: null } } });
```

| Filter | Relation | True when |
|---|---|---|
| `some` | to-many | at least one related row matches |
| `every` | to-many | all related rows match (also true when there are none) |
| `none` | to-many | no related row matches (`none: {}` = no related rows at all) |
| `is` | to-one | the related row matches |
| `isNot` | to-one | the related row does not match (or `isNot: null` = it exists) |

> **Common mistake:** Using `every` to mean "has donations, and all of them are X". `every` is also true for a donor with **zero** donations, because "all of nothing" is vacuously true. Combine it with `some: {}` when you need at least one: `donations: { some: {}, every: { units: 1 } }`.

> **Real-world example:** **NOX** shows a "silent devices" panel: devices in a group that have sent no location in the last ten minutes. With relation filters it is one query: `prisma.device.findMany({ where: { groupId, locations: { none: { recordedAt: { gte: tenMinutesAgo } } } } })`. Prisma turns it into a `NOT EXISTS` subquery, which uses the `(device_id, recorded_at)` index. Without relation filters it would be either raw SQL or loading every device's latest point into Node.js.

> **In one line:** `include` and nested `select` read related data, nested writes (`create`, `connect`, `connectOrCreate`, `set`) change several tables in one transaction, and `some`/`every`/`none`/`is` filter by related rows.

## 31.13 Counting, aggregating and grouping

```typescript
// count
const available = await prisma.donor.count({ where: { isAvailable: true } });

// aggregate: one summary row
const stats = await prisma.bloodRequest.aggregate({
  where: { status: 'OPEN' },
  _count: { _all: true },
  _sum: { unitsNeeded: true },
  _avg: { unitsNeeded: true },
  _max: { neededBy: true },
});
// { _count: { _all: 12 }, _sum: { unitsNeeded: 31 }, _avg: { unitsNeeded: 2.58 }, ... }

// groupBy: one row per group, like SQL GROUP BY
const byCityAndGroup = await prisma.donor.groupBy({
  by: ['city', 'bloodGroup'],
  where: { isAvailable: true },
  _count: { _all: true },
  having: { city: { _count: { gte: 5 } } },     // HAVING count(city) >= 5
  orderBy: { _count: { id: 'desc' } },
});
// [{ city: 'Lahore', bloodGroup: 'O_POS', _count: { _all: 412 } }, ...]
```

`_sum` and `_avg` return `null` when no rows match, so handle `stats._sum.unitsNeeded ?? 0`.

> **Difference:** **`_count` in `select` vs `count()` vs `groupBy`.** `select: { _count: { select: { donations: true } } }` adds a **per-row** count of related records to each result (how many donations each donor has). `prisma.donation.count()` returns **one number** for the whole filter. `groupBy` returns **one row per group**. For a dashboard such as "donors per city", use `groupBy`; for a donor list with a "12 donations" badge, use `_count`.

> **Note:** `groupBy` cannot group by a relation's field (for example by `hospital.city`) or use window functions. For reports such as "the top donor in each city" (Chapter 28's `ROW_NUMBER()`), use `$queryRaw` (section 31.15).

> **In one line:** `count` gives a number, `aggregate` gives one summary row, `groupBy` with `having` gives one row per group, and `_count` adds related counts to each row.

## 31.14 Transactions

A **transaction** groups several statements so that they all succeed or all fail (the A in ACID, Chapter 27). Prisma gives you three tools, from simplest to most powerful.

### 1. Nested writes are already transactions

`prisma.user.create({ data: { ..., donor: { create: {...} } } })` inserts both rows in one transaction. If the donor insert fails, the user is not created either. Prefer nested writes whenever the operation fits into one call.

### 2. Sequential transactions: an array of queries

```typescript
// Delete a user's old notifications and mark the rest as read, together
const [deleted, marked] = await prisma.$transaction([
  prisma.notification.deleteMany({ where: { userId, createdAt: { lt: thirtyDaysAgo } } }),
  prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  }),
]);
```

Prisma sends `BEGIN`, the queries in order, then `COMMIT`. If any query fails, everything is rolled back. The limitation: the queries are built **before** the transaction starts, so the second query cannot use the result of the first.

### 3. Interactive transactions: a function

```typescript
// A donor accepts a request: check it is still open, record the response,
// and mark the request MATCHED when enough donors have accepted.
const result = await prisma.$transaction(async (tx) => {
  const request = await tx.bloodRequest.findUniqueOrThrow({ where: { id: requestId } });
  if (request.status !== 'OPEN') {
    throw new Error('Request is no longer open');        // rolls back everything
  }

  await tx.requestResponse.upsert({
    where: { donorId_requestId: { donorId, requestId } },
    update: { status: 'ACCEPTED', respondedAt: new Date() },
    create: { donorId, requestId, status: 'ACCEPTED' },
  });

  const accepted = await tx.requestResponse.count({
    where: { requestId, status: 'ACCEPTED' },
  });

  if (accepted >= request.unitsNeeded) {
    await tx.bloodRequest.update({ where: { id: requestId }, data: { status: 'MATCHED' } });
  }
  return { accepted };
});
```

Inside the callback, use `tx` (a transaction client), not `prisma`. If the function returns normally, Prisma commits; if it throws, Prisma rolls back and re-throws the error.

> **Common mistake:** Calling `prisma.x` instead of `tx.x` inside an interactive transaction. The query runs on a **different connection**, outside the transaction: it is not rolled back on failure, and it may even wait forever for a lock held by the transaction itself. Name the parameter `tx` and check every line inside the callback.

### Options: timeouts and isolation level

```typescript
import { Prisma } from './generated/prisma/client';

await prisma.$transaction(
  async (tx) => {
    /* ... */
  },
  {
    maxWait: 5_000,         // ms to wait for a free connection from the pool (default 2000)
    timeout: 10_000,        // ms the whole callback may run before rollback (default 5000)
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  },
);
```

PostgreSQL's default isolation level is **Read Committed**. Chapter 29 explained the anomalies each level prevents. With `Serializable`, PostgreSQL may abort one of two conflicting transactions; Prisma reports this as error `P2034` ("write conflict or deadlock"), and the right reaction is to **retry** the whole transaction:

```typescript
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const retryable =
        e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034';
      if (!retryable || i >= attempts) throw e;
      await new Promise((r) => setTimeout(r, 50 * i));   // small back-off
    }
  }
}

await withRetry(() =>
  prisma.$transaction(async (tx) => { /* ... */ }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  }),
);
```

> **Warning:** An interactive transaction holds a database connection and its locks for as long as your callback runs. Never call slow external services inside it: no OpenAI requests, no FCM pushes, no emails, no HTTP calls to Google Maps. If FCM takes eight seconds, every other request waiting for those rows waits eight seconds too, and the pool runs dry. Do the database work in the transaction, commit, and then send notifications (or put them on a queue, Chapter 24).

### Row locks with `SELECT ... FOR UPDATE`

Prisma Client has no `forUpdate` option. When you need a pessimistic lock (Chapter 29), take it with raw SQL inside the interactive transaction:

```typescript
await prisma.$transaction(async (tx) => {
  // Lock the request row until COMMIT; a second transaction waits here
  const [row] = await tx.$queryRaw<{ units_needed: number; units_fulfilled: number }[]>`
    SELECT units_needed, units_fulfilled FROM blood_requests
    WHERE id = ${requestId} FOR UPDATE`;

  if (row.units_fulfilled >= row.units_needed) throw new Error('Already fulfilled');

  await tx.donation.create({ data: { donorId, requestId, units: 1 } });
  await tx.bloodRequest.update({
    where: { id: requestId },
    data: { unitsFulfilled: { increment: 1 } },
  });
});
```

### Optimistic concurrency control

**Optimistic locking** takes no locks at all. Each row carries a `version` number; an update succeeds only if the version is still the one you read.

```typescript
// BloodRequest has: version Int @default(0)
const req = await prisma.bloodRequest.findUniqueOrThrow({ where: { id } });

const { count } = await prisma.bloodRequest.updateMany({
  where: { id, version: req.version },            // only if nobody changed it
  data: { status: 'CANCELLED', version: { increment: 1 } },
});

if (count === 0) {
  // Someone else updated the request first: reload and ask the user again
  throw new ConflictException('This request was changed by someone else');
}
```

`updateMany` is used because `update` requires a unique `where`; it returns `{ count }`, which tells you whether your version matched.

> **Difference:** **pessimistic (`FOR UPDATE`) vs optimistic (version column) locking.** **Pessimistic** locking makes the second writer **wait** until the first commits; it is right when conflicts are frequent and short, such as many donors confirming the same urgent request in the same seconds. **Optimistic** locking lets both proceed and makes the loser **retry or report a conflict**; it is right when conflicts are rare and you do not want to hold locks, such as two admins editing the same hospital record. Both are better than the read-modify-write race.

> **Note:** Prisma 7.5 added support for **nested transactions** on SQL databases using **savepoints**, so a failure in an inner transaction can roll back only the inner part while the outer transaction continues. Most apps never need this. Keep transactions small and flat, and check the Prisma 7 transactions documentation before you rely on nesting.

> **Real-world example:** In **BloodBridge**, the first version of "confirm donation" ran: read the request, check `unitsFulfilled < unitsNeeded`, then increment, without a transaction. During a road-accident emergency in Lahore, six donors confirmed a two-unit request within a minute, and the hospital received six "confirmed" donors for two slots. The fix was the `FOR UPDATE` transaction above: the third confirmation now waits, sees that the request is full, and the app tells the donor "thank you, enough donors are already on their way" and suggests another nearby request.

> **In one line:** Use nested writes first, an array `$transaction` for independent queries, an interactive `$transaction(async (tx) => ...)` for logic between queries, and `FOR UPDATE` or a version column when concurrent writers compete.

## 31.15 Raw SQL safely

Sometimes Prisma Client's API is not enough: PostGIS distance searches, window functions, recursive CTEs, `FOR UPDATE`, full-text search or a hand-tuned report. Prisma gives you raw SQL methods on the client.

| Method | Returns | Use for |
|---|---|---|
| `$queryRaw` (tagged template) | rows (array of objects) | `SELECT`, or anything with `RETURNING` |
| `$executeRaw` (tagged template) | number of affected rows | `UPDATE`, `DELETE`, `INSERT`, DDL |
| `$queryRawUnsafe(sql, ...values)` | rows | SQL text built at runtime, **with** `$1` parameters |
| `$executeRawUnsafe(sql, ...values)` | affected rows | same, for writes |

### Tagged templates make values safe

```typescript
const city = 'Lahore';
const rows = await prisma.$queryRaw<{ id: string; full_name: string }[]>`
  SELECT id, full_name FROM donors WHERE city = ${city} LIMIT 20`;
```

This looks like string interpolation, but it is not. `$queryRaw` is a **tagged template**: JavaScript passes the SQL pieces and the values to Prisma **separately**, and Prisma sends `WHERE city = $1` with `'Lahore'` as a parameter. Even if `city` is `"x'; DROP TABLE donors; --"`, it is only ever compared as a string. This is the same parameterised query you wrote by hand with `pg` in Chapter 28.

> **Warning:** Never build raw SQL with normal string concatenation or a normal template string and pass it to the `Unsafe` methods: `` prisma.$queryRawUnsafe(`SELECT * FROM donors WHERE city = '${city}'`) `` is a textbook SQL injection hole. If you must use `$queryRawUnsafe`, put only **placeholders** in the text and pass values as extra arguments: `prisma.$queryRawUnsafe('SELECT id FROM donors WHERE city = $1', city)`.

### Building dynamic SQL safely with `Prisma.sql`, `Prisma.join` and `Prisma.raw`

```typescript
import { Prisma } from './generated/prisma/client';

const groups = ['O_NEG', 'O_POS'];

// A list of values: Prisma.join turns it into $1, $2
const byGroups = await prisma.$queryRaw`
  SELECT id FROM donors WHERE blood_group::text IN (${Prisma.join(groups)})`;

// Optional conditions as SQL fragments, still parameterised
const conditions: Prisma.Sql[] = [Prisma.sql`is_available = true`];
if (city) conditions.push(Prisma.sql`city = ${city}`);
const where = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
const rows = await prisma.$queryRaw`SELECT id, full_name FROM donors ${where} LIMIT 20`;

// Identifiers (column names) cannot be parameters: allow-list them, then Prisma.raw
const sortable = { name: 'full_name', created: 'created_at' } as const;
const sortKey: keyof typeof sortable = query.sort === 'name' ? 'name' : 'created';
const sorted = await prisma.$queryRaw`
  SELECT id, full_name FROM donors ORDER BY ${Prisma.raw(sortable[sortKey])} DESC`;
```

> **Common mistake:** Passing a user-supplied column name to `Prisma.raw(req.query.sort)`. `Prisma.raw` inserts text **unescaped**, exactly like concatenation. Only pass values from a fixed allow-list in your own code, as above.

### Example: donors within 10 km (PostGIS)

BloodBridge's core search is "available donors of this blood group within 10 km who have not donated in the last 90 days". Chapter 29 enabled PostGIS. First enable it in a migration:

```bash
npx prisma migrate dev --create-only --name enable_postgis
```

```sql
-- prisma/migrations/<time>_enable_postgis/migration.sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Then query with `$queryRaw`:

```typescript
// src/donors/nearby.ts
import { prisma } from '../db';
import type { BloodGroup } from '../generated/prisma/client';

export type NearbyDonor = { id: string; full_name: string; distance_m: number };

export function findNearbyDonors(lat: number, lng: number, group: BloodGroup, radiusKm = 10) {
  return prisma.$queryRaw<NearbyDonor[]>`
    SELECT id, full_name,
           ST_Distance(
             ST_MakePoint(longitude, latitude)::geography,
             ST_MakePoint(${lng}, ${lat})::geography
           )::float8 AS distance_m
    FROM donors
    WHERE blood_group = ${group}::"BloodGroup"          -- cast text to the enum type
      AND is_available = true
      AND latitude IS NOT NULL AND longitude IS NOT NULL
      AND (last_donation_at IS NULL OR last_donation_at <= now() - interval '90 days')
      AND ST_DWithin(
            ST_MakePoint(longitude, latitude)::geography,
            ST_MakePoint(${lng}, ${lat})::geography,
            ${radiusKm * 1000}                           -- metres
          )
    ORDER BY distance_m
    LIMIT 50`;
}
```

Note the details: raw SQL uses the **mapped** names (`donors`, `full_name`), the enum parameter needs a cast to the PostgreSQL enum type `"BloodGroup"`, PostGIS takes **longitude first**, and `::float8` makes the distance a JavaScript `number`.

> **Tip:** For production scale, store a real `geography(Point, 4326)` column with a GiST index instead of computing points from `latitude` and `longitude` on every row. Declare it in the schema as `location Unsupported("geography(Point, 4326)")?`: Prisma Migrate creates the column, but Prisma Client cannot read or write it, so you set and query it with raw SQL, and create the GiST index in a hand-edited migration (Chapter 29 shows the index).

### Types of raw results

`$queryRaw<T>` does **not** check that the rows match `T`; it trusts you. Also note how PostgreSQL types arrive:

| PostgreSQL | In raw results |
|---|---|
| `integer`, `double precision` | `number` |
| `bigint`, `count(*)` | `bigint` (cast with `::int` if the value is small) |
| `numeric` | `Prisma.Decimal` |
| `timestamptz` | `Date` |
| `json`, `jsonb` | parsed object |
| enum | `string` |

> **Common mistake:** `SELECT count(*) AS n FROM donors` returns `{ n: 12n }`, a `bigint`, and `JSON.stringify` then throws "Do not know how to serialize a BigInt". Cast in SQL (`count(*)::int`) or convert with `Number(n)`.

> **Note:** Prisma also offers **TypedSQL**: you write `.sql` files in `prisma/sql/`, `prisma generate --sql` checks them against the database and generates typed functions you call with `prisma.$queryRawTyped(...)`. It removes the "trust me" problem of `$queryRaw<T>` for larger reporting queries. It is a preview feature (`typedSql`), so check the Prisma 7 documentation before relying on it.

> **In one line:** Use `$queryRaw` and `$executeRaw` as tagged templates so every value is a parameter, build dynamic parts with `Prisma.sql` and `Prisma.join`, and allow-list anything passed to `Prisma.raw`.

> **From the past:** In October 2014 the **Drupal** project fixed a serious SQL injection flaw in Drupal 7, later nicknamed Drupalgeddon. Drupal's database layer was designed to prevent injection with placeholders, but it expanded array values into several placeholders and trusted the array keys, so an attacker could hide SQL inside a key. Automated attacks began within hours of the announcement. The Drupal security team then advised that any site not patched within about seven hours should be treated as compromised. The lesson for you: a database library lowers the risk of injection but does not remove it. Treat every input that shapes the SQL text, including names and keys, as untrusted, and allow-list it.

## 31.16 Type safety: using the generated types

The generated client exports a type for every model and for every input and output shape.

```typescript
import { Prisma, type Donor, BloodGroup } from './generated/prisma/client';

// The plain model type: all scalar fields
function label(d: Donor) {
  return `${d.fullName} (${d.bloodGroup})`;
}

// Input types for functions that build queries
function availableIn(city: string): Prisma.DonorWhereInput {
  return { city, isAvailable: true };
}

// A reusable select, checked against the model with `satisfies`
export const donorCardSelect = {
  id: true,
  fullName: true,
  bloodGroup: true,
  city: true,
} satisfies Prisma.DonorSelect;

// The type of a query result with that select
export type DonorCard = Prisma.DonorGetPayload<{ select: typeof donorCardSelect }>;
// { id: string; fullName: string; bloodGroup: BloodGroup; city: string }

// The type of a donor with her donations included
export type DonorWithDonations = Prisma.DonorGetPayload<{ include: { donations: true } }>;
```

| Type | What it is |
|---|---|
| `Donor` | One row of the model, all scalar fields |
| `Prisma.DonorWhereInput` | Everything you can put in `where` |
| `Prisma.DonorWhereUniqueInput` | `where` for `findUnique`, `update`, `delete` |
| `Prisma.DonorCreateInput` / `DonorUncheckedCreateInput` | `data` for `create` (checked: `user: { connect }`; unchecked: `userId`) |
| `Prisma.DonorUpdateInput` | `data` for `update` |
| `Prisma.DonorSelect`, `Prisma.DonorInclude` | `select` and `include` objects |
| `Prisma.DonorOrderByWithRelationInput` | `orderBy` objects |
| `Prisma.DonorGetPayload<{...}>` | The result type of a given query shape |

> **Common mistake:** Passing a DTO straight into Prisma: `prisma.donor.create({ data: dto })`. It compiles if the DTO happens to fit `DonorUncheckedCreateInput`, but any extra field that slips through validation reaches the database (mass assignment, Chapter 23). Map the DTO field by field: `data: { fullName: dto.fullName, bloodGroup: dto.bloodGroup, city: dto.city, userId: user.id }`. It is a few more lines, and it documents exactly what the endpoint can change.

> **Tip:** The Next.js frontend and the Flutter app should not import Prisma types: they belong to the database layer. Export your own response types (such as `DonorCard`) from the API, or generate them from the OpenAPI document (Chapter 23). In a Next.js project that queries the database itself, import types for Client Components from `generated/prisma/browser`, which contains enums and types but no database code.

> **In one line:** Prisma generates a type for every model, input and query shape; reuse `select` objects with `satisfies` and derive result types with `GetPayload`.

> **Looking ahead:** More and more code is written with AI assistants, and they make the kind of mistakes types catch well: a misspelled field, a missing relation or a wrong `select` shape. Generated types such as Prisma's give the assistant and the compiler the same source of truth. Expect teams to rely on strict type checks in CI to catch AI-written data access bugs before review. Types still cannot prove that a query is fast or that it filters by the right tenant. What to learn now: read the generated types, use `satisfies` and `GetPayload`, and run `tsc` in CI so a schema change breaks the build instead of production.

## 31.17 Client extensions

**Client extensions** (`$extends`) let you add behaviour to Prisma Client: computed fields, custom model methods, query hooks and client-level helpers. They replaced the old `$use` middleware, which Prisma 7 removed.

`$extends` returns a **new** client; the original is unchanged.

```typescript
// src/db.ts (continued)
const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;

export const xprisma = prisma.$extends({
  name: 'bloodbridge',

  // 1. Computed fields: calculated in Node.js after the query
  result: {
    donor: {
      canDonate: {
        needs: { isAvailable: true, lastDonationAt: true },   // fields it depends on
        compute(d) {
          if (!d.isAvailable) return false;
          if (!d.lastDonationAt) return true;
          return Date.now() - d.lastDonationAt.getTime() >= NINETY_DAYS;
        },
      },
    },
  },

  // 2. Custom model methods
  model: {
    donor: {
      async findEligible(city: string) {
        const cutoff = new Date(Date.now() - NINETY_DAYS);
        return prisma.donor.findMany({
          where: {
            city,
            isAvailable: true,
            OR: [{ lastDonationAt: null }, { lastDonationAt: { lte: cutoff } }],
          },
        });
      },
    },
  },

  // 3. Query hooks: run around every query
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const start = performance.now();
        const result = await query(args);
        const ms = performance.now() - start;
        if (ms > 200) console.warn(`Slow query ${model}.${operation}: ${ms.toFixed(0)} ms`);
        return result;
      },
    },
  },
});

// Usage
const d = await xprisma.donor.findFirst({ select: { fullName: true, canDonate: true } });
const eligible = await xprisma.donor.findEligible('Lahore');
```

### Soft deletes with an extension

A **soft delete** marks a row as deleted instead of removing it, so history survives and mistakes can be undone. With a `deletedAt DateTime? @map("deleted_at")` field on `Donor`, an extension can hide deleted rows from normal reads:

```typescript
export const softPrisma = prisma.$extends({
  query: {
    donor: {
      async findMany({ args, query }) {
        args.where = { ...args.where, deletedAt: null };   // hide soft-deleted donors
        return query(args);
      },
      async findFirst({ args, query }) {
        args.where = { ...args.where, deletedAt: null };
        return query(args);
      },
    },
  },
  model: {
    donor: {
      softDelete(id: string) {
        return prisma.donor.update({ where: { id }, data: { deletedAt: new Date() } });
      },
    },
  },
});
```

> **Warning:** Query-hook soft deletes are easy to bypass: `findUnique`, `count`, `groupBy`, relation `include`s and raw SQL are not covered unless you handle each one, and a unique constraint on `phone` still blocks a new donor from reusing a soft-deleted donor's number. Many teams prefer explicit filters (`where: { deletedAt: null }` in a shared helper) or a PostgreSQL view, because they are visible in code review. Use extensions for soft deletes only with tests that cover every read path.

> **Difference:** **computed field (`result` extension) vs database column.** A computed field such as `canDonate` is calculated in Node.js after each query; it costs nothing to store, is always current, but **cannot be used in `where` or `orderBy`**, because the database does not know it. If you need to filter or sort by it, express the rule in the `where` clause (as `findEligible` does) or store it in a column.

> **In one line:** `$extends` returns an enhanced client with computed fields, custom methods and query hooks, and it is the Prisma 7 replacement for middleware.

## 31.18 Handling Prisma errors

Prisma throws a few error classes, all exported on the `Prisma` namespace of your generated client:

| Class | When |
|---|---|
| `Prisma.PrismaClientKnownRequestError` | The database rejected the query for a known reason; has a `code` such as `P2002` |
| `Prisma.PrismaClientValidationError` | The query object is invalid (wrong field, wrong type); a bug in your code |
| `Prisma.PrismaClientInitializationError` | Prisma could not start or connect (wrong URL, database down) |
| `Prisma.PrismaClientUnknownRequestError` | The database failed for an unmapped reason |
| `Prisma.PrismaClientRustPanicError` | Legacy; only possible with the old Rust engine |

### The error codes you will meet every week

| Code | Meaning | Typical cause | HTTP status |
|---|---|---|---|
| `P2002` | Unique constraint failed | Email or phone already registered | 409 Conflict |
| `P2003` | Foreign key constraint failed | `hospitalId` does not exist; deleting a parent with `Restrict` | 409 or 400 |
| `P2025` | Required record not found | `update`/`delete` of a missing id, `...OrThrow` | 404 Not Found |
| `P2034` | Transaction conflict or deadlock | Serializable conflicts | retry, then 409 |
| `P2024` | Timed out waiting for a connection | Pool exhausted | 503 |
| `P1001` | Cannot reach the database server | Database down, wrong host | 503 (at start-up: crash) |

```typescript
import { Prisma } from './generated/prisma/client';

try {
  await prisma.user.create({ data: { email, passwordHash } });
} catch (e) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    throw new ConflictException('Email is already registered');
  }
  throw e;                                     // anything else: let the global filter decide
}
```

> **Note:** With Prisma 7's driver adapters, the details of a `P2002` error live under `e.meta.driverAdapterError.cause` (for example `{ kind: 'UniqueConstraintViolation', constraint: { index: 'users_email_key' } }`), and the older `e.meta.target` field that many tutorials read is often missing. Do not build user-facing messages from `meta`; decide the message from the operation you were doing, as above. If one table has several unique fields, check them explicitly before inserting or name your constraints clearly and log the constraint for debugging.

> **Difference:** **checking first vs catching `P2002`.** "Check if the email exists, then insert" has a race: two sign-ups with the same email can both pass the check. The unique constraint in the database is the real guarantee, so you must handle `P2002` anyway. Checking first is still useful for a friendly message in the common case; catching the error covers the rare race.

In NestJS, translate these codes in **one** global exception filter rather than in every service. Chapter 24 (section 24.18) builds that filter: `P2002` becomes 409, `P2025` becomes 404, `P2003` becomes 409, and everything unknown becomes a generic 500 that never reveals table names.

> **In one line:** Catch `PrismaClientKnownRequestError` and map its `code` (`P2002`, `P2025`, `P2003`, `P2034`) to HTTP responses in one place; never send Prisma's raw message to clients.

## 31.19 Prisma in NestJS

Chapter 23 (section 23.19) built the integration you use in every NestJS project. Here is the complete picture of how the files connect, plus two patterns that Chapter 23 did not need.

```text
bloodbridge-api/
├── prisma/
│   ├── schema.prisma            # models (this chapter)
│   ├── migrations/              # SQL history, committed
│   └── seed.ts                  # test data (section 31.21)
├── prisma.config.ts             # CLI: schema path, migrations, DATABASE_URL
├── src/
│   ├── generated/prisma/        # generated client (git-ignored)
│   ├── prisma/
│   │   ├── prisma.module.ts     # @Global() module exporting PrismaService
│   │   └── prisma.service.ts    # extends PrismaClient, connects on start-up
│   ├── donors/
│   │   └── donors.service.ts    # injects PrismaService
│   └── app.module.ts            # imports ConfigModule, PrismaModule, features
└── tsconfig.build.json          # excludes prisma/ and prisma.config.ts
```

```typescript
// src/prisma/prisma.service.ts (as in Chapter 23)
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    const adapter = new PrismaPg({ connectionString });
    super({ adapter, omit: { user: { passwordHash: true } } });   // secrets hidden by default
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

> **Note:** `onModuleDestroy` runs only when Nest shuts down cleanly. Call `app.enableShutdownHooks()` in `main.ts` (Chapter 24) so that a `SIGTERM` from Docker or Railway closes the pool instead of leaving connections half-open on the database.

### Transactions across services

A use case often spans services: confirming a donation writes a `Donation` (DonationsService) and updates the `BloodRequest` (RequestsService). Let each service method accept an optional transaction client:

```typescript
// src/requests/requests.service.ts
import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  addFulfilledUnit(requestId: string, db: Prisma.TransactionClient = this.prisma) {
    return db.bloodRequest.update({
      where: { id: requestId },
      data: { unitsFulfilled: { increment: 1 } },
    });
  }
}
```

```typescript
// src/donations/donations.service.ts
@Injectable()
export class DonationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requests: RequestsService,
  ) {}

  confirm(donorId: string, requestId: string) {
    return this.prisma.$transaction(async (tx) => {
      const donation = await tx.donation.create({ data: { donorId, requestId } });
      await this.requests.addFulfilledUnit(requestId, tx);   // same transaction
      await tx.donor.update({ where: { id: donorId }, data: { lastDonationAt: new Date() } });
      return donation;
    });
  }
}
```

`Prisma.TransactionClient` is the type of `tx`. Because `PrismaService` extends `PrismaClient`, it also fits that type, so the default `= this.prisma` works when the method is called outside a transaction.

### Using an extended client in NestJS

`$extends` returns a new object, so `PrismaService extends PrismaClient` cannot simply "be" the extended client. Provide it under its own token with a factory (Chapter 23's custom providers):

```typescript
// src/prisma/extended-prisma.provider.ts
import { PrismaService } from './prisma.service';

export const EXTENDED_PRISMA = Symbol('EXTENDED_PRISMA');

export const extendedPrismaProvider = {
  provide: EXTENDED_PRISMA,
  inject: [PrismaService],
  useFactory: (prisma: PrismaService) =>
    prisma.$extends({
      result: {
        donor: {
          canDonate: {
            needs: { isAvailable: true, lastDonationAt: true },
            compute: (d) =>
              d.isAvailable &&
              (!d.lastDonationAt || Date.now() - d.lastDonationAt.getTime() >= 90 * 864e5),
          },
        },
      },
    }),
};

export type ExtendedPrisma = ReturnType<typeof extendedPrismaProvider.useFactory>;
```

Add `extendedPrismaProvider` to `providers` and `exports` of `PrismaModule`, then inject it with `@Inject(EXTENDED_PRISMA) private readonly db: ExtendedPrisma`. Both share the same connection pool, because the extension wraps the same client.

> **Real-world example:** **BloodBridge** runs the same `PrismaService` inside the REST controllers, the Socket.IO gateway that streams new requests to nearby donors (Chapter 25) and the `@Cron` job that re-enables donors 90 days after their last donation (Chapter 24). All three inject the one singleton, so the API process opens at most ten database connections no matter how many features use the database.

> **In one line:** In NestJS, Prisma is one global `PrismaService` singleton; pass `Prisma.TransactionClient` between services for shared transactions, and provide extended clients through a factory provider.

## 31.20 Prisma in Next.js

Next.js Server Components, Server Actions and Route Handlers run on the server, so they can query the database directly (Chapter 17). Pillpoint's public search page does exactly that.

The challenge is **hot reload**: in development, Next.js re-runs your modules on every change, and each run would create a new `PrismaClient` with a new pool until PostgreSQL refuses connections. The fix stores the client on `globalThis`, which survives reloads:

```typescript
// src/lib/prisma.ts
import 'server-only';                              // build error if imported in the browser
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

```tsx
// src/app/medicines/[slug]/page.tsx: a Server Component
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export default async function MedicinePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const medicine = await prisma.medicine.findUnique({
    where: { slug },
    select: {
      name: true,
      stock: {
        where: { quantity: { gt: 0 } },
        select: { quantity: true, pharmacy: { select: { name: true, address: true } } },
        orderBy: { quantity: 'desc' },
        take: 20,
      },
    },
  });
  if (!medicine) notFound();

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">{medicine.name}</h1>
      <ul className="mt-4 space-y-2">
        {medicine.stock.map((s) => (
          <li key={s.pharmacy.name}>
            {s.pharmacy.name}, {s.pharmacy.address}: {s.quantity} in stock
          </li>
        ))}
      </ul>
    </main>
  );
}
```

(`Medicine`, `Stock` and `Pharmacy` are Pillpoint's models; the pattern is the same as BloodBridge's.)

> **Difference:** **querying Prisma from Next.js vs calling the NestJS API.** Querying directly from Server Components is simple and fast for read-only public pages, and it is the right choice for a small full-stack Next.js app. Calling the NestJS API keeps **one** place for business rules, authorisation and validation, which matters once a Flutter app, a dashboard and a website all use the same data. Pillpoint does both: the public medicine pages read with Prisma for speed, while pharmacy stock updates always go through the NestJS API and its ownership checks (Chapter 24).

> **Warning:** Serverless platforms (Vercel functions) can start hundreds of short-lived instances, each with its own pool. Keep `max` small (for example `max: 1` to `5` per instance) and put a pooler in front of PostgreSQL (section 31.23), or each burst of traffic can exhaust the database's connection limit.

> **In one line:** In Next.js, cache one Prisma Client on `globalThis` during development, import it only from server code, and keep pools small on serverless platforms.

> **From the past:** In December 2019 Amazon Web Services announced **RDS Proxy**, a managed connection pooler for its MySQL and PostgreSQL databases. A major reason was AWS Lambda: each function instance opened its own connections, and a burst of traffic could start hundreds of instances at once and exhaust the database's connection limit. The proxy keeps a shared pool and lends connections to functions as they need them. Serverless database providers built similar poolers into their platforms for the same reason. The lesson for you: serverless code scales by multiplying instances, so the database sees the total of every instance's pool. Keep each pool small, and put a pooler in front when traffic can spike.

## 31.21 Seeding

**Seeding** fills a database with initial or test data: blood groups and badges, test hospitals, twenty fake donors for the Flutter developer. The seed command is configured in `prisma.config.ts` (`migrations.seed: 'tsx prisma/seed.ts'`).

```typescript
// prisma/seed.ts
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, BloodGroup } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const BADGES = ['First donation', '10 donations', 'Rare group hero'];
const HOSPITALS = [
  { name: 'Mayo Hospital', city: 'Lahore' },
  { name: 'Services Hospital', city: 'Lahore' },
  { name: 'Jinnah Hospital', city: 'Karachi' },
];

async function main() {
  // upsert makes the seed idempotent: running it twice creates no duplicates
  for (const name of BADGES) {
    await prisma.badge.upsert({ where: { name }, update: {}, create: { name } });
  }
  for (const h of HOSPITALS) {
    await prisma.hospital.upsert({ where: { name_city: h }, update: {}, create: h });
  }

  const groups = Object.values(BloodGroup);
  for (let i = 1; i <= 20; i++) {
    const email = `donor${i}@example.com`;
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: 'not-a-real-hash',          // test data only
        donor: {
          create: {
            fullName: `Test Donor ${i}`,
            bloodGroup: groups[i % groups.length],
            city: i % 2 === 0 ? 'Lahore' : 'Karachi',
            latitude: 31.52 + i * 0.001,
            longitude: 74.35 + i * 0.001,
          },
        },
      },
    });
  }
  console.log('Seed finished');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
```

```bash
npx prisma db seed                 # runs the seed command from prisma.config.ts
npx prisma migrate reset && npx prisma db seed   # fresh database with test data
```

> **Difference:** **seed data vs reference data in migrations.** **Seed data** is for development and tests: fake donors, demo hospitals. It must never run in production. **Reference data** that production needs to work (for example the list of Pakistani cities used for validation) belongs in a **migration** as `INSERT` statements, or in a separate, idempotent production script, so every environment gets it through `migrate deploy`.

> **Tip:** Generate realistic fake data with the `@faker-js/faker` package (names, phone numbers, coordinates) instead of `Test Donor 1`. Realistic data finds layout bugs (long Urdu names in Flutter cards) and performance problems (10,000 donors, not 20) early.

## 31.22 Prisma Studio

**Prisma Studio** is a visual editor for your data that runs in the browser.

```bash
npx prisma studio          # opens http://localhost:5555
```

It reads `prisma.config.ts`, shows each model as a table, follows relations with a click, filters and sorts, and lets you edit, add and delete rows. Recent Prisma 7 releases added a dark mode and links between related records.

> **Warning:** Studio edits the database in `DATABASE_URL` directly, with no undo and no audit log. It is excellent for a local database and dangerous against production. If you must inspect production, use a read-only database user, and never leave a Studio session open against it.

> **In one line:** Seed with an idempotent `prisma/seed.ts` run by `prisma db seed`, and browse local data with `prisma studio`.

## 31.23 Performance

Prisma is fast enough for almost every app when you follow a handful of rules. Most "Prisma is slow" problems are really query-shape, index or pool problems.

### Rule 1: select only what you need

```typescript
// Sends every column of every donor, including ones the screen never shows
const all = await prisma.donor.findMany({ where: { city } });

// Sends four columns: less I/O, less memory, less JSON, nothing secret
const cards = await prisma.donor.findMany({
  where: { city },
  select: donorCardSelect,                  // from section 31.16
  take: 20,
});
```

### Rule 2: avoid N+1 queries

The **N+1 problem** (Chapter 29) is one query for a list plus one more query **per item**:

```typescript
// BAD: 1 query for requests + 1 query per request = 51 queries for 50 requests
const requests = await prisma.bloodRequest.findMany({ where: { status: 'OPEN' }, take: 50 });
for (const r of requests) {
  const hospital = await prisma.hospital.findUnique({ where: { id: r.hospitalId } });
  console.log(r.patientName, hospital?.name);
}

// GOOD: 2 queries in total, whatever the number of requests
const withHospital = await prisma.bloodRequest.findMany({
  where: { status: 'OPEN' },
  take: 50,
  include: { hospital: { select: { name: true } } },
});
```

By default, Prisma loads an `include` with a **second query** that uses `WHERE id IN (...)`, so a list with two relations costs three queries, not 101. The `relationJoins` preview feature adds `relationLoadStrategy: 'join'`, which loads relations in a single SQL query using PostgreSQL's JSON functions; measure both on your data before switching.

> **Common mistake:** Hiding N+1 inside a `map` with `Promise.all`: `await Promise.all(requests.map((r) => prisma.hospital.findUnique(...)))`. It runs in parallel, so it feels faster, but it still sends N queries and grabs N connections from the pool at once. (Prisma batches `findUnique` calls made in the same tick into one query, but `findFirst` and `findMany` are not batched.) Use `include`, or collect the ids and run one `findMany({ where: { id: { in: ids } } })`.

### Rule 3: index what you filter, sort and join on

Prisma creates indexes for `@id`, `@unique` and `@@unique`, and nothing else. Every foreign key and every common `where`/`orderBy` needs an `@@index` you write. Find slow queries with the query log or `pg_stat_statements`, and check them with `EXPLAIN ANALYZE` (Chapter 29):

```sql
EXPLAIN ANALYZE
SELECT id, full_name FROM donors
WHERE blood_group = 'O_NEG' AND city = 'Lahore' AND is_available = true
LIMIT 20;
-- Look for "Index Scan using donors_blood_group_city_idx", not "Seq Scan on donors"
```

### Rule 4: size the connection pool

In Prisma 7, the pool belongs to the `pg` driver inside the adapter, and you configure it there:

```typescript
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  max: 10,                          // connections in this process's pool (pg default: 10)
  connectionTimeoutMillis: 5_000,   // wait at most 5 s for a connection (pg default: no limit)
  idleTimeoutMillis: 300_000,       // close idle connections after 5 min (pg default: 10 s)
});
```

| Setting | Prisma 6 (URL parameter) | Prisma 7 (`pg` option) | `pg` default |
|---|---|---|---|
| Pool size | `connection_limit` | `max` | 10 |
| Wait for a connection | `pool_timeout` | `connectionTimeoutMillis` | 0 (wait forever) |
| Idle connection lifetime | `max_idle_connection_lifetime` | `idleTimeoutMillis` | 10 s |
| Maximum connection lifetime | `max_connection_lifetime` | `maxLifetimeSeconds` | 0 (no limit) |

The budget is simple arithmetic: **instances × pool size** must stay below PostgreSQL's `max_connections` (often 100 on small managed plans), with room left for migrations, Studio and admin tools. Three NestJS instances with `max: 20` use 60 connections.

> **Warning:** Prisma 6 URL parameters such as `?connection_limit=5&pool_timeout=10` are **ignored** by the Prisma 7 adapter. After an upgrade, the pool silently becomes the `pg` default of 10 with no connection timeout, so an exhausted pool makes requests hang instead of failing quickly. Set `max` and `connectionTimeoutMillis` explicitly.

### Rule 5: use a pooler when you have many instances

**PgBouncer** (Chapter 29) or your provider's built-in pooler (Neon, Supabase, Railway) sits between many app instances and PostgreSQL and shares a small number of real database connections between them. With a pooler in **transaction mode**, give the app the **pooled** URL and give the CLI a **direct** URL, because migrations need session features:

```ini
# .env
DATABASE_URL="postgresql://app:secret@pooler.example.com:6543/bloodbridge"   # app
DIRECT_URL="postgresql://app:secret@db.example.com:5432/bloodbridge"         # CLI
```

```typescript
// prisma.config.ts: the CLI uses the direct connection
datasource: { url: env('DIRECT_URL') },
```

> **Note:** **Prisma Accelerate**, Prisma's hosted connection pool and query cache, is being retired on 1 December 2026. If an older project uses a `prisma://` or `prisma+postgres://accelerate...` URL with `withAccelerate()`, plan its removal: connect directly through the pg adapter (with a pooler if needed), and replace Accelerate's `cacheStrategy` with your own caching, such as Redis through `@nestjs/cache-manager` (Chapter 24).

### Rule 6: batch writes and keep transactions short

Use `createMany`, `updateMany` and `deleteMany` for bulk work, process large imports in chunks of 1,000 rows, and never do slow I/O inside a transaction (section 31.14). Prisma 7.4 also added a **query plan cache**, so repeated queries with the same shape (only values differ) skip recompilation; writing queries with a stable shape helps it.

> **Real-world example:** **NOX** receives a GPS point from every active device every ten seconds. The first version did one `prisma.locationPoint.create()` per Socket.IO message plus an `update` of the device's `lastSeenAt`, which meant two queries and two round trips per message, and the pool ran out at about 3,000 devices. The fix buffered points in memory for one second and wrote them with one `createMany`, updated `lastSeenAt` with one `$executeRaw` `UPDATE ... FROM (VALUES ...)`, and kept only the latest position per device in Redis for the live map (Chapter 25). Database writes dropped from thousands per second to about two.

> **In one line:** Select only needed fields, load relations with `include` instead of loops, index your filters, size the adapter's pool for instances × connections, use a pooler at scale, and batch writes.

> **From the past:** In 2015, the same year Facebook open-sourced GraphQL, it also released a small JavaScript library called **DataLoader**. GraphQL resolves each field separately, so a list of 50 posts with their authors would naturally run one query for the posts and one more per author. DataLoader collects all the IDs requested during one tick of the event loop, sends them to the database as a single batched query, and caches the results for the rest of the request. It became a standard part of GraphQL servers in Node.js. Prisma applies the same idea internally to batch `findUnique` calls made in the same tick. The lesson for you: N+1 is a pattern, not a bug in one library, and the fix is always to batch.

## 31.24 Testing code that uses Prisma

There are two kinds of tests, and you need both (Chapter 24 sets up Jest in NestJS).

### Unit tests: mock Prisma

A unit test checks your **logic** without a database. Replace `PrismaService` with a fake object that has only the methods the service calls:

```typescript
// src/donors/donors.service.spec.ts
import { Test } from '@nestjs/testing';
import { DonorsService } from './donors.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DonorsService', () => {
  const prismaMock = {
    donor: { findMany: jest.fn(), count: jest.fn() },
    $transaction: jest.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  };
  let service: DonorsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [DonorsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = moduleRef.get(DonorsService);
  });

  it('filters by city case-insensitively', async () => {
    prismaMock.donor.findMany.mockResolvedValue([]);
    await service.findByCity('lahore');
    expect(prismaMock.donor.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { city: { equals: 'lahore', mode: 'insensitive' } },
      }),
    );
  });
});
```

Unit tests are fast, but they prove only that you **called** Prisma in a certain way, not that the query is correct or that the constraint exists.

### Integration tests: a real test database

An integration test runs the real query against a real, disposable PostgreSQL:

```bash
# A separate database on another port, deleted when the container stops
docker run -d --rm --name bb-test-db -p 5433:5432 \
  -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=bloodbridge_test \
  postgres:17
```

```ini
# .env.test
DATABASE_URL="postgresql://test:test@localhost:5433/bloodbridge_test"
```

```typescript
// test/global-setup.ts: runs once before all integration tests
import { execSync } from 'node:child_process';
import { config } from 'dotenv';

export default async function globalSetup() {
  config({ path: '.env.test', override: true });
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
```

```typescript
// test/db-utils.ts: empty every table between tests (keeps the structure)
import type { PrismaClient } from '../src/generated/prisma/client';

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE notifications, donations, request_responses, blood_requests,
      "_BadgeToDonor", badges, donors, hospitals, users
    RESTART IDENTITY CASCADE`);
}
```

```typescript
// test/users.int-spec.ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Prisma } from '../src/generated/prisma/client';
import { resetDatabase } from './db-utils';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

beforeEach(() => resetDatabase(prisma));
afterAll(() => prisma.$disconnect());

it('rejects a second user with the same email (P2002)', async () => {
  await prisma.user.create({ data: { email: 'a@example.com', passwordHash: 'x' } });

  await expect(
    prisma.user.create({ data: { email: 'a@example.com', passwordHash: 'y' } }),
  ).rejects.toMatchObject({ code: 'P2002' });
});

it('deleting a user cascades to the donor profile', async () => {
  const user = await prisma.user.create({
    data: {
      email: 'b@example.com',
      passwordHash: 'x',
      donor: { create: { fullName: 'B', bloodGroup: 'A_POS', city: 'Lahore' } },
    },
  });
  await prisma.user.delete({ where: { id: user.id } });
  expect(await prisma.donor.count()).toBe(0);
});
```

> **Warning:** A test helper that runs `TRUNCATE` will happily empty whatever database `DATABASE_URL` points to. Guard it: refuse to run unless the URL contains `_test` or the host is `localhost`, for example `if (!process.env.DATABASE_URL?.includes('_test')) throw new Error('Refusing to reset a non-test database')`.

> **Difference:** **mocked Prisma vs a test database.** A **mock** tests your service's decisions in milliseconds and never fails because of Docker, but it cannot catch a wrong `where`, a missing index or a missing unique constraint. A **test database** catches all of those, and also proves your migrations apply cleanly, at the cost of seconds per test file. Use mocks for branching business logic, and a real database for repositories, transactions, constraints and every e2e test (Chapter 24).

> **Tip:** Integration tests that share one database must run one file at a time: `jest --runInBand`. In CI (Chapter 34), start PostgreSQL as a **service container**, run `npx prisma migrate deploy`, then run the tests.

> **In one line:** Mock `PrismaService` to unit-test logic, and run integration tests against a disposable PostgreSQL that is migrated with `migrate deploy` and truncated between tests.

> **Looking ahead:** Starting a real PostgreSQL for each test run used to be slow, so many teams mocked everything. That is changing. Tools such as Testcontainers start a throwaway database in seconds, and serverless providers offer copy-on-write branches of a whole database for each pull request. Expect integration tests against a real, migrated database to become the normal default in CI, with mocks kept for pure business logic. What to learn now: write tests that create their own data and clean up after themselves, and run `migrate deploy` in CI so the test database always matches your migrations.

## 31.25 Prisma versions: 6, 7 and 8

You will read tutorials and maintain projects written for different Prisma versions, so you need to recognise each setup.

### What Prisma 7 changed

| Area | Prisma 6 and earlier | Prisma 7 |
|---|---|---|
| Generator | `prisma-client-js`, into `node_modules` | `prisma-client`, `output` required, into your source tree |
| Import | `import { PrismaClient } from '@prisma/client'` | `import { PrismaClient } from './generated/prisma/client'` |
| Query execution | Rust query engine binary | WebAssembly query compiler + JavaScript driver |
| Connecting | `new PrismaClient()` read `url` from the schema | `new PrismaClient({ adapter: new PrismaPg({...}) })` |
| CLI connection | `url = env("DATABASE_URL")` in `schema.prisma` | `datasource.url` in `prisma.config.ts` |
| `.env` loading | automatic | your job (`import 'dotenv/config'`) |
| After `migrate dev` | client regenerated, seed run | neither: run `generate` and `db seed` yourself |
| Middleware | `prisma.$use(...)` | removed; use `$extends` |
| Pool settings | URL parameters | driver options (`max`, ...) |
| SSL | invalid certificates often accepted | `pg` validates certificates (configure `ssl`) |
| Requirements | Node.js 18+ | Node.js 20.19+, TypeScript 5.4+ |
| MongoDB | supported | not yet; MongoDB projects stay on Prisma 6 (Chapter 30) |

A typical Prisma 6 project looks like this, and you can recognise it instantly by the `url` in the schema and the `@prisma/client` import:

```text
// Prisma 6 style (legacy)
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### Upgrading a Prisma 6 project to 7

```bash
npm install -D prisma@7
npm install @prisma/client@7 @prisma/adapter-pg pg dotenv
```

1. Create `prisma.config.ts` with `schema`, `migrations` and `datasource.url`, and move `url`, `directUrl` and `shadowDatabaseUrl` out of the schema.
2. Change the generator to `provider = "prisma-client"` with an `output` and, for NestJS, `moduleFormat = "cjs"`.
3. Run `npx prisma generate` and replace every `@prisma/client` import with the generated path.
4. Create the client with `new PrismaPg({ connectionString })` and pass it as `adapter`.
5. Replace `$use` middleware with `$extends`.
6. Move pool URL parameters to adapter options, and check SSL settings for managed databases.
7. Add `prisma generate` and `prisma db seed` where your scripts relied on them running automatically.
8. Run the full test suite against a copy of production data before deploying.

> **Note:** Prisma 6 receives security patches only until 19 November 2026. Plan upgrades of older Prisma 6 PostgreSQL projects now.

### Prisma 8 (release candidate)

At the time of writing (November 2026), **Prisma 8** is a release candidate, and its CLI is already what `npm install prisma` and `prisma@latest` install. Prisma 8 is a new design: the schema file becomes a **contract** (`contract.prisma`), `generate` becomes `prisma contract emit`, the client is imported from `@prisma/orm-postgres`, and queries look different (`db.orm.public.User.where({...}).all()`). It can read an existing Prisma 7 schema and run side by side with Prisma 7 on the same database, so teams can move one route at a time. Several Prisma 7 features are not available in it yet. Prisma 7 receives bug fixes and security updates for 18 months after Prisma 8's final release.

> **Warning:** Because `latest` now points to Prisma 8, CI scripts and Dockerfiles that run `npm install prisma` or `npx prisma@latest` can suddenly install a CLI that does not understand your project. Pin `"prisma": "^7"` and `"@prisma/client": "^7"` in `package.json`, use `npm ci` so the lock file decides (Chapter 3), and write `npx prisma@7` in any one-off command outside the project.

> **Difference:** **Prisma 7 vs Prisma 8 for your projects today.** Prisma 7 is the stable, fully documented version that Chapters 23, 24 and this chapter use; everything you learn here applies directly to it. Prisma 8 is worth trying on a side project once it reaches general availability, but moving production apps such as BloodBridge should wait until the features they rely on (nested writes, `$extends`, error codes, isolation levels) are supported, and should follow Prisma's official side-by-side migration guide.

> **In one line:** Prisma 7 means `prisma.config.ts`, the `prisma-client` generator with an `output`, and a driver adapter; recognise Prisma 6 by `url` in the schema, and pin version 7 now that `latest` is Prisma 8.

> **Looking ahead:** Prisma has changed a lot in a short time: a new generator, a config file, driver adapters and a new query engine within a couple of major versions. Expect it, and other fast-moving TypeScript tools, to keep shipping breaking changes in major releases, with long upgrade guides and automated code changes. Tutorials and AI assistants trained on older code will often show the previous style. What to learn now: pin exact major versions, read the upgrade guide before every major bump, and learn to recognise which version a code example was written for.


## 31.26 Putting it all together: the BloodBridge data layer

This section assembles everything into the data layer of the BloodBridge API: the complete schema, the migration, seed data, and the two most important operations, creating a request that notifies nearby eligible donors, and confirming a donation without overbooking.

### Step 1: the complete schema

```text
// prisma/schema.prisma (BloodBridge, complete)

generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"
  moduleFormat = "cjs"
}

datasource db {
  provider = "postgresql"
}

enum Role {
  DONOR
  HOSPITAL_STAFF
  ADMIN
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

enum RequestStatus {
  OPEN
  MATCHED
  FULFILLED
  CANCELLED
}

enum ResponseStatus {
  PENDING
  ACCEPTED
  DECLINED
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String   @map("password_hash")
  role         Role     @default(DONOR)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(3)

  referrerId String? @map("referrer_id")
  referrer User? @relation("Referral", fields: [referrerId], references: [id])
  referrals  User[]  @relation("Referral")

  donor         Donor?
  requests      BloodRequest[] @relation("Requester")
  verified      BloodRequest[] @relation("Verifier")
  notifications Notification[]

  @@map("users")
}

model Donor {
  id             String     @id @default(uuid())
  userId         String     @unique @map("user_id")
  fullName       String     @map("full_name") @db.VarChar(120)
  phone          String?    @unique @db.VarChar(20)
  bloodGroup     BloodGroup @map("blood_group")
  city           String     @db.VarChar(80)
  latitude       Float?
  longitude      Float?
  isAvailable    Boolean    @default(true) @map("is_available")
  lastDonationAt DateTime?  @map("last_donation_at") @db.Timestamptz(3)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt      DateTime   @updatedAt @map("updated_at") @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  donations Donation[]
  responses RequestResponse[]
  badges    Badge[]

  @@index([bloodGroup, city])
  @@map("donors")
}

model Hospital {
  id       String         @id @default(uuid())
  name     String
  city     String
  requests BloodRequest[]

  @@unique([name, city])
  @@map("hospitals")
}

model BloodRequest {
  id             String        @id @default(uuid())
  patientName    String        @map("patient_name")
  bloodGroup     BloodGroup    @map("blood_group")
  unitsNeeded    Int           @map("units_needed")
  unitsFulfilled Int           @default(0) @map("units_fulfilled")
  status         RequestStatus @default(OPEN)
  neededBy       DateTime      @map("needed_by") @db.Timestamptz(3)
  version        Int           @default(0)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  hospitalId     String        @map("hospital_id")
  requesterId    String        @map("requester_id")
  verifierId     String?       @map("verifier_id")

  hospital  Hospital          @relation(fields: [hospitalId], references: [id])
  requester User @relation("Requester", fields: [requesterId], references: [id])
  verifier User? @relation("Verifier", fields: [verifierId], references: [id])
  responses RequestResponse[]
  donations Donation[]

  @@index([status, bloodGroup])
  @@map("blood_requests")
}

model RequestResponse {
  donorId     String         @map("donor_id")
  requestId   String         @map("request_id")
  status      ResponseStatus @default(PENDING)
  respondedAt DateTime @default(now()) @map("responded_at") @db.Timestamptz(3)

  donor Donor @relation(fields: [donorId], references: [id], onDelete: Cascade)
  request BloodRequest @relation(fields: [requestId], references: [id])

  @@id([donorId, requestId])
  @@index([requestId])
  @@map("request_responses")
}

model Donation {
  id        String   @id @default(uuid())
  donorId   String   @map("donor_id")
  requestId String?  @map("request_id")
  units     Int      @default(1)
  donatedAt DateTime @default(now()) @map("donated_at") @db.Timestamptz(3)

  donor   Donor         @relation(fields: [donorId], references: [id])
  request BloodRequest? @relation(fields: [requestId], references: [id])

  @@index([donorId, donatedAt(sort: Desc)])
  @@map("donations")
}

model Badge {
  id     Int     @id @default(autoincrement())
  name   String  @unique
  donors Donor[]

  @@map("badges")
}

model Notification {
  id        BigInt    @id @default(autoincrement())
  userId    String    @map("user_id")
  title     String
  body      String
  data      Json?
  readAt    DateTime? @map("read_at") @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt(sort: Desc)])
  @@map("notifications")
}
```

Every design decision in this file has been explained in this chapter:

- **Ids** are UUID strings created by Prisma Client (31.6); `Notification` uses a `BigInt` autoincrement id because it is the largest table and is paged with a cursor (31.11).
- **Times** use `@db.Timestamptz(3)` (31.5).
- **Names** follow PostgreSQL conventions through `@map` and `@@map`, so raw SQL reads naturally (31.6).
- `User`–`Donor` is **one-to-one** through the unique `userId`; deleting a user cascades to the donor profile (31.8).
- `Donation.donor` keeps the default `Restrict`: medical history cannot disappear with a careless delete (31.8).
- `RequestResponse` is an **explicit many-to-many** with a composite primary key; `Badge` is an **implicit** one (31.8).
- `BloodRequest` has **two relations to `User`** with names, and a `version` column for optimistic locking (31.8, 31.14).
- Indexes match the main queries: donors by group and city, open requests by group, donations and notifications by owner and time (31.23).

### Step 2: migrate, generate, seed

```bash
npx prisma format && npx prisma validate
npx prisma migrate dev --name init           # review prisma/migrations/*_init/migration.sql
npx prisma migrate dev --create-only --name enable_postgis
# put CREATE EXTENSION IF NOT EXISTS postgis; into that migration.sql, then:
npx prisma migrate dev
npx prisma generate
npx prisma db seed
npx prisma studio                            # check the data
```

### Step 3: create a request and notify nearby eligible donors

```typescript
// src/requests/create-request.ts
import { prisma } from '../db';
import { Prisma, type BloodGroup } from '../generated/prisma/client';

type NearbyDonor = { id: string; user_id: string; distance_m: number };

export type CreateRequestInput = {
  patientName: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  neededBy: Date;
  hospitalId: string;
  requesterId: string;
  lat: number;                      // hospital location
  lng: number;
};

const label = (g: BloodGroup) => g.replace('_POS', '+').replace('_NEG', '-');  // O_NEG -> O-

export async function createRequestAndMatch(input: CreateRequestInput) {
  const { lat, lng, ...data } = input;

  // 1. Database work only, inside one short transaction
  const result = await prisma.$transaction(async (tx) => {
    const request = await tx.bloodRequest.create({
      data,                                            // unchecked input: ids directly
      select: { id: true, bloodGroup: true },
    });

    // 2. Eligible donors within 10 km: same group, available, 90-day cooldown
    const donors = await tx.$queryRaw<NearbyDonor[]>`
      SELECT id, user_id,
             ST_Distance(ST_MakePoint(longitude, latitude)::geography,
                         ST_MakePoint(${lng}, ${lat})::geography)::float8 AS distance_m
      FROM donors
      WHERE blood_group = ${request.bloodGroup}::"BloodGroup"
        AND is_available = true
        AND latitude IS NOT NULL AND longitude IS NOT NULL
        AND (last_donation_at IS NULL OR last_donation_at <= now() - interval '90 days')
        AND ST_DWithin(ST_MakePoint(longitude, latitude)::geography,
                       ST_MakePoint(${lng}, ${lat})::geography, 10000)
      ORDER BY distance_m
      LIMIT 50`;

    // 3. One INSERT for all in-app notifications
    if (donors.length > 0) {
      await tx.notification.createMany({
        data: donors.map((d) => ({
          userId: d.user_id,
          title: `Urgent: ${label(request.bloodGroup)} blood needed`,
          body: `A hospital ${(d.distance_m / 1000).toFixed(1)} km from you needs help`,
          data: { requestId: request.id } satisfies Prisma.InputJsonValue,
        })),
      });
    }
    return { request, donors };
  });

  // 4. After COMMIT: slow external work (FCM push, Socket.IO event) goes here,
  //    or onto a BullMQ queue (Chapter 24), never inside the transaction.
  return result;
}
```

The flow across the layers:

```text
Flutter app (hospital staff)
   │  POST /v1/requests  { patientName, bloodGroup, unitsNeeded, ... }
   ▼
NestJS RequestsController ── ValidationPipe checks the DTO (Chapter 23)
   ▼
RequestsService.createRequestAndMatch()
   │  BEGIN
   │    INSERT INTO blood_requests ...            (Prisma Client)
   │    SELECT ... ST_DWithin(...) LIMIT 50       ($queryRaw, PostGIS)
   │    INSERT INTO notifications VALUES (...)    (createMany)
   │  COMMIT
   ▼
after commit: FCM push to each donor's phone, Socket.IO "request:new" event
   ▼
Flutter app (donors) shows the request; donor taps "I can donate"
```

### Step 4: confirm a donation without overbooking

```typescript
// src/donations/confirm-donation.ts
import { prisma } from '../db';

export class RequestFullError extends Error {}

export async function confirmDonation(donorId: string, requestId: string) {
  return prisma.$transaction(async (tx) => {
    // Lock the request row: concurrent confirmations wait here, one at a time
    const [req] = await tx.$queryRaw<
      { units_needed: number; units_fulfilled: number; status: string }[]
    >`SELECT units_needed, units_fulfilled, status::text AS status
      FROM blood_requests WHERE id = ${requestId} FOR UPDATE`;

    if (!req || req.status === 'CANCELLED' || req.units_fulfilled >= req.units_needed) {
      throw new RequestFullError('Enough donors are already on their way');
    }

    const donation = await tx.donation.create({ data: { donorId, requestId } });
    const fulfilled = req.units_fulfilled + 1;

    await tx.bloodRequest.update({
      where: { id: requestId },
      data: {
        unitsFulfilled: { increment: 1 },
        version: { increment: 1 },
        status: fulfilled >= req.units_needed ? 'FULFILLED' : 'MATCHED',
      },
    });

    // Start the donor's 90-day cooldown and record her response
    await tx.donor.update({
      where: { id: donorId },
      data: { lastDonationAt: donation.donatedAt },
    });
    await tx.requestResponse.upsert({
      where: { donorId_requestId: { donorId, requestId } },
      update: { status: 'ACCEPTED' },
      create: { donorId, requestId, status: 'ACCEPTED' },
    });

    return donation;
  });
}
```

In NestJS, both functions become methods of services that inject `PrismaService` instead of importing `prisma`, and the controller turns `RequestFullError` into a `409 Conflict` with a friendly message. Exercise 13 asks you to write the integration test that fires five confirmations at a two-unit request in parallel and proves that exactly two succeed.

> **Real-world example:** This is the shape of the production BloodBridge data layer: about 90 per cent of queries are plain Prisma Client calls with `select`, the radius search is one reviewed `$queryRaw`, the overbooking guard is one `FOR UPDATE`, and slow notifications happen after commit. When a query becomes slow, the team first reads the query log and `EXPLAIN ANALYZE`, and only then considers changing the code.

## Prisma cheat sheet

| Goal | Command or code |
|---|---|
| Install Prisma 7 | `npm i -D prisma@7` · `npm i @prisma/client@7 @prisma/adapter-pg pg dotenv` |
| Initialise | `npx prisma init --datasource-provider postgresql --output ../src/generated/prisma` |
| Format / validate the schema | `npx prisma format` · `npx prisma validate` |
| New migration (development) | `npx prisma migrate dev --name add_x` |
| Write it but do not apply | `npx prisma migrate dev --create-only --name x` |
| Apply in CI / production | `npx prisma migrate deploy` |
| Migration state | `npx prisma migrate status` |
| Wipe local database | `npx prisma migrate reset` (then `npx prisma db seed`) |
| Prototype without migrations | `npx prisma db push` |
| Read an existing database | `npx prisma db pull` |
| Regenerate the client | `npx prisma generate` |
| Seed / browse | `npx prisma db seed` · `npx prisma studio` |
| Create the client | `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })` |
| Only some columns | `select: { id: true, fullName: true }` |
| Add relations | `include: { donations: true }` |
| Hide a column | `omit: { passwordHash: true }` |
| Case-insensitive match | `{ city: { equals: c, mode: 'insensitive' } }` |
| Relation filters | `some` · `every` · `none` · `is` · `isNot` |
| Atomic counter | `data: { units: { increment: 1 } }` |
| Pagination | `skip`/`take` · `cursor: { id }, skip: 1, take` |
| Transaction | `prisma.$transaction([q1, q2])` · `prisma.$transaction(async (tx) => ...)` |
| Raw SQL | `` prisma.$queryRaw`SELECT ... WHERE id = ${id}` `` |
| Unique violation | `e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'` |

## Chapter summary

- An **ORM** maps tables to typed objects and writes routine SQL for you. It saves code and prevents typos, but hides SQL you still need to understand. **Query builders** keep SQL's shape with types; **raw SQL** gives full control.
- **Prisma** is schema-first: `schema.prisma` generates both SQL **migrations** and a fully typed **client**. In Prisma 7, the client compiles queries with a WebAssembly **query compiler** and sends them through a **driver adapter** (`@prisma/adapter-pg` on top of `pg`).
- Install `prisma@7` and `@prisma/client@7`; keep CLI settings (schema path, migrations, seed, `DATABASE_URL`) in **`prisma.config.ts`**, and load `.env` yourself with `dotenv`. The generator is `prisma-client` with a required `output`; use `moduleFormat = "cjs"` for NestJS.
- Models have fields with **types**, modifiers (`?`, `[]`) and **attributes**: `@id`, `@default`, `@unique`, `@updatedAt`, `@map`, `@db.*`, and block attributes `@@id`, `@@unique`, `@@index`, `@@map`. Use `@db.Timestamptz(3)` for times and `@map`/`@@map` for snake_case names.
- **Enums** become PostgreSQL enum types and TypeScript unions. **Relations** are a foreign key plus relation fields: one-to-one needs a unique foreign key, many-to-many is implicit (hidden `_AToB` table) or explicit (your own join model). Name relations when there are several between the same models. **Referential actions** (`Cascade`, `Restrict`, `SetNull`) decide what happens on delete.
- `migrate dev` creates and applies reviewed SQL locally; `migrate deploy` applies it in CI and production; `migrate reset` wipes a local database; `db push` is for prototypes. Edit SQL by hand for renames, backfills, extensions and concurrent indexes. **Baseline** existing databases with `migrate diff` and `migrate resolve --applied`.
- Prisma Client CRUD: `findUnique`, `findFirst`, `findMany`, `create`, `createMany(AndReturn)`, `update`, `updateMany(AndReturn)`, `upsert`, `delete`, `deleteMany`, `count`, `aggregate`, `groupBy`. Shape results with `select`, `include` and `omit`; sort with `orderBy`; paginate with `skip`/`take` or a `cursor`.
- **Nested writes** (`create`, `connect`, `connectOrCreate`, `set`) change several tables atomically; **relation filters** (`some`, `every`, `none`, `is`, `isNot`) filter by related rows.
- **Transactions**: array form for independent queries, interactive `$transaction(async (tx) => ...)` for logic, with `timeout` and `isolationLevel`; retry `P2034`; use `FOR UPDATE` or a `version` column for concurrent writers. Never call slow services inside a transaction.
- **Raw SQL** with `$queryRaw`/`$executeRaw` tagged templates is parameterised and safe; build dynamic SQL with `Prisma.sql` and `Prisma.join`, and only allow-listed text in `Prisma.raw`. Raw SQL uses the mapped table and column names.
- **Client extensions** (`$extends`) add computed fields, model methods and query hooks; they replaced middleware. Map **error codes** (`P2002`, `P2025`, `P2003`, `P2034`) to HTTP responses in one global filter.
- In **NestJS**, use one global `PrismaService` and pass `Prisma.TransactionClient` between services; in **Next.js**, cache the client on `globalThis` in development.
- **Performance**: select only needed fields, avoid N+1 with `include` or `in` queries, index foreign keys and filters, size the adapter pool (`max`, `connectionTimeoutMillis`), use a pooler at scale, batch writes. Accelerate is retired on 1 December 2026.
- **Testing**: mock `PrismaService` for unit tests; use a disposable PostgreSQL migrated with `migrate deploy` and truncated between tests for integration tests.
- Recognise **Prisma 6** projects (`prisma-client-js`, `url` in the schema, `@prisma/client` imports), and pin version 7 now that npm's `latest` tag is the **Prisma 8** release candidate.

## Key terms

| Term | Simple meaning |
|---|---|
| ORM | A library that maps database tables to objects and writes routine SQL |
| Query builder | A library that builds SQL with chained, typed function calls |
| Impedance mismatch | The difference between how tables and objects represent data |
| Prisma schema | The `.prisma` file describing datasource, generator, models and enums |
| `prisma.config.ts` | The TypeScript file configuring the Prisma CLI (schema, migrations, URL, seed) |
| Generator | The schema block that decides what client code is generated and where |
| Prisma Client | The generated, typed database client used by your code |
| Query compiler | Prisma 7's WebAssembly component that turns client calls into SQL |
| Driver adapter | A package connecting Prisma Client to a normal JavaScript database driver |
| Model | A schema block describing one table |
| Attribute | `@` or `@@` annotation changing a field or model (id, default, index...) |
| Native type | The exact database column type, set with `@db.*` |
| Relation field | A field that links models in the client but is not a database column |
| Relation scalar field | The real foreign key column, such as `userId` |
| Implicit many-to-many | A many-to-many relation whose join table Prisma creates and hides |
| Explicit many-to-many | A many-to-many relation with a join model you write yourself |
| Referential action | What happens to children when a parent is deleted or updated |
| Migration | A versioned SQL file that changes the database structure |
| Shadow database | A temporary database `migrate dev` uses to detect changes and drift |
| Drift | The database structure no longer matching the migration history |
| Baselining | Marking an initial migration as already applied on an existing database |
| Introspection | Reading an existing database's structure into the schema (`db pull`) |
| Nested write | Creating or linking related records inside one create or update |
| Relation filter | A `where` condition on related records (`some`, `every`, `none`) |
| Interactive transaction | A transaction defined by an async function that receives `tx` |
| Optimistic locking | Detecting concurrent changes with a version column instead of locks |
| Tagged template | A template literal passed to a function, used by `$queryRaw` for safe parameters |
| Client extension | An `$extends` enhancement adding fields, methods or query hooks |
| Seeding | Filling a database with initial or test data |
| N+1 problem | One query for a list plus one query per item |
| Connection pool | A set of open database connections shared by requests |

## Exercises

1. Create a new project, install Prisma 7 with the pg adapter, run `prisma init`, rename the config to `prisma.config.ts`, and run `npx prisma validate`. Write down which file the CLI says it loaded.
2. Write a `Hospital` and `Ward` schema (one hospital has many wards) with `@map`/`@@map` snake_case names and `@db.Timestamptz(3)` times. Run `migrate dev` and explain every line of the generated `migration.sql`.
3. Add a `Donor`–`Badge` implicit many-to-many relation, then convert it to an explicit `DonorBadge` model with an `awardedAt` column. Write the migration SQL so existing links are kept.
4. Rename the `city` field to `town` in two ways: with `@map` (no migration) and with an edited `RENAME COLUMN` migration. Show that no data is lost in either case.
5. Write a `findMany` for available `O_NEG` or `O_POS` donors in Lahore (case-insensitive) who have never donated or donated more than 90 days ago, returning only `id`, `fullName` and the number of donations, sorted by last donation with `NULL` first.
6. Implement cursor pagination for notifications with a `nextCursor` in the response, and test it with 55 seeded notifications and a page size of 20.
7. Use `groupBy` to produce "number of available donors per city and blood group, only groups with at least 3 donors", then write the same report in SQL with `$queryRaw` and compare the results.
8. Create a user, her donor profile and two badges in one nested write. Then make the second badge name invalid on purpose and prove that nothing was created.
9. Write `withRetry` for `P2034` and an interactive `Serializable` transaction that moves units from one request to another. Run two of them in parallel and observe the retry.
10. Write a safe `searchDonors({ city?, groups?, sort })` with `$queryRaw`, `Prisma.sql`, `Prisma.join` and an allow-listed sort column. Try to inject `"; DROP TABLE donors; --"` through every parameter and show that it fails harmlessly.
11. Add a `canDonate` computed field with `$extends`, then explain why you cannot use it in `where`, and write the equivalent `where` clause.
12. Write a NestJS global exception filter (or extend Chapter 24's) that maps `P2002`, `P2003`, `P2025` and `P2024` to suitable HTTP responses, and unit-test it with fake Prisma errors.
13. Write an integration test against a Docker test database that fires five `confirmDonation` calls in parallel at a two-unit request and asserts that exactly two succeed and `unitsFulfilled` is 2. Then remove `FOR UPDATE` and watch the test fail.
14. Turn on query logging for a page that lists 50 open requests with hospital and requester names. Count the queries, rewrite any N+1 loop, configure the adapter with `max` and `connectionTimeoutMillis`, and write a short note on how many API instances your database's `max_connections` allows.

## Interview questions

> **Interview:** What is an ORM, and what are its trade-offs compared with raw SQL?

An ORM maps relational tables to objects in the application language and generates the routine SQL for create, read, update and delete operations, including relation loading and usually migrations. Its benefits are type safety, less repetitive code, consistent parameterisation that prevents SQL injection in normal queries, and versioned schema changes. Its costs are hidden SQL that can be slow or numerous (N+1), weaker support for database-specific features, and an extra abstraction that still leaks: you need to understand indexes, transactions and locking anyway. Most production teams use an ORM for everyday queries and raw SQL for reports, geospatial queries and hot paths.

> **Interview:** How does Prisma 7 differ from Prisma 6?

Prisma 7 removed the Rust query engine. Queries are compiled by a WebAssembly query compiler inside the Node.js process and executed through a driver adapter such as `@prisma/adapter-pg`, so every client is created with an adapter. The new `prisma-client` generator requires an `output` path and generates TypeScript into the source tree, imported from that folder instead of `@prisma/client`. CLI configuration, including the database URL, moved from the schema to `prisma.config.ts`, and `.env` is no longer loaded automatically. Middleware was removed in favour of client extensions, `migrate dev` no longer generates the client or runs the seed, and pool settings come from the driver instead of URL parameters.

> **Interview:** What is the difference between `prisma migrate dev`, `prisma migrate deploy` and `prisma db push`?

`migrate dev` is a development command: it uses a shadow database to compare the migration history with the schema, writes a new SQL migration, applies it locally and can reset the database when it detects drift. `migrate deploy` applies only existing, committed migrations in order, never creates or resets anything, and is the command for CI and production. `db push` makes the database match the schema directly without creating any migration history, which is useful for prototypes and throwaway test databases but not for shared environments.

> **Interview:** How would you rename a column with Prisma without losing data?

Prisma compares structures, so renaming a field in the schema generates a drop and an add, which loses the data. If only the code name should change, I keep the column and use `@map("old_name")`, which needs no migration. If the database column must be renamed, I run `prisma migrate dev --create-only`, replace the generated `DROP`/`ADD` with `ALTER TABLE ... RENAME COLUMN`, review it, and then apply it. For changes that also transform data, I use an expand-and-contract sequence: add the new column, backfill it, deploy code that uses it, and drop the old column in a later migration.

> **Interview:** What is the N+1 problem and how do you avoid it in Prisma?

It is when code runs one query to fetch a list and then one more query for each item, for example fetching 50 requests and then each request's hospital in a loop, which makes 51 round trips. In Prisma I avoid it by loading the relation with `include` or a nested `select`, which Prisma resolves with one extra query using `IN`, or by collecting the ids and running a single `findMany` with `in`. I verify with query logging, and for heavy pages I select only the needed fields and make sure the foreign keys are indexed.

> **Interview:** Explain the difference between Prisma's sequential and interactive transactions.

A sequential transaction is `prisma.$transaction([query1, query2])`: the queries are built in advance and executed in order inside one database transaction, and all are rolled back if one fails, but later queries cannot depend on earlier results. An interactive transaction is `prisma.$transaction(async (tx) => { ... })`: you run queries through `tx`, use their results in normal code, and throwing rolls everything back. Interactive transactions support options such as `timeout`, `maxWait` and `isolationLevel`, but they hold a connection and locks while the function runs, so they must be short and must not call external services.

> **Interview:** How do you prevent two users from booking the last unit of a resource at the same time?

A read-modify-write sequence without protection is a race condition. In Prisma I either take a pessimistic lock with `SELECT ... FOR UPDATE` through `$queryRaw` inside an interactive transaction, so concurrent transactions wait and see the updated count, or use optimistic locking: a `version` column and an `updateMany` whose `where` includes the version I read, treating a count of zero as a conflict to retry or report. Simple counters can also use atomic `increment` with a database check constraint. The choice depends on how often conflicts happen: frequent, short conflicts suit locks; rare conflicts suit optimistic locking.

> **Interview:** Is `$queryRaw` vulnerable to SQL injection?

Not when used as a tagged template. `` prisma.$queryRaw`... WHERE city = ${city}` `` sends the SQL text and the values separately, so values become bound parameters such as `$1` and can never change the query structure. Injection becomes possible with `$queryRawUnsafe` or `$executeRawUnsafe` when the SQL string is built by concatenating user input, or with `Prisma.raw` given user input. Dynamic fragments should be built with `Prisma.sql` and `Prisma.join`, and identifiers such as sort columns must come from an allow-list.

> **Interview:** How do you handle a unique constraint violation in a Prisma-based API?

The database constraint is the source of truth, so the code must handle the error even if it checks first, because two requests can pass a pre-check at the same time. Prisma throws `PrismaClientKnownRequestError` with code `P2002`. I map it to a `409 Conflict` with a clear, operation-specific message, ideally in one global exception filter, alongside `P2025` to 404 and `P2003` to 409. I never return Prisma's raw error message to clients, because it exposes table and column names.

> **Interview:** How do you manage database connections with Prisma in NestJS and in serverless environments?

In NestJS I create one `PrismaService` that extends `PrismaClient` with a pg driver adapter, register it as a global singleton, connect in `onModuleInit` so bad configuration fails at start-up, and disconnect in `onModuleDestroy` with shutdown hooks enabled. The pool size is set on the adapter with `max`, and the total across instances must stay below PostgreSQL's `max_connections`. In serverless environments every instance has its own pool, so I keep `max` very small, reuse the client across invocations, and put a pooler such as PgBouncer or the provider's pooler in front of the database, using a direct URL only for migrations.
