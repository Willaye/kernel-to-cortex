# Chapter 54: Revision Notes: Databases

These notes are a fast review of everything you need to know about databases for interviews and day-to-day work: schema design and normalisation, keys and constraints, transactions and isolation levels, locking, indexes and query plans, PostgreSQL internals and production habits, MySQL differences, MongoDB, Redis, distributed trade-offs and how to choose a database. They do not teach from zero. Each section gives you the key facts, a short example and a pointer to the full explanation. For detail, read Chapter 27 (Database Fundamentals and Design), Chapter 29 (PostgreSQL in Production, and MySQL), Chapter 30 (MongoDB), Chapter 46 (Modern Databases I, for Redis) and Chapter 47 (Modern Databases II, for the decision guide). SQL syntax itself has its own notes in Chapter 53 (Revision Notes: SQL).

**What you will learn in this chapter**

- How to design tables, pick keys and normalise to 3NF, and when to denormalise
- ACID, the four isolation levels, the anomalies each one allows, and how to stop lost updates
- How B-tree indexes work, which index type fits which query, and how to read `EXPLAIN`
- PostgreSQL internals (WAL, MVCC, VACUUM) and production habits (pooling, backups, replicas)
- The main ways MySQL differs from PostgreSQL
- MongoDB documents, embedding vs referencing, indexes, aggregation and transactions
- Redis data types, expiry, persistence and common patterns
- CAP, replication, and a short method for choosing a database

## 54.1 Kinds of databases at a glance

- A **DBMS** (database management system) stores data safely, lets many users read and write at once, and recovers after a crash. Plain files do none of this for you.
- **Relational** databases (PostgreSQL, MySQL) store rows in tables with a fixed schema and join them with SQL.
- **NoSQL** is a group name for non-relational stores: document (MongoDB), key-value (Redis), wide-column (Cassandra), graph (Neo4j).
- Specialised stores answer one kind of question very well: search (Elasticsearch), analytics (ClickHouse), time-series (TimescaleDB), vectors (pgvector, Qdrant).
- **OLTP** (online transaction processing) means many small reads and writes; **OLAP** (online analytical processing) means few large scans and aggregates.

| Family | Data shape | Example | Typical job |
|---|---|---|---|
| Relational | Tables, rows, joins | PostgreSQL, MySQL | Orders, users, money |
| Document | JSON-like documents | MongoDB, Firestore | Flexible records, content |
| Key-value | Key to value | Redis, DynamoDB | Cache, sessions, counters |
| Wide-column | Partition key to many columns | Cassandra, ScyllaDB | Huge write volumes, chat logs |
| Graph | Nodes and edges | Neo4j | Recommendations, fraud rings |
| Search | Inverted index | Elasticsearch, OpenSearch | Text search, facets |
| Columnar | Columns stored together | ClickHouse, DuckDB | Dashboards, reports |
| Vector | Embeddings | pgvector, Qdrant | Semantic search, RAG |

> **Remember:** OLTP asks "show this one order now" and OLAP asks "add up two years of orders". Most apps start with one relational OLTP database and add others only for a measured need.

Full detail: Chapter 27, section 27.3, and Chapter 27, section 27.14.

## 54.2 Keys and relationships

- A **primary key** uniquely identifies a row. It must be unique and never null.
- A **surrogate key** is a generated id with no business meaning (`bigint` identity or UUID). A **natural key** comes from the data (a CNIC number, an ISBN). Prefer surrogate keys and put a `UNIQUE` constraint on the natural key.
- A **foreign key** points to the primary key of another table, so the database refuses orphan rows.
- **One-to-many**: put the foreign key on the "many" side. **Many-to-many**: add a **join table** with two foreign keys. **One-to-one**: a foreign key with `UNIQUE`.
- **UUID vs serial:** sequential ids are small and fast but guessable; random UUIDv4 values spread writes across the index. **UUIDv7** is time-ordered, so it keeps index inserts local.

```sql
CREATE TABLE students (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  roll_no text NOT NULL UNIQUE                     -- natural key kept unique
);
CREATE TABLE courses (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code  text NOT NULL UNIQUE
);
-- Many-to-many: one row per enrolment
CREATE TABLE enrolments (
  student_id bigint NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id  bigint NOT NULL REFERENCES courses(id)  ON DELETE RESTRICT,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, course_id)              -- composite key stops duplicates
);
```

> **Difference:** **Primary key vs unique constraint.** Both reject duplicates and both create an index. A table has only one primary key, and it can never be null. It can have many unique constraints, and in PostgreSQL a unique column may hold several nulls unless you declare it `NULLS NOT DISTINCT` (PostgreSQL 15 and later).

> **Real-world example:** A university LMS could store `students`, `courses` and `enrolments` exactly as above. The composite primary key on `enrolments` stops a student being enrolled twice in the same course, even if two clicks reach the API at the same moment. `ON DELETE RESTRICT` on the course stops an admin deleting a course that still has students.

> **Remember:** Put the foreign key on the "many" side, use a join table for many-to-many, and add your own index on every foreign key column you join or filter on.

Full detail: Chapter 27, section 27.5, and Chapter 27, section 27.6.

## 54.3 Normalisation

- **Normalisation** splits data into tables so each fact is stored once. It removes **update anomalies** (change a fact in one place but not another), **insert anomalies** and **delete anomalies**.
- **1NF**: every column holds one value; no lists in a cell and no repeating column groups (`phone1`, `phone2`).
- **2NF**: 1NF, and no column depends on only **part** of a composite key.
- **3NF**: 2NF, and no non-key column depends on another non-key column (no **transitive dependency**).
- **BCNF**: every column that decides another column (every **determinant**) is a candidate key. Most 3NF designs are already BCNF.

A hospital table before normalisation:

```text
appointments(appt_id, patient_cnic, patient_name, doctor_id,
             doctor_name, department, slot)

patient_name depends on patient_cnic        -> move to patients
doctor_name, department depend on doctor_id -> move to doctors
```

After normalisation to 3NF:

```sql
CREATE TABLE patients (cnic text PRIMARY KEY, name text NOT NULL);
CREATE TABLE doctors  (id bigint PRIMARY KEY, name text NOT NULL, department text NOT NULL);
CREATE TABLE appointments (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_cnic text   NOT NULL REFERENCES patients(cnic),
  doctor_id    bigint NOT NULL REFERENCES doctors(id),
  slot         timestamptz NOT NULL,
  UNIQUE (doctor_id, slot)                         -- one patient per doctor per slot
);
```

- **Denormalise** only for a measured read problem: a cached `order_total`, a `comment_count`, a materialised view. Keep the normalised data as the source of truth and update the copy in the same transaction or with a trigger.

> **Remember:** A short way to recall 1NF to 3NF: every non-key column must depend on "the key (1NF), the whole key (2NF), and nothing but the key (3NF)".

> **Real-world example:** A hospital system that stored the doctor's department on every appointment row would need to update thousands of rows when a doctor moves from cardiology to the emergency ward, and a missed row would show a patient the wrong department. In 3NF the department lives once in `doctors`, so one update fixes every appointment.

> **In one line:** Normalise so each fact lives in one place, then denormalise a copy only when you have measured a slow read.

Full detail: Chapter 27, section 27.8, and Chapter 27, section 27.9.

## 54.4 Data types and constraints

- Pick the smallest type that is always correct: `integer` or `bigint` for counts, `numeric(12,2)` for money, never `float` for money.
- Use `timestamptz` for moments in time. It stores an absolute instant and converts to the session time zone on output.
- Use `text` with a `CHECK` or a lookup table instead of free strings for statuses.
- Constraints let the database refuse bad data from any client: `NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`, `FOREIGN KEY` and, in PostgreSQL, `EXCLUDE`.
- Foreign key actions: `CASCADE` deletes children, `SET NULL` clears the link, `RESTRICT` / `NO ACTION` refuse the delete.

```sql
CREATE TABLE wallet_transfers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_id    bigint NOT NULL REFERENCES wallets(id),
  to_id      bigint NOT NULL REFERENCES wallets(id),
  amount     numeric(12,2) NOT NULL CHECK (amount > 0),   -- no zero or negative transfers
  status     text NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'done', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_id <> to_id)                                -- table-level rule
);
```

> **Common mistake:** Validating only in the API. A second service, a migration script or a hurried manual `UPDATE` will skip your NestJS DTO checks. Keep validation in the API for friendly error messages, and also put the hard rules in the database as constraints, because the database is the last line every write must cross.

> **Difference:** **Soft delete vs hard delete.** A hard delete removes the row. A soft delete sets `deleted_at` and every query must filter `WHERE deleted_at IS NULL`. Soft deletes keep history and allow undo, but they complicate unique constraints (use a partial unique index) and may conflict with privacy laws that require real deletion.

Full detail: Chapter 27, section 27.10, Chapter 27, section 27.11, and Chapter 27, section 27.16.

## 54.5 Transactions and ACID

- A **transaction** groups statements so they all succeed or all fail. Start with `BEGIN`, end with `COMMIT` or `ROLLBACK`.
- **Atomicity**: all or nothing. **Consistency**: constraints hold before and after. **Isolation**: concurrent transactions do not see each other's half-done work. **Durability**: once committed, the change survives a crash (thanks to the write-ahead log).
- Outside `BEGIN`, PostgreSQL runs each statement in its own transaction (**autocommit**).
- **Savepoints** roll back part of a transaction. PostgreSQL also supports **transactional DDL**, so a failed migration leaves no half-applied schema.
- Keep transactions short. Never wait for an HTTP call or a user inside one, because its locks block other requests.

```typescript
// transfer.ts  npm install pg
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function transfer(fromId: number, toId: number, amount: string) {
  const client = await pool.connect();          // one connection for the whole transaction
  try {
    await client.query("BEGIN");
    const debit = await client.query(
      "UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
      [amount, fromId],
    );
    if (debit.rowCount !== 1) throw new Error("Insufficient balance");
    await client.query("UPDATE wallets SET balance = balance + $1 WHERE id = $2", [amount, toId]);
    await client.query("COMMIT");               // both updates become visible together
  } catch (err) {
    await client.query("ROLLBACK");             // undo the debit if anything failed
    throw err;
  } finally {
    client.release();                           // give the connection back to the pool
  }
}
```

> **Common mistake:** Running `BEGIN` and `COMMIT` through `pool.query()`. Each call may use a different connection from the pool, so the statements are not in the same transaction at all. Take one client with `pool.connect()`, or use your ORM's transaction helper such as Prisma's `$transaction`.

> **From the past:** In March 2014 the cryptocurrency exchange **Poloniex** lost about 12 percent of the bitcoin it held. An attacker sent many withdrawal requests at the same moment. The code checked the balance and then deducted it in separate steps, so several requests passed the check before any deduction landed, and the balance went negative. The lesson is to make the check and the change one atomic step, such as `UPDATE ... WHERE balance >= amount`.

> **Real-world example:** A payments app like JazzCash or Easypaisa could run every wallet transfer as the transaction above, and also insert two rows into a `ledger_entries` table (one debit, one credit) in the same transaction. Balances can then be checked against the ledger at any time. If the server crashes between the two updates, atomicity means neither one happened.

Full detail: Chapter 27, section 27.12, and Chapter 29, section 29.6.

## 54.6 Isolation levels and anomalies

- An **anomaly** is a wrong result caused by transactions running at the same time.
- **Dirty read**: you see another transaction's uncommitted change. **Non-repeatable read**: the same row reads differently twice. **Phantom**: the same `WHERE` returns a different set of rows.
- **Lost update**: two read-modify-write cycles overlap and one write is lost. **Write skew**: two transactions read overlapping data and write different rows, breaking a rule that covers both.
- Defaults: PostgreSQL uses **read committed**; MySQL InnoDB uses **repeatable read**; CockroachDB uses **serializable**.
- At `SERIALIZABLE` (and at repeatable read in PostgreSQL for conflicting updates), the database may abort a transaction with SQLSTATE `40001`. Your code must **retry** it.

| Level | Dirty read | Non-repeatable | Phantom | Lost update | Write skew |
|---|---|---|---|---|---|
| Read uncommitted | Possible (not in PG) | Possible | Possible | Possible | Possible |
| Read committed | No | Possible | Possible | Possible | Possible |
| Repeatable read (PG) | No | No | No | Error | Possible |
| Serializable | No | No | No | Error | Error |

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
-- Rule: at least one doctor must stay on call.
SELECT count(*) FROM on_call WHERE shift_id = 9 AND active;     -- sees 2
UPDATE on_call SET active = false WHERE shift_id = 9 AND doctor_id = 4;
COMMIT;  -- if another doctor did the same at the same time, one COMMIT fails with 40001
```

> **Difference:** **Repeatable read vs serializable in PostgreSQL.** Repeatable read gives each transaction one snapshot, so reads never change and phantoms cannot appear, but write skew can still break a rule. Serializable adds tracking of read and write dependencies and aborts one transaction whenever the result could not have come from running them one after another.

> **From the past:** In 2017 **Todd Warszawski** and **Peter Bailis** of Stanford presented a paper called "ACIDRain" at the SIGMOD database conference. They studied popular open-source e-commerce apps and found many concurrency bugs that attackers could trigger by sending requests in parallel, for example spending one gift card balance several times. Many apps relied on weak default isolation or did not use transactions correctly. The lesson: a database's default level is a performance choice, not a promise that your business rules are safe.

> **In one line:** Isolation levels trade speed for safety, so know your database's default and pick a stronger level, a lock or an atomic update when a rule spans several rows.

> **Remember:** Any code that runs at `SERIALIZABLE` or `REPEATABLE READ` must catch SQLSTATE `40001` and run the whole transaction again, usually with a small random delay and a retry limit.

Full detail: Chapter 29, section 29.6.

## 54.7 Locking and deadlocks

- Writers lock the rows they change until commit. In PostgreSQL, readers never block writers and writers never block readers, thanks to MVCC.
- `SELECT ... FOR UPDATE` locks the rows you read, so others must wait before changing them. `FOR SHARE` allows other readers to lock but blocks writers.
- `FOR UPDATE SKIP LOCKED` skips rows others have locked. It turns a table into a safe job queue.
- A **deadlock** happens when two transactions each hold a lock the other needs. PostgreSQL detects it and aborts one. Prevent it by locking rows in the same order everywhere (for example by ascending id).
- **Optimistic locking** uses a `version` column: `UPDATE ... SET version = version + 1 WHERE id = $1 AND version = $2`. Zero rows updated means someone else changed it first.

```sql
-- A worker claims one pending notification without blocking other workers.
BEGIN;
SELECT id, payload FROM notifications
WHERE status = 'pending'
ORDER BY created_at
LIMIT 1
FOR UPDATE SKIP LOCKED;
UPDATE notifications SET status = 'sending' WHERE id = 123;  -- the id returned above
COMMIT;
```

| Fix for lost updates | How it works | Best when |
|---|---|---|
| Atomic update | `SET qty = qty - 1 WHERE qty > 0` | Simple arithmetic |
| Pessimistic lock | `SELECT ... FOR UPDATE` then update | Complex logic, high contention |
| Optimistic lock | `version` column check | Low contention, long user edits |
| Serializable + retry | Database aborts conflicts | Rules across many rows |

> **Real-world example:** An online store like Daraz could run a flash sale with 100 phones in stock. Using `UPDATE stock SET qty = qty - 1 WHERE product_id = $1 AND qty > 0 RETURNING qty` lets thousands of buyers race safely, because each update locks the row and sees the newest value. When zero rows come back, the phone is sold out and the API answers straight away.

> **Common mistake:** Reading a value with a plain `SELECT`, deciding in application code, and then writing it back. Under read committed another request can change the row in between. Lock the row with `FOR UPDATE` or move the decision into the `UPDATE ... WHERE` itself.

Full detail: Chapter 29, section 29.7.

## 54.8 How indexes work

- An **index** is a separate sorted structure that points to table rows, like the index at the back of a book.
- The default index is a **B-tree**: a shallow, balanced tree. Finding one key among millions takes only a few page reads, so lookup is O(log n).
- A B-tree helps `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, `IN` and prefix `LIKE 'abc%'`. It does not help `LIKE '%abc'`.
- Every index costs disk space and slows every `INSERT`, `UPDATE` and `DELETE` on the table.
- PostgreSQL indexes primary keys and unique constraints for you, but **not** foreign key columns. Add those yourself if you join or delete on them.

```sql
-- Find a donor by phone: index turns a full scan into a few page reads.
CREATE INDEX idx_donors_phone ON donors (phone);

-- On a busy production table, build without blocking writes.
CREATE INDEX CONCURRENTLY idx_requests_hospital ON blood_requests (hospital_id);
```

> **Common mistake:** Wrapping an indexed column in a function. `WHERE lower(email) = 'sara@x.com'` cannot use a plain index on `email`, and neither can `WHERE created_at::date = '2026-01-01'`. Either create an expression index on `lower(email)`, or rewrite the second query as a range: `created_at >= '2026-01-01' AND created_at < '2026-01-02'`.

Full detail: Chapter 29, section 29.3, and Chapter 6 (Data Structures) for B-trees.

## 54.9 Index types and composite order

- **Composite** indexes follow the **leftmost prefix rule**: an index on `(a, b, c)` helps queries on `a`, `a, b` and `a, b, c`, but not on `b` alone.
- Put **equality** columns first and the **range** or sort column last: `(status, created_at)` for `WHERE status = 'open' ORDER BY created_at`.
- A **partial** index covers only some rows (`WHERE deleted_at IS NULL`). An **expression** index covers a computed value (`lower(email)`).
- A **covering** index adds extra columns with `INCLUDE`, so the query can be answered from the index alone (an **index-only scan**).
- Choose the type by the operator, as in the table below.

| Index type | Good for | Example |
|---|---|---|
| B-tree | Equality, ranges, sorting | `created_at`, `email` |
| Hash | Equality only | Rarely better than B-tree |
| GIN | Many values per row: `jsonb`, arrays, full-text, trigrams | `tags @> '{urgent}'` |
| GiST | Geometry, ranges, nearest-neighbour | PostGIS location radius |
| BRIN | Huge tables in natural time order | GPS points by `recorded_at` |
| HNSW (pgvector) | Approximate vector similarity | Embedding search |

```sql
-- Open requests per hospital, newest first, without touching the table.
CREATE INDEX idx_open_requests
  ON blood_requests (hospital_id, created_at DESC)
  INCLUDE (id, blood_type)
  WHERE status = 'open';

-- Case-insensitive unique email.
CREATE UNIQUE INDEX idx_users_email_lower ON users (lower(email));
```

> **Difference:** **GIN vs GiST.** GIN is an inverted index: it maps each element (a word, a JSON key, an array item) to the rows that contain it, so it is fast to read and slower to update. GiST is a balanced tree of bounding shapes, used for "overlaps", "contains" and "nearest" questions on geometry and ranges.

> **Remember:** Index for the queries you actually run. Equality first, range or sort last, and drop indexes that `pg_stat_user_indexes` shows are never scanned.

Full detail: Chapter 29, section 29.3, and Chapter 29, section 29.14.

## 54.10 EXPLAIN and the N+1 problem

- `EXPLAIN` shows the plan the planner chose. `EXPLAIN ANALYZE` runs the query and shows real times and row counts. Add `BUFFERS` to see pages read.
- Read the plan from the innermost node outwards. Compare **estimated rows** with **actual rows**; a big gap means stale statistics, so run `ANALYZE`.
- **Seq Scan** reads the whole table (fine for small tables or most rows). **Index Scan** follows the index. **Bitmap Heap Scan** collects many matches first, then reads pages in order. **Index Only Scan** never touches the table.
- Join types: **Nested Loop** (small outer side), **Hash Join** (large unsorted sets), **Merge Join** (both sides sorted).
- The **N+1 problem**: one query loads a list, then one query per item loads its children. Fix it with a join, `WHERE id = ANY($1)`, Prisma `include`, or a DataLoader.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, blood_type FROM blood_requests
WHERE hospital_id = 12 AND status = 'open'
ORDER BY created_at DESC LIMIT 20;
-- Good sign:  Index Only Scan using idx_open_requests ... (actual rows=20)
-- Bad sign:   Seq Scan on blood_requests ... Rows Removed by Filter: 980000
```

> **Common mistake:** Testing query speed on a table with 50 rows. The planner picks a sequential scan for tiny tables because it really is faster, so you never see the missing index until production has millions of rows. Seed realistic volumes with `generate_series` before judging a plan.

Full detail: Chapter 29, section 29.4, and Chapter 29, section 29.5.

## 54.11 PostgreSQL internals: WAL, MVCC and VACUUM

- PostgreSQL uses one **process per connection**, shared memory called **shared buffers**, and 8 KB data **pages**.
- The **write-ahead log (WAL)** records every change before data files are updated. On `COMMIT` the WAL is flushed to disk; after a crash PostgreSQL replays it. The WAL also feeds replicas and point-in-time recovery.
- **MVCC** (multi-version concurrency control): an `UPDATE` writes a new row version and marks the old one dead. Each transaction sees the versions that were committed when its snapshot was taken.
- **VACUUM** cleans dead row versions so space can be reused, and freezes old transaction ids to prevent **transaction id wraparound**. **Autovacuum** does this in the background; never switch it off.
- Long-running or "idle in transaction" sessions stop VACUUM from cleaning, so tables **bloat**.

```sql
-- Which tables have the most dead rows, and when were they last vacuumed?
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- Sessions holding a transaction open while doing nothing.
SELECT pid, state, now() - xact_start AS open_for
FROM pg_stat_activity
WHERE state = 'idle in transaction';
```

> **From the past:** In 2018 **Craig Ringer** reported on the PostgreSQL developers' mailing list that PostgreSQL could lose data after a disk error, a problem later nicknamed "fsyncgate". On Linux, when `fsync` failed, the kernel could drop the unwritten pages and clear the error. PostgreSQL retried `fsync`, saw success, and believed the data was safe. The fix made PostgreSQL stop and recover from the WAL instead of retrying. The lesson: durability depends on the whole stack, down to how the operating system reports errors.

> **Remember:** In PostgreSQL an `UPDATE` is really "insert a new version, mark the old one dead". That one fact explains MVCC, bloat, VACUUM and why updating a row touches its indexes.

Full detail: Chapter 29, section 29.1, and Chapter 29, section 29.2.

## 54.12 PostgreSQL in production

- **Connection pooling**: each PostgreSQL connection is a process, so hundreds of app connections waste memory. Put **PgBouncer** (transaction mode) or the provider's pooler in front, and keep the app pool small.
- **Least privilege**: the app connects as a role that can read and write its tables, not as a superuser. Migrations run with a separate role.
- **Backups**: `pg_dump` for logical backups of one database; base backups plus archived WAL for **point-in-time recovery (PITR)**. A backup you have never restored is not a backup.
- **Read replicas** receive the WAL stream. They can lag behind, so read your own writes from the primary.
- **Partitioning** splits one huge table (for example by month) so old partitions can be dropped instantly and queries skip partitions they do not need.
- **Monitoring**: `pg_stat_statements` lists the queries that use the most total time.

```bash
# Logical backup in the compressed custom format, then restore into a fresh database.
pg_dump --format=custom --file=bloodbridge.dump "$DATABASE_URL"
createdb bloodbridge_restore_test
pg_restore --dbname=bloodbridge_restore_test --no-owner bloodbridge.dump
```

> **Warning:** `fsync = off` in `postgresql.conf` makes writes faster and can corrupt the whole database after a power cut. If you want faster commits for unimportant data, use `synchronous_commit = off`, which can lose the last fraction of a second of commits but never corrupts data.

> **Looking ahead:** PostgreSQL 18, released in September 2025, added an asynchronous I/O system and a built-in `uuidv7()` function. Expect later versions to build further on async I/O and expect UUIDv7 to become the usual default for new primary keys. Learn to read `EXPLAIN (ANALYZE, BUFFERS)` output now, because I/O behaviour is where most of these gains show up.

> **Common mistake:** Sending writes to the primary and then reading the same data back from a replica. Asynchronous replicas lag, so the user sees their change disappear. Read your own recent writes from the primary.

Full detail: Chapter 29, sections 29.9 to 29.13 and 29.17.

## 54.13 PostgreSQL extensions and extra features

- **PostGIS** adds geography types and functions such as `ST_DWithin` for radius search, with GiST indexes.
- **pg_trgm** gives fuzzy text matching that tolerates typos, with GIN or GiST indexes.
- **pgcrypto** gives `gen_random_uuid()` (also built in since PostgreSQL 13) and hashing helpers.
- **pgvector** stores embeddings and runs similarity search with HNSW or IVFFlat indexes.
- Built in: full-text search with `tsvector` and `tsquery`, `jsonb` with GIN indexes, and `LISTEN` / `NOTIFY` for simple change events.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
-- Donors within 10 km of a hospital, nearest first.
SELECT d.id, d.name
FROM donors d
WHERE ST_DWithin(d.location, ST_MakePoint(74.3436, 31.5497)::geography, 10000)
ORDER BY d.location <-> ST_MakePoint(74.3436, 31.5497)::geography
LIMIT 20;
```

> **Remember:** Before adding a new database to your stack, check whether a PostgreSQL extension already covers the need. PostGIS, pg_trgm, full-text search and pgvector together handle location, typo search, keyword search and semantic search for most apps at small and medium scale.

Full detail: Chapter 29, sections 29.14 to 29.16.

## 54.14 MySQL and how it differs

- Use the **InnoDB** engine (default since MySQL 5.5): transactions, row locks, foreign keys, crash recovery. The old **MyISAM** has none of these.
- Ids use `AUTO_INCREMENT`; upsert is `INSERT ... ON DUPLICATE KEY UPDATE`; there is no `RETURNING`.
- Default collations compare text **case-insensitively**, so `'Sara' = 'sara'` is true.
- DDL is not transactional: `ALTER TABLE` commits at once and cannot be rolled back.
- Always use the `utf8mb4` character set. The old `utf8` (now called `utf8mb3`) stores at most 3 bytes per character and cannot hold emojis.

| Topic | PostgreSQL | MySQL (InnoDB 8.x) |
|---|---|---|
| Auto id | `GENERATED ALWAYS AS IDENTITY` | `AUTO_INCREMENT` |
| Upsert | `ON CONFLICT (col) DO UPDATE` | `ON DUPLICATE KEY UPDATE` |
| Return written rows | `RETURNING` | `LAST_INSERT_ID()` |
| Default isolation | Read committed | Repeatable read |
| Text comparison | Case-sensitive | Usually case-insensitive |
| Transactional DDL | Yes | No |
| Partial indexes | Yes | No |
| Quoting names | `"double quotes"` | `` `backticks` `` |
| Booleans | `boolean` | `TINYINT(1)` |

```sql
-- MySQL 8.0.19 and later: upsert with a row alias.
INSERT INTO donors (phone, name) VALUES ('03001110000', 'Sara') AS new
ON DUPLICATE KEY UPDATE name = new.name;
```

> **From the past:** For years MySQL's character set called `utf8` stored at most three bytes per character, while real UTF-8 needs four bytes for emojis and some rare scripts. Inserting an emoji into a `utf8` column could fail or cut the text short. MySQL 5.5.3 added `utf8mb4` in 2010 as the full version, and MySQL 8.0 made it the default in 2018. The lesson: check what a type or encoding really stores, not what its name suggests.

> **Looking ahead:** In 2024 Oracle moved MySQL to a model of long-term support (LTS) releases, starting with 8.4, plus faster "Innovation" releases between them. Expect production teams to stay on LTS versions and to test Innovation releases only for new features. If a client runs MySQL 5.7 or 8.0, plan the upgrade path to an LTS version early.

> **Common mistake:** Assuming `WHERE email = 'Sara@x.com'` behaves the same in both databases. MySQL's default collation also matches `sara@x.com`; PostgreSQL does not. Decide case rules explicitly, for example by storing emails in lower case.

Full detail: Chapter 29, section 29.19.

## 54.15 MongoDB: documents and CRUD

- MongoDB stores **documents** (JSON-like objects, saved as binary **BSON**) in **collections**. Each document has a unique `_id`, by default an `ObjectId` that includes a timestamp.
- Documents in one collection may have different fields. You can enforce structure with **schema validation** (`$jsonSchema`) or in Mongoose.
- A single document may be up to **16 MB**.
- Update operators change parts of a document: `$set`, `$inc`, `$push`, `$pull`, `$addToSet`. Use `upsert: true` to insert when nothing matches.
- A write to **one document** is always atomic, including its nested arrays.

```javascript
// mongosh
db.orders.insertOne({
  customerId: ObjectId("665f1c2e9b1e8a3d4c2b1a00"),
  status: "placed",
  items: [{ sku: "KRT-RED-M", qty: 2, price: 2499 }],
  createdAt: new Date(),
});

db.orders.find(
  { status: "placed", "items.sku": "KRT-RED-M" },   // filter, including a nested field
  { status: 1, items: 1 },                          // projection: return only these fields
).sort({ createdAt: -1 }).limit(10);

db.orders.updateOne(
  { _id: ObjectId("665f1c2e9b1e8a3d4c2b1a99"), status: "placed" },
  { $set: { status: "dispatched" }, $push: { history: { at: new Date(), to: "dispatched" } } },
);
```

> **Difference:** **MongoDB document vs PostgreSQL `jsonb` column.** Both store flexible JSON. MongoDB is built around documents: sharding, the aggregation pipeline and drivers all assume them. A `jsonb` column lives inside a relational table, so you keep foreign keys, joins and SQL transactions, and use JSON only for the parts that really vary.

> **Common mistake:** Passing a whole object to `updateOne` without `$set`. Modern drivers reject it, and `replaceOne` replaces the whole document, so every field you did not include is deleted. Use update operators for partial changes.

Full detail: Chapter 30, sections 30.2 to 30.9.

## 54.16 MongoDB: schema design, indexes and aggregation

- **Design for your queries.** Embed data that is read together and owned by the parent (order items in an order). **Reference** data that is shared, large or grows without limit (customers, products).
- Avoid **unbounded arrays**: an array that grows forever (every GPS point of a rider) will hit the 16 MB limit and slow updates. Use a separate collection or the **bucket pattern** (one document per rider per hour).
- Index types: single field, compound (same leftmost prefix rule as SQL, with the **ESR rule**: Equality, Sort, Range), multikey (arrays), text, `2dsphere` (geo) and TTL (auto-delete after a time).
- The **aggregation pipeline** passes documents through stages: `$match`, `$group`, `$project`, `$sort`, `$lookup` (a left join), `$unwind`, `$facet`. Put `$match` first so it can use an index.

```javascript
// mongosh: indexes for the queries above
db.orders.createIndex({ status: 1, createdAt: -1 });          // equality, then sort
db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 }); // TTL
db.riders.createIndex({ location: "2dsphere" });

// Revenue per restaurant for delivered orders this month
db.orders.aggregate([
  { $match: { status: "delivered", createdAt: { $gte: ISODate("2026-12-01") } } },
  { $unwind: "$items" },
  { $group: {
      _id: "$restaurantId",
      revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } },
      orders: { $addToSet: "$_id" },
  } },
  { $project: { revenue: 1, orderCount: { $size: "$orders" } } },
  { $sort: { revenue: -1 } },
  { $limit: 10 },
]);
```

> **Common mistake:** Designing MongoDB collections like SQL tables, one collection per entity, and then using `$lookup` in every query. That gives you joins without the planner, constraints or transactions of a relational database. If your data is highly relational, use PostgreSQL. If you choose MongoDB, shape documents around the screens that read them.

> **Real-world example:** A food delivery app like foodpanda could store each order as one document with its items, delivery address and status history embedded, because the order screen reads them together and they never change after checkout. Restaurants and customers would be separate collections referenced by id, and a `2dsphere` index on rider locations would find the nearest available rider.

Full detail: Chapter 30, sections 30.10 to 30.14.

## 54.17 MongoDB: transactions, replica sets and sharding

- A **replica set** is one primary plus secondaries that copy its operation log (the **oplog**). If the primary fails, the members elect a new one.
- **Write concern** says how many members must confirm a write. `w: "majority"` (the default since MongoDB 5.0) survives a primary failover. **Read concern** says how committed the data you read must be.
- Multi-document **transactions** work on replica sets (since 4.0) and sharded clusters (since 4.2). They cost more than single-document writes, so prefer a document design that needs them rarely.
- **Sharding** splits a collection across servers by a **shard key**. Pick a key with many values that spreads writes evenly and appears in most queries. A monotonically increasing key like a timestamp sends all new writes to one shard.

```javascript
// move-stock.mjs (ESM, so top-level await works): move stock between warehouses.
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);
const stock = client.db("shop").collection("stock");

const session = client.startSession();
try {
  await session.withTransaction(async () => {          // retries on transient errors
    await stock.updateOne({ sku: "PH-01", wh: "LHE", qty: { $gte: 5 } },
                          { $inc: { qty: -5 } }, { session });
    await stock.updateOne({ sku: "PH-01", wh: "KHI" },
                          { $inc: { qty: 5 } }, { session });
  });
} finally {
  await session.endSession();
  await client.close();
}
```

> **From the past:** In late 2018 **The Guardian** newspaper published an engineering post called "Bye bye Mongo, Hello Postgres". Its content platform had run on MongoDB for years. The team moved it to PostgreSQL on Amazon RDS, storing articles as `jsonb`, partly to stop running and paying for its own database operations tooling. The lesson: the right choice changes as your team, hosting and costs change, and PostgreSQL's `jsonb` can hold document-shaped data well.

> **Looking ahead:** MongoDB has been adding features once found only in separate systems, such as vector search for AI apps and Queryable Encryption for sensitive fields. Expect more of these to move from the hosted Atlas service into self-managed editions. Learn the aggregation pipeline well, because new features usually arrive as new pipeline stages.

> **Remember:** Transactions in MongoDB need a replica set, even in development. A single `mongod` started without `--replSet` will reject them.

Full detail: Chapter 30, section 30.15, and Chapter 30, section 30.16.

## 54.18 Redis: data types

- **Redis** is an in-memory data structure server. Reads and writes take well under a millisecond, and commands on one key run one at a time, so each command is atomic.
- Every value has a type, and each type has its own commands. Choose the type by the operation you need.
- **Valkey** is an open-source fork of Redis started under the Linux Foundation in 2024. Its commands and clients are compatible.
- Name keys with a clear pattern such as `app:entity:id`, for example `nox:device:42:last`.

| Type | Think of it as | Key commands | Typical use |
|---|---|---|---|
| String | One value or counter | `SET`, `GET`, `INCR`, `EXPIRE` | Cache entry, rate limit counter |
| Hash | Small object | `HSET`, `HGET`, `HGETALL` | User session, device status |
| List | Queue or recent items | `LPUSH`, `RPOP`, `LRANGE` | Simple queue, latest 20 events |
| Set | Unique members | `SADD`, `SISMEMBER`, `SINTER` | Online users, tags |
| Sorted set | Members ordered by score | `ZADD`, `ZRANGE ... REV`, `ZINCRBY` | Leaderboards, time-ordered items |
| Stream | Append-only log with consumer groups | `XADD`, `XREADGROUP`, `XACK` | Event processing, job queues |
| Geo | Sorted set of coordinates | `GEOADD`, `GEOSEARCH` | Nearest riders or donors |

```bash
redis-cli SET user:7:profile '{"name":"Sara"}' EX 300   # cache for 5 minutes
redis-cli INCR rate:ip:203.0.113.5                       # atomic counter
redis-cli ZADD quiz:week49 120 sara 95 ali              # leaderboard scores
redis-cli ZRANGE quiz:week49 0 9 REV WITHSCORES          # top 10, highest first
redis-cli GEOADD riders:lahore 74.3436 31.5497 rider:15  # longitude first, then latitude
redis-cli GEOSEARCH riders:lahore FROMLONLAT 74.35 31.55 BYRADIUS 3 km ASC COUNT 5
```

> **Real-world example:** A ride-hailing app like Careem could keep each driver's latest position in a Redis geo set, updated every few seconds from the driver app. When a rider requests a trip, `GEOSEARCH` returns the nearest drivers within 3 km in a millisecond. The trip itself, the fare and the payment would still be written to PostgreSQL, the source of truth.

> **Remember:** Redis geo commands take longitude first and latitude second, the opposite of the usual "lat, lng" order in map apps.

Full detail: Chapter 46, sections 46.2 and 46.3.

## 54.19 Redis: expiry, persistence and patterns

- **TTL** (time to live): `EXPIRE key 60` or `SET key value EX 60`. Expired keys are removed automatically.
- When memory is full, `maxmemory-policy` decides what happens. The default `noeviction` rejects writes; caches usually use `allkeys-lru` or `allkeys-lfu`.
- **Persistence**: **RDB** writes periodic snapshots (small, fast restarts, may lose minutes). **AOF** logs every write (with `appendfsync everysec`, you lose at most about one second). Many setups use both.
- **Cache-aside**: read from Redis; on a miss, read the database and store the result with a TTL; on a write, update the database and then delete the cache key.
- Other patterns: sessions, rate limits (`INCR` plus `EXPIRE`), locks (`SET lock:key token NX PX 30000`), pub/sub for live fan-out, the Socket.IO Redis adapter, and BullMQ job queues.

```typescript
// cache.ts  npm install redis pg
import { createClient } from "redis";
import { Pool } from "pg";

const redis = createClient({ url: process.env.REDIS_URL });
const db = new Pool({ connectionString: process.env.DATABASE_URL });
await redis.connect();                                 // ESM module, so top-level await works

export async function getMenu(restaurantId: number) {
  const key = `menu:${restaurantId}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);               // cache hit: no database call

  const { rows } = await db.query(
    "SELECT id, name, price FROM menu_items WHERE restaurant_id = $1 AND available",
    [restaurantId],
  );
  await redis.set(key, JSON.stringify(rows), { EX: 600 }); // keep for 10 minutes
  return rows;
}

export async function updatePrice(itemId: number, restaurantId: number, price: string) {
  await db.query("UPDATE menu_items SET price = $1 WHERE id = $2", [price, itemId]);
  await redis.del(`menu:${restaurantId}`);             // next read reloads fresh data
}
```

> **Warning:** Never expose Redis to the internet. Bind it to a private network, set a password or ACL users, and turn on TLS for managed services. An open Redis lets anyone read every session and cache entry, and run `FLUSHALL` to erase everything.

> **From the past:** In November 2015 **Salvatore Sanfilippo** (antirez), the creator of Redis, published a blog post showing how easy it was to break into a server running an open Redis. He used `CONFIG SET` to change Redis's save directory and file name, then saved his SSH public key into the server's `authorized_keys` file. Thousands of Redis servers on the internet had no password at the time. Redis 3.2 in 2016 added **protected mode**, which refuses outside connections when no password is set. The lesson: safe defaults matter more than documentation.

> **Common mistake:** Treating Redis as the only copy of important data, such as orders or wallet balances. Even with AOF, a failover to a replica can lose recent writes, and eviction can delete keys when memory runs out. Keep Redis for data you can rebuild or afford to lose, and keep the source of truth in a durable database.

> **Looking ahead:** After the 2024 licence change, Redis 8 in 2025 added the open-source AGPLv3 licence as an option, while Valkey grew as a fork backed by large cloud providers. Expect both to stay compatible at the command level for common use, with features drifting apart over time. Write your code against the core commands and a standard client, so you can switch between them.

> **In one line:** Redis is a very fast, memory-first store of data structures, best used for caches, counters, sessions, queues and live state that you can rebuild.

Full detail: Chapter 46, sections 46.4 to 46.6.

## 54.20 Replication, CAP and BASE

- **Replication** copies data to other servers for failover and extra reads. **Synchronous** replication waits for a replica before confirming a commit (safer, slower). **Asynchronous** replication does not wait (faster, may lose the last writes on failover).
- **Sharding** (horizontal partitioning) splits rows across servers by a key, so each server holds part of the data.
- The **CAP theorem**: when a network **partition** splits the servers, a distributed database must choose between **consistency** (every read sees the latest write, or gets an error) and **availability** (every request gets an answer, maybe stale).
- **PACELC** adds: else (no partition), choose between **latency** and **consistency**.
- **BASE** (basically available, soft state, eventually consistent) describes systems that choose availability and let copies agree later.

| System | During a partition | Notes |
|---|---|---|
| PostgreSQL primary with async replicas | Consistent on the primary | Replicas may serve stale reads |
| MongoDB with `w: "majority"` | Consistent; minority side cannot write | Failover elects a new primary |
| Cassandra, DynamoDB (default reads) | Available | Tunable consistency per query |
| CockroachDB, Spanner | Consistent | Consensus (Raft, Paxos) across replicas |

> **Difference:** **ACID consistency vs CAP consistency.** The C in ACID means a transaction keeps the database's rules (constraints) true. The C in CAP means every reader sees the latest write across all copies. A database can be ACID on one server and still serve stale data from an asynchronous replica.

> **In one line:** Replication buys availability and read capacity, and the price is choosing between fresh answers and always-on answers when the network breaks.

> **Remember:** CAP only describes behaviour during a network partition. When the network is healthy, the trade-off is latency against consistency, which is the "ELC" half of PACELC.

Full detail: Chapter 27, section 27.13, and Chapter 47, section 47.7.

## 54.21 Choosing a database

- Start from the **access patterns**: the questions the app asks most, how fast each must answer, and how much data each touches.
- The default for a new app with users, orders or money is **PostgreSQL**. It covers relational data, JSON, location, search and vectors well.
- Add a second store only for a **measured** need, and keep one **source of truth**. Other stores hold derived copies you can rebuild.
- Count the running cost of every extra store: backups, security, monitoring, upgrades and keeping it in sync (outbox pattern or change data capture).

| Need | First choice | Add when you outgrow it |
|---|---|---|
| Users, orders, payments | PostgreSQL | Read replicas, then partitioning |
| Flexible documents, fast iteration | PostgreSQL `jsonb` or MongoDB | MongoDB sharding |
| Cache, sessions, rate limits | Redis or Valkey | Redis Cluster |
| Mobile offline sync | SQLite on device, Firestore | Custom sync API |
| Product search with typos and facets | PostgreSQL full-text and `pg_trgm` | Elasticsearch or OpenSearch |
| Dashboards over billions of rows | Materialised views | ClickHouse |
| GPS and metrics over time | TimescaleDB | Downsampling and retention |
| Semantic search for RAG | pgvector | Qdrant, Pinecone, Milvus |
| Multi-region writes that must not fail | Managed PostgreSQL with failover | CockroachDB or Spanner |

> **Looking ahead:** Managed and serverless PostgreSQL keeps growing: Databricks agreed to buy Neon in 2025, and Supabase keeps adding features around PostgreSQL. Expect "PostgreSQL plus extensions" to remain the default choice for new apps, with database branching per pull request becoming normal. Learn migrations, extensions and connection pooling well, because they carry over to every provider.

> **In one line:** Pick PostgreSQL by default, add a specialised store only for a question you have measured, and keep every other store a rebuildable copy.

> **Common mistake:** Picking MongoDB, Cassandra or a graph database because a famous company uses it. Their access patterns and team sizes are not yours. Start from your own top queries and data volumes, and you will usually end up with PostgreSQL plus Redis.

Full detail: Chapter 46, section 46.1, Chapter 30, section 30.25, and Chapter 47, section 47.12.

## Databases cheat sheet

| Topic | Remember this |
|---|---|
| Normal forms | The key (1NF), the whole key (2NF), nothing but the key (3NF) |
| Keys | Surrogate primary key plus `UNIQUE` on the natural key; index FK columns |
| Money | `numeric(12,2)`, never `float` |
| Time | `timestamptz`, store UTC instants |
| ACID | All or nothing, rules hold, no half-done reads, survives crashes |
| Defaults | PostgreSQL read committed; MySQL repeatable read |
| Lost update fix | Atomic `UPDATE`, `FOR UPDATE`, version column, or serializable + retry |
| Retry code | SQLSTATE `40001` (serialization failure) and `40P01` (deadlock) |
| Job queue | `FOR UPDATE SKIP LOCKED` |
| Composite index | Equality columns first, range or sort last; leftmost prefix rule |
| Index types | B-tree default, GIN for jsonb/arrays/text, GiST for geo, BRIN for time |
| Plans | `EXPLAIN (ANALYZE, BUFFERS)`; compare estimated and actual rows |
| MVCC | Update = new version + dead old version; VACUUM cleans |
| Production | PgBouncer, least-privilege role, tested restores, `pg_stat_statements` |
| MySQL | InnoDB, `utf8mb4`, case-insensitive text, no transactional DDL |
| MongoDB | Embed what you read together; ESR index rule; `w: "majority"` |
| Redis | Pick the type by operation; TTL on cache keys; not the only copy |
| CAP | During a partition: consistent or available |
| Choosing | PostgreSQL first; add stores for measured needs; one source of truth |

## Chapter summary

- Design with surrogate primary keys, foreign keys, join tables for many-to-many, and constraints that refuse bad data.
- Normalise to 3NF so each fact lives in one place; denormalise a copy only for a measured slow read.
- Transactions give ACID. Keep them short, use one connection per transaction, and make check-and-change one atomic step.
- Isolation levels allow different anomalies. PostgreSQL defaults to read committed and MySQL to repeatable read. Stop lost updates with atomic updates, row locks, version columns or serializable with retries.
- B-tree indexes serve equality, ranges and sorting. Composite order, partial, expression and covering indexes make them precise. GIN, GiST and BRIN serve other operators.
- Read plans with `EXPLAIN ANALYZE`, watch estimated against actual rows, and remove N+1 queries.
- PostgreSQL relies on the WAL for durability and MVCC for concurrency, so autovacuum must keep running. Production needs pooling, least privilege, tested backups and monitoring.
- MySQL differs in syntax and defaults: `AUTO_INCREMENT`, `ON DUPLICATE KEY UPDATE`, case-insensitive text, no transactional DDL, `utf8mb4`.
- MongoDB stores documents; design around queries, avoid unbounded arrays, index with the ESR rule, and use transactions sparingly.
- Redis is an in-memory data structure server for caches, counters, sessions, queues and live state, with TTLs and optional persistence.
- CAP forces a choice between consistency and availability during a partition. Choose databases by access pattern, with PostgreSQL as the default and one source of truth.

## Key terms

| Term | Simple meaning |
|---|---|
| Surrogate key | A generated id with no business meaning |
| Foreign key | A column that must match a primary key in another table |
| Normalisation | Splitting tables so each fact is stored once |
| Transaction | A group of statements that succeed or fail together |
| Isolation level | How much concurrent transactions can see of each other |
| Lost update | Two overlapping read-modify-write cycles where one write vanishes |
| Write skew | Two transactions break a rule by writing different rows |
| Deadlock | Two transactions waiting for each other's locks forever |
| Optimistic locking | Detecting conflicts with a version column instead of locking |
| B-tree | A balanced, sorted tree used by most database indexes |
| Covering index | An index holding every column a query needs |
| Partial index | An index on only the rows that match a condition |
| N+1 problem | One query for a list plus one extra query per item |
| WAL | Write-ahead log: changes are logged before data files change |
| MVCC | Keeping several row versions so readers and writers do not block each other |
| VACUUM | PostgreSQL's cleanup of dead row versions |
| PITR | Point-in-time recovery: restore a backup and replay the WAL to a moment |
| Shard key | The field that decides which server holds a document or row |
| TTL | Time to live: when a key or document expires |
| Cache-aside | Read the cache, fall back to the database, then fill the cache |
| CAP theorem | During a network split, choose consistency or availability |
| Source of truth | The database that holds the official data |

## Exercises

1. Take a table `orders(order_id, customer_phone, customer_name, product_id, product_name, qty)` from an online store and normalise it to 3NF. Write the `CREATE TABLE` statements with keys and constraints.
2. Design a university LMS schema for students, courses, teachers, enrolments and results. Mark every primary key, foreign key and `ON DELETE` action, and explain each choice in one sentence.
3. Write a `pg` transaction in TypeScript that books a hospital appointment only if the doctor's slot is free, using a unique constraint to stop double booking. Test it by firing two requests at once.
4. Reproduce a lost update: open two `psql` sessions, read a stock value in both, and write back the old value minus one. Then fix it with an atomic `UPDATE` and show the result.
5. Reproduce write skew on the `on_call` example at `REPEATABLE READ`, then run it again at `SERIALIZABLE` and write a retry loop for error `40001`.
6. Fill a `blood_requests` table with one million rows using `generate_series`. Run `EXPLAIN (ANALYZE, BUFFERS)` on a filtered, sorted query before and after adding a composite partial index, and record the times.
7. Find and fix an N+1 query in a NestJS service that loads restaurants and then each restaurant's menu, first with a single SQL join, then with Prisma `include`.
8. Model a food delivery order in MongoDB with embedded items and referenced customers. Create the indexes for "orders of a restaurant by status, newest first" and write an aggregation for revenue per restaurant per day.
9. Build cache-aside with Redis for a Daraz-style product page. Add a TTL, delete the key on update, and measure response times with and without the cache.
10. Write a one-page database decision for NOX (live GPS from many devices, alerts, remote lock): which stores you would use for live location, history, accounts and alerts, and why, with one source of truth.

## Interview questions

> **Interview:** What is normalisation, and when would you denormalise?

Normalisation organises tables so each fact is stored once, which removes update, insert and delete anomalies. In practice I aim for 3NF: every non-key column depends on the key, the whole key and nothing but the key. I denormalise only after measuring a slow read that a better index or query cannot fix, for example a cached `order_total` or a materialised view for a dashboard. The normalised tables stay the source of truth, and I update the copy in the same transaction, with a trigger or by refreshing the view, so the two cannot drift silently.

> **Interview:** Explain ACID with an example.

Take a wallet transfer of 500 rupees. Atomicity means the debit and the credit both happen or neither does. Consistency means rules such as `balance >= 0` and foreign keys hold after the transaction. Isolation means another request never sees the money gone from one wallet but not yet in the other. Durability means that once `COMMIT` returns, the transfer survives a crash, because the database flushed the change to its write-ahead log first.

> **Interview:** What are the isolation levels, and which anomalies does each prevent?

Read uncommitted can show uncommitted changes (PostgreSQL treats it as read committed). Read committed prevents dirty reads, but a second read can see newer data. Repeatable read keeps one snapshot for the whole transaction, so rows do not change between reads; in PostgreSQL phantoms are also prevented, but write skew is still possible. Serializable makes the result equal to some one-at-a-time order and aborts a transaction with error `40001` when it cannot. PostgreSQL defaults to read committed and MySQL InnoDB to repeatable read, so I check the default before relying on it.

> **Interview:** Two requests decrement the same stock count and one change is lost. Why, and how do you fix it?

This is a lost update. Both requests read 10, both compute 9 in application code, and the second write overwrites the first. The simplest fix is to let the database do the arithmetic in one statement: `UPDATE stock SET qty = qty - 1 WHERE id = $1 AND qty > 0 RETURNING qty`, which locks the row and works on the latest value. For more complex logic I lock the row first with `SELECT ... FOR UPDATE`, use a `version` column for optimistic locking, or run at serializable isolation with retries.

> **Interview:** How does a B-tree index speed up a query, and when will the database not use it?

A B-tree keeps keys sorted in a shallow balanced tree, so the database finds a key or the start of a range in a few page reads instead of scanning every row, and it can return rows already sorted. The planner skips the index when the query wraps the column in a function or cast, uses a leading wildcard like `LIKE '%abc'`, does not use the leftmost column of a composite index, or matches so many rows that a sequential scan is cheaper. Stale statistics can also make it choose badly, which `ANALYZE` fixes.

> **Interview:** How do you choose the column order of a composite index?

I put the columns used with equality first and the range or sort column last, because the index is sorted by the first column, then by the second inside it. For `WHERE hospital_id = $1 AND status = 'open' ORDER BY created_at DESC`, the index is `(hospital_id, status, created_at DESC)`. The leftmost prefix rule means this index also serves queries on `hospital_id` alone, but not on `created_at` alone. If `status = 'open'` is always in the query, a partial index with `WHERE status = 'open'` is smaller still.

> **Interview:** How do you investigate a slow query in PostgreSQL?

First I find it, usually with `pg_stat_statements` sorted by total time, or from slow query logs. Then I run `EXPLAIN (ANALYZE, BUFFERS)` with realistic parameters and read the plan from the inside out, looking for sequential scans on large tables, large "rows removed by filter" counts, and big gaps between estimated and actual rows. Fixes include adding or reordering an index, rewriting a condition so it can use an index, running `ANALYZE`, removing N+1 loops in application code, or selecting fewer columns. I measure again after each change.

> **Interview:** What is MVCC, and why does PostgreSQL need VACUUM?

MVCC means the database keeps several versions of a row. In PostgreSQL an update writes a new version and marks the old one dead, and each transaction reads the versions that match its snapshot, so readers never block writers. The dead versions stay on disk until VACUUM removes them and makes the space reusable. VACUUM also freezes old transaction ids to prevent wraparound. Autovacuum runs it automatically, and long open transactions stop it working, which causes bloat.

> **Interview:** What are the main differences between PostgreSQL and MySQL?

Both are mature relational databases. MySQL uses `AUTO_INCREMENT`, `ON DUPLICATE KEY UPDATE` and has no `RETURNING`, while PostgreSQL uses identity columns, `ON CONFLICT` and `RETURNING`. MySQL text comparisons are usually case-insensitive and DDL is not transactional; PostgreSQL is case-sensitive and can roll back `ALTER TABLE`. Default isolation differs: read committed in PostgreSQL, repeatable read in MySQL. PostgreSQL has more index types and extensions such as PostGIS and pgvector, so I choose it for new projects, and MySQL when the team, host or ecosystem already uses it.

> **Interview:** In MongoDB, when do you embed and when do you reference?

I embed data that is read together with the parent, belongs only to it and has a bounded size, such as the items and address of an order. I reference data that is shared by many documents, changes on its own, or grows without limit, such as customers, products or a rider's full GPS history. An unbounded array risks the 16 MB document limit and slow updates, so for time-based data I use a separate collection or the bucket pattern. The guiding rule is to shape documents around the queries the screens make.

> **Interview:** What would you use Redis for, and what are its risks?

I use Redis for data that must be fast and can be rebuilt: cache-aside for expensive reads, sessions, rate limit counters with `INCR` and `EXPIRE`, leaderboards with sorted sets, nearby search with geo commands, distributed locks with `SET NX PX`, and queues such as BullMQ. The risks are memory limits and eviction, data loss between snapshots or on failover, and stale cache entries if invalidation is wrong. So I set TTLs, choose an eviction policy, delete keys on writes, and keep the source of truth in PostgreSQL. It must never be open to the internet.

> **Interview:** Explain the CAP theorem in practical terms.

When the network splits a distributed database into groups that cannot talk, each group must either refuse some requests to avoid returning stale or conflicting data (consistency) or answer anyway and reconcile later (availability). Partitions are not optional in real networks, so the choice is really C or A during a failure. A bank ledger chooses consistency. A "who is online" list can choose availability. PACELC adds that even without a partition, stronger consistency usually costs more latency.

> **Interview:** How would you choose the databases for a new food delivery app?

I would list the access patterns first: place and track orders, find nearby riders, show menus quickly, search restaurants, and run daily reports. PostgreSQL would be the source of truth for users, restaurants, orders and payments, because they are relational and need transactions. Redis would hold menu caches, rate limits and live rider positions with geo commands. Search would start as PostgreSQL full-text and `pg_trgm`, and reports as materialised views. I would add OpenSearch or ClickHouse only after measuring a real limit, fed from PostgreSQL through an outbox, so each new store stays a rebuildable copy.
