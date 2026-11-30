# Chapter 28: SQL in Depth (with PostgreSQL)

Every app you build ends up asking a database questions. NOX asks "where is every device right now, and which ones have not reported in five minutes?". BloodBridge asks "which O-negative donors within 10 km have not donated in the last 90 days?". Pillpoint asks "which pharmacies near this user have Panadol in stock?". The language you use to ask these questions, and to change the data, is **SQL**.

ORMs such as Prisma (Chapter 31, Prisma ORM) write most everyday SQL for you, so it is tempting to skip learning it. That works until the first slow page, the first wrong report, the first migration that needs hand-written SQL, or the first interview that says "write a query that returns the top three donors per city". At that point you need to read and write SQL with confidence. The good news is that SQL is small at its core and very consistent. Once the basic shape of a query clicks, every advanced feature is a small addition to that shape.

In Chapter 27 (Database Fundamentals and Design) you learned how to design tables, keys and relationships. This chapter is about *using* them. We install PostgreSQL, learn the `psql` client, build the BloodBridge practice database, and then go from the simplest `SELECT` to window functions, recursive queries, JSONB, materialized views and safe parameterised queries from Node.js, Python and Prisma. Every example runs against the same small dataset, so you can type along and check the output yourself.

**What you will learn in this chapter**

- What SQL is, where it came from, and how PostgreSQL fits in
- Installing PostgreSQL on Linux, macOS, Windows and Docker, and connecting to it
- The `psql` client and its most useful backslash commands
- DDL: creating, changing and dropping tables and schemas
- DML: inserting (with `RETURNING` and `ON CONFLICT` upserts), updating and deleting rows
- `SELECT` in depth: filtering, operators, pattern matching, `NULL` handling, sorting and pagination
- Aggregate functions, `GROUP BY` and `HAVING`
- Every kind of `JOIN`, with diagrams
- Subqueries, correlated subqueries, `EXISTS` and `LATERAL`
- Common table expressions (`WITH`) and recursive queries
- Window functions: ranking, `LAG`/`LEAD`, running totals
- Set operations, `CASE`, date and time functions, time zones and string functions
- Querying JSON with `jsonb`
- Views and materialized views
- The logical order in which SQL runs a query
- SQL injection and how to prevent it with parameterised queries in `pg`, Python and Prisma

> **Analogy:** Think of the database as a very large, very organised library, and SQL as the request slip you hand to the librarian. You do not walk the shelves yourself. You write *what* you want ("all books by this author, published after 2010, newest first") and the librarian decides *how* to find them fastest. We will come back to this librarian throughout the chapter.

## 28.1 What SQL is

**SQL** (Structured Query Language, pronounced "S-Q-L" or "sequel") is the standard language for working with **relational databases**: databases that store data in tables of rows and columns, linked by keys.

> **The problem it solved:** In the 1960s, programs read data by following pointers through files and hierarchical records. To answer a new question you had to write a new program that knew exactly how the data was laid out on disk. In 1970 Edgar F. Codd, a researcher at IBM, published the relational model: data as simple tables, queried with mathematics rather than navigation. At IBM, Donald Chamberlin and Raymond Boyce designed a language for it called SEQUEL in the mid-1970s, later renamed SQL. Oracle shipped one of the first commercial SQL databases, and SQL became an ANSI standard in 1986 and an ISO standard soon after. The big idea survived fifty years: you describe the result you want and the database works out how to get it.

### Declarative, not step by step

Most code you write is **imperative**: you tell the computer each step. SQL is **declarative**: you describe the result.

```typescript
// Imperative TypeScript: you describe HOW
const result = [];
for (const donor of donors) {
  if (donor.bloodGroup === 'O-' && donor.isAvailable) {
    result.push(donor.name);
  }
}
result.sort();
```

```sql
-- Declarative SQL: you describe WHAT
SELECT name
FROM donors
WHERE blood_group = 'O-' AND is_available
ORDER BY name;
```

The database has a component called the **query planner** (or optimiser). It reads your SQL, looks at the tables, indexes and statistics, and chooses a plan: which index to use, which table to read first, how to join them. You change the plan by adding indexes, not by rewriting loops. Chapter 29 (PostgreSQL in Production, and MySQL) shows how to read these plans with `EXPLAIN`.

> **Key idea:** SQL describes the shape of the answer. The database decides the steps. This is why the same short query can run in a millisecond on a million rows once the right index exists.

### The parts of SQL

SQL is one language, but its statements fall into groups. You will hear these names in documentation and interviews.

| Group | Stands for | What it does | Statements |
|---|---|---|---|
| **DDL** | Data Definition Language | Defines structure | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DML** | Data Manipulation Language | Changes rows | `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DQL** | Data Query Language | Reads rows | `SELECT` |
| **DCL** | Data Control Language | Permissions | `GRANT`, `REVOKE` |
| **TCL** | Transaction Control Language | Groups statements into transactions | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

Many people count `SELECT` as part of DML. Both views are common; what matters is knowing which statements change structure and which change data.

### SQL dialects and why this book uses PostgreSQL

Every database implements the SQL standard plus its own extras. The core (`SELECT`, `JOIN`, `GROUP BY`, `INSERT`) is almost identical everywhere. The extras differ: PostgreSQL has `RETURNING`, `ILIKE` and `jsonb`; MySQL has `ON DUPLICATE KEY UPDATE`; SQL Server has `TOP`. These variations are called **dialects**.

> **The problem it solved:** PostgreSQL grew out of the POSTGRES research project led by Michael Stonebraker at the University of California, Berkeley, in the mid-1980s. POSTGRES did not originally speak SQL. In 1995 two students added an SQL interpreter and released it as Postgres95, and in 1996 it was renamed PostgreSQL. Since then a worldwide open-source community has released a major version every year. It is free, follows the SQL standard closely, and adds powerful features such as JSON, full-text search and extensions like PostGIS. That combination is why it is the default database for NestJS, Prisma, Supabase, Neon and Railway projects.

> **Difference:** **SQL vs PostgreSQL vs Prisma.** **SQL** is the language. **PostgreSQL** is a database server that understands SQL (a dialect of it) and stores your data. **Prisma** is a TypeScript library that generates SQL for you and sends it to PostgreSQL. Prisma does not replace SQL; it writes it.

> **In one line:** SQL is the declarative language for asking a relational database for data, and PostgreSQL is the open-source database server we use to run it.

> **Looking ahead:** Large language models can now turn a plain-English question into SQL, and database tools, dashboards and coding assistants are building this in. Expect more of the SQL in your projects to be drafted by AI, from quick reports to migrations. The risk moves from writing SQL to checking it: a generated query can run, return plausible numbers and still be wrong, for example by joining on the wrong column or forgetting about `NULL`. Expect teams to give AI tools read-only database roles for this reason. What to learn now: read SQL fluently and know how to verify a result, because you will review far more queries than you type.

## 28.2 Installing PostgreSQL and connecting

You need two things: the **server** (the program that stores data and runs queries, usually listening on port 5432) and a **client** (a program that sends SQL to the server). `psql` is the official command-line client. GUI clients such as pgAdmin, DBeaver, TablePlus and the VS Code PostgreSQL extensions are also clients.

> **Difference:** **database server vs database vs client.** The **server** (also called a *cluster* in PostgreSQL) is one running PostgreSQL process tree with one data folder. Inside one server you create many **databases** (`bloodbridge`, `pillpoint`, `nox_dev`). A **client** (`psql`, pgAdmin, your NestJS app) connects to one database on one server at a time.

### Ubuntu and Debian

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib   # server + extra extensions
psql --version                                   # check the client version
sudo systemctl status postgresql                 # is the server running?
```

Ubuntu's own repository may lag behind the newest major version. The PostgreSQL project publishes an official apt repository (instructions are on postgresql.org under "Download > Linux > Ubuntu") if you need the latest release.

On Linux, the installer creates an operating-system user called `postgres` and a database **role** (PostgreSQL's word for a user) with the same name. By default, local connections use **peer authentication**: you may log in as the database role that matches your Linux user name. So the first login is:

```bash
sudo -u postgres psql          # run psql as the Linux user "postgres"
```

Inside `psql`, create a role for yourself and a database to practise in:

```sql
CREATE ROLE willaye WITH LOGIN CREATEDB PASSWORD 'change-me-locally';
CREATE DATABASE bloodbridge OWNER willaye;
```

Now you can connect as yourself:

```bash
psql -h localhost -U willaye -d bloodbridge
```

### macOS

```bash
brew install postgresql@17          # or the newest version Homebrew offers
brew services start postgresql@17   # start it now and at login
createdb bloodbridge                # Homebrew makes a role named after your macOS user
psql bloodbridge
```

Postgres.app is a popular alternative: a menu-bar app that bundles the server and tools.

### Windows

Download the installer from postgresql.org (it is built by EDB). It installs the server as a Windows service, `psql`, and pgAdmin. During setup you choose a password for the `postgres` role; remember it. Alternatively, install PostgreSQL inside WSL 2 using the Ubuntu steps above (Chapter 3, The Terminal and Linux).

### Docker (the easiest way to get any version)

```bash
docker run --name pg-dev \
  -e POSTGRES_USER=willaye \
  -e POSTGRES_PASSWORD=devpassword \
  -e POSTGRES_DB=bloodbridge \
  -p 5432:5432 \
  -v pgdata:/var/lib/postgresql/data \
  -d postgres:17

docker exec -it pg-dev psql -U willaye -d bloodbridge   # psql inside the container
```

The `-v pgdata:...` part stores the data in a named Docker volume so it survives when the container is removed. Chapter 33 (Docker and Docker Compose) explains every flag and shows the same setup in `docker-compose.yml`.

> **Note:** Official PostgreSQL images from version 18 onwards expect the volume at `/var/lib/postgresql` rather than `/var/lib/postgresql/data`. If you use `postgres:18` or newer, check the image documentation on Docker Hub for the current mount path.

### Connection strings

Applications connect with a **connection string** (also called a connection URL or DSN). Prisma, the `pg` driver, Python's psycopg and almost every hosting provider use this format:

```text
postgresql://willaye:devpassword@localhost:5432/bloodbridge?sslmode=disable
└────┬───┘   └──┬──┘ └────┬────┘ └───┬───┘ └┬─┘ └────┬────┘ └──────┬──────┘
  scheme      user   password     host   port  database      options
```

```ini
# .env in a NestJS + Prisma project (never commit this file)
DATABASE_URL="postgresql://willaye:devpassword@localhost:5432/bloodbridge?schema=public"
```

Managed providers (Neon, Supabase, Railway, RDS) give you a URL with `sslmode=require`, which encrypts traffic between your app and the database.

> **Warning:** A connection string contains a password. Keep it in `.env` or your host's secret settings, never in source code, screenshots or chat messages. If you leak one, rotate the password immediately.

> **Common mistake:** Getting `psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL: role "willaye" does not exist`. This happens because `psql` with no `-U` uses your Linux user name as the role name, and no such role exists yet. Fix it by creating the role (as shown above) or by connecting with `-U postgres`.

> **In one line:** Install the server, create a role and a database, then connect with `psql` or a connection string of the form `postgresql://user:password@host:port/database`.

## 28.3 The psql client

`psql` is a terminal program that sends your SQL to the server and prints the results as tables. It also has its own **meta-commands**, which start with a backslash and are handled by `psql` itself, not by the server.

```bash
psql -h localhost -p 5432 -U willaye -d bloodbridge   # host, port, user, database
psql "postgresql://willaye:devpassword@localhost:5432/bloodbridge"  # same, as a URL
psql -d bloodbridge -c "SELECT now();"                # run one command and exit
psql -d bloodbridge -f schema.sql                     # run a whole file and exit
```

The prompt shows the database name. `=>` means a normal role; `=#` means a superuser.

```text
bloodbridge=> SELECT 1 + 1;
 ?column?
----------
        2
(1 row)

bloodbridge=>
```

A statement only runs when you end it with a **semicolon**. If you press Enter without one, the prompt changes to `bloodbridge->` to show it is waiting for more.

### The meta-commands you will use daily

| Command | What it does |
|---|---|
| `\?` | Help for all meta-commands |
| `\h SELECT` | SQL syntax help for a statement |
| `\l` | List all databases on the server |
| `\c pillpoint` | Connect to another database |
| `\conninfo` | Show which database, user, host and port you are connected to |
| `\dn` | List schemas |
| `\dt` | List tables in the current search path |
| `\dt bloodbridge.*` | List tables in one schema |
| `\d donors` | Describe a table: columns, types, defaults, indexes, constraints, foreign keys |
| `\d+ donors` | The same with more detail (size, storage, comments) |
| `\di` / `\dv` / `\dm` / `\df` | List indexes / views / materialized views / functions |
| `\du` | List roles |
| `\x` | Toggle expanded display (one column per line), great for wide rows |
| `\x auto` | Use expanded display only when a result is too wide |
| `\timing` | Show how long each query takes |
| `\i file.sql` | Run SQL from a file |
| `\e` | Open the last query in your editor (`$EDITOR`) |
| `\copy` | Import or export CSV between your machine and a table |
| `\pset null '∅'` | Show `NULL` as a visible symbol instead of blank |
| `\q` | Quit (Ctrl+D also works) |

```text
bloodbridge=> \x
Expanded display is on.
bloodbridge=> SELECT * FROM users WHERE id = 1;
-[ RECORD 1 ]-------------------------
id          | 1
email       | ayesha@example.com
full_name   | Ayesha Khan
phone       | +923001111111
city        | Lahore
role        | admin
referred_by |
created_at  | 2026-01-05 10:00:00+05
deleted_at  |
```

### Importing and exporting CSV

```sql
-- Export: runs on YOUR machine, writes a file you own
\copy (SELECT id, full_name, city FROM users) TO 'users.csv' WITH (FORMAT csv, HEADER)

-- Import into an existing table
\copy donors_import FROM 'donors.csv' WITH (FORMAT csv, HEADER)
```

> **Difference:** **`\copy` vs `COPY`.** `COPY` is an SQL command that runs **on the server** and reads or writes files on the server's disk, so it needs special privileges and the file must be on the database machine. `\copy` is a `psql` meta-command that streams the data through your client connection and uses files **on your computer**. On managed databases you almost always want `\copy`.

### A comfortable `~/.psqlrc`

`psql` runs `~/.psqlrc` at start-up, like `.bashrc` for the shell.

```text
\set QUIET 1
\pset null '∅'
\x auto
\timing on
\set HISTSIZE 5000
\set ON_ERROR_ROLLBACK interactive
\set QUIET 0
```

`ON_ERROR_ROLLBACK interactive` means a typo inside a transaction does not ruin the whole transaction when you are typing by hand.

> **Tip:** Avoid typing passwords. Put them in `~/.pgpass` (one line per server: `host:port:database:user:password`) and run `chmod 600 ~/.pgpass`. `psql`, `pg_dump` and other tools read it automatically.

> **Try it:** Connect to any database and run `\l`, `\conninfo`, `\timing` and then `SELECT now();`. Notice that `\timing` prints how long the query took.

> **In one line:** `psql` runs SQL ending in `;` on the server, and backslash commands such as `\l`, `\c`, `\dt`, `\d` and `\x` are its own shortcuts for exploring and formatting.

> **From the past:** In August 2020 the committee that names human genes, the **HGNC**, renamed a set of genes such as `SEPT1` and `MARCH1` to `SEPTIN1` and `MARCHF1`. The reason was Microsoft Excel. When scientists opened gene lists in Excel, it silently turned those names into dates such as 1 September and 1 March, and a 2016 study found these errors in the supplementary data of many published papers. The scientists could not change the tool everyone used, so they changed the data instead. The lesson for you: a tool that guesses types will eventually guess wrong. When you import CSV into PostgreSQL, the target table's column types decide how each value is read, so create the table with the right types first and check the imported rows.

## 28.4 The BloodBridge practice database

The rest of the chapter uses one small database based on the BloodBridge design from Chapter 27. It has five tables:

```text
               users
   (id, email, full_name, phone, city,
    role, referred_by → users.id,
    created_at, deleted_at)
     │            │              │
     │ 1          │ 1            │ 1
     │            │              │
     │ 0..1       │ many         │ many
   donors      blood_requests   notifications
   (user_id)   (requester_id)   (user_id, request_id)
     │ 1              │ 1
     │                │
     │ many           │ many
     └──── donations ─┘
     (donor_id, request_id may be NULL)
```

- **users**: everyone with an account. `referred_by` points to the user who invited them (a table that references itself).
- **donors**: the donor profile of a user: blood group, location, last donation date.
- **blood_requests**: a request for blood at a hospital. `metadata` is a `jsonb` column for flexible extra details.
- **donations**: one row per donation. `request_id` is empty for walk-in donations not linked to a request.
- **notifications**: alerts sent to users about matching requests.

### Project layout

Keep your SQL in files, not only in your terminal history.

```text
bloodbridge-sql/
├── schema.sql       # DDL: creates the schema and tables
├── seed.sql         # DML: inserts sample data
├── queries/         # one file per exercise or report
│   ├── 01-select.sql
│   └── 02-joins.sql
└── README.md        # how to load and reset the database
```

### schema.sql

```sql
-- schema.sql: run with  psql -d bloodbridge -f schema.sql
DROP SCHEMA IF EXISTS bloodbridge CASCADE;   -- start fresh (deletes everything inside!)
CREATE SCHEMA bloodbridge;
SET search_path TO bloodbridge;              -- unqualified names now mean bloodbridge.*

CREATE TABLE users (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email       text        NOT NULL UNIQUE,
  full_name   text        NOT NULL,
  phone       text,                                   -- optional, may be NULL
  city        text        NOT NULL,
  role        text        NOT NULL DEFAULT 'donor'
              CHECK (role IN ('donor', 'requester', 'admin')),
  referred_by bigint      REFERENCES users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz                             -- soft delete marker
);

CREATE TABLE donors (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         bigint  NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  blood_group     text    NOT NULL
                  CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  latitude        numeric(9,6) NOT NULL,
  longitude       numeric(9,6) NOT NULL,
  last_donated_at date,
  is_available    boolean NOT NULL DEFAULT true
);

CREATE TABLE blood_requests (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requester_id bigint      NOT NULL REFERENCES users (id),
  blood_group  text        NOT NULL,
  units_needed integer     NOT NULL CHECK (units_needed > 0),
  hospital     text        NOT NULL,
  city         text        NOT NULL,
  urgency      text        NOT NULL DEFAULT 'normal'
               CHECK (urgency IN ('low', 'normal', 'critical')),
  status       text        NOT NULL DEFAULT 'open'
               CHECK (status IN ('open', 'fulfilled', 'cancelled')),
  needed_by    timestamptz,
  metadata     jsonb       NOT NULL DEFAULT '{}',
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE donations (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  donor_id   bigint      NOT NULL REFERENCES donors (id),
  request_id bigint      REFERENCES blood_requests (id) ON DELETE SET NULL,
  units      integer     NOT NULL DEFAULT 1 CHECK (units BETWEEN 1 AND 2),
  donated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    bigint      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  request_id bigint      REFERENCES blood_requests (id) ON DELETE CASCADE,
  type       text        NOT NULL,
  payload    jsonb       NOT NULL DEFAULT '{}',
  sent_at    timestamptz NOT NULL DEFAULT now(),
  read_at    timestamptz
);
```

### seed.sql

```sql
-- seed.sql: run after schema.sql
SET search_path TO bloodbridge;

INSERT INTO users (email, full_name, phone, city, role, referred_by, created_at) VALUES
  ('ayesha@example.com', 'Ayesha Khan',  '+923001111111', 'Lahore',    'admin',     NULL,
   '2026-01-05 10:00+05'),
  ('bilal@example.com',  'Bilal Ahmed',  '+923002222222', 'Lahore',    'donor',     1,
   '2026-01-20 09:30+05'),
  ('sana@example.com',   'Sana Malik',   NULL,            'Karachi',   'donor',     2,
   '2026-02-02 14:15+05'),
  ('omar@example.com',   'Omar Farooq',  '+923004444444', 'Islamabad', 'donor',     3,
   '2026-02-18 18:45+05'),
  ('hira@example.com',   'Hira Shah',    '+923005555555', 'Lahore',    'requester', 1,
   '2026-03-01 08:00+05'),
  ('zain@example.com',   'Zain Abbas',   NULL,            'Karachi',   'requester', NULL,
   '2026-03-10 11:20+05'),
  ('maryam@example.com', 'Maryam Iqbal', '+923007777777', 'Lahore',    'donor',     2,
   '2026-04-12 16:00+05'),
  ('usman@example.com',  'Usman Tariq',  '+923008888888', 'Multan',    'donor',     NULL,
   '2026-05-25 12:10+05');

INSERT INTO donors (user_id, blood_group, latitude, longitude, last_donated_at, is_available)
VALUES
  (2, 'O+',  31.520400, 74.358700, '2026-06-01', true),
  (3, 'A-',  24.860700, 67.001100, '2026-09-15', true),
  (4, 'B+',  33.684400, 73.047900, NULL,         true),
  (7, 'O-',  31.549700, 74.343600, '2026-03-20', false),
  (8, 'AB+', 30.157500, 71.524900, '2026-08-30', true);

INSERT INTO blood_requests (requester_id, blood_group, units_needed, hospital, city,
                            urgency, status, needed_by, metadata, created_at) VALUES
  (5, 'O+', 2, 'Mayo Hospital',     'Lahore',  'critical',  'open',
   '2026-11-08 18:00+05', '{"patient_age": 34, "ward": "ICU", "tags": ["surgery"]}',
   '2026-11-06 09:00+05'),
  (6, 'A-', 1, 'Aga Khan Hospital', 'Karachi', 'normal',    'fulfilled',
   '2026-09-20 12:00+05', '{"patient_age": 8, "ward": "Paediatrics"}',
   '2026-09-14 15:30+05'),
  (5, 'B+', 3, 'Services Hospital', 'Lahore',  'normal',    'open',
   NULL, '{"tags": ["thalassemia", "recurring"]}',
   '2026-10-28 10:45+05'),
  (6, 'O-', 1, 'Jinnah Hospital',   'Karachi', 'low',       'cancelled',
   NULL, '{}', '2026-07-02 13:00+05');

INSERT INTO donations (donor_id, request_id, units, donated_at) VALUES
  (1, NULL, 1, '2026-06-01 10:00+05'),
  (2, 2,    1, '2026-09-15 11:00+05'),
  (4, NULL, 1, '2026-03-20 17:30+05'),
  (5, NULL, 2, '2026-08-30 09:15+05'),
  (1, NULL, 1, '2026-02-10 10:00+05');

INSERT INTO notifications (user_id, request_id, type, payload, sent_at, read_at) VALUES
  (2, 1, 'request_match', '{"distance_km": 2.4}', '2026-11-06 09:01+05',
   '2026-11-06 09:10+05'),
  (7, 1, 'request_match', '{"distance_km": 3.1}', '2026-11-06 09:01+05', NULL),
  (3, 2, 'request_match', '{"distance_km": 5.0}', '2026-09-14 15:31+05',
   '2026-09-14 16:00+05'),
  (4, 3, 'request_match', '{"distance_km": 1.2}', '2026-10-28 10:46+05', NULL);
```

### Loading it

```bash
createdb bloodbridge                                  # skip if it already exists
psql -d bloodbridge -v ON_ERROR_STOP=1 -f schema.sql  # stop at the first error
psql -d bloodbridge -v ON_ERROR_STOP=1 -f seed.sql
psql -d bloodbridge
```

Inside `psql`, point the search path at the schema so you can write `users` instead of `bloodbridge.users`:

```sql
SET search_path TO bloodbridge;
SELECT count(*) FROM users;   -- 8
```

To make that permanent for your role on this database, run `ALTER ROLE willaye IN DATABASE bloodbridge SET search_path TO bloodbridge, public;` once.

> **Tip:** `-v ON_ERROR_STOP=1` makes `psql` stop at the first failing statement and return a non-zero exit code. Without it, `psql` prints the error and carries on, which can leave a half-built database. Always use it in scripts and CI.

> **Real-world example:** In the real BloodBridge backend, Prisma migrations create these tables (Chapter 31, Prisma ORM). Keeping a plain `schema.sql` and `seed.sql` next to it is still useful: you can rebuild a practice copy in seconds, test a tricky query in `psql` before writing it in Prisma, and share a reproducible bug report with a teammate.

> **In one line:** One schema file and one seed file give you a practice database you can destroy and rebuild in seconds.

## 28.5 DDL: creating and changing structure

DDL statements change the **structure** of the database: databases, schemas, tables, columns, constraints and indexes. Chapter 27 explained *why* you choose each type and constraint. Here we focus on the commands.

### Databases and schemas

```sql
CREATE DATABASE pillpoint;              -- a new, empty database on this server
DROP DATABASE IF EXISTS old_test;       -- deletes the database and ALL its data
```

A **schema** is a named folder *inside* a database that holds tables, views and functions. Every database starts with a schema called `public`. Two schemas may contain tables with the same name, for example `billing.invoices` and `archive.invoices`.

```sql
CREATE SCHEMA reporting;                       -- a folder for report views
CREATE TABLE reporting.daily_totals (day date PRIMARY KEY, units integer NOT NULL);
SHOW search_path;                              -- usually: "$user", public
SET search_path TO bloodbridge, public;        -- where unqualified names are looked up
DROP SCHEMA reporting CASCADE;                 -- CASCADE also drops everything inside
```

```text
PostgreSQL server (cluster)
├── database: bloodbridge
│   ├── schema: public
│   ├── schema: bloodbridge
│   │   ├── table: users
│   │   ├── table: donors
│   │   └── ...
│   └── schema: reporting
└── database: pillpoint
    └── schema: public
```

> **Difference:** **database vs schema.** A connection belongs to one **database** and cannot join tables across databases. A **schema** is only a namespace inside a database, so you can freely join `bloodbridge.users` with `reporting.daily_totals`. Use separate databases for separate apps; use schemas to organise one app (or, in some designs, to separate tenants).

### CREATE TABLE

```sql
CREATE TABLE IF NOT EXISTS hospitals (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- auto-numbered key
  name       text        NOT NULL,
  city       text        NOT NULL,
  phone      text,
  beds       integer     CHECK (beds >= 0),                    -- column-level check
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, city)                                          -- table-level constraint
);
```

The parts of a column definition are: name, type, then optional constraints (`NOT NULL`, `DEFAULT`, `UNIQUE`, `CHECK`, `PRIMARY KEY`, `REFERENCES`).

The types you will use most in PostgreSQL:

| Type | Use it for | Notes |
|---|---|---|
| `bigint` | IDs and counters | 8 bytes; `integer` is 4 bytes (up to about 2.1 billion) |
| `numeric(p, s)` | Money, exact decimals, coordinates | Exact; slower than floats |
| `double precision` | Measurements where tiny rounding is fine | Never for money |
| `text` | Any string | No performance penalty compared with `varchar(n)` in PostgreSQL |
| `boolean` | Yes/no | `true`, `false` or `NULL` |
| `date` | A calendar day | No time, no zone |
| `timestamptz` | A moment in time | Almost always the right choice (section 28.15) |
| `uuid` | Random globally unique IDs | `gen_random_uuid()` is built in since PostgreSQL 13 |
| `jsonb` | Flexible structured data | Binary JSON, indexable (section 28.17) |
| `text[]` | Arrays | `ARRAY['a','b']` or `'{a,b}'` |

> **Difference:** **`GENERATED ALWAYS AS IDENTITY` vs `serial`.** Both create an auto-incrementing number backed by a **sequence**. `serial` is the older PostgreSQL shortcut. **Identity columns** follow the SQL standard, and `GENERATED ALWAYS` refuses manual values unless you write `OVERRIDING SYSTEM VALUE`, which prevents accidental clashes with the sequence. Prefer identity columns in hand-written SQL. Prisma's `@default(autoincrement())` currently generates `serial`, which is fine.

### ALTER TABLE

Real apps change. `ALTER TABLE` changes an existing table without losing its rows.

```sql
ALTER TABLE users ADD COLUMN gender text;                         -- new nullable column
ALTER TABLE users ALTER COLUMN gender SET DEFAULT 'unspecified';  -- default for new rows
ALTER TABLE users RENAME COLUMN gender TO sex;                    -- rename
ALTER TABLE users DROP COLUMN sex;                                -- remove (data is lost)

ALTER TABLE donors
  ADD CONSTRAINT donors_lat_check CHECK (latitude BETWEEN -90 AND 90);

ALTER TABLE blood_requests ALTER COLUMN units_needed TYPE smallint;  -- change type
ALTER TABLE users ALTER COLUMN phone SET NOT NULL;   -- fails if any row has NULL phone
ALTER TABLE hospitals RENAME TO clinics;            -- rename the table

COMMENT ON TABLE donors IS 'Donor profile, one per user';  -- shows in \d+
```

> **Warning:** Some `ALTER TABLE` operations rewrite the whole table or hold a strong lock while they check every row. On a table with millions of rows, changing a column type or adding a `NOT NULL` constraint can block your live app for minutes. Chapter 29 covers safe patterns (add the column as nullable, backfill in batches, then add the constraint with `NOT VALID` and `VALIDATE CONSTRAINT`).

### DROP and TRUNCATE

```sql
DROP TABLE IF EXISTS clinics;          -- removes the table and its data
DROP TABLE donors CASCADE;             -- also drops objects that depend on it (views, FKs)
TRUNCATE notifications;                -- removes ALL rows, keeps the table
TRUNCATE donations, donors RESTART IDENTITY CASCADE;  -- reset counters too
```

> **Difference:** **`DELETE` vs `TRUNCATE` vs `DROP`.** `DELETE FROM t` removes rows one by one, can have a `WHERE`, fires triggers and returns a count. `TRUNCATE t` removes **all** rows at once by replacing the table's storage, which is far faster on big tables, but it cannot filter. `DROP TABLE t` removes the table itself: rows, columns, indexes and all. All three can be rolled back inside a transaction in PostgreSQL, but none can be undone after `COMMIT` without a backup.

> **Common mistake:** Running `DROP SCHEMA ... CASCADE` or `TRUNCATE ... CASCADE` against the wrong connection. It happens when your terminal is connected to production instead of local. Before any destructive command, run `\conninfo`, and consider giving production a different prompt colour in `~/.psqlrc` or using a read-only role for exploring.

> **In one line:** DDL (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`) shapes the containers your data lives in, and every DDL change on a live database is a migration that deserves care.

## 28.6 DML: inserting, updating and deleting

DML statements change **rows**. Before we start, one PostgreSQL habit will save you many times: wrap risky changes in a **transaction**.

```sql
BEGIN;                                    -- start a transaction
UPDATE donors SET is_available = false;   -- oops, no WHERE
SELECT count(*) FROM donors WHERE is_available;  -- check: 0. Wrong!
ROLLBACK;                                 -- undo everything since BEGIN
```

Until you run `COMMIT`, other connections do not see your changes, and `ROLLBACK` throws them away. Chapter 29 explains transactions, isolation levels and locking in depth.

> **Analogy:** A transaction is the librarian's trolley. You load books on and off the trolley as much as you like, but nothing on the real shelves changes until you say "commit". Say "rollback" and the trolley is emptied as if nothing happened.

### INSERT

```sql
-- One row; list the columns explicitly so the order never surprises you
INSERT INTO users (email, full_name, city)
VALUES ('nadia@example.com', 'Nadia Raza', 'Peshawar');

-- Many rows in one statement (much faster than many separate INSERTs)
INSERT INTO hospitals (name, city) VALUES
  ('Mayo Hospital', 'Lahore'),
  ('Aga Khan Hospital', 'Karachi'),
  ('PIMS', 'Islamabad');

-- Insert the result of a query
INSERT INTO notifications (user_id, request_id, type)
SELECT d.user_id, 3, 'request_match'
FROM donors d
WHERE d.blood_group = 'B+' AND d.is_available;
```

Columns you leave out get their `DEFAULT` (or `NULL` if there is no default). Identity columns fill themselves.

### RETURNING: get the new row back

In most databases you insert a row and then run a second query to find its ID. PostgreSQL lets the same statement return any columns of the affected rows.

```sql
INSERT INTO users (email, full_name, city)
VALUES ('x@example.com', 'X', 'Lahore')
RETURNING id, created_at, role;
```

```text
 id |          created_at           | role
----+-------------------------------+-------
  9 | 2026-11-07 21:47:09.110957+05 | donor
(1 row)
```

`RETURNING` also works with `UPDATE` and `DELETE`. Prisma uses it behind the scenes so that `prisma.user.create()` can give you the created object in one round trip.

> **Note:** Sequences do not roll back. If you insert a row inside a transaction and then roll back, the ID number it used is gone for good, and the next row gets the following number. Gaps in IDs are normal and never a bug. Do not use IDs as a count of rows.

### ON CONFLICT: upserts

An **upsert** means "insert this row, or update it if it already exists". PostgreSQL does this with `ON CONFLICT`, which needs a unique constraint or primary key to detect the clash.

```sql
-- Ignore duplicates silently (useful for idempotent imports)
INSERT INTO users (email, full_name, city)
VALUES ('bilal@example.com', 'Bilal A', 'Lahore')
ON CONFLICT (email) DO NOTHING
RETURNING id;            -- returns no row if nothing was inserted

-- Update the existing row instead
INSERT INTO users (email, full_name, city)
VALUES ('bilal@example.com', 'Bilal A', 'Lahore')
ON CONFLICT (email) DO UPDATE
  SET full_name = EXCLUDED.full_name     -- EXCLUDED = the row you tried to insert
RETURNING id, full_name;
```

A counter that increases on every event is a classic upsert:

```sql
CREATE TABLE donor_stats (
  donor_id    bigint PRIMARY KEY REFERENCES donors (id),
  total_units integer NOT NULL DEFAULT 0
);

INSERT INTO donor_stats (donor_id, total_units) VALUES (1, 1)
ON CONFLICT (donor_id) DO UPDATE
  SET total_units = donor_stats.total_units + EXCLUDED.total_units
RETURNING *;
```

Run it twice and `total_units` goes from 1 to 2. Because the whole statement is atomic, two API requests running at the same moment cannot both "miss" the existing row and create duplicates, which is exactly the race condition you get with "SELECT first, then INSERT if missing" in application code.

> **Difference:** **`ON CONFLICT DO NOTHING` vs `DO UPDATE` vs `MERGE`.** `DO NOTHING` skips the clashing row. `DO UPDATE` changes the existing row, and you refer to the attempted values with `EXCLUDED`. `MERGE` (standard SQL, added in PostgreSQL 15) compares a source table with a target and can insert, update or delete in one statement, which suits bulk synchronisation. For single-row upserts in PostgreSQL, `ON CONFLICT` is simpler and handles concurrency safely.

```sql
MERGE INTO donors d
USING (VALUES (2::bigint, 'O+', 31.52, 74.35)) AS s (user_id, bg, lat, lng)
ON d.user_id = s.user_id
WHEN MATCHED THEN
  UPDATE SET blood_group = s.bg
WHEN NOT MATCHED THEN
  INSERT (user_id, blood_group, latitude, longitude)
  VALUES (s.user_id, s.bg, s.lat, s.lng);
```

> **Real-world example:** In NOX, every device sends a heartbeat every few seconds. Storing only the latest position per device is a perfect upsert: `INSERT INTO device_status (device_id, lat, lng, seen_at) VALUES ($1, $2, $3, now()) ON CONFLICT (device_id) DO UPDATE SET lat = EXCLUDED.lat, lng = EXCLUDED.lng, seen_at = EXCLUDED.seen_at`. One statement, no race between "does it exist?" and "insert it", and the table never grows beyond one row per device.

### UPDATE

```sql
-- Always start with a WHERE
UPDATE blood_requests
SET status = 'fulfilled'
WHERE id = 1
RETURNING id, status;

-- Several columns, and expressions using the old value
UPDATE donors
SET is_available   = false,
    last_donated_at = current_date
WHERE id = 3;

-- Update using another table (PostgreSQL's UPDATE ... FROM)
UPDATE donors d
SET last_donated_at = x.last_date
FROM (
  SELECT donor_id, max(donated_at)::date AS last_date
  FROM donations
  GROUP BY donor_id
) AS x
WHERE x.donor_id = d.id
RETURNING d.id, d.last_donated_at;
```

### DELETE

```sql
DELETE FROM notifications WHERE read_at < now() - interval '90 days';

-- Delete using another table (PostgreSQL's DELETE ... USING)
DELETE FROM notifications n
USING users u
WHERE u.id = n.user_id AND u.deleted_at IS NOT NULL
RETURNING n.id;
```

Foreign keys decide what happens to related rows. In our schema, deleting a user **cascades** to their donor profile and notifications, sets `referred_by` to `NULL` in users they invited, and is **blocked** if they have blood requests (no action specified means `NO ACTION`, which raises an error). Chapter 27 explains each referential action.

> **Common mistake:** Writing `UPDATE` or `DELETE` without a `WHERE` clause and changing every row. It happens when you run the statement before finishing typing, or select only part of it in a GUI. The fix is a habit: write the `WHERE` first as a `SELECT` (`SELECT * FROM donors WHERE id = 3;`), check the rows, then change `SELECT *` to `UPDATE ... SET` or `DELETE`. On important data, do it inside `BEGIN` and look at the row count before `COMMIT`.

> **Tip:** Many apps never physically delete users. They set `deleted_at = now()` (a **soft delete**) and add `WHERE deleted_at IS NULL` to normal queries. This keeps history for audits and lets you restore accounts. Chapter 27 covers the trade-offs.

> **In one line:** `INSERT`, `UPDATE` and `DELETE` change rows; `RETURNING` hands back the result, `ON CONFLICT` makes upserts atomic, and a transaction gives you an undo button until `COMMIT`.

## 28.7 SELECT in depth

`SELECT` reads data. It never changes anything, so it is safe to experiment with. This section covers the single-table parts; joins come in section 28.9.

### The basic shape

```sql
SELECT full_name, city          -- which columns (the "projection")
FROM users                      -- which table
WHERE city = 'Lahore'           -- which rows (the "filter")
ORDER BY full_name              -- in what order
LIMIT 10;                       -- how many
```

```sql
SELECT * FROM donors;                       -- every column (fine in psql, avoid in app code)
SELECT full_name AS name, city FROM users;  -- AS renames a column in the result
SELECT u.full_name FROM users AS u;         -- a table alias; AS is optional: users u
SELECT 'O-' AS group_name, 2 + 3 AS five;   -- SELECT works without a table
SELECT units_needed * 450 AS ml_needed FROM blood_requests;  -- expressions
```

> **Common mistake:** Using `SELECT *` in application code. It happens because it is short. The cost: you send columns you do not need over the network, a new column (such as a password hash) suddenly appears in API responses, and the database cannot use index-only scans. List the columns you need. Prisma's `select` option is the same habit (Chapter 31).

### Quoting rules

```sql
SELECT full_name FROM users WHERE city = 'Lahore';   -- 'single quotes' = a string value
SELECT "fullName" FROM "User";                       -- "double quotes" = an identifier
SELECT 'Maryam''s request';                          -- escape a quote by doubling it
```

PostgreSQL folds unquoted identifiers to lower case, so `SELECT FullName FROM Users` looks for `fullname` in `users`. Prisma creates tables named exactly like your models (`"User"`, `"bloodGroup"`) unless you use `@@map` and `@map`, which is why raw SQL against a Prisma database often needs double quotes.

> **Difference:** **single quotes vs double quotes.** In SQL, **single quotes** make a string literal: `'Lahore'`. **Double quotes** name a table or column and keep its exact case: `"bloodGroup"`. Writing `WHERE city = "Lahore"` asks for a *column* named Lahore and fails with `column "Lahore" does not exist`.

### WHERE and operators

| Operator | Meaning | Example |
|---|---|---|
| `=`, `<>` (or `!=`) | Equal, not equal | `status <> 'cancelled'` |
| `<`, `<=`, `>`, `>=` | Comparisons; work on numbers, dates and text | `units_needed >= 2` |
| `AND`, `OR`, `NOT` | Combine conditions | `city = 'Lahore' AND role = 'donor'` |
| `BETWEEN a AND b` | Inclusive range | `units BETWEEN 1 AND 2` |
| `IN (...)` | Matches any value in a list | `blood_group IN ('O+', 'O-')` |
| `LIKE` | Case-sensitive pattern | `email LIKE '%@example.com'` |
| `ILIKE` | Case-insensitive pattern (PostgreSQL) | `full_name ILIKE '%khan%'` |
| `IS NULL`, `IS NOT NULL` | Test for missing values | `phone IS NULL` |
| `~`, `~*` | Regular expression (case-sensitive / insensitive) | `phone ~ '^\+92'` |

```sql
SELECT full_name, city
FROM users
WHERE (city = 'Lahore' OR city = 'Karachi')   -- brackets matter: AND binds tighter than OR
  AND role = 'donor';

SELECT id, blood_group FROM donors WHERE blood_group IN ('O+', 'O-');
SELECT id FROM donors WHERE blood_group NOT IN ('AB+', 'AB-');

SELECT id, created_at FROM blood_requests
WHERE created_at BETWEEN '2026-09-01' AND '2026-10-31';
```

> **Common mistake:** Using `BETWEEN` with timestamps. `created_at BETWEEN '2026-09-01' AND '2026-10-31'` stops at midnight at the *start* of 31 October, so the whole last day is missing. For time ranges, use a half-open range: `created_at >= '2026-09-01' AND created_at < '2026-11-01'`.

### LIKE and ILIKE patterns

`%` matches any number of characters (including none). `_` matches exactly one character.

```sql
SELECT full_name FROM users WHERE full_name LIKE 'S%';        -- starts with S
SELECT email FROM users WHERE email LIKE '%@example.com';     -- ends with
SELECT full_name FROM users WHERE full_name ILIKE '%khan%';   -- contains, any case
SELECT blood_group FROM donors WHERE blood_group LIKE '_+';   -- one char then +
```

> **Tip:** A pattern that starts with `%` cannot use a normal B-tree index, so `ILIKE '%khan%'` scans the whole table. For search boxes over large tables (such as Pillpoint's medicine search), use the `pg_trgm` extension or full-text search (Chapter 29).

### NULL: the value that is not a value

`NULL` means "unknown" or "missing". It is not zero, not an empty string and not false. Any comparison with `NULL` gives `NULL` (unknown), and `WHERE` keeps only rows where the condition is **true**. This is called **three-valued logic**: true, false and unknown.

```sql
SELECT full_name FROM users WHERE phone = NULL;     -- always 0 rows!
SELECT full_name FROM users WHERE phone IS NULL;    -- correct: Sana Malik, Zain Abbas
```

```sql
SELECT NULL = NULL                  AS eq,          -- NULL (unknown), not true
       NULL IS NULL                 AS is_null,     -- true
       NULL IS DISTINCT FROM NULL   AS different,   -- false: NULL-safe comparison
       1 IS DISTINCT FROM NULL      AS different2;  -- true
```

```text
 eq | is_null | different | different2
----+---------+-----------+------------
    | t       | f         | t
```

Functions that help with `NULL`:

```sql
SELECT full_name, COALESCE(phone, 'not given') AS phone   -- first non-NULL argument
FROM users WHERE city = 'Karachi';

SELECT 10 / NULLIF(0, 0);   -- NULLIF(a, b) returns NULL when a = b: avoids divide-by-zero
```

| Expression | Result |
|---|---|
| `NULL + 1` | `NULL` |
| `'a' \|\| NULL` | `NULL` (string concatenation) |
| `NULL AND false` | `false` |
| `NULL AND true` | `NULL` |
| `NULL OR true` | `true` |
| `count(phone)` | Counts only non-NULL phones |

> **Common mistake:** Writing `WHERE status <> 'cancelled'` and expecting rows with a `NULL` status to appear. They do not, because `NULL <> 'cancelled'` is unknown. Either make the column `NOT NULL` (the best fix, which we did in our schema) or write `status IS DISTINCT FROM 'cancelled'`.

> **Remember:** Test for NULL with `IS NULL` and `IS NOT NULL`, never with `=`. Replace NULL with `COALESCE`.

### DISTINCT

```sql
SELECT DISTINCT city FROM users ORDER BY city;   -- each city once

-- PostgreSQL extra: DISTINCT ON keeps the FIRST row per group, by the ORDER BY
SELECT DISTINCT ON (city) city, full_name, created_at
FROM users
ORDER BY city, created_at;          -- the earliest user in each city
```

```text
   city    |  full_name  |       created_at
-----------+-------------+------------------------
 Islamabad | Omar Farooq | 2026-02-18 18:45:00+05
 Karachi   | Sana Malik  | 2026-02-02 14:15:00+05
 Lahore    | Ayesha Khan | 2026-01-05 10:00:00+05
 Multan    | Usman Tariq | 2026-05-25 12:10:00+05
```

### ORDER BY

```sql
SELECT full_name, city FROM users ORDER BY city ASC, full_name DESC;  -- ASC is default
SELECT id, last_donated_at FROM donors ORDER BY last_donated_at DESC NULLS LAST;
SELECT full_name, city FROM users ORDER BY 2, 1;   -- by column position (avoid in app code)
```

In PostgreSQL, `NULL` sorts as if it were larger than every value: last in ascending order and **first** in descending order. Use `NULLS FIRST` or `NULLS LAST` to choose.

> **Warning:** Without `ORDER BY`, the order of rows is **not defined**. It may look stable for months and then change after an update, a `VACUUM` or a new index. If order matters to your app or your pagination, always write `ORDER BY`, and end it with a unique column (such as `id`) so ties are broken the same way every time.

### Pagination: LIMIT/OFFSET vs keyset

**Offset pagination** skips rows:

```sql
-- Page 3 with 20 rows per page
SELECT id, full_name FROM users
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 40;
```

It is simple and lets users jump to "page 7". But the database still reads and throws away the first 40 rows. At `OFFSET 100000` it reads 100,000 rows just to skip them. Also, if a new row is inserted while the user is paging, everything shifts and they see a duplicate or miss a row.

**Keyset pagination** (also called cursor or seek pagination) remembers the last row the client saw and asks for rows *after* it:

```sql
-- First page
SELECT id, created_at, full_name FROM users
ORDER BY created_at DESC, id DESC
LIMIT 3;
-- last row returned: id 6, created_at 2026-03-10 11:20+05

-- Next page: rows that come after (created_at, id) in this order
SELECT id, created_at, full_name FROM users
WHERE (created_at, id) < ('2026-03-10 11:20+05', 6)    -- row-value comparison
ORDER BY created_at DESC, id DESC
LIMIT 3;
```

With an index on `(created_at, id)`, the database jumps straight to the right place, so page 5,000 is as fast as page 1, and inserts do not cause duplicates.

| | LIMIT/OFFSET | Keyset (cursor) |
|---|---|---|
| Speed on deep pages | Slows down linearly | Constant |
| Jump to page N | Yes | No, only next/previous |
| Stable when rows are inserted | No | Yes |
| Fits | Admin tables with page numbers | Infinite scroll, feeds, APIs, mobile lists |

> **Difference:** **offset vs keyset pagination.** **Offset** says "skip N rows", so it gets slower and less accurate as N grows. **Keyset** says "rows after this one", using the sort key of the last row as a cursor. Prisma supports both: `skip`/`take` for offset and `cursor`/`take` for keyset.

> **Real-world example:** The BloodBridge Flutter app shows an infinite-scrolling list of open requests. The NestJS endpoint returns 20 rows plus a `nextCursor` made from the last row's `created_at` and `id`. The app sends that cursor back to get the next 20. Even with years of requests, each page is a quick index lookup, and a new critical request appearing at the top never pushes a duplicate into the user's list.

### Arithmetic and casting

```sql
SELECT 7 / 2,            -- 3   (integer division!)
       7 / 2.0,          -- 3.5
       7 % 2,            -- 1   (remainder)
       round(7 / 3.0, 2),-- 2.33
       '42'::integer,    -- cast with :: (PostgreSQL)
       CAST('42' AS integer);  -- the same, standard SQL
```

> **Common mistake:** Computing a percentage as `fulfilled / total * 100` with integer columns and getting `0`. Integer division throws away the fraction before multiplying. Cast first: `fulfilled * 100.0 / total` or `fulfilled::numeric / total`.

> **In one line:** A `SELECT` picks columns, filters rows with `WHERE` (where `NULL` needs `IS NULL`), sorts with an explicit `ORDER BY`, and pages with `LIMIT`, preferably using a keyset cursor for deep or live lists.

> **From the past:** In 2016 the security researcher **Joseph Tartaro** registered a California vanity number plate that read `NULL`, half as a joke about databases. In 2019 he told the DEF CON conference what happened next. Parking tickets for cars whose plate number had not been recorded started arriving at his address, because a system had stored the missing value as the text `NULL` and then matched it to his real plate. He received fines worth thousands of dollars for cars that were not his. The lesson for you: a real `NULL` and the string `'NULL'` are different things. Never store "unknown" as a magic word, and test your code with values that look like keywords.

## 28.8 Aggregate functions, GROUP BY and HAVING

An **aggregate function** takes many rows and returns one value: a count, a sum, an average. Dashboards, reports and statistics are built from aggregates.

```sql
SELECT count(*)             AS users,        -- all rows
       count(phone)         AS with_phone,   -- rows where phone IS NOT NULL
       count(DISTINCT city) AS cities,       -- distinct non-NULL values
       min(created_at)::date AS first_signup,
       max(created_at)::date AS last_signup
FROM users;
```

```text
 users | with_phone | cities | first_signup | last_signup
-------+------------+--------+--------------+-------------
     8 |          6 |      4 | 2026-01-05   | 2026-05-25
```

| Function | Returns | Notes |
|---|---|---|
| `count(*)` | Number of rows | Counts rows even if every column is NULL |
| `count(col)` | Number of non-NULL values | |
| `count(DISTINCT col)` | Number of different non-NULL values | |
| `sum(col)`, `avg(col)` | Total, mean | Ignore NULLs; return NULL for zero rows |
| `min(col)`, `max(col)` | Smallest, largest | Work on numbers, text and dates |
| `string_agg(col, ', ')` | Values joined into one string | PostgreSQL |
| `array_agg(col)` | Values collected into an array | PostgreSQL |
| `bool_and(col)`, `bool_or(col)` | True if all / any are true | PostgreSQL |
| `jsonb_agg(expr)` | A JSON array of values or rows | Great for API-shaped results |

> **Difference:** **`count(*)` vs `count(column)`.** `count(*)` counts **rows**. `count(phone)` counts rows where `phone` **is not NULL**. With 8 users of whom 2 have no phone, the first gives 8 and the second 6. People often use `count(id)` thinking it is faster; in PostgreSQL `count(*)` is the normal, optimised form.

> **Common mistake:** Showing "Total units: null" in a dashboard. `SELECT sum(units) FROM donations WHERE donor_id = 999` returns `NULL`, not `0`, when no rows match. Wrap it: `COALESCE(sum(units), 0)`.

### GROUP BY

`GROUP BY` splits the rows into groups that share the same values, then runs the aggregates once **per group**.

```sql
SELECT status, count(*) AS requests, sum(units_needed) AS units
FROM blood_requests
GROUP BY status
ORDER BY status;
```

```text
  status   | requests | units
-----------+----------+-------
 cancelled |        1 |     1
 fulfilled |        1 |     1
 open      |        2 |     5
```

```text
 blood_requests rows             GROUP BY status          one row per group
 ┌────┬───────────┬───┐
 │ 1  │ open      │ 2 │ ──┐
 │ 3  │ open      │ 3 │ ──┴──> open:      count 2, sum 5
 │ 2  │ fulfilled │ 1 │ ─────> fulfilled: count 1, sum 1
 │ 4  │ cancelled │ 1 │ ─────> cancelled: count 1, sum 1
 └────┴───────────┴───┘
```

The rule: every column in the `SELECT` list must either be inside an aggregate or be listed in `GROUP BY`. PostgreSQL relaxes this in one case: if you group by a table's **primary key**, you may select any other column of that table, because the key decides them.

```sql
SELECT city, role, count(*) FROM users GROUP BY city;
-- ERROR: column "users.role" must appear in the GROUP BY clause
--        or be used in an aggregate function

SELECT u.id, u.full_name, count(n.id) AS unread   -- full_name allowed: grouped by u.id (PK)
FROM users u
LEFT JOIN notifications n ON n.user_id = u.id AND n.read_at IS NULL
GROUP BY u.id
ORDER BY u.id;
```

You can group by several columns and by expressions:

```sql
SELECT city, role, count(*) FROM users GROUP BY city, role ORDER BY city, role;

SELECT date_trunc('month', donated_at)::date AS month, sum(units) AS units
FROM donations
GROUP BY 1               -- 1 = the first SELECT column
ORDER BY 1;
```

### Conditional aggregates with FILTER

`FILTER` applies an aggregate to only some rows of each group. It replaces many separate queries in a dashboard.

```sql
SELECT city,
       count(*)                                   AS total,
       count(*) FILTER (WHERE role = 'donor')     AS donors,
       count(phone)                               AS with_phone,
       string_agg(full_name, ', ' ORDER BY full_name) AS names
FROM users
GROUP BY city
ORDER BY total DESC;
```

```text
   city    | total | donors | with_phone |                       names
-----------+-------+--------+------------+-------------------------------------
 Lahore    |     4 |      2 |          4 | Ayesha Khan, Bilal Ahmed, Hira Shah,
           |       |        |            | Maryam Iqbal
 Karachi   |     2 |      1 |          0 | Sana Malik, Zain Abbas
 Islamabad |     1 |      1 |          1 | Omar Farooq
 Multan    |     1 |      1 |          1 | Usman Tariq
```

(The long `names` value is wrapped here to fit the page; `psql` prints it on one line.)

### HAVING

`WHERE` filters **rows before** grouping. `HAVING` filters **groups after** grouping, so it can use aggregates.

```sql
-- Cities with more than one user
SELECT city, count(*) AS users
FROM users
GROUP BY city
HAVING count(*) > 1
ORDER BY users DESC;

-- Blood groups that have donated at least 2 units in total, counting only 2026
SELECT d.blood_group, sum(x.units) AS units
FROM donations x
JOIN donors d ON d.id = x.donor_id
WHERE x.donated_at >= '2026-01-01'      -- row filter, before grouping
GROUP BY d.blood_group
HAVING sum(x.units) >= 2;               -- group filter, after grouping
```

> **Difference:** **`WHERE` vs `HAVING`.** `WHERE` runs **before** `GROUP BY` and looks at single rows, so it cannot use `count()` or `sum()`. `HAVING` runs **after** `GROUP BY` and looks at whole groups, so it can. Put every condition that does not need an aggregate in `WHERE`; it removes rows early and is usually faster.

### Subtotals with ROLLUP

```sql
SELECT city, role, count(*)
FROM users
GROUP BY ROLLUP (city, role)       -- per (city, role), per city, and a grand total
ORDER BY city, role;
```

Rows where `role` is `NULL` are the per-city subtotals, and the row where both are `NULL` is the grand total. `CUBE` and `GROUPING SETS` give other combinations. They are handy for reports, but most apps compute subtotals in the frontend.

> **Real-world example:** The NOX admin dashboard shows, per region, how many devices are online, offline and locked. Instead of three queries per region, one query does it: `SELECT region, count(*) FILTER (WHERE status = 'online'), count(*) FILTER (WHERE status = 'offline'), count(*) FILTER (WHERE locked) FROM devices GROUP BY region`. One round trip, one scan of the table.

> **In one line:** Aggregates collapse many rows into one value, `GROUP BY` does that per group, `FILTER` makes an aggregate conditional, and `HAVING` filters the groups afterwards.

## 28.9 JOINs

Normalised data is split across tables (Chapter 27). A **join** puts it back together by matching rows from two tables on a condition, usually "this foreign key equals that primary key".

> **Analogy:** Back in the library, one card box lists books (title, author ID) and another lists authors (ID, name). To answer "titles with their author names", the librarian lays the two boxes side by side and pairs each book card with the author card that has the same ID. That pairing is a join. The *kind* of join decides what happens to cards that have no partner.

### INNER JOIN

An **inner join** keeps only pairs that match. Rows without a partner disappear.

```sql
SELECT u.full_name, d.blood_group
FROM users u
INNER JOIN donors d ON d.user_id = u.id     -- INNER is optional: JOIN means INNER JOIN
ORDER BY u.full_name;
```

```text
  full_name   | blood_group
--------------+-------------
 Bilal Ahmed  | O+
 Maryam Iqbal | O-
 Omar Farooq  | B+
 Sana Malik   | A-
 Usman Tariq  | AB+
(5 rows)
```

Ayesha, Hira and Zain are missing because they have no donor row.

### LEFT JOIN

A **left (outer) join** keeps **every row from the left table**. When there is no match on the right, the right-hand columns are `NULL`.

```sql
SELECT u.full_name, d.blood_group
FROM users u
LEFT JOIN donors d ON d.user_id = u.id
ORDER BY u.id;
```

```text
  full_name   | blood_group
--------------+-------------
 Ayesha Khan  |
 Bilal Ahmed  | O+
 Sana Malik   | A-
 Omar Farooq  | B+
 Hira Shah    |
 Zain Abbas   |
 Maryam Iqbal | O-
 Usman Tariq  | AB+
(8 rows)
```

The "find rows with no match" pattern, often called an **anti-join**:

```sql
-- Users who are NOT donors
SELECT u.full_name
FROM users u
LEFT JOIN donors d ON d.user_id = u.id
WHERE d.id IS NULL;            -- keep only the rows where no donor matched
```

### RIGHT JOIN and FULL JOIN

A **right join** is a left join with the tables swapped: it keeps every row of the right table. Most people rewrite right joins as left joins because they are easier to read.

A **full (outer) join** keeps every row from **both** sides, filling `NULL` where there is no partner.

```sql
-- Requests and donations: which requests got donations,
-- and which donations were walk-ins with no request?
SELECT r.id AS request_id, r.hospital, d.id AS donation_id
FROM blood_requests r
FULL JOIN donations d ON d.request_id = r.id
ORDER BY r.id, d.id;
```

```text
 request_id |     hospital      | donation_id
------------+-------------------+-------------
          1 | Mayo Hospital     |
          2 | Aga Khan Hospital |           2
          3 | Services Hospital |
          4 | Jinnah Hospital   |
            |                   |           1
            |                   |           3
            |                   |           4
            |                   |           5
(8 rows)
```

### The join family as diagrams

Think of each table as a circle. The overlap is the rows that match the `ON` condition.

```text
 INNER JOIN               LEFT JOIN                FULL JOIN
   ┌───┐ ┌───┐             ┌───┐ ┌───┐              ┌───┐ ┌───┐
   │ A │█│ B │             │ A█│█│ B │              │ A█│█│█B │
   └───┘ └───┘             └───┘ └───┘              └───┘ └───┘
 only matches             all of A, plus           everything from
                          matching B (or NULL)     both sides

 RIGHT JOIN               LEFT ANTI-JOIN           CROSS JOIN
   ┌───┐ ┌───┐             ┌───┐ ┌───┐            every A row paired
   │ A │█│█B │             │ A█│ │ B │            with every B row:
   └───┘ └───┘             └───┘ └───┘            |A| x |B| rows
 all of B, plus           A rows with NO match
 matching A (or NULL)     (WHERE b.id IS NULL)
```

The same idea as a table of rows, which is often clearer than circles:

```text
 users (left)         donors (right)
 id  name             user_id  group
 1   Ayesha           2        O+
 2   Bilal            3        A-
 3   Sana             9        B+   <- no such user

 INNER:  Bilal-O+, Sana-A-
 LEFT:   Ayesha-NULL, Bilal-O+, Sana-A-
 RIGHT:  Bilal-O+, Sana-A-, NULL-B+
 FULL:   Ayesha-NULL, Bilal-O+, Sana-A-, NULL-B+
```

(In our real schema the foreign key makes a donor without a user impossible; the small example above only shows the idea.)

### CROSS JOIN

A **cross join** pairs every row on the left with every row on the right: a **Cartesian product**. 4 requests and 5 donors give 20 rows. It is useful for generating combinations:

```sql
SELECT g.bg, c.city
FROM (VALUES ('O+'), ('O-')) AS g (bg)
CROSS JOIN (VALUES ('Lahore'), ('Karachi')) AS c (city);
-- O+ Lahore, O+ Karachi, O- Lahore, O- Karachi
```

> **Common mistake:** Getting millions of rows by accident. It happens when you forget the `ON` condition (old comma syntax `FROM a, b` with no `WHERE` is a cross join) or join on a column that is not unique, so each row matches many. If a count looks far too big after adding a join, check that each join is on a key and that you are not multiplying rows.

### SELF JOIN

A **self join** joins a table to itself, using two aliases. Our `users.referred_by` column points to another user:

```sql
SELECT u.full_name AS user_name, r.full_name AS referred_by
FROM users u
JOIN users r ON r.id = u.referred_by;   -- r = the referrer, u = the referred user
```

```text
  user_name   | referred_by
--------------+-------------
 Bilal Ahmed  | Ayesha Khan
 Sana Malik   | Bilal Ahmed
 Omar Farooq  | Sana Malik
 Hira Shah    | Ayesha Khan
 Maryam Iqbal | Bilal Ahmed
```

Use `LEFT JOIN` instead to include users nobody referred.

### Joining many tables

Each extra `JOIN` adds one more table to the result. Read them top to bottom.

```sql
-- For every notification: the request, who asked, and who was notified
SELECT r.id,
       r.hospital,
       req.full_name AS requester,
       d.blood_group AS donor_group,
       du.full_name  AS donor
FROM blood_requests r
JOIN users req        ON req.id = r.requester_id     -- the requester
JOIN notifications n  ON n.request_id = r.id         -- notifications for the request
JOIN users du         ON du.id = n.user_id           -- the notified user
JOIN donors d         ON d.user_id = du.id           -- their donor profile
ORDER BY r.id;
```

```text
 id |     hospital      | requester  | donor_group |    donor
----+-------------------+------------+-------------+--------------
  1 | Mayo Hospital     | Hira Shah  | O+          | Bilal Ahmed
  1 | Mayo Hospital     | Hira Shah  | O-          | Maryam Iqbal
  2 | Aga Khan Hospital | Zain Abbas | A-          | Sana Malik
  3 | Services Hospital | Hira Shah  | B+          | Omar Farooq
```

### ON vs WHERE in outer joins

With an **inner** join, a condition in `ON` or in `WHERE` gives the same result. With a **left** join it does not.

```sql
-- Every user with their count of UNREAD notifications (0 if none)
SELECT u.full_name, count(n.id) AS unread
FROM users u
LEFT JOIN notifications n
       ON n.user_id = u.id AND n.read_at IS NULL     -- condition in ON: keeps all users
GROUP BY u.id
ORDER BY u.id;

-- Same idea with the condition in WHERE: users with no unread rows VANISH
SELECT u.full_name, count(n.id) AS unread
FROM users u
LEFT JOIN notifications n ON n.user_id = u.id
WHERE n.read_at IS NULL            -- also true for users with no notifications at all...
GROUP BY u.id;                     -- ...but false for users whose notifications are all read
```

> **Difference:** **a condition in `ON` vs in `WHERE` for a `LEFT JOIN`.** A condition in **`ON`** decides which right-hand rows *match*; left rows are always kept. A condition in **`WHERE`** runs *after* the join and can throw away left rows, which silently turns your left join into an inner join. Put conditions about the right-hand table in `ON` when you want to keep every left row.

### USING and NATURAL

```sql
-- donations.donor_id and donor_stats.donor_id share a name, so USING works
SELECT donor_id, x.units, s.total_units
FROM donations x
JOIN donor_stats s USING (donor_id);   -- same as ON s.donor_id = x.donor_id
```

`USING (col)` is a shortcut for `ON a.col = b.col`. `NATURAL JOIN` joins on *every* column with the same name, which breaks silently when someone adds a `created_at` column to both tables. Avoid `NATURAL JOIN`.

| Join | Keeps | Typical use |
|---|---|---|
| `INNER JOIN` | Only matching pairs | Rows with their required parent (donation + donor) |
| `LEFT JOIN` | All left rows, matches or NULL | Optional relationships, counts that may be zero |
| `RIGHT JOIN` | All right rows | Rarely; rewrite as `LEFT JOIN` |
| `FULL JOIN` | All rows from both | Reconciling two data sets |
| `CROSS JOIN` | Every combination | Generating grids, calendars |
| Self join | Table joined to itself | Hierarchies, referrals, comparing rows |
| Anti-join (`LEFT JOIN ... IS NULL` or `NOT EXISTS`) | Left rows with no match | "Users who never donated" |

> **Difference:** **`INNER JOIN` vs `LEFT JOIN`.** Use **inner** when the related row must exist and rows without it are not wanted. Use **left** when the related row is optional and you still want the main row. Prisma's `include` behaves like a left join for optional relations: a user without a donor profile still appears, with `donor: null`.

> **In one line:** A join pairs rows from two tables on a condition; inner keeps only pairs, left keeps every left row, full keeps everything, and cross pairs everything with everything.

## 28.10 Subqueries, correlated subqueries and EXISTS

A **subquery** is a `SELECT` inside another statement, written in brackets. It lets you use the answer to one question inside another.

### Where a subquery can go

```sql
-- 1. In WHERE, returning a list: users who are O-type donors
SELECT full_name
FROM users
WHERE id IN (SELECT user_id FROM donors WHERE blood_group LIKE 'O%');

-- 2. In WHERE, returning a single value (a "scalar subquery"): the newest user
SELECT full_name, created_at
FROM users
WHERE created_at = (SELECT max(created_at) FROM users);

-- 3. In FROM, as a temporary table (a "derived table"; it needs an alias)
SELECT city, avg_units
FROM (
  SELECT u.city, avg(x.units) AS avg_units
  FROM donations x
  JOIN donors d ON d.id = x.donor_id
  JOIN users u  ON u.id = d.user_id
  GROUP BY u.city
) AS city_stats
WHERE avg_units > 1;

-- 4. In SELECT, as a computed column (must return one value per row)
SELECT r.id,
       r.units_needed,
       (SELECT count(*) FROM notifications n WHERE n.request_id = r.id) AS notified
FROM blood_requests r;
```

```text
 id | units_needed | notified
----+--------------+----------
  1 |            2 |        2
  2 |            1 |        1
  3 |            3 |        1
  4 |            1 |        0
```

> **Common mistake:** A scalar subquery that returns more than one row, for example `WHERE id = (SELECT user_id FROM donors)`. PostgreSQL raises `more than one row returned by a subquery used as an expression`. Use `IN` for lists, or make sure the subquery returns exactly one row (with an aggregate, a unique key or `LIMIT 1` plus `ORDER BY`).

### Correlated subqueries

The last example is **correlated**: the inner query refers to `r.id` from the outer query, so conceptually it runs once for each outer row. An uncorrelated subquery (like `SELECT max(created_at) FROM users`) runs once in total.

```sql
-- Each donor's most recent donation
SELECT x.id, x.donor_id, x.donated_at::date
FROM donations x
WHERE x.donated_at = (
  SELECT max(y.donated_at)
  FROM donations y
  WHERE y.donor_id = x.donor_id     -- refers to the outer row: correlated
)
ORDER BY x.donor_id;
```

The planner often rewrites correlated subqueries into joins, so they are not automatically slow. But on large tables without an index on the correlated column (here `donations.donor_id`), "once per row" can become very slow.

> **Difference:** **subquery vs correlated subquery.** A plain **subquery** is independent: you could cut it out and run it alone. A **correlated subquery** uses columns from the outer query, so it cannot run alone and is logically evaluated per outer row. Correlated subqueries are natural for "for each X, find the related Y" questions.

### EXISTS and NOT EXISTS

`EXISTS (subquery)` is true if the subquery returns **at least one row**. The columns it returns do not matter, so people write `SELECT 1`.

```sql
-- Users who have at least one open request
SELECT u.full_name
FROM users u
WHERE EXISTS (
  SELECT 1 FROM blood_requests r
  WHERE r.requester_id = u.id AND r.status = 'open'
);

-- Users who have never referred anyone
SELECT u.id, u.full_name
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM users c WHERE c.referred_by = u.id
);
```

`EXISTS` can stop as soon as it finds the first matching row, and it never multiplies rows the way a join can. It is the clearest way to write "has any" and "has none".

### The NOT IN trap

```sql
-- Looks the same as the NOT EXISTS query above...
SELECT id FROM users
WHERE id NOT IN (SELECT referred_by FROM users);
-- (0 rows)  !!!
```

Why zero? `referred_by` contains `NULL` for some users. `id NOT IN (1, 2, 3, NULL)` means `id <> 1 AND id <> 2 AND id <> 3 AND id <> NULL`, and `id <> NULL` is unknown, so the whole condition is never true.

> **Difference:** **`NOT IN` vs `NOT EXISTS`.** They look alike, but **`NOT IN`** returns nothing at all if the subquery contains a single `NULL`. **`NOT EXISTS`** is not affected by NULLs and is usually planned just as well or better. Use `NOT EXISTS` for "rows with no match". `IN` and `EXISTS` (without `NOT`) give the same results; choose whichever reads better.

> **Common mistake:** Using `NOT IN (SELECT nullable_column ...)` in a report and showing an empty list to the client. It happens because the query works in testing, before any NULL appears in the data. Switch to `NOT EXISTS`, or add `WHERE column IS NOT NULL` inside the subquery.

### LATERAL: a subquery per row that returns many rows

A normal subquery in `FROM` cannot refer to tables listed before it. Adding `LATERAL` allows that, so the subquery runs for each row on its left. This is how you write **"top N per group"** with a join.

```sql
-- For each request, the two most recent donations of the same blood group
SELECT r.id, r.hospital, top.full_name, top.donated_at::date
FROM blood_requests r
LEFT JOIN LATERAL (
  SELECT u.full_name, x.donated_at
  FROM donations x
  JOIN donors d ON d.id = x.donor_id
  JOIN users u  ON u.id = d.user_id
  WHERE d.blood_group = r.blood_group       -- uses r from the outer query
  ORDER BY x.donated_at DESC
  LIMIT 2
) AS top ON true                            -- "ON true": no extra join condition
ORDER BY r.id;
```

```text
 id |     hospital      |  full_name   | donated_at
----+-------------------+--------------+------------
  1 | Mayo Hospital     | Bilal Ahmed  | 2026-06-01
  1 | Mayo Hospital     | Bilal Ahmed  | 2026-02-10
  2 | Aga Khan Hospital | Sana Malik   | 2026-09-15
  3 | Services Hospital |              |
  4 | Jinnah Hospital   | Maryam Iqbal | 2026-03-20
```

> **In one line:** A subquery answers one question inside another; correlate it to ask "for each row", use `EXISTS`/`NOT EXISTS` for "has any"/"has none", avoid `NOT IN` with nullable columns, and use `LATERAL` for top-N per row.

## 28.11 Common table expressions (WITH) and recursive queries

Long queries with nested subqueries become hard to read from the inside out. A **common table expression** (CTE) gives a subquery a name at the top, so you can read the query from top to bottom like steps in a recipe.

> **The problem it solved:** Before CTEs, complex reports were nests of brackets five levels deep, or were split into temporary tables and several round trips. CTEs entered the SQL standard in SQL:1999, together with recursive queries, which for the first time let plain SQL walk trees and graphs of unknown depth. PostgreSQL has supported both since version 8.4.

### A basic CTE

```sql
WITH open_requests AS (                 -- step 1: name a result
  SELECT id, blood_group, city
  FROM blood_requests
  WHERE status = 'open'
),
eligible_donors AS (                    -- step 2: another named result
  SELECT d.id, d.blood_group, u.city, u.full_name
  FROM donors d
  JOIN users u ON u.id = d.user_id
  WHERE d.is_available
    AND (d.last_donated_at IS NULL
         OR d.last_donated_at <= current_date - 90)   -- 90-day cooldown
)
SELECT r.id AS request_id, e.full_name  -- final step: use both like tables
FROM open_requests r
JOIN eligible_donors e
  ON e.blood_group = r.blood_group
 AND e.city = r.city;
```

Each CTE can use the ones defined before it. The final statement can be `SELECT`, `INSERT`, `UPDATE` or `DELETE`.

> **Difference:** **CTE vs subquery vs view.** A **subquery** is written inline and used once. A **CTE** is a named subquery that exists only for one statement and can be referenced several times within it; it mostly improves readability. A **view** (section 28.18) is a named query stored permanently in the database and reusable by every query and every app. Since PostgreSQL 12, simple CTEs are inlined by the planner, so they are usually as fast as the equivalent subquery; add `MATERIALIZED` (`WITH x AS MATERIALIZED (...)`) to force the CTE to be computed once and stored.

### Data-modifying CTEs

A CTE can contain `INSERT`, `UPDATE` or `DELETE ... RETURNING`, and the rest of the statement can use the returned rows. This lets you do several related changes in one atomic statement.

```sql
-- Archive read notifications older than 90 days, in one statement
WITH moved AS (
  DELETE FROM notifications
  WHERE read_at < now() - interval '90 days'
  RETURNING *
)
INSERT INTO notifications_archive
SELECT * FROM moved;
```

```sql
-- Create a request and notify all matching donors, getting back the count
WITH new_request AS (
  INSERT INTO blood_requests (requester_id, blood_group, units_needed, hospital, city)
  VALUES (5, 'O+', 1, 'Mayo Hospital', 'Lahore')
  RETURNING id, blood_group, city
)
INSERT INTO notifications (user_id, request_id, type)
SELECT d.user_id, nr.id, 'request_match'
FROM new_request nr
JOIN donors d ON d.blood_group = nr.blood_group AND d.is_available
JOIN users u  ON u.id = d.user_id AND u.city = nr.city
RETURNING user_id, request_id;
```

### Recursive CTEs

A **recursive CTE** refers to itself. It has two parts joined by `UNION ALL`:

1. The **anchor** (base case): the starting rows.
2. The **recursive part**: a query that uses the rows found in the previous step to find the next rows.

PostgreSQL repeats step 2 until it returns no new rows.

```sql
-- Count from 1 November to 5 November
WITH RECURSIVE days AS (
  SELECT date '2026-11-01' AS day              -- anchor
  UNION ALL
  SELECT day + 1 FROM days                     -- recursive part
  WHERE day < date '2026-11-05'                -- stop condition
)
SELECT day FROM days;
```

```text
 iteration   rows in "days" so far
 anchor      2026-11-01
 step 1      2026-11-02   (built from 11-01)
 step 2      2026-11-03   (built from 11-02)
 step 3      2026-11-04
 step 4      2026-11-05
 step 5      nothing new (11-05 fails the WHERE), so stop
```

The real power is walking hierarchies: org charts, folder trees, category trees, comment threads and referral chains.

```sql
-- Everyone in Ayesha's referral network, with their depth
WITH RECURSIVE network AS (
  SELECT id, full_name, referred_by, 1 AS depth
  FROM users
  WHERE id = 1                                   -- anchor: Ayesha
  UNION ALL
  SELECT u.id, u.full_name, u.referred_by, n.depth + 1
  FROM users u
  JOIN network n ON u.referred_by = n.id         -- people referred by the previous level
)
SELECT * FROM network ORDER BY depth, id;
```

```text
 id |  full_name   | referred_by | depth
----+--------------+-------------+-------
  1 | Ayesha Khan  |             |     1
  2 | Bilal Ahmed  |           1 |     2
  5 | Hira Shah    |           1 |     2
  3 | Sana Malik   |           2 |     3
  7 | Maryam Iqbal |           2 |     3
  4 | Omar Farooq  |           3 |     4
```

Going **up** the tree instead (who referred Omar, who referred them, and so on) only changes the join direction:

```sql
WITH RECURSIVE chain AS (
  SELECT id, full_name, referred_by, 0 AS level FROM users WHERE id = 4
  UNION ALL
  SELECT u.id, u.full_name, u.referred_by, c.level + 1
  FROM users u
  JOIN chain c ON u.id = c.referred_by           -- go to the referrer
)
SELECT * FROM chain;
-- Omar Farooq (0) -> Sana Malik (1) -> Bilal Ahmed (2) -> Ayesha Khan (3)
```

Building a readable path, a common trick for breadcrumbs:

```sql
WITH RECURSIVE tree AS (
  SELECT id, full_name, 1 AS depth, full_name AS path
  FROM users WHERE referred_by IS NULL
  UNION ALL
  SELECT u.id, u.full_name, t.depth + 1, t.path || ' > ' || u.full_name
  FROM users u JOIN tree t ON u.referred_by = t.id
)
SELECT depth, path FROM tree ORDER BY path;
```

```text
 depth | path
-------+------------------------------------------------------
     1 | Ayesha Khan
     2 | Ayesha Khan > Bilal Ahmed
     3 | Ayesha Khan > Bilal Ahmed > Maryam Iqbal
     3 | Ayesha Khan > Bilal Ahmed > Sana Malik
     4 | Ayesha Khan > Bilal Ahmed > Sana Malik > Omar Farooq
     2 | Ayesha Khan > Hira Shah
     1 | Usman Tariq
     1 | Zain Abbas
```

> **Warning:** A recursive CTE on data with a cycle (A referred B, B referred A) loops forever, or until it runs out of memory. Protect yourself with a depth limit (`WHERE n.depth < 20`) or with PostgreSQL 14's `CYCLE` clause: `CYCLE id SET is_cycle USING path_ids` placed after the CTE's closing bracket.

> **Real-world example:** Pillpoint groups medicines into categories (Pain relief > Analgesics > Paracetamol). The categories table has a `parent_id`. When a user taps "Pain relief", one recursive CTE finds every sub-category at any depth, and a join returns the in-stock medicines in all of them. No recursion in TypeScript, no repeated round trips.

> **In one line:** A CTE names the steps of a query with `WITH`, and a recursive CTE repeats a step on its own output to walk trees and sequences of any depth.

> **Looking ahead:** The SQL:2023 standard added **SQL/PGQ** (property graph queries), a way to describe tables as a graph of nodes and edges and to query paths with a pattern syntax close to graph languages such as Cypher. Oracle has shipped it, and patches to add it to PostgreSQL have been proposed. Expect graph-style queries to reach more mainstream relational databases over the next few years, which may replace some recursive CTEs for path questions. What to learn now: master recursive CTEs, because they work in every major database today and show you how graph traversal works underneath.

## 28.12 Window functions

`GROUP BY` collapses rows: ten donations become one total. Sometimes you want the total **and** the individual rows: "each donation, with the donor's running total", "each user, with their rank in their city". **Window functions** compute a value over a set of related rows (the **window**) without collapsing them.

> **The problem it solved:** Before window functions, "rank within group" or "running total" needed self joins or correlated subqueries that were slow and hard to read, or the work was moved into application code after fetching every row. Window functions were added to the SQL standard in SQL:2003 and arrived in PostgreSQL 8.4 (2009). Today they are one of the most asked-about SQL topics in interviews.

### The OVER clause

A function becomes a window function when it is followed by `OVER (...)`:

```text
 function()  OVER ( PARTITION BY ...   ORDER BY ...   frame )
                    └─────┬──────┘   └────┬─────┘   └──┬──┘
            split rows into groups   order inside   which rows around
            (like GROUP BY, but      each group     the current row count
             rows are kept)                         (for running totals)
```

```sql
SELECT full_name,
       city,
       created_at::date,
       count(*)     OVER (PARTITION BY city)                      AS users_in_city,
       ROW_NUMBER() OVER (PARTITION BY city ORDER BY created_at)  AS nth_in_city
FROM users
ORDER BY city, nth_in_city;
```

```text
  full_name   |   city    | created_at | users_in_city | nth_in_city
--------------+-----------+------------+---------------+-------------
 Omar Farooq  | Islamabad | 2026-02-18 |             1 |           1
 Sana Malik   | Karachi   | 2026-02-02 |             2 |           1
 Zain Abbas   | Karachi   | 2026-03-10 |             2 |           2
 Ayesha Khan  | Lahore    | 2026-01-05 |             4 |           1
 Bilal Ahmed  | Lahore    | 2026-01-20 |             4 |           2
 Hira Shah    | Lahore    | 2026-03-01 |             4 |           3
 Maryam Iqbal | Lahore    | 2026-04-12 |             4 |           4
 Usman Tariq  | Multan    | 2026-05-25 |             1 |           1
```

All 8 rows are still there. Each one carries numbers computed over its city.

> **Difference:** **`GROUP BY` vs window functions.** `GROUP BY` returns **one row per group** and you lose the individual rows. A window function keeps **every row** and adds a computed column based on the row's group. Use `GROUP BY` for summaries; use windows for rankings, running totals, comparisons with the previous row, and "percent of total".

### Ranking: ROW_NUMBER, RANK, DENSE_RANK

```sql
SELECT u.full_name,
       sum(x.units)                            AS units,
       ROW_NUMBER() OVER (ORDER BY sum(x.units) DESC) AS row_number,
       RANK()       OVER (ORDER BY sum(x.units) DESC) AS rank,
       DENSE_RANK() OVER (ORDER BY sum(x.units) DESC) AS dense_rank
FROM donations x
JOIN donors d ON d.id = x.donor_id
JOIN users u  ON u.id = d.user_id
GROUP BY u.full_name
ORDER BY units DESC;
```

```text
  full_name   | units | row_number | rank | dense_rank
--------------+-------+------------+------+------------
 Bilal Ahmed  |     2 |          1 |    1 |          1
 Usman Tariq  |     2 |          2 |    1 |          1
 Maryam Iqbal |     1 |          3 |    3 |          2
 Sana Malik   |     1 |          4 |    3 |          2
```

Window functions run *after* `GROUP BY`, so they can rank aggregated values like `sum(x.units)`.

> **Difference:** **`ROW_NUMBER` vs `RANK` vs `DENSE_RANK`.** With a tie for first place: **`ROW_NUMBER`** gives 1, 2, 3, 4 (always unique; ties broken arbitrarily unless you add a tie-breaker column to `ORDER BY`). **`RANK`** gives 1, 1, 3, 3 (ties share a rank, then it skips). **`DENSE_RANK`** gives 1, 1, 2, 2 (ties share a rank, no gaps). Use `ROW_NUMBER` to pick exactly N rows, `RANK` for sports-style leaderboards, and `DENSE_RANK` for "the top three distinct scores".

### Top N per group

The classic interview question. You cannot use a window function in `WHERE` (section 28.19 explains why), so compute it in a subquery or CTE, then filter:

```sql
-- The two newest users in each city
WITH ranked AS (
  SELECT city, full_name, created_at,
         ROW_NUMBER() OVER (PARTITION BY city ORDER BY created_at DESC, id DESC) AS rn
  FROM users
)
SELECT city, full_name, created_at::date
FROM ranked
WHERE rn <= 2
ORDER BY city, rn;
```

```text
   city    |  full_name   | created_at
-----------+--------------+------------
 Islamabad | Omar Farooq  | 2026-02-18
 Karachi   | Zain Abbas   | 2026-03-10
 Karachi   | Sana Malik   | 2026-02-02
 Lahore    | Maryam Iqbal | 2026-04-12
 Lahore    | Hira Shah    | 2026-03-01
 Multan    | Usman Tariq  | 2026-05-25
```

For "top 1 per group", PostgreSQL's `DISTINCT ON` (section 28.7) is shorter. For "top N per group" with an index, `LATERAL` (section 28.10) is often fastest.

### LAG and LEAD: comparing with neighbouring rows

`LAG(col)` reads the value from the **previous** row in the window; `LEAD(col)` reads the **next** row.

```sql
SELECT donor_id,
       donated_at::date                                                    AS this_time,
       LAG(donated_at::date)  OVER (PARTITION BY donor_id ORDER BY donated_at) AS previous,
       donated_at::date
         - LAG(donated_at::date) OVER (PARTITION BY donor_id ORDER BY donated_at) AS gap_days,
       LEAD(donated_at::date) OVER (PARTITION BY donor_id ORDER BY donated_at) AS next
FROM donations
ORDER BY donor_id, donated_at;
```

```text
 donor_id | this_time  |  previous  | gap_days |    next
----------+------------+------------+----------+------------
        1 | 2026-02-10 |            |          | 2026-06-01
        1 | 2026-06-01 | 2026-02-10 |      111 |
        2 | 2026-09-15 |            |          |
        4 | 2026-03-20 |            |          |
        5 | 2026-08-30 |            |          |
```

Subtracting two `date` values gives a number of days. A gap of less than 90 would break BloodBridge's cooldown rule, so this query is also a data-quality check.

To avoid repeating the same window, name it with `WINDOW`:

```sql
SELECT donor_id, donated_at,
       LAG(donated_at)  OVER w AS previous,
       LEAD(donated_at) OVER w AS next
FROM donations
WINDOW w AS (PARTITION BY donor_id ORDER BY donated_at);
```

### Running totals, moving averages and frames

With `ORDER BY` inside `OVER`, an aggregate becomes **cumulative**: it covers all rows from the start of the partition up to the current row.

```sql
SELECT donated_at::date,
       units,
       sum(units) OVER (ORDER BY donated_at) AS running_total,
       round(avg(units) OVER (ORDER BY donated_at
                              ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg_3
FROM donations
ORDER BY donated_at;
```

```text
 donated_at | units | running_total | moving_avg_3
------------+-------+---------------+--------------
 2026-02-10 |     1 |             1 |         1.00
 2026-03-20 |     1 |             2 |         1.00
 2026-06-01 |     1 |             3 |         1.00
 2026-08-30 |     2 |             5 |         1.33
 2026-09-15 |     1 |             6 |         1.33
```

The **frame** (`ROWS BETWEEN ... AND ...`) chooses which rows around the current one are included.

| Frame | Meaning |
|---|---|
| (none, no `ORDER BY`) | The whole partition |
| (none, with `ORDER BY`) | `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`: start up to this row, **including ties** |
| `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` | This row and the two before it |
| `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` | The whole partition |
| `RANGE BETWEEN interval '7 days' PRECEDING AND CURRENT ROW` | Rows within the last 7 days by the ORDER BY value |

> **Common mistake:** A running total that jumps by two rows at once. The default frame is `RANGE`, which treats rows with the same `ORDER BY` value as one step, so two donations at the same timestamp are added together. Add a unique tie-breaker (`ORDER BY donated_at, id`) or use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.

### Percent of total and other window functions

```sql
SELECT id, units,
       round(100.0 * units / sum(units) OVER (), 1) AS pct_of_all,   -- OVER () = all rows
       FIRST_VALUE(id) OVER (ORDER BY donated_at)    AS first_donation_id,
       NTILE(2)        OVER (ORDER BY donated_at)    AS half          -- split into 2 buckets
FROM donations
ORDER BY id;
```

| Function | Returns |
|---|---|
| `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()` | Position in the window |
| `PERCENT_RANK()`, `CUME_DIST()` | Relative position from 0 to 1 |
| `NTILE(n)` | Bucket number 1..n (quartiles with 4) |
| `LAG(col, n, default)`, `LEAD(col, n, default)` | Value n rows before / after |
| `FIRST_VALUE(col)`, `LAST_VALUE(col)`, `NTH_VALUE(col, n)` | Value from a position in the frame |
| Any aggregate (`sum`, `avg`, `count`, `min`, `max`) | Aggregate over the frame |

> **Real-world example:** NOX stores a GPS row every few seconds per device. To detect "the device jumped more than 5 km between two pings" (a sign of GPS spoofing or a faulty sensor), a query uses `LAG(lat)` and `LAG(lng)` partitioned by `device_id` and ordered by `recorded_at`, computes the distance to the previous point, and keeps rows above the threshold. The whole check is one query over the last hour of data, instead of loading every ping into Node.js.

> **In one line:** A window function adds a value computed over related rows (`OVER (PARTITION BY ... ORDER BY ...)`) while keeping every row, which gives you rankings, running totals and previous/next comparisons.

> **From the past:** Window functions and recursive CTEs were in the SQL standard by 2003, but **MySQL**, one of the most used databases on the web, supported neither until MySQL 8.0 was released in 2018. SQLite added window functions the same year. For about fifteen years, developers on those databases wrote self joins, session variables or application loops to compute rankings and running totals. Many tutorials from that period still show these workarounds. The lesson for you: a feature being in the standard does not mean your database has it. Check your database and its version before you copy a query, and when you see an old workaround, ask whether a window function now does the job.

## 28.13 Set operations: UNION, INTERSECT, EXCEPT

Set operations combine the **results** of two queries vertically (one on top of the other), while joins combine tables horizontally (side by side). Both queries must return the same number of columns with compatible types.

```sql
-- Cities that have donors OR requests (each city once)
SELECT city FROM users WHERE role = 'donor'
UNION
SELECT city FROM blood_requests
ORDER BY city;                     -- ORDER BY applies to the whole result

-- Cities that have donors AND requests
SELECT city FROM users WHERE role = 'donor'
INTERSECT
SELECT city FROM blood_requests;   -- Lahore, Karachi

-- Cities that have donors but NO requests
SELECT city FROM users WHERE role = 'donor'
EXCEPT
SELECT city FROM blood_requests;   -- Multan, Islamabad
```

```text
   A = donor cities        B = request cities
   {Lahore, Karachi,       {Lahore, Karachi}
    Islamabad, Multan}

   A UNION B     = {Lahore, Karachi, Islamabad, Multan}
   A INTERSECT B = {Lahore, Karachi}
   A EXCEPT B    = {Islamabad, Multan}
```

> **Difference:** **`UNION` vs `UNION ALL`.** `UNION` removes duplicate rows, which requires sorting or hashing the whole result. `UNION ALL` simply appends the second result, keeping duplicates, and is faster. Use `UNION ALL` whenever duplicates are impossible or wanted (for example, combining two different event tables into one activity feed).

> **Difference:** **`UNION` vs `JOIN`.** A **`JOIN`** puts columns from two tables **side by side** in the same row, matched by a condition. A **`UNION`** stacks rows from two queries **on top of each other**, with the same columns. "Show donations and requests in one timeline" is a `UNION ALL`; "show each donation with its request's hospital" is a `JOIN`.

```sql
-- One activity feed from two tables
SELECT 'donation' AS kind, donated_at AS at, donor_id::text AS who
FROM donations
UNION ALL
SELECT 'request', created_at, requester_id::text
FROM blood_requests
ORDER BY at DESC
LIMIT 10;
```

> **In one line:** `UNION`, `INTERSECT` and `EXCEPT` stack, overlap and subtract query results with the same columns; prefer `UNION ALL` when you do not need duplicates removed.

## 28.14 CASE and conditional expressions

`CASE` is SQL's if/else. It is an **expression**, so it can go anywhere a value can: in `SELECT`, `WHERE`, `ORDER BY`, `GROUP BY` and inside aggregates.

```sql
-- "Searched" CASE: each WHEN has its own condition; the first true one wins
SELECT d.id,
       CASE
         WHEN NOT d.is_available              THEN 'unavailable'
         WHEN d.last_donated_at IS NULL       THEN 'eligible (first time)'
         WHEN d.last_donated_at <= current_date - 90 THEN 'eligible'
         ELSE 'cooling down until ' || (d.last_donated_at + 90)
       END AS donor_status
FROM donors d
ORDER BY d.id;
```

```text
 id |         donor_status
----+-------------------------------
  1 | eligible
  2 | cooling down until 2026-12-14
  3 | eligible (first time)
  4 | unavailable
  5 | cooling down until 2026-11-28
```

(The dates depend on the day you run it, because `current_date` changes.)

```sql
-- "Simple" CASE: compare one value with several options.
-- Here it gives a custom sort order: critical first.
SELECT id, urgency, hospital
FROM blood_requests
ORDER BY CASE urgency
           WHEN 'critical' THEN 1
           WHEN 'normal'   THEN 2
           ELSE 3
         END,
         created_at;

-- CASE inside an aggregate (FILTER is usually clearer in PostgreSQL)
SELECT sum(CASE WHEN status = 'open' THEN units_needed ELSE 0 END) AS open_units
FROM blood_requests;
```

If no `WHEN` matches and there is no `ELSE`, the result is `NULL`.

Other small conditional helpers:

| Expression | Returns |
|---|---|
| `COALESCE(a, b, c)` | The first non-NULL argument |
| `NULLIF(a, b)` | `NULL` if `a = b`, otherwise `a` |
| `GREATEST(a, b, ...)`, `LEAST(a, b, ...)` | Largest / smallest argument (ignoring NULLs) |

> **Tip:** If you find the same `CASE` in many queries (such as the donor-status rule above), move it into one place: a view (section 28.18), a generated column, or a SQL function. Business rules copied into five queries drift apart.

> **In one line:** `CASE WHEN ... THEN ... ELSE ... END` is an if/else expression you can use anywhere a value is allowed.

## 28.15 Dates, times and time zones

Time is where many real bugs live: a request shown as "needed tomorrow" that was needed today, a daily report that counts the wrong day, a reminder sent at 3 a.m. PostgreSQL has excellent date and time support if you choose the right types.

### The types

| Type | Stores | Example | Use it for |
|---|---|---|---|
| `date` | A calendar day | `2026-11-08` | Birthdays, `last_donated_at` |
| `time` | A time of day | `18:00:00` | Opening hours |
| `timestamp` (without time zone) | A date and wall-clock time, **no zone** | `2026-11-08 18:00:00` | Rarely; "6 p.m. wherever you are" |
| `timestamptz` (with time zone) | An exact **moment** in time | `2026-11-08 18:00:00+05` | Almost every event: `created_at`, `needed_by`, `sent_at` |
| `interval` | A length of time | `90 days`, `2 hours` | Durations, arithmetic |

> **Difference:** **`timestamp` vs `timestamptz`.** Despite the name, `timestamptz` does **not** store a time zone. It converts the input to UTC and stores that exact moment; on output it converts it to the session's `TimeZone` setting. `timestamp` stores the digits you gave it and ignores zones completely, so `2026-11-08 18:00` means a different moment in Lahore and London. Use `timestamptz` for anything that happened or will happen at a real moment. Prisma's `DateTime` maps to `timestamp(3)` by default; add `@db.Timestamptz(3)` to get `timestamptz`.

```sql
SHOW timezone;                                     -- e.g. Asia/Karachi
SELECT timestamptz '2026-11-08 18:00+05';          -- 2026-11-08 18:00:00+05

SET timezone = 'UTC';
SELECT timestamptz '2026-11-08 18:00+05';          -- 2026-11-08 13:00:00+00 (same moment)
SET timezone = 'Asia/Karachi';
```

```text
 One moment, stored once (as UTC), shown in different session zones:

 stored:        2026-11-08 13:00:00 UTC
 Asia/Karachi:  2026-11-08 18:00:00+05
 Europe/London: 2026-11-08 13:00:00+00
 Asia/Dubai:    2026-11-08 17:00:00+04
```

### AT TIME ZONE

`AT TIME ZONE` converts between the two types, and its direction confuses everyone at first:

```sql
-- timestamptz -> timestamp: "what does the wall clock say in London at this moment?"
SELECT timestamptz '2026-11-08 18:00+05' AT TIME ZONE 'Europe/London';
-- 2026-11-08 13:00:00   (no zone)

-- timestamp -> timestamptz: "this wall-clock time is in London; which moment is it?"
SELECT timestamp '2026-11-08 18:00' AT TIME ZONE 'Europe/London';
-- 2026-11-08 23:00:00+05   (shown in the session zone, Karachi)
```

> **Tip:** Use full zone names like `Asia/Karachi` and `Europe/London`, not abbreviations like `PKT` or `BST`, and not fixed offsets like `+05`. Full names know about daylight saving time; offsets do not. Store each user's zone name in their profile if you show local times.

### Current time functions

```sql
SELECT now(),                 -- start of the current TRANSACTION (timestamptz)
       current_timestamp,     -- same as now(), standard SQL
       current_date,          -- today's date in the session time zone
       clock_timestamp(),     -- the real time right now, changes during a statement
       localtimestamp;        -- now() as a timestamp without time zone
```

`now()` stays the same for the whole transaction, so every row inserted in one transaction gets the same `created_at`. That is usually what you want.

### Arithmetic with intervals

```sql
SELECT now() + interval '2 hours';
SELECT current_date - 90;                          -- date minus integer = date
SELECT current_date - interval '90 days';          -- date minus interval = timestamp
SELECT date '2026-03-31' + interval '1 month';     -- 2026-04-30 (clamped to month end)
SELECT date '2026-11-08' - date '2026-06-01';      -- 160 (integer days)
SELECT age(timestamptz '2026-11-07', timestamptz '2000-02-29');  -- 26 years 8 mons 7 days

-- Requests still needed in the future, with time left
SELECT id, needed_by, needed_by - now() AS time_left
FROM blood_requests
WHERE needed_by > now();
```

### Extracting and truncating

```sql
SELECT extract(year  FROM now()),                  -- 2026
       extract(dow   FROM date '2026-11-07'),      -- 6 (0 = Sunday)
       extract(epoch FROM interval '1 day'),       -- 86400 seconds
       date_trunc('month', now()),                 -- first moment of this month
       date_trunc('week',  timestamptz '2026-11-07 21:00+05');  -- Monday 00:00
```

`date_trunc` is the key to time-series reports: group by the truncated value.

```sql
-- Units donated per month, including months with zero donations
SELECT m::date AS month,
       COALESCE(sum(d.units), 0) AS units
FROM generate_series(date '2026-01-01', date '2026-06-01', interval '1 month') AS m
LEFT JOIN donations d
       ON date_trunc('month', d.donated_at AT TIME ZONE 'Asia/Karachi') = m
GROUP BY m
ORDER BY m;
```

```text
   month    | units
------------+-------
 2026-01-01 |     0
 2026-02-01 |     1
 2026-03-01 |     1
 2026-04-01 |     0
 2026-05-01 |     0
 2026-06-01 |     1
```

`generate_series` produces one row per month, and the `LEFT JOIN` keeps months with no donations, so the chart in your dashboard has no missing bars. The `AT TIME ZONE 'Asia/Karachi'` decides which *local* month a donation belongs to: a donation at 00:30 on 1 March in Lahore is still 28 February in UTC.

### Formatting and parsing

```sql
SELECT to_char(now(), 'DD Mon YYYY HH24:MI');          -- 07 Nov 2026 21:00
SELECT to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SSOF');    -- 2026-11-07T21:00:00+05
SELECT to_date('07/11/2026', 'DD/MM/YYYY');            -- 2026-11-07
SELECT make_date(2026, 2, 28);
```

> **Common mistake:** Formatting dates in SQL for the UI. It happens because `to_char` is right there. But the database does not know the user's language or zone, and the API then returns strings that the frontend cannot sort or reformat. Return ISO 8601 `timestamptz` values (the `pg` driver gives you a JavaScript `Date`) and format them in Flutter (`intl`) or React (`Intl.DateTimeFormat`).

> **Real-world example:** BloodBridge's 90-day cooldown uses `date` because the rule is about calendar days: `last_donated_at <= current_date - 90`. The request deadline uses `timestamptz` because "needed by 6 p.m. at Mayo Hospital" is an exact moment. The NestJS server runs in UTC on Railway, while users are in Pakistan, so the server never converts times itself; it stores moments and lets the app display them in `Asia/Karachi`.

> **In one line:** Store moments as `timestamptz` (UTC inside), store calendar days as `date`, do maths with `interval`, and convert for display with `AT TIME ZONE` or, better, in the client.

> **From the past:** On 29 February 2012 **Microsoft Azure** suffered a major outage. When a virtual machine started, Azure created a security certificate valid for one year, and the code worked out the end date by adding one to the year. On leap day that produced 29 February 2013, a date that does not exist, so certificate creation failed and the failures spread across the platform for many hours. The fix was to use real date arithmetic. The lesson for you: never build dates by editing their parts by hand. In SQL, add an `interval` such as `interval '1 year'` and let the database handle leap years, month lengths and time zones.

## 28.16 String functions

| Function | Example | Result |
|---|---|---|
| `lower`, `upper`, `initcap` | `initcap('maryam iqbal')` | `Maryam Iqbal` |
| `length` | `length('O+')` | `2` |
| `trim`, `ltrim`, `rtrim` | `trim('  x  ')` | `x` |
| `substring(s FROM a FOR n)` | `substring('+923001111111' FROM 1 FOR 3)` | `+92` |
| `left`, `right` | `right('+923001111111', 4)` | `1111` |
| `replace` | `replace('+923001111111', '+92', '0')` | `03001111111` |
| `position(x IN s)` | `position('@' IN 'ayesha@example.com')` | `7` |
| `split_part` | `split_part('ayesha@example.com', '@', 2)` | `example.com` |
| `\|\|` | `'Dr. ' \|\| full_name` | concatenation (NULL if either side is NULL) |
| `concat`, `concat_ws` | `concat_ws(', ', 'a', NULL, 'b')` | `a, b` (skips NULLs) |
| `lpad`, `rpad` | `lpad('7', 4, '0')` | `0007` |
| `format` | `format('Request %s: %L', 1, 'O+')` | `Request 1: 'O+'` |
| `regexp_replace` | `regexp_replace('+92 300-111', '\D', '', 'g')` | `92300111` |
| `~` | `'0300' ~ '^03[0-9]{2}$'` | `true` |
| `string_to_array` | `string_to_array('a,b,c', ',')` | `{a,b,c}` |
| `string_agg` (aggregate) | `string_agg(full_name, ', ')` | `Ayesha Khan, Bilal Ahmed, ...` |

```sql
-- Normalise phone numbers to digits only before comparing them
SELECT full_name, regexp_replace(phone, '\D', '', 'g') AS digits
FROM users
WHERE phone IS NOT NULL;

-- Group users by email domain
SELECT split_part(email, '@', 2) AS domain, count(*)
FROM users
GROUP BY 1;

-- Case-insensitive unique emails: compare lower-case values
SELECT * FROM users WHERE lower(email) = lower('Ayesha@Example.com');
```

> **Difference:** **`||` vs `concat()`.** The `||` operator returns `NULL` if any part is `NULL`, so `'Call ' || phone` is empty for users without a phone. `concat()` treats `NULL` as an empty string, and `concat_ws(sep, ...)` joins with a separator and skips NULLs. Use `concat_ws` for building display strings such as addresses.

> **Note:** `length()` counts characters, not bytes. `length('خون')` (Urdu for "blood") is 3, while `octet_length('خون')` is 6, because each Urdu letter takes 2 bytes in UTF-8. PostgreSQL stores Urdu, Arabic and emoji perfectly as long as the database encoding is UTF-8, which is the default.

> **Tip:** If emails must be unique regardless of case, enforce it in the database with a unique index on `lower(email)` (an expression index, Chapter 29), or use the `citext` extension's case-insensitive text type. Checking only in NestJS leaves a gap for two requests at the same moment.

> **In one line:** PostgreSQL's string functions clean, split, search and build text inside the query, but formatting for display belongs in the client.

## 28.17 JSON and JSONB

Sometimes data does not fit neat columns: extra details that differ per request, a raw webhook body, user settings, the structured verdict that ScamShield AI gets back from the OpenAI API. PostgreSQL can store and query JSON directly.

> **The problem it solved:** Developers who needed flexible fields used to choose between adding dozens of mostly empty columns, an awkward key-value table, or a separate document database such as MongoDB. PostgreSQL added a `json` type in version 9.2 and the binary, indexable `jsonb` type in version 9.4 (2014), letting one database hold both strict relational data and flexible documents. Later versions added SQL/JSON path queries (version 12) and more standard SQL/JSON functions (versions 16 and 17).

> **Difference:** **`json` vs `jsonb`.** **`json`** stores the exact text you sent, including spaces, key order and duplicate keys, and re-parses it on every read. **`jsonb`** parses it once into a binary format: it removes whitespace, keeps only the last of duplicate keys, does not keep key order, is slightly slower to write, much faster to query, and supports indexes (GIN) and containment operators. Use `jsonb` unless you must keep the original text exactly, for example to verify a webhook signature.

Our `blood_requests.metadata` column is `jsonb`:

```text
 id |                        metadata
----+---------------------------------------------------------
  1 | {"tags": ["surgery"], "ward": "ICU", "patient_age": 34}
  2 | {"ward": "Paediatrics", "patient_age": 8}
  3 | {"tags": ["thalassemia", "recurring"]}
  4 | {}
```

### Reading values

| Operator | Returns | Example | Result |
|---|---|---|---|
| `->` | A JSON value | `metadata -> 'patient_age'` | `34` (jsonb) |
| `->>` | Text | `metadata ->> 'ward'` | `ICU` (text) |
| `-> 0` | Array element (0-based) | `metadata -> 'tags' -> 0` | `"surgery"` |
| `#>` / `#>>` | Value at a path | `metadata #>> '{tags,0}'` | `surgery` |

```sql
SELECT id,
       metadata ->> 'ward'                AS ward,          -- text
       (metadata ->> 'patient_age')::int  AS patient_age    -- cast text to a number
FROM blood_requests
WHERE metadata ? 'ward';                                     -- has the key "ward"
```

```text
 id |    ward     | patient_age
----+-------------+-------------
  1 | ICU         |          34
  2 | Paediatrics |           8
```

> **Difference:** **`->` vs `->>`.** `->` returns **`jsonb`**, so you can keep navigating (`metadata -> 'tags' -> 0`), and strings keep their quotes. `->>` returns **`text`**, which you can compare with `=`, `LIKE` or cast with `::int`. A common bug is `WHERE metadata -> 'ward' = 'ICU'`, which compares JSON with text; write `metadata ->> 'ward' = 'ICU'` or use containment.

### Filtering

```sql
-- Containment: does metadata contain this JSON? (can use a GIN index)
SELECT id FROM blood_requests WHERE metadata @> '{"ward": "ICU"}';
SELECT id FROM blood_requests WHERE metadata @> '{"tags": ["thalassemia"]}';

-- Key existence
SELECT id FROM blood_requests WHERE metadata ? 'tags';               -- has key
SELECT id FROM blood_requests WHERE metadata ?| array['ward','tags'];  -- has any of these
SELECT id FROM blood_requests WHERE metadata ?& array['ward','tags'];  -- has all of these

-- Comparing a nested number
SELECT id FROM blood_requests WHERE (metadata ->> 'patient_age')::int < 18;

-- SQL/JSON path (PostgreSQL 12+)
SELECT id FROM blood_requests WHERE metadata @? '$.patient_age ? (@ > 18)';
```

> **Warning:** The `?` operator clashes with placeholder syntax in some drivers and tools (JDBC, some PHP and Python libraries) that use `?` for parameters. If a query with `?` fails from code, use the function form `jsonb_exists(metadata, 'tags')` or the containment operator `@>` instead. The Node `pg` driver uses `$1`, so `?` works there.

### Expanding arrays and objects into rows

```sql
-- One row per tag
SELECT r.id, tag
FROM blood_requests r,
     jsonb_array_elements_text(r.metadata -> 'tags') AS tag;   -- an implicit LATERAL join

-- One row per key/value pair
SELECT key, value FROM blood_requests, jsonb_each(metadata) WHERE id = 1;
```

```text
 id |     tag
----+-------------
  1 | surgery
  3 | thalassemia
  3 | recurring
```

### Changing JSON

`jsonb` values are replaced, not edited in place, but these operators build the new value for you:

```sql
UPDATE blood_requests
SET metadata = metadata || '{"verified": true}'            -- add or overwrite keys
WHERE id = 1;

UPDATE blood_requests SET metadata = metadata - 'ward' WHERE id = 1;   -- remove a key

UPDATE blood_requests
SET metadata = jsonb_set(metadata, '{ward}', '"Emergency"')            -- set at a path
WHERE id = 1;
```

### Building JSON in the query

PostgreSQL can return API-ready JSON, which saves a lot of mapping code.

```sql
SELECT jsonb_build_object('id', id, 'hospital', hospital, 'units', units_needed)
FROM blood_requests WHERE id = 1;
-- {"id": 1, "units": 2, "hospital": "Mayo Hospital"}

-- Each requester with a nested array of their requests
SELECT u.id,
       u.full_name,
       COALESCE(
         (SELECT jsonb_agg(jsonb_build_object('id', r.id, 'hospital', r.hospital)
                           ORDER BY r.id)
          FROM blood_requests r
          WHERE r.requester_id = u.id),
         '[]'::jsonb
       ) AS requests
FROM users u
WHERE u.role = 'requester';

SELECT to_jsonb(u) - 'deleted_at' FROM users u WHERE id = 1;   -- a whole row as JSON
```

### Indexing JSONB

```sql
CREATE INDEX blood_requests_metadata_gin ON blood_requests USING gin (metadata);
-- speeds up @>, ?, ?| and ?& queries on metadata

CREATE INDEX blood_requests_ward_idx ON blood_requests ((metadata ->> 'ward'));
-- an expression index for one frequently filtered key
```

Chapter 29 explains GIN and expression indexes in depth.

> **Common mistake:** Putting everything into one `jsonb` column "to stay flexible". It happens because it feels like MongoDB inside PostgreSQL. You then lose types, `NOT NULL`, foreign keys and simple queries, and every report needs casts. The rule: if you filter, join, sort or validate on a field regularly, give it a real column. Keep `jsonb` for genuinely variable or rarely queried details.

> **Real-world example:** ScamShield AI asks the OpenAI API for a structured verdict (`{"verdict": "scam", "confidence": 0.93, "reasons": [...], "language": "ur"}`). The FastAPI service stores the message, the verdict and the confidence in real columns for fast dashboards, and keeps the full model response in a `raw_response jsonb` column. When the prompt changes and new fields appear, nothing breaks, and the team can still query `raw_response -> 'reasons'` to study why messages were flagged.

> **In one line:** `jsonb` stores flexible JSON in PostgreSQL that you read with `->`/`->>`, filter with `@>` and `?`, expand with `jsonb_array_elements`, build with `jsonb_build_object`, and index with GIN.

> **Looking ahead:** The SQL standard now includes a family of SQL/JSON functions, such as `JSON_TABLE`, `JSON_QUERY` and `JSON_EXISTS`, and recent PostgreSQL releases have been adding them next to the older `->` and `@>` operators. Other major databases support the same standard functions. Expect the standard functions to become the portable way to query JSON, while the PostgreSQL operators stay popular for short queries. What to learn now: learn the operators in this section for everyday work, and recognise the standard functions when you meet them in newer code or in other databases.

## 28.18 Views and materialized views

### Views

A **view** is a saved query with a name. It stores no data; every time you select from it, PostgreSQL runs the underlying query. It lets you write a business rule once and use it like a table.

```sql
CREATE VIEW eligible_donors AS
SELECT d.id AS donor_id,
       u.full_name,
       u.city,
       d.blood_group,
       d.last_donated_at
FROM donors d
JOIN users u ON u.id = d.user_id
WHERE d.is_available
  AND u.deleted_at IS NULL
  AND (d.last_donated_at IS NULL OR d.last_donated_at <= current_date - 90);

SELECT * FROM eligible_donors WHERE city = 'Lahore' AND blood_group = 'O+';
```

The planner merges your outer `WHERE` with the view's query, so a simple view costs nothing extra. Views are also a security tool: you can `GRANT SELECT` on a view that hides columns such as `phone` or `email` to a reporting role that has no access to the base table.

```sql
CREATE OR REPLACE VIEW eligible_donors AS ...;   -- change it (may only add columns at the end)
DROP VIEW eligible_donors;
\dv                                             -- list views in psql
```

Simple views (one table, no aggregates) are even **updatable**: `UPDATE some_view SET ...` changes the base table.

### Materialized views

A **materialized view** runs its query once and **stores the result** on disk like a table. Reading it is fast because nothing is recalculated, but the data is only as fresh as the last refresh.

```sql
CREATE MATERIALIZED VIEW city_stats AS
SELECT u.city,
       count(DISTINCT d.id)                                       AS donors,
       count(DISTINCT r.id) FILTER (WHERE r.status = 'open')       AS open_requests
FROM users u
LEFT JOIN donors d         ON d.user_id = u.id
LEFT JOIN blood_requests r ON r.city = u.city
GROUP BY u.city;

SELECT * FROM city_stats ORDER BY city;

REFRESH MATERIALIZED VIEW city_stats;              -- recompute; blocks readers meanwhile

CREATE UNIQUE INDEX city_stats_city_idx ON city_stats (city);
REFRESH MATERIALIZED VIEW CONCURRENTLY city_stats; -- readers keep the old data meanwhile
```

`CONCURRENTLY` needs a unique index on the materialized view and is slower overall, but it does not block `SELECT` queries while it runs. Schedule refreshes with cron, a NestJS `@Cron()` job (Chapter 24), or the `pg_cron` extension.

> **Difference:** **view vs materialized view vs table.** A **view** stores only the query and is always up to date, but it is as slow as its query. A **materialized view** stores the result, so it is fast to read but stale until you `REFRESH` it. A **table** stores data you write yourself. Use a view to reuse logic, a materialized view for expensive reports that may be a few minutes old, and a table (maintained by your code or triggers) when you need real-time precomputed values.

> **Real-world example:** The BloodBridge admin home page shows per-city statistics across millions of donations. Running the aggregate on every page load would make the page slow. A materialized view refreshed every 10 minutes with `REFRESH ... CONCURRENTLY` makes the page instant, and nobody minds that "donations this month" is ten minutes old.

> **Note:** Prisma can read views: declare them with the `view` keyword in `schema.prisma` (a Preview feature at the time of writing; check the Prisma docs for its current status). You still create the view itself in a migration's SQL file (Chapter 31).

> **In one line:** A view is a named query that runs every time, and a materialized view is a named query whose result is stored until you refresh it.

> **Looking ahead:** A materialized view in PostgreSQL is recalculated in full on every refresh, which gets slow as data grows. Streaming databases such as Materialize and RisingWave, and extensions such as `pg_ivm`, keep views up to date incrementally by applying only the changed rows. Expect incremental view maintenance to become a more common feature in mainstream databases, because dashboards and AI features want fresh results without heavy refresh jobs. What to learn now: understand the trade-off between a live view and a stored result, and learn how to refresh concurrently and on a schedule today.

## 28.19 The logical order of a SQL query

You **write** a `SELECT` in one order, but the database **logically evaluates** it in another. This single idea explains most confusing SQL errors.

```text
 Written order               Logical evaluation order

 SELECT    ...          1. FROM / JOIN   build the combined rows
 FROM      ...          2. WHERE         keep rows that pass
 JOIN      ... ON ...   3. GROUP BY      form groups
 WHERE     ...          4. HAVING        keep groups that pass
 GROUP BY  ...          5. window funcs  OVER (...) computed
 HAVING    ...          6. SELECT        compute output columns, aliases
 WINDOW    ...          7. DISTINCT      remove duplicate rows
 ORDER BY  ...          8. ORDER BY      sort (can use SELECT aliases)
 LIMIT / OFFSET         9. LIMIT/OFFSET  cut the result
```

(UNION, INTERSECT and EXCEPT combine whole results after step 7, before the final ORDER BY and LIMIT.)

> **Analogy:** The librarian first fetches the boxes (`FROM`, `JOIN`), throws away cards that do not fit the request (`WHERE`), sorts the rest into piles (`GROUP BY`), discards piles that are too small (`HAVING`), copies the requested fields onto a result sheet (`SELECT`), orders the sheet (`ORDER BY`), and finally tears off the first few lines (`LIMIT`). She cannot use a heading on the result sheet before she has written it.

### What the order explains

```sql
-- 1. An alias from SELECT does not exist yet in WHERE (step 2 runs before step 6)
SELECT full_name AS name FROM users WHERE name = 'Ayesha Khan';
-- ERROR: column "name" does not exist
SELECT full_name AS name FROM users WHERE full_name = 'Ayesha Khan';   -- fix

-- 2. But ORDER BY runs after SELECT, so the alias works there
SELECT full_name AS name FROM users ORDER BY name;                    -- OK

-- 3. Aggregates do not exist in WHERE (they are computed in step 3)
SELECT city FROM users WHERE count(*) > 1 GROUP BY city;
-- ERROR: aggregate functions are not allowed in WHERE
SELECT city FROM users GROUP BY city HAVING count(*) > 1;              -- fix

-- 4. Window functions cannot be filtered in WHERE or HAVING (step 5 is later)
--    so wrap them in a CTE or subquery and filter outside (section 28.12)

-- 5. In PostgreSQL, HAVING cannot use a SELECT alias either
SELECT city, count(*) AS n FROM users GROUP BY city HAVING n > 1;      -- ERROR
SELECT city, count(*) AS n FROM users GROUP BY city HAVING count(*) > 1; -- fix
```

> **Common mistake:** Expecting `LIMIT` to apply before `ORDER BY` or `GROUP BY`, for example trying to "group the first ten rows". `LIMIT` is the very last step: it cuts the final sorted result. To work on a subset first, put the `LIMIT` inside a subquery or CTE.

> **Note:** This is the **logical** order, which defines what a query means. The planner may physically do things in a different order (for example, use an index to read rows already sorted, or push a filter into a join) as long as the result is the same. Chapter 29 shows the physical plan with `EXPLAIN`.

> **Remember:** FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. A clause can only use names created by the clauses before it.

> **In one line:** SQL runs `FROM` first and `LIMIT` last, so aliases from `SELECT` are only visible in `ORDER BY`, aggregates need `HAVING`, and window results need an outer query to filter.

> **Looking ahead:** In 2024 Google researchers published a paper proposing **pipe syntax** for SQL, where a query is written in the order it runs, starting with `FROM` and adding steps with `|>`. Google added it to BigQuery, and Databricks has added a similar syntax. Expect more engines to experiment with queries written in logical order, because it matches how people think and how AI tools build a query step by step. Standard SQL will not go away. What to learn now: the logical order in this section, which is exactly the order pipe syntax makes visible.

## 28.20 SQL injection and parameterised queries

Everything so far was typed by you in `psql`. In an app, queries include values from users: a search term, an email, a city. How you put those values into SQL decides whether your app is safe.

> **The problem it solved:** SQL injection has been known since at least the late 1990s and has caused some of the largest data breaches in history. It remains on the OWASP Top 10 list of web security risks under "Injection". The fix, parameterised queries, has existed in every major driver for decades; injection still happens because developers build SQL strings by hand.

### What injection looks like

```typescript
// DANGEROUS: building SQL by joining strings
const city = req.query.city;   // the user controls this value
const sql = `SELECT id, full_name FROM users WHERE city = '${city}'`;
await pool.query(sql);
```

If a user sends `Lahore' OR '1'='1` as the city, the SQL becomes:

```sql
SELECT id, full_name FROM users WHERE city = 'Lahore' OR '1'='1'
-- '1'='1' is always true: every user in the database is returned
```

A more malicious input such as `x'; DROP TABLE users; --` tries to end your statement and start a new one. The attacker can read data they should not see, bypass login checks, change data or delete it.

### The fix: parameters

A **parameterised query** (also called a prepared statement or bind parameters) sends the SQL text and the values **separately**. The SQL contains placeholders (`$1`, `$2` in PostgreSQL). The server parses the SQL first, then plugs in the values purely as data. Whatever the user types, it can never become SQL code.

```text
 String building                     Parameterised
 ┌──────────────────────────────┐    ┌───────────────────────────────┐
 │ "... WHERE city = 'Lahore' OR│    │ text:   ... WHERE city = $1   │
 │  '1'='1'"                    │    │ values: ["Lahore' OR '1'='1"] │
 └──────────────┬───────────────┘    └───────────────┬───────────────┘
                │                                    │
   parsed as SQL: the OR becomes code   parsed first; the value is only
                                        ever compared as a string
   result: every row                    result: 0 rows (no such city)
```

### Node.js with `pg`

```bash
npm install pg
npm install --save-dev @types/pg     # TypeScript types
```

```typescript
// src/db.ts
import { Pool } from 'pg';

// One pool per process: it keeps a few connections open and reuses them
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,   // from .env, never hard-coded
  max: 10,                                      // at most 10 connections
});
```

```typescript
// src/donors.repository.ts
import { pool } from './db';

export async function findUsersByCity(city: string) {
  // $1 is a placeholder; the value travels separately in the array
  const { rows } = await pool.query(
    'SELECT id, full_name FROM users WHERE city = $1 ORDER BY id',
    [city],
  );
  return rows;
}

export async function findEligibleDonors(bloodGroups: string[], city: string, limit = 20) {
  // An array parameter with = ANY($1), instead of building "IN (...)" by hand
  const { rows } = await pool.query(
    `SELECT donor_id, full_name, blood_group
       FROM eligible_donors
      WHERE blood_group = ANY($1::text[])
        AND city = $2
      ORDER BY last_donated_at NULLS FIRST
      LIMIT $3`,
    [bloodGroups, city, limit],
  );
  return rows;
}

export async function markDonated(donorId: number, requestId: number | null) {
  const client = await pool.connect();          // one connection for the transaction
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO donations (donor_id, request_id) VALUES ($1, $2)',
      [donorId, requestId],
    );
    await client.query(
      'UPDATE donors SET last_donated_at = current_date WHERE id = $1',
      [donorId],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');             // undo both statements on any error
    throw err;
  } finally {
    client.release();                           // always give the connection back
  }
}
```

Calling `findUsersByCity("Lahore' OR '1'='1")` returns zero rows, because no city has that exact name.

> **Note:** `pg` returns `bigint` columns as **strings** (for example `id: '1'`), because JavaScript numbers cannot hold every 64-bit integer exactly. `timestamptz` columns arrive as JavaScript `Date` objects. Convert IDs deliberately (`Number(row.id)` when you know they are small) or keep them as strings in your API.

> **Common mistake:** Using a pool and running `BEGIN`, `INSERT` and `COMMIT` with `pool.query()`. Each `pool.query()` may use a *different* connection, so the statements are not in the same transaction at all. For transactions, check out one client with `pool.connect()`, as shown above, and release it in `finally`.

### Python with psycopg

```bash
pip install "psycopg[binary]"     # psycopg 3
```

```python
# donors.py
import os
import psycopg

def users_in_city(city: str) -> list[tuple]:
    # "with" closes the connection and commits (or rolls back on error)
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.cursor() as cur:
            # %s is psycopg's placeholder; the value is passed separately
            cur.execute(
                "SELECT id, full_name FROM bloodbridge.users WHERE city = %s ORDER BY id",
                (city,),                      # a tuple, note the trailing comma
            )
            return cur.fetchall()

print(users_in_city("Lahore' OR '1'='1"))   # []
```

In a FastAPI service such as ScamShield AI, you would create a `psycopg_pool.ConnectionPool` (or use SQLAlchemy) at start-up instead of connecting on every request. The rule is the same: values go in the parameters tuple, never in an f-string.

> **Warning:** In Python, `cur.execute(f"... WHERE city = '{city}'")` and `cur.execute("... WHERE city = '%s'" % city)` are both injection holes, even though the second one also uses `%s`. The safe form passes the values as the **second argument** to `execute`, with no quotes around `%s`.

### Prisma raw queries

Prisma Client's normal methods (`findMany`, `create`) are always parameterised. When you need raw SQL (a window function or a recursive CTE that Prisma cannot express), use the **tagged template** forms:

```typescript
// src/donors/donor-stats.service.ts (NestJS)
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';          // path depends on your generator (Ch. 31)
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DonorStatsService {
  constructor(private readonly prisma: PrismaService) {}

  topDonorsInCity(city: string, limit: number) {
    // Tagged template: ${city} and ${limit} become parameters ($1, $2), not text
    return this.prisma.$queryRaw<{ full_name: string; units: bigint }[]>`
      SELECT u.full_name, sum(x.units) AS units
      FROM bloodbridge.donations x
      JOIN bloodbridge.donors d ON d.id = x.donor_id
      JOIN bloodbridge.users  u ON u.id = d.user_id
      WHERE u.city = ${city}
      GROUP BY u.full_name
      ORDER BY units DESC
      LIMIT ${limit}
    `;
  }

  requestsWithGroups(groups: string[]) {
    // Prisma.join builds a safe, parameterised list for IN (...)
    return this.prisma.$queryRaw`
      SELECT id, hospital FROM bloodbridge.blood_requests
      WHERE blood_group IN (${Prisma.join(groups)})
    `;
  }
}
```

`PrismaService` is the NestJS wrapper around Prisma Client built in Chapter 31. Note the `bigint` type for `units`: `sum()` of integers returns `bigint` in PostgreSQL, and Prisma returns it as a JavaScript `BigInt`, which `JSON.stringify` cannot serialise. Cast in SQL (`sum(x.units)::int`) or convert before sending the response.

> **Difference:** **`$queryRaw` vs `$queryRawUnsafe` vs `$executeRaw`.** `$queryRaw` (tagged template) turns every `${value}` into a bind parameter, so it is safe. `$queryRawUnsafe(sqlString, ...values)` takes a plain string; anything you concatenate into that string is **not** escaped, so only use it with `$1` placeholders and separate values. `$executeRaw` is the safe tagged-template form for statements that change data and returns the number of affected rows instead of rows.

> **Common mistake:** Writing `` prisma.$queryRaw(`SELECT ... WHERE city = '${city}'`) `` with **round brackets**. Those brackets make the backtick string a normal JavaScript template literal, which is built *before* Prisma sees it, so the value is pasted into the SQL. Prisma blocks the most obvious form of this in TypeScript, but `$queryRawUnsafe` and some workarounds do not. Use the tagged form, `` prisma.$queryRaw`...${city}...` ``, with no brackets.

### What cannot be a parameter

Parameters replace **values** only. Table names, column names, `ASC`/`DESC` and SQL keywords cannot be parameters. When the user chooses a sort column, map their input to a fixed list:

```typescript
// Safe dynamic ORDER BY: user input only selects from known-good SQL fragments
const SORTS = {
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  name: 'full_name ASC, id ASC',
} as const;

type SortKey = keyof typeof SORTS;

export async function listUsers(sort: string) {
  const orderBy = SORTS[(sort in SORTS ? sort : 'newest') as SortKey];
  const { rows } = await pool.query(
    `SELECT id, full_name, created_at FROM users ORDER BY ${orderBy} LIMIT 50`,
  );
  return rows;
}
```

For Prisma's raw queries, `Prisma.sql` and `Prisma.raw` let you compose fragments; `Prisma.raw` is not escaped, so use it only with values from a fixed list like `SORTS`.

> **Tip:** Defence in depth: also validate inputs at the API boundary (NestJS `ValidationPipe` with DTOs, Zod in Next.js, Pydantic in FastAPI), connect with a database role that has only the privileges the app needs (Chapter 29), and never show raw database error messages to users.

> **In one line:** Never build SQL by joining user input into strings; send values separately as parameters (`$1` in `pg`, `%s` in psycopg, `${}` in Prisma's tagged `$queryRaw`), and whitelist anything that must change the SQL text itself.

> **From the past:** In October 2015 attackers broke into the UK telecom company **TalkTalk** using SQL injection. The vulnerable pages were old web pages that TalkTalk had inherited when it bought another company, Tiscali, and they had not been kept up to date. The attackers took personal data of about 157,000 customers, including bank details for some of them. In 2016 the UK's Information Commissioner's Office fined TalkTalk £400,000, a record fine at the time, and said basic security measures would have prevented the attack. The lesson for you: injection is not only a risk in new code. Every old endpoint that still runs must use parameters too, so find and remove code nobody maintains.

## 28.21 Putting it all together: BloodBridge donor matching

Let us build the most important query in BloodBridge from the pieces of this chapter. When a hospital posts a request, the backend must find donors who:

1. have a blood group that can be given to the patient's group,
2. are marked available and whose account is not deleted,
3. have not donated in the last 90 days,
4. are within 10 km of the hospital,
5. have not already been notified about this request,

then notify the nearest five and return who was notified, all in one statement, so two servers handling the same request cannot notify the same donor twice.

### Step 1: a new donor joins

Fatima, referred by Maryam, signs up in Lahore near Mayo Hospital. A data-modifying CTE creates the user and the donor profile in one atomic statement:

```sql
WITH new_user AS (
  INSERT INTO users (email, full_name, phone, city, referred_by)
  VALUES ('fatima@example.com', 'Fatima Noor', '+923009999999', 'Lahore', 7)
  RETURNING id
)
INSERT INTO donors (user_id, blood_group, latitude, longitude)
SELECT id, 'O-', 31.5580, 74.3290 FROM new_user
RETURNING id, user_id, blood_group;
```

```text
 id | user_id | blood_group
----+---------+-------------
  6 |       9 | O-
```

### Step 2: the matching query, piece by piece

```sql
WITH request AS (                        -- 1. the request and the hospital's location
  SELECT id, blood_group,
         31.5717::numeric AS lat,         -- Mayo Hospital (in the real app these come
         74.3150::numeric AS lng          -- from a hospitals table or the request row)
  FROM blood_requests
  WHERE id = 1 AND status = 'open'
),
compatible (recipient, donor) AS (       -- 2. who can give to whom, as an inline table
  VALUES ('O-','O-'),
         ('O+','O+'), ('O+','O-'),
         ('A-','A-'), ('A-','O-'),
         ('A+','A+'), ('A+','A-'), ('A+','O+'), ('A+','O-'),
         ('B-','B-'), ('B-','O-'),
         ('B+','B+'), ('B+','B-'), ('B+','O+'), ('B+','O-'),
         ('AB-','AB-'), ('AB-','A-'), ('AB-','B-'), ('AB-','O-'),
         ('AB+','AB+'), ('AB+','AB-'), ('AB+','A+'), ('AB+','A-'),
         ('AB+','B+'), ('AB+','B-'), ('AB+','O+'), ('AB+','O-')
),
candidates AS (                          -- 3. eligible donors with their distance
  SELECT r.id AS request_id,
         d.id AS donor_id,
         d.user_id,
         u.full_name,
         d.blood_group,
         -- Haversine formula: great-circle distance in km (Earth radius 6371 km)
         6371 * 2 * asin(sqrt(
           power(sin(radians(d.latitude - r.lat) / 2), 2)
           + cos(radians(r.lat)) * cos(radians(d.latitude))
             * power(sin(radians(d.longitude - r.lng) / 2), 2)
         )) AS distance_km
  FROM request r
  JOIN compatible c ON c.recipient = r.blood_group
  JOIN donors d     ON d.blood_group = c.donor
  JOIN users u      ON u.id = d.user_id
  WHERE d.is_available
    AND u.deleted_at IS NULL
    AND (d.last_donated_at IS NULL OR d.last_donated_at <= current_date - 90)
    AND NOT EXISTS (                      -- 4. not already notified for this request
      SELECT 1 FROM notifications n
      WHERE n.request_id = r.id AND n.user_id = d.user_id
    )
)
SELECT donor_id, full_name, blood_group,
       round(distance_km::numeric, 1) AS km,
       RANK() OVER (ORDER BY distance_km) AS rank
FROM candidates
WHERE distance_km <= 10                   -- 5. within the radius
ORDER BY distance_km
LIMIT 5;
```

```text
 donor_id |  full_name  | blood_group | km  | rank
----------+-------------+-------------+-----+------
        6 | Fatima Noor | O-          | 2.0 |    1
```

Bilal (O+, 7 km) is compatible and in range but was already notified; Maryam (O-) is marked unavailable. Each rule is one readable line, and you can test each CTE on its own by changing the final `SELECT`.

### Step 3: notify in the same statement

Replace the final `SELECT` with an `INSERT ... SELECT ... RETURNING`:

```sql
-- (same WITH request, compatible, candidates as above)
INSERT INTO notifications (user_id, request_id, type, payload)
SELECT c.user_id, c.request_id, 'request_match',
       jsonb_build_object('distance_km', round(c.distance_km::numeric, 1))
FROM candidates c
WHERE c.distance_km <= 10
ORDER BY c.distance_km
LIMIT 5
RETURNING user_id, payload;
```

```text
 user_id |       payload
---------+----------------------
       9 | {"distance_km": 2.0}
```

Run it a second time and it inserts nothing, because the `NOT EXISTS` now finds Fatima's notification. The statement is **idempotent**: safe to retry after a timeout. To make the guarantee hold even under concurrent requests, add a unique constraint on `notifications (request_id, user_id)` and `ON CONFLICT DO NOTHING`.

### Step 4: call it from NestJS safely

```typescript
// src/requests/matching.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type Notified = { user_id: bigint; payload: { distance_km: number } };

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  async notifyNearbyDonors(requestId: number, lat: number, lng: number, radiusKm = 10) {
    // Every ${...} below is sent as a bind parameter, never pasted into the SQL
    const rows = await this.prisma.$queryRaw<Notified[]>`
      WITH request AS (
        SELECT id, blood_group, ${lat}::numeric AS lat, ${lng}::numeric AS lng
        FROM bloodbridge.blood_requests
        WHERE id = ${requestId} AND status = 'open'
      ),
      compatible (recipient, donor) AS (
        SELECT * FROM bloodbridge.blood_compatibility      -- the VALUES list as a table
      ),
      candidates AS (
        SELECT r.id AS request_id, d.user_id,
               6371 * 2 * asin(sqrt(
                 power(sin(radians(d.latitude - r.lat) / 2), 2)
                 + cos(radians(r.lat)) * cos(radians(d.latitude))
                   * power(sin(radians(d.longitude - r.lng) / 2), 2)
               )) AS distance_km
        FROM request r
        JOIN compatible c ON c.recipient = r.blood_group
        JOIN bloodbridge.donors d ON d.blood_group = c.donor
        JOIN bloodbridge.users  u ON u.id = d.user_id
        WHERE d.is_available
          AND u.deleted_at IS NULL
          AND (d.last_donated_at IS NULL OR d.last_donated_at <= current_date - 90)
          AND NOT EXISTS (
            SELECT 1 FROM bloodbridge.notifications n
            WHERE n.request_id = r.id AND n.user_id = d.user_id
          )
      )
      INSERT INTO bloodbridge.notifications (user_id, request_id, type, payload)
      SELECT c.user_id, c.request_id, 'request_match',
             jsonb_build_object('distance_km', round(c.distance_km::numeric, 1))
      FROM candidates c
      WHERE c.distance_km <= ${radiusKm}
      ORDER BY c.distance_km
      LIMIT 5
      RETURNING user_id, payload
    `;

    // bigint -> number for JSON; then hand the user IDs to the FCM push service
    return rows.map((r) => ({ userId: Number(r.user_id), ...r.payload }));
  }
}
```

The compatibility list moved into a small `blood_compatibility (recipient, donor)` table, created once in a migration, so the rule lives in one place. The flow across the layers:

```text
 Flutter app            NestJS API                  PostgreSQL
 ───────────            ──────────                  ──────────
 POST /requests  ─────> RequestsController
                        │ validates DTO
                        ▼
                        MatchingService
                        │ $queryRaw (parameters)
                        ▼
                        one SQL statement  ───────> CTEs: request, compatible,
                                                    candidates; INSERT ...
                                                    RETURNING user_id
                        ◄─────────────────────────  notified rows
                        │
                        ▼
                        FCM push to each user ────> donors' phones
 ◄───────────────────── 201 Created {notified: 1}
```

### Step 5: a dashboard query for the admin

One more query uses aggregates, `FILTER`, a window function and a time zone together: per city, this month's requests, how many are critical, and each city's share of all open units.

```sql
SELECT r.city,
       count(*)                                          AS requests,
       count(*) FILTER (WHERE r.urgency = 'critical')    AS critical,
       sum(r.units_needed) FILTER (WHERE r.status = 'open') AS open_units,
       round(100.0 * sum(r.units_needed) FILTER (WHERE r.status = 'open')
             / NULLIF(sum(sum(r.units_needed) FILTER (WHERE r.status = 'open')) OVER (), 0),
             1)                                          AS pct_of_open_units
FROM blood_requests r
WHERE r.created_at >= date_trunc('month', now() AT TIME ZONE 'Asia/Karachi')
                        AT TIME ZONE 'Asia/Karachi'      -- start of this month in Pakistan
GROUP BY r.city
ORDER BY open_units DESC NULLS LAST;
```

`sum(sum(...)) OVER ()` is a window function over an aggregate: the inner `sum` totals each city (step 3 of the logical order), and the outer windowed `sum` adds those totals across all cities (step 5). The double `AT TIME ZONE` converts "now" to Pakistan wall-clock time, truncates it to the first of the month, and converts that local midnight back into a real moment.

> **Real-world example:** This is close to how a production BloodBridge would work before moving to PostGIS. In Chapter 29 (PostgreSQL in Production, and MySQL), the Haversine maths is replaced by a PostGIS `geography` column, `ST_DWithin` and a GiST index, which turns "scan every donor and compute the distance" into an index lookup that stays fast with millions of donors.

> **In one line:** CTEs split a complex rule into named steps, `NOT EXISTS` and `RETURNING` make the write idempotent and informative, and Prisma's tagged `$queryRaw` runs it from NestJS with every value safely parameterised.

## SQL cheat sheet

| Goal | SQL or psql |
|---|---|
| Connect | `psql -h localhost -U willaye -d bloodbridge` |
| List databases / tables / describe | `\l` · `\dt` · `\d donors` |
| Wide rows readable | `\x auto` |
| Run a file, stop on error | `psql -v ON_ERROR_STOP=1 -f schema.sql` |
| Insert and get the ID | `INSERT ... RETURNING id` |
| Upsert | `INSERT ... ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col` |
| Safe change | `BEGIN;` ... check ... `COMMIT;` or `ROLLBACK;` |
| Missing values | `WHERE col IS NULL` · `COALESCE(col, 'default')` |
| Case-insensitive search | `WHERE name ILIKE '%khan%'` |
| Fast deep pagination | `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20` |
| Count per group | `SELECT city, count(*) FROM users GROUP BY city` |
| Filter groups | `... GROUP BY city HAVING count(*) > 1` |
| Conditional count | `count(*) FILTER (WHERE role = 'donor')` |
| Optional related rows | `LEFT JOIN donors d ON d.user_id = u.id` |
| Rows with no match | `WHERE NOT EXISTS (SELECT 1 FROM ... WHERE ...)` |
| Name steps | `WITH a AS (...), b AS (...) SELECT ...` |
| Walk a tree | `WITH RECURSIVE t AS (anchor UNION ALL step) SELECT ...` |
| Top N per group | `ROW_NUMBER() OVER (PARTITION BY g ORDER BY x DESC)` then `WHERE rn <= N` |
| Previous row | `LAG(col) OVER (PARTITION BY g ORDER BY t)` |
| Running total | `sum(x) OVER (ORDER BY t, id)` |
| Stack results | `UNION ALL` (keep duplicates) · `UNION` (remove) |
| If/else | `CASE WHEN ... THEN ... ELSE ... END` |
| Month buckets | `date_trunc('month', ts AT TIME ZONE 'Asia/Karachi')` |
| JSON field as text | `metadata ->> 'ward'` |
| JSON contains | `metadata @> '{"ward": "ICU"}'` |
| Reusable query | `CREATE VIEW v AS SELECT ...` |
| Cached report | `CREATE MATERIALIZED VIEW mv AS ...` · `REFRESH MATERIALIZED VIEW CONCURRENTLY mv` |
| Parameter in `pg` / psycopg / Prisma | `$1` · `%s` · `` $queryRaw`... ${value}` `` |

## Chapter summary

- **SQL** is a declarative language: you describe the result and the **query planner** chooses the steps. **PostgreSQL** is the open-source database server that runs it, with extras such as `RETURNING`, `ILIKE`, `DISTINCT ON` and `jsonb`.
- Install PostgreSQL with `apt`, Homebrew, the Windows installer or Docker; connect with `psql` or a connection string `postgresql://user:password@host:port/database`, and keep that string in `.env`.
- `psql` meta-commands (`\l`, `\c`, `\dt`, `\d`, `\x`, `\i`, `\timing`, `\copy`) explore and format; SQL statements end with `;`.
- **DDL** (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`) shapes tables and schemas. Prefer identity columns, `text`, `timestamptz` and `jsonb`. Treat every `ALTER` on a live table as a migration.
- **DML**: `INSERT ... RETURNING` gives back new rows; `ON CONFLICT` makes upserts atomic; `UPDATE ... FROM` and `DELETE ... USING` use other tables; always write the `WHERE` first and use `BEGIN`/`ROLLBACK` for risky changes.
- `SELECT` filters with `WHERE`; `NULL` needs `IS NULL`, `COALESCE` and `IS DISTINCT FROM`; order is undefined without `ORDER BY`; keyset pagination beats `OFFSET` for deep and live lists.
- **Aggregates** collapse rows; `GROUP BY` does it per group; `FILTER` makes aggregates conditional; `HAVING` filters groups after grouping, `WHERE` filters rows before.
- **Joins**: inner keeps matches, left keeps all left rows, full keeps everything, cross pairs everything; conditions on the right table of a left join belong in `ON`.
- **Subqueries** can be scalar, lists, derived tables or correlated; use `EXISTS`/`NOT EXISTS`, avoid `NOT IN` with nullable columns, and use `LATERAL` for top N per row.
- **CTEs** name the steps of a query and can modify data; **recursive CTEs** walk trees such as referral chains and category hierarchies.
- **Window functions** (`ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, running `sum`) compute over related rows without collapsing them.
- `UNION`, `INTERSECT` and `EXCEPT` stack, overlap and subtract results; `CASE` is an if/else expression.
- Store moments as **`timestamptz`** and days as `date`; use `interval`, `date_trunc`, `generate_series` and `AT TIME ZONE` with full zone names.
- **`jsonb`** stores flexible data, read with `->`/`->>`, filtered with `@>` and `?`, built with `jsonb_build_object`/`jsonb_agg`, indexed with GIN. Real columns are still better for fields you filter or join on.
- **Views** save queries; **materialized views** save results until refreshed.
- The **logical order** is FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, DISTINCT, ORDER BY, LIMIT, which explains alias and aggregate errors.
- Prevent **SQL injection** with parameters: `$1` in `pg`, `%s` passed separately in psycopg, tagged `$queryRaw` in Prisma; whitelist anything that changes the SQL text.

## Key terms

| Term | Simple meaning |
|---|---|
| SQL | The standard language for querying and changing relational databases |
| Declarative | Describing the result you want, not the steps to get it |
| Query planner | The part of the database that decides how to run a query |
| Dialect | One database's version of SQL, with its own extras |
| Role | PostgreSQL's name for a user or group that can log in or own objects |
| Connection string | A URL holding user, password, host, port and database name |
| psql | PostgreSQL's command-line client |
| Meta-command | A `psql` backslash command such as `\dt`, handled by the client |
| Schema | A named namespace inside a database that holds tables |
| search_path | The list of schemas searched for unqualified table names |
| DDL / DML | Statements that change structure / statements that change rows |
| Identity column | An auto-numbered column backed by a sequence (standard SQL) |
| RETURNING | A clause that returns the rows an INSERT, UPDATE or DELETE affected |
| Upsert | Insert a row, or update it if it already exists |
| EXCLUDED | In `ON CONFLICT DO UPDATE`, the row you tried to insert |
| Transaction | A group of statements that succeed or fail together |
| NULL | A missing or unknown value |
| Three-valued logic | Conditions can be true, false or unknown (NULL) |
| Keyset pagination | Paging by "rows after this sort key" instead of skipping rows |
| Aggregate function | A function that turns many rows into one value |
| FILTER | Restricts an aggregate to rows that match a condition |
| HAVING | A filter on groups, applied after GROUP BY |
| Join | Combining rows from two tables on a condition |
| Anti-join | Finding rows in one table with no match in another |
| Self join | Joining a table to itself |
| Cartesian product | Every row of one table paired with every row of another |
| Subquery | A query nested inside another statement |
| Correlated subquery | A subquery that uses columns from the outer query |
| LATERAL | Lets a subquery in FROM use columns from tables before it |
| CTE | A named temporary result defined with `WITH` |
| Recursive CTE | A CTE that refers to itself to walk trees or sequences |
| Window function | A function computed over related rows while keeping every row |
| Partition (window) | The group of rows a window function works within |
| Frame | Which rows around the current row a window function includes |
| Set operation | UNION, INTERSECT or EXCEPT on two query results |
| timestamptz | A timestamp that represents an exact moment (stored as UTC) |
| interval | A length of time, such as `90 days` |
| jsonb | PostgreSQL's binary, indexable JSON type |
| GIN index | An index type that speeds up searches inside jsonb, arrays and text |
| View | A stored, named query |
| Materialized view | A stored query result that is refreshed on demand |
| Logical query order | The order in which SQL clauses are conceptually evaluated |
| SQL injection | An attack that turns user input into SQL code |
| Parameterised query | SQL sent with placeholders and separate values |
| Idempotent | Safe to run more than once with the same result |

## Exercises

All exercises use the BloodBridge practice database from section 28.4. Save each answer in `queries/` and reload the database with `schema.sql` and `seed.sql` whenever you need a clean start.

1. Install PostgreSQL (or start it with Docker), create a `bloodbridge` database, load `schema.sql` and `seed.sql` with `ON_ERROR_STOP`, then use `\dt`, `\d blood_requests` and `\x` to explore. Write down every constraint on `blood_requests`.
2. Write a query that lists every user's name, city and phone, showing `not given` when the phone is missing, sorted by city and then name.
3. Insert a new requester and, in the same statement, return their `id` and `created_at`. Then insert the same email again using `ON CONFLICT` so that their city is updated instead of raising an error.
4. Inside a transaction, mark donor 3 as unavailable, check the result with a `SELECT`, then roll back and prove the change is gone.
5. Find all users whose email does **not** end in `@example.com` or whose name contains "a" in any case. Then find donors with blood groups O+ or O- using `IN`.
6. Count donors per blood group, and show only the groups with at least one donor who has never donated. (Hint: `count(*) FILTER (WHERE last_donated_at IS NULL)` and `HAVING`.)
7. List every blood request with the requester's name and the number of notifications sent for it, including requests with zero notifications.
8. Find users who have never received a notification, once with `LEFT JOIN ... IS NULL` and once with `NOT EXISTS`. Then explain, with a test, why `NOT IN (SELECT referred_by FROM users)` returns no rows.
9. Write keyset pagination for open and fulfilled requests ordered by `created_at DESC, id DESC`, two rows per page. Show the query for page 1 and the query for page 2 using the cursor from page 1.
10. Using a recursive CTE, list everyone in Bilal's referral network (the people he referred, and the people they referred), with their depth. Add a depth limit of 10.
11. Using window functions, show every donation with the donor's name, the donation number for that donor (1st, 2nd, ...), the number of days since that donor's previous donation, and the running total of units across all donations by date.
12. Write a monthly report for 2026 that shows every month (including empty ones), the number of donations and the units donated, using `generate_series`, `date_trunc` and `Asia/Karachi` local time.
13. Find all requests whose `metadata` has a `tags` array containing `recurring`, return their tags as separate rows, and add `"verified": true` to their metadata. Then build one JSON object per requester with a nested array of their requests using `jsonb_agg`.
14. Create a view `open_request_summary` (request, hospital, city, units needed, hours until `needed_by`, number of notified donors). Then write a NestJS or plain Node `pg` function that reads from it filtered by city using a parameter, and prove that passing `Lahore' OR '1'='1` returns no rows.

## Interview questions

> **Interview:** What is the difference between `WHERE` and `HAVING`?

`WHERE` filters individual rows before they are grouped, so it cannot reference aggregate functions. `HAVING` filters groups after `GROUP BY` has formed them, so it can use aggregates such as `count(*) > 5`. Conditions that do not need aggregates should go in `WHERE`, because removing rows early means less data to group. For example, "cities with more than ten donors who donated this year" puts the date condition in `WHERE` and the count condition in `HAVING`.

> **Interview:** Explain the different types of joins.

An inner join returns only pairs of rows that satisfy the join condition. A left outer join returns every row from the left table, with the right table's columns set to NULL when no match exists; a right join does the same for the right table. A full outer join returns all rows from both sides, filling NULLs where either side has no match. A cross join returns the Cartesian product of both tables. A self join is any join of a table with itself using aliases, used for hierarchies like referrals or managers. I also mention that a condition on the right table of a left join belongs in `ON`, because putting it in `WHERE` turns the join into an inner join.

> **Interview:** How does NULL behave in SQL, and what is the `NOT IN` problem?

NULL represents an unknown value, and SQL uses three-valued logic: any comparison with NULL, including `NULL = NULL`, is unknown rather than true, and `WHERE` keeps only rows where the condition is true. That is why you test with `IS NULL`. Aggregates ignore NULLs, except `count(*)`, and `sum` over zero rows returns NULL, so it is wrapped in `COALESCE`. The `NOT IN` problem follows from this: `x NOT IN (1, 2, NULL)` expands to `x <> 1 AND x <> 2 AND x <> NULL`, and the last part is unknown, so no row ever qualifies. `NOT EXISTS` does not have this issue and is the safer way to write an anti-join.

> **Interview:** What are window functions, and how do `ROW_NUMBER`, `RANK` and `DENSE_RANK` differ?

Window functions compute a value across a set of rows related to the current row, defined by `OVER (PARTITION BY ... ORDER BY ...)`, without collapsing the rows like `GROUP BY` does. They power rankings, running totals, moving averages and comparisons with previous rows via `LAG` and `LEAD`. With ties, `ROW_NUMBER` assigns unique consecutive numbers (1, 2, 3), `RANK` gives tied rows the same rank and leaves gaps (1, 1, 3), and `DENSE_RANK` gives the same rank without gaps (1, 1, 2). For "top N per group", I compute `ROW_NUMBER` partitioned by the group in a CTE and filter `rn <= N` in the outer query, because window functions cannot appear in `WHERE`.

> **Interview:** What is the logical order of execution of a SELECT statement?

Logically, the database evaluates `FROM` and joins first, then `WHERE`, then `GROUP BY`, then `HAVING`, then window functions, then the `SELECT` list, then `DISTINCT`, then `ORDER BY`, and finally `LIMIT` and `OFFSET`. This explains why a column alias defined in `SELECT` cannot be used in `WHERE` but can be used in `ORDER BY`, why aggregates must be filtered in `HAVING`, and why window function results must be filtered in an outer query. The physical execution plan may differ, as long as it produces the same result.

> **Interview:** What is a CTE, and when would you use a recursive one?

A common table expression is a named subquery defined with `WITH` that exists for the duration of one statement. It makes complex queries readable by splitting them into steps, lets you reference the same intermediate result more than once, and in PostgreSQL can contain `INSERT`, `UPDATE` or `DELETE ... RETURNING` to chain changes atomically. A recursive CTE has an anchor query and a recursive query joined by `UNION ALL`; the recursive part runs repeatedly on the previous step's rows until no new rows appear. I use it for hierarchies of unknown depth, such as category trees, organisation charts, threaded comments or referral chains, and I guard against cycles with a depth limit or the `CYCLE` clause.

> **Interview:** Why is OFFSET pagination slow, and what is the alternative?

With `LIMIT 20 OFFSET 100000`, the database must still produce and discard the first 100,000 rows in sort order, so each deeper page costs more. Results also shift when rows are inserted or deleted between requests, causing duplicates or skipped items. Keyset (cursor) pagination instead remembers the sort key of the last row returned, for example `(created_at, id)`, and asks for rows after it with `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20`. With a matching composite index, every page is an index seek, so performance is constant and the list is stable. The trade-off is that you cannot jump directly to an arbitrary page number.

> **Interview:** What is SQL injection and how do you prevent it?

SQL injection happens when user input is concatenated into an SQL string, so specially crafted input such as `' OR '1'='1` changes the structure of the query, letting an attacker read, modify or delete data. The main defence is parameterised queries: the SQL text with placeholders and the values are sent separately, so the server parses the statement before the values are bound and the values can never become code. In Node's `pg` that is `pool.query('... WHERE city = $1', [city])`, in psycopg it is `cur.execute('... %s', (city,))`, and in Prisma it is the tagged template `$queryRaw`, never `$queryRawUnsafe` with concatenated input. Identifiers such as sort columns cannot be parameters, so they must be chosen from a whitelist. Input validation, least-privilege database roles and hiding raw error messages add further layers.

> **Interview:** What is the difference between `timestamp` and `timestamptz` in PostgreSQL?

`timestamp without time zone` stores a date and wall-clock time with no zone information, so the same value means different moments in different places. `timestamptz` converts the input to UTC using its offset or the session time zone, stores that absolute moment, and converts it to the session's time zone on output; it does not store the original zone. For events such as `created_at`, deadlines and logs, `timestamptz` is correct because it represents a real point in time. I keep servers in UTC, use full zone names like `Asia/Karachi` for conversions, and format times for users in the client.

> **Interview:** When would you use a view versus a materialized view?

A view is a stored query that runs every time it is selected from, so it is always current; I use it to encapsulate business rules, such as "eligible donors", or to expose a restricted set of columns to a reporting role. A materialized view stores the query's result physically, so reads are fast, but the data is only as fresh as the last `REFRESH MATERIALIZED VIEW`. I use it for expensive aggregations like dashboard statistics where data a few minutes old is acceptable, add a unique index so I can refresh with `CONCURRENTLY` without blocking readers, and schedule the refresh with a cron job.
