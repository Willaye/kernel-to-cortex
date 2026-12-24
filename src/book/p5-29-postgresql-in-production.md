# Chapter 29: PostgreSQL in Production, and MySQL

Writing correct SQL is the first half of database work. The second half starts on the day real users arrive. A query that took 3 ms with 200 test rows takes 4 seconds with 2 million real rows. Two donors accept the same blood request at the same moment and both get a confirmation. A developer runs a migration at lunchtime and the whole API freezes for a minute. Someone deletes a table by mistake and the only question that matters is: "When was the last backup, and does it restore?"

This chapter is about that second half. You will look inside PostgreSQL to see how it stores rows, why an `UPDATE` never really overwrites anything, and what the background "vacuum" process is cleaning. You will learn to read query plans the way a doctor reads an X-ray, to choose the right index for each query, to keep data correct when many users write at once, and to protect it with roles, backups and replicas. You will add the extensions that make NOX, BloodBridge, Pillpoint and ScamShield AI possible: geospatial radius search, fuzzy medicine search and vector search.

The chapter ends with MySQL, the other big open-source relational database. Many companies and clients run it, so you need to know where it behaves differently from PostgreSQL and how to choose between them. Chapter 28 (SQL in Depth) taught the language. This chapter teaches you to run the engine.

**What you will learn in this chapter**

- How PostgreSQL works inside: processes, shared buffers, pages, the write-ahead log (WAL) and checkpoints
- MVCC: how PostgreSQL lets readers and writers work at the same time, and why VACUUM exists
- Every index type (B-tree, hash, GIN, GiST, BRIN) and index techniques (composite, partial, covering, expression), plus when indexes hurt
- Reading `EXPLAIN` and `EXPLAIN ANALYZE` plans: scans, joins, sorts and row estimates
- Finding and fixing slow queries, including the N+1 problem from ORMs
- Transactions, isolation levels and the anomalies each one prevents
- Row locks, `SELECT ... FOR UPDATE`, `SKIP LOCKED`, and how deadlocks happen
- Using constraints so the database itself refuses bad data
- Connection pooling with PgBouncer and Prisma
- Roles, privileges and least privilege
- Backups with `pg_dump` and `pg_restore`, and point-in-time recovery
- Replication, read replicas and partitioning
- Extensions: PostGIS, `pg_trgm`, `pgcrypto`, `pgvector`
- Full-text search and `LISTEN`/`NOTIFY`
- Monitoring with `pg_stat_statements` and the statistics views
- Managed PostgreSQL services: Neon, Supabase, Railway and Amazon RDS
- MySQL: how it differs from PostgreSQL, and when to choose which

> **Analogy:** Think of PostgreSQL as a busy hospital records department. The **shelves in the basement** are the data files on disk. The **trolley of files on the clerks' desks** is shared memory, where recently used files are kept close at hand. The **logbook at the front desk** is the write-ahead log: every change is written there first, so nothing is lost if the lights go out. **Clerks** are backend processes, one per visitor. **Cleaners** (VACUUM) remove old, crossed-out copies of records. We will come back to this hospital throughout the chapter.

## 29.1 How PostgreSQL works inside

> **The problem it solved:** In the 1970s Michael Stonebraker led the Ingres project at the University of California, Berkeley, one of the first relational database systems. In 1986 he started a successor project called POSTGRES ("post-Ingres"), designed to support richer data types and rules. It used its own query language, POSTQUEL. In the mid-1990s two Berkeley students, Andrew Yu and Jolly Chen, replaced POSTQUEL with SQL and released Postgres95. In 1996 the project was renamed **PostgreSQL** and handed to a worldwide volunteer community, which still develops it today. There is no single company that owns it, which is one reason so many cloud providers offer it.

You can use PostgreSQL for years without knowing its internals. But every production problem you will meet, slow queries, bloated tables, connection errors, replication lag, makes sense only when you know the moving parts.

### Client and server

PostgreSQL is a **client-server** database. The server is a long-running program. Your NestJS API, `psql`, Prisma Studio and pgAdmin are all **clients**. They connect over TCP (usually port 5432) or a local Unix socket, send SQL as text, and receive rows back.

```text
  NestJS API        psql          Prisma Studio
      │               │                 │
      └──────── TCP port 5432 ──────────┘
                      │
          ┌───────────▼────────────┐
          │  PostgreSQL server     │
          │  (main "postgres"      │
          │   process)             │
          └───────────┬────────────┘
                      │
              data directory on disk
           (/var/lib/postgresql/...)
```

### One process per connection

When a client connects, the main server process (historically called the **postmaster**) starts a new operating-system process just for that client. This is called a **backend process**. It parses your SQL, plans it, runs it and sends the results back. When you disconnect, the process ends.

You can see these processes on a Linux server:

```bash
# List PostgreSQL processes (the names show their job)
ps aux | grep postgres
```

```text
postgres  1021  /usr/lib/postgresql/18/bin/postgres -D /var/lib/...
postgres  1023  postgres: checkpointer
postgres  1024  postgres: background writer
postgres  1026  postgres: walwriter
postgres  1027  postgres: autovacuum launcher
postgres  1028  postgres: logical replication launcher
postgres  2210  postgres: nox_api nox 10.0.0.5(51234) idle
postgres  2211  postgres: nox_api nox 10.0.0.5(51240) SELECT
```

The last two lines are backend processes. Each shows the user (`nox_api`), the database (`nox`), the client address, and what it is doing right now (`idle` or running a `SELECT`).

| Process | Job |
|---|---|
| Main `postgres` process | Listens for connections and starts a backend for each one |
| Backend | Serves one client connection: parses, plans, executes SQL |
| Checkpointer | Periodically writes all changed pages from memory to the data files |
| Background writer | Writes some changed pages early so backends rarely have to |
| WAL writer | Flushes the write-ahead log from memory to disk |
| Autovacuum launcher and workers | Clean up dead row versions and refresh statistics |
| WAL sender | Streams the WAL to replicas (only if you have replicas) |
| Archiver | Copies finished WAL files to backup storage (if enabled) |

> **Key idea:** Each connection is a full operating-system process that uses several megabytes of memory. This is why PostgreSQL cannot accept tens of thousands of direct connections, and why connection pooling (section 29.9) matters so much.

### Pages, heap and TOAST

PostgreSQL stores each table as one or more files in the data directory. Each file is divided into **pages** (also called **blocks**) of **8 kB**. A page holds several rows. In PostgreSQL vocabulary a stored row version is called a **tuple**, and the table's main storage is called the **heap** (because rows are stored in no particular order, like a heap of papers).

```text
 table "donors"  =  file on disk
 ┌───────────────┬───────────────┬───────────────┐
 │ page 0 (8 kB) │ page 1 (8 kB) │ page 2 (8 kB) │ ...
 │ tuple tuple   │ tuple tuple   │ tuple         │
 │ tuple tuple   │ tuple (free)  │ (free space)  │
 └───────────────┴───────────────┴───────────────┘
```

Values that are too large to fit comfortably in a page, such as a long `text` or a big `jsonb` document, are compressed and moved to a side table called **TOAST** (The Oversized-Attribute Storage Technique). This happens automatically. You only notice it because reading huge columns costs extra work, which is one reason to avoid `SELECT *`.

All reads and writes happen in whole pages. When a query needs one row, PostgreSQL reads the whole 8 kB page that contains it. Query costs in `EXPLAIN` (section 29.4) are mostly about **how many pages** must be read.

### Shared buffers: the memory cache

Reading from disk is slow compared with reading from memory (Chapter 1, How a Computer Works). So PostgreSQL keeps a cache of pages in a shared memory area called **shared buffers**. Every backend process can see it.

```text
 backend 1   backend 2   backend 3
     │           │           │
     └─────┬─────┴─────┬─────┘
           ▼           ▼
   ┌─────────────────────────────┐
   │  shared buffers (RAM)       │
   │  [page][page][page][dirty]  │
   └──────────────┬──────────────┘
                  │ miss: read page
                  ▼
   ┌─────────────────────────────┐
   │ OS page cache (more RAM)    │
   └──────────────┬──────────────┘
                  ▼
          data files on disk
```

When a backend needs a page, it looks in shared buffers first. A **hit** is fast. A **miss** asks the operating system, which may also have the page cached in its own memory, and only then goes to disk. A page that has been changed in memory but not yet written to disk is called **dirty**.

The main memory settings live in `postgresql.conf`:

```ini
# postgresql.conf (values for a server with 8 GB RAM; a common starting point)

# Shared page cache. A common starting point is about 25% of RAM.
shared_buffers = 2GB

# A hint to the planner: how much memory the OS likely uses for caching files.
# It allocates nothing. Often set to 50-75% of RAM.
effective_cache_size = 6GB

# Memory for EACH sort or hash operation in a query, not per connection.
# One complex query can use several multiples of this.
work_mem = 16MB

# Memory for maintenance jobs: VACUUM, CREATE INDEX, ALTER TABLE ADD FOREIGN KEY.
maintenance_work_mem = 512MB

# Maximum direct client connections. Keep it modest and use a pooler.
max_connections = 100
```

> **Common mistake:** Setting `work_mem = 1GB` because "more memory is faster". `work_mem` applies to every sort or hash step in every running query. Fifty connections each running a query with three sorts could try to use 150 GB, and the operating system will kill PostgreSQL. Keep it small globally and raise it only for one heavy session with `SET work_mem = '256MB';`.

> **Note:** On managed services (Neon, Supabase, RDS, Railway) these settings are tuned for you based on the plan size. You can usually change a few through a dashboard or parameter group, but you never edit `postgresql.conf` directly.

### The write-ahead log (WAL)

Here is a hard problem. Your API commits a transaction: "donor 42 accepted request 7". PostgreSQL has changed some pages in shared buffers. If the server loses power one millisecond later, before those pages reach disk, is the change lost?

Writing every changed page to its data file immediately would be very slow, because those writes land at random places on the disk. PostgreSQL's answer is the **write-ahead log (WAL)**.

> **The problem it solved:** Before write-ahead logging, a database crash in the middle of writing could leave data files half-updated and corrupted, with no way to know which changes had finished. The write-ahead logging idea comes from database research of the 1970s and 1980s and is used by almost every serious database today. PostgreSQL added WAL in version 7.1 (2001). The rule is simple: describe the change in a sequential log and make the log durable **before** changing the data files.

The rule works like this:

1. A transaction changes pages in shared buffers (in memory only).
2. A small record describing each change is appended to the WAL.
3. On `COMMIT`, PostgreSQL forces the WAL to disk (`fsync`). Appending to the end of one file is fast.
4. Only then does the client get "COMMIT" back.
5. Later, the checkpointer writes the dirty data pages to their real files at its own pace.

If the server crashes, PostgreSQL restarts, reads the WAL from the last checkpoint and **replays** every committed change. Nothing that was confirmed to a client is lost.

```text
 COMMIT
   │
   ├─1─► WAL record appended in memory
   ├─2─► WAL flushed to disk (pg_wal/)  ◄── durable now
   ├─3─► "COMMIT" returned to client
   │
   └ later ► checkpointer writes dirty pages to data files

 crash? ► restart ► replay WAL since last checkpoint ► consistent
```

> **Analogy:** In our hospital, the clerk never runs to the basement shelves for every change. She writes "Patient 42: blood type corrected to O-" in the front-desk logbook and signs it. The basement files are updated later in a batch. If there is a fire drill halfway through, the logbook tells the next clerk exactly what still needs to be copied to the shelves.

The WAL is also the foundation of two other features you will meet later: **replication** (replicas replay the same WAL, section 29.12) and **point-in-time recovery** (you replay archived WAL up to a chosen moment, section 29.11).

### Checkpoints

A **checkpoint** is the moment when the checkpointer has written all dirty pages to the data files. After a checkpoint, older WAL is no longer needed for crash recovery and can be recycled. Checkpoints happen on a timer (`checkpoint_timeout`, default 5 minutes) or when enough WAL has been written (`max_wal_size`).

| Setting | What it controls |
|---|---|
| `checkpoint_timeout` | Maximum time between checkpoints |
| `max_wal_size` | How much WAL can build up before a checkpoint is forced |
| `synchronous_commit` | Whether `COMMIT` waits for the WAL flush (`on`) or not (`off`) |
| `wal_level` | How much detail goes into WAL (`replica` by default, `logical` for logical replication) |

> **Warning:** `fsync = off` makes PostgreSQL faster and can corrupt your entire database after a crash. Never use it for data you care about. If you want faster commits and can accept losing the last fraction of a second of commits after a crash (but not corruption), `synchronous_commit = off` is the safe version of that trade-off, and you can even set it per transaction for unimportant writes such as analytics events.

> **Difference:** **shared buffers vs WAL.** Shared buffers are a **cache** of table and index pages in RAM; losing them in a crash is fine because they can be rebuilt. The WAL is a **durable log** of changes on disk; it is what guarantees that committed transactions survive a crash. One is for speed, the other is for safety.

> **In one line:** PostgreSQL changes pages in a shared memory cache, writes a description of every change to the write-ahead log before confirming the commit, and flushes the real data files later at checkpoints.

> **Looking ahead:** PostgreSQL has long relied on the operating system to read pages ahead and to write them in the background. Recent releases have started adding **asynchronous I/O**, where PostgreSQL asks for many pages at once instead of waiting for each read in turn, which suits cloud disks with high latency. Expect this work to spread to more operations over the next few releases, together with more interest in direct I/O that bypasses the operating system's cache. What to learn now: the basics in this section, shared buffers, the WAL and checkpoints, because new I/O features change how fast those pieces work, not what they do.

## 29.2 MVCC and VACUUM

### The problem: readers and writers at the same time

In NOX, a dashboard query reads 50,000 device positions to draw a map. While it runs, GPS updates keep changing those rows. What should the dashboard see? Older databases solved this with locks: readers locked rows so writers had to wait, and writers locked rows so readers had to wait. Under load, everyone queued.

> **The problem it solved:** **Multi-Version Concurrency Control (MVCC)** was described in database research in the late 1970s and early 1980s. Instead of locking a row while someone reads it, the database keeps **several versions** of the row and shows each transaction the version that matches its point in time. PostgreSQL has used MVCC since version 6.5 (1999). The famous result: **readers never block writers, and writers never block readers.**

### How MVCC works: every row has a birth and death stamp

Every transaction gets a number, the **transaction ID** (xid). Every tuple carries two hidden system columns:

- `xmin`: the ID of the transaction that **created** this version
- `xmax`: the ID of the transaction that **deleted or replaced** it (0 if still alive)

You can actually select them:

```sql
CREATE TABLE devices (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  is_locked  boolean NOT NULL DEFAULT false
);

INSERT INTO devices (name) VALUES ('Truck 12');

-- xmin, xmax and ctid are hidden system columns.
-- ctid is the physical location: (page number, position in page).
SELECT xmin, xmax, ctid, * FROM devices;
```

```text
 xmin | xmax | ctid  | id |   name   | is_locked
------+------+-------+----+----------+-----------
  851 |    0 | (0,1) |  1 | Truck 12 | f
```

Now update the row and look again:

```sql
UPDATE devices SET is_locked = true WHERE id = 1;
SELECT xmin, xmax, ctid, * FROM devices;
```

```text
 xmin | xmax | ctid  | id |   name   | is_locked
------+------+-------+----+----------+-----------
  852 |    0 | (0,2) |  1 | Truck 12 | t
```

The `ctid` changed from `(0,1)` to `(0,2)`. PostgreSQL did **not** overwrite the row. It:

1. Wrote a **new tuple** at position 2 with `xmin = 852`.
2. Set `xmax = 852` on the **old tuple** at position 1, marking it as replaced.

```text
 page 0
 ┌────────────────────────────────────────────────┐
 │ (0,1) xmin=851 xmax=852  Truck 12 locked=f     │ ◄ dead
 │ (0,2) xmin=852 xmax=0    Truck 12 locked=t     │ ◄ live
 └────────────────────────────────────────────────┘
```

A transaction that started before 852 committed still sees the old version. A new transaction sees the new one. Each transaction has a **snapshot**: a record of which transaction IDs were finished when it started. Visibility is just a comparison of `xmin`/`xmax` against that snapshot.

> **Try it:** Open two `psql` windows on the same database. In window A run `BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT * FROM devices;`. In window B run `UPDATE devices SET name = 'Truck 99' WHERE id = 1;`. Back in A, run the `SELECT` again: you still see `Truck 12`. Run `COMMIT;` in A and select once more: now you see `Truck 99`. Neither window ever waited for the other.

### Dead tuples and bloat

`UPDATE` = insert a new version + mark the old one dead. `DELETE` = mark the version dead. Dead tuples still take space in the pages. Indexes still point at them too. A table that receives many updates, such as NOX's `device_positions` "latest position" table updated every few seconds per device, collects dead tuples very fast.

Too many dead tuples cause **bloat**: the table and its indexes grow far larger than the live data, queries read more pages, and the cache holds less useful data.

> **Key idea:** In PostgreSQL an `UPDATE` is almost as expensive as a `DELETE` plus an `INSERT`. Tables with very frequent updates need attention: fewer indexes on updated columns, healthy autovacuum, and sometimes a different design (for example appending to a history table and keeping a small "latest" table).

### VACUUM: the cleaner

**VACUUM** scans a table, finds tuples that are dead **and** no longer visible to any running transaction, and marks their space as free for reuse. It also cleans the matching index entries.

```sql
-- Clean dead tuples in one table (does not block reads or writes)
VACUUM devices;

-- Clean and also refresh planner statistics; VERBOSE prints what it did
VACUUM (VERBOSE, ANALYZE) devices;

-- Only refresh statistics (row counts, value distributions) for the planner
ANALYZE devices;
```

Plain `VACUUM` does **not** shrink the file on disk. It makes the space reusable for future rows of the same table. That is usually exactly what you want.

> **Difference:** **VACUUM vs VACUUM FULL.** Plain `VACUUM` marks dead space as reusable, runs alongside normal traffic and does not return space to the operating system. `VACUUM FULL` rewrites the whole table into a new compact file and does return space, but it takes an **ACCESS EXCLUSIVE** lock: no reads and no writes on that table until it finishes, which can be many minutes on a big table. In production, prefer plain VACUUM, and if a table is badly bloated use an online tool such as the `pg_repack` extension instead of `VACUUM FULL`.

> **Difference:** **VACUUM vs ANALYZE.** VACUUM reclaims space from dead rows. ANALYZE samples the table and updates **statistics** (how many rows, which values are common, how values are spread) that the query planner uses to choose plans. Stale statistics cause bad plans even on a perfectly clean table. `VACUUM ANALYZE` does both.

### Autovacuum

You rarely run VACUUM by hand. The **autovacuum** daemon watches how many rows each table has changed and starts a worker when a threshold is crossed. By default, a table is vacuumed when about 20% of its rows are dead (`autovacuum_vacuum_scale_factor = 0.2`) and analysed when about 10% have changed.

For a 100-million-row table, 20% is 20 million dead rows before cleanup starts. That is too late. You can tune autovacuum per table:

```sql
-- Vacuum the hot table when 1% of rows are dead instead of 20%
ALTER TABLE device_positions SET (
  autovacuum_vacuum_scale_factor = 0.01,
  autovacuum_analyze_scale_factor = 0.02
);
```

Check whether autovacuum is keeping up:

```sql
SELECT relname,
       n_live_tup,
       n_dead_tup,
       last_autovacuum,
       last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
```

> **Common mistake:** Turning autovacuum off because "it uses CPU". Without it, tables bloat, statistics go stale, plans get worse, and eventually you hit transaction ID wraparound (below). Autovacuum is not optional. If it is too slow or too aggressive, tune it; never disable it.

### Long transactions block cleanup

VACUUM can only remove a dead tuple when **no running transaction** could still need to see it. One forgotten transaction, for example a `psql` session where someone typed `BEGIN` and went for lunch, holds back cleanup for the **entire database**, because its snapshot might still need old versions of any row.

```sql
-- Find old open transactions
SELECT pid,
       usename,
       state,
       now() - xact_start AS transaction_age,
       left(query, 60)    AS last_query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 5;
```

The state `idle in transaction` is the warning sign: a client opened a transaction and is doing nothing. Protect yourself with a timeout:

```sql
-- End any session that sits idle inside a transaction for more than 60 seconds
ALTER DATABASE nox SET idle_in_transaction_session_timeout = '60s';
```

### Transaction ID wraparound and freezing

Transaction IDs are 32-bit numbers, so there are about 4 billion of them, and PostgreSQL compares them in a circle. If a very old tuple's `xmin` gets too far behind the current ID, it could suddenly look like it is "in the future" and become invisible. To prevent this, VACUUM **freezes** old tuples: it marks them as "visible to everyone forever", so their `xmin` no longer matters.

If freezing falls far behind, PostgreSQL first logs warnings and, as a last resort, stops accepting writes to protect your data. This is rare on healthy systems with autovacuum on, but it has taken down large production databases at well-known companies. Monitor it:

```sql
-- How far each database is from wraparound (2 billion is the danger zone)
SELECT datname, age(datfrozenxid) AS xid_age
FROM pg_database
ORDER BY xid_age DESC;
```

### HOT updates

There is a useful optimisation called **HOT** (Heap-Only Tuple) update. If an `UPDATE` changes **no indexed column** and the new version fits **on the same page**, PostgreSQL skips updating every index. The index still points at the old tuple, which links to the new one.

This is why adding an index on a frequently updated column (such as `last_seen_at` on NOX devices) can make writes much slower: every update now has to touch the indexes. You can leave free space in each page for HOT updates with a lower **fillfactor**:

```sql
-- Fill pages only to 80%, leaving room for HOT updates on the same page
ALTER TABLE devices SET (fillfactor = 80);
```

> **Real-world example:** In NOX, each of 20,000 trackers sends a position every 10 seconds. If every position were an `UPDATE` on one `devices` row with an index on `last_seen_at`, that is 2,000 updates per second, each producing a dead tuple and an index entry. A better design: `INSERT` every position into an append-only `device_positions` table (partitioned by day, section 29.13), and update only a small `device_latest` table with no index on the changing columns, so its updates can be HOT. Autovacuum is tuned aggressively on `device_latest`.

> **In one line:** MVCC keeps old row versions so readers and writers never wait for each other, and VACUUM (usually autovacuum) cleans the dead versions so tables do not bloat.

> **From the past:** In February 2019 **Mandrill**, the transactional email service run by Mailchimp, had a long outage. One of its PostgreSQL databases reached the safety limit for **transaction ID wraparound**, and PostgreSQL stopped accepting writes to protect the data, exactly as designed. The way out was a long `VACUUM` to freeze old rows, and on a large, busy database that took many hours. The lesson for you: wraparound is not theory. Watch `age(datfrozenxid)` in `pg_database`, alert long before the limit, and make sure autovacuum can keep up with your write rate.

## 29.3 Indexes in depth

You met indexes briefly in Chapter 27 (Database Fundamentals and Design) and Chapter 28 (SQL in Depth). Here we go all the way.

> **The problem it solved:** Without an index, finding one donor by phone number means reading every page of the table, a **sequential scan**. That is fine for 1,000 rows and terrible for 10 million. The **B-tree**, invented by Rudolf Bayer and Edward McCreight in 1970 while working at Boeing, keeps keys sorted in a shallow, wide tree so that any key can be found by reading only a few pages. Almost every database uses B-trees as its default index.

### What an index is physically

An index is a **separate structure on disk** (also made of 8 kB pages) that maps column values to tuple locations (`ctid`). The table does not know about its indexes; PostgreSQL keeps them in sync on every insert, update and delete.

```text
 B-tree index on donors(phone)

                    ┌──────────────────┐
 root               │ 0300... │ 0321...│
                    └────┬─────────┬───┘
               ┌─────────┘         └─────────┐
        ┌──────▼──────┐               ┌──────▼──────┐
 inner  │0300 │ 0310  │               │0321 │ 0333  │
        └──┬──────┬───┘               └──┬──────┬───┘
           ▼      ▼                      ▼      ▼
 leaf   [0300111→(5,2)] [0310222→(91,7)] ...   (sorted keys
        [0300456→(12,1)]                        + row address)
           │
           ▼
 heap   page 5, tuple 2 → the actual donor row
```

With 10 million rows, a B-tree is usually only 3 or 4 levels deep, so a lookup reads about 4 index pages plus 1 heap page instead of hundreds of thousands of pages.

> **Analogy:** Back in our hospital, an index is the card catalogue by the door. To find patient "Ayesha Khan" you do not walk every shelf in the basement; you open the "K" drawer, find her card, and the card says "Shelf 91, slot 7". Every new patient means a new card too, which is why too many catalogues slow the clerks down.

### Creating indexes safely

```sql
-- Basic B-tree index (B-tree is the default type)
CREATE INDEX donors_phone_idx ON donors (phone);

-- A unique index also enforces uniqueness
CREATE UNIQUE INDEX donors_email_key ON donors (email);

-- In production: build without blocking writes to the table
CREATE INDEX CONCURRENTLY donors_city_idx ON donors (city);

-- Remove an index without blocking writes
DROP INDEX CONCURRENTLY donors_city_idx;
```

A normal `CREATE INDEX` blocks every `INSERT`, `UPDATE` and `DELETE` on the table until it finishes. On a large table that is an outage. `CONCURRENTLY` takes longer and does two passes over the table, but writes keep working.

> **Warning:** `CREATE INDEX CONCURRENTLY` cannot run inside a transaction block, and if it fails halfway it leaves an **INVALID** index behind that still slows writes. Check with `\d tablename` in `psql` (it shows `INVALID`), then drop it with `DROP INDEX CONCURRENTLY` and try again. Prisma Migrate wraps some migrations in transactions, so for big tables you edit the generated migration SQL by hand (Chapter 31, Prisma ORM).

### B-tree: the default for almost everything

A B-tree keeps values **sorted**, so it supports:

- Equality: `WHERE phone = '03001234567'`
- Ranges: `WHERE created_at >= now() - interval '7 days'`
- Sorting: `ORDER BY created_at DESC` (it can be read backwards)
- Prefix matching: `WHERE name LIKE 'Ali%'` (with the `C` collation or a `text_pattern_ops` index)
- `IS NULL`, `MIN()`, `MAX()`

It does **not** help with `LIKE '%ali%'` (a leading wildcard), because the sorted order tells you nothing about the middle of a string.

### Hash indexes

A hash index stores a hash of each value. It supports **only equality** (`=`). It cannot sort or do ranges.

```sql
CREATE INDEX sessions_token_hash_idx ON sessions USING hash (token);
```

Since PostgreSQL 10, hash indexes are crash-safe and replicated. They can be smaller than a B-tree for long values such as random tokens. In practice B-tree is nearly as fast for equality and far more flexible, so hash indexes are a niche choice.

### GIN: indexes for values that contain many things

**GIN** (Generalised Inverted Index) is for columns where one row contains **many keys**: arrays, `jsonb` documents, full-text search vectors, and trigrams. It works like the index at the back of a book: for each word, a list of the pages that contain it.

```sql
-- Pillpoint: each pharmacy row has an array of service tags
CREATE TABLE pharmacies (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  services  text[] NOT NULL DEFAULT '{}',
  meta      jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX pharmacies_services_gin ON pharmacies USING gin (services);
CREATE INDEX pharmacies_meta_gin     ON pharmacies USING gin (meta);

-- Uses the GIN index: pharmacies offering BOTH services
SELECT name FROM pharmacies WHERE services @> ARRAY['24h', 'delivery'];

-- Uses the GIN index: jsonb containment
SELECT name FROM pharmacies WHERE meta @> '{"accepts_insurance": true}';
```

GIN indexes are fast to search and slower to update, because one row insert can add many keys.

> **Tip:** For `jsonb` you can create the GIN index with `jsonb_path_ops`: `CREATE INDEX ... USING gin (meta jsonb_path_ops);`. It is smaller and faster for `@>` containment queries, but it does not support the key-exists operators `?`, `?|` and `?&`. If you always filter on the same key, a B-tree expression index such as `((meta->>'city'))` is often better than either.

### GiST: indexes for shapes, ranges and nearness

**GiST** (Generalised Search Tree) is a framework for indexing data that can **overlap** or be **near** each other: geometric shapes, geographic points (PostGIS), time ranges, and IP ranges. It answers questions like "which points are inside this circle?" and "which bookings overlap this time range?".

```sql
-- Room or ambulance bookings with a time range
CREATE TABLE bookings (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle   int NOT NULL,
  during    tstzrange NOT NULL
);

CREATE INDEX bookings_during_gist ON bookings USING gist (during);

-- Which bookings overlap 10:00 to 11:00 today? (&& means "overlaps")
SELECT * FROM bookings
WHERE during && tstzrange(current_date + time '10:00', current_date + time '11:00');
```

You will use GiST with PostGIS for BloodBridge in section 29.14, and with exclusion constraints in section 29.8. An **SP-GiST** variant exists for data that divides into non-overlapping regions, such as some point and IP address data.

### BRIN: tiny indexes for huge, naturally ordered tables

**BRIN** (Block Range Index) stores only a **summary** (minimum and maximum value) for each range of pages, by default 128 pages. It is tiny, often a few hundred kilobytes for a table of many gigabytes.

It only works well when the column's values are **correlated with physical order**. Append-only, time-ordered data is the classic case: NOX positions are inserted in time order, so page 1 holds the oldest times and the last page holds the newest.

```sql
CREATE INDEX positions_recorded_brin ON device_positions USING brin (recorded_at);

-- BRIN skips every block range whose min/max cannot contain these times
SELECT count(*) FROM device_positions
WHERE recorded_at BETWEEN '2026-11-01' AND '2026-11-02';
```

If rows are updated or inserted in random order, the min/max ranges overlap and BRIN becomes useless.

### Index types compared

| Type | Best for | Operators | Size | Typical example |
|---|---|---|---|---|
| B-tree | Almost everything | `= < > <= >= BETWEEN`, `ORDER BY`, prefix `LIKE` | Medium | Primary keys, emails, foreign keys, dates |
| Hash | Equality only | `=` | Small to medium | Long random tokens |
| GIN | Many keys per row | `@> <@ && ?`, full-text `@@`, trigram `%` | Large | `jsonb`, arrays, search, fuzzy text |
| GiST | Overlap and nearness | `&& @> <->`, PostGIS functions | Medium | Locations, time ranges |
| BRIN | Huge, physically ordered tables | `= < >` on ranges of blocks | Tiny | Logs, GPS history, events |

> **Difference:** **GIN vs GiST.** GIN is an inverted index: for each key it lists the rows that contain it, which makes lookups very fast and updates slower. GiST is a balanced tree of bounding boxes or ranges, which suits overlap and distance questions. Use GIN for `jsonb`, arrays and full-text search; use GiST for geometry, geography and ranges. Both can index trigrams, and GIN is usually the better choice there.

> **Difference:** **B-tree vs BRIN.** A B-tree points at every single row and works for any data order; it is precise but large. BRIN stores one summary per block range; it is tiny but only helps when values follow the physical order of the table. Use BRIN for time columns on append-only tables of tens of millions of rows; use B-tree everywhere else.

### Composite indexes and column order

A **composite** (multi-column) index sorts by the first column, then by the second within equal first values, and so on, exactly like a phone book sorted by surname and then by first name.

```sql
-- BloodBridge: find available donors of a blood type in a city
CREATE INDEX donors_city_type_idx ON donors (city, blood_type);
```

This index helps:

```sql
SELECT * FROM donors WHERE city = 'Lahore' AND blood_type = 'O-';  -- both columns
SELECT * FROM donors WHERE city = 'Lahore';                        -- leftmost column
```

It does **not** help much here, because `blood_type` is not the leftmost column:

```sql
SELECT * FROM donors WHERE blood_type = 'O-';  -- phone book by first name only
```

This is the **leftmost prefix rule**. Rules for ordering columns:

1. Put columns used with **equality** (`=`) first.
2. Put the column used for a **range** or **ORDER BY** last.
3. Among equality columns, the order matters less for performance than whether other queries can reuse the leftmost part.

```sql
-- Query: latest requests of a hospital that are still open
SELECT id, blood_type, created_at
FROM blood_requests
WHERE hospital_id = 17 AND status = 'open'
ORDER BY created_at DESC
LIMIT 20;

-- Good: equality columns first, then the sort column.
-- PostgreSQL walks the index in order and stops after 20 rows. No sort step.
CREATE INDEX requests_hosp_status_created_idx
  ON blood_requests (hospital_id, status, created_at DESC);
```

> **Common mistake:** Creating one single-column index per column (`hospital_id`, `status`, `created_at`) and expecting them to combine perfectly. PostgreSQL can combine single-column indexes with a bitmap (section 29.4), but it cannot use them to return rows already sorted by `created_at` with a `LIMIT`. For your most important queries, design one composite index that matches the `WHERE` and `ORDER BY` together.

### Partial indexes

A **partial index** only includes rows that match a `WHERE` condition. It is smaller, faster to update and fits in memory more easily.

```sql
-- 95% of requests are fulfilled or cancelled; the app only searches open ones
CREATE INDEX requests_open_idx
  ON blood_requests (blood_type, created_at)
  WHERE status = 'open';

-- Unique only among non-deleted users (soft delete pattern)
CREATE UNIQUE INDEX users_email_active_key
  ON users (email)
  WHERE deleted_at IS NULL;
```

The planner uses a partial index only when the query's `WHERE` clause clearly implies the index condition, so write `status = 'open'` in the query literally, not via a parameter that could be anything.

### Covering indexes and index-only scans

Normally an index scan finds the row address in the index and then visits the heap page to read the other columns. If **all** the columns the query needs are in the index, PostgreSQL can skip the heap. This is an **index-only scan**.

Use `INCLUDE` to add extra columns to the leaf pages without making them part of the sort key:

```sql
-- Query needs id, name and phone for donors of a type in a city
CREATE INDEX donors_city_type_cover_idx
  ON donors (city, blood_type)
  INCLUDE (name, phone);

SELECT name, phone FROM donors WHERE city = 'Lahore' AND blood_type = 'O-';
```

Index-only scans depend on the **visibility map**, a small bitmap that VACUUM maintains, recording which pages contain only rows visible to everyone. For pages not marked "all visible", PostgreSQL still has to check the heap. This is another reason autovacuum must keep up. In a plan you will see `Heap Fetches: N`; a low number is good.

### Expression indexes

If your query applies a function to a column, an index on the plain column cannot be used. Index the expression instead:

```sql
-- Users type emails in any case; we compare lowercased
CREATE INDEX users_email_lower_idx ON users (lower(email));

-- Uses the index, because the expression matches exactly
SELECT * FROM users WHERE lower(email) = lower('Willaye@Example.com');

-- Index a value inside jsonb
CREATE INDEX pharmacies_city_idx ON pharmacies ((meta->>'city'));
```

The function must be **immutable** (same input always gives same output). `lower()` is; `now()` is not.

> **Tip:** For case-insensitive text you can also use the `citext` extension (a case-insensitive text type) or a nondeterministic ICU collation. Expression indexes on `lower(email)` are the simplest and most portable option and work well with Prisma raw queries.

### When indexes hurt

Indexes are not free. Every index:

- **Slows every write.** An `INSERT` into a table with 8 indexes writes 9 structures. Updates of indexed columns also prevent HOT updates.
- **Uses disk and memory.** Indexes compete with table pages for shared buffers. It is common to find tables whose indexes are larger than the data.
- **Adds work to VACUUM.**
- **Can be ignored anyway.** For a filter that matches a large fraction of the table (for example `WHERE is_active = true` when 90% are active), reading the whole table sequentially is cheaper than jumping around via the index, so the planner correctly uses a sequential scan.

Find indexes that are never used:

```sql
SELECT s.relname        AS table_name,
       s.indexrelname   AS index_name,
       s.idx_scan       AS times_used,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0
  AND NOT i.indisunique      -- keep unique indexes: they enforce rules
ORDER BY pg_relation_size(s.indexrelid) DESC;
```

> **Common mistake:** Forgetting that PostgreSQL does **not** automatically index foreign key columns. It indexes primary keys and unique constraints, but `blood_requests.hospital_id REFERENCES hospitals(id)` gets no index. Joins on it, and deleting a hospital (which must check for child rows), become sequential scans. Index your foreign keys unless you have measured that you do not need it. Prisma adds an `@@index` for relation fields only if you write it yourself.

> **Remember:** Equality first, range or sort last. Index foreign keys. Use `CONCURRENTLY` in production. Every index makes writes slower, so each one should earn its place.

> **In one line:** An index is a separate sorted (or inverted, or summarised) structure that lets PostgreSQL find rows without reading the whole table, at the cost of slower writes and extra storage.

> **Looking ahead:** Choosing indexes by hand is slowly getting help. Some cloud databases already suggest or even create indexes from the queries they see, and the `hypopg` extension lets you test an imaginary index before you build it. Expect AI assistants and managed services to propose indexes more often, based on `pg_stat_statements` and query plans. Each suggestion will still cost write speed and storage. What to learn now: read query plans and understand composite column order, so you can accept the good suggestions and reject the ones that only help a rare query.

## 29.4 Reading query plans with EXPLAIN

### The planner

SQL is **declarative**: you say *what* rows you want, not *how* to get them. Between your SQL and the data sits the **query planner** (also called the optimiser). For each query it considers many possible **plans**: which index to use or whether to scan the whole table, which table to read first in a join, which join algorithm to use. It estimates a **cost** for each one using table statistics, and picks the cheapest.

```text
  SQL text
     │
     ▼
  parser      → checks syntax, builds a parse tree
     │
     ▼
  rewriter    → expands views and rules
     │
     ▼
  planner     → tries plans, estimates costs from statistics,
     │          picks the cheapest
     ▼
  executor    → runs the plan, returns rows
```

`EXPLAIN` shows you the plan the planner chose. It is the single most useful tool for database performance.

> **Analogy:** The planner is the hospital's head clerk planning a route through the basement. "Patient files for one surname? Use the card catalogue. Every file from 2026? Just walk the shelves in order, it is quicker than checking cards one by one." `EXPLAIN` asks her to write the route down before she walks it. `EXPLAIN ANALYZE` asks her to walk it with a stopwatch and report what really happened.

### EXPLAIN vs EXPLAIN ANALYZE

The examples below use a `donors` table with 200,000 rows and a `donations` table with 500,000 rows.

```sql
EXPLAIN SELECT * FROM donors WHERE phone = '03000012345';
```

```text
                        QUERY PLAN
----------------------------------------------------------
 Seq Scan on donors  (cost=0.00..4441.00 rows=1 width=47)
   Filter: (phone = '03000012345'::text)
```

Plain `EXPLAIN` only **estimates**. It does not run the query. Now with `ANALYZE`:

```sql
EXPLAIN ANALYZE SELECT * FROM donors WHERE phone = '03000012345';
```

```text
 Seq Scan on donors  (cost=0.00..4441.00 rows=1 width=47)
                     (actual time=7.497..117.824 rows=1 loops=1)
   Filter: (phone = '03000012345'::text)
   Rows Removed by Filter: 199999
 Planning Time: 0.108 ms
 Execution Time: 117.852 ms
```

(In real output the "actual" part is on the same line as the estimate. We wrap long plan lines in this book so they fit the page.)

> **Warning:** `EXPLAIN ANALYZE` **really runs** the statement. `EXPLAIN ANALYZE DELETE FROM donors;` deletes every donor. To analyse a write safely, wrap it in a transaction and roll it back: `BEGIN; EXPLAIN ANALYZE UPDATE ...; ROLLBACK;`.

> **Difference:** **EXPLAIN vs EXPLAIN ANALYZE.** `EXPLAIN` shows the planner's guess without running anything; it is instant and safe, even on production. `EXPLAIN ANALYZE` executes the query and adds real times and real row counts, so you can see where the guesses were wrong. Use `EXPLAIN` first on dangerous or very slow queries, and `EXPLAIN ANALYZE` (inside a rolled-back transaction for writes) to find the real bottleneck.

### Reading every number

```text
 Seq Scan on donors  (cost=0.00..4441.00 rows=1 width=47)
 │        │                │       │       │      │
 │        │                │       │       │      └ average row size, bytes
 │        │                │       │       └ estimated rows returned
 │        │                │       └ estimated total cost
 │        │                └ estimated startup cost (before first row)
 │        └ table
 └ node type (how rows are produced)

 (actual time=7.497..117.824 rows=1 loops=1)
               │       │       │      │
               │       │       │      └ how many times this node ran
               │       │       └ real rows returned (per loop)
               │       └ ms until the last row (per loop)
               └ ms until the first row
```

- **Cost** is in arbitrary units, roughly "the cost of reading one page sequentially = 1". Compare costs between plans; do not read them as milliseconds.
- **rows** estimated vs **rows** actual is the most important comparison. If the planner expected 1 row and got 80,000, it probably chose the wrong plan. The usual cause is stale or missing statistics; run `ANALYZE`.
- **loops**: inside a nested loop, an inner node can run thousands of times. Multiply its actual time by `loops` to get its real total.
- **Rows Removed by Filter**: rows read and then thrown away. A large number here means wasted work, and often a missing index.

### A plan is a tree

Plans are trees. Each node gets rows from its children, does something, and passes rows up. Read them **from the innermost (most indented) node outwards**, and from the bottom up.

```text
 Limit                       ◄ 4. keep the first 10
   ->  Sort                  ◄ 3. sort them
         ->  Hash Join       ◄ 2. join the two inputs
               ->  Seq Scan on donations     ◄ 1a. read input
               ->  Hash                      ◄ 1b. build hash table
                     ->  Seq Scan on donors  ◄     from this input
```

### Scan types

After creating an index on `phone`, the same query becomes an **Index Scan**:

```sql
CREATE INDEX donors_phone_idx ON donors (phone);
EXPLAIN ANALYZE SELECT * FROM donors WHERE phone = '03000012345';
```

```text
 Index Scan using donors_phone_idx on donors
       (cost=0.42..8.44 rows=1 width=47)
       (actual time=0.197..0.201 rows=1 loops=1)
   Index Cond: (phone = '03000012345'::text)
 Planning Time: 0.708 ms
 Execution Time: 0.249 ms
```

From 117.9 ms to 0.25 ms: about 470 times faster, because PostgreSQL now reads a handful of pages instead of the whole table.

For a filter that matches thousands of rows spread across the table, PostgreSQL often uses a **Bitmap** scan:

```sql
CREATE INDEX donors_city_type_idx ON donors (city, blood_type);
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name FROM donors WHERE city = 'Lahore' AND blood_type = 'O-';
```

```text
 Bitmap Heap Scan on donors  (cost=71.24..2086.61 rows=4958 width=20)
                     (actual time=2.631..10.279 rows=5000 loops=1)
   Recheck Cond: ((city = 'Lahore'::text) AND (blood_type = 'O-'::text))
   Heap Blocks: exact=1940
   Buffers: shared hit=1940 read=7
   ->  Bitmap Index Scan on donors_city_type_idx
             (cost=0.00..70.00 rows=4958 width=0)
             (actual time=1.630..1.630 rows=5000 loops=1)
         Index Cond: ((city = 'Lahore'::text) AND (blood_type = 'O-'::text))
         Buffers: shared read=7
 Execution Time: 11.166 ms
```

The bitmap scan works in two steps. First the **Bitmap Index Scan** walks the index and builds a bitmap: one bit per heap page that contains a matching row. Then the **Bitmap Heap Scan** reads those pages **in physical order**, which is much cheaper than jumping randomly. The **Recheck Cond** line means rows are checked again on the page, because a bitmap that grows too large becomes "lossy" and only remembers pages, not exact rows.

`BUFFERS` adds page counts: `shared hit=1940` means 1,940 pages came from shared buffers, `read=7` means 7 pages had to be fetched from the operating system or disk.

| Node | What it does | Good when |
|---|---|---|
| Seq Scan | Reads every page of the table in order | Small tables, or the query needs a large fraction of rows |
| Index Scan | Walks the index, then fetches each matching row from the heap | Few rows, or rows needed in index order (`ORDER BY ... LIMIT`) |
| Index Only Scan | Answers entirely from the index, skipping the heap | All needed columns are in the index and the table is well vacuumed |
| Bitmap Index Scan + Bitmap Heap Scan | Collects matching pages, then reads them in disk order | A medium number of rows, or several indexes combined with AND/OR |
| Parallel Seq Scan | Several worker processes scan parts of the table | Large tables with no useful index |

> **Common mistake:** Thinking "Seq Scan = bad". On a 50-row `blood_types` table, or a query that returns 70% of a table, a sequential scan **is** the best plan. Worry about a Seq Scan only when the table is large **and** the query returns a small fraction of it, which you can see from a big "Rows Removed by Filter".

### Join types

PostgreSQL has three join algorithms.

**Nested Loop**: for each row from the outer input, look up matching rows in the inner input. Excellent when the outer side is small and the inner side has an index.

```sql
CREATE INDEX donations_donor_idx ON donations (donor_id);

EXPLAIN ANALYZE
SELECT d.name, x.donated_at
FROM donors d
JOIN donations x ON x.donor_id = d.id
WHERE d.phone = '03000012345';
```

```text
 Nested Loop  (cost=0.84..20.87 rows=2 width=16)
              (actual time=0.126..0.140 rows=3 loops=1)
   ->  Index Scan using donors_phone_idx on donors d
             (actual time=0.055..0.056 rows=1 loops=1)
         Index Cond: (phone = '03000012345'::text)
   ->  Index Scan using donations_donor_idx on donations x
             (actual time=0.060..0.070 rows=3 loops=1)
         Index Cond: (donor_id = d.id)
 Execution Time: 0.201 ms
```

One donor is found by phone, then the donations index is used once (`loops=1`) to find their three donations.

**Hash Join**: read the smaller input fully and build a hash table in memory keyed on the join column; then stream the larger input and probe the hash table. Excellent for joining large sets with no useful ordering.

```sql
EXPLAIN ANALYZE
SELECT d.name, count(*)
FROM donors d
JOIN donations x ON x.donor_id = d.id
WHERE d.city = 'Multan'
GROUP BY d.name;
```

```text
 HashAggregate  (actual time=426.338..439.430 rows=40000 loops=1)
   Group Key: d.name
   ->  Hash Join  (actual time=67.202..359.158 rows=100000 loops=1)
         Hash Cond: (x.donor_id = d.id)
         ->  Seq Scan on donations x
                   (actual time=0.022..89.693 rows=500000 loops=1)
         ->  Hash  (actual time=67.066..67.068 rows=40000 loops=1)
               Buckets: 65536  Batches: 1  Memory Usage: 2700kB
               ->  Bitmap Heap Scan on donors d
                         (actual time=7.067..35.569 rows=40000 loops=1)
                     Recheck Cond: (city = 'Multan'::text)
 Execution Time: 442.349 ms
```

The 40,000 Multan donors are hashed (2.7 MB, one batch, fits in `work_mem`), then all 500,000 donations are streamed past the hash table. If `Batches` is greater than 1, the hash table did not fit in `work_mem` and spilled to disk.

**Merge Join**: both inputs are sorted on the join key and walked side by side like a zip. Good when both inputs are already sorted, for example from indexes.

| Join | How it works | Best when | Watch for |
|---|---|---|---|
| Nested Loop | For each outer row, search the inner side | Outer side is small; inner side has an index | Large `loops` on the inner node with no index |
| Hash Join | Hash the smaller side, probe with the larger | Large unsorted inputs, equality joins | `Batches` > 1 (spilling to disk) |
| Merge Join | Walk two sorted inputs together | Both inputs already sorted | An extra Sort node feeding it |

> **Difference:** **Nested Loop vs Hash Join.** A nested loop is cheap to start and perfect for "a few rows, each looked up by index", which is what most API requests do. A hash join has a startup cost (building the hash table) but scales linearly for big joins, which is what reports and dashboards do. If you see a nested loop with `loops=50000` on an inner Seq Scan, the planner underestimated the outer rows; fix the statistics or add an index.

### Sorts, limits and memory

```sql
SET work_mem = '64kB';   -- deliberately tiny, for the demo
EXPLAIN ANALYZE SELECT * FROM donors ORDER BY name;
```

```text
 Gather Merge  (actual time=277.398..540.291 rows=200000 loops=1)
   Workers Planned: 1
   Workers Launched: 1
   ->  Sort  (actual time=264.550..381.453 rows=100000 loops=2)
         Sort Key: name
         Sort Method: external merge  Disk: 5248kB
         ->  Parallel Seq Scan on donors
                   (actual time=0.010..18.583 rows=100000 loops=2)
 Execution Time: 555.542 ms
```

`Sort Method: external merge  Disk: 5248kB` means the sort did not fit in `work_mem` and used temporary files. You would see `quicksort  Memory: ...` if it fitted, or `top-N heapsort` when a `LIMIT` lets PostgreSQL keep only the top rows. Fixes: an index that already provides the order, a `LIMIT`, fewer columns, or more `work_mem` for that session. `Gather Merge` and `Workers Launched` show **parallel query**: two processes each sorted half the table and the results were merged.

### Useful EXPLAIN options

```sql
-- Real times, page reads, and output in a readable form
EXPLAIN (ANALYZE, BUFFERS, VERBOSE) SELECT ...;

-- JSON output, for tools such as explain.dalibo.com or pgMustard
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT ...;

-- Also show planner settings that differ from the defaults
EXPLAIN (ANALYZE, SETTINGS) SELECT ...;
```

> **Tip:** Paste a text plan into a visualiser such as explain.depesz.com or explain.dalibo.com. It colours the slowest nodes and calculates "exclusive" time per node, which is much easier than doing `loops` arithmetic in your head.

### Plan checklist

When a query is slow, read its plan with these questions:

1. Where is most of the **actual time**? Start there.
2. Do **estimated rows** and **actual rows** differ by 10 times or more? Run `ANALYZE`, then consider extended statistics (below).
3. Is there a **Seq Scan** on a big table with a big **Rows Removed by Filter**? Add or fix an index.
4. Is there a **Sort** with **external merge Disk**? Add an index for the order, or reduce rows or columns.
5. Is there a **Nested Loop** with a huge `loops` count? Index the inner join column.
6. Is a **Hash** node using more than one **Batch**? The input is too big for `work_mem`.

### When estimates are wrong: statistics

The planner assumes columns are **independent**. In BloodBridge, `city = 'Karachi'` and `area = 'Clifton'` are strongly related: every Clifton donor is in Karachi. The planner multiplies the two selectivities and underestimates. **Extended statistics** teach it about such relationships:

```sql
CREATE STATISTICS donors_city_area_stats (dependencies, ndistinct)
  ON city, area FROM donors;
ANALYZE donors;
```

You can also sample more values for a skewed column:

```sql
-- Default is 100; more buckets give better estimates for uneven columns
ALTER TABLE donors ALTER COLUMN blood_type SET STATISTICS 500;
ANALYZE donors;
```

> **In one line:** `EXPLAIN` shows the plan the planner chose, `EXPLAIN ANALYZE` runs it and shows real times and row counts, and most slow queries reveal themselves as a big sequential scan, a wrong row estimate, a spilled sort or a nested loop without an index.

## 29.5 Query optimisation and the N+1 problem

### A method, not guesses

Optimising by intuition wastes time. Follow a loop:

1. **Find** the queries that cost the most in total (section 29.17, `pg_stat_statements`). A 5 ms query called 2 million times a day matters more than a 3-second report run once.
2. **Reproduce** with real parameters and `EXPLAIN (ANALYZE, BUFFERS)`.
3. **Change one thing**: an index, a rewrite, fewer columns, a `LIMIT`.
4. **Measure** again. Keep the change only if it helped.

### Common rewrites

**Select only the columns you need.** Fewer columns mean less data read (especially TOASTed columns), less network traffic, and a chance of an index-only scan.

```sql
-- Slow: drags every column, including a large "notes" text and "photo_url"
SELECT * FROM donors WHERE city = 'Lahore';

-- Better: only what the list screen shows
SELECT id, name, blood_type FROM donors WHERE city = 'Lahore';
```

**Keep columns "bare" in WHERE clauses.** A function or calculation on the column side stops a normal index from being used. Such a condition is called **non-sargable** (not usable as a Search ARGument).

```sql
-- Non-sargable: the index on created_at cannot be used
SELECT * FROM blood_requests WHERE date(created_at) = '2026-11-07';

-- Sargable: the same rows, and the index on created_at works
SELECT * FROM blood_requests
WHERE created_at >= '2026-11-07' AND created_at < '2026-11-08';
```

**Use keyset pagination for deep pages.** `OFFSET 100000` makes PostgreSQL produce and throw away 100,000 rows.

```sql
-- Slow for deep pages: page 5,000 reads and discards 100,000 rows first
SELECT id, name FROM donors ORDER BY id LIMIT 20 OFFSET 100000;

-- Keyset (cursor) pagination: start after the last id the client saw.
-- With an index on id, every page costs the same.
SELECT id, name FROM donors WHERE id > 100020 ORDER BY id LIMIT 20;
```

**Prefer `EXISTS` for "is there at least one".** It stops at the first match.

```sql
-- Donors who have donated at least once since January
SELECT d.id, d.name
FROM donors d
WHERE EXISTS (
  SELECT 1 FROM donations x
  WHERE x.donor_id = d.id AND x.donated_at >= '2026-01-01'
);
```

**Batch writes.** One `INSERT` with 500 rows is far faster than 500 separate `INSERT`s, because each statement has network round-trip and commit overhead.

```sql
INSERT INTO device_positions (device_id, lat, lng, recorded_at)
VALUES (1, 31.52, 74.35, now()),
       (2, 24.86, 67.01, now()),
       (3, 33.68, 73.04, now());
```

For bulk loading thousands of rows, `COPY` is fastest of all (Chapter 28, SQL in Depth).

> **Difference:** **OFFSET pagination vs keyset pagination.** `OFFSET` pagination lets the user jump to any page number, but each page gets slower the further you go, and rows can be skipped or repeated when new rows arrive. Keyset pagination ("give me 20 after id 100020") is equally fast on every page and stable under inserts, but you can only move to the next or previous page. Use keyset for infinite scroll and APIs; use offset for small admin tables with page numbers.

### The N+1 problem

The **N+1 problem** is the most common performance bug in applications that use an ORM. You run **1** query to load a list of N items, then **N** more queries to load something for each item.

Here it is in a NestJS service using Prisma (Chapter 31, Prisma ORM):

```typescript
// blood-requests.service.ts : the N+1 version
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BloodRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async listOpenWithHospital() {
    // 1 query: SELECT ... FROM blood_requests WHERE status = 'open'
    const requests = await this.prisma.bloodRequest.findMany({
      where: { status: 'open' },
    });

    // N queries: one SELECT ... FROM hospitals WHERE id = ? per request
    return Promise.all(
      requests.map(async (r) => ({
        ...r,
        hospital: await this.prisma.hospital.findUnique({ where: { id: r.hospitalId } }),
      })),
    );
  }
}
```

With 200 open requests, that is 201 queries. Each query may take only 1 ms inside the database, but each also pays a network round trip (often 1 to 5 ms to a cloud database), so the endpoint takes hundreds of milliseconds and uses many pool connections.

```text
 N+1                             fixed
 ───                             ─────
 SELECT requests      (1)        SELECT requests               (1)
 SELECT hospital #17  (2)        SELECT hospitals
 SELECT hospital #4   (3)          WHERE id IN (17, 4, 9, ...) (2)
 SELECT hospital #17  (4)
 ...                             2 queries, whatever N is
 SELECT hospital #9   (201)
```

The fix is to ask for related data in one go:

```typescript
// The fixed version: Prisma loads the hospitals with one extra query
async listOpenWithHospital() {
  return this.prisma.bloodRequest.findMany({
    where: { status: 'open' },
    select: {
      id: true,
      bloodType: true,
      unitsNeeded: true,
      createdAt: true,
      hospital: { select: { id: true, name: true, city: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}
```

Prisma resolves `include` and nested `select` either with a separate batched `WHERE id IN (...)` query or, with its newer relation-load strategy, a single SQL query using a join; either way the count no longer grows with N. In raw SQL, the fix is a plain join:

```sql
SELECT r.id, r.blood_type, r.units_needed, r.created_at,
       h.id AS hospital_id, h.name AS hospital_name, h.city
FROM blood_requests r
JOIN hospitals h ON h.id = r.hospital_id
WHERE r.status = 'open'
ORDER BY r.created_at DESC
LIMIT 50;
```

How to spot N+1:

- Turn on query logging in development. In Prisma: `new PrismaClient({ log: ['query'] })`. A wall of near-identical queries is N+1.
- In `pg_stat_statements`, a simple `SELECT ... WHERE id = $1` with an enormous `calls` count.
- In GraphQL APIs, resolvers per field cause N+1 naturally; the standard fix there is the **DataLoader** pattern, which batches all IDs requested in one tick into one query.

> **Common mistake:** Calling the database inside a loop: `for (const id of ids) await prisma.donor.findUnique(...)`. It is N+1 written by hand, and the `await` makes it sequential too, so 200 IDs at 3 ms each is 600 ms. Use `findMany({ where: { id: { in: ids } } })` and build a `Map` by id in memory.

> **Real-world example:** Pillpoint's search page shows 20 pharmacies with the stock level of the searched medicine and the distance from the user. The first version looped over pharmacies and queried stock for each, 21 queries per search. One SQL query that joins `pharmacies` to `stock` filtered by `medicine_id`, with a composite index on `stock (medicine_id, pharmacy_id) INCLUDE (quantity)`, returns the same page in a single round trip using an index-only scan.

> **In one line:** Optimise by measuring: find the most expensive queries, read their plans, change one thing at a time, and kill N+1 patterns by loading related rows in one batched query or join.

## 29.6 Transactions and isolation levels

### Transactions recap

A **transaction** groups statements so they succeed or fail together. You met ACID in Chapter 27: **Atomicity** (all or nothing), **Consistency** (rules hold), **Isolation** (concurrent transactions do not see each other's half-finished work), **Durability** (committed means saved, thanks to the WAL).

```sql
BEGIN;
UPDATE blood_requests SET units_fulfilled = units_fulfilled + 1 WHERE id = 7;
INSERT INTO donations (donor_id, request_id, donated_at) VALUES (42, 7, now());
COMMIT;   -- or ROLLBACK; to undo both
```

In PostgreSQL, every statement outside an explicit `BEGIN` runs in its own tiny transaction (**autocommit**). PostgreSQL also supports **transactional DDL**: `CREATE TABLE`, `ALTER TABLE` and most other schema changes can be rolled back. A failed migration inside a transaction leaves no half-applied schema. (MySQL cannot do this; see section 29.19.)

**Savepoints** let you roll back part of a transaction:

```sql
BEGIN;
INSERT INTO donors (name, phone, city, blood_type) VALUES ('Sara', '03001110000', 'Lahore', 'B+');
SAVEPOINT before_optional;
INSERT INTO donor_tags (donor_id, tag) VALUES (999999, 'vip');  -- fails: no such donor
ROLLBACK TO SAVEPOINT before_optional;  -- undo only the failed part
COMMIT;                                  -- Sara is still saved
```

### Isolation: what can go wrong between concurrent transactions

"Isolation" is not all-or-nothing. The SQL standard defines **anomalies**, things that can go wrong when transactions run at the same time, and **isolation levels** that forbid more or fewer of them.

| Anomaly | What happens | Example |
|---|---|---|
| Dirty read | You read another transaction's **uncommitted** change, which may later roll back | You see a donation that is then cancelled |
| Non-repeatable read | You read a row twice in one transaction and get different values, because someone committed an update in between | A request's `units_fulfilled` changes between two reads |
| Phantom read | You run the same `WHERE` twice and get a different **set** of rows, because someone inserted or deleted matching rows | The count of open requests changes mid-report |
| Lost update | Two transactions read a value, both compute a new one, and the second write silently overwrites the first | Two staff both add 1 unit to stock; it goes up by 1, not 2 |
| Write skew | Two transactions each read overlapping data, make decisions based on it, and write to **different** rows, breaking a rule that involves both | Two doctors both leave the on-call rota because each saw the other still on call |

### The isolation levels in PostgreSQL

```sql
BEGIN ISOLATION LEVEL READ COMMITTED;   -- the default
BEGIN ISOLATION LEVEL REPEATABLE READ;
BEGIN ISOLATION LEVEL SERIALIZABLE;
```

| Level | Snapshot taken | Dirty read | Non-repeatable read | Phantom | Lost update | Write skew |
|---|---|---|---|---|---|---|
| Read uncommitted | Same as read committed in PostgreSQL | No | Possible | Possible | Possible | Possible |
| **Read committed** (default) | At the start of **each statement** | No | Possible | Possible | Possible | Possible |
| **Repeatable read** | At the **first statement** of the transaction | No | No | No (in PostgreSQL) | Detected: error | Possible |
| **Serializable** | First statement, plus conflict tracking | No | No | No | Detected: error | Detected: error |

PostgreSQL never allows dirty reads, even if you ask for `READ UNCOMMITTED`. Its repeatable read is stronger than the SQL standard requires: it is **snapshot isolation**, so phantoms cannot appear either.

### Read committed: the default and its trap

Each statement sees all data committed before **that statement** began. Two `SELECT`s in the same transaction can see different data. That is fine for most API requests. The trap is the **read-modify-write** pattern in application code:

```typescript
// Lost update under READ COMMITTED (Pillpoint stock adjustment)
const stock = await prisma.stock.findUnique({ where: { id } });          // reads 10
await prisma.stock.update({ where: { id }, data: { quantity: stock!.quantity - 1 } }); // writes 9
// Two requests at the same time both read 10 and both write 9. One sale vanished.
```

The simplest fix is to let the database do the arithmetic **atomically** in one statement. A single `UPDATE` locks the row, so the second update waits and then works on the new value:

```sql
UPDATE stock SET quantity = quantity - 1
WHERE id = 55 AND quantity > 0     -- also prevents negative stock
RETURNING quantity;
```

In Prisma: `prisma.stock.update({ where: { id }, data: { quantity: { decrement: 1 } } })`.

### Repeatable read

The whole transaction sees **one snapshot**, frozen at its first query. This is ideal for reports and exports that must be internally consistent: totals that add up because all queries saw the same moment.

If a repeatable-read transaction tries to update a row that another transaction changed and committed after the snapshot was taken, PostgreSQL refuses rather than overwrite:

```text
ERROR:  could not serialize access due to concurrent update
```

Your application must then **retry the whole transaction**.

### Serializable

**Serializable** guarantees that the result is the same as if the transactions had run **one after another** in some order. PostgreSQL implements it with **Serializable Snapshot Isolation (SSI)**, added in version 9.1 (2011): transactions run on snapshots without extra blocking, and PostgreSQL tracks read/write dependencies. If it detects a pattern that could produce a non-serial result, it aborts one transaction with SQLSTATE `40001`.

Write skew in BloodBridge: a rule says "a hospital must always have at least one on-call coordinator".

```sql
-- Both sessions run this at the same time, for different coordinators
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) FROM coordinators WHERE hospital_id = 3 AND on_call;  -- both see 2
UPDATE coordinators SET on_call = false WHERE id = 11;  -- session B uses id = 12
COMMIT;
```

```text
 time  session A                       session B
 ────  ─────────                       ─────────
  1    BEGIN SERIALIZABLE
  2    count on-call → 2
  3                                    BEGIN SERIALIZABLE
  4                                    count on-call → 2
  5    UPDATE id 11 off call
  6                                    UPDATE id 12 off call
  7    COMMIT ✓
  8                                    COMMIT ✗ ERROR 40001
                                       (could not serialize)
```

Under read committed or repeatable read, both commits succeed and the hospital has nobody on call. Under serializable, one transaction fails with `could not serialize access due to read/write dependencies among transactions`. Depending on timing, the error arrives at its `UPDATE` or at its `COMMIT`, so treat any statement as a possible failure point. The failed transaction retries, sees a count of 1, and refuses to go off call.

### Retrying serialization failures

Any code using repeatable read or serializable needs a retry loop. Here is one with Prisma interactive transactions:

```typescript
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Run fn in a SERIALIZABLE transaction, retrying on serialization failures
export async function withSerializableRetry<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (err) {
      // P2034: Prisma's code for "transaction failed due to a write conflict or a deadlock"
      const retryable =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034';
      if (!retryable || attempt >= maxAttempts) throw err;
      // Small random back-off so the competing transactions do not collide again
      await new Promise((r) => setTimeout(r, 20 * attempt + Math.random() * 30));
    }
  }
}
```

> **Note:** If you use a different import path for the generated client (Prisma 7 generates the client into your project, for example `./generated/prisma/client`), import `Prisma` and `PrismaClient` from there instead. Chapter 31 covers the current setup.

> **Difference:** **Repeatable read vs serializable.** Both give the transaction one stable snapshot and both can fail with a serialization error that you must retry. Repeatable read only detects two transactions updating the **same row**. Serializable also detects **write skew**, where transactions update different rows based on data the other one changed. Use repeatable read for consistent reports; use serializable for business rules that span several rows, and keep those transactions short.

> **Difference:** **Read committed vs repeatable read.** In read committed, each statement gets a fresh snapshot, so a transaction sees other people's commits as it goes and never gets a serialization error. In repeatable read, the first statement's snapshot is used for the whole transaction, which makes multi-query reads consistent but means writes can fail and need a retry.

> **Key idea:** Isolation levels trade simplicity for safety. Read committed plus atomic `UPDATE ... SET x = x + 1` and row locks (next section) handles most web applications. Reach for serializable when a correctness rule involves several rows and you cannot express it as a constraint.

> **In one line:** Isolation levels decide which concurrency anomalies a transaction can see; PostgreSQL defaults to read committed, and stronger levels prevent more anomalies at the price of retrying failed transactions.

> **From the past:** In 2020 **Kyle Kingsbury**, who tests databases under failure through his Jepsen project, published an analysis of PostgreSQL 12.3. He found a bug that let transactions at the `SERIALIZABLE` level produce results that no one-at-a-time order of those transactions could have produced. The bug had been present for years, and the PostgreSQL developers fixed it in the next minor releases. He also pointed out that PostgreSQL's repeatable read is really **snapshot isolation**, which still allows write skew. The lesson for you: even mature databases have isolation bugs. Keep up with minor releases, and when a rule really matters, back it with a constraint or a lock instead of trusting isolation alone.

## 29.7 Locking, deadlocks and SELECT ... FOR UPDATE

MVCC means plain reads take no row locks. Writes do. When two transactions try to change the **same row**, the second one waits until the first commits or rolls back.

### Row locks you take on purpose

Sometimes you must read a row and then decide what to write, and no one else may change it in between. `SELECT ... FOR UPDATE` reads the row **and locks it** as if you were about to update it.

```sql
-- BloodBridge: a donor accepts request 7, which needs 2 units
BEGIN;

-- Lock the request row. Any other transaction doing FOR UPDATE
-- or UPDATE on this row now waits until we finish.
SELECT units_needed, units_fulfilled, status
FROM blood_requests
WHERE id = 7
FOR UPDATE;

-- Application checks: status = 'open' and units_fulfilled < units_needed
UPDATE blood_requests
SET units_fulfilled = units_fulfilled + 1,
    status = CASE WHEN units_fulfilled + 1 >= units_needed
                  THEN 'fulfilled' ELSE status END
WHERE id = 7;

INSERT INTO request_acceptances (request_id, donor_id) VALUES (7, 42);
COMMIT;
```

Two donors who tap "Accept" at the same instant are now handled one after the other. The second one sees the updated count and gets a polite "this request is already fulfilled".

The same with Prisma, using raw SQL for the lock inside an interactive transaction:

```typescript
import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type RequestRow = { units_needed: number; units_fulfilled: number; status: string };

@Injectable()
export class AcceptanceService {
  constructor(private readonly prisma: PrismaService) {}

  async accept(requestId: number, donorId: number) {
    return this.prisma.$transaction(async (tx) => {
      // Tagged template: values are sent as parameters, never pasted into SQL
      const rows = await tx.$queryRaw<RequestRow[]>`
        SELECT units_needed, units_fulfilled, status
        FROM blood_requests WHERE id = ${requestId} FOR UPDATE`;

      const req = rows[0];
      if (!req || req.status !== 'open' || req.units_fulfilled >= req.units_needed) {
        throw new ConflictException('Request is no longer open');
      }

      await tx.bloodRequest.update({
        where: { id: requestId },
        data: {
          unitsFulfilled: { increment: 1 },
          status: req.units_fulfilled + 1 >= req.units_needed ? 'fulfilled' : 'open',
        },
      });

      return tx.requestAcceptance.create({ data: { requestId, donorId } });
    });
  }
}
```

### Row lock strengths

| Clause | Blocks | Use it when |
|---|---|---|
| `FOR UPDATE` | Other `FOR UPDATE`, `UPDATE`, `DELETE`, and all weaker locks | You will update or delete the row, including its key |
| `FOR NO KEY UPDATE` | Same, but allows `FOR KEY SHARE` (foreign key checks) | You will update non-key columns (what a plain `UPDATE` takes) |
| `FOR SHARE` | Writers, but not other `FOR SHARE` readers | The row must not change while you read it, but others may read-lock too |
| `FOR KEY SHARE` | Only deletes and key changes | Taken automatically by foreign key checks |

Two modifiers control waiting:

- `NOWAIT`: fail immediately with an error instead of waiting.
- `SKIP LOCKED`: silently skip rows that are locked by someone else.

### A job queue with SKIP LOCKED

`SKIP LOCKED` turns a plain table into a safe work queue. Several workers can grab jobs at the same time and never get the same one.

```sql
-- Each worker runs this in a loop
BEGIN;

SELECT id, payload
FROM jobs
WHERE status = 'pending' AND run_at <= now()
ORDER BY run_at
LIMIT 1
FOR UPDATE SKIP LOCKED;   -- rows locked by other workers are invisible to us

-- ... do the work, e.g. send an FCM push to the matched donors ...

UPDATE jobs SET status = 'done', finished_at = now() WHERE id = $1;
COMMIT;
```

> **Real-world example:** BloodBridge sends push notifications to every eligible donor within 10 km when a request is created. The API inserts one `notification_jobs` row per batch and returns at once. Three worker processes pull jobs with `FOR UPDATE SKIP LOCKED`, call Firebase Cloud Messaging, and mark the jobs done. If a worker crashes mid-job, its transaction rolls back, the lock disappears, and another worker picks the job up. For many teams this replaces a separate queue system until traffic is very high.

> **Difference:** **FOR UPDATE vs a plain UPDATE.** A plain `UPDATE` locks the row only at the moment of writing, so the "read, decide, write" logic in your code can still race. `SELECT ... FOR UPDATE` locks the row at the moment of **reading**, so your decision is based on data nobody can change until you commit. If you can express the whole decision in one `UPDATE ... WHERE` with conditions, that single statement is simpler and just as safe.

### Table locks and migrations

Every statement also takes a **table-level lock**. Reads take the weakest one, `ACCESS SHARE`. Most writes take `ROW EXCLUSIVE`, which does not conflict with other writes. Some schema changes take `ACCESS EXCLUSIVE`, which conflicts with **everything**, even a plain `SELECT`.

Statements that take `ACCESS EXCLUSIVE` include `DROP TABLE`, `TRUNCATE`, `VACUUM FULL`, most `ALTER TABLE` forms (adding a column, changing a type, adding a `NOT NULL` that must be checked), and `LOCK TABLE`.

The dangerous part is the **lock queue**. Suppose a long report is running a `SELECT` on `donors`. A migration runs `ALTER TABLE donors ADD COLUMN ...`. The `ALTER` must wait for the report. But now every new `SELECT` on `donors` queues **behind the waiting ALTER**. The whole API stalls, even though the `ALTER` itself would take a millisecond.

```text
 SELECT (report, running 2 min)  holds ACCESS SHARE
    ▲
 ALTER TABLE  waits for ACCESS EXCLUSIVE
    ▲
 SELECT from API  waits behind ALTER   ┐
 SELECT from API  waits behind ALTER   ├─ outage
 SELECT from API  waits behind ALTER   ┘
```

The defence is a **lock timeout** in every migration:

```sql
-- Give up after 3 seconds instead of blocking the whole table
SET lock_timeout = '3s';
ALTER TABLE donors ADD COLUMN preferred_language text;
```

If it times out, retry later. Some safe-migration habits:

- Adding a nullable column, or a column with a constant default, is instant (since PostgreSQL 11 the default is stored in the catalogue rather than rewriting the table).
- Changing a column's type usually rewrites the table. Add a new column, backfill in batches, then switch.
- Add `NOT NULL` or foreign keys in two steps: add the constraint `NOT VALID` (fast), then `VALIDATE CONSTRAINT` (checks rows without blocking writes).
- Create indexes `CONCURRENTLY`.

```sql
ALTER TABLE donations
  ADD CONSTRAINT donations_request_fk
  FOREIGN KEY (request_id) REFERENCES blood_requests(id) NOT VALID;

ALTER TABLE donations VALIDATE CONSTRAINT donations_request_fk;
```

### Deadlocks

A **deadlock** happens when two transactions each hold a lock the other one needs. Neither can continue.

```text
 time  transaction A                transaction B
 ────  ─────────────                ─────────────
  1    UPDATE t ... id = 1  (lock 1)
  2                                 UPDATE t ... id = 2  (lock 2)
  3    UPDATE t ... id = 2
       waits for B ...
  4                                 UPDATE t ... id = 1
                                    waits for A ... deadlock!
  5    PostgreSQL detects the cycle after deadlock_timeout (1 s)
       and aborts one of them.
```

The aborted transaction gets this error (SQLSTATE `40P01`):

```text
ERROR:  deadlock detected
DETAIL:  Process 84 waits for ShareLock on transaction 809; blocked by
process 85.
Process 85 waits for ShareLock on transaction 808; blocked by process 84.
```

PostgreSQL resolves deadlocks for you by killing one participant, so they never hang forever. But each one is a failed request. Prevent them:

1. **Lock in a consistent order.** If every transaction updates rows in ascending `id` order, a cycle cannot form. When updating a batch, sort the IDs first.
2. **Keep transactions short.** Never call an external API (FCM, OpenAI, Google Maps) while holding locks.
3. **Lock everything you need up front**, for example `SELECT ... WHERE id IN (1, 2) ORDER BY id FOR UPDATE`.
4. **Retry** on `40P01`, just as you retry `40001`.

> **Common mistake:** Holding a transaction open across a slow network call: `BEGIN`, lock the request row, call the OpenAI API for 4 seconds, then `COMMIT`. Every other request touching that row waits 4 seconds, the pool runs out of connections, and deadlocks become likely. Do the slow work first, outside any transaction, then open a short transaction to write the result.

### Advisory locks

**Advisory locks** are locks on an arbitrary number that you choose, with no table involved. PostgreSQL only provides the lock; your application decides what it means.

```sql
-- Make sure only one instance runs the nightly cleanup job.
-- Returns true if we got the lock, false if another instance has it.
SELECT pg_try_advisory_lock(424242);

-- ... run the job ...

SELECT pg_advisory_unlock(424242);

-- Transaction-scoped version: released automatically at COMMIT/ROLLBACK
SELECT pg_advisory_xact_lock(424242);
```

Prisma Migrate itself uses an advisory lock so that two deployments cannot run migrations at the same time.

### Seeing who blocks whom

```sql
SELECT blocked.pid                  AS blocked_pid,
       left(blocked.query, 50)      AS blocked_query,
       blocking.pid                 AS blocking_pid,
       left(blocking.query, 50)     AS blocking_query,
       now() - blocking.xact_start  AS blocking_for
FROM pg_stat_activity blocked
JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid) ON true
JOIN pg_stat_activity blocking ON blocking.pid = b.pid;
```

```sql
-- Politely cancel the running query of a process
SELECT pg_cancel_backend(12345);

-- Forcefully end the whole connection (rolls back its transaction)
SELECT pg_terminate_backend(12345);
```

> **Difference:** **pg_cancel_backend vs pg_terminate_backend.** `pg_cancel_backend` stops the current query; the connection stays open and the client gets an error it can handle. `pg_terminate_backend` closes the connection completely and rolls back its open transaction. Try cancel first; use terminate for an `idle in transaction` session holding locks, because it has no running query to cancel.

> **In one line:** Writers lock the rows they change; `SELECT ... FOR UPDATE` locks rows you are about to change, `SKIP LOCKED` builds safe queues, and consistent lock order plus short transactions prevent deadlocks.

> **From the past:** In 2016 **GitHub** released **gh-ost**, an open-source tool for changing the schema of large MySQL tables while the site stayed online. A plain `ALTER TABLE` on a busy table could block it for a long time, and the older online tools copied changes with database triggers, which added load and lock contention that GitHub found hard to control. gh-ost instead builds a new copy of the table, follows the binary log to replay ongoing changes, and swaps the tables in a short final step. It can also be paused when the server is busy. The lesson for you: schema changes on big tables are operations, not one-line edits. In PostgreSQL, use `CREATE INDEX CONCURRENTLY`, `lock_timeout` and small, staged migrations for the same reason.

## 29.8 Constraints: let the database refuse bad data

Validation in your NestJS DTOs and Zod schemas is the first defence. But data reaches the database from many places: other services, scripts, migrations, admin panels, a teammate's hotfix at 2 a.m. **Constraints** are rules inside the database itself, checked on every write, from every client, inside every transaction. They also solve race conditions that application code cannot.

> **Key idea:** Application checks such as "does this email already exist?" followed by an `INSERT` are a race: two requests can both check, both see nothing, and both insert. A `UNIQUE` constraint cannot be raced. Treat constraints as the last line of defence that is always on.

```sql
CREATE TABLE donors (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name            text NOT NULL CHECK (length(trim(name)) > 0),
  phone           text NOT NULL UNIQUE CHECK (phone ~ '^03[0-9]{9}$'),
  blood_type      text NOT NULL
                  CHECK (blood_type IN ('A+','A-','B+','B-','O+','O-','AB+','AB-')),
  date_of_birth   date NOT NULL,
  last_donated_at date,
  created_at      timestamptz NOT NULL DEFAULT now(),
  -- Table-level CHECK: a rule across two columns
  CONSTRAINT donor_is_adult CHECK (date_of_birth <= current_date - interval '18 years'),
  CONSTRAINT donated_after_birth CHECK (last_donated_at IS NULL OR last_donated_at > date_of_birth)
);
```

> **Warning:** A `CHECK` constraint that calls `current_date` is only checked when a row is written, not re-checked as time passes. PostgreSQL's documentation advises that check constraints should be immutable, so a dump and restore years later could fail on such a rule. Use it with care, or move time-based rules into application code and keep only timeless rules in `CHECK`.

| Constraint | Guarantees | Example |
|---|---|---|
| `NOT NULL` | A value is always present | `phone text NOT NULL` |
| `UNIQUE` | No two rows share the value (NULLs are allowed many times by default) | `UNIQUE (email)` |
| `PRIMARY KEY` | `NOT NULL` + `UNIQUE`, the row's identity | `id bigint ... PRIMARY KEY` |
| `FOREIGN KEY` | The referenced row exists | `REFERENCES hospitals(id) ON DELETE RESTRICT` |
| `CHECK` | A boolean rule holds | `CHECK (quantity >= 0)` |
| `EXCLUDE` | No two rows "conflict" by a set of operators | No overlapping bookings for one ambulance |

### Foreign key actions

```sql
CREATE TABLE blood_requests (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id bigint NOT NULL REFERENCES hospitals(id) ON DELETE RESTRICT,
  created_by  bigint REFERENCES users(id) ON DELETE SET NULL,
  status      text NOT NULL DEFAULT 'open'
              CHECK (status IN ('open', 'fulfilled', 'cancelled'))
);

CREATE TABLE request_acceptances (
  request_id bigint NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
  donor_id   bigint NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, donor_id)   -- a donor accepts a request once
);
```

| Action | When the parent row is deleted |
|---|---|
| `NO ACTION` / `RESTRICT` | The delete fails while children exist (the safe default) |
| `CASCADE` | Children are deleted too |
| `SET NULL` | The child's foreign key becomes NULL |
| `SET DEFAULT` | The child's foreign key becomes its default value |

> **Common mistake:** Using `ON DELETE CASCADE` everywhere because it makes deletes "just work". One `DELETE FROM hospitals WHERE id = 3` can then silently remove thousands of requests, acceptances and donation records, which might be legal medical history. Use `CASCADE` only for rows that truly have no meaning without the parent (such as join-table rows), and `RESTRICT` for everything else.

### Uniqueness with conditions and NULLs

```sql
-- Only one OPEN request per hospital and blood type at a time
CREATE UNIQUE INDEX one_open_request_per_type
  ON blood_requests (hospital_id, blood_type)
  WHERE status = 'open';

-- PostgreSQL 15+: treat NULLs as equal, so only one row may have NULL here
CREATE TABLE device_assignments (
  device_id bigint NOT NULL,
  ended_at  timestamptz,
  UNIQUE NULLS NOT DISTINCT (device_id, ended_at)  -- one active assignment per device
);
```

### Exclusion constraints

An **exclusion constraint** generalises `UNIQUE`: "no two rows may have values that conflict under these operators". The classic use is preventing overlapping time ranges. It needs a GiST index, and the `btree_gist` extension to mix plain equality with ranges.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE ambulance_bookings (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ambulance_id int NOT NULL,
  during       tstzrange NOT NULL,
  -- Same ambulance (=) AND overlapping time (&&) is not allowed
  EXCLUDE USING gist (ambulance_id WITH =, during WITH &&)
);

INSERT INTO ambulance_bookings (ambulance_id, during)
VALUES (1, tstzrange('2026-11-07 10:00+05', '2026-11-07 11:00+05'));

-- Overlaps 10:30-11:00 on the same ambulance: rejected
INSERT INTO ambulance_bookings (ambulance_id, during)
VALUES (1, tstzrange('2026-11-07 10:30+05', '2026-11-07 11:30+05'));
```

```text
ERROR:  conflicting key value violates exclusion constraint
"ambulance_bookings_ambulance_id_during_excl"
```

No amount of application-level checking can guarantee this under concurrency as simply.

### Deferrable constraints

Normally each constraint is checked at the end of each statement. A **deferrable** constraint can wait until `COMMIT`, which helps when you must temporarily break a rule inside a transaction, such as swapping the positions of two items that have a unique `position`.

```sql
ALTER TABLE playlist_items
  ADD CONSTRAINT unique_position UNIQUE (playlist_id, position)
  DEFERRABLE INITIALLY IMMEDIATE;

BEGIN;
SET CONSTRAINTS unique_position DEFERRED;
UPDATE playlist_items SET position = 2 WHERE id = 10;  -- temporarily duplicate
UPDATE playlist_items SET position = 1 WHERE id = 11;
COMMIT;                                                -- checked here: fine
```

### Turning constraint errors into good API responses

Every constraint violation has an SQLSTATE code. Your API should translate them into clear HTTP errors instead of a 500.

| SQLSTATE | Name | Prisma code | Good HTTP response |
|---|---|---|---|
| `23505` | unique_violation | `P2002` | 409 Conflict ("phone already registered") |
| `23503` | foreign_key_violation | `P2003` | 400 or 409 ("hospital does not exist") |
| `23502` | not_null_violation | `P2011` | 400 Bad Request |
| `23514` | check_violation | (raw database error) | 400 Bad Request |
| `23P01` | exclusion_violation | (raw database error) | 409 Conflict ("ambulance already booked") |
| `40001` | serialization_failure | `P2034` | Retry, then 409 or 503 |
| `40P01` | deadlock_detected | `P2034` | Retry |

```typescript
// prisma-exception.filter.ts : map Prisma errors to HTTP responses in NestJS
import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(err: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const map: Record<string, [number, string]> = {
      P2002: [HttpStatus.CONFLICT, 'A record with this value already exists'],
      P2003: [HttpStatus.BAD_REQUEST, 'A related record does not exist'],
      P2025: [HttpStatus.NOT_FOUND, 'Record not found'],
    };
    const [status, message] = map[err.code] ?? [
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Database error',
    ];
    // err.meta often names the field or constraint; log it, but do not leak internals
    res.status(status).json({ statusCode: status, message });
  }
}
```

> **Difference:** **Constraint vs application validation.** Application validation (class-validator, Zod) gives friendly, field-level messages before a request reaches the database, but it can be bypassed and it cannot see other concurrent requests. Constraints are enforced for every client and every transaction, cannot be raced, but produce low-level errors. Use both: validate in the app for user experience, and constrain in the database for correctness.

> **In one line:** Constraints are rules the database enforces on every write from every client, so they catch both bugs and race conditions that application checks miss.

## 29.9 Connection pooling

### Why connections are expensive

Section 29.1 showed that each connection is a separate PostgreSQL process. Opening one involves a TCP handshake, often a TLS handshake, authentication, and starting a process. That can take tens of milliseconds. Each idle connection also holds memory on the server. And `max_connections` is usually 100 to a few hundred.

Now look at how a modern app connects:

```text
 NestJS on 4 containers × Prisma pool of 10      =  40 connections
 Next.js serverless functions: 200 concurrent,
   each opening its own connection               = 200 connections
 Workers, cron jobs, Prisma Studio, psql         =  15 connections
                                                   ─────────────────
                                                    255  > max 100
 → FATAL: sorry, too many clients already
```

> **The problem it solved:** Applications that opened a new database connection per request wasted time on handshakes and, under load, exhausted the server's connection limit. **Connection pooling** keeps a small set of open connections and lends them to requests. Pools exist inside application drivers (the `pg` library's `Pool`, Prisma's built-in pool) and as separate proxy servers. **PgBouncer**, a lightweight PostgreSQL connection pooler first released in 2007 by Skype's engineering team, became the standard standalone pooler.

> **Analogy:** In the hospital, visitors used to each get their own personal clerk for the whole visit, even while they sat in the waiting room. A pool is a counter with ten clerks: you take a ticket, a free clerk serves you for one task, then serves the next visitor. Hundreds of visitors, ten clerks, very short queues.

### Two layers of pooling

```text
  app instance 1        app instance 2       serverless fn × 200
  [pool: 10 conns]      [pool: 10 conns]     [1 conn each]
        │                     │                    │
        └──────────┬──────────┴────────────────────┘
                   ▼  up to 1,000 client connections
          ┌───────────────────────┐
          │       PgBouncer       │  port 6432
          │  pool_mode=transaction│
          └──────────┬────────────┘
                     ▼  only 20 real server connections
          ┌───────────────────────┐
          │      PostgreSQL       │  port 5432
          └───────────────────────┘
```

1. **Application pool**: inside each running process. Reuses connections between requests of that process.
2. **External pooler** (PgBouncer, or the pooler built into Supabase, Neon or RDS Proxy): sits in front of PostgreSQL and multiplexes many client connections onto few server connections. Essential when you have many processes or serverless functions.

### PgBouncer pool modes

| Mode | A server connection is held by a client for... | Pros | Cons |
|---|---|---|---|
| Session | The whole client connection | Everything works (session `SET`, `LISTEN`, advisory locks) | Little sharing; similar to no pooler |
| **Transaction** | One transaction | Huge sharing; the usual choice | Session features break (see below) |
| Statement | One statement | Maximum sharing | Multi-statement transactions are impossible |

In **transaction mode**, consecutive transactions from your app may run on different server connections. That breaks anything that relies on **session state**:

- `SET` without `LOCAL` (for example `SET search_path` or `SET statement_timeout`)
- `LISTEN`/`NOTIFY` listeners (section 29.16)
- Session-level advisory locks (`pg_advisory_lock`)
- Temporary tables kept across transactions
- Named prepared statements, unless your PgBouncer version supports them in transaction mode (PgBouncer 1.21 and later can, with `max_prepared_statements` set)

A minimal `pgbouncer.ini`:

```ini
[databases]
; client-facing name = real server
bloodbridge = host=10.0.0.10 port=5432 dbname=bloodbridge

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt

; transaction pooling: a server connection is lent for one transaction
pool_mode = transaction

; how many client connections PgBouncer accepts in total
max_client_conn = 1000

; real PostgreSQL connections per (database, user) pair
default_pool_size = 20

; allow prepared statements in transaction mode (PgBouncer 1.21+)
max_prepared_statements = 100
```

### Prisma and the pool

Prisma Client keeps its own pool. In Prisma versions that use the built-in Rust query engine, you set its size and wait time on the connection URL:

```ini
# .env (Prisma before driver adapters)
# connection_limit: pool size per Prisma Client instance
# pool_timeout: seconds to wait for a free connection before error P2024
DATABASE_URL="postgresql://bb_api:secret@db.internal:5432/bloodbridge?connection_limit=10&pool_timeout=10"

# Through PgBouncer in transaction mode, older Prisma versions also need pgbouncer=true
POOLED_DATABASE_URL="postgresql://bb_api:secret@pgbouncer.internal:6432/bloodbridge?pgbouncer=true"
```

When Prisma uses a **driver adapter** (such as `@prisma/adapter-pg`, the default approach in Prisma 7), the pool belongs to the underlying driver, so you size it there:

```typescript
// prisma.service.ts with the node-postgres driver adapter
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      max: 10,                       // pool size for this process
      idleTimeoutMillis: 30_000,     // close idle connections after 30 s
      connectionTimeoutMillis: 5_000 // fail fast if no connection is free
    });
    super({ adapter });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

Check the exact options for your installed Prisma version; Chapter 31 (Prisma ORM) covers the setup in detail.

> **Warning:** Migrations need a **direct** connection, not a transaction-mode pooler. `prisma migrate deploy` uses advisory locks and session state that PgBouncer in transaction mode can break. Managed providers give you two URLs (for example Neon's "pooled" host with `-pooler` in it and a direct host). Use the pooled URL for the running app and the direct URL for migrations.

### How big should the pool be?

Bigger is not better. PostgreSQL does real work on CPU cores and disks; 500 active connections on an 8-core server just fight each other. A starting formula widely quoted from the PostgreSQL community is:

```text
 connections ≈ (CPU cores × 2) + effective disk spindles
 8-core server with SSD   →  roughly 20 active connections
```

Then work out the budget across your app:

```text
 server max useful active connections     20
 ÷ number of app processes (4 containers)  4
 = Prisma pool size per process            5
```

> **Common mistake:** Creating a new `PrismaClient` in every request handler or every serverless invocation. Each instance opens its own pool. Use one shared instance per process (NestJS's `PrismaService` is a singleton provider; in Next.js, cache it on `globalThis` in development to survive hot reloads).

> **Difference:** **Application pool vs PgBouncer.** An application pool shares connections between requests **inside one process**. PgBouncer shares connections between **all processes and machines**, so a hundred serverless functions can use twenty real connections. A long-running NestJS service with a few instances is often fine with only the Prisma pool; serverless Next.js or many workers need an external pooler.

> **In one line:** Database connections are expensive processes, so keep a small, shared pool in each app and put a pooler such as PgBouncer in front of PostgreSQL when many processes or serverless functions connect.

> **Looking ahead:** Serverless functions and edge runtimes open and close connections far more often than long-running servers do. Hosting platforms have responded with poolers built into the database service and with drivers that talk to PostgreSQL over HTTP or WebSockets. Expect pooling to become something most developers configure rather than run themselves, and expect poolers to support more session features in transaction mode. PostgreSQL's own cost per connection is unlikely to vanish soon. What to learn now: know the difference between session and transaction pooling, and which features, such as prepared statements and `SET`, can break under each mode.

## 29.10 Roles, privileges and least privilege

In PostgreSQL, users and groups are both **roles**. A role with `LOGIN` can connect, so it acts as a user. A role without `LOGIN` acts as a group that other roles join. **Privileges** (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `CREATE`, `USAGE` and so on) are granted to roles.

The principle of **least privilege** says each piece of software gets only the permissions it needs. If ScamShield AI's analytics dashboard is hacked, its database user should be able to read reports, not drop tables.

```sql
-- 1. Group roles (NOLOGIN) that describe permissions
CREATE ROLE app_readwrite NOLOGIN;
CREATE ROLE app_readonly  NOLOGIN;

-- 2. Lock down the defaults: nobody can create objects in public by accident
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE bloodbridge FROM PUBLIC;

-- 3. Grant what each group needs
GRANT CONNECT ON DATABASE bloodbridge TO app_readwrite, app_readonly;
GRANT USAGE ON SCHEMA public TO app_readwrite, app_readonly;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_readwrite;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_readwrite;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO app_readonly;

-- 4. Make future tables (created by the migration role) get the same grants
ALTER DEFAULT PRIVILEGES FOR ROLE bb_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_readwrite;
ALTER DEFAULT PRIVILEGES FOR ROLE bb_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_readwrite;
ALTER DEFAULT PRIVILEGES FOR ROLE bb_migrator IN SCHEMA public
  GRANT SELECT ON TABLES TO app_readonly;

-- 5. Login roles (users) that inherit from groups
CREATE ROLE bb_migrator LOGIN PASSWORD 'from-a-secret-manager';  -- owns schema objects
CREATE ROLE bb_api      LOGIN PASSWORD 'from-a-secret-manager' IN ROLE app_readwrite;
CREATE ROLE bb_metabase LOGIN PASSWORD 'from-a-secret-manager' IN ROLE app_readonly;

-- 6. Safety limits per role
ALTER ROLE bb_api SET statement_timeout = '5s';
ALTER ROLE bb_metabase SET statement_timeout = '60s';
ALTER ROLE bb_metabase CONNECTION LIMIT 5;
```

(In a real script, create `bb_migrator` before step 4, because `ALTER DEFAULT PRIVILEGES FOR ROLE` needs the role to exist. The order here groups ideas for reading.)

| Role | Used by | Can do |
|---|---|---|
| `postgres` (superuser) | Emergencies only | Everything, bypasses all checks |
| `bb_migrator` | `prisma migrate deploy` in CI | Create and alter tables (owns them) |
| `bb_api` | The NestJS API at runtime | Read and write rows, no DDL |
| `bb_metabase` | Dashboards and analysts | Read only, with a time limit |

> **Warning:** Never let your application connect as `postgres` or any superuser. A single SQL injection bug then lets an attacker read every database on the server, drop tables, and even run operating-system commands with `COPY ... FROM PROGRAM`. Store passwords in a secret manager or the platform's environment variables, never in Git.

### Row-level security

**Row-level security (RLS)** adds a `WHERE` clause that the database applies to every query for a role, so a user can only see their own rows. Supabase builds its whole security model on it.

```sql
ALTER TABLE pharmacy_stock ENABLE ROW LEVEL SECURITY;

-- Pharmacy staff only see and change stock of their own pharmacy.
-- The API sets app.pharmacy_id at the start of each transaction.
CREATE POLICY stock_own_pharmacy ON pharmacy_stock
  USING (pharmacy_id = current_setting('app.pharmacy_id')::bigint)
  WITH CHECK (pharmacy_id = current_setting('app.pharmacy_id')::bigint);
```

```sql
BEGIN;
SET LOCAL app.pharmacy_id = '17';   -- LOCAL: only for this transaction (pooler-safe)
SELECT * FROM pharmacy_stock;       -- only pharmacy 17's rows
COMMIT;
```

Table owners and superusers bypass RLS unless you use `ALTER TABLE ... FORCE ROW LEVEL SECURITY`.

> **Difference:** **GRANT vs row-level security.** `GRANT` decides **which tables and actions** a role may use at all. Row-level security decides **which rows** of a table a role sees once it has access. Use grants for every system; add RLS when many tenants or users share the same tables and you want the database to enforce the separation.

> **In one line:** Give each program its own role with only the privileges it needs, keep superusers for emergencies, and use row-level security when the database itself must separate tenants.

## 29.11 Backups and point-in-time recovery

A backup you have never restored is a hope, not a backup. Disasters you must plan for: a bad migration, a buggy `DELETE` without `WHERE`, a compromised account, a disk failure, a region outage.

Two numbers define your plan:

- **RPO** (Recovery Point Objective): how much data you can afford to lose, for example "at most 5 minutes".
- **RTO** (Recovery Time Objective): how long you can be down while restoring, for example "under 1 hour".

### Logical backups: pg_dump and pg_restore

`pg_dump` connects like a normal client and writes the database as SQL commands or an archive. It takes a consistent snapshot (using MVCC) while the database stays online.

```bash
# Custom format (-Fc): compressed, lets pg_restore pick objects and run in parallel
pg_dump -Fc -h db.internal -U bb_migrator -d bloodbridge -f bloodbridge_2026-11-07.dump

# Plain SQL file: human-readable, restore with psql
pg_dump -h db.internal -U bb_migrator -d bloodbridge --no-owner -f bloodbridge.sql

# Directory format (-Fd) with 4 parallel jobs: fastest for big databases
pg_dump -Fd -j 4 -h db.internal -U bb_migrator -d bloodbridge -f bloodbridge_dir

# Only the schema, or only one table
pg_dump -h db.internal -U bb_migrator -d bloodbridge --schema-only -f schema.sql
pg_dump -Fc -h db.internal -U bb_migrator -d bloodbridge -t donors -f donors.dump

# Roles and other cluster-wide objects are not in pg_dump; use pg_dumpall
pg_dumpall -h db.internal -U postgres --roles-only -f roles.sql
```

```bash
# Restore into a fresh, empty database
createdb -h staging.internal -U postgres bloodbridge_restore
pg_restore -h staging.internal -U postgres -d bloodbridge_restore -j 4 --no-owner \
  bloodbridge_2026-11-07.dump

# List what is inside an archive, and restore just one table
pg_restore -l bloodbridge_2026-11-07.dump | head
pg_restore -h staging.internal -U postgres -d bloodbridge_restore -t donors \
  bloodbridge_2026-11-07.dump

# Plain SQL dumps are restored with psql, stopping at the first error
psql -h staging.internal -U postgres -d bloodbridge_restore -v ON_ERROR_STOP=1 -f bloodbridge.sql
```

> **Tip:** Use a `pg_dump` version equal to or newer than the server version. An older `pg_dump` refuses to dump a newer server. On a laptop with PostgreSQL 18 client tools you can dump servers running 16, 17 or 18.

Chapter 3 (The Terminal and Linux) built a cron script for nightly dumps. In production, also copy dumps off the server (to S3 or R2), encrypt them, keep a retention policy (for example 7 daily, 4 weekly, 12 monthly), and **restore one automatically every week** to prove it works.

### Physical backups, WAL archiving and PITR

A nightly `pg_dump` has an RPO of up to 24 hours: a mistake at 17:00 loses everything since last night. **Point-in-time recovery (PITR)** fixes that using the WAL from section 29.1.

```text
 Sunday 02:00            continuous WAL archive                Wed 17:03
 base backup ───► [wal][wal][wal][wal][wal][wal][wal] ... ► DROP TABLE!
      │
      └ restore base backup, replay WAL up to Wed 17:02:59, stop
```

1. Take a **base backup**: a copy of the data files (`pg_basebackup`, or a tool such as pgBackRest or WAL-G).
2. **Archive** every finished WAL file to safe storage (`archive_mode = on`, `archive_command` or the tool's agent).
3. To recover, restore the base backup and replay WAL up to a chosen moment with `recovery_target_time`.

```ini
# postgresql.conf on a self-managed server, using WAL-G as an example
wal_level = replica
archive_mode = on
archive_command = 'wal-g wal-push %p'

# During recovery (in postgresql.conf, plus an empty recovery.signal file)
restore_command = 'wal-g wal-fetch %f %p'
recovery_target_time = '2026-11-07 17:02:59+05'
```

On managed services this is a button: RDS, Neon, Supabase (on paid plans) and others keep base backups and WAL and let you restore, or branch, to any second within a retention window.

> **Difference:** **Logical vs physical backup.** A logical backup (`pg_dump`) stores SQL-level content: portable across PostgreSQL versions and machine types, can restore a single table, but is slow for huge databases and only captures one moment. A physical backup copies the data files and WAL: fast to restore, supports point-in-time recovery, but only to the same major version. Use physical backups with PITR for disaster recovery, and logical dumps for portability, migrations between providers and table-level restores.

> **Warning:** A replica is **not** a backup. If someone runs `DELETE FROM donors;`, the replica deletes the donors a few milliseconds later. Only backups taken before the mistake, or PITR, can bring them back.

> **In one line:** Use `pg_dump`/`pg_restore` for portable logical backups and base backups plus archived WAL for point-in-time recovery, and test restores regularly because an untested backup may not work.

> **From the past:** In 1998, during the making of **Toy Story 2** at **Pixar**, a delete command was run by mistake on the server that held the film's files, and characters, sets and scenes began to disappear. By the time someone stopped it, much of the film was gone. The team turned to its backups and found that they had been failing for some time without anyone noticing. The film was saved because **Galyn Susman**, the supervising technical director, had been working from home after having a baby and kept a recent copy on her home computer. The team carefully brought that computer to the studio and restored the film from it. The lesson for you: a backup is only real once you have restored it, so test restores on a schedule and alert when a backup job fails.

## 29.12 Replication and read replicas

**Replication** keeps copies of a database on other servers. It gives you **high availability** (a standby can take over if the primary dies) and **read scaling** (send read queries to replicas).

### Streaming (physical) replication

The primary sends its WAL to each **standby** as it is written. The standby replays it, so it is a byte-for-byte copy that accepts only read queries. PostgreSQL has had built-in streaming replication since version 9.0 (2010).

```text
          writes + reads                     reads only
 API ───────────────────► PRIMARY ── WAL ──► REPLICA 1  ◄── dashboards
                             │
                             └────── WAL ──► REPLICA 2  ◄── reports
```

| Option | Behaviour | Trade-off |
|---|---|---|
| Asynchronous (default) | Primary commits without waiting for replicas | Fast; the newest commits can be lost if the primary dies |
| Synchronous (`synchronous_standby_names`) | Commit waits until a replica confirms | No data loss on failover; every commit is slower |

### Logical replication

**Logical replication** (built in since version 10) sends row-level changes for chosen tables through **publications** and **subscriptions**. The subscriber is a normal writable database and can even run a different major version, which makes it useful for upgrades with little downtime and for copying some tables into an analytics database.

```sql
-- On the source
CREATE PUBLICATION nox_pub FOR TABLE devices, alerts;

-- On the target (tables must already exist with the same columns)
CREATE SUBSCRIPTION nox_sub
  CONNECTION 'host=primary.internal dbname=nox user=replicator password=...'
  PUBLICATION nox_pub;
```

### Replication lag and read-your-writes

Asynchronous replicas are slightly behind, usually milliseconds and sometimes seconds under heavy load.

```sql
-- On the primary: how far behind is each replica?
SELECT client_addr, state, replay_lag FROM pg_stat_replication;

-- On a replica
SELECT now() - pg_last_xact_replay_timestamp() AS lag;
```

> **Common mistake:** Sending a read to a replica straight after a write on the primary. A donor updates her phone number, the app redirects to her profile, the profile is read from a replica that has not replayed the change yet, and she sees the old number. Route reads that must see the user's own fresh writes to the primary (for example for a few seconds after a write), and send reads that tolerate slight staleness, such as dashboards and search, to replicas.

Prisma supports replicas through the `@prisma/extension-read-replicas` extension, which sends reads to replicas and writes to the primary, with `$primary()` to force a read onto the primary.

> **Difference:** **Physical vs logical replication.** Physical (streaming) replication copies the whole cluster block by block, the replica is read-only and must run the same major version; it is used for failover and read replicas. Logical replication copies row changes for selected tables to a writable database that may run a different version; it is used for upgrades, partial copies and feeding other systems.

> **In one line:** Replication streams WAL or row changes to other servers for failover and read scaling, but replicas lag slightly and never replace backups.

> **Looking ahead:** Several managed services, such as Amazon Aurora and Neon, already split PostgreSQL into compute nodes and a shared storage layer that keeps the WAL and pages. This design makes replicas faster to add, lets compute scale to zero, and allows copy-on-write **branches** of a whole database for testing. Expect more providers to offer it, and expect database branching to become a normal part of development workflows. What to learn now: understand classic streaming replication and replication lag, because the same ideas, the WAL and read-your-writes, still explain how these newer systems behave.

## 29.13 Partitioning

When one table grows to hundreds of millions of rows, such as NOX's GPS history, everything gets heavier: indexes grow, VACUUM takes hours, and deleting old data with `DELETE` creates mountains of dead tuples. **Partitioning** splits one logical table into several physical tables, called **partitions**, by a key. Declarative partitioning arrived in PostgreSQL 10 (2017).

```sql
-- The parent table holds no rows itself
CREATE TABLE device_positions (
  device_id   bigint      NOT NULL,
  recorded_at timestamptz NOT NULL,
  lat         double precision NOT NULL,
  lng         double precision NOT NULL,
  speed_kmh   real,
  PRIMARY KEY (device_id, recorded_at)  -- must include the partition key
) PARTITION BY RANGE (recorded_at);

-- One partition per month (lower bound included, upper bound excluded)
CREATE TABLE device_positions_2026_10 PARTITION OF device_positions
  FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE device_positions_2026_11 PARTITION OF device_positions
  FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');

-- An index on the parent is created on every partition automatically
CREATE INDEX ON device_positions (recorded_at);
```

```text
 device_positions (parent, PARTITION BY RANGE recorded_at)
 ├── device_positions_2026_10   Oct rows
 ├── device_positions_2026_11   Nov rows   ◄ inserts go here now
 └── device_positions_2026_12   (create before December starts!)
```

Queries filtered on the partition key only touch the matching partitions. This is **partition pruning**, and `EXPLAIN` shows only the partitions it scans:

```sql
EXPLAIN SELECT count(*) FROM device_positions
WHERE recorded_at >= '2026-11-05' AND recorded_at < '2026-11-06';
-- The plan scans device_positions_2026_11 only
```

Dropping old data becomes instant instead of a giant `DELETE`:

```sql
-- Keep 12 months of history: remove a whole month in milliseconds
ALTER TABLE device_positions DETACH PARTITION device_positions_2025_10;
DROP TABLE device_positions_2025_10;   -- or archive it first with pg_dump -t
```

| Strategy | Splits by | Example |
|---|---|---|
| `RANGE` | Ranges of values, usually time | Positions per month, logs per day |
| `LIST` | Explicit values | Orders per country or region |
| `HASH` | Hash of the key modulo N | Spreading a huge table evenly across 16 partitions |

> **Common mistake:** Partitioning a 2-million-row table "for performance". Partitioning adds planning overhead, rules for primary keys and unique constraints (they must include the partition key), and the chore of creating future partitions (the `pg_partman` extension or a scheduled job can automate it). It pays off for very large tables, usually tens of millions of rows or more, with a natural key such as time that most queries filter on.

> **Difference:** **Partitioning vs sharding.** Partitioning splits a table into pieces **on the same server**; PostgreSQL routes rows and prunes partitions for you. Sharding splits data across **different servers**, each holding part of the data, which needs extra software (such as the Citus extension) or application logic. Partition first; shard only when one server truly cannot cope.

> **In one line:** Partitioning splits one huge table into smaller physical tables by a key such as month, so queries scan only relevant pieces and old data is dropped instantly.

## 29.14 Extensions: PostGIS, pg_trgm, pgcrypto and pgvector

**Extensions** add new data types, functions, operators and index types to PostgreSQL. They are a big reason teams choose it.

```sql
SELECT name, default_version FROM pg_available_extensions ORDER BY name;  -- installable
CREATE EXTENSION IF NOT EXISTS pg_trgm;                                   -- enable in this database
\dx                                                                       -- psql: list enabled
```

Some extensions ship with PostgreSQL (`pg_trgm`, `pgcrypto`, `btree_gist`, `pg_stat_statements`); others, such as PostGIS and pgvector, must be installed on the server first. Managed providers pre-install the popular ones.

### PostGIS: BloodBridge radius search

**PostGIS** adds geographic types and hundreds of spatial functions. The `geography` type measures on the curved Earth in **metres**.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE donors ADD COLUMN location geography(Point, 4326);  -- 4326 = GPS lat/lng (WGS 84)

-- ST_MakePoint takes LONGITUDE first, then latitude
UPDATE donors SET location = ST_SetSRID(ST_MakePoint(74.3587, 31.5204), 4326)::geography
WHERE id = 42;

CREATE INDEX donors_location_gist ON donors USING gist (location);

-- Eligible O- donors within 10 km of the hospital, nearest first
SELECT id, name,
       round(ST_Distance(location, h.pt)) AS metres
FROM donors,
     (SELECT ST_SetSRID(ST_MakePoint(74.3436, 31.5497), 4326)::geography AS pt) h
WHERE blood_type = 'O-'
  AND (last_donated_at IS NULL OR last_donated_at <= current_date - 90)  -- 90-day cooldown
  AND ST_DWithin(location, h.pt, 10000)   -- uses the GiST index
ORDER BY location <-> h.pt                 -- index-assisted nearest-neighbour order
LIMIT 50;
```

> **Common mistake:** Writing `ST_MakePoint(lat, lng)`. PostGIS uses (x, y) = (longitude, latitude). Lahore swapped becomes a point in the Indian Ocean area, and every radius search returns nothing. Google Maps and most mobile APIs give you `lat, lng`, so swap them deliberately and name your variables clearly.

> **Real-world example:** BloodBridge first loaded every donor into Node.js and computed the Haversine distance in JavaScript: 120,000 rows over the network per request. With PostGIS, `ST_DWithin` on a GiST index returns only the 50 nearest eligible donors in a few milliseconds, and the 90-day cooldown and blood-type filters run in the same query.

### pg_trgm: fuzzy search for Pillpoint

`pg_trgm` splits text into **trigrams** (groups of three characters) and measures similarity, so "panadol", "Panadool" and "panadl" match. A GIN trigram index also speeds up `ILIKE '%...%'`.

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX medicines_name_trgm ON medicines USING gin (name gin_trgm_ops);

SELECT name, similarity(name, 'panadl') AS score
FROM medicines
WHERE name % 'panadl'           -- similar above pg_trgm.similarity_threshold (0.3)
ORDER BY score DESC
LIMIT 10;

SELECT name FROM medicines WHERE name ILIKE '%amox%';  -- also uses the trigram index
```

### UUIDs and pgcrypto

```sql
-- Built in since PostgreSQL 13: random (version 4) UUIDs
SELECT gen_random_uuid();

-- PostgreSQL 18 adds uuidv7(): time-ordered UUIDs that index much better
SELECT uuidv7();

-- pgcrypto: hashing and encryption functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
SELECT encode(digest('hello', 'sha256'), 'hex');
```

The older `uuid-ossp` extension (`uuid_generate_v4()`) is no longer needed for random UUIDs. Hash user passwords in your application with bcrypt or Argon2 (Chapter 24, NestJS in Production), not in SQL, so plain passwords never travel to the database or its logs.

> **Difference:** **bigint identity vs UUID primary keys.** A `bigint` identity is small (8 bytes), fast and sorted by insertion, but reveals counts ("order 1043") and must be generated by the database. A UUID (16 bytes) can be created anywhere, even offline in a Flutter app, and reveals nothing, but random v4 UUIDs scatter inserts across the B-tree. Time-ordered UUIDv7 keeps most of the benefits of both.

### pgvector: a preview

`pgvector` adds a `vector` type and nearest-neighbour search over **embeddings**, lists of numbers that represent meaning (Volume 2, Chapter 7, Embeddings, Vector Databases and RAG).

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE scam_examples (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message   text NOT NULL,
  label     text NOT NULL,
  embedding vector(1536)              -- size depends on the embedding model
);

CREATE INDEX ON scam_examples USING hnsw (embedding vector_cosine_ops);

-- The 5 known messages most similar to a new one ($1 is the new message's embedding)
SELECT message, label, embedding <=> $1 AS cosine_distance
FROM scam_examples ORDER BY embedding <=> $1 LIMIT 5;
```

> **Real-world example:** ScamShield AI can store thousands of labelled Urdu and English scam messages with embeddings. Before asking the OpenAI API for a verdict, the FastAPI service fetches the 5 most similar known scams with pgvector and includes them in the prompt, all in the same PostgreSQL database that holds users and reports.

> **In one line:** Extensions turn PostgreSQL into a geospatial, fuzzy-search and vector database, so many apps never need a second database.

> **Looking ahead:** pgvector has become one of the most widely offered PostgreSQL extensions, and most managed PostgreSQL services now include it. Its index types and filtering have improved quickly, and other extensions compete with it on speed. Expect PostgreSQL to stay the default choice for vector search in small and medium AI apps, with dedicated vector databases kept for very large collections. What to learn now: how embeddings, distance operators and approximate indexes work, which Volume 2, Chapter 7 covers, and how to combine a vector search with normal `WHERE` filters in one query.

## 29.15 Full-text search

`ILIKE '%blood%'` finds substrings, but it does not understand words: it cannot match "donating" to "donate" or rank results. **Full-text search** splits text into normalised words called **lexemes** and searches them.

```sql
SELECT to_tsvector('english', 'Donors are donating blood today');
-- 'blood':4 'donat':3 'donor':1 'today':5   (stop word "are" removed, words stemmed)

SELECT to_tsvector('english', 'Donors are donating blood')
       @@ websearch_to_tsquery('english', 'donate blood');   -- true
```

Store the vector in a generated column with a GIN index:

```sql
ALTER TABLE medicines ADD COLUMN search tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) STORED;

CREATE INDEX medicines_search_gin ON medicines USING gin (search);

-- websearch_to_tsquery understands "quotes", OR and -minus like a search engine
SELECT name, ts_rank(search, q) AS rank
FROM medicines, websearch_to_tsquery('english', 'pain relief -aspirin') q
WHERE search @@ q
ORDER BY rank DESC
LIMIT 20;
```

The `english` configuration stems English words. For Urdu or mixed Roman Urdu text there is no built-in stemmer, so use the `simple` configuration (lowercases, no stemming) and combine it with `pg_trgm` for typos.

> **Difference:** **Full-text search vs pg_trgm.** Full-text search understands **words**: stemming, stop words, ranking and boolean queries over long text such as descriptions. `pg_trgm` understands **character similarity**: typos and partial words in short strings such as medicine or person names. Pillpoint uses trigrams for the medicine name box and full-text search for descriptions.

> **Note:** PostgreSQL search is good enough for most apps with up to millions of documents. Dedicated engines such as Elasticsearch, OpenSearch, Meilisearch or Typesense add typo tolerance, facets and relevance tuning at the cost of another system to keep in sync.

> **In one line:** Full-text search turns text into indexed, stemmed words, giving ranked word-aware search inside PostgreSQL without a separate search engine.

## 29.16 LISTEN and NOTIFY

PostgreSQL has a small built-in publish/subscribe system. A session runs `LISTEN channel`; any session can run `NOTIFY channel, 'payload'` (or `SELECT pg_notify('channel', 'payload')`). Listeners receive the message when the notifying transaction **commits**, and never if it rolls back.

```sql
-- Trigger: announce every new alert in NOX
CREATE OR REPLACE FUNCTION notify_new_alert() RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('nox_alerts', json_build_object(
    'id', NEW.id, 'deviceId', NEW.device_id, 'type', NEW.type)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER alerts_notify AFTER INSERT ON alerts
FOR EACH ROW EXECUTE FUNCTION notify_new_alert();
```

A Node.js listener that forwards alerts to Socket.IO clients (Chapter 25, Real-Time Systems with WebSockets and Socket.IO):

```typescript
import { Client } from 'pg';
import type { Server } from 'socket.io';

export async function forwardAlerts(io: Server) {
  // A dedicated, DIRECT connection: LISTEN does not work through a transaction pooler
  const client = new Client({ connectionString: process.env.DIRECT_DATABASE_URL });
  await client.connect();
  await client.query('LISTEN nox_alerts');

  client.on('notification', (msg) => {
    if (!msg.payload) return;
    const alert = JSON.parse(msg.payload) as { id: number; deviceId: number; type: string };
    io.to(`device:${alert.deviceId}`).emit('alert', alert);
  });

  client.on('error', (err) => {
    console.error('LISTEN connection lost', err);
    process.exit(1); // let the process manager restart and re-LISTEN
  });
}
```

Limits: payloads must be under 8000 bytes (send an ID, not the whole row), and messages are **not stored**: a listener that is disconnected misses them. For durable events use a table that consumers read with `SKIP LOCKED`, or a queue such as Redis streams.

> **Difference:** **LISTEN/NOTIFY vs a message queue.** LISTEN/NOTIFY is instant, transactional and needs no extra infrastructure, but it delivers only to currently connected listeners and keeps no history. A message queue (Redis, RabbitMQ, Kafka) stores messages until consumers acknowledge them. Use NOTIFY to wake up listeners, and a table or queue as the source of truth.

> **In one line:** LISTEN/NOTIFY sends small messages from committed transactions to connected listeners, ideal for nudging a real-time server but not a durable queue.

## 29.17 Monitoring with pg_stat_statements

`pg_stat_statements` records statistics for every distinct query shape (parameters replaced by `$1`, `$2`): how often it ran, total and average time, and rows returned. It is the first place to look when "the database is slow".

```ini
# postgresql.conf (managed services usually enable this already)
shared_preload_libraries = 'pg_stat_statements'
```

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Top 10 queries by TOTAL time: where the database really spends its effort
SELECT calls,
       round(total_exec_time::numeric, 0) AS total_ms,
       round(mean_exec_time::numeric, 2)  AS mean_ms,
       rows,
       left(query, 70)                    AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;

SELECT pg_stat_statements_reset();  -- start a fresh measurement window
```

Other views and settings worth knowing:

| Look at | Tells you |
|---|---|
| `pg_stat_activity` | Every connection now: state, current query, waits, transaction age |
| `pg_stat_user_tables` | Seq vs index scans per table, dead tuples, last (auto)vacuum |
| `pg_stat_user_indexes` | How often each index is used (find unused ones) |
| `pg_stat_database` | Commits, rollbacks, cache hits vs reads, deadlocks, temp files |
| `pg_stat_replication` | Replica state and lag |
| `log_min_duration_statement = 500` | Logs every statement slower than 500 ms |
| `auto_explain` extension | Logs the plan of slow queries automatically |

```sql
-- Cache hit ratio: on a busy OLTP database you want this near 0.99
SELECT sum(blks_hit)::numeric / nullif(sum(blks_hit) + sum(blks_read), 0) AS hit_ratio
FROM pg_stat_database;

-- Size of the biggest tables including indexes and TOAST
SELECT relname, pg_size_pretty(pg_total_relation_size(relid)) AS total
FROM pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC LIMIT 5;
```

Set safety limits so one bad query cannot hurt everyone:

```sql
ALTER ROLE bb_api SET statement_timeout = '5s';                 -- kill runaway queries
ALTER ROLE bb_api SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE bb_api SET lock_timeout = '2s';
```

> **Tip:** Alert on a few signals, not hundreds: connections used vs `max_connections`, replication lag, disk free, the age of the oldest transaction, transaction ID age, and p95 query latency. Most managed providers expose these as graphs (RDS Performance Insights, Supabase reports, Neon monitoring), and tools such as Grafana with `postgres_exporter` work for self-hosted servers.

> **In one line:** `pg_stat_statements` ranks queries by total cost, and the `pg_stat_*` views plus timeouts let you see and limit what the database is doing.

## 29.18 Managed PostgreSQL

Running PostgreSQL yourself means handling installation, upgrades, backups, PITR, replicas, failover, monitoring, security patches and disk space. A **managed** service does most of that for a monthly price.

| Service | Strengths | Things to know |
|---|---|---|
| **Neon** | Serverless Postgres: storage separated from compute, scales to zero, instant **branches** of the database for previews and tests | Cold start after idle; use the pooled host for apps and the direct host for migrations |
| **Supabase** | Postgres plus auth, storage, realtime, auto-generated APIs and RLS-based security; built-in pooler | Lean on RLS if clients query it directly; still a normal Postgres for Prisma |
| **Railway** | Very simple: a Postgres service next to your NestJS service, private networking | You choose and manage backup policy and sizing more yourself |
| **Amazon RDS / Aurora** | Mature, Multi-AZ failover, read replicas, PITR, Performance Insights, RDS Proxy | More configuration (VPC, security groups, parameter groups); costs add up |
| Others | Google Cloud SQL, Azure Database for PostgreSQL, DigitalOcean, Render, Crunchy Bridge, Aiven | Compare backups, PITR window, extensions, region, price |

Before you choose, check: available PostgreSQL versions and extensions (PostGIS, pgvector), the region (close to your API and users; NOX's API and database should be in the same region), connection limits and pooling, backup retention and PITR, how failover works, and what happens to your bill when traffic spikes.

> **Real-world example:** A sensible setup for BloodBridge: Neon for development and preview branches, so every pull request gets its own database copy for tests, and RDS or a paid Supabase or Neon plan in a nearby region for production, with PITR enabled, a read replica for the admin dashboard, and nightly `pg_dump` copies to separate storage as an extra safety net.

> **Difference:** **Managed vs self-hosted PostgreSQL.** Self-hosting on a VPS is cheapest per gigabyte and gives full control of settings and extensions, but you own backups, failover, upgrades and 3 a.m. pages. Managed services cost more and limit some settings, but give you tested backups, PITR and failover from day one. For a small team, managed is almost always the right default.

## 29.19 MySQL and how it differs

> **The problem it solved:** MySQL was created in Sweden in the mid-1990s by Michael "Monty" Widenius, David Axmark and Allan Larsson of the company MySQL AB. It was fast, free and simple at a time when databases were expensive, and it became the "M" in the LAMP stack (Linux, Apache, MySQL, PHP) behind much of the early web, including WordPress. Sun Microsystems bought MySQL AB in 2008, and Oracle acquired Sun in 2010. Worried about Oracle's control, Widenius started the **MariaDB** fork. MySQL remains one of the most used databases in the world.

### Storage engines

MySQL has a pluggable **storage engine** layer. **InnoDB** has been the default since MySQL 5.5 and is what you should use: transactions, row-level locking, foreign keys, crash recovery and MVCC. The old **MyISAM** engine has no transactions and no foreign keys; you meet it only in legacy systems.

### Same idea, different syntax

```sql
-- MySQL 8
CREATE TABLE donors (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  phone       VARCHAR(15)  NOT NULL UNIQUE,
  blood_type  ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-') NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,          -- BOOLEAN is an alias for this
  profile     JSON,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Upsert
INSERT INTO donors (name, phone, blood_type) VALUES ('Sara', '03001110000', 'B+')
ON DUPLICATE KEY UPDATE name = VALUES(name);
-- (MySQL 8.0.19+ prefers a row alias: VALUES (...) AS new ... UPDATE name = new.name)
```

```sql
-- PostgreSQL equivalent
CREATE TABLE donors (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        varchar(100) NOT NULL,
  phone       varchar(15)  NOT NULL UNIQUE,
  blood_type  text NOT NULL CHECK (blood_type IN ('A+','A-','B+','B-','O+','O-','AB+','AB-')),
  is_active   boolean NOT NULL DEFAULT true,
  profile     jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO donors (name, phone, blood_type) VALUES ('Sara', '03001110000', 'B+')
ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
RETURNING id;
```

| Topic | PostgreSQL | MySQL (InnoDB, 8.x) |
|---|---|---|
| Auto IDs | `GENERATED ... AS IDENTITY`, `serial` | `AUTO_INCREMENT` |
| Upsert | `ON CONFLICT ... DO UPDATE` (and `MERGE` since 15) | `ON DUPLICATE KEY UPDATE` |
| Return written rows | `RETURNING` | Not available; use `LAST_INSERT_ID()` |
| Booleans | Real `boolean` | `TINYINT(1)` alias |
| Time zones | `timestamptz` stores an absolute instant | `TIMESTAMP` (UTC-converted, limited range to 2038) or `DATETIME` (no zone) |
| JSON | `json` and binary `jsonb` with GIN indexes | `JSON` type; index through generated columns or multi-valued indexes |
| Text comparison | Case-sensitive by default | Usually case-**insensitive** (the default `_ai_ci` collations) |
| Table name case | Folded to lower case unless quoted | Depends on the OS and `lower_case_table_names` |
| Quoting identifiers | `"double quotes"` | `` `backticks` `` |
| Default isolation | Read committed | Repeatable read |
| Transactional DDL | Yes, `ALTER TABLE` can be rolled back | No, DDL commits implicitly |
| `CHECK` constraints | Always enforced | Enforced since 8.0.16 (earlier versions ignored them) |
| Extra index types | GIN, GiST, BRIN, partial, expression | B-tree, full-text, spatial; functional indexes since 8.0.13; no partial indexes |
| Extensions | Rich ecosystem (PostGIS, pgvector, ...) | No equivalent extension system |
| Tools | `psql`, `pg_dump`, pgAdmin | `mysql` client, `mysqldump`, MySQL Workbench |
| Unicode | UTF-8 | Use `utf8mb4`; the old `utf8` (utf8mb3) cannot store emojis |

> **Common mistake:** Assuming `WHERE email = 'Sara@x.com'` behaves the same everywhere. In MySQL with the default collation it matches `sara@x.com` too; in PostgreSQL it does not. Moving an app between them silently changes login and uniqueness behaviour. Decide on case rules explicitly: store emails lowercased, or use `lower()` indexes in PostgreSQL.

### When to choose which

| Choose PostgreSQL when | Choose MySQL when |
|---|---|
| You need geospatial (PostGIS), vectors (pgvector), rich JSON or advanced indexes | The client, host or team already runs MySQL and knows it well |
| Correctness features matter: transactional DDL, rich constraints, serializable isolation | You use an ecosystem built around it (WordPress, many PHP/Laravel hosts) |
| Complex queries, analytics, window functions and CTEs are common | Very simple, read-heavy workloads where its replication tooling is familiar |
| You start a new project with your stack (NestJS, Prisma, FastAPI) | You use MySQL-compatible services such as PlanetScale, Vitess or Aurora MySQL |

> **Difference:** **PostgreSQL vs MySQL.** Both are mature, fast, open-source relational databases that run huge production systems, and Prisma supports both. PostgreSQL is stricter and more feature-rich (types, indexes, extensions, transactional DDL); MySQL is simpler in some areas and very widely hosted. For new projects in this book's stack, PostgreSQL is the default; for client projects, follow what is already in place unless there is a strong reason to move.

> **In one line:** MySQL with InnoDB is a capable relational database with different syntax and defaults (case-insensitive text, repeatable read, no `RETURNING`, no transactional DDL), and PostgreSQL is the better default for new projects that need advanced features.

> **From the past:** In July 2016 **Uber** published a widely read engineering post explaining why it had moved its main storage from PostgreSQL to MySQL. Its reasons included **write amplification**, where an update to one column could force changes to every index on the table, physical WAL replication that was hard to manage across its data centers, and difficult major-version upgrades. PostgreSQL developers answered in public, agreeing with some points and arguing that others came from Uber's unusual design. Some of the pain points were later reduced, for example when built-in logical replication arrived in PostgreSQL 10. The lesson for you: every database has trade-offs that appear only at a certain scale and access pattern. Choose for your own workload, and read migration stories as evidence, not as verdicts.

## 29.20 Putting it all together: BloodBridge's production database

Here is how the ideas in this chapter combine into one production setup for BloodBridge.

```text
 Flutter app ──HTTPS──► NestJS API (3 containers, Prisma pool 5 each)
                              │ pooled URL           │ direct URL
                              ▼                      ▼
                         PgBouncer ─────────► PRIMARY (PostgreSQL + PostGIS)
                                                │  WAL ──► archive (PITR)
 Notification workers ── SKIP LOCKED jobs ──────┤
 Admin dashboard ──── read-only role ───► READ REPLICA
 CI pipeline ──── bb_migrator, lock_timeout ──► PRIMARY (direct)
```

**1. Schema with constraints and the right indexes.**

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE donors (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name            text NOT NULL,
  phone           text NOT NULL UNIQUE,
  blood_type      text NOT NULL
                  CHECK (blood_type IN ('A+','A-','B+','B-','O+','O-','AB+','AB-')),
  location        geography(Point, 4326) NOT NULL,
  last_donated_at date,
  is_available    boolean NOT NULL DEFAULT true
);

-- Radius search only ever looks at available donors: partial GiST index
CREATE INDEX donors_available_location
  ON donors USING gist (location) WHERE is_available;

CREATE TABLE blood_requests (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id     bigint NOT NULL REFERENCES hospitals(id) ON DELETE RESTRICT,
  blood_type      text NOT NULL,
  units_needed    int  NOT NULL CHECK (units_needed BETWEEN 1 AND 20),
  units_fulfilled int  NOT NULL DEFAULT 0,
  status          text NOT NULL DEFAULT 'open'
                  CHECK (status IN ('open','fulfilled','cancelled')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (units_fulfilled BETWEEN 0 AND units_needed)  -- never over-fulfil
);

CREATE INDEX requests_hospital_open_created
  ON blood_requests (hospital_id, created_at DESC) WHERE status = 'open';
```

**2. The matching query, verified with EXPLAIN.**

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, round(ST_Distance(location, $1::geography)) AS metres
FROM donors
WHERE is_available
  AND blood_type = $2
  AND (last_donated_at IS NULL OR last_donated_at <= current_date - 90)
  AND ST_DWithin(location, $1::geography, 10000)
ORDER BY location <-> $1::geography
LIMIT 50;
-- Expect an Index Scan or Bitmap scan on donors_available_location, not a Seq Scan
```

**3. Concurrency-safe acceptance.** The `AcceptanceService` from section 29.7 locks the request with `FOR UPDATE`, and the `CHECK (units_fulfilled BETWEEN 0 AND units_needed)` guarantees that even a bug cannot over-fulfil a request. The primary key on `request_acceptances (request_id, donor_id)` stops a donor accepting twice.

**4. Background work.** Creating a request inserts `notification_jobs` in the same transaction. Workers pull them with `FOR UPDATE SKIP LOCKED`, send FCM pushes outside any long transaction, and mark them done.

**5. Roles and limits.** The API connects as `bb_api` (read/write, no DDL, `statement_timeout = 5s`). Migrations run in CI as `bb_migrator` over the direct URL, with `SET lock_timeout = '3s'` and `CREATE INDEX CONCURRENTLY` for big tables. The dashboard uses `bb_metabase` on the replica.

**6. Backups.** PITR with a 14-day window on the managed provider, plus a nightly `pg_dump -Fc` copied to separate storage, and a weekly job that restores the dump into a scratch database and runs `SELECT count(*)` checks.

**7. Monitoring.** `pg_stat_statements` reviewed weekly for the top 10 queries by total time; alerts on connections, replica lag, disk, and transactions older than 5 minutes.

> **Tip:** Write this kind of one-page "database runbook" for every project you ship: diagram, roles, where backups live, how to restore, how to kill a blocking query. When something breaks at night, you will follow the page instead of searching the internet.

## PostgreSQL production cheat sheet

| Task | Command |
|---|---|
| Show a plan / run and time it | `EXPLAIN ...` / `EXPLAIN (ANALYZE, BUFFERS) ...` |
| Analyse a write safely | `BEGIN; EXPLAIN ANALYZE UPDATE ...; ROLLBACK;` |
| Index without blocking writes | `CREATE INDEX CONCURRENTLY name ON t (col);` |
| Partial / covering / expression index | `... WHERE status = 'open'` / `... INCLUDE (a, b)` / `... (lower(email))` |
| Refresh statistics / clean dead rows | `ANALYZE t;` / `VACUUM (VERBOSE, ANALYZE) t;` |
| Lock rows you will change | `SELECT ... FOR UPDATE;` |
| Queue worker | `... FOR UPDATE SKIP LOCKED LIMIT 1` |
| Stronger isolation | `BEGIN ISOLATION LEVEL SERIALIZABLE;` (retry on `40001`) |
| Safe migration | `SET lock_timeout = '3s';` then the `ALTER` |
| Who is running what | `SELECT pid, state, query FROM pg_stat_activity;` |
| Who blocks whom | `pg_blocking_pids(pid)` |
| Stop a query / a connection | `pg_cancel_backend(pid)` / `pg_terminate_backend(pid)` |
| Top queries | `SELECT ... FROM pg_stat_statements ORDER BY total_exec_time DESC` |
| Dump / restore | `pg_dump -Fc -d db -f x.dump` / `pg_restore -d db -j 4 x.dump` |
| Replica lag | `SELECT replay_lag FROM pg_stat_replication;` |
| Enable an extension | `CREATE EXTENSION IF NOT EXISTS postgis;` |
| Radius search | `ST_DWithin(location, point::geography, metres)` |
| Fuzzy search | `name % 'term'`, `similarity(name, 'term')` |

## Chapter summary

- PostgreSQL runs **one process per connection**, caches 8 kB **pages** in **shared buffers**, and makes commits durable by writing the **WAL** first; checkpoints write data files later.
- **MVCC** keeps several versions of each row, so readers and writers do not block each other. Updates create dead tuples, which **VACUUM** (usually autovacuum) cleans; long transactions block that cleanup.
- **B-tree** is the default index; **GIN** handles `jsonb`, arrays, full-text and trigrams; **GiST** handles geography and ranges; **BRIN** is tiny for huge time-ordered tables. Composite indexes follow the leftmost-prefix rule: equality columns first, range or sort last.
- Partial, covering (`INCLUDE`) and expression indexes target specific queries. Every index slows writes, so remove unused ones and remember to index foreign keys.
- `EXPLAIN ANALYZE` shows real times and rows. Look for big sequential scans with many rows removed, wrong estimates, spilled sorts and nested loops without indexes.
- Optimise by measuring. Fix **N+1** by loading related rows in one batched query or join, and prefer keyset pagination for deep pages.
- PostgreSQL defaults to **read committed**. **Repeatable read** gives one snapshot per transaction; **serializable** also prevents write skew. Both stronger levels require retrying on `40001`.
- `SELECT ... FOR UPDATE` locks rows before you decide; `SKIP LOCKED` builds safe job queues. Consistent lock order and short transactions prevent deadlocks; `lock_timeout` protects migrations.
- **Constraints** (`NOT NULL`, `UNIQUE`, foreign keys, `CHECK`, `EXCLUDE`) enforce correctness for every client and cannot be raced. Map their errors to clear HTTP responses.
- Keep connection pools small and shared; use **PgBouncer** or a provider's pooler for many processes or serverless, and a direct URL for migrations.
- Use separate **roles** with least privilege, never a superuser for the app; add **row-level security** for multi-tenant data.
- Back up with `pg_dump`/`pg_restore` and with base backups plus archived WAL for **PITR**. Test restores. Replicas are not backups.
- **Replication** gives failover and read scaling with some lag; **partitioning** splits huge tables so queries prune and old data drops instantly.
- Extensions add **PostGIS** radius search, **pg_trgm** fuzzy search, UUID functions and **pgvector**; full-text search and **LISTEN/NOTIFY** are built in.
- Monitor with **pg_stat_statements** and the `pg_stat_*` views; managed services (Neon, Supabase, Railway, RDS) handle backups and failover for you.
- **MySQL** (InnoDB) differs in syntax and defaults: `AUTO_INCREMENT`, `ON DUPLICATE KEY UPDATE`, no `RETURNING`, case-insensitive comparisons, repeatable read default, no transactional DDL. PostgreSQL is the default for new projects in this stack.

## Key terms

| Term | Simple meaning |
|---|---|
| Backend process | The PostgreSQL process that serves one client connection |
| Page (block) | The 8 kB unit in which PostgreSQL stores and reads data |
| Tuple | One stored version of a row |
| Heap | A table's main storage, rows in no particular order |
| Shared buffers | PostgreSQL's in-memory cache of pages |
| WAL | Write-ahead log: changes are logged durably before data files change |
| Checkpoint | The moment all changed pages have been written to data files |
| MVCC | Keeping several row versions so readers and writers do not block each other |
| Dead tuple | An old row version no transaction needs any more |
| VACUUM | Cleans dead tuples and makes their space reusable |
| Autovacuum | The background process that runs VACUUM and ANALYZE automatically |
| Bloat | Wasted space in tables and indexes caused by dead tuples |
| HOT update | An update that skips index changes because no indexed column changed |
| Query planner | The part of PostgreSQL that chooses how to run a query |
| Sequential scan | Reading every page of a table |
| Index-only scan | Answering a query from the index alone |
| Bitmap scan | Collecting matching pages from an index, then reading them in disk order |
| Composite index | An index on several columns, sorted by the first, then the next |
| Partial index | An index on only the rows matching a condition |
| Covering index | An index that includes every column a query needs |
| N+1 problem | One query for a list plus one extra query per item |
| Isolation level | How much a transaction is protected from concurrent ones |
| Write skew | Two transactions break a multi-row rule by updating different rows |
| Row lock | A lock that stops others changing a specific row |
| Deadlock | Two transactions each waiting for a lock the other holds |
| Advisory lock | An application-defined lock on a number |
| Exclusion constraint | A rule that no two rows may conflict under given operators |
| Connection pool | A set of reusable open database connections |
| PgBouncer | A lightweight proxy that pools PostgreSQL connections |
| Least privilege | Giving each program only the permissions it needs |
| Row-level security | Policies that limit which rows a role can see or change |
| PITR | Point-in-time recovery: restoring to any moment using archived WAL |
| RPO / RTO | How much data you may lose / how long recovery may take |
| Read replica | A read-only copy of the database kept up to date by replication |
| Replication lag | How far a replica is behind the primary |
| Partitioning | Splitting one table into smaller physical tables by a key |
| Extension | An add-on that gives PostgreSQL new types, functions or indexes |
| PostGIS | The extension for geographic data and spatial queries |
| Trigram | A group of three characters, used for fuzzy text matching |
| tsvector / tsquery | The indexed document and the query of full-text search |
| LISTEN/NOTIFY | PostgreSQL's built-in publish/subscribe messages |
| pg_stat_statements | The extension that records statistics for every query shape |
| InnoDB | MySQL's default transactional storage engine |

## Exercises

1. Run PostgreSQL in Docker (Chapter 33), create the `devices` table from section 29.2, insert a row, update it three times, and record `xmin`, `xmax` and `ctid` after each step. Explain what you see.
2. Create a `donors` table with 200,000 generated rows using `generate_series`. Run `EXPLAIN ANALYZE` for a lookup by phone before and after adding an index, and write down both execution times.
3. For the query `WHERE city = $1 AND blood_type = $2 ORDER BY last_donated_at DESC LIMIT 20`, design one composite index. Prove with `EXPLAIN` that the plan has no Sort node.
4. Add a partial index for `status = 'open'` on a requests table where 95% of rows are closed. Compare its size with a full index using `pg_relation_size`.
5. Use the query from section 29.3 to list unused indexes in one of your own databases. Decide, with reasons, which you would drop.
6. Write a NestJS endpoint with an N+1 bug using Prisma, turn on `log: ['query']`, count the queries, then fix it with a nested `select` and count again.
7. In two `psql` windows, reproduce a lost update under read committed with a read-then-write pattern, then fix it with an atomic `UPDATE ... SET quantity = quantity - 1`.
8. Reproduce the on-call write skew from section 29.6 under repeatable read (both commit), then under serializable (one fails). Write the retry wrapper in TypeScript.
9. Cause a deadlock deliberately with two sessions, read the error, then change the update order so it cannot happen.
10. Build a job queue table and run three worker scripts (Node or Python) that use `FOR UPDATE SKIP LOCKED`. Show that no job is processed twice.
11. Create `bb_migrator`, `bb_api` and `bb_readonly` roles with least privilege. Prove that `bb_api` cannot `DROP TABLE` and `bb_readonly` cannot `INSERT`.
12. Take a `pg_dump -Fc` of a database, drop one table, and restore only that table with `pg_restore -t`. Time the whole process.
13. Using the `postgis/postgis` Docker image, load 10,000 random donor locations around Lahore and implement the 10 km, 90-day-cooldown search with a GiST index. Check the plan.
14. Port the `donors` table and an upsert to MySQL 8 in Docker. List every syntax and behaviour difference you hit, including how `'Sara' = 'sara'` behaves.

## Interview questions

> **Interview:** What is MVCC and why does PostgreSQL need VACUUM?

MVCC (Multi-Version Concurrency Control) means PostgreSQL never overwrites a row in place. An `UPDATE` writes a new row version and marks the old one with the ID of the transaction that replaced it, and a `DELETE` just marks the version as dead. Each transaction reads using a snapshot, so it sees the versions that were committed when its snapshot was taken, which is why readers never block writers. The cost is that old versions remain in the table after no one needs them. VACUUM finds those dead tuples, makes their space reusable, updates the visibility map for index-only scans, and freezes old rows to prevent transaction ID wraparound. Autovacuum does this automatically, and a long-running transaction can stop it from cleaning anything.

> **Interview:** How do you decide the column order of a composite index?

A B-tree composite index is sorted by the first column, then by the second within equal first values, so it can only be used efficiently from its leftmost columns. I put columns filtered with equality first and the column used for a range or `ORDER BY` last, so that PostgreSQL can jump to the matching section and read rows already in order, often stopping early with a `LIMIT`. I also consider which other queries could reuse the leftmost prefix. I then confirm with `EXPLAIN ANALYZE` that the plan uses the index and has no separate Sort step.

> **Interview:** A query is slow in production. Walk me through how you investigate it.

First I confirm it matters: `pg_stat_statements` shows its calls, mean and total time compared with other queries. Then I run `EXPLAIN (ANALYZE, BUFFERS)` with realistic parameters, wrapping any write in a transaction I roll back. I look at where the actual time goes, whether estimated and actual rows differ greatly (which suggests stale statistics, so I run `ANALYZE`), whether there is a sequential scan with many rows removed by the filter, a sort spilling to disk, or a nested loop running many times without an index. I make one change, such as an index, a rewrite to a sargable condition, fewer columns, or keyset pagination, and measure again. I also check whether the real problem is in the application, such as an N+1 pattern or lock waits visible in `pg_stat_activity`.

> **Interview:** What is the N+1 problem and how do you fix it?

It happens when code runs one query to load a list of N records and then one extra query per record to load related data, giving N+1 round trips. Each query may be fast, but network latency and connection use add up, so endpoints become slow under load. It is common with ORMs and GraphQL resolvers. The fix is to load the related data in one go: a join, a single `WHERE id IN (...)` query, Prisma's `include` or nested `select`, or a DataLoader that batches lookups. I detect it with query logging in development or a very high `calls` count for a simple lookup in `pg_stat_statements`.

> **Interview:** Explain the isolation levels in PostgreSQL and the anomalies they prevent.

PostgreSQL never allows dirty reads, so read uncommitted behaves like read committed, the default. In read committed, each statement sees data committed before it started, so non-repeatable reads, phantoms and lost updates in read-modify-write code are possible. Repeatable read takes one snapshot for the whole transaction, so reads are stable and phantoms do not appear; if it tries to update a row someone else changed after its snapshot, it fails with a serialization error. Serializable uses Serializable Snapshot Isolation to also detect write skew, where transactions update different rows based on data the other changed, and aborts one of them with SQLSTATE `40001`. With repeatable read and serializable the application must retry failed transactions.

> **Interview:** How would you stop two users booking the last unit of stock at the same time?

The simplest correct approach is one atomic statement: `UPDATE stock SET quantity = quantity - 1 WHERE id = $1 AND quantity > 0 RETURNING quantity`. The row lock taken by the update makes the second request wait, then re-check the condition against the new value, so it updates zero rows and the API returns "out of stock". If the decision needs more logic, I use a transaction with `SELECT ... FOR UPDATE` to lock the row before reading, keep the transaction short, and add a `CHECK (quantity >= 0)` constraint so even a bug cannot go negative. Serializable isolation with retries is the option when the rule spans several rows.

> **Interview:** Why do you need connection pooling, and what changes with PgBouncer in transaction mode?

Each PostgreSQL connection is an operating-system process with real memory and setup cost, and `max_connections` is limited, so many app instances or serverless functions can exhaust it. A pool reuses a small number of connections. PgBouncer in transaction mode lends a server connection only for the duration of a transaction, so a thousand clients can share twenty connections. The trade-off is that session state does not survive between transactions: plain `SET`, session advisory locks, `LISTEN`, temporary tables and, on older versions, prepared statements do not work as expected. I use `SET LOCAL` inside transactions, run migrations and listeners over a direct connection, and size the app pools so their total stays within what the database can handle.

> **Interview:** What is the difference between a backup and a replica, and what is PITR?

A replica is a live copy that applies the primary's changes within milliseconds or seconds; it helps with failover and read scaling, but it copies mistakes too, so a bad `DELETE` is replicated immediately. A backup is a copy from the past that you can restore after such a mistake. Logical backups with `pg_dump` are portable and can restore single tables. Point-in-time recovery combines a physical base backup with the archived WAL, so you can restore the database to any moment, such as one second before a destructive command. Every backup plan should be checked by actually restoring regularly.

> **Interview:** How would you implement "find donors within 10 km" in PostgreSQL?

I would store each donor's location in a PostGIS `geography(Point, 4326)` column, creating points with longitude first, and add a GiST index on it, partial on available donors if most queries filter that way. The query uses `ST_DWithin(location, hospital_point, 10000)`, which works in metres on a geography and can use the index, combined with the blood type and cooldown filters, and orders by `location <-> hospital_point` with a `LIMIT` for the nearest donors. I would confirm the plan uses the GiST index with `EXPLAIN ANALYZE`. This avoids loading all donors into the application to calculate distances.

> **Interview:** When would you choose MySQL over PostgreSQL, and what differences would you watch for?

For a new project in my stack I default to PostgreSQL for its constraints, transactional DDL, rich index types and extensions such as PostGIS and pgvector. I would choose MySQL when the client or team already runs it, when the product lives in a MySQL ecosystem such as WordPress or a PHP host, or when using a MySQL-based platform. Differences I watch for are `AUTO_INCREMENT` and `ON DUPLICATE KEY UPDATE` instead of identity columns and `ON CONFLICT`, no `RETURNING`, case-insensitive string comparison under the default collations, repeatable read as the default isolation level, DDL that commits implicitly, using `utf8mb4` rather than the old `utf8`, and the need for generated columns to index JSON.
